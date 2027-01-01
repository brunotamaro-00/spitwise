import { Fragment, type ReactNode, useEffect } from "react";

import { applyCountry, useLocale } from "@/i18n";
import { usePublicConfig } from "@/lib/useConfig";

/** Ata la app al idioma: aplica el país que informa el server y, cuando el
 *  idioma cambia, vuelve a montar todo (`key`), porque los textos se leen de un
 *  módulo y no de un contexto. Solo pasa si alguien toca el botón de idioma o si
 *  el huso horario del dispositivo no coincidía con el país de su conexión. */
export default function LocaleRoot({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const country = usePublicConfig()?.country;
  useEffect(() => {
    if (country) applyCountry(country);
  }, [country]);
  return <Fragment key={locale}>{children}</Fragment>;
}
