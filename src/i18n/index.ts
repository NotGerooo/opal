import es from "./es.json";
import en from "./en.json";

export type Locale = "es" | "en";
export type Messages = typeof es;

const catalogs: Record<Locale, Messages> = { es, en };

export function getMessages(locale: Locale): Messages {
  return catalogs[locale];
}
