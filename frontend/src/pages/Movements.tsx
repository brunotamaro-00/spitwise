import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { errorDetail } from "@/api/client";
import { listCategories } from "@/api/categories";
import { getStops } from "@/api/cities";
import { deleteMovement, listMovements } from "@/api/movements";
import AddMovementDialog from "@/components/AddMovementDialog";
import MovementFiltersSheet, {
  type CityOption,
  NO_CITY,
} from "@/components/MovementFiltersSheet";
import MovementDays from "@/components/MovementDays";
import MovementSheet from "@/components/MovementSheet";
import PageHeader from "@/components/PageHeader";
import PendingConfirmBanner from "@/components/PendingConfirmBanner";
import { CountBadge } from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Field";
import { ListEnd } from "@/components/ui/Llama";
import Skeleton from "@/components/ui/Skeleton";
import SkeletonReveal from "@/components/ui/SkeletonReveal";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { categoryLabel, cityLabel, descriptionLabel } from "@/i18n/data";
import { formatAmount, formatShortDate, formatUsd } from "@/lib/format";
import { createdDayKey, dayTotalShare, dayTotalUsd, groupByDay } from "@/lib/groupByDay";
import { invalidateLedger } from "@/lib/queryClient";
import { involvesMe, myShare, needsConfirmation } from "@/lib/share";
import { useTripToday } from "@/lib/useTripToday";
import { useMe } from "@/lib/useMe";
import type { Category, Movement } from "@/types";

const EMPTY = { onlyMine: false, city: "", categoryId: "", from: "", to: "", q: "" };

/** Dónde busca el campo de búsqueda: lo que se ve en la fila y lo guardado, así
 *  "london" y "londres" encuentran lo mismo. */
function searchText(m: Movement): string {
  const description = m.description ?? "";
  const city = m.city_name ?? "";
  return [description, descriptionLabel(description), city, cityLabel(city)].join(" ").toLowerCase();
}

/** Pill de un filtro activo: tocarla lo saca. */
function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      aria-label={t.filters.remove(label)}
      onClick={onRemove}
      className="group animate-fade-in flex min-h-11 cursor-pointer items-center rounded-full focus-ring"
    >
      <span className="flex items-center gap-1.5 rounded-full bg-brick-bg px-3 py-1.5 text-sm font-semibold text-brick-ink transition-colors group-hover:bg-brick-border">
        {label}
        <X size={14} strokeWidth={2} aria-hidden="true" />
      </span>
    </button>
  );
}

export default function Movements() {
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState<Movement | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [viewing, setViewing] = useState<Movement | null>(null);
  const [toDelete, setToDelete] = useState<Movement | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [params, setParams] = useSearchParams();
  // Estado inicial desde la URL, para que los deep-links del bot lleguen filtrados.
  const [f, setF] = useState({
    onlyMine: params.get("mine") === "1",
    city: params.get("city") ?? "",
    categoryId: params.get("cat") ?? "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    q: params.get("q") ?? "",
  });

  // Sincroniza filtros → URL (para copiar/compartir y para deep-links).
  useEffect(() => {
    const p = new URLSearchParams();
    if (f.onlyMine) p.set("mine", "1");
    if (f.city) p.set("city", f.city);
    if (f.categoryId) p.set("cat", f.categoryId);
    if (f.from) p.set("from", f.from);
    if (f.to) p.set("to", f.to);
    if (f.q) p.set("q", f.q);
    setParams(p, { replace: true });
  }, [f, setParams]);

  const { data = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["movements"],
    queryFn: listMovements,
  });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: listCategories, staleTime: Infinity });
  const { data: stops = [] } = useQuery({ queryKey: ["stops"], queryFn: getStops, staleTime: 60_000 });
  const { data: me } = useMe();

  const catMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c])) as Record<number, Category>,
    [categories],
  );
  const flagMap = useMemo(
    () => Object.fromEntries(stops.map((s) => [s.slug, s.country_flag])) as Record<string, string | null>,
    [stops],
  );
  // Ciudades con movimientos, con su bandera (vía el stop del primer movimiento).
  // Si hay gastos sin parada, se agrega al final la opción "Sin ciudad" (General).
  const cityOptions = useMemo<CityOption[]>(() => {
    const seen = new Map<string, string | null>();
    let hasNone = false;
    for (const m of data) {
      if (m.city_name) {
        if (!seen.has(m.city_name)) {
          seen.set(m.city_name, m.stop_slug ? flagMap[m.stop_slug] ?? null : null);
        }
      } else {
        hasNone = true;
      }
    }
    const opts: CityOption[] = [...seen].map(([name, flag]) => ({ name, flag }));
    if (hasNone) opts.push({ name: NO_CITY, flag: null });
    return opts;
  }, [data, flagMap]);
  const usedCategoryIds = useMemo(
    () => new Set(data.map((m) => m.category_id).filter((x): x is number => x != null)),
    [data],
  );

  const tripToday = useTripToday();

  const del = useMutation({
    mutationFn: (m: Movement) => deleteMovement(m.id),
    onSuccess: () => {
      invalidateLedger(qc);
      setToDelete(null);
      setDeleteErr(null);
      toast("success", t.movement.deleted);
    },
    onError: (e) => setDeleteErr(errorDetail(e, t.errors.delete)),
  });

  // Gastos vencidos que esperan confirmación (aviso arriba, sin importar filtros).
  const toConfirm = useMemo(
    () => data.filter((m) => needsConfirmation(m, tripToday)),
    [data, tripToday],
  );

  const filtered = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    return data.filter((m) => {
      if (f.onlyMine && me && !involvesMe(m, me.id)) return false;
      if (f.city && (f.city === NO_CITY ? m.city_name != null : m.city_name !== f.city)) return false;
      if (f.categoryId && String(m.category_id) !== f.categoryId) return false;
      if (f.from && createdDayKey(m) < f.from) return false;
      if (f.to && createdDayKey(m) > f.to) return false;
      if (q && !searchText(m).includes(q)) return false;
      return true;
    });
  }, [data, f, me]);

  // Agrupar preservando el orden del backend, por día de carga en TZ del browser.
  const groups = useMemo(() => groupByDay(filtered), [filtered]);

  const totals = useMemo(() => {
    let visible = 0;
    let mine = 0;
    // "Por confirmar" queda reservado para el aviso y el badge (lo que ya pide
    // una acción); acá entran todas las reservas futuras y se nombran distinto.
    // Lo pendiente/por confirmar SÍ cuenta en estos totales pero NO en el
    // balance (compute_balance lo excluye). Sin desglosarlo, la diferencia entre
    // las dos cifras no tiene explicación visible en ningún lado de la app.
    let unsettled = 0;
    let unsettledCount = 0;
    for (const m of filtered) {
      if (m.type !== "expense") continue;
      visible += Number(m.amount_usd);
      if (me) mine += myShare(m, me.id);
      if (m.status === "pending" || m.status === "awaiting") {
        unsettled += Number(m.amount_usd);
        unsettledCount += 1;
      }
    }
    return { visible, mine, unsettled, unsettledCount };
  }, [filtered, me]);

  const activeCategory = f.categoryId ? catMap[Number(f.categoryId)] : undefined;
  const activeCount =
    (f.onlyMine ? 1 : 0) + (f.city ? 1 : 0) + (f.categoryId ? 1 : 0) +
    (f.from ? 1 : 0) + (f.to ? 1 : 0) + (f.q ? 1 : 0);

  return (
    <div>
      <div className="mb-3">
        <PageHeader title={t.movement.title}>
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            aria-label={t.filters.title}
            aria-haspopup="dialog"
            className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink focus-ring"
          >
            <SlidersHorizontal size={20} strokeWidth={2} aria-hidden="true" />
            {activeCount > 0 && (
              <CountBadge
                count={activeCount}
                tone="brick"
                size="sm"
                className="absolute right-0 top-0"
                aria-label={t.filters.active(activeCount)}
              />
            )}
          </button>
        </PageHeader>
      </div>

      {isError && (
        <div className="mb-3">
          <ErrorState onRetry={() => refetch()} />
        </div>
      )}

      <PendingConfirmBanner items={toConfirm} />

      {/* Búsqueda siempre a mano; el resto de los filtros viven en el sheet. */}
      <div className="relative mb-3">
        <Search
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3"
        />
        <Input
          placeholder={t.movement.search}
          aria-label={t.movement.searchLabel}
          value={f.q}
          onChange={(e) => setF({ ...f, q: e.target.value })}
          className="rounded-full bg-surface pl-11 pr-11"
        />
        {f.q && (
          <button
            type="button"
            aria-label={t.movement.clearSearch}
            onClick={() => setF({ ...f, q: "" })}
            className="animate-fade-in absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-full text-ink-3 transition-colors hover:text-ink focus-ring"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Pills de filtros activos (la búsqueda tiene su propia X). */}
      {(f.onlyMine || f.city || f.categoryId || f.from || f.to) && (
        <div className="mb-2 flex flex-wrap items-center gap-x-1.5">
          {f.onlyMine && (
            <FilterPill label={t.filters.onlyMinePill} onRemove={() => setF({ ...f, onlyMine: false })} />
          )}
          {f.categoryId && (
            <FilterPill
              label={activeCategory ? categoryLabel(activeCategory.name) : t.category.label}
              onRemove={() => setF({ ...f, categoryId: "" })}
            />
          )}
          {f.city && (
            <FilterPill
              label={f.city === NO_CITY ? t.filters.noCity : cityLabel(f.city)}
              onRemove={() => setF({ ...f, city: "" })}
            />
          )}
          {(f.from || f.to) && (
            <FilterPill
              label={
                f.from && f.to
                  ? f.from === f.to
                    ? formatShortDate(f.from)
                    : `${formatShortDate(f.from)} – ${formatShortDate(f.to)}`
                  : f.from
                    ? t.filters.from(formatShortDate(f.from))
                    : t.filters.until(formatShortDate(f.to))
              }
              onRemove={() => setF({ ...f, from: "", to: "" })}
            />
          )}
          <button
            onClick={() => setF(EMPTY)}
            className="min-h-11 cursor-pointer rounded-full px-2 text-sm font-semibold text-ink-3 transition-colors hover:text-ink focus-ring"
          >
            {t.filters.clearAll}
          </button>
        </div>
      )}

      {/* aria-live: al tipear en la búsqueda o tocar un filtro, esta barra es lo
          único que dice cuántos quedaron. Sin live region el cambio era mudo. */}
      {!isLoading && data.length > 0 && (
        <div aria-live="polite" className="mb-2 px-1">
          <div className="flex items-end justify-between gap-4">
            <p className="text-sm text-ink-3">
              {filtered.length === data.length
                ? t.movement.count(data.length)
                : t.movement.countFiltered(filtered.length, data.length)}
              <span className="block font-tabular text-lg font-bold leading-tight text-ink">
                {formatUsd(String(totals.visible))}
              </span>
            </p>
            <p className="text-right text-sm text-ink-3">
              {t.movement.yourShare}
              <span className="block font-tabular text-lg font-bold leading-tight text-brick-ink">
                {formatUsd(String(totals.mine))}
              </span>
            </p>
          </div>
          {totals.unsettledCount > 0 && (
            <p className="mt-1 text-sm text-ink-3">
              {t.movement.includesUnpaid(totals.unsettledCount)}{" "}
              <span className="whitespace-nowrap font-tabular font-semibold">{formatUsd(String(totals.unsettled))}</span>
            </p>
          )}
        </div>
      )}

      <SkeletonReveal
        ready={!isLoading}
        skeleton={
          <div className="flex flex-col gap-2">
            {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}
          </div>
        }
      >
        {() => data.length === 0 ? (
        <Card>
          <EmptyState title={t.movement.emptyTitle}
            description={t.movement.emptyDescription} />
        </Card>
        ) : filtered.length === 0 ? (
        <Card className="animate-fade-in">
          <EmptyState title={t.movement.noMatchTitle}
            description={t.movement.noMatchDescription}
            action={
              <Button variant="secondary" size="sm" onClick={() => setF(EMPTY)}>
                {t.movement.clearFilters}
              </Button>
            } />
        </Card>
        ) : (
        // key por firma de filtros: al cambiar un filtro la lista re-entra con
        // un fade corto en vez de un swap seco (reduced-motion la apaga).
        <div key={JSON.stringify(f)} className="animate-fade-in">
          <MovementDays
            groups={groups}
            totalOf={(g) => (f.onlyMine && me ? dayTotalShare(g.items, me.id) : dayTotalUsd(g.items))}
            myId={me?.id}
            categories={catMap}
            flags={flagMap}
            preferShare={f.onlyMine}
            onOpen={setViewing}
            onEdit={(mv) => { setEditing(mv); setEditOpen(true); }}
            onDelete={(mv) => { setDeleteErr(null); setToDelete(mv); }}
          />
          <ListEnd />
        </div>
        )}
      </SkeletonReveal>

      {viewing && (
        <MovementSheet
          mv={viewing}
          myId={me?.id}
          category={viewing.category_id != null ? catMap[viewing.category_id] : undefined}
          flag={viewing.stop_slug ? flagMap[viewing.stop_slug] : undefined}
          onEdit={(mv) => { setViewing(null); setEditing(mv); setEditOpen(true); }}
          onDelete={(mv) => { setViewing(null); setDeleteErr(null); setToDelete(mv); }}
          onClose={() => setViewing(null)}
        />
      )}
      {showFilters && (
        <MovementFiltersSheet
          filters={f}
          categories={categories.filter((c) => usedCategoryIds.has(c.id))}
          cities={cityOptions}
          activeCount={activeCount}
          onChange={(patch) => setF((prev) => ({ ...prev, ...patch }))}
          onClear={() => setF(EMPTY)}
          onClose={() => setShowFilters(false)}
        />
      )}
      {editOpen && <AddMovementDialog editing={editing} onClose={() => setEditOpen(false)} />}
      {toDelete && (
        <ConfirmDialog
          title={t.movement.deleteTitle}
          message={t.movement.deleteMessage(
            toDelete.description ? descriptionLabel(toDelete.description) : t.movement.oneLower,
            `${toDelete.currency} ${formatAmount(toDelete.amount)}`,
          )}
          busy={del.isPending}
          error={deleteErr}
          onConfirm={() => del.mutate(toDelete)}
          onClose={() => { if (!del.isPending) { setToDelete(null); setDeleteErr(null); } }}
        />
      )}
    </div>
  );
}
