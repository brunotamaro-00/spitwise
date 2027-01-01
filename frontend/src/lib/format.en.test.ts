import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { setLocale } from "@/i18n";

import {
  formatDayHeader, formatFullDate, formatListDay, formatShortDate, formatUsd, isValidAmountInput,
  normalizeAmountInput, sanitizeAmountInput, toInputValue,
} from "./format";

describe("formato en inglés", () => {
  beforeAll(() => setLocale("en"));
  afterAll(() => setLocale("es"));

  it("coma de miles y punto decimal", () => {
    expect(formatUsd("1234.5")).toBe("USD 1,234.50");
    expect(formatUsd("12345.6", "whole")).toBe("USD 12,346");
    expect(toInputValue("20.50")).toBe("20.5");
  });

  it("el mes va con letras, así no se confunde con el día", () => {
    expect(formatShortDate("2026-08-06")).toBe("Aug 6");
    expect(formatFullDate("2026-08-06")).toBe("Aug 6, 2026");
    expect(formatDayHeader("2026-08-06")).toBe("Thu, Aug 6");
    expect(formatListDay("2026-09-25", "2026-09-25")).toBe("Today");
    expect(formatListDay("2026-09-24", "2026-09-25")).toBe("Yesterday");
  });

  it("lee los montos como se escriben en inglés", () => {
    expect(normalizeAmountInput("20.50")).toBe("20.50");
    expect(normalizeAmountInput("1,500")).toBe("1500");
    expect(normalizeAmountInput("1,234.50")).toBe("1234.50");
    expect(sanitizeAmountInput("12.345")).toBe("12.34");
  });

  // Un iPhone con región alemana solo ofrece la coma en el teclado numérico.
  it("también acepta la coma decimal", () => {
    expect(normalizeAmountInput("20,50")).toBe("20.50");
    expect(isValidAmountInput("20,5")).toBe(true);
  });
});
