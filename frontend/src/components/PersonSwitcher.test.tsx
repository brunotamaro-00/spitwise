import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PersonProvider from "./PersonSwitcher";

vi.mock("@/api/users", () => ({
  getMe: async () => ({ id: 1, username: "bruno" }),
  listUsers: async () => [{ id: 1, username: "bruno" }, { id: 2, username: "katia" }],
}));
let resolveConfig: (c: { demo: boolean }) => void;
vi.mock("@/api/config", () => ({
  getConfig: async () => ({}),
  getPublicConfig: () => new Promise((r) => { resolveConfig = r; }),
}));

const show = () =>
  render(<QueryClientProvider client={new QueryClient()}><PersonProvider>app</PersonProvider></QueryClientProvider>);

/** La config llega después de montar. Decidir antes le preguntaba "¿Quién sos?"
 *  a todo el que entraba a la demo pública. */
describe("prompt inicial de persona", () => {
  beforeEach(() => {
    localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  });

  it("en la demo no pregunta nunca", async () => {
    show();
    expect(screen.queryByRole("dialog")).toBeNull();
    await act(async () => { resolveConfig({ demo: true }); await new Promise((r) => setTimeout(r, 20)); });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("en producción pregunta la primera vez", async () => {
    show();
    await act(async () => { resolveConfig({ demo: false }); });
    expect(await screen.findByRole("dialog", { name: "¿Quién sos?" })).toBeTruthy();
  });
});
