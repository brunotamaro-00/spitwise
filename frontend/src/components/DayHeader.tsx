import { formatListDay, formatUsd } from "@/lib/format";

/** Encabezado de un día: "Hoy", "Ayer" o la fecha a la izquierda, total a la derecha. Queda fijo
 *  arriba mientras se recorre ese día, sobre el color del canvas. */
export default function DayHeader({
  date,
  today,
  totalUsd,
  as: Tag = "h2",
}: {
  date: string;
  /** Hoy en el viaje (`useTripToday`). */
  today: string;
  totalUsd: number;
  as?: "h2" | "h3";
}) {
  return (
    <Tag className="sticky top-(--banner-h) z-[5] -mx-4 flex items-baseline justify-between gap-2 bg-canvas px-4 py-2 text-sm font-semibold text-ink-3">
      <span className="text-ink-2">{formatListDay(date, today)}</span>
      <span className="font-tabular">{formatUsd(String(totalUsd))}</span>
    </Tag>
  );
}
