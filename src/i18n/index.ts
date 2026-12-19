import { en } from "./en";
import { es } from "./es";
import type { Locale, Messages } from "./types";
import type { LanguagePreference } from "../lib/settings";

export type { Locale, Messages };

const DICTIONARIES: Record<Locale, Messages> = {
  es,
  en,
};

function parseLocaleTag(tag: string | null | undefined): Locale | null {
  if (!tag) return null;
  const normalized = tag.trim().toLowerCase();
  if (normalized.startsWith("es")) return "es";
  if (normalized.startsWith("en")) return "en";
  return null;
}

export function detectSystemLocale(osLocale?: string | null): Locale {
  const fromOs = parseLocaleTag(osLocale);
  if (fromOs) return fromOs;

  if (typeof navigator !== "undefined") {
    const fromBrowser = parseLocaleTag(navigator.language);
    if (fromBrowser) return fromBrowser;
  }

  return "es";
}

export function resolveLocale(
  preference: LanguagePreference,
  osLocale?: string | null,
): Locale {
  if (preference === "es" || preference === "en") return preference;
  return detectSystemLocale(osLocale);
}

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale];
}