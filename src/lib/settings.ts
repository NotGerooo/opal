import { invoke } from "@tauri-apps/api/core";

export type ThemePreference = "system" | "dark" | "light";
export type ResolvedTheme = "dark" | "light";
export type LanguagePreference = "auto" | "es" | "en";
export type BackdropMode = "panorama" | "solid";

export interface AppSettings {
  theme: ThemePreference;
  language: LanguagePreference;
  backdrop: BackdropMode;
  panoramaId: string | null;
  panoramaRotation: boolean;
  glassBlur: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  language: "auto",
  backdrop: "panorama",
  panoramaId: null,
  panoramaRotation: true,
  glassBlur: 22,
};

const STORAGE_KEY = "opal.settings.v1";

function clampBlur(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.glassBlur;
  return Math.max(8, Math.min(36, Math.round(value)));
}

function sanitizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  const theme: ThemePreference =
    raw?.theme === "dark" || raw?.theme === "light" || raw?.theme === "system"
      ? raw.theme
      : DEFAULT_SETTINGS.theme;

  const language: LanguagePreference =
    raw?.language === "es" || raw?.language === "en" || raw?.language === "auto"
      ? raw.language
      : DEFAULT_SETTINGS.language;

  const backdrop: BackdropMode =
    raw?.backdrop === "panorama" || raw?.backdrop === "solid"
      ? raw.backdrop
      : DEFAULT_SETTINGS.backdrop;

  const panoramaId =
    typeof raw?.panoramaId === "string" && raw.panoramaId.trim().length > 0
      ? raw.panoramaId.trim()
      : null;

  const panoramaRotation =
    typeof raw?.panoramaRotation === "boolean"
      ? raw.panoramaRotation
      : DEFAULT_SETTINGS.panoramaRotation;

  return {
    theme,
    language,
    backdrop,
    panoramaId,
    panoramaRotation,
    glassBlur: clampBlur(raw?.glassBlur ?? DEFAULT_SETTINGS.glassBlur),
  };
}

export async function loadSettings(): Promise<{
  settings: AppSettings;
  error: string | null;
}> {
  try {
    const data = await invoke<AppSettings>("load_settings");
    const settings = sanitizeSettings(data);
    return { settings, error: null };
  } catch (err) {
    try {
      const cached = window.localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as Partial<AppSettings>;
        return { settings: sanitizeSettings(parsed), error: null };
      }
    } catch {
      // Sin caché disponible
    }
    const message = err instanceof Error ? err.message : String(err);
    return { settings: { ...DEFAULT_SETTINGS }, error: message };
  }
}

export async function saveSettings(
  next: AppSettings,
): Promise<{ settings: AppSettings; error: string | null }> {
  const sanitized = sanitizeSettings(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Almacenamiento local no disponible
  }

  try {
    const persisted = await invoke<AppSettings>("save_settings", {
      settings: sanitized,
    });
    return { settings: sanitizeSettings(persisted), error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { settings: sanitized, error: message };
  }
}

export async function getSystemLocale(): Promise<string | null> {
  try {
    return await invoke<string | null>("get_system_locale");
  } catch {
    return null;
  }
}

export async function getAppDataDir(): Promise<string | null> {
  try {
    return await invoke<string>("get_app_data_dir");
  } catch {
    return null;
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}