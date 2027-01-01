import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { CATEGORY_META } from "@/lib/chartTheme";

import {
  CATEGORY_EN, categoryLabel, cityLabel, countryLabel, DEMO_EN, descriptionLabel,
} from "./data";
import { setLocale } from "./index";

const script = (name: string) =>
  readFileSync(resolve(process.cwd(), "../backend/scripts", name), "utf8");

afterEach(() => setLocale("es"));

describe("textos que vienen de la API", () => {
  it("en castellano no toca nada", () => {
    expect(categoryLabel("Salidas")).toBe("Salidas");
    expect(descriptionLabel("Cena · Viena")).toBe("Cena · Viena");
  });

  it("en inglés traduce lo conocido", () => {
    setLocale("en");
    expect(categoryLabel("Salidas")).toBe("Nights out");
    expect(cityLabel("Londres")).toBe("London");
    expect(cityLabel("Edimburgo (tránsito)")).toBe("Edinburgh (transit)");
    expect(countryLabel("Países Bajos")).toBe("Netherlands");
    expect(descriptionLabel("Cena · Viena")).toBe("Dinner · Vienna");
    expect(descriptionLabel("Alojamiento París")).toBe("Lodging in Paris");
  });

  it("lo que escribió una persona queda como está", () => {
    setLocale("en");
    for (const text of ["Cena con los tíos", "Regalo · mamá", "constructor", "York"]) {
      expect(descriptionLabel(text)).toBe(text);
    }
    expect(cityLabel("Highlands")).toBe("Highlands");
  });

  it("cada categoría del catálogo tiene su nombre en inglés", () => {
    expect(Object.keys(CATEGORY_EN).sort()).toEqual(Object.keys(CATEGORY_META).sort());
  });

  // Un gasto nuevo en el seed sin traducir aparecería en castellano en la demo.
  it("cada gasto de la demo tiene su versión en inglés", () => {
    const common = script("demo_common.py");
    const samples = common.slice(common.indexOf("samples = {"), common.indexOf("return f\"{random.choice"));
    const fromLists = [...samples.replace(/#.*$/gm, "").matchAll(/\[([^\]]*)\]/g)]
      .flatMap((list) => [...list[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]));

    const money = script("seed_demo_money.py");
    const literal = [...money.matchAll(/"(?:shared|payer_only)",\s*"([^"]+)"/g)].map((m) => m[1]);
    const settlement = [...money.matchAll(/description="([^"]+)"/g)].map((m) => m[1]);
    const perCity = [...(common + money).matchAll(/f"([^"{·]+) · \{stop\.name\}"/g)].map((m) => m[1]);

    expect(fromLists.length).toBeGreaterThan(35);
    expect(literal.length).toBeGreaterThan(10);
    expect(perCity.length).toBe(3);
    const missing = [...fromLists, ...literal, ...settlement, ...perCity]
      .filter((text) => !Object.hasOwn(DEMO_EN, text));
    expect(missing).toEqual([]);
  });
});
