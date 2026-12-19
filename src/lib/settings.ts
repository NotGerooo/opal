import { invoke } from "@tauri-apps/api/core";
import type { LoaderId } from "./loaders";

export type ThemePreference = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";
export type LanguagePreference = "auto" | "es" | "en";
export type BackdropMode = "panorama" | "solid";
export type JavaMode = "auto" | "manual";

export interface AppSettings {
  theme: ThemePreference;
  language: LanguagePreference;
  backdrop: BackdropMode;
  panoramaId: string | null;
  panoramaRotation: boolean;
  glassBlur: number;
  ramMb: number;
  javaMode: JavaMode;
  javaPath: string | null;
  gameDir: string | null;
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
  closeOnLaunch: boolean;
  lastVersion: string | null;
  lastLoader: LoaderId;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  language: "auto",
  backdrop: "panorama",
  panoramaId: null,
  panoramaRotation: true,
  glassBlur: 22,
  ramMb: 4096,
  javaMode: "auto",
  javaPath: null,
  gameDir: null,
  resolutionWidth: 1280,
  resolutionHeight: 720,
  fullscreen: false,
  closeOnLaunch: false,
  lastVersion: null,
  lastLoader: "vanilla",
};

const STORAGE_KEY = "opal.settings.v2";
const isLoader = (v: unknown): v is LoaderId =>
  v === "vanilla" || v === "fabric" || v === "forge" || v === "neoforge" || v === "quilt";
const clamp = (v: number, min: number, max: number, fb: number) =>
  Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : fb;
const cleanOpt = (v: unknown): string | null =>
  typeof v === "string" && v.trim().length > 0 ? v.trim() : null;

function sanitize(raw: Partial<AppSettings> | null | undefined): AppSettings {
  return {
    theme: raw?.theme === "dark" || raw?.theme === "light" || raw?.theme === "system" ? raw.theme : "system",
    language: raw?.language === "es" || raw?.language === "en" || raw?.language === "auto" ? raw.language : "auto",
    backdrop: raw?.backdrop === "panorama" || raw?.backdrop === "solid" ? raw.backdrop : "panorama",
    panoramaId: cleanOpt(raw?.panoramaId),
    panoramaRotation: typeof raw?.panoramaRotation === "boolean" ? raw.panoramaRotation : true,
    glassBlur: clamp(raw?.glassBlur ?? 22, 8, 36, 22),
    ramMb: clamp(raw?.ramMb ?? 4096, 1024, 131072, 4096),
    javaMode: raw?.javaMode === "manual" || raw?.javaMode === "auto" ? raw.javaMode : "auto",
    javaPath: cleanOpt(raw?.javaPath),
    gameDir: cleanOpt(raw?.gameDir),
    resolutionWidth: clamp(raw?.resolutionWidth ?? 1280, 640, 7680, 1280),
    resolutionHeight: clamp(raw?.resolutionHeight ?? 720, 480, 4320, 720),
    fullscreen: typeof raw?.fullscreen === "boolean" ? raw.fullscreen : false,
    closeOnLaunch: typeof raw?.closeOnLaunch === "boolean" ? raw.closeOnLaunch : false,
    lastVersion: cleanOpt(raw?.lastVersion),
    lastLoader: isLoader(raw?.lastLoader) ? raw.lastLoader : "vanilla",
  };
}

export async function loadSettings(): Promise<{ settings: AppSettings; error: string | null }> {
  try {
    return { settings: sanitize(await invoke<AppSettings>("load_settings")), error: null };
  } catch (err) {
    try {
      const c = window.localStorage.getItem(STORAGE_KEY);
      if (c) return { settings: sanitize(JSON.parse(c) as Partial<AppSettings>), error: null };
    } catch {}
    return { settings: { ...DEFAULT_SETTINGS }, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function saveSettings(next: AppSettings): Promise<{ settings: AppSettings; error: string | null }> {
  const s = sanitize(next);
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
  try {
    return { settings: sanitize(await invoke<AppSettings>("save_settings", { settings: s })), error: null };
  } catch (err) {
    return { settings: s, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function getSystemLocale(): Promise<string | null> {
  try { return await invoke<string | null>("get_system_locale"); } catch { return null; }
}
export async function getAppVersion(): Promise<string> {
  try { return await invoke<string>("get_app_version"); } catch { return "0.1.0"; }
}
export async function getSystemMemoryMb(): Promise<number> {
  try {
    const mb = await invoke<number>("get_system_memory_mb");
    return Number.isFinite(mb) && mb >= 1024 ? mb : 8192;
  } catch { return 8192; }
}
export async function getDefaultGameDir(): Promise<string | null> {
  try { return await invoke<string>("get_default_game_dir"); } catch { return null; }
}
export const pickFolder = (initialDir: string | null, title: string) =>
  invoke<string | null>("pick_folder", { initialDir, title });
export const pickJavaFile = (title: string) =>
  invoke<string | null>("pick_java_file", { title });
export const resolveTheme = (pref: ThemePreference, systemDark: boolean): ResolvedTheme =>
  pref === "system" ? (systemDark ? "dark" : "light") : pref;