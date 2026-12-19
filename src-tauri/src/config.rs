use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::PathBuf;

const APP_DIR: &str = "Opal";
const FILE_NAME: &str = "settings.json";
const TMP_NAME: &str = "settings.json.tmp";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    pub theme: String,
    pub language: String,
    pub backdrop: String,
    pub panorama_id: Option<String>,
    pub panorama_rotation: bool,
    pub glass_blur: u32,
    pub ram_mb: u64,
    pub java_mode: String,
    pub java_path: Option<String>,
    pub game_dir: Option<String>,
    pub resolution_width: u32,
    pub resolution_height: u32,
    pub fullscreen: bool,
    pub close_on_launch: bool,
    pub last_version: Option<String>,
    pub last_loader: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            language: "auto".into(),
            backdrop: "panorama".into(),
            panorama_id: None,
            panorama_rotation: true,
            glass_blur: 22,
            ram_mb: 4096,
            java_mode: "auto".into(),
            java_path: None,
            game_dir: None,
            resolution_width: 1280,
            resolution_height: 720,
            fullscreen: false,
            close_on_launch: false,
            last_version: None,
            last_loader: "vanilla".into(),
        }
    }
}

impl AppSettings {
    pub fn sanitize(mut self) -> Self {
        self.theme = match self.theme.as_str() { "system" | "dark" | "light" => self.theme, _ => "system".into() };
        self.language = match self.language.as_str() { "auto" | "es" | "en" => self.language, _ => "auto".into() };
        self.backdrop = match self.backdrop.as_str() { "panorama" | "solid" => self.backdrop, _ => "panorama".into() };
        self.panorama_id = self.panorama_id.map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
        self.glass_blur = self.glass_blur.clamp(8, 36);
        let max_ram = crate::system::system_memory_mb().max(1024);
        self.ram_mb = self.ram_mb.clamp(1024, max_ram);
        self.java_mode = match self.java_mode.as_str() { "auto" | "manual" => self.java_mode, _ => "auto".into() };
        self.java_path = self.java_path.map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
        self.game_dir = self.game_dir.map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
        self.resolution_width = self.resolution_width.clamp(640, 7680);
        self.resolution_height = self.resolution_height.clamp(480, 4320);
        self.last_version = self.last_version.map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
        self.last_loader = match self.last_loader.as_str() {
            "vanilla" | "fabric" | "forge" | "neoforge" | "quilt" => self.last_loader,
            _ => "vanilla".into(),
        };
        self
    }
}

pub fn app_data_dir() -> Result<PathBuf, String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(d) = std::env::var_os("APPDATA") { return Ok(PathBuf::from(d).join(APP_DIR)); }
        if let Some(p) = std::env::var_os("USERPROFILE") { return Ok(PathBuf::from(p).join("AppData").join("Roaming").join(APP_DIR)); }
        return Err("No se encontró %APPDATA%.".into());
    }
    #[cfg(target_os = "macos")]
    {
        if let Some(h) = std::env::var_os("HOME") { return Ok(PathBuf::from(h).join("Library").join("Application Support").join(APP_DIR)); }
        return Err("No se encontró HOME.".into());
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        if let Some(x) = std::env::var_os("XDG_CONFIG_HOME") { return Ok(PathBuf::from(x).join(APP_DIR)); }
        if let Some(h) = std::env::var_os("HOME") { return Ok(PathBuf::from(h).join(".config").join(APP_DIR)); }
        Err("No se encontró la carpeta de configuración.".into())
    }
}

pub fn default_game_dir() -> Result<PathBuf, String> {
    Ok(app_data_dir()?.join("minecraft"))
}

fn ensure_dir() -> Result<PathBuf, String> {
    let dir = app_data_dir()?;
    fs::create_dir_all(&dir).map_err(|e| format!("No se pudo crear carpeta Opal: {e}"))?;
    Ok(dir)
}

pub fn load_settings() -> Result<AppSettings, String> {
    let path = ensure_dir()?.join(FILE_NAME);
    if !path.exists() { return Ok(AppSettings::default().sanitize()); }
    let raw = fs::read_to_string(&path).map_err(|e| format!("No se pudo leer settings.json: {e}"))?;
    let parsed: AppSettings = serde_json::from_str(&raw).map_err(|e| format!("settings.json dañado: {e}"))?;
    Ok(parsed.sanitize())
}

pub fn save_settings(settings: AppSettings) -> Result<AppSettings, String> {
    let clean = settings.sanitize();
    let dir = ensure_dir()?;
    let target = dir.join(FILE_NAME);
    let tmp = dir.join(TMP_NAME);
    let json = serde_json::to_string_pretty(&clean).map_err(|e| format!("Error serializando ajustes: {e}"))?;
    let mut f = fs::File::create(&tmp).map_err(|e| format!("Error creando temporal de ajustes: {e}"))?;
    f.write_all(json.as_bytes()).map_err(|e| format!("Error escribiendo ajustes: {e}"))?;
    f.flush().map_err(|e| format!("Error finalizando ajustes: {e}"))?;
    let _ = f.sync_all();
    drop(f);
    fs::rename(&tmp, &target).map_err(|e| format!("Error guardando settings.json: {e}"))?;
    Ok(clean)
}

pub fn detect_system_locale() -> Option<String> {
    for key in ["LC_ALL", "LC_MESSAGES", "LANG"] {
        if let Ok(v) = std::env::var(key) {
            let t = v.trim();
            if !t.is_empty() && !t.eq_ignore_ascii_case("C") { return Some(t.to_string()); }
        }
    }
    None
}