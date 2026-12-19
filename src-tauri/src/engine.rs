use crate::accounts::load_accounts;
use crate::config::{default_game_dir, load_settings};
use crate::downloader::{download_batch, make_agent, DownloadItem, DownloadProgress};
use crate::java::{ensure_java, JavaRequirement};
use crate::launch::{spawn_game, LaunchParams};
use crate::vanilla_meta::{
    collect_libraries, extract_natives, load_or_fetch_asset_index, load_or_fetch_version_json,
    prepare_asset_items, sync_virtual_assets,
};
use serde::Serialize;
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineProgressEvent {
    pub stage: String,
    pub current: usize,
    pub total: usize,
    pub percent: f64,
    pub speed_bps: u64,
    pub version_id: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStateEvent {
    pub status: String,
    pub version_id: Option<String>,
    pub error: Option<String>,
    pub exit_code: Option<i32>,
    pub log_name: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStatusSnapshot {
    pub status: String,
    pub version_id: Option<String>,
    pub progress: Option<EngineProgressEvent>,
    pub error: Option<String>,
}

struct EngineInner {
    status: String,
    version_id: Option<String>,
    progress: Option<EngineProgressEvent>,
    error: Option<String>,
}

struct EngineRuntime {
    inner: Mutex<EngineInner>,
    cancel_flag: AtomicBool,
}

#[derive(Clone)]
pub struct EngineState {
    rt: Arc<EngineRuntime>,
}

impl EngineState {
    pub fn new() -> Self {
        Self {
            rt: Arc::new(EngineRuntime {
                inner: Mutex::new(EngineInner {
                    status: "idle".into(),
                    version_id: None,
                    progress: None,
                    error: None,
                }),
                cancel_flag: AtomicBool::new(false),
            }),
        }
    }

    pub fn snapshot(&self) -> EngineStatusSnapshot {
        match self.rt.inner.lock() {
            Ok(g) => EngineStatusSnapshot {
                status: g.status.clone(),
                version_id: g.version_id.clone(),
                progress: g.progress.clone(),
                error: g.error.clone(),
            },
            Err(_) => EngineStatusSnapshot { status: "idle".into(), version_id: None, progress: None, error: None },
        }
    }

    pub fn cancel(&self) {
        self.rt.cancel_flag.store(true, Ordering::SeqCst);
    }
}

fn resolve_game_dir(override_dir: Option<&str>) -> Result<PathBuf, String> {
    if let Some(d) = override_dir.map(str::trim).filter(|s| !s.is_empty()) {
        return Ok(PathBuf::from(d));
    }
    let settings = load_settings()?;
    match settings.game_dir {
        Some(d) => Ok(PathBuf::from(d)),
        None => default_game_dir(),
    }
}

pub fn list_installed_versions(game_dir: Option<String>) -> Result<Vec<String>, String> {
    let dir = resolve_game_dir(game_dir.as_deref())?.join("versions");
    if !dir.is_dir() { return Ok(Vec::new()); }
    let mut out = Vec::new();
    let entries = fs::read_dir(&dir).map_err(|e| format!("Error leyendo versiones instaladas: {e}"))?;
    for entry in entries.flatten() {
        let p = entry.path();
        if !p.is_dir() { continue; }
        let Some(name) = entry.file_name().to_str().map(|s| s.to_string()) else { continue };
        let jar = p.join(format!("{name}.jar"));
        let json = p.join(format!("{name}.json"));
        if jar.is_file() && json.is_file() && fs::metadata(&jar).is_ok_and(|m| m.len() > 0) {
            out.push(name);
        }
    }
    out.sort();
    Ok(out)
}

fn emit_progress(app: &AppHandle, state: &EngineState, ev: EngineProgressEvent) {
    if let Ok(mut g) = state.rt.inner.lock() { g.progress = Some(ev.clone()); }
    let _ = app.emit("opal://engine-progress", ev);
}

fn emit_state(app: &AppHandle, state: &EngineState, status: &str, version_id: Option<String>, error: Option<String>, exit_code: Option<i32>, log_name: Option<String>) {
    if let Ok(mut g) = state.rt.inner.lock() {
        g.status = status.to_string();
        g.version_id = version_id.clone();
        g.error = error.clone();
        if status == "idle" { g.progress = None; }
    }
    let _ = app.emit("opal://engine-state", EngineStateEvent {
        status: status.to_string(), version_id, error, exit_code, log_name,
    });
}

fn prepare_vanilla_internal(app: &AppHandle, state: &EngineState, version_id: &str, launch_after: bool) -> Result<Option<LaunchParams>, String> {
    let settings = load_settings()?;
    let game_dir = resolve_game_dir(settings.game_dir.as_deref())?;
    let cancel = &state.rt.cancel_flag;
    let agent = make_agent();

    emit_progress(app, state, EngineProgressEvent {
        stage: "manifest".into(), current: 0, total: 0, percent: 2.0, speed_bps: 0, version_id: version_id.into(),
    });
    let version = load_or_fetch_version_json(&agent, &game_dir, version_id, cancel)?;

    let java_req = version.java_version.as_ref().map(|jv| JavaRequirement {
        component: jv.component.clone(),
        major_version: jv.major_version,
    }).unwrap_or_default();

    emit_progress(app, state, EngineProgressEvent {
        stage: "java".into(), current: 0, total: 0, percent: 5.0, speed_bps: 0, version_id: version_id.into(),
    });
    let java_exe = ensure_java(&agent, &java_req, &settings.java_mode, settings.java_path.as_deref(), cancel, |pct, speed, extracting| {
        emit_progress(app, state, EngineProgressEvent {
            stage: if extracting { "javaExtract".into() } else { "javaDownload".into() },
            current: pct.round() as usize,
            total: 100,
            percent: 5.0 + (pct / 100.0) * 23.0,
            speed_bps: speed,
            version_id: version_id.into(),
        });
    })?;

    let collected = collect_libraries(&game_dir, &version);
    let mut core_items = collected.downloads;
    if let Some(client_dl) = version.downloads.as_ref().and_then(|d| d.client.as_ref()) {
        core_items.push(DownloadItem {
            url: client_dl.url.clone(),
            dest: game_dir.join("versions").join(&version.id).join(format!("{}.jar", version.id)),
            sha1: client_dl.sha1.clone(),
            sha256: None,
            size: client_dl.size,
        });
    }

    let mut log_config_path: Option<PathBuf> = None;
    if let Some(log_client) = version.logging.as_ref().and_then(|l| l.client.as_ref()) {
        let dest = game_dir.join("assets").join("log_configs").join(&log_client.file.id);
        core_items.push(DownloadItem {
            url: log_client.file.url.clone(),
            dest: dest.clone(),
            sha1: log_client.file.sha1.clone(),
            sha256: None,
            size: log_client.file.size,
        });
        log_config_path = Some(dest);
    }

    download_batch(&agent, core_items, 8, cancel, |p: DownloadProgress| {
        let ratio = if p.bytes_total > 0 { p.bytes_done as f64 / p.bytes_total as f64 } else { 1.0 };
        emit_progress(app, state, EngineProgressEvent {
            stage: "libraries".into(),
            current: p.files_done,
            total: p.files_total,
            percent: 28.0 + ratio * 28.0,
            speed_bps: p.speed_bps,
            version_id: version_id.into(),
        });
    })?;

    let natives_dir = game_dir.join("versions").join(&version.id).join("natives");
    let natives_marker = natives_dir.join(".natives-ok");
    if !launch_after || !natives_marker.is_file() {
        emit_progress(app, state, EngineProgressEvent {
            stage: "natives".into(), current: 0, total: 0, percent: 58.0, speed_bps: 0, version_id: version_id.into(),
        });
        extract_natives(&collected.native_jars, &natives_dir)?;
        let _ = fs::write(&natives_marker, b"ok");
    }

    if let Some(asset_info) = &version.asset_index {
        let index = load_or_fetch_asset_index(&agent, &game_dir, asset_info, cancel)?;
        let asset_items = prepare_asset_items(&game_dir, &index);
        download_batch(&agent, asset_items, 8, cancel, |p: DownloadProgress| {
            let ratio = if p.bytes_total > 0 { p.bytes_done as f64 / p.bytes_total as f64 } else { 1.0 };
            emit_progress(app, state, EngineProgressEvent {
                stage: "assets".into(),
                current: p.files_done,
                total: p.files_total,
                percent: 60.0 + ratio * 35.0,
                speed_bps: p.speed_bps,
                version_id: version_id.into(),
            });
        })?;
        sync_virtual_assets(&game_dir, &index)?;
    }

    emit_progress(app, state, EngineProgressEvent {
        stage: "finalize".into(), current: 1, total: 1, percent: 98.0, speed_bps: 0, version_id: version_id.into(),
    });

    if !launch_after { return Ok(None); }

    let store = load_accounts()?;
    let active_id = store.active_account_id.as_deref();
    let account = active_id
        .and_then(|id| store.accounts.iter().find(|a| a.id == id).cloned())
        .or_else(|| store.accounts.first().cloned())
        .ok_or_else(|| "ERR_NO_ACCOUNT".to_string())?;

    Ok(Some(LaunchParams {
        version, classpath: collected.classpath, natives_dir, game_dir, java_exe, log_config_path, settings, account,
    }))
}

fn begin_task(state: &EngineState, version_id: &str) -> Result<(), String> {
    let mut g = state.rt.inner.lock().map_err(|_| "Estado del motor bloqueado.".to_string())?;
    if g.status != "idle" { return Err("Ya hay una operación en curso.".into()); }
    state.rt.cancel_flag.store(false, Ordering::SeqCst);
    g.status = "installing".into();
    g.version_id = Some(version_id.to_string());
    g.error = None;
    g.progress = None;
    Ok(())
}

pub fn run_install_vanilla(app: AppHandle, state: EngineState, version_id: String) -> Result<(), String> {
    begin_task(&state, &version_id)?;
    emit_state(&app, &state, "installing", Some(version_id.clone()), None, None, None);
    match prepare_vanilla_internal(&app, &state, &version_id, false) {
        Ok(_) => {
            emit_progress(&app, &state, EngineProgressEvent {
                stage: "finalize".into(), current: 1, total: 1, percent: 100.0, speed_bps: 0, version_id: version_id.clone(),
            });
            emit_state(&app, &state, "idle", Some(version_id), None, None, None);
            Ok(())
        }
        Err(err) => {
            let final_err = if err == "ERR_CANCELLED" { None } else { Some(err.clone()) };
            emit_state(&app, &state, "idle", Some(version_id), final_err, None, None);
            if err == "ERR_CANCELLED" { Ok(()) } else { Err(err) }
        }
    }
}

pub fn run_launch_vanilla(app: AppHandle, state: EngineState, version_id: String) -> Result<(), String> {
    begin_task(&state, &version_id)?;
    emit_state(&app, &state, "installing", Some(version_id.clone()), None, None, None);

    let prepared = match prepare_vanilla_internal(&app, &state, &version_id, true) {
        Ok(Some(p)) => p,
        Ok(None) => {
            emit_state(&app, &state, "idle", Some(version_id), Some("ERR_UNKNOWN".into()), None, None);
            return Err("ERR_UNKNOWN".into());
        }
        Err(err) => {
            let final_err = if err == "ERR_CANCELLED" { None } else { Some(err.clone()) };
            emit_state(&app, &state, "idle", Some(version_id), final_err, None, None);
            return if err == "ERR_CANCELLED" { Ok(()) } else { Err(err) };
        }
    };

    emit_progress(&app, &state, EngineProgressEvent {
        stage: "launching".into(), current: 1, total: 1, percent: 100.0, speed_bps: 0, version_id: version_id.clone(),
    });

    let close_on_launch = prepared.settings.close_on_launch;
    let mut spawned = match spawn_game(&prepared) {
        Ok(s) => s,
        Err(err) => {
            emit_state(&app, &state, "idle", Some(version_id), Some(err.clone()), None, None);
            return Err(err);
        }
    };

    emit_state(&app, &state, "playing", Some(version_id.clone()), None, None, Some(spawned.log_name.clone()));

    if close_on_launch {
        let app_clone = app.clone();
        std::thread::spawn(move || {
            std::thread::sleep(std::time::Duration::from_millis(300));
            app_clone.exit(0);
        });
        return Ok(());
    }

    let app_clone = app.clone();
    std::thread::spawn(move || {
        let exit_code = spawned.child.wait().ok().and_then(|s| s.code());
        let err = match exit_code {
            Some(0) | None => None,
            Some(code) => Some(format!("ERR_CRASH::{code}::{}", spawned.log_name)),
        };
        let state_ref = app_clone.state::<EngineState>().inner().clone();
        emit_state(&app_clone, &state_ref, "idle", Some(version_id), err, exit_code, Some(spawned.log_name));
    });

    Ok(())
}