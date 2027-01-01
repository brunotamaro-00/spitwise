import { locale } from "./index";

/* Textos que NO escribe el frontend: llegan de la API en castellano (catálogo de
 * categorías, paradas que sincroniza Andiamo, errores y gastos de la demo). La
 * base sigue en castellano y es la clave de todo (íconos, filtros, deep links);
 * acá solo se traduce lo que se **muestra**. Lo desconocido pasa tal cual: un
 * gasto que tipeó alguien no se toca. */

/** Mismas claves que `backend/app/categories/catalog.py`. Siguen lo que la
 *  categoría abarca, no la palabra: "Salidas" es ir a tomar algo, y "Comida" es
 *  sentarse a comer (el súper y el café tienen la suya). */
export const CATEGORY_EN: Record<string, string> = {
  Alojamiento: "Lodging",
  Comida: "Eating out",
  Cafetería: "Cafés",
  Supermercado: "Groceries",
  Transporte: "Transport",
  Actividades: "Activities",
  Compras: "Shopping",
  Salidas: "Nights out",
  Lavandería: "Laundry",
  Salud: "Health",
  Otros: "Other",
};

/** Solo los nombres que cambian en inglés. */
const CITY_EN: Record<string, string> = {
  Londres: "London",
  Edimburgo: "Edinburgh",
  Ámsterdam: "Amsterdam",
  París: "Paris",
  Lisboa: "Lisbon",
  Oporto: "Porto",
  Estrasburgo: "Strasbourg",
  Friburgo: "Freiburg",
  Zúrich: "Zurich",
  Ginebra: "Geneva",
  Lucerna: "Lucerne",
  Berna: "Bern",
  Múnich: "Munich",
  Berlín: "Berlin",
  Salzburgo: "Salzburg",
  Viena: "Vienna",
  Praga: "Prague",
  Cracovia: "Kraków",
  Varsovia: "Warsaw",
  Liubliana: "Ljubljana",
  Venecia: "Venice",
  Milán: "Milan",
  Turín: "Turin",
  Bolonia: "Bologna",
  Florencia: "Florence",
  Roma: "Rome",
  Nápoles: "Naples",
  Sicilia: "Sicily",
  Sevilla: "Seville",
  Bruselas: "Brussels",
  Brujas: "Bruges",
  Gante: "Ghent",
  "Margen flex": "Flex days",
};

const COUNTRY_EN: Record<string, string> = {
  "Reino Unido": "United Kingdom",
  Inglaterra: "England",
  Escocia: "Scotland",
  Irlanda: "Ireland",
  "Países Bajos": "Netherlands",
  Bélgica: "Belgium",
  Francia: "France",
  Alemania: "Germany",
  Suiza: "Switzerland",
  Chequia: "Czechia",
  "República Checa": "Czechia",
  Polonia: "Poland",
  Hungría: "Hungary",
  Eslovenia: "Slovenia",
  Croacia: "Croatia",
  Italia: "Italy",
  España: "Spain",
};

/** Lo que siembra la demo (`backend/scripts/demo_common.py` y
 *  `seed_demo_money.py`). `data.test.ts` lee esos scripts y falla si se suma un
 *  gasto nuevo sin su versión en inglés. */
export const DEMO_EN: Record<string, string> = {
  // Comida
  Cena: "Dinner",
  Almuerzo: "Lunch",
  "Fish & chips": "Fish & chips",
  Ramen: "Ramen",
  "Menú del día": "Set lunch",
  Pasta: "Pasta",
  Brunch: "Brunch",
  // Cafetería
  Café: "Coffee",
  "Café y medialunas": "Coffee and croissants",
  "Flat white": "Flat white",
  "Cortado y factura": "Cortado and a pastry",
  "Café para llevar": "Coffee to go",
  Merienda: "Afternoon snack",
  // Transporte
  Metro: "Metro",
  Bus: "Bus",
  "Tren local": "Local train",
  Bici: "Bike rental",
  "Uber corto": "Short Uber ride",
  // Actividades
  Museo: "Museum",
  "Tour a pie": "Walking tour",
  Mirador: "Viewpoint",
  Castillo: "Castle",
  "Free walking tour": "Free walking tour",
  // Compras
  Souvenir: "Souvenir",
  Souvenirs: "Souvenirs",
  Libro: "Book",
  Remera: "T-shirt",
  Postales: "Postcards",
  // Salidas
  Pub: "Pub",
  Birras: "Beers",
  Vinos: "Wine",
  Cóctel: "Cocktail",
  // Supermercado
  Provisiones: "Groceries",
  "Agua y snacks": "Water and snacks",
  "Desayuno hostel": "Hostel breakfast",
  Mercado: "Food market",
  // Salud
  Farmacia: "Pharmacy",
  Ibuprofeno: "Ibuprofen",
  "Protector solar": "Sunscreen",
  // Lavandería
  Lavandería: "Laundry",
  "Lavarropas del hostel": "Hostel washing machine",
  "Lavado y secado": "Wash and dry",
  // Otros
  "Casillero de equipaje": "Luggage locker",
  Propina: "Tip",
  "Baño público": "Public restroom",
  Candado: "Padlock",
  Gasto: "Expense",
  // Generales, prepagos y saldos
  "Vuelo BUE→LHR Smiles": "BUE→LHR flight with Smiles miles",
  "Vuelo MAD→BUE Plus Ultra": "MAD→BUE flight, Plus Ultra",
  "Seguro Pax Assistance": "Pax Assistance travel insurance",
  "Eurail Pass ×2": "Eurail Pass ×2",
  "eSIM datos 3,5 meses": "eSIM data, 3.5 months",
  "Compras Amazon (equipaje)": "Amazon order (travel gear)",
  "Airbnb — saldo (2/2)": "Airbnb, final payment (2/2)",
  "Le pasé 200 usd": "Sent 200 USD",
  // Lo escribe SettleDialog al registrar un pago.
  Saldo: "Settle-up",
};

const ERROR_EN: Record<string, string> = {
  "el cashback fijo no puede superar el monto del gasto":
    "Fixed cashback can't be more than the expense itself.",
  "cashback_value (pct) no puede superar 100": "Cashback can't be more than 100%.",
  "El gasto todavía no llegó a su fecha de pago": "This expense isn't due yet.",
  "El movimiento ya está confirmado": "This transaction is already confirmed.",
  "Movimiento no encontrado": "This transaction no longer exists.",
  "Presupuesto no encontrado": "This budget no longer exists.",
};

/** Los mapas son objetos literales: sin esto, un gasto llamado "constructor"
 *  devolvería una función de `Object.prototype`. */
function lookup(map: Record<string, string>, key: string): string | undefined {
  return Object.hasOwn(map, key) ? map[key] : undefined;
}

export function categoryLabel(name: string): string {
  return locale === "es" ? name : lookup(CATEGORY_EN, name) ?? name;
}

export function cityLabel(name: string): string {
  if (locale === "es") return name;
  // "Edimburgo (tránsito)": se vuelve a pasar por una ciudad ya visitada.
  const transit = / \(tránsito\)$/;
  if (transit.test(name)) return `${cityLabel(name.replace(transit, ""))} (transit)`;
  return lookup(CITY_EN, name) ?? name;
}

export function countryLabel(name: string): string {
  return locale === "es" ? name : lookup(COUNTRY_EN, name) ?? name;
}

/** Descripción de un gasto. Los de la demo son "Cena · Viena" o "Alojamiento
 *  Viena"; cualquier otra cosa la escribió una persona y queda como está. */
export function descriptionLabel(text: string): string {
  if (locale === "es") return text;
  const exact = lookup(DEMO_EN, text);
  if (exact) return exact;
  const [what, city, ...rest] = text.split(" · ");
  const known = city && rest.length === 0 ? lookup(DEMO_EN, what) : undefined;
  if (known) return `${known} · ${cityLabel(city)}`;
  const lodging = /^Alojamiento (.+)$/.exec(text);
  if (lodging) return `Lodging in ${cityLabel(lodging[1])}`;
  return text;
}

/** Motivo de un error de la API, o null si no hay traducción: ahí conviene el
 *  texto de la pantalla, que está en el idioma correcto. */
export function errorLabel(detail: string): string | null {
  return locale === "es" ? detail : lookup(ERROR_EN, detail) ?? null;
}
