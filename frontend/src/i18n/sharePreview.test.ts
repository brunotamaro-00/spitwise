import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { ES_COUNTRIES } from "./locale";

type Condition = { type: string; key?: string; value?: string };
type Redirect = { source: string; destination: string; has: Condition[]; missing?: Condition[] };

const { redirects } = JSON.parse(
  readFileSync(resolve(process.cwd(), "../vercel.json"), "utf8"),
) as { redirects: Redirect[] };
const rules = redirects.filter((r) => r.destination === "/es.html");

/** Imita a Vercel: todas las condiciones, y el valor es una regex completa. */
function preview({ agent, country, lang }: { agent: string; country: string; lang?: string }) {
  const values: Record<string, string | undefined> = {
    "user-agent": agent, "x-vercel-ip-country": country, lang,
  };
  const matches = (c: Condition) => {
    const value = values[c.key!];
    return value !== undefined && (c.value === undefined || new RegExp(`^${c.value}$`).test(value));
  };
  return rules.some((r) => r.has.every(matches) && !(r.missing ?? []).some(matches)) ? "es" : "en";
}

const WHATSAPP = "WhatsApp/2.24.6.77 A";
const LINKEDIN = "LinkedInBot/1.0 (compatible; Mozilla/5.0; +http://www.linkedin.com)";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604.1";

describe("vista previa al compartir el link", () => {
  it("sigue el país de quien lee el link", () => {
    expect(preview({ agent: WHATSAPP, country: "AR" })).toBe("es");
    expect(preview({ agent: WHATSAPP, country: "ES" })).toBe("es");
    expect(preview({ agent: WHATSAPP, country: "BR" })).toBe("en");
    expect(preview({ agent: LINKEDIN, country: "US" })).toBe("en");
  });

  it("?lang= le gana al país", () => {
    expect(preview({ agent: LINKEDIN, country: "US", lang: "es" })).toBe("es");
    expect(preview({ agent: WHATSAPP, country: "AR", lang: "en" })).toBe("en");
  });

  it("a una persona nunca la redirige", () => {
    expect(preview({ agent: SAFARI, country: "AR" })).toBe("en");
    expect(rules.every((r) => r.source === "/")).toBe(true);
  });

  it("usa los mismos países que la app", () => {
    const list = rules.flatMap((r) => r.has).find((c) => c.key === "x-vercel-ip-country")!.value!;
    expect(list.slice(1, -1).split("|").sort()).toEqual([...ES_COUNTRIES].sort());
  });
});
