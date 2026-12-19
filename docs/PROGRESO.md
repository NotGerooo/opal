# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 1 completada (con ajuste visual de Liquid Glass óptico estilo Apple). Siguiente: Fase 2 (Bienvenida y cuentas).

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
  - **Ajuste visual post-Fase 1 (Liquid Glass óptico estilo Apple):**
    - Añadidos filtros SVG reutilizables de refracción suave (`src/components/LiquidGlassDefs.tsx`: `#opal-lens-control`, `#opal-lens-surface`, `#opal-lens-elevated`) con `feTurbulence` + `feGaussianBlur` (`edgeMode="duplicate"`) + `feDisplacementMap`, aplicados vía `backdrop-filter` cuando `[data-refraction="on"]` (auto-detectado por `CSS.supports`) y con fallback CSS limpio.
    - Incorporado doble rim light especular (`inset 1px 1px 0` superior/izquierdo + rebote inferior/derecho), caída interna de profundidad y micro-reflejo óptico monocromo al mover el cursor (`src/hooks/useSpecularPointer.ts`, sin re-renders y respetando `prefers-reduced-motion`).
    - Recalibración óptica: menor opacidad lechosa, `saturate(185%)`–`190%`, `brightness()`/`contrast()` sutiles y blur proporcional por jerarquía (`calc(var(--glass-blur) * factor)`) manteniendo compatibilidad con el deslizador de Ajustes.
    - Refinados `Button`, `IconButton`, `Dropdown`, `Switch`, `Modal` y pills de `SettingsPlaceholder` como lentes líquidas reales, y añadida franja de refracción directa + alternador SVG/CSS en `DevShowcase.tsx`.
    - Añadidas líneas arquitectónicas y aristas finas en los 3 panoramas SVG (siguen siendo planos y sin degradados) para que la refracción óptica sea visible en reposo y movimiento.

## Decisiones técnicas importantes
- Sin degradados decorativos en toda la interfaz ni en los panoramas (SVG de planos sólidos + líneas finas). El único `radial-gradient` permitido es el micro-reflejo especular monocromo invisible en reposo (`opacity: 0`) que sigue al cursor al pasar por encima.
- La refracción SVG se aplica solo a `backdrop-filter` (nunca al texto interior), por lo que tipografía e íconos permanecen nítidos.
- `useSpecularPointer` escribe `--spec-x` / `--spec-y` directo en el DOM para evitar re-renders de React y mantener 60 fps.
- Persistencia en Rust sin añadir crates extra (`std::fs` + `serde_json`), con escritura atómica (`settings.json.tmp` → rename) y fallback a `localStorage` fuera de Tauri.
- Los modales se renderizan mediante portal en `#opal-modal-root` dentro del marco redondeado para respetar las esquinas de la ventana.

## Problemas conocidos y pendientes
- Verificar visualmente en WebView2 que la refracción SVG (`[data-refraction="on"]`) rinda fluida al arrastrar y redimensionar; existe alternador SVG/CSS en la vista DEV para comparar.
- Pendiente para Fase 2: animación de bienvenida, creación de cuenta offline con skin/avatar y almacenamiento de cuentas.
- Pendiente para Fase 3: pantalla definitiva de Jugar (botón, dropdown de versiones y selector de loader), Cuenta y Ajustes completos.

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path "src-tauri/Cargo.toml"`
- Ver la app en desarrollo: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`