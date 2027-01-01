import { BedDouble, Plane, UtensilsCrossed } from "lucide-react";

import AnimatedUsd from "@/components/ui/AnimatedUsd";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { lodgingCoverage, tripCostRead } from "@/lib/budget";
import { capitalize, formatUsd } from "@/lib/format";
import type { FixedBlock, TripCost } from "@/types";

/** Cuánto sale el viaje entero, y de qué está hecho.
 *
 *  Un solo focal: el total. Vivir, dormir y los generales bajan a filas que lo
 *  componen — el que scrollea quiere una respuesta, no tres cifras para restar.
 *  El bloque **no lleva color**: es plata, no juicio. La rampa `--color-heat-*`
 *  es el veredicto contra el plan, y el plan mide solo vivir.
 *
 *  Es el mismo bloque en el Dashboard y al pie de /presupuesto: dos totales del
 *  viaje calculados distinto era la forma garantizada de que la app se
 *  contradiga a sí misma. `children` es la única diferencia — /presupuesto le
 *  cuelga abajo el veredicto de vivir, el Dashboard no. */
export default function TripCostCard({
  cost,
  fixed,
  children,
}: {
  cost: TripCost;
  fixed: FixedBlock;
  children?: React.ReactNode;
}) {
  const read = tripCostRead(cost);
  const rows = [
    {
      icon: UtensilsCrossed,
      label: t.budget.living,
      hint:
        cost.basis === "projected"
          ? t.budget.livingProjected
          : t.budget.livingSoFar,
      usd: cost.living_usd,
    },
    {
      icon: BedDouble,
      label: t.budget.lodging,
      hint: lodgingCoverage(fixed, cost),
      usd: cost.lodging_projected_usd,
    },
    { icon: Plane, label: t.budget.general, hint: t.budget.generalHint, usd: cost.general_usd },
  ];

  return (
    <Card className="p-5">
      <SectionHeader hint={t.common.perPerson}>
        {t.budget.forecast}
      </SectionHeader>

      <p className="mt-3 text-sm text-ink-2">
        {capitalize(read.label)}
      </p>
      <p className="mt-1 font-display text-4xl leading-none tracking-display text-ink font-tabular">
        <AnimatedUsd value={read.amountUsd} />
      </p>

      <div className="mt-3 flex flex-col">
        {rows.map(({ icon: Icon, label, hint, usd }) => (
          <div
            key={label}
            className="list-row [--from:3.25rem] flex items-center gap-3 py-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[32%] bg-surface-2 text-ink-2">
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-ink">{label}</span>
              {hint && <span className="block text-sm text-ink-3">{capitalize(hint)}</span>}
            </span>
            <span className="shrink-0 font-tabular font-bold text-ink">
              {formatUsd(usd, "whole")}
            </span>
          </div>
        ))}
      </div>

      {children}
    </Card>
  );
}
