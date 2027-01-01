import { afterEach, describe, expect, it } from "vitest";

import { setLocale } from "@/i18n";

import { andiamoLink } from "./useConfig";

describe("link a Andiamo", () => {
  afterEach(() => setLocale("es"));

  it("abre en el idioma que se está viendo", () => {
    setLocale("en");
    expect(andiamoLink("https://demo.andiamo.lat")).toBe("https://demo.andiamo.lat/?lang=en");
    setLocale("es");
    expect(andiamoLink("https://demo.andiamo.lat/", "/stops/viena")).toBe(
      "https://demo.andiamo.lat/stops/viena?lang=es",
    );
  });
});
