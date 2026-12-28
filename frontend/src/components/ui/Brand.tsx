import { cn } from "@/lib/cn";

/** Wordmark de Spitwise: `spit` terracota + `wise` tinta, en minúscula y
 *  Hanken Grotesk 800 — igual que el logo entregado. Escala con el font-size
 *  del contenedor. El escupitajo (firma de marca) vive en el logo, no en el
 *  texto. */
export function Wordmark({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  // Sobre espresso, `wise` en tinta desaparece: usamos crema, y un terracota
  // más claro para `spit` que mantiene contraste AA.
  const spit = tone === "dark" ? "text-brick-soft" : "text-brick";
  const wise = tone === "dark" ? "text-espresso-ink" : "text-ink";
  return (
    <span
      className={cn(
        // Sin font-size propio: lo fija quien lo usa.
        "inline-block whitespace-nowrap font-sans font-extrabold lowercase leading-none tracking-[-0.035em]",
        className,
      )}
    >
      <span className={spit}>spit</span>
      <span className={wise}>wise</span>
    </span>
  );
}

/** Título de página: Anton grande. En las páginas de la app va adentro de
 *  `PageHeader`, que le suma el avatar. */
export function PageTitle({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <h1 className={cn("font-display text-title leading-none tracking-display text-ink", className)}>
      {children}
    </h1>
  );
}
