//! Utilidades dependientes del sistema operativo aisladas para facilitar
//! un futuro porte a Linux y macOS.

#[cfg(target_os = "windows")]
mod windows;

#[cfg(not(target_os = "windows"))]
mod other;

use serde::Serialize;
use tauri::WebviewWindow;

/// Información básica de la plataforma usada por la ventana de prueba.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformWindowInfo {
    pub os: String,
    pub glass_mode: String,
}

/// Configura la ventana principal según el sistema operativo.
pub fn configure_main_window(window: &WebviewWindow) {
    #[cfg(target_os = "windows")]
    windows::configure_main_window(window);

    #[cfg(not(target_os = "windows"))]
    other::configure_main_window(window);
}

/// Devuelve el modo de vidrio y la plataforma actual.
pub fn window_info() -> PlatformWindowInfo {
    #[cfg(target_os = "windows")]
    return windows::window_info();

    #[cfg(not(target_os = "windows"))]
    return other::window_info();
}
