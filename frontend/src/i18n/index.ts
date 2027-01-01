import { useSyncExternalStore } from "react";

import { en } from "./en";
import { es, type Messages } from "./es";
import { isLocale, type Locale, localeForCountry, localeForTimeZone } from "./locale";

export type { Locale } from "./locale";

const MESSAGES: Record<Locale, Messages> = { es, en };
/** Idioma elegido a mano: le gana a todo. */
const CHOICE_KEY = "spitwise_lang";
/** Último país que informó el server, para arrancar ya en el idioma correcto. */
const COUNTRY_KEY = "spitwise_country";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // Safari en modo privado
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sin memoria: la próxima visita se vuelve a detectar */
  }
}

/** `?lang=en` deja un link que abre siempre en ese idioma (CV, LinkedIn). */
function langParam(): Locale | null {
  const v = new URLSearchParams(window.location.search).get("lang");
  return isLocale(v) ? v : null;
}

function initialLocale(): Locale {
  const fromLink = langParam();
  if (fromLink) {
    write(CHOICE_KEY, fromLink);
    return fromLink;
  }
  const chosen = read(CHOICE_KEY);
  if (isLocale(chosen)) return chosen;
  const country = read(COUNTRY_KEY);
  if (country) return localeForCountry(country);
  return localeForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
}

/** Idioma actual y sus textos. Son *live bindings*: se leen al renderizar
 *  (`t.nav.home`), **nunca** en una constante a nivel módulo, porque ahí
 *  quedarían congelados en el idioma con el que arrancó la app. */
export let locale: Locale = initialLocale();
export let t: Messages = MESSAGES[locale];

const listeners = new Set<() => void>();

function syncDocument() {
  // `lang` también evita que el navegador ofrezca traducir lo ya traducido.
  document.documentElement.lang = locale;
  document.title = t.meta.title;
}
syncDocument();

export function setLocale(next: Locale) {
  if (next === locale) return;
  locale = next;
  t = MESSAGES[next];
  syncDocument();
  listeners.forEach((fn) => fn());
}

/** El usuario cambió el idioma a mano: se recuerda en este dispositivo. */
export function chooseLocale(next: Locale) {
  write(CHOICE_KEY, next);
  setLocale(next);
}

/** Llegó el país por IP: manda sobre el huso horario, no sobre la elección. */
export function applyCountry(country: string) {
  write(COUNTRY_KEY, country);
  if (!isLocale(read(CHOICE_KEY))) setLocale(localeForCountry(country));
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => locale,
  );
}
