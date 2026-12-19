# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 1 completada. Siguiente: Fase 2 (Bienvenida y cuentas).

## Fases terminadas
- **Fase 0: Proyecto base y ventana de vidrio**
  - Creado proyecto base con Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4.
  - Integradas librerías de diseño (`motion`, `@phosphor-icons/react`) y fuentes locales (`@fontsource` para Bricolage Grotesque y Hanken Grotesk).
  - Configurada ventana sin bordes (`decorations: false`, `transparent: true`, `shadow: true`), centrada, con tamaño 1060x660 y mínimo 900x580.
  - Creada barra de título propia (`Titlebar.tsx`) con logo geométrico (`OpalMark`), título, zona de arrastre y botones de minimizar, maximizar/restaurar y cerrar.
  - Validado el efecto Liquid Glass mediante CSS `backdrop-filter` sobre panorama dinámico de fondo.
  - Configurado perfil de desarrollo rápido de Cargo y repositorio GitHub (`NotGerooo/opal`).

- **Fase 1: Sistema de diseño y estructura**
  - Definidos todos los tokens de diseño en `src/styles/tokens.css` y mapeados en Tailwind v4 (`@theme inline` en `src/index.css`): temas oscuro y claro, colores propios de los 5 loaders (Vanilla, Fabric, Forge, NeoForge, Quilt), radios por jerarquía, espaciado, niveles de desenfoque, bordes de luz, sombras discretas, duraciones y curvas.
  - Creados los componentes base propios en `src/components/ui/` con estados completos (normal, hover, presionado, foco por teclado, deshabilitado, cargando y error): `GlassSurface`, `Button`, `IconButton`, `TextField`, `Dropdown` (animado con búsqueda y teclado), `Switch`, `Slider`, `ProgressBar`, `Tooltip`, `Modal` y `LoaderBadge`/`LoaderMark`.
  - Montada la estructura principal: `Titlebar` refinada (conserva `OpalMark`), `Sidebar` estrecha (Jugar y Cuenta arriba; Ajustes abajo; acceso a la página DEV solo en desarrollo), transiciones de página con `motion` y `Backdrop` leyendo `/panoramas/manifest.json` con rotación suave y alternativa sólida.
  - Creados 3 panoramas neutros libres de derechos en SVG plano sin degradados (`horizon-slate.svg`, `horizon-obsidian.svg`, `horizon-limestone.svg`) y su `manifest.json`.
  - Implementada pantalla de carga mínima de arranque (`SplashScreen.tsx`).
  - Estructurada internacionalización español/inglés en `src/i18n/` con detección automática del idioma del sistema y cero texto fijo en componentes.
  - Implementada persistencia multiplataforma de preferencias en Rust (`src-tauri/src/config.rs`) con escritura atómica en `%APPDATA%\Opal\settings.json` (tema sistema/oscuro/claro, idioma, fondo, escena, rotación y desenfoque).
  - Añadida página temporal solo de desarrollo (`src/pages/DevShowcase.tsx`, carga perezosa) para revisar todos los componentes y estados.
  - Eliminados archivos temporales de Fase 0 (`GlassTestCard.tsx`, `src/i18n.ts`).

## Decisiones técnicas importantes
- Sin degradados en toda la interfaz ni en los panoramas de relleno (SVG de planos sólidos + desenfoque CSS).
- Persistencia en Rust sin añadir crates extra (`std::fs` + `serde_json`), con escritura atómica (`settings.json.tmp` → rename) y fallback a `localStorage` fuera de Tauri.
- Los modales se renderizan mediante portal en `#opal-modal-root` dentro del marco redondeado para respetar las esquinas de la ventana.
- Los colores de los 5 loaders se distinguen entre sí sin recurrir a tonos neón; Quilt usa azul pizarra sobrio para armonizar con Vanilla/Fabric/Forge/NeoForge.
- Detección de idioma mediante variables de entorno en Rust + `navigator.language` en WebView2 para costo cero en el arranque.

## Problemas conocidos y pendientes
- Ninguno por ahora.
- Pendiente para Fase 2: animación de bienvenida, creación de cuenta offline con skin/avatar y almacenamiento de cuentas.
- Pendiente para Fase 3: pantalla definitiva de Jugar (botón, dropdown de versiones y selector de loader), Cuenta y Ajustes completos.

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path "src-tauri/Cargo.toml"`
- Ver la app en desarrollo: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`