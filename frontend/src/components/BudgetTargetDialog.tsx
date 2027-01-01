import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { errorDetail } from "@/api/client";
import { deleteStopBudget, putStopBudget } from "@/api/budget";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { cityLabel } from "@/i18n/data";
import { formatUsd, normalizeAmountInput, sanitizeAmountInput, toInputValue } from "@/lib/format";
import type { CityBudget } from "@/types";

/** Fija el plan de "vivir" de una parada: un RANGO USD/día por persona.
 *
 *  Rango y no número porque un presupuesto de viaje nunca es un punto: el
 *  techo es el límite (recién arriba de ahí se pasaron) y el centro, derivado,
 *  es el objetivo contra el que se miden colchón y proyección.
 *
 *  Solo invalida `["budget"]`: el plan no es un movimiento, así que no toca
 *  balance, dashboard ni la lista de gastos. */
export default function BudgetTargetDialog({ city, onClose }: {
  city: CityBudget;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [min, setMin] = useState(
    city.target_min_usd ? toInputValue(city.target_min_usd) : "",
  );
  const [max, setMax] = useState(
    city.target_max_usd ? toInputValue(city.target_max_usd) : "",
  );
  const [note, setNote] = useState(city.note ?? "");
  const [err, setErr] = useState<string | null>(null);

  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ["budget"] });
    toast("success", msg);
    onClose();
  };

  const save = useMutation({
    mutationFn: () =>
      putStopBudget(city.stop_slug, {
        daily_min_usd: normalizeAmountInput(min),
        daily_max_usd: normalizeAmountInput(max),
        note: note.trim() || null,
      }),
    onSuccess: () => done(t.budget.saved),
    onError: (e) => setErr(errorDetail(e, t.errors.savePlan)),
  });

  const remove = useMutation({
    mutationFn: () => deleteStopBudget(city.stop_slug),
    onSuccess: () => done(t.budget.deleted),
    onError: (e) => setErr(errorDetail(e, t.errors.deletePlan)),
  });

  const busy = save.isPending || remove.isPending;

  const lo = Number(normalizeAmountInput(min));
  const hi = Number(normalizeAmountInput(max));
  const center = lo > 0 && hi >= lo ? (lo + hi) / 2 : null;

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    if (!(lo > 0) || !(hi > 0)) {
      setErr(t.budget.missingRange);
      return;
    }
    if (hi < lo) {
      setErr(t.budget.badRange);
      return;
    }
    save.mutate();
  }

  return (
    <Modal title={cityLabel(city.city_name)} onClose={onClose} size="sm" locked={busy}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field
          label={t.budget.dailyPlan}
          hint={t.budget.dailyPlanHint}
        >
          <div className="flex items-center gap-2">
            <Input
              inputMode="decimal"
              autoFocus
              aria-label={t.budget.minLabel}
              placeholder={t.budget.min}
              value={min}
              onChange={(e) => setMin(sanitizeAmountInput(e.target.value))}
            />
            <span aria-hidden="true" className="shrink-0 text-sm font-bold text-ink-3">
              –
            </span>
            <Input
              inputMode="decimal"
              aria-label={t.budget.maxLabel}
              placeholder={t.budget.max}
              value={max}
              onChange={(e) => setMax(sanitizeAmountInput(e.target.value))}
            />
          </div>
        </Field>

        {center != null && (
          <p className="-mt-1 text-meta font-medium text-ink-3">
            {t.budget.target(
              <span className="font-tabular font-semibold text-ink-2">
                {formatUsd(String(center), "whole")}
              </span>,
            )}
          </p>
        )}

        <Field label={t.budget.note} hint={t.budget.noteHint}>
          <Input
            placeholder={t.budget.notePlaceholder}
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>

        <p className="text-meta font-medium text-ink-3">
          {t.budget.nights(city.nights)}
          {city.movement_count > 0 && (
            <>
              {" · "}
              <Link
                to={`/ciudades?c=${city.stop_slug}`}
                className="focus-ring inline-flex items-center gap-1 rounded-lg font-semibold text-brick transition-colors hover:text-brick-hover"
              >
                {t.budget.seeExpenses(city.movement_count)}
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </Link>
            </>
          )}
        </p>

        {err && <p className="text-sm font-medium text-danger">{err}</p>}

        <div className="mt-1 flex gap-2">
          <Button type="submit" disabled={busy} loading={save.isPending} loadingLabel={t.common.saving} className="flex-1">
            {t.common.save}
          </Button>
          {city.target_daily_usd && (
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => remove.mutate()}
            >
              {t.common.delete}
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
