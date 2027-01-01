import { Plus } from "lucide-react";

import BandBadge from "@/components/BandBadge";
import BudgetBandBar from "@/components/BudgetBandBar";
import Flag from "@/components/Flag";
import Badge from "@/components/ui/Badge";
import { t } from "@/i18n";
import { cityLabel } from "@/i18n/data";
import { formatUsd, isZeroMoney } from "@/lib/format";
import type { CityBudget } from "@/types";

import { bandText } from "./bandText";

/** Fila de una parada: nombre + plan + ritmo real + veredicto contra la banda.
 *  Toda la fila es el target (edita el plan de esa ciudad). */
export default function CityRow({ c, onEdit }: { c: CityBudget; onEdit: () => void }) {
  const city = cityLabel(c.city_name);
  const future = c.status === "future";
  const hasPlan = c.target_min_usd != null && c.target_max_usd != null;
  // En una futura el "valor" es el plan: todavía no hay ritmo que mostrar.
  const value = future ? null : c.living_per_day_usd;
  const plan = bandText(c.target_min_usd, c.target_max_usd);

  return (
    <button
      type="button"
      onClick={onEdit}
      aria-label={t.budget.editPlan(city)}
      className="focus-ring-inset list-row [--from:1.25rem] flex min-h-16 w-full cursor-pointer flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2"
    >
      {/* Dos renglones y no dos columnas: el desvío en plata es ancho, y en una
          columna propia le cortaba el nombre a la ciudad en pantallas angostas. */}
      <div className="flex w-full flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-1.5 font-bold leading-snug text-ink">
            {c.country_flag && <Flag flag={c.country_flag} className="shrink-0 text-sm leading-none" />}
            <span className="min-w-0 truncate">{city}</span>
            {c.status === "current" && (
              <Badge tone="brick" size="sm" className="shrink-0">
                {t.common.hereNow}
              </Badge>
            )}
          </p>
          <span className="flex shrink-0 items-center">
            {!hasPlan ? (
              <Badge tone="brick">
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                {t.budget.define}
              </Badge>
            ) : value && !isZeroMoney(value) ? (
              <span className="font-tabular font-bold leading-snug text-ink">
                {formatUsd(value, "whole")}
                <span className="font-sans text-sm font-medium text-ink-3"> {t.money.perDay}</span>
              </span>
            ) : (
              <span className="text-sm text-ink-3">{future ? t.budget.upcoming : "—"}</span>
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm text-ink-3">
            {t.budget.nights(c.nights)}
            {plan ? <>, {t.budget.plan} <span className="whitespace-nowrap font-tabular">{plan}</span></> : <>, {t.budget.noPlan}</>}
          </p>
          <BandBadge
            position={c.band_position}
            min={c.target_min_usd}
            max={c.target_max_usd}
            value={value}
          />
        </div>
        {c.note && <p className="text-sm text-ink-3">{c.note}</p>}
      </div>

      {/* La barra es lo que se escanea: con 27 filas, nadie lee 27 números. */}
      {hasPlan && (
        <BudgetBandBar
          min={c.target_min_usd!}
          max={c.target_max_usd!}
          value={value}
          label={city}
        />
      )}
    </button>
  );
}
