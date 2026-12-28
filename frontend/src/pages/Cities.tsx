import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ExternalLink, MapPin } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { errorDetail } from "@/api/client";
import { listCategories } from "@/api/categories";
import { getCityByCategory, getCityMovements, getCitySummary, getStops } from "@/api/cities";
import { getPace } from "@/api/dashboard";
import { deleteMovement } from "@/api/movements";
import AddMovementDialog from "@/components/AddMovementDialog";
import CategoryList from "@/components/CategoryList";
import DeltaBadge from "@/components/DeltaBadge";
import Flag from "@/components/Flag";
import MovementDays from "@/components/MovementDays";
import MovementSheet from "@/components/MovementSheet";
import PageHeader from "@/components/PageHeader";
import AnimatedUsd from "@/components/ui/AnimatedUsd";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Hero, { HeroStats } from "@/components/ui/Hero";
import { ListEnd } from "@/components/ui/Llama";
import SectionHeader from "@/components/ui/SectionHeader";
import Skeleton from "@/components/ui/Skeleton";
import SkeletonReveal from "@/components/ui/SkeletonReveal";
import { useToast } from "@/components/ui/Toast";
import { formatAmount, formatDayHeader, formatShortDate, formatUsd, parseMoney } from "@/lib/format";
import { useAndiamoUrl } from "@/lib/useConfig";
import { dayTotalShare, groupByDay } from "@/lib/groupByDay";
import { invalidateLedger } from "@/lib/queryClient";
import { useMe } from "@/lib/useMe";
import type { Category, CityPace, Movement } from "@/types";

/** Movimientos a la vista antes de "Ver todos". */
const FIRST = 10;

function fmtRange(a: string | null, b: string | null): string | null {
  if (!a && !b) return null;
  const f = (s: string | null) => (s ? formatDayHeader(s) : "…");
  return `${f(a)} – ${f(b)}`;
}

/** Rango corto dd/mm para las tarjetas del itinerario: "04/08 – 11/08". */
function shortRange(a: string | null, b: string | null): string | null {
  if (!a || !b) return null;
  return `${formatShortDate(a)} – ${formatShortDate(b)}`;
}

/** Sub-línea de la chip según el estado de la parada. */
function chipStatusLine(c: CityPace): string {
  if (c.is_archived) return "Archivada";
  // "reservado" aclara que el monto de arriba es lo ya cargado, no un ritmo.
  if (c.status === "future") {
    const noches = `${c.nights} noche${c.nights === 1 ? "" : "s"}`;
    return parseMoney(c.total_usd) > 0 ? `Reservado, ${noches}` : `Próxima, ${noches}`;
  }
  if (c.status === "current") return `En curso, día ${c.elapsed_nights}/${c.nights}`;
  return shortRange(c.arrival_date, c.departure_date) ?? `${c.movement_count} mov.`;
}

