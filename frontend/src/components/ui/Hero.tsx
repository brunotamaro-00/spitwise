import { cn } from "@/lib/cn";

import Card from "./Card";

/* Intent: el bloque focal de una página — el número al que el usuario vino.
   Superficie de marca (gradiente ladrillo, sin adornos encima) usada
   una sola vez por vista: dos heros compitiendo es no haber decidido el foco.
   Antes esta receta vivía copiada 4 veces (Dashboard, Budget ×2, Cities). */

const PADDING = {
  lg: "p-6 lg:p-7",
  md: "p-5",
} as const;

/** Superficie hero. `eyebrow` = rótulo arriba (admite nodos: bandera
 *  + texto). `loading` mantiene el shell con placeholders sobre el gradiente —
 *  nunca mostrar un dato falso (el "USD 0" de Cities era un bug, no un estado). */
export default function Hero({
  eyebrow,
  loading = false,
  padding = "lg",
  className,
  children,
}: {
  eyebrow?: React.ReactNode;
  loading?: boolean;
  padding?: keyof typeof PADDING;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden text-white hero-gradient soft-hero",
        PADDING[padding],
        className,
      )}
    >
      <div className="relative">
        {eyebrow && (
          <p className="flex items-center gap-2 text-sm font-medium text-white/85">
            {eyebrow}
          </p>
        )}
        {loading ? (
          <div aria-busy="true">
            <span role="status" className="sr-only">Cargando…</span>
            <div className="animate-skeleton mt-2 h-12 w-44 rounded-lg bg-white/20" />
            <div className="animate-skeleton mt-3 h-4 w-56 rounded bg-white/15" />
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

/** Cifras de apoyo al pie de un hero, separadas por una línea. Subordinadas al
 *  número grande: mismo color, menos cuerpo. */
export function HeroStats({ items }: {
  items: { label: string; value: string; badge?: React.ReactNode }[];
}) {
  return (
    <dl className="mt-5 grid grid-cols-3 gap-x-3 border-t border-white/20 pt-4">
      {items.map((i) => (
        <div key={i.label} className="row-span-3 grid min-w-0 grid-rows-subgrid">
          <dt className="text-meta leading-tight text-white/85">{i.label}</dt>
          <dd className="mt-1 font-display text-lg leading-none tracking-display font-tabular">{i.value}</dd>
          {i.badge && <dd className="mt-2">{i.badge}</dd>}
        </div>
      ))}
    </dl>
  );
}
