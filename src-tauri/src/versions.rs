use crate::config::app_data_dir;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

const MANIFEST_URL: &str = "https://piston-meta.mojang.com/mc/game/version_manifest_v2.json";
#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionEntry {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub release_time: String,
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LatestVersions {
    pub release: String,
    pub snapshot: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VersionManifestCache {
    pub latest: LatestVersions,
    pub versions: Vec<VersionEntry>,
    pub fetched_at: u64,
}

#[derive(Debug, Deserialize)]
struct RawManifest {
    latest: LatestVersions,
    versions: Vec<VersionEntry>,
}

fn cache_dir() -> Result<PathBuf, String> {
    let dir = app_data_dir()?.join("cache");
    fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear caché: {e}"))?;
    Ok(dir)
}

fn now_secs() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

pub fn read_cached_manifest() -> Result<Option<VersionManifestCache>, String> {
    let path = cache_dir()?.join("version_manifest_v2.json");
    if !path.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Error leyendo caché: {e}"))?;
    let parsed: VersionManifestCache = serde_json::from_str(&raw).map_err(|e| format!("Caché inválida: {e}"))?;
    Ok(Some(parsed))
}

fn write_cache(cache: &VersionManifestCache) -> Result<(), String> {
    let dir = cache_dir()?;
    let target = dir.join("version_manifest_v2.json");
    let tmp = dir.join("version_manifest_v2.json.tmp");
    let json = serde_json::to_string(cache).map_err(|e| format!("Error serializando caché: {e}"))?;
    let mut f = fs::File::create(&tmp).map_err(|e| format!("Error creando caché temporal: {e}"))?;
    f.write_all(json.as_bytes()).map_err(|e| format!("Error escribiendo caché: {e}"))?;
    f.flush().map_err(|e| format!("Error finalizando caché: {e}"))?;
    let _ = f.sync_all();
    drop(f);
    fs::rename(&tmp, &target).map_err(|e| format!("Error actualizando caché: {e}"))?;
    Ok(())
}

pub fn refresh_manifest() -> Result<VersionManifestCache, String> {
    #[cfg(target_os = "windows")]
    let mut cmd = {
        use std::os::windows::process::CommandExt;
        let mut c = std::process::Command::new("curl.exe");
        c.creation_flags(CREATE_NO_WINDOW);
        c
    };
    #[cfg(not(target_os = "windows"))]
    let mut cmd = std::process::Command::new("curl");

    let out = cmd
        .args(["--silent", "--show-error", "--fail", "--location", "--max-time", "15", MANIFEST_URL])
        .output()
        .map_err(|e| format!("No se pudo consultar Mojang: {e}"))?;

    if !out.status.success() {
        let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
        return Err(if err.is_empty() {
            "Sin conexión con los servidores de Mojang.".to_string()
        } else {
            format!("Error al obtener versiones: {err}")
        });
    }

    let raw = String::from_utf8(out.stdout).map_err(|e| format!("Respuesta UTF-8 inválida: {e}"))?;
    let parsed: RawManifest = serde_json::from_str(&raw).map_err(|e| format!("Manifiesto inválido: {e}"))?;
    let cache = VersionManifestCache {
        latest: parsed.latest,
        versions: parsed.versions,
        fetched_at: now_secs(),
    };
    let _ = write_cache(&cache);
    Ok(cache)
}