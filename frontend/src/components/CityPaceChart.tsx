import { Link } from "react-router-dom";

import Flag from "@/components/Flag";
import Badge from "@/components/ui/Badge";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { cityLabel } from "@/i18n/data";
import { PACE_BAR } from "@/lib/chartTheme";
import { formatUsd, parseMoney } from "@/lib/format";
import type { CityPace, TripBlock } from "@/types";

/** Cuatro pasos contra el promedio: por debajo, parecida (±10%, el mismo margen
 *  neutro que `DeltaBadge`), pasada y muy pasada (más de 50%). */
export function paceOpacity(perDay: number, avg: number): number {
  const ratio = avg > 0 ? perDay / avg : 1;
  if (ratio < 0.9) return 0.25;
  if (ratio <= 1.1) return 0.4;
  if (ratio <= 1.5) return 0.6;
  return 0.85;
}

/** Cuánto gastás por día en cada ciudad visitada, de la primera a la última y con
 *  el alojamiento prorrateado por noches. Las que no empezaron no aparecen: una
 *  reserva no es un ritmo de gasto.
 *
 *  Los montos van en su columna y ninguna línea los cruza; la única marca de la
 *  barra es tu promedio. El color es uno solo y cambia la opacidad según cuánto
 *  se pasó la ciudad de ese promedio (`paceOpacity`); hoy se marca con la
 *  etiqueta, no con otro color. */
export default function CityPaceChart({ cities, trip }: {
  cities: CityPace[];
  trip: TripBlock;
}) {
  const visited = cities.filter(
    (c) => c.status !== "future" && c.per_day_usd != null && parseMoney(c.per_day_usd) > 0,
  );
  if (visited.length === 0) return null;

  const avg = trip.avg_per_day_usd ? parseMoney(trip.avg_per_day_usd) : 0;
  const max = Math.max(avg, ...visited.map((c) => parseMoney(c.per_day_usd!)));

  return (
    <Card className="flex h-full flex-col px-3 pb-3 pt-5">
      <SectionHeader
        className="mb-2 px-2"
        hint={avg > 0 ? (
          <>
            {t.pace.yourAverage} <span className="font-tabular font-semibold">{formatUsd(String(avg), "whole")}</span>
          </>
        ) : undefined}
      >
        {t.pace.title}
      </SectionHeader>
      <ul>
        {visited.map((c) => {
          const perDay = parseMoney(c.per_day_usd!);
          const current = c.status === "current";
          return (
            <li key={c.stop_slug}>
              <Link
                to={`/ciudades?c=${encodeURIComponent(c.stop_slug)}`}
                className="block min-h-14 rounded-2xl px-2 py-2 transition-colors hover:bg-surface-2/60 active:bg-surface-2 focus-ring-inset"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold text-ink">
                    {c.country_flag && <Flag flag={c.country_flag} className="text-sm" />}
                    <span className="min-w-0 truncate">{cityLabel(c.city_name)}</span>
                    {current && <Badge tone="brick" size="sm" className="shrink-0">{t.common.hereNow}</Badge>}
                  </span>
                  <span className="shrink-0 font-tabular font-semibold text-ink">
                    {formatUsd(c.per_day_usd!, "whole")}
                    <span className="text-sm font-medium text-ink-3"> {t.money.perDay}</span>
                  </span>
                </span>
                <span className="relative mt-2 flex h-1.5 items-center" aria-hidden="true">
                  <span className="h-full w-full overflow-hidden rounded-full bg-surface-2">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${(perDay / max) * 100}%`, background: PACE_BAR, opacity: paceOpacity(perDay, avg) }}
                    />
                  </span>
                  {avg > 0 && (
                    <span
                      className="absolute h-3.5 w-0.5 rounded-full bg-ink ring-1 ring-surface"
                      style={{ left: `calc(${(avg / max) * 100}% - 1px)` }}
                    />
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
