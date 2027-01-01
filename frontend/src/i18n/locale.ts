/** Regla de idioma: castellano en España y la Latinoamérica hispanohablante,
 *  inglés en el resto del mundo, **incluido Brasil**. */
export type Locale = "es" | "en";

/** ISO 3166-1 de los países que ven la app en castellano. */
export const ES_COUNTRIES = new Set([
  "AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "ES", "GT", "HN",
  "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE",
]);

/** Husos horarios de esos mismos países. Sirven para acertar el primer render
 *  sin esperar a la red: el país real (por IP) llega después, con la config. */
const ES_TIME_ZONES = new Set([
  // Argentina: además de los America/Argentina/* de abajo.
  "America/Buenos_Aires", "America/Catamarca", "America/Cordoba", "America/Jujuy",
  "America/Mendoza", "America/Rosario",
  "America/La_Paz",
  "America/Santiago", "America/Punta_Arenas", "America/Coyhaique", "Pacific/Easter",
  "America/Bogota", "America/Costa_Rica", "America/Havana", "America/Santo_Domingo",
  "America/Guayaquil", "Pacific/Galapagos",
  "Europe/Madrid", "Atlantic/Canary", "Africa/Ceuta",
  "America/Guatemala", "America/Tegucigalpa",
  "America/Mexico_City", "America/Cancun", "America/Merida", "America/Monterrey",
  "America/Matamoros", "America/Chihuahua", "America/Ciudad_Juarez", "America/Ojinaga",
  "America/Mazatlan", "America/Bahia_Banderas", "America/Hermosillo", "America/Tijuana",
  "America/Ensenada", "America/Santa_Isabel",
  "America/Managua", "America/Panama", "America/Lima", "America/Puerto_Rico",
  "America/Asuncion", "America/El_Salvador", "America/Montevideo", "America/Caracas",
]);

export function localeForCountry(country: string): Locale {
  return ES_COUNTRIES.has(country.toUpperCase()) ? "es" : "en";
}

export function localeForTimeZone(timeZone: string | undefined): Locale {
  if (!timeZone) return "en";
  return timeZone.startsWith("America/Argentina/") || ES_TIME_ZONES.has(timeZone) ? "es" : "en";
}

export function isLocale(v: unknown): v is Locale {
  return v === "es" || v === "en";
}
