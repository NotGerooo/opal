mod config;
mod platform;

use config::AppSettings;
use platform::PlatformWindowInfo;
use tauri::Manager;

#[tauri::command]
fn get_platform_window_info() -> PlatformWindowInfo {
    platform::window_info()
}

#[tauri::command]
fn load_settings() -> Result<AppSettings, String> {
    config::load_settings()
}

#[tauri::command]
fn save_settings(settings: AppSettings) -> Result<AppSettings, String> {
    config::save_settings(settings)
}

#[tauri::command]
fn get_system_locale() -> Option<String> {
    config::detect_system_locale()
}

#[tauri::command]
fn get_app_data_dir() -> Result<String, String> {
    config::app_data_dir().map(|path| path.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                platform::configure_main_window(&window);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_platform_window_info,
            load_settings,
            save_settings,
            get_system_locale,
            get_app_data_dir
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Opal");
}