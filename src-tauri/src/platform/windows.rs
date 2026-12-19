//! Ajustes específicos de Windows.
//!
//! En Fase 0 se evaluó Acrylic nativo frente a vidrio por CSS (`backdrop-filter`)
//! sobre ventana sin bordes transparente. Acrylic nativo introduce latencia visible
//! al arrastrar y complica el recorte de esquinas redondeadas en WebView2.
//! Por ello se mantiene la ventana sin efecto DWM invasivo y el efecto Liquid Glass
//! se renderiza por CSS acelerado por GPU sobre el panorama interno.

use tauri::WebviewWindow;

use super::PlatformWindowInfo;

pub fn configure_main_window(_window: &WebviewWindow) {
    // La ventana usa decorations: false, transparent: true y shadow: true desde tauri.conf.json.
    // No aplicamos Acrylic/Mica nativo para mantener 60 fps al arrastrar y esquinas limpias.
}

pub fn window_info() -> PlatformWindowInfo {
    PlatformWindowInfo {
        os: "windows".to_string(),
        glass_mode: "css-backdrop-filter".to_string(),
    }
}
