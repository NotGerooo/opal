# Opal — progreso

Este archivo es la memoria del proyecto entre chats. Se actualiza al terminar cada fase.

## Estado
- Fase actual: Fase 3 completada. Siguiente: Fase 4 (Motor del juego Vanilla y Java).

## Fases terminadas
- **Fase 0: Proyecto base y ventana de vidrio**
  - Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4, fuentes locales y ventana sin bordes con `Titlebar.tsx`.
- **Fase 1: Sistema de diseño y estructura (+ retoque sobrio Liquid Glass)**
  - Tokens centralizados en `src/styles/tokens.css` y `@theme inline` (`src/index.css`).
  - Componentes base en `src/components/ui/` con todos los estados, `Sidebar`, `SplashScreen`, `Backdrop` y `DevShowcase.tsx` (solo DEV).
  - Liquid Glass limpio con `backdrop-filter` y rim light de 1px sobrio.
- **Fase 2: Bienvenida y cuentas**
  - Backend Rust (`md5.rs`, `accounts.rs`, `lib.rs`), UUID offline v3, skins por defecto `steve`/`alex`, `WelcomeFlow`, `AccountCreateForm`, `CreateAccountModal` y `AccountSwitcher`.
- **Fase 3: Menú principal, Cuenta y Ajustes (interfaz y persistencia)**
  - Backend Rust: `system.rs` (RAM real + pickers nativos con `CREATE_NO_WINDOW`), `versions.rs` (consulta y caché atómica de `version_manifest_v2.json`), `config.rs` (ajustes completos y última versión/loader), `accounts.rs` (`delete_account`) y registro en `lib.rs`.
  - Frontend: `PlayPage.tsx`, `VersionDropdown.tsx`, `LoaderDropdown.tsx`, `InstallProgressBar.tsx`, `AccountPage.tsx` (lista, cambio, creación, eliminación confirmada, cambio de skin y pie legal/versión) y `SettingsPage.tsx` (Juego, Pantalla y Apariencia persistentes al instante).

## Decisiones técnicas importantes
- Sin crates nuevos en `Cargo.toml`: RAM vía Win32 FFI (`GlobalMemoryStatusEx`), manifiesto con `curl` y selectores nativos con PowerShell `-STA` (`CREATE_NO_WINDOW`).
- Caché local de versiones al instante con refresco en segundo plano.
- Instalación/lanzamiento simulados en `localStorage` durante Fase 3; motor real en Fase 4.

## Problemas conocidos y pendientes
- Selectores nativos implementados solo en Windows por ahora.
- Pendiente para Fase 4: motor real Vanilla, descargas paralelas con SHA-1 y Java automático.
- Pendiente para Fase 5: loaders reales.
- Pendiente para Fase 8: login real de Microsoft.

## Comandos útiles
- Validar frontend: `npm run build`
- Validar Rust: `cargo check --manifest-path "src-tauri/Cargo.toml"`
- Ver la app: `npm run tauri dev`
- Cerrar la app: `Get-Process opal -ErrorAction SilentlyContinue | Stop-Process -Force`