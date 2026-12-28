import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Movement } from "@/types";
import MovementRow from "./MovementRow";

const mv: Movement = {
  id: 1, type: "expense", amount: "45.00", currency: "GBP", amount_usd: "57.15",
  fx_rate: "1.27", fx_source: "frankfurter", paid_by: 1, split: "shared",
  description: "cena", category_id: 2, stop_slug: "londres", city_name: "Londres",
  payment_date: null, status: "confirmed",
  cashback_kind: null, cashback_value: null,
  created_at: "2026-08-06T12:00:00Z",
};

describe("MovementRow", () => {
  it("muestra USD y moneda original con coma decimal y centavos", () => {
    render(<MovementRow mv={mv} onEdit={() => {}} onDelete={() => {}} />);
    // Las filas van con centavos: son el dato, no una cifra de titular.
    expect(screen.getByText("USD 57,15")).toBeTruthy();
    expect(screen.getByText(/GBP 45,00/)).toBeTruthy();
  });

  it("en vistas personales el monto principal es la parte del usuario", () => {
    render(<MovementRow mv={mv} myId={1} preferShare onEdit={() => {}} onDelete={() => {}} />);
    // shared: mitad de 57,15 = 28,575 -> "USD 28,58"
    expect(screen.getByText("USD 28,58")).toBeTruthy();
    expect(screen.getByText(/de USD 57,15/)).toBeTruthy();
  });

  it("fuera de las vistas personales la parte queda para el detalle", () => {
    render(<MovementRow mv={mv} myId={1} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.queryByText(/28,58/)).toBeNull();
  });

  it("si la parte es el total, no lo repite y muestra la moneda original", () => {
    render(<MovementRow mv={{ ...mv, split: "payer_only" }} myId={1} preferShare />);
    expect(screen.getByText("USD 57,15")).toBeTruthy();
    expect(screen.getByText(/GBP 45,00/)).toBeTruthy();
    expect(screen.queryByText(/de USD/)).toBeNull();
  });

  it("marca los pendientes", () => {
    const pending: Movement = { ...mv, status: "pending", payment_date: "2026-09-03" };
    render(<MovementRow mv={pending} onEdit={() => {}} onDelete={() => {}} />);
    expect(screen.getByText(/pendiente/i)).toBeTruthy();
  });
});
