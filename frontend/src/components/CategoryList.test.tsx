import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import CategoryList from "./CategoryList";
import type { CategorySpend } from "@/types";

const data: CategorySpend[] = [
  { category_id: 1, name: "Comida", icon: null, total_usd: "75.00" },
  { category_id: null, name: null, icon: null, total_usd: "25.00" },
];

const show = (linkFor?: (id: number) => string) =>
  render(<MemoryRouter><CategoryList data={data} linkFor={linkFor} /></MemoryRouter>);

describe("CategoryList", () => {
  it("muestra el monto y la parte del total de cada categoría", () => {
    show();
    expect(screen.getByText("USD 75")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
  });

  it("muestra todas, sin plegar", () => {
    const many = Array.from({ length: 11 }, (_, i) => ({
      category_id: i + 1, name: `Cat ${i + 1}`, icon: null, total_usd: "10.00",
    }));
    render(<MemoryRouter><CategoryList data={many} /></MemoryRouter>);
    expect(screen.getAllByRole("listitem")).toHaveLength(11);
  });

  it("cada categoría abre sus movimientos; sin categoría no tiene adónde ir", () => {
    show((id) => `/movimientos?cat=${id}`);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("/movimientos?cat=1");
  });
});
