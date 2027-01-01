import type { LucideIcon } from "lucide-react";

import { t } from "@/i18n";
import { cn } from "@/lib/cn";

import Card from "./Card";

/* Intent: el bloque focal de una página — el número al que el usuario vino.
   Superficie de marca (espresso liso: lo oscuro se mira, lo ladrillo se toca) usada
   una sola vez por vista: dos heros compitiendo es no haber decidido el foco.
   Antes esta receta vivía copiada 4 veces (Dashboard, Budget ×2, Cities). */

const PADDING = {
  lg: "p-6 lg:p-7",
  md: "p-5",
} as const;

/** Superficie hero. `eyebrow` = rótulo arriba (admite nodos: bandera
 *  + texto). `loading` mantiene el shell con placeholders sobre el espresso —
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
        "relative overflow-hidden bg-espresso text-white soft-hero",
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
            <span role="status" className="sr-only">{t.common.loading}</span>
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

/** Tres cifras de apoyo al pie de un hero, centradas en su columna: número en
 *  Anton con la moneda chica al lado y, debajo, el rótulo con su ícono en el
 *  mismo renglón (arriba del número sumaba una tercera línea). Separadas por
 *  líneas finas y no en cajitas: una card adentro de otra compite con el foco.
 *  `dot` reemplaza al ícono cuando la cifra es un tramo de la barra de arriba. */
export function HeroStats({ items }: {
  items: {
    label: string;
    value: string;
    unit?: string;
    Icon?: LucideIcon;
    dot?: string;
  }[];
}) {
  return (
    <dl className="mt-5 grid grid-cols-3 divide-x divide-white/15">
      {items.map(({ label, value, unit, Icon, dot }) => (
        <div key={label} className="flex min-w-0 flex-col items-center px-1">
          <dt className="order-last mt-2 flex items-center gap-1 whitespace-nowrap text-meta leading-tight text-white/85">
            {dot ? (
              <span className={cn("mr-0.5 h-2 w-2 shrink-0 rounded-full", dot)} aria-hidden="true" />
            ) : Icon && (
              <Icon size={14} strokeWidth={2} className="shrink-0 text-brick-soft" aria-hidden="true" />
            )}
            {label}
          </dt>
          <dd className="flex items-baseline gap-1 whitespace-nowrap">
            {unit && <span className="text-meta font-semibold leading-none text-white/85">{unit}</span>}
            <span className="font-display text-3xl leading-none tracking-display font-tabular">{value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Barra en tramos proporcionales a `weight`, para el pie de un hero. */
export function HeroSegments({ segments, label }: {
  segments: { key: string; weight: number; className: string }[];
  /** Lo que dice la barra, para quien no la ve. */
  label: string;
}) {
  return (
    <div role="img" aria-label={label} className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
      {segments.filter((s) => s.weight > 0).map((s) => (
        <span key={s.key} className={cn("min-w-px basis-0", s.className)} style={{ flexGrow: s.weight }} />
      ))}
    </div>
  );
}
