import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import BudgetBandBar from "./BudgetBandBar";

/** El color no puede ser el único canal: la barra tiene que decir los tres
 *  números en texto para quien no la ve. */
describe("BudgetBandBar", () => {
  it("describe el gasto real, los dos bordes del plan y la escala", () => {
    render(<BudgetBandBar min="68.00" max="95.00" value="74.00" label="Londres" />);
    const aria = screen.getByRole("img").getAttribute("aria-label") ?? "";
    for (const part of [/Londres/, /74/, /68/, /95/, /escala/i]) expect(aria).toMatch(part);
  });

  it("sin gasto todavía lo dice, en vez de describir un cero", () => {
    render(<BudgetBandBar min="40.00" max="60.00" value={null} label="Praga" />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/sin gasto/);
    expect(screen.queryByTestId("fill")).toBeNull();
  });

  /** La escala fija es lo que hace comparable a la lista: con planes distintos y
   *  el mismo gasto diario, el relleno tiene que medir lo mismo. */
  it("el mismo gasto llega igual de lejos aunque los planes difieran", () => {
    const reach = (min: string, max: string) => {
      const { getByTestId, unmount } = render(
        <BudgetBandBar min={min} max={max} value="81.00" label="X" />,
      );
      const w = parseFloat(getByTestId("fill").style.width);
      unmount();
      return w;
    };
    expect(reach("68.00", "95.00")).toBeCloseTo(67.5); // 81 de 120
    expect(reach("20.00", "30.00")).toBeCloseTo(67.5);
  });

  it("lleva una sola marca, en el máximo del plan", () => {
    render(<BudgetBandBar min="40.00" max="60.00" value="90.00" label="X" />);
    expect(screen.getAllByTestId("limit")).toHaveLength(1);
    expect(screen.getByTestId("limit").style.left).toContain("50%"); // 60 de 120
  });

  it("pasarse fuerte pinta el paso rojo; adentro del plan, el verde", () => {
    const { rerender } = render(<BudgetBandBar min="40.00" max="60.00" value="120.00" label="Roma" />);
    expect(screen.getByTestId("fill").className).toContain("bg-heat-far");
    rerender(<BudgetBandBar min="40.00" max="60.00" value="45.00" label="Praga" />);
    expect(screen.getByTestId("fill").className).toContain("bg-heat-plan");
  });

  /** Una banda de ancho cero es el modelo de target único de antes, y CLAUDE.md
   *  la declara el caso de no-regresión del presupuesto. */
  it("con min === max sigue siendo una barra válida", () => {
    render(<BudgetBandBar min="80.00" max="80.00" value="80.00" label="Londres" />);
    expect(screen.getByTestId("fill").className).toContain("bg-heat-plan");
  });

  it("no renderiza nada con una banda no numérica", () => {
    const { container } = render(<BudgetBandBar min="" max="" value={null} label="X" />);
    expect(container.innerHTML).toBe("");
  });
});
