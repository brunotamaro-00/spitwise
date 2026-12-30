import DayHeader from "@/components/DayHeader";
import MovementRow from "@/components/MovementRow";
import { useTripToday } from "@/lib/useTripToday";
import type { DayGroup } from "@/lib/groupByDay";
import type { Category, Movement } from "@/types";

/** Movimientos agrupados por día, de borde a borde en el celular. Es la misma
 *  lista en /movimientos y /ciudades. */
export default function MovementDays({
  groups, totalOf, myId, categories, flags, preferShare, headingAs, onOpen, onEdit, onDelete,
}: {
  groups: DayGroup[];
  totalOf: (g: DayGroup) => number;
  myId?: number;
  categories: Record<number, Category>;
  /** Bandera por slug de parada. */
  flags: Record<string, string | null | undefined>;
  preferShare?: boolean;
  headingAs?: "h2" | "h3";
  onOpen: (m: Movement) => void;
  onEdit: (m: Movement) => void;
  onDelete: (m: Movement) => void;
}) {
  const today = useTripToday();
  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => (
        <section key={g.date}>
          <DayHeader as={headingAs} date={g.date} today={today} totalUsd={totalOf(g)} />
          <div className="list-surface">
            {g.items.map((m) => (
              <MovementRow
                key={m.id}
                mv={m}
                myId={myId}
                category={m.category_id != null ? categories[m.category_id] : undefined}
                flag={m.stop_slug ? flags[m.stop_slug] : undefined}
                preferShare={preferShare}
                onOpen={onOpen}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
