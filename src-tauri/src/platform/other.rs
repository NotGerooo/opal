//! Implementación neutra para sistemas operativos no Windows.

use tauri::WebviewWindow;

use super::PlatformWindowInfo;

pub fn configure_main_window(_window: &WebviewWindow) {}

pub fn window_info() -> PlatformWindowInfo {
    PlatformWindowInfo {
        os: std::env::consts::OS.to_string(),
        glass_mode: "css-backdrop-filter".to_string(),
    }
}
