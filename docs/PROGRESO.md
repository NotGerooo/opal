# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 0 completada. Siguiente: Fase 1.

## Fases terminadas
- **Fase 0: Proyecto base y ventana de vidrio**
  - Creado proyecto base con Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4.
  - Integradas librerías de diseño (`motion`, `@phosphor-icons/react`) y fuentes locales (`@fontsource` para Bricolage Grotesque y Hanken Grotesk).
  - Configurada ventana sin bordes (`decorations: false`, `transparent: true`, `shadow: true`), centrada, con tamaño 1060x660 y mínimo 900x580.
  - Creada barra de título propia (`Titlebar.tsx`) con logo geométrico (`OpalMark`), título, zona de arrastre y botones de minimizar, maximizar/restaurar y cerrar con hover de cierre dedicado.
  - Resuelto el riesgo técnico de vidrio en Windows: se descartó Acrylic nativo debido a lag al arrastrar y problemas de recorte en WebView2; se implementó con éxito el efecto Liquid Glass por CSS (`backdrop-filter`) acelerado por GPU sobre un panorama dinámico de fondo.
  - Creada pantalla de prueba interactiva (`GlassTestCard.tsx`) con selección de tema (oscuro/claro), selector de fondo (panorama con deriva lenta vs color sólido) y control deslizante de intensidad de desenfoque, soportando español e inglés.
  - Configurado perfil de desarrollo de Cargo (`[profile.dev]`) con debug reducido (`line-tables-only`), incremental activado y dependencias optimizadas, logrando un tiempo de `cargo check` en segunda ejecución de ~1.2 a 1.5 segundos.
  - Configurado `.gitignore` exhaustivo y creado repositorio en GitHub (`NotGerooo/opal`) con commit y push iniciales.

## Decisiones técnicas importantes
- El efecto de vidrio en Windows se renderiza mediante CSS `backdrop-filter` sobre superficie translúcida para garantizar 60 fps estables al arrastrar y esquinas redondeadas perfectas, evitando las limitaciones de DWM Acrylic in WebView2.
- Modularización en Rust del código específico de plataforma (`src-tauri/src/platform/`) para facilitar un futuro porte a Linux y macOS.

## Problemas conocidos y pendientes
- Ninguno por ahora.

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path src-tauri/Cargo.toml`
- Ver la app en desarrollo: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`

