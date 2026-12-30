import { CalendarDays, Moon, ReceiptText } from "lucide-react";

import { HeroSegments, HeroStats } from "@/components/ui/Hero";
import { formatAmount, parseMoney } from "@/lib/format";
import type { CityPace, CitySummary, TripPace } from "@/types";

const usd = (v: string | null | undefined) =>
  v == null ? { value: "—" } : { unit: "USD", value: formatAmount(v, "whole") };

/** Pie del hero de /ciudades con una parada: de qué está hecho su "por día".
 *  La barra reparte dormir y vivir, que suman esa cifra. */
export function CityStats({ c }: { c: CityPace }) {
  const sleep = parseMoney(c.lodging_per_night_usd ?? "0");
  const live = parseMoney(c.other_per_day_usd ?? "0");
  return (
    <div className="mt-5">
      {sleep + live > 0 && (
        <HeroSegments
          label="Cómo se reparte tu gasto por día entre dormir y vivir"
          segments={[
            { key: "sleep", weight: sleep, className: "bg-white" },
            { key: "live", weight: live, className: "bg-brick-soft" },
          ]}
        />
      )}
      <HeroStats
        items={[
          { label: "Por día", Icon: CalendarDays, ...usd(c.per_day_usd ?? "0") },
          { label: "Dormir", dot: "bg-white", ...usd(c.lodging_per_night_usd ?? "0") },
          { label: "Vivir", dot: "bg-brick-soft", ...usd(c.other_per_day_usd ?? "0") },
        ]}
      />
    </div>
  );
}

/** Pie del hero con todo el viaje o varias ciudades: los agregados. */
export function TripStats({ pace, summary, picking }: {
  pace: TripPace;
  summary: CitySummary;
  /** Hay varias ciudades elegidas (si no, es todo el viaje). */
  picking: boolean;
}) {
  return (
    <div className="mt-5 border-t border-white/15">
      <HeroStats
        items={[
          { label: summary.movement_count === 1 ? "Movimiento" : "Movimientos", Icon: ReceiptText, value: String(summary.movement_count) },
          { label: summary.days === 1 ? "Noche" : "Noches", Icon: Moon, value: String(summary.days) },
          // Todo el viaje: el mismo ritmo que la tarjeta de arriba (solo días
          // vividos, sin generales). Con varias ciudades elegidas es otra
          // cuenta, total sobre noches, y se llama distinto.
          picking
            ? { label: "Por noche", Icon: CalendarDays, ...usd(summary.avg_per_day_usd ?? "0") }
            : { label: "Por día", Icon: CalendarDays, ...usd(pace.trip.avg_per_day_usd) },
        ]}
      />
    </div>
  );
}
