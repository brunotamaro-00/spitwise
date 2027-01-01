import { beforeEach, describe, expect, it } from "vitest";

import { setLocale, t } from "@/i18n";

import { authHeader, errorDetail } from "./client";

describe("authHeader", () => {
  beforeEach(() => localStorage.clear());
  it("vacío sin token", () => {
    expect(authHeader()).toEqual({});
  });
  it("bearer con token", () => {
    localStorage.setItem("auth_token", "T");
    expect(authHeader()).toEqual({ Authorization: "Bearer T" });
  });
});

describe("errorDetail", () => {
  const FALLBACK = "No se pudo guardar. Revisá el monto.";

  it("usa el motivo de negocio que manda el backend", () => {
    const err = { response: { status: 422, data: { detail: "Parada desconocida: 'x'" } } };
    expect(errorDetail(err, FALLBACK)).toBe("Parada desconocida: 'x'");
  });

  // Los `msg` de Pydantic vienen en inglés: mostrarlos rompía el idioma de la
  // app ("Input should be greater than 0" adentro de un sheet en castellano).
  it("no muestra el texto crudo de un 422 de Pydantic", () => {
    const err = {
      response: {
        status: 422,
        data: { detail: [{ loc: ["body", "amount"], msg: "Input should be greater than 0" }] },
      },
    };
    expect(errorDetail(err, FALLBACK)).toBe(FALLBACK);
  });

  // Viajando, el error más probable no es el dato: es la señal. El fallback de
  // cada pantalla culpa al dato, así que la falla de transporte gana.
  it("un error sin respuesta se cuenta como falta de conexión", () => {
    expect(errorDetail({ code: "ERR_NETWORK" }, FALLBACK)).toBe(t.errors.offline);
  });
  it("un 5xx de gateway también es falta de conexión", () => {
    for (const status of [502, 503, 504]) {
      expect(errorDetail({ response: { status, data: {} } }, FALLBACK)).toBe(t.errors.offline);
    }
  });
  it("un 500 con motivo del backend NO se disfraza de offline", () => {
    const err = { response: { status: 500, data: { detail: "boom" } } };
    expect(errorDetail(err, FALLBACK)).toBe("boom");
  });

  // El backend solo habla castellano: en inglés, lo conocido se traduce y lo
  // desconocido cede ante el texto de la pantalla.
  it("en inglés nunca deja pasar un motivo en castellano", () => {
    setLocale("en");
    const fail = (detail: string) => ({ response: { status: 409, data: { detail } } });
    expect(errorDetail(fail("El movimiento ya está confirmado"), "Fallback.")).toBe(
      "This transaction is already confirmed.",
    );
    expect(errorDetail(fail("Parada desconocida: 'x'"), "Fallback.")).toBe("Fallback.");
    setLocale("es");
  });
});
