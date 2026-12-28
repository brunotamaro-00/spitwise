import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

import { getBudget } from "@/api/budget";
import CityRow from "@/components/budget/CityRow";
import CurrentHero from "@/components/budget/CurrentHero";
import CushionCard from "@/components/budget/CushionCard";
import PlanHero from "@/components/budget/PlanHero";
import ProjectionCard from "@/components/budget/ProjectionCard";
import BudgetCategoryMix from "@/components/BudgetCategoryMix";
import BudgetTargetDialog from "@/components/BudgetTargetDialog";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/ui/Card";
import ErrorState from "@/components/ui/ErrorState";
import SectionHeader from "@/components/ui/SectionHeader";
import Skeleton from "@/components/ui/Skeleton";
import SkeletonReveal from "@/components/ui/SkeletonReveal";
import type { BudgetAnalysis, CityBudget } from "@/types";

/** ¿Estamos gastando bien? Compara el gasto diario de "vivir" (todo menos
 *  alojamiento y generales) contra un rango por ciudad. Sin cuentas
 *  regresivas: las paradas futuras existen, pero nadie las cuenta.
 *  Las secciones viven en components/budget/. */
export default function Budget() {
  const budget = useQuery({ queryKey: ["budget"], queryFn: getBudget });
  const [editing, setEditing] = useState<CityBudget | null>(null);

  if (budget.isError) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Presupuesto" />
        <ErrorState onRetry={() => void budget.refetch()} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Presupuesto" />

      <SkeletonReveal
        ready={!!budget.data}
        skeleton={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-56" />
            <Skeleton className="h-28" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        {() => <BudgetBody b={budget.data!} onEdit={setEditing} />}
      </SkeletonReveal>

      {editing && (
        <BudgetTargetDialog city={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function BudgetBody({
  b,
  onEdit,
}: {
  b: BudgetAnalysis;
  onEdit: (c: CityBudget) => void;
}) {
  // Las paradas por venir no tienen veredicto todavía: van plegadas, para que no
  // entierren a las que sí. Antes de arrancar son todas, y ahí van a la vista.
  const lived = b.cities.filter((c) => c.status !== "future");
  const upcoming = b.cities.filter((c) => c.status === "future");
  const unplanned = upcoming.filter((c) => c.target_min_usd == null).length;
  const [showUpcoming, setShowUpcoming] = useState(false);
  const upcomingId = useId();
  const row = (c: CityBudget) => <CityRow key={c.stop_slug} c={c} onEdit={() => onEdit(c)} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="animate-rise-in stagger-1">
        {b.current ? (
          <CurrentHero c={b.current} />
        ) : (
          <PlanHero plan={b.plan} finished={b.trip_status === "finished"} />
        )}
      </div>

      <div className="animate-rise-in stagger-2">
        <CushionCard b={b} />
      </div>

      <div className="animate-rise-in stagger-3">
        <Card className="overflow-hidden pb-1 pt-5">
          <SectionHeader className="mb-1 px-5" hint="por persona">Por ciudad</SectionHeader>
          {lived.length === 0 ? (
            upcoming.map(row)
          ) : (
            <>
              {lived.map(row)}
              {upcoming.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowUpcoming((v) => !v)}
                    aria-expanded={showUpcoming}
                    aria-controls={upcomingId}
                    className="list-row [--from:1.25rem] flex min-h-14 w-full cursor-pointer items-center gap-2 px-5 text-left transition-colors hover:bg-surface-2/60 focus-ring-inset"
                  >
                    <span className="flex-1 font-semibold text-ink">
                      Por venir
                      <span className="ml-2 text-note font-medium text-ink-3">
                        {upcoming.length} {upcoming.length === 1 ? "ciudad" : "ciudades"}
                        {unplanned > 0 && `, ${unplanned} sin plan`}
                      </span>
                    </span>
                    <ChevronDown
                      size={18}
                      strokeWidth={2}
                      className={`shrink-0 text-ink-3 transition-transform motion-reduce:transition-none ${showUpcoming ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <div id={upcomingId} className="fold" data-open={showUpcoming} inert={!showUpcoming}>
                    <div>{upcoming.map(row)}</div>
                  </div>
                </>
              )}
            </>
          )}
        </Card>
      </div>

      {b.current && (
        <div className="animate-rise-in stagger-4">
          <BudgetCategoryMix c={b.current} />
        </div>
      )}

      {/* El cierre de la página: el costo del viaje entero. Alojamiento y
          generales viven adentro, como partes del total y no como una card
          suelta repitiendo los mismos montos. */}
      <div className="animate-rise-in stagger-5">
        <ProjectionCard b={b} />
      </div>
    </div>
  );
}
