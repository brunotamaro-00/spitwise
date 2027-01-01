import { locale, t } from "@/i18n";

export function parseMoney(s: string): number {
  return Number(s);
}

export function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** Formato de números y fechas del idioma actual: `1.234,5` en castellano,
 *  `1,234.5` en inglés. */
export function intlLocale(): string {
  return locale === "es" ? "es-AR" : "en-US";
}

/** Número con el formato del idioma y `decimals` decimales fijos. */
function formatNumber(n: number, decimals: number): string {
  return n.toLocaleString(intlLocale(), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** ¿El monto es cero a efectos de mostrar? (tolerante a "0", "0.00", "-0"). */
export function isZeroMoney(s: string | null | undefined): boolean {
  if (s == null || s === "") return true;
  const n = Number(s);
  return Number.isNaN(n) || Math.abs(n) < 0.005;
}

/** Precisión monetaria según el rol de la cifra.
 *
 *  `cents` (default) es el estándar de plata: filas, sheet de detalle, balance,
 *  totales por día — donde los centavos son el dato.
 *
 *  `whole` es para las cifras grandes (hero, KPI, chips de ciudad, ritmo,
 *  cifras de apoyo): ahí el decimal es ruido y además no entra. Medido con
 *  Anton a 60px en un viewport de 402px, "USD 12.345,6" son 330,6px contra
 *  322px disponibles — el hero se partía en dos líneas pasando los 10.000.
 *  Sin decimales, "USD 123.456" mide 316,8px y entra. */
export type MoneyPrecision = "cents" | "whole";

const DECIMALS: Record<MoneyPrecision, number> = { cents: 2, whole: 0 };

export function formatUsd(s: string, precision: MoneyPrecision = "cents"): string {
  return `USD ${formatNumber(parseMoney(s), DECIMALS[precision])}`;
}

/** Monto en moneda original para las filas: "20,00", "20,50", "1.234,56". */
export function formatAmount(s: string, precision: MoneyPrecision = "cents"): string {
  return formatNumber(parseMoney(s), DECIMALS[precision]);
}

/** Número sin ceros de relleno: "2", "2,5", "1.234,56". Para etiquetas cortas
 *  donde el decimal fijo es ruido (badge de cashback: "2%", no "2,00%"). */
export function formatCompact(s: string): string {
  return parseMoney(s).toLocaleString(intlLocale(), { maximumFractionDigits: 2 });
}

/** Valor inicial del input al editar: entero => "20"; decimal => "20,50". */
export function toInputValue(s: string | null | undefined): string {
  if (s == null || s === "") return "";
  const n = Number(s);
  if (Number.isNaN(n)) return String(s);
  return Number.isInteger(n) ? String(n) : String(n).replace(".", separators().decimal);
}

/** Hoy en formato ISO (yyyy-mm-dd) en la zona horaria LOCAL del dispositivo.
 *  Nunca usar toISOString().slice(0,10): eso es UTC y después de medianoche
 *  local imputa el gasto al día equivocado. */
export function todayLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
}

/** Fecha corta sin corrimiento de zona horaria: "06/08" en castellano, "Aug 6"
 *  en inglés. Ahí el mes va con letras porque 06/08 es 6 de agosto para un
 *  británico y 8 de junio para un estadounidense. */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!m || !d) return iso;
  if (locale === "es") return `${d}/${m}`;
  return new Date(Number(y), Number(m) - 1, Number(d))
    .toLocaleDateString(intlLocale(), { month: "short", day: "numeric" });
}

/** Fecha completa: "03/08/2026" · "Aug 3, 2026". */
export function formatFullDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return locale === "es" ? `${d}/${m}/${y}` : `${formatShortDate(iso)}, ${y}`;
}

/** Encabezado de día: día de semana + fecha ("vie 06/08" · "Fri, Aug 6"),
 *  sin corrimiento de zona horaria. */
