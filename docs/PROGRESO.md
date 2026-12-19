# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 4 completada. Siguiente: Fase 5 (Loaders: Fabric, Forge, NeoForge, Quilt).

## Fases terminadas
- **Fase 0: Proyecto base y ventana de vidrio**
  - Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4, fuentes locales y ventana sin bordes con `Titlebar.tsx`.
- **Fase 1: Sistema de diseño y estructura (+ retoque sobrio Liquid Glass)**
  - Tokens centralizados en `src/styles/tokens.css` y `@theme inline` (`src/index.css`).
  - Componentes base en `src/components/ui/` con todos los estados, `Sidebar`, `SplashScreen`, `Backdrop` y `DevShowcase.tsx` (solo DEV).
- **Fase 2: Bienvenida y cuentas**
  - Backend Rust (`md5.rs`, `accounts.rs`, `lib.rs`), UUID offline v3, skins por defecto `steve`/`alex`, `WelcomeFlow`, `AccountCreateForm`, `CreateAccountModal` y `AccountSwitcher`.
- **Fase 3: Menú principal, Cuenta y Ajustes (interfaz y persistencia)**
  - Backend Rust: `system.rs`, `versions.rs`, `config.rs`, `accounts.rs` (`delete_account`) y registro en `lib.rs`.
  - Frontend: `PlayPage.tsx`, `VersionDropdown.tsx`, `LoaderDropdown.tsx`, `InstallProgressBar.tsx`, `AccountPage.tsx` y `SettingsPage.tsx`.
- **Fase 4: Motor del juego Vanilla y Java**
  - Descargador paralelo en Rust (`downloader.rs`, `hash.rs`) con verificación SHA-1/SHA-256, reintentos, reanudación HTTP `Range` y cancelación.
  - Meta e instalación Vanilla (`vanilla_meta.rs`): JSON de versión, cliente, librerías por reglas de SO/arquitectura, natives, índice de assets y assets virtuales/legacy.
  - Java automático (`java.rs`): detección local (`%APPDATA%\Opal\runtime` y sistema), descarga oficial de Mojang o fallback Temurin Adoptium.
  - Lanzamiento y logs (`launch.rs`, `engine.rs`): argumentos JVM/juego, RAM, resolución/pantalla completa, cuenta offline, logs en `%APPDATA%\Opal\logs`, monitoreo de cierre y `closeOnLaunch`.
  - UI conectada en `PlayPage.tsx`, `App.tsx`, `src/lib/engine.ts`, `src/lib/versions.ts` e `i18n` (ES/EN).

## Decisiones técnicas importantes
- Crates añadidos al motor: `ureq`, `zip` (`deflate`), `sha1`, `sha2` con descargas concurrentes vía `std::thread::scope` para mantener rápida la compilación dev.
- Java automático prioriza runtimes existentes en `runtime/` o en el sistema; si falta, descarga Mojang runtime o Adoptium Temurin ZIP con SHA-256.
- Errores del motor devueltos como códigos (`ERR_OFFLINE`, `ERR_DISK_FULL`, `ERR_HASH`, `ERR_JAVA_MANUAL`, `ERR_CRASH`) traducidos a mensajes claros en español e inglés.

## Problemas conocidos y pendientes
- Loaders (`fabric`, `forge`, `neoforge`, `quilt`) bloqueados con aviso hasta Fase 5.
- Skins personalizadas dentro del juego offline pendiente para Fase 6.
- Login real de Microsoft pendiente para Fase 8.

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path "src-tauri\Cargo.toml"`
- Ver la app: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`