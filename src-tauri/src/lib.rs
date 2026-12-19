mod platform;

use platform::PlatformWindowInfo;
use tauri::Manager;

#[tauri::command]
fn get_platform_window_info() -> PlatformWindowInfo {
    platform::window_info()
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
        .invoke_handler(tauri::generate_handler![get_platform_window_info])
        .run(tauri::generate_context!())
        .expect("error al iniciar Opal");
}
