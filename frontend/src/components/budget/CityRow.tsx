import { Plus } from "lucide-react";

import BandBadge from "@/components/BandBadge";
import BudgetBandBar from "@/components/BudgetBandBar";
import Flag from "@/components/Flag";
import Badge from "@/components/ui/Badge";
import { formatUsd, isZeroMoney } from "@/lib/format";
import type { CityBudget } from "@/types";

import { bandText } from "./bandText";

/** Fila de una parada: nombre + plan + ritmo real + veredicto contra la banda.
 *  Toda la fila es el target (edita el plan de esa ciudad). */
export default function CityRow({ c, onEdit }: { c: CityBudget; onEdit: () => void }) {
  const future = c.status === "future";
  const hasPlan = c.target_min_usd != null && c.target_max_usd != null;
  // En una futura el "valor" es el plan: todavía no hay ritmo que mostrar.
  const value = future ? null : c.living_per_day_usd;
  const plan = bandText(c.target_min_usd, c.target_max_usd);

  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={`Editar el plan de ${c.city_name}`}
      className="focus-ring-inset list-row [--from:1.25rem] flex min-h-16 w-full cursor-pointer flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
    >
      <div className="flex w-full items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-bold leading-snug text-ink">
            {c.country_flag && <Flag flag={c.country_flag} className="shrink-0 text-sm leading-none" />}
            <span className="min-w-0 truncate">{c.city_name}</span>
            {c.status === "current" && (
              <Badge tone="brick" size="sm" className="shrink-0">
                Hoy
              </Badge>
            )}
          </p>
          <p className="mt-0.5 text-note text-ink-3">
            {c.nights} noche{c.nights === 1 ? "" : "s"}
            {plan ? <>, plan <span className="whitespace-nowrap font-tabular">{plan}</span></> : <>, sin plan</>}
          </p>
          {c.note && <p className="text-note text-ink-3">{c.note}</p>}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {!hasPlan ? (
            <Badge tone="brick">
              <Plus size={11} strokeWidth={2.5} aria-hidden="true" />
              Definir
            </Badge>
          ) : value && !isZeroMoney(value) ? (
            <span className="font-tabular font-bold leading-snug text-ink">
              {formatUsd(value, "whole")}
              <span className="font-sans text-note font-medium text-ink-3"> por día</span>
            </span>
          ) : (
            <span className="text-note text-ink-3">
              {future ? "Por venir" : "—"}
            </span>
          )}
          <BandBadge
            position={c.band_position}
            edgeDeltaPct={c.edge_delta_pct}
            min={c.target_min_usd}
            max={c.target_max_usd}
            value={value}
          />
        </div>
      </div>

      {/* La barra es lo que se escanea: con 27 filas, nadie lee 27 números. */}
      {hasPlan && (
        <BudgetBandBar
          min={c.target_min_usd!}
          max={c.target_max_usd!}
          value={value}
          label={c.city_name}
        />
      )}
    </button>
  );
}