export function formatDayHeader(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const weekday = new Date(y, m - 1, d).toLocaleDateString(intlLocale(), { weekday: "short" });
  return `${weekday}${locale === "es" ? "" : ","} ${formatShortDate(iso)}`;
}

/** Día siguiente a una fecha pura YYYY-MM-DD, en la misma escala (sin husos). */
export function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

/** Encabezado de día de una lista: "Hoy", "Ayer" o "Vie 06/08" (en inglés, "Today",
 *  "Yesterday" o "Fri, Aug 6"). `today` es la
 *  fecha del viaje (`useTripToday`), no la del teléfono: en la demo el reloj
 *  está congelado y el del dispositivo nunca coincidiría. */
export function formatListDay(iso: string, today: string): string {
  if (iso === today) return t.common.today;
  if (nextDay(iso) === today) return t.common.yesterday;
  return capitalize(formatDayHeader(iso));
}

/** Separadores con los que se escribe un monto en el idioma actual. */
function separators(): { decimal: string; thousands: string } {
  return locale === "es"
    ? { decimal: ",", thousands: "." }
    : { decimal: ".", thousands: "," };
}

/** Filtra la entrada de un campo de monto: solo dígitos, coma y punto.
 *  Impide tipear letras u otros símbolos, y limita a 2 decimales después del
 *  separador decimal del idioma (la coma en castellano, el punto en inglés). */
export function sanitizeAmountInput(s: string): string {
  const clean = s.replace(/[^\d.,]/g, "");
  const at = clean.lastIndexOf(separators().decimal);
  if (at === -1) return clean;
  const decimals = clean.slice(at + 1).replace(/[.,]/g, "");
  return clean.slice(0, at + 1) + decimals.slice(0, 2);
}

/** El separador de miles sin decimal a la vista: grupos de 3 dígitos exactos
 *  ("1.500", "12.500", "1.234.500"; con coma en inglés). Es la única forma en
 *  que ese separador no es ambiguo: "20.50" (grupo de 2) sigue leyéndose como
 *  decimal, que es lo que tipea quien tiene el teclado en el otro idioma. */
const THOUSANDS_ONLY: Record<string, RegExp> = {
  ".": /^\d{1,3}(\.\d{3})+$/,
  ",": /^\d{1,3}(,\d{3})+$/,
};

/** Normaliza lo tipeado por el usuario a decimal con punto para el backend.
 *  En castellano acepta "20,50" y "1.234,50"; en inglés, "20.50" y "1,234.50".
 *  En los dos, el separador ajeno también vale como decimal ("20.50" en
 *  castellano, "20,50" en inglés): el teclado numérico del celular ofrece el de
 *  la región del teléfono, no el del idioma de la app.
 *
 *  Sin la regla de miles, tipear "1.500" (el separador de es-AR, que el
 *  teclado del celu ofrece igual que la coma) mandaba `1.5` al backend: un
 *  gasto de mil quinientos entraba como uno cincuenta, en silencio y sin
 *  error que lo delate. */
export function normalizeAmountInput(s: string): string {
  const text = s.trim();
  const { decimal, thousands } = separators();
  if (text.includes(decimal)) return text.replaceAll(thousands, "").replace(decimal, ".");
  if (THOUSANDS_ONLY[thousands].test(text)) return text.replaceAll(thousands, "");
  return text.replace(thousands, ".");
}

/** ¿El texto tipeado es un monto de plata usable (número finito y > 0)?
 *  Frena del lado del cliente lo que el backend rechaza con `Field(gt=0)`:
 *  sin esto, cargar `0` daba un round-trip que volvía con el texto crudo de
 *  Pydantic ("Input should be greater than 0") dentro de un sheet en
 *  castellano. */
export function isValidAmountInput(s: string): boolean {
  const n = Number(normalizeAmountInput(s));
  return Number.isFinite(n) && n > 0;
}
