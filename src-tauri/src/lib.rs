mod accounts;
mod config;
mod md5;
mod platform;

use accounts::{AccountsStore, OfflineIdentity};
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

#[tauri::command]
fn get_accounts() -> Result<AccountsStore, String> {
    accounts::load_accounts()
}

#[tauri::command]
fn preview_offline_uuid(username: String) -> Result<OfflineIdentity, String> {
    accounts::preview_offline_identity(&username)
}

#[tauri::command]
fn create_offline_account(
    username: String,
    skin_base64: Option<String>,
) -> Result<AccountsStore, String> {
    accounts::create_offline_account(&username, skin_base64)
}

#[tauri::command]
fn set_active_account(account_id: String) -> Result<AccountsStore, String> {
    accounts::set_active_account(&account_id)
}

#[tauri::command]
fn set_account_skin(
    account_id: String,
    skin_base64: String,
) -> Result<AccountsStore, String> {
    accounts::set_account_skin(&account_id, &skin_base64)
}

#[tauri::command]
fn get_account_skin_data_url(account_id: String) -> Result<Option<String>, String> {
    accounts::read_account_skin_data_url(&account_id)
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
            get_app_data_dir,
            get_accounts,
            preview_offline_uuid,
            create_offline_account,
            set_active_account,
            set_account_skin,
            get_account_skin_data_url
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Opal");
}