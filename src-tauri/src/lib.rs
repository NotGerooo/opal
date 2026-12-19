mod accounts;
mod config;
mod downloader;
mod engine;
mod hash;
mod java;
mod launch;
mod md5;
mod platform;
mod system;
mod vanilla_meta;
mod versions;

use accounts::{AccountsStore, OfflineIdentity};
use config::AppSettings;
use engine::{EngineState, EngineStatusSnapshot};
use platform::PlatformWindowInfo;
use tauri::{AppHandle, Manager, State};
use versions::VersionManifestCache;

#[tauri::command] fn get_platform_window_info() -> PlatformWindowInfo { platform::window_info() }
#[tauri::command] fn get_app_version() -> String { env!("CARGO_PKG_VERSION").to_string() }
#[tauri::command] fn get_system_memory_mb() -> u64 { system::system_memory_mb() }
#[tauri::command] fn get_default_game_dir() -> Result<String, String> { config::default_game_dir().map(|p| p.to_string_lossy().into_owned()) }
#[tauri::command] async fn pick_folder(initial_dir: Option<String>, title: String) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || system::pick_folder(initial_dir, title)).await.map_err(|e| format!("Error selector carpeta: {e}"))?
}
#[tauri::command] async fn pick_java_file(title: String) -> Result<Option<String>, String> {
    tauri::async_runtime::spawn_blocking(move || system::pick_java_file(title)).await.map_err(|e| format!("Error selector Java: {e}"))?
}
#[tauri::command] fn get_cached_version_manifest() -> Result<Option<VersionManifestCache>, String> { versions::read_cached_manifest() }
#[tauri::command] async fn refresh_version_manifest() -> Result<VersionManifestCache, String> {
    tauri::async_runtime::spawn_blocking(versions::refresh_manifest).await.map_err(|e| format!("Error actualizando versiones: {e}"))?
}
#[tauri::command] fn load_settings() -> Result<AppSettings, String> { config::load_settings() }
#[tauri::command] fn save_settings(settings: AppSettings) -> Result<AppSettings, String> { config::save_settings(settings) }
#[tauri::command] fn get_system_locale() -> Option<String> { config::detect_system_locale() }
#[tauri::command] fn get_app_data_dir() -> Result<String, String> { config::app_data_dir().map(|p| p.to_string_lossy().into_owned()) }
#[tauri::command] fn get_accounts() -> Result<AccountsStore, String> { accounts::load_accounts() }
#[tauri::command] fn preview_offline_uuid(username: String) -> Result<OfflineIdentity, String> { accounts::preview_offline_identity(&username) }
#[tauri::command] fn create_offline_account(username: String, skin_base64: Option<String>) -> Result<AccountsStore, String> { accounts::create_offline_account(&username, skin_base64) }
#[tauri::command] fn set_active_account(account_id: String) -> Result<AccountsStore, String> { accounts::set_active_account(&account_id) }
#[tauri::command] fn set_account_skin(account_id: String, skin_base64: String) -> Result<AccountsStore, String> { accounts::set_account_skin(&account_id, &skin_base64) }
#[tauri::command] fn delete_account(account_id: String) -> Result<AccountsStore, String> { accounts::delete_account(&account_id) }
#[tauri::command] fn get_account_skin_data_url(account_id: String) -> Result<Option<String>, String> { accounts::read_account_skin_data_url(&account_id) }

#[tauri::command] fn list_installed_versions(game_dir: Option<String>) -> Result<Vec<String>, String> {
    engine::list_installed_versions(game_dir)
}
#[tauri::command] async fn install_vanilla_version(app: AppHandle, state: State<'_, EngineState>, version_id: String) -> Result<(), String> {
    let engine = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || engine::run_install_vanilla(app, engine, version_id))
        .await
        .map_err(|e| format!("Error interno al instalar: {e}"))?
}
#[tauri::command] async fn launch_vanilla_version(app: AppHandle, state: State<'_, EngineState>, version_id: String) -> Result<(), String> {
    let engine = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || engine::run_launch_vanilla(app, engine, version_id))
        .await
        .map_err(|e| format!("Error interno al iniciar Minecraft: {e}"))?
}
#[tauri::command] fn cancel_engine_task(state: State<'_, EngineState>) -> Result<(), String> {
    state.cancel();
    Ok(())
}
#[tauri::command] fn get_engine_status(state: State<'_, EngineState>) -> EngineStatusSnapshot {
    state.snapshot()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(EngineState::new())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Some(window) = app.get_webview_window("main") {
                platform::configure_main_window(&window);
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_platform_window_info, get_app_version, get_system_memory_mb, get_default_game_dir,
            pick_folder, pick_java_file, get_cached_version_manifest, refresh_version_manifest,
            load_settings, save_settings, get_system_locale, get_app_data_dir,
            get_accounts, preview_offline_uuid, create_offline_account, set_active_account,
            set_account_skin, delete_account, get_account_skin_data_url,
            list_installed_versions, install_vanilla_version, launch_vanilla_version,
            cancel_engine_task, get_engine_status
        ])
        .run(tauri::generate_context!())
        .expect("error al iniciar Opal");
}