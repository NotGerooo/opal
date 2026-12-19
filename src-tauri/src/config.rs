use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use std::path::PathBuf;

const APP_DIR_NAME: &str = "Opal";
const SETTINGS_FILE_NAME: &str = "settings.json";
const SETTINGS_TMP_NAME: &str = "settings.json.tmp";
const MIN_BLUR_PX: u32 = 8;
const MAX_BLUR_PX: u32 = 36;
const DEFAULT_BLUR_PX: u32 = 22;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    pub theme: String,
    pub language: String,
    pub backdrop: String,
    pub panorama_id: Option<String>,
    pub panorama_rotation: bool,
    pub glass_blur: u32,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "system".to_string(),
            language: "auto".to_string(),
            backdrop: "panorama".to_string(),
            panorama_id: None,
            panorama_rotation: true,
            glass_blur: DEFAULT_BLUR_PX,
        }
    }
}

impl AppSettings {
    pub fn sanitize(mut self) -> Self {
        self.theme = match self.theme.as_str() {
            "system" | "dark" | "light" => self.theme,
            _ => "system".to_string(),
        };

        self.language = match self.language.as_str() {
            "auto" | "es" | "en" => self.language,
            _ => "auto".to_string(),
        };

        self.backdrop = match self.backdrop.as_str() {
            "panorama" | "solid" => self.backdrop,
            _ => "panorama".to_string(),
        };

        self.panorama_id = self
            .panorama_id
            .map(|id| id.trim().to_string())
            .filter(|id| !id.is_empty());

        self.glass_blur = self.glass_blur.clamp(MIN_BLUR_PX, MAX_BLUR_PX);
        self
    }
}

pub fn app_data_dir() -> Result<PathBuf, String> {
    #[cfg(target_os = "windows")]
    {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            return Ok(PathBuf::from(appdata).join(APP_DIR_NAME));
        }
        if let Some(profile) = std::env::var_os("USERPROFILE") {
            return Ok(PathBuf::from(profile)
                .join("AppData")
                .join("Roaming")
                .join(APP_DIR_NAME));
        }
        return Err("No se encontró la carpeta de datos del usuario (%APPDATA%).".to_string());
    }

    #[cfg(target_os = "macos")]
    {
        if let Some(home) = std::env::var_os("HOME") {
            return Ok(PathBuf::from(home)
                .join("Library")
                .join("Application Support")
                .join(APP_DIR_NAME));
        }
        return Err("No se encontró la carpeta personal del usuario (HOME).".to_string());
    }

    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
            return Ok(PathBuf::from(xdg).join(APP_DIR_NAME));
        }
        if let Some(home) = std::env::var_os("HOME") {
            return Ok(PathBuf::from(home).join(".config").join(APP_DIR_NAME));
        }
        Err("No se encontró la carpeta de configuración del usuario.".to_string())
    }
}

fn ensure_data_dir() -> Result<PathBuf, String> {
    let dir = app_data_dir()?;
    fs::create_dir_all(&dir)
        .map_err(|err| format!("No se pudo crear la carpeta de datos de Opal: {err}"))?;
    Ok(dir)
}

pub fn load_settings() -> Result<AppSettings, String> {
    let dir = ensure_data_dir()?;
    let path = dir.join(SETTINGS_FILE_NAME);

    if !path.exists() {
        return Ok(AppSettings::default());
    }

    let content = fs::read_to_string(&path)
        .map_err(|err| format!("No se pudo leer settings.json: {err}"))?;

    let parsed: AppSettings = serde_json::from_str(&content)
        .map_err(|err| format!("El archivo settings.json está dañado: {err}"))?;

    Ok(parsed.sanitize())
}

pub fn save_settings(settings: AppSettings) -> Result<AppSettings, String> {
    let clean = settings.sanitize();
    let dir = ensure_data_dir()?;
    let path = dir.join(SETTINGS_FILE_NAME);
    let tmp_path = dir.join(SETTINGS_TMP_NAME);

    let json = serde_json::to_string_pretty(&clean)
        .map_err(|err| format!("No se pudo serializar la configuración: {err}"))?;

    let mut file = fs::File::create(&tmp_path)
        .map_err(|err| format!("No se pudo escribir el archivo temporal de ajustes: {err}"))?;

    file.write_all(json.as_bytes())
        .map_err(|err| format!("No se pudo guardar los datos de ajustes: {err}"))?;

    file.flush()
        .map_err(|err| format!("No se pudo completar la escritura de ajustes: {err}"))?;

    let _ = file.sync_all();
    drop(file);

    fs::rename(&tmp_path, &path)
        .map_err(|err| format!("No se pudo reemplazar settings.json: {err}"))?;

    Ok(clean)
}

pub fn detect_system_locale() -> Option<String> {
    for key in ["LC_ALL", "LC_MESSAGES", "LANG"] {
        if let Ok(value) = std::env::var(key) {
            let trimmed = value.trim();
            if !trimmed.is_empty() && !trimmed.eq_ignore_ascii_case("C") {
                return Some(trimmed.to_string());
            }
        }
    }
    None
}