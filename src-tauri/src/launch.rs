use crate::accounts::Account;
use crate::config::{app_data_dir, AppSettings};
use crate::vanilla_meta::{rules_allow, Rule, VersionJson};
use serde_json::Value;
use std::collections::HashMap;
use std::fs::{self, File};
use std::io::Write;
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::time::{SystemTime, UNIX_EPOCH};

pub struct LaunchParams {
    pub version: VersionJson,
    pub classpath: Vec<PathBuf>,
    pub natives_dir: PathBuf,
    pub game_dir: PathBuf,
    pub java_exe: PathBuf,
    pub log_config_path: Option<PathBuf>,
    pub settings: AppSettings,
    pub account: Account,
}

pub struct SpawnedGame {
    pub child: Child,
    pub log_name: String,
}

fn eval_arg_list(items: &[Value], features: &HashMap<String, bool>) -> Vec<String> {
    let mut out = Vec::new();
    for item in items {
        match item {
            Value::String(s) => out.push(s.clone()),
            Value::Object(map) => {
                let allowed = match map.get("rules") {
                    Some(r) => serde_json::from_value::<Vec<Rule>>(r.clone())
                        .map(|list| rules_allow(Some(&list), features))
                        .unwrap_or(false),
                    None => true,
                };
                if !allowed { continue; }
                match map.get("value") {
                    Some(Value::String(s)) => out.push(s.clone()),
                    Some(Value::Array(arr)) => {
                        for elem in arr {
                            if let Some(s) = elem.as_str() { out.push(s.to_string()); }
                        }
                    }
                    _ => {}
                }
            }
            _ => {}
        }
    }
    out
}

fn replace_vars(raw: &str, vars: &HashMap<&str, String>) -> String {
    let mut s = raw.to_string();
    for (k, v) in vars {
        if s.contains(k) { s = s.replace(k, v); }
    }
    s
}

pub fn build_command_args(p: &LaunchParams) -> Vec<String> {
    let cp_sep = if cfg!(target_os = "windows") { ";" } else { ":" };
    let mut cp_parts: Vec<String> = p.classpath.iter().map(|c| c.to_string_lossy().into_owned()).collect();
    let client_jar = p.game_dir.join("versions").join(&p.version.id).join(format!("{}.jar", p.version.id));
    cp_parts.push(client_jar.to_string_lossy().into_owned());
    let classpath_str = cp_parts.join(cp_sep);

    let assets_root = p.game_dir.join("assets");
    let virtual_legacy = assets_root.join("virtual").join("legacy");
    let game_assets = if virtual_legacy.is_dir() { virtual_legacy } else { assets_root.clone() };
    let assets_index_id = p.version.asset_index.as_ref().map(|a| a.id.clone()).unwrap_or_else(|| "legacy".into());
    let uuid_no_dash = p.account.id.replace('-', "");
    let user_type = if p.account.account_type == "microsoft" { "msa" } else { "legacy" };
    let libs_dir = p.game_dir.join("libraries");

    let mut vars: HashMap<&str, String> = HashMap::new();
    vars.insert("${auth_player_name}", p.account.username.clone());
    vars.insert("${version_name}", p.version.id.clone());
    vars.insert("${game_directory}", p.game_dir.to_string_lossy().into_owned());
    vars.insert("${assets_root}", assets_root.to_string_lossy().into_owned());
    vars.insert("${game_assets}", game_assets.to_string_lossy().into_owned());
    vars.insert("${assets_index_name}", assets_index_id);
    vars.insert("${auth_uuid}", uuid_no_dash.clone());
    vars.insert("${auth_access_token}", "0".into());
    vars.insert("${auth_session}", format!("token:0:{uuid_no_dash}"));
    vars.insert("${user_properties}", "{}".into());
    vars.insert("${user_type}", user_type.into());
    vars.insert("${clientid}", String::new());
    vars.insert("${auth_xuid}", String::new());
    vars.insert("${version_type}", if p.version.kind.is_empty() { "release".into() } else { p.version.kind.clone() });
    vars.insert("${natives_directory}", p.natives_dir.to_string_lossy().into_owned());
    vars.insert("${launcher_name}", "Opal".into());
    vars.insert("${launcher_version}", env!("CARGO_PKG_VERSION").into());
    vars.insert("${classpath}", classpath_str);
    vars.insert("${classpath_separator}", cp_sep.into());
    vars.insert("${library_directory}", libs_dir.to_string_lossy().into_owned());
    vars.insert("${resolution_width}", p.settings.resolution_width.to_string());
    vars.insert("${resolution_height}", p.settings.resolution_height.to_string());

    let mut features = HashMap::new();
    features.insert("is_demo_user".to_string(), false);
    features.insert("has_custom_resolution".to_string(), !p.settings.fullscreen);

    let mut jvm_args: Vec<String> = Vec::new();
    let ram_mb = p.settings.ram_mb.max(1024);
    let xms_mb = (ram_mb / 2).clamp(512, 1024).min(ram_mb);
    jvm_args.push(format!("-Xmx{ram_mb}M"));
    jvm_args.push(format!("-Xms{xms_mb}M"));

    if let Some(cfg_path) = &p.log_config_path {
        if let Some(arg_tpl) = p.version.logging.as_ref().and_then(|l| l.client.as_ref()).and_then(|c| c.argument.as_deref()) {
            jvm_args.push(arg_tpl.replace("${path}", &cfg_path.to_string_lossy()));
        } else {
            jvm_args.push(format!("-Dlog4j.configurationFile={}", cfg_path.to_string_lossy()));
        }
    }

    if let Some(args_block) = &p.version.arguments {
        for raw in eval_arg_list(&args_block.jvm, &features) {
            let resolved = replace_vars(&raw, &vars);
            if !resolved.starts_with("-Xmx") && !resolved.starts_with("-Xms") {
                jvm_args.push(resolved);
            }
        }
    }
    if !jvm_args.iter().any(|a| a.starts_with("-Djava.library.path=")) {
        jvm_args.push(format!("-Djava.library.path={}", p.natives_dir.to_string_lossy()));
    }
    if !jvm_args.iter().any(|a| a == "-cp" || a == "-classpath") {
        jvm_args.push("-cp".into());
        jvm_args.push(vars["${classpath}"].clone());
    }

    let supports_flag_res = p.version.arguments.is_some()
        || p.version.minecraft_arguments.as_deref().is_some_and(|s| s.contains("--"));

    let mut game_args: Vec<String> = if let Some(args_block) = &p.version.arguments {
        eval_arg_list(&args_block.game, &features).into_iter().map(|raw| replace_vars(&raw, &vars)).collect()
    } else if let Some(mc_args) = &p.version.minecraft_arguments {
        mc_args.split_ascii_whitespace().map(|raw| replace_vars(raw, &vars)).collect()
    } else {
        Vec::new()
    };

    if supports_flag_res {
        if p.settings.fullscreen {
            if !game_args.iter().any(|a| a == "--fullscreen") { game_args.push("--fullscreen".into()); }
        } else if !game_args.iter().any(|a| a == "--width") {
            game_args.push("--width".into());
            game_args.push(p.settings.resolution_width.to_string());
            game_args.push("--height".into());
            game_args.push(p.settings.resolution_height.to_string());
        }
    }

    let main_class = if p.version.main_class.trim().is_empty() {
        "net.minecraft.client.main.Main".to_string()
    } else {
        p.version.main_class.clone()
    };

    let mut all = jvm_args;
    all.push(main_class);
    all.extend(game_args);
    all
}

