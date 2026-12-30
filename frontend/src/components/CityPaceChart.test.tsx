import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import type { CityPace, TripBlock } from "@/types";

import CityPaceChart, { paceOpacity } from "./CityPaceChart";

const city = (i: number, status: CityPace["status"]) =>
  ({ stop_slug: `c${i}`, city_name: `Ciudad ${i}`, country_flag: null, status, per_day_usd: "100.00" }) as CityPace;
const trip = { avg_per_day_usd: "90.00", status: "in_progress" } as TripBlock;
const show = (cities: CityPace[]) =>
  render(<MemoryRouter><CityPaceChart cities={cities} trip={trip} /></MemoryRouter>);

describe("CityPaceChart", () => {
  it("muestra todas las visitadas, de la primera a la última, y nunca las que no empezaron", () => {
    show([...Array.from({ length: 8 }, (_, i) => city(i + 1, i === 7 ? "current" : "past")), city(9, "future")]);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(
      Array.from({ length: 8 }, (_, i) => `/ciudades?c=c${i + 1}`),
    );
    expect(screen.queryByText("Ciudad 9")).toBeNull();
    expect(screen.getByText("Hoy")).toBeTruthy();
  });

  it("la opacidad sube en cuatro pasos según cuánto se pasó del promedio", () => {
    const steps = [80, 100, 130, 180].map((v) => paceOpacity(v, 100));
    expect(new Set(steps).size).toBe(4);
    expect(steps).toEqual([...steps].sort());
    expect(paceOpacity(110, 100)).toBe(paceOpacity(95, 100));
  });

  it("antes de arrancar no hay ritmo que mostrar", () => {
    const { container } = show([city(1, "future")]);
    expect(container.innerHTML).toBe("");
  });
});
