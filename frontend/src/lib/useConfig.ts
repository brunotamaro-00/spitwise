import { useQuery } from "@tanstack/react-query";

import { getConfig, getPublicConfig } from "@/api/config";

/** URL pública de Andiamo para deep links; null si no está configurada.
 *  Cacheado para siempre (y persistido en localStorage): funciona offline. */
export function useAndiamoUrl(): string | null {
  const { data } = useQuery({ queryKey: ["config"], queryFn: getConfig, staleTime: Infinity });
  return data?.andiamo_url ?? null;
}

/** Config del deploy sin JWT — la usan el banner de demo y el CTA de /login,
 *  donde todavía no hay token. Query key propia: `["config"]` se persiste con
 *  buster por usuario y se descarta al desloguear, y este dato no depende de la
 *  sesión. */
const DEMO_HOST = "demo.spitwise.lat";

/** ¿Es el deploy de demo? Mientras la config no llegó decide el dominio: si se
 *  asumiera producción, el /login de la demo mostraba por un momento un link a
 *  sí misma y el primer click no hacía nada. Solo elige qué pantalla se ve; la
 *  contraseña la exige o no el backend. */
export function useIsDemo(): boolean {
  return usePublicConfig()?.demo ?? window.location.hostname === DEMO_HOST;
}

export function usePublicConfig() {
  const { data } = useQuery({
    queryKey: ["public-config"],
    queryFn: getPublicConfig,
    // No Infinity: trae el país del visitante, que cambia si viaja.
    staleTime: 60 * 60_000,
  });
  return data ?? null;
}
