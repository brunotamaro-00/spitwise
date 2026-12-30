import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { getBudget } from "@/api/budget";
import { listCategories } from "@/api/categories";
import { getStops } from "@/api/cities";
import { listUsers } from "@/api/users";
import { getBalance, getByCategory, getPace, getSummary } from "@/api/dashboard";
import { listMovements } from "@/api/movements";
import BalanceHero from "@/components/BalanceHero";
import TripCostCard from "@/components/budget/TripCostCard";
import CategoryList from "@/components/CategoryList";
import CityPaceChart from "@/components/CityPaceChart";
import MovementRow from "@/components/MovementRow";
import MovementSheet from "@/components/MovementSheet";
import PageHeader from "@/components/PageHeader";
import SettleDialog from "@/components/SettleDialog";
import AnimatedUsd from "@/components/ui/AnimatedUsd";
import Card from "@/components/ui/Card";
import AsyncSection from "@/components/ui/AsyncSection";
import EmptyState from "@/components/ui/EmptyState";
import Hero from "@/components/ui/Hero";
import SectionHeader from "@/components/ui/SectionHeader";
import Skeleton from "@/components/ui/Skeleton";
import { capitalize, formatUsd } from "@/lib/format";
import { myShare } from "@/lib/share";
import { useMe } from "@/lib/useMe";
import type { Category, Movement } from "@/types";

export default function Dashboard() {
  const [settle, setSettle] = useState(false);
  const [viewing, setViewing] = useState<Movement | null>(null);
  const balance = useQuery({ queryKey: ["balance"], queryFn: getBalance });
  const summary = useQuery({ queryKey: ["dashboard", "summary"], queryFn: getSummary });
  const byCat = useQuery({ queryKey: ["dashboard", "cat"], queryFn: getByCategory });
  const pace = useQuery({ queryKey: ["dashboard", "pace"], queryFn: getPace });
  // Misma key que /presupuesto: el costo del viaje se calcula en un solo lugar
  // y navegar entre las dos páginas no lo vuelve a pedir.
  const budget = useQuery({ queryKey: ["budget"], queryFn: getBudget });
  const users = useQuery({ queryKey: ["users"], queryFn: listUsers, staleTime: Infinity });
  const recent = useQuery({ queryKey: ["movements"], queryFn: listMovements });
  const categories = useQuery({ queryKey: ["categories"], queryFn: listCategories, staleTime: Infinity });
  const stops = useQuery({ queryKey: ["stops"], queryFn: getStops, staleTime: 60_000 });
  const me = useMe();

  const catMap = useMemo(
    () => Object.fromEntries((categories.data ?? []).map((c) => [c.id, c])) as Record<number, Category>,
    [categories.data],
  );
  const stopFlags = useMemo(
    () => Object.fromEntries((stops.data ?? []).map((s) => [s.slug, s.country_flag])),
    [stops.data],
  );
  const lastMovs = (recent.data ?? []).slice(0, 4);

  // Parte del total del hero que todavía no entró al balance (pending/awaiting).
  // El hero muestra `summary.total_usd`, que es la parte del usuario, así que se
  // suma con `myShare` para que las dos cifras hablen de lo mismo.
  const unsettled = useMemo(() => {
    let usd = 0;
    let count = 0;
    for (const m of recent.data ?? []) {
      if (m.type !== "expense") continue;
      if (m.status !== "pending" && m.status !== "awaiting") continue;
      const share = me.data ? myShare(m, me.data.id) : 0;
      if (share <= 0) continue;
      usd += share;
      count += 1;
    }
    return { usd, count };
  }, [recent.data, me.data]);

  const names: Record<number, string> = Object.fromEntries(
    (users.data ?? []).map((u) => [u.id, capitalize(u.username)]),
  );

  const trip = pace.data?.trip;
  const preTrip = trip?.status === "not_started";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Inicio" brand />

      {/* Hero del viaje: el gasto total manda; el balance es secundario. */}
      <div className="animate-rise-in stagger-1">
        <AsyncSection query={summary} skeleton={<Skeleton className="h-44" />}>
          {() => summary.data!.movement_count === 0 ? (
          <Card>
            <EmptyState
              title="Sin gastos todavía"
              description="Tocá el + para cargar el primero."
            />
          </Card>
          ) : (
          <Hero eyebrow="Tu gasto en todo el viaje">
            <p className="mt-2 font-display text-6xl leading-none tracking-display font-tabular lg:text-7xl">
              <AnimatedUsd value={summary.data!.total_usd} />
            </p>
            <p className="mt-3 flex flex-wrap gap-x-4 text-sm text-white/85">
              <span>
                {summary.data!.movement_count} movimiento{summary.data!.movement_count === 1 ? "" : "s"}
              </span>
              {trip?.avg_per_day_usd && (
                <span>
                  <span className="font-tabular font-semibold text-white">{formatUsd(trip.avg_per_day_usd, "whole")}</span>
                  {preTrip ? " por día previsto" : " por día"}
                </span>
              )}
            </p>
            {/* El total incluye reservas futuras; el balance de abajo no. Sin
                decirlo, la diferencia entre las dos cifras no se explica. */}
            {unsettled.count > 0 && (
              <p className="mt-4 border-t border-white/20 pt-3 text-sm text-white/85">
                Incluye {unsettled.count}{" "}
                {unsettled.count === 1
                  ? "gasto reservado que todavía no se pagó"
                  : "gastos reservados que todavía no se pagaron"}
                :{" "}
                <span className="font-tabular font-semibold text-white">{formatUsd(String(unsettled.usd))}</span>
              </p>
            )}
          </Hero>
          )}
        </AsyncSection>
      </div>

      <div className="animate-rise-in stagger-2">
        <AsyncSection query={balance} skeleton={<Skeleton className="h-20" />}>
          {() => (
            <BalanceHero balance={balance.data!} names={names} myId={me.data?.id} onSettle={() => setSettle(true)} />
          )}
        </AsyncSection>
      </div>

      <div className="animate-rise-in stagger-3 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AsyncSection query={byCat} skeleton={<Skeleton className="h-64" />}>
            {/* `mine=1`: los montos de acá son mi parte, así la lista que se abre
                suma lo mismo que la fila que toqué. */}
            {() => <CategoryList data={byCat.data!} linkFor={(id) => `/movimientos?mine=1&cat=${id}`} />}
          </AsyncSection>
        </div>
        <div className="lg:col-span-7">
          <AsyncSection query={pace} skeleton={<Skeleton className="h-64" />}>
            {() => <CityPaceChart cities={pace.data!.cities} trip={pace.data!.trip} />}
          </AsyncSection>
        </div>
      </div>

      {/* El mismo bloque que cierra /presupuesto: cuánto sale el viaje entero.
          Acá va sin el veredicto contra la banda — ese es el trabajo de esa
          página, y el Dashboard no tiene el resto del contexto que lo sostiene. */}
      <div className="animate-rise-in stagger-4">
        <AsyncSection query={budget} skeleton={<Skeleton className="h-56" />}>
          {() => <TripCostCard cost={budget.data!.cost} fixed={budget.data!.fixed} />}
        </AsyncSection>
      </div>

      {/* Lo último que entró (por carga, no por fecha): el pulso del ledger
          sin salir del dashboard. */}
      {lastMovs.length > 0 && (
        <div className="animate-rise-in stagger-5">
            <SectionHeader
              className="mb-1"
              action={
                <Link
                  to="/movimientos"
                  className="flex min-h-11 items-center gap-1 rounded-full text-sm font-semibold text-brick-ink transition-colors hover:text-brick-press focus-ring"
                >
                  Ver todos
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Link>
              }
            >
              Últimos movimientos
            </SectionHeader>
            <div className="list-surface">
            {lastMovs.map((m) => (
              <MovementRow
                key={m.id}
                mv={m}
                myId={me.data?.id}
                category={m.category_id != null ? catMap[m.category_id] : undefined}
                flag={m.stop_slug ? stopFlags[m.stop_slug] : undefined}
                readOnly
                onOpen={setViewing}
              />
            ))}
            </div>
        </div>
      )}

      {viewing && (
        <MovementSheet
          mv={viewing}
          myId={me.data?.id}
          category={viewing.category_id != null ? catMap[viewing.category_id] : undefined}
          flag={viewing.stop_slug ? stopFlags[viewing.stop_slug] : undefined}
          onClose={() => setViewing(null)}
        />
      )}
      {settle && <SettleDialog balance={balance.data} onClose={() => setSettle(false)} />}
    </div>
  );
}
