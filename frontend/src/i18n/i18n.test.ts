import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { localeForCountry, localeForTimeZone } from "./locale";

describe("idioma por país", () => {
  it("castellano en Latinoamérica hispana y España", () => {
    for (const cc of ["AR", "MX", "CO", "CL", "UY", "PE", "ES", "es"]) {
      expect(localeForCountry(cc)).toBe("es");
    }
  });
  it("inglés en Brasil y en el resto del mundo", () => {
    for (const cc of ["BR", "US", "GB", "FR", "PT", "JP", "XX"]) {
      expect(localeForCountry(cc)).toBe("en");
    }
  });
  it("el huso horario sigue la misma regla", () => {
    for (const tz of [
      "America/Argentina/Buenos_Aires", "America/Buenos_Aires", "America/Mexico_City", "Europe/Madrid",
    ]) {
      expect(localeForTimeZone(tz)).toBe("es");
    }
    for (const tz of ["America/Sao_Paulo", "America/New_York", "Europe/London", "UTC", undefined]) {
      expect(localeForTimeZone(tz)).toBe("en");
    }
  });
});

describe("qué manda", () => {
  const boot = async (timeZone: string) => {
    vi.resetModules();
    vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue(
      { timeZone } as Intl.ResolvedDateTimeFormatOptions,
    );
    return import("./index");
  };
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  it("el país de la conexión le gana al huso horario, y se recuerda", async () => {
    const i18n = await boot("America/Argentina/Buenos_Aires");
    expect(i18n.locale).toBe("es");
    i18n.applyCountry("US");
    expect(i18n.locale).toBe("en");
    expect(i18n.t.nav.home).toBe("Home");
    expect(document.documentElement.lang).toBe("en");
    expect((await boot("America/Argentina/Buenos_Aires")).locale).toBe("en");
  });

  it("la elección a mano le gana al país", async () => {
    const i18n = await boot("Europe/London");
    i18n.chooseLocale("es");
    i18n.applyCountry("GB");
    expect(i18n.locale).toBe("es");
    expect((await boot("Europe/London")).locale).toBe("es");
  });

  it("?lang= abre en ese idioma", async () => {
    window.history.replaceState({}, "", "/?lang=en");
    expect((await boot("America/Argentina/Buenos_Aires")).locale).toBe("en");
  });
});