export default function Cities() {
  const qc = useQueryClient();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [viewing, setViewing] = useState<Movement | null>(null);
  const [editing, setEditing] = useState<Movement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Movement | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const selected = params.getAll("c");
  const selectedSet = new Set(selected);

  const del = useMutation({
    mutationFn: (m: Movement) => deleteMovement(m.id),
    onSuccess: () => {
      invalidateLedger(qc);
      setToDelete(null);
      setDeleteErr(null);
      toast("success", "Movimiento borrado");
    },
    onError: (e) => setDeleteErr(errorDetail(e, "No se pudo borrar. Probá de nuevo.")),
  });

  const { data: pace, isLoading: loadingPace, isError: errPace, refetch: refetchPace } = useQuery({
    queryKey: ["dashboard", "pace"],
    queryFn: getPace,
  });
  const { data: stops = [] } = useQuery({ queryKey: ["stops"], queryFn: getStops, staleTime: 60_000 });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: listCategories, staleTime: Infinity });
  const { data: me } = useMe();
  const andiamoUrl = useAndiamoUrl();

  const key = selected.slice().sort();
  const { data: summary, isError: errSummary, refetch: refetchSummary } = useQuery({ queryKey: ["city", "summary", key], queryFn: () => getCitySummary(selected) });
  const { data: byCat = [], isError: errCat, refetch: refetchCat } = useQuery({ queryKey: ["city", "cat", key], queryFn: () => getCityByCategory(selected) });
  const { data: movements = [], isLoading: loadingMovs, isError: errMovs, refetch: refetchMovs } = useQuery({
    queryKey: ["city", "movs", key],
    queryFn: () => getCityMovements(selected),
  });

  const cityError = errPace || errSummary || errCat || errMovs;
  function retryCity() {
    if (errPace) refetchPace();
    if (errSummary) refetchSummary();
    if (errCat) refetchCat();
    if (errMovs) refetchMovs();
  }

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])) as Record<number, Category>,
    [categories],
  );
  const stopMap = useMemo(() => Object.fromEntries(stops.map((s) => [s.slug, s])), [stops]);
  // "Ver todos" vale para esta selección: al cambiar de ciudad se vuelve a plegar.
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const selectionKey = key.join("|");
  const expanded = expandedFor === selectionKey || movements.length <= FIRST;
  const groups = useMemo(
    () => groupByDay(expanded ? movements : movements.slice(0, FIRST)),
    [movements, expanded],
  );
  // El total de cada día sale de la lista entera: con el último día cortado a la
  // mitad, sumar solo lo visible diría que ese día se gastó menos.
  const dayTotals = useMemo(
    () => new Map(groupByDay(movements).map((g) => [g.date, me ? dayTotalShare(g.items, me.id) : 0])),
    [movements, me],
  );
  const flags = useMemo(
    () => Object.fromEntries(stops.map((s) => [s.slug, s.country_flag])),
    [stops],
  );
  const cities = pace?.cities ?? [];
  const paceMap = useMemo(
    () => Object.fromEntries(cities.map((c) => [c.stop_slug, c])) as Record<string, CityPace>,
    [cities],
  );

  // Slugs que ya no existen (parada borrada en Andiamo, deep-link viejo del bot,
  // marcador de una ciudad renombrada) se sacan de la selección en cuanto hay
  // itinerario con qué comparar. Sin esto la página quedaba con el hero titulado
  // con el slug crudo ("no-existe · USD 0") y los tres KPI en skeleton PARA
  // SIEMPRE: `singlePace` nunca llegaba, así que el `ready` no se cumplía nunca.
  // Se corrige la URL, no solo la vista: el marcador queda sano para la próxima.
  useEffect(() => {
    if (!pace || selected.length === 0) return;
    const known = new Set([...cities.map((c) => c.stop_slug), ...stops.map((s) => s.slug)]);
    const valid = selected.filter((s) => known.has(s));
    if (valid.length === selected.length) return;
    const p = new URLSearchParams();
    for (const s of valid) p.append("c", s);
    setParams(p, { replace: true });
  }, [pace, cities, stops, selected, setParams]);

  function toggle(slug: string) {
    const next = new Set(selected);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    const p = new URLSearchParams();
    for (const s of next) p.append("c", s);
    setParams(p, { replace: true });
  }

  const single = selected.length === 1 ? stopMap[selected[0]] : undefined;
  const singlePace = selected.length === 1 ? paceMap[selected[0]] : undefined;
  const range = single ? fmtRange(single.arrival_date, single.departure_date) : null;
  const heading =
    selected.length === 0
      ? "Todas las ciudades"
      : selected.length === 1
        ? single?.name ?? singlePace?.city_name ?? selected[0]
        : `${selected.length} ciudades`;
  const flag = single?.country_flag ?? singlePace?.country_flag;

  // Vista compuesta de UNA selección (no secciones independientes como el
  // Dashboard): si falla cualquiera de los 4 queries, la página parcial no
  // sirve — error de página completa con retry, igual que /presupuesto.
  if (cityError) {
    return (
      <div className="flex flex-col gap-5">
        <PageHeader title="Ciudades" />
        <ErrorState onRetry={retryCity} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Ciudades" />

      {/* Itinerario: una tarjeta por parada, en el orden del viaje, con su
          $/día (alojamiento prorrateado) — comparable entre estadías. */}
      <SkeletonReveal ready={!loadingPace} skeleton={<Skeleton className="h-24" />}>
        {() => cities.length === 0 ? null : (
        <div className="animate-rise-in stagger-1 -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:-mx-8 lg:px-8">
          <motion.button
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
            aria-pressed={selected.length === 0}
            whileTap={{ scale: 0.96 }}
            className={`flex w-[9.5rem] shrink-0 cursor-pointer flex-col items-start gap-1 rounded-2xl p-3 text-left transition-colors ${
              selected.length === 0
                ? "focus-ring bg-brick text-white"
                : "focus-ring bg-surface text-ink-2 soft-card hover:bg-surface-2"
            }`}
          >
            <span className="text-sm font-bold">Todo el viaje</span>
            <span className={`font-display text-lg leading-none font-tabular ${selected.length === 0 ? "text-white" : "text-ink"}`}>
              {pace?.trip.avg_per_day_usd ? `${formatUsd(pace.trip.avg_per_day_usd, "whole")}/día` : "—"}
            </span>
            <span className={`text-meta font-medium ${selected.length === 0 ? "text-white/85" : "text-ink-3"}`}>
              {pace?.trip.status === "not_started" ? "Previsto, " : ""}
              {cities.length} paradas
            </span>
          </motion.button>
          {cities.map((c) => {
            const active = selectedSet.has(c.stop_slug);
            return (
              <motion.button
                key={c.stop_slug}
                onClick={() => toggle(c.stop_slug)}
                aria-pressed={active}
                whileTap={{ scale: 0.96 }}
                className={`flex w-[9.5rem] shrink-0 cursor-pointer flex-col items-start gap-1 rounded-2xl p-3 text-left transition-colors ${
                  active
                    ? "focus-ring bg-brick text-white"
                    : c.status === "future"
                      ? "focus-ring bg-surface-2 text-ink-3 hover:bg-border"
                      : "focus-ring bg-surface text-ink-2 soft-card hover:bg-surface-2"
                }`}
              >
                <span className="flex max-w-full items-center gap-1.5 text-sm font-bold">
                  {c.country_flag && <Flag flag={c.country_flag} className="shrink-0 text-sm leading-none" />}
                  {/* min-w-0: sin esto el flex item no baja de su ancho de
                      contenido y `truncate` nunca llega a cortar. */}
                  <span className="min-w-0 truncate">{c.city_name}</span>
                  {c.is_archived && (
                    <Archive
                      size={12}
                      strokeWidth={2}
                      aria-label="Ciudad archivada"
                      className={`shrink-0 ${active ? "text-white/85" : "text-ink-3"}`}
                    />
                  )}
                </span>
                {/* También las futuras muestran $/día: con la reserva cargada
                    ya se puede comparar el ritmo previsto contra el resto del
                    viaje. Que sea una proyección lo dice la línea "reservado". */}
                <span className={`font-display text-lg leading-none font-tabular ${active ? "text-white" : "text-ink"}`}>
                  {c.per_day_usd && parseMoney(c.per_day_usd) > 0 ? `${formatUsd(c.per_day_usd, "whole")}/día` : "—"}
                </span>
                {/* ink-3, no ink-faint: los chips futuros son surface-2, donde
                    ink-faint no llega a 4.5:1. */}
                <span className={`text-meta font-medium ${active ? "text-white/85" : "text-ink-3"}`}>
                  {chipStatusLine(c)}
                </span>
              </motion.button>
            );
          })}
        </div>
        )}
      </SkeletonReveal>

      {/* Header / hero de la selección */}
      <Hero padding="md" className="animate-rise-in stagger-1">
          <div className="flex items-center gap-3">
            {flag ? (
              <Flag flag={flag} className="text-3xl leading-none" />
            ) : (
              <MapPin size={26} strokeWidth={2} aria-hidden="true" />
            )}
            <div>
              <h2 className="font-display text-2xl leading-none">{heading}</h2>
              {(range || single?.country) && (
                <p className="mt-1 text-sm text-white/85">
                  {single?.country}
                  {single?.country && range ? ", " : ""}
                  {range}
                </p>
              )}
            </div>
            {single && andiamoUrl && (
              <a
                href={`${andiamoUrl}/stops/${single.slug}`}
                target="_blank"
                rel="noopener"
                className="focus-ring-inverse ml-auto flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/25"
              >
                Andiamo
                <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
              </a>
            )}
          </div>
          {/* Nunca "USD 0" como placeholder: hasta que la data llegue va un
              skeleton sobre el gradiente (regla de system.md). */}
          {summary && (selected.length !== 1 || singlePace) ? (
            <>
              <p className="mt-5 text-sm text-white/85">Mi gasto</p>
              <p className="mt-1 font-display text-5xl leading-none tracking-display font-tabular">
                <AnimatedUsd value={summary.total_usd} />
              </p>
              {/* Con una ciudad, el modelo prorrateado (ritmo, dormir, vivir);
                  si no, los agregados de la selección. */}
              {singlePace && singlePace.nights > 0 ? (
                <>
                  <p className="mt-3 text-sm text-white/85">
                    {summary.movement_count} movimiento{summary.movement_count === 1 ? "" : "s"} en{" "}
                    {summary.days} noche{summary.days === 1 ? "" : "s"}
                  </p>
                  <HeroStats
                    items={[
                      {
                        label: "Por día",
                        value: formatUsd(singlePace.per_day_usd ?? "0", "whole"),
                        badge: <DeltaBadge pct={singlePace.delta_vs_trip_pct} />,
                      },
                      { label: "Dormir por noche", value: formatUsd(singlePace.lodging_per_night_usd ?? "0", "whole") },
                      { label: "Vivir por día", value: formatUsd(singlePace.other_per_day_usd ?? "0", "whole") },
                    ]}
                  />
                </>
              ) : (
                <HeroStats
                  items={[
                    { label: "Movimientos", value: String(summary.movement_count) },
                    { label: "Noches", value: String(summary.days) },
                    { label: "Por día", value: formatUsd(summary.avg_per_day_usd ?? "0", "whole") },
                  ]}
                />
              )}
            </>
          ) : (
            <div aria-busy="true" className="mt-5">
              <span role="status" className="sr-only">Cargando…</span>
              <div className="animate-skeleton h-12 w-44 rounded-lg bg-white/20" />
              <div className="animate-skeleton mt-6 h-16 w-full rounded-lg bg-white/15" />
            </div>
          )}
      </Hero>

      {byCat.length > 0 && (
        <div className="animate-rise-in stagger-3">
          <CategoryList
            data={byCat}
            wide
            // La lista filtra por una sola ciudad: con varias elegidas no hay
            // enlace que muestre lo mismo que la fila.
            linkFor={
              selected.length > 1
                ? undefined
                : (id) => {
                    const p = new URLSearchParams({ mine: "1", cat: String(id) });
                    const city = single?.name ?? singlePace?.city_name;
                    if (city) p.set("city", city);
                    return `/movimientos?${p}`;
                  }
            }
          />
        </div>
      )}

      {/* Detalle de movimientos */}
      <div>
        <SectionHeader className="mb-1">Movimientos</SectionHeader>
        <SkeletonReveal
          ready={!loadingMovs}
          skeleton={
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}
            </div>
          }
        >
          {() => movements.length === 0 ? (
          <Card>
            <EmptyState title="Sin movimientos" description="No hay gastos para esta selección." />
          </Card>
          ) : (
          <>
            <MovementDays
              groups={groups}
              totalOf={(g) => dayTotals.get(g.date) ?? 0}
              myId={me?.id}
              categories={catMap}
              flags={flags}
              preferShare
              headingAs="h3"
              onOpen={setViewing}
              onEdit={(mv) => { setEditing(mv); setEditOpen(true); }}
              onDelete={(mv) => { setDeleteErr(null); setToDelete(mv); }}
            />
            {expanded ? (
              <ListEnd />
            ) : (
              <Button
                variant="secondary"
                className="mt-4 w-full"
                onClick={() => setExpandedFor(selectionKey)}
              >
                Ver los {movements.length} movimientos
              </Button>
            )}
          </>
          )}
        </SkeletonReveal>
      </div>

      {viewing && (
        <MovementSheet
          mv={viewing}
          myId={me?.id}
          category={viewing.category_id != null ? catMap[viewing.category_id] : undefined}
          flag={viewing.stop_slug ? stopMap[viewing.stop_slug]?.country_flag : undefined}
          onEdit={(mv) => { setViewing(null); setEditing(mv); setEditOpen(true); }}
          onDelete={(mv) => { setViewing(null); setDeleteErr(null); setToDelete(mv); }}
          onClose={() => setViewing(null)}
        />
      )}
      {editOpen && <AddMovementDialog editing={editing} onClose={() => setEditOpen(false)} />}
      {toDelete && (
        <ConfirmDialog
          title="Borrar movimiento"
          message={`¿Borrar "${toDelete.description || toDelete.type}" (${toDelete.currency} ${formatAmount(toDelete.amount)})?`}
          busy={del.isPending}
          error={deleteErr}
          onConfirm={() => del.mutate(toDelete)}
          onClose={() => { if (!del.isPending) { setToDelete(null); setDeleteErr(null); } }}
        />
      )}
    </div>
  );
}
