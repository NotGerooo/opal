# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 2 completada. Siguiente: Fase 3 (Menú principal, Cuenta y Ajustes).

## Fases terminadas
- **Fase 0: Proyecto base y ventana de vidrio**
  - Creado proyecto base con Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4.
  - Integradas librerías de diseño (`motion`, `@phosphor-icons/react`) y fuentes locales (`@fontsource` para Bricolage Grotesque y Hanken Grotesk).
  - Configurada ventana sin bordes (`decorations: false`, `transparent: true`, `shadow: true`), centrada, con tamaño 1060x660 y mínimo 900x580.
  - Creada barra de título propia (`Titlebar.tsx`) con logo geométrico (`OpalMark`), zona de arrastre y botones nativos de ventana.

- **Fase 1: Sistema de diseño y estructura (+ retoque sobrio Liquid Glass)**
  - Tokens de diseño en `src/styles/tokens.css` y `@theme inline` (`src/index.css`): temas oscuro/claro, colores propios de los 5 loaders, radios, espaciado, blur y curvas.
  - Componentes base propios en `src/components/ui/` con todos los estados (`GlassSurface`, `Button`, `IconButton`, `TextField`, `Dropdown`, `Switch`, `Slider`, `ProgressBar`, `Tooltip`, `Modal`, `LoaderBadge`/`LoaderMark`).
  - Estructura con `Titlebar`, `Sidebar` estrecha, `SplashScreen` mínimo y `Backdrop` leyendo `/panoramas/manifest.json` con 3 panoramas SVG planos y alternativa sólida.
  - Retoque final Liquid Glass: eliminados `useSpecularPointer`, `LiquidGlassDefs`, halos radiales del cursor y `feTurbulence`; `backdrop-filter` limpio con saturación contenida y rim light de 1px sobrio; corregido layout de `TextField` en estados `Cargando` y `Deshabilitado`.

- **Fase 2: Bienvenida y cuentas**
  - **Backend Rust (`src-tauri/src/`):**
    - `md5.rs`: implementación RFC 1321 MD5 propia sin crates externos + `offline_uuid_v3("OfflinePlayer:<nombre>")` y paridad `steve`/`alex` equivalente a `UUID.hashCode() & 1`.
    - `accounts.rs`: validación estricta (3–16 chars `[A-Za-z0-9_]`), persistencia atómica en `%APPDATA%\Opal\accounts.json` (nombre, UUID, tipo `offline`/`microsoft`, ruta de skin, cuenta activa), validación de cabecera PNG (`64x64` o `64x32`, máx. 2 MB), copia segura en `%APPDATA%\Opal\skins\{uuid}.png`, lectura como data URL base64 y cambio de cuenta activa/skin.
    - Comandos registrados en `lib.rs`: `get_accounts`, `preview_offline_uuid`, `create_offline_account`, `set_active_account`, `set_account_skin`, `get_account_skin_data_url`.
  - **Skins por defecto:** `public/skins/steve.png` y `public/skins/alex.png` (64×64 RGBA PNG originales generados localmente).
  - **Frontend UI (ES/EN completo, cero texto fijo):**
    - `SkinHeadCanvas.tsx`: vista previa pixel-perfect de cabeza (base + sombrero) en `<canvas>` sin suavizado.
    - `AccountCreateForm.tsx`: flujo reutilizable nombre → skin (drag & drop o botón PNG, seguir sin skin o guardar skin). Botón Microsoft deshabilitado como `"Disponible pronto"`.
    - `WelcomeFlow.tsx`: animación sobria de ópalo (~3.4 s) + `"Opal"`, saltable con clic o tecla.
    - `CreateAccountModal.tsx`: modal para crear otra cuenta sin repetir la animación de bienvenida.
    - `AccountSwitcher.tsx`: selector arriba a la derecha con cabeza de skin, nombre, cambio de cuenta y acceso a crear nueva cuenta.
    - `AccountPlaceholder.tsx`: perfil activo con UUID offline, cambio de skin, creación de cuenta y aviso legal.
    - `App.tsx`: sin cuentas → bienvenida; con cuentas → menú principal base con selector.

## Decisiones técnicas importantes
- Liquid Glass basado exclusivamente en `backdrop-filter` limpio + rim light de 1px (sin `feTurbulence` ni halos del mouse).
- UUID offline v3, validación de cabecera PNG y base64 implementados en Rust puro sin añadir dependencias externas para mantener rápida la compilación.
- Skins por defecto originales 64×64 RGBA PNG para evitar assets con derechos de terceros.
- Skins personalizadas servidas como data URL base64 desde Rust para evitar problemas de CORS o protocolos custom en WebView2.

## Problemas conocidos y pendientes
- Pendiente para Fase 3: menú principal definitivo de Jugar (botón, dropdown de versiones con filtros y selector de loader), Cuenta completa y Ajustes completos (RAM, Java, carpeta, resolución, pantalla completa, cerrar al jugar).
- Pendiente para Fase 8: login real de Microsoft (actualmente marcado como `"Disponible pronto"`).

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path "src-tauri/Cargo.toml"`
- Ver la app en desarrollo: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`