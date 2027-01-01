import Flag from "@/components/Flag";
import Hero from "@/components/ui/Hero";
import { t } from "@/i18n";
import { cityLabel } from "@/i18n/data";
import { coverageLine } from "@/lib/budget";
import { formatShortDate, formatUsd } from "@/lib/format";
import type { TripPlan } from "@/types";

import { bandText } from "./bandText";

/** Antes de arrancar (o terminado el viaje) no hay ciudad en curso: el foco
 *  pasa a ser el plan. Es también el único momento en que revisar las bandas
 *  cargadas sirve de verdad, porque todavía se pueden ajustar. */
export default function PlanHero({ plan, finished }: { plan: TripPlan; finished: boolean }) {
  const cov = coverageLine(plan.covered_nights, plan.budget_nights, []);
  const total = bandText(plan.living_budget_min_usd, plan.living_budget_max_usd);
  const nextBand = plan.next_stop
    ? bandText(plan.next_stop.target_min_usd, plan.next_stop.target_max_usd)
    : null;

  return (
    <Hero eyebrow={finished ? t.budget.thePlanFinished : t.budget.thePlan}>
      {total ? (
        <>
          <p className="mt-2 font-display text-4xl leading-none tracking-display font-tabular lg:text-5xl">
            {total}
          </p>
          <p className="mt-3 text-sm text-white/85">
            {t.budget.livingNights(
              plan.budget_nights,
              <span className="whitespace-nowrap font-tabular font-semibold text-white">
                {formatUsd(plan.avg_target_daily_usd ?? "0", "whole")}
              </span>,
            )}
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 font-display text-4xl leading-none tracking-display">
            {t.budget.emptyPlan}
          </p>
          <p className="mt-3 text-sm text-white/85">
            {t.budget.emptyPlanNote}
          </p>
        </>
      )}

      {plan.next_stop && (
        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/20 pt-4 text-sm text-white/85">
          <span>{t.budget.startsIn}</span>
          {plan.next_stop.country_flag && (
            <Flag flag={plan.next_stop.country_flag} className="text-sm leading-none" />
          )}
          <span className="font-semibold text-white">{cityLabel(plan.next_stop.city_name)}</span>
          {plan.next_stop.arrival_date && (
            <span>{t.budget.onDate(formatShortDate(plan.next_stop.arrival_date))}</span>
          )}
          {nextBand && (
            <span>
              {t.budget.withPlan(
                <span className="font-tabular font-semibold text-white">{nextBand}</span>,
              )}
            </span>
          )}
        </div>
      )}

      {!cov.complete && plan.budget_nights > 0 && (
        <p className="mt-3 text-sm text-white/85">{cov.text}</p>
      )}
    </Hero>
  );
}