fn prepare_log_file(version_id: &str) -> Result<(File, String), String> {
    let logs_dir = app_data_dir()?.join("logs");
    fs::create_dir_all(&logs_dir).map_err(|e| format!("No se pudo crear carpeta de logs: {e}"))?;

    if let Ok(entries) = fs::read_dir(&logs_dir) {
        let mut files: Vec<(u64, PathBuf)> = entries
            .flatten()
            .filter_map(|e| {
                let p = e.path();
                if !p.is_file() { return None; }
                let ts = e.metadata().ok()?.modified().ok()?.duration_since(UNIX_EPOCH).ok()?.as_secs();
                Some((ts, p))
            })
            .collect();
        files.sort_by_key(|(ts, _)| *ts);
        if files.len() > 14 {
            for (_, old) in files.iter().take(files.len() - 14) { let _ = fs::remove_file(old); }
        }
    }

    let ts = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    let safe_ver: String = version_id
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_') { c } else { '_' })
        .collect();
    let log_name = format!("{safe_ver}-{ts}.log");
    let f = File::create(logs_dir.join(&log_name)).map_err(|e| format!("No se pudo crear archivo de log: {e}"))?;
    Ok((f, log_name))
}

pub fn spawn_game(p: &LaunchParams) -> Result<SpawnedGame, String> {
    fs::create_dir_all(&p.game_dir).map_err(|e| format!("Error creando carpeta del juego: {e}"))?;
    let args = build_command_args(p);
    let (mut log_out, log_name) = prepare_log_file(&p.version.id)?;
    let header = format!(
        "=== Opal {} | Minecraft {} | Java: {} | RAM: {} MB ===\n",
        env!("CARGO_PKG_VERSION"), p.version.id, p.java_exe.display(), p.settings.ram_mb
    );
    let _ = log_out.write_all(header.as_bytes());
    let _ = log_out.flush();
    let log_err = log_out.try_clone().map_err(|e| format!("Error preparando stream de log: {e}"))?;

    let mut cmd = Command::new(&p.java_exe);
    cmd.current_dir(&p.game_dir)
        .args(&args)
        .stdout(Stdio::from(log_out))
        .stderr(Stdio::from(log_err));

    #[cfg(target_os = "windows")]
    {
        let is_console_java = p.java_exe.file_name().and_then(|n| n.to_str()).is_some_and(|n| n.eq_ignore_ascii_case("java.exe"));
        if is_console_java {
            use std::os::windows::process::CommandExt;
            cmd.creation_flags(0x0800_0000);
        }
    }

    let child = cmd.spawn().map_err(|e| format!("No se pudo iniciar Minecraft con Java: {e}"))?;
    Ok(SpawnedGame { child, log_name })
}