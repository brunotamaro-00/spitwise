import { FlaskConical } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import { t } from "@/i18n";
import { andiamoLink, usePublicConfig } from "@/lib/useConfig";

/** Barra fina del deploy público (demo.spitwise.lat). Se monta arriba de todo,
 *  incluida /login, que es donde aterriza quien llega desde el CV.
 *
 *  `sticky` en vez de `fixed`: las páginas ya manejan su propio scroll. Mide su
 *  alto en `--banner-h` para que los días fijos de las listas y el sidebar
 *  arranquen debajo y no detrás. */
export default function DemoBanner() {
  const config = usePublicConfig();
  const demo = config?.demo ?? false;
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const seen = new ResizeObserver(() => {
      root.style.setProperty("--banner-h", `${el.offsetHeight}px`);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      root.style.removeProperty("--banner-h");
    };
  }, [demo]);
  if (!config || !demo) return null;

  return (
    <div
      ref={ref}
      role="status"
      className="sticky top-0 z-(--z-banner) flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 bg-gold px-4 py-1.5 text-ink"
    >
      <FlaskConical size={14} strokeWidth={2} aria-hidden="true" className="shrink-0" />
      <span className="text-meta font-bold">{t.demo.badge}</span>
      <span className="text-meta font-medium">{t.demo.note}</span>
      {config.andiamo_url ? (
        <a
          href={andiamoLink(config.andiamo_url)}
          className="focus-ring relative rounded text-meta font-bold underline underline-offset-2 before:absolute before:-inset-x-2 before:-inset-y-3.5 before:content-['']"
        >
          {t.demo.andiamo}
        </a>
      ) : null}
    </div>
  );
}
