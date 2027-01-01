import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

import { errorDetail } from "@/api/client";
import { listCategories } from "@/api/categories";
import { createMovement, updateMovement } from "@/api/movements";
import { listStops, listUsers } from "@/api/users";
import CategoryIcon from "@/components/CategoryIcon";
import Button from "@/components/ui/Button";
import DateField from "@/components/ui/DateField";
import { Field, Input, Label, Select } from "@/components/ui/Field";
import Modal, { SaveBar } from "@/components/ui/Modal";
import Segmented from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { t } from "@/i18n";
import { categoryLabel, cityLabel, descriptionLabel } from "@/i18n/data";
import { categoryBg, categoryColor } from "@/lib/chartTheme";
import { capitalize, formatShortDate, isValidAmountInput, normalizeAmountInput, sanitizeAmountInput, toInputValue, todayLocal } from "@/lib/format";
import { invalidateLedger } from "@/lib/queryClient";
import { stopForDate } from "@/lib/stops";
import { useMe } from "@/lib/useMe";
import type { Movement, MovementSplit } from "@/types";

const GENERAL = "__general__"; // gasto sin ciudad
const CURRENCIES = ["USD", "EUR", "GBP", "CHF", "CZK", "PLN", "HUF", "ARS"];
const SPLITS: MovementSplit[] = ["shared", "payer_only", "other_only"];

/** Alta y edición de movimientos. `editing` presente => PATCH parcial.
 *  Diseñado para cargar un gasto en segundos: monto grande primero, qué fue,
 *  categoría y quién pagó. Lo que casi siempre queda como viene (división,
 *  ciudad, fecha, cashback) se resume en un renglón que se abre con un toque:
 *  el valor está siempre a la vista, el control solo cuando hace falta. */
export default function AddMovementDialog({ editing, onClose }: {
  editing?: Movement | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const firstRef = useRef<HTMLInputElement>(null);
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: listCategories, staleTime: Infinity });
  // Mismo staleTime que el resto de los consumidores de ["stops"]: con Infinity
  // acá, quién montara primero decidía si el itinerario se refrescaba o no.
  const { data: stops = [] } = useQuery({ queryKey: ["stops"], queryFn: listStops, staleTime: 60_000 });
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: listUsers, staleTime: Infinity });
  const { data: me } = useMe();

  const [amount, setAmount] = useState(toInputValue(editing?.amount));
  const [currency, setCurrency] = useState(editing?.currency ?? "USD");
  const currencyTouched = useRef(false);
  // La descripción de un gasto de la demo se muestra en el idioma de la app, pero
  // solo se guarda si la cambiaron: abrir y guardar no tiene que traducir la base.
  const shownDescription = editing?.description ? descriptionLabel(editing.description) : "";
  const [description, setDescription] = useState(shownDescription);
  const [categoryId, setCategoryId] = useState<string>(editing?.category_id?.toString() ?? "");
  const [split, setSplit] = useState(editing?.split ?? "shared");
  // Sin ciudad al editar (y sin parada) => se asume gasto general.
  const [stopSlug, setStopSlug] = useState<string>(
    editing?.stop_slug ?? (editing && !editing.city_name ? GENERAL : ""),
  );
  const [paidBy, setPaidBy] = useState<string>(editing?.paid_by?.toString() ?? "");
  const [paymentDate, setPaymentDate] = useState(editing?.payment_date ?? "");
  // Cashback: valor + unidad (% por default; tocar el botón lo pasa a monto fijo
  // en la moneda del gasto). Vacío = sin cashback.
  const [cashbackValue, setCashbackValue] = useState(toInputValue(editing?.cashback_value));
  const [cashbackKind, setCashbackKind] = useState<"pct" | "amount">(
    editing?.cashback_kind === "amount" ? "amount" : "pct",
  );
  const [err, setErr] = useState<string | null>(null);
  // Error de validación del monto, aparte del de red: se muestra junto al campo.
  const [amountErr, setAmountErr] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const moreId = useId();
  const isExpense = (editing?.type ?? "expense") === "expense";

  // Nuevo movimiento: default de pagador = usuario logueado, cuando llega `me`.
  useEffect(() => {
    if (!editing && me && !paidBy) setPaidBy(String(me.id));
  }, [editing, me, paidBy]);

  // Moneda default = la de la parada activa hoy (como hace el bot), no USD.
  // Solo mientras el usuario no la haya tocado.
  const activeCurrency = stopForDate(stops, todayLocal())?.currency_code ?? "USD";
  useEffect(() => {
    if (!editing && !currencyTouched.current && stops.length > 0) setCurrency(activeCurrency);
  }, [editing, stops, activeCurrency]);
  // La moneda de la parada activa puede no estar en la lista fija (p.ej. RON).
  const currencyOptions = [...new Set([activeCurrency, ...CURRENCIES, currency])];

  // preventScroll: en iOS el foco abre el teclado pero NO scrollea el sheet,
  // así el monto queda visible arriba en vez de irse fuera de cuadro.
  useEffect(() => { firstRef.current?.focus({ preventScroll: true }); }, []);

  const save = useMutation({
    mutationFn: async () => {
      const stop = stops.find((s) => s.slug === stopSlug);
      const isEdit = Boolean(editing);
      // Al editar se manda SOLO lo que cambió: el backend usa `model_fields_set`
      // para decidir si re-precia el FX y si re-deriva el status, así que
      // re-mandar el body entero confirmaba gastos `awaiting` y re-valuaba al TC
      // de hoy (en ARS, el MEP vivo) con solo corregir una descripción.
      const body: Partial<Movement> & { general?: boolean } = {};
      const put = <K extends keyof Movement>(key: K, value: Movement[K]) => {
        if (!isEdit || editing![key] !== value) body[key] = value;
      };

      put("amount", normalizeAmountInput(amount));
      put("currency", currency);
      if (!isEdit || description !== shownDescription) put("description", description || null);
      if (paidBy) put("paid_by", Number(paidBy));

      if (isExpense) {
        // Fecha de pago: mandarla solo si está seteada; al editar, vaciarla
        // vuelve explícitamente a "día de carga" (null).
        if (paymentDate) put("payment_date", paymentDate);
        else if (isEdit && editing?.payment_date) body.payment_date = null;

        // Categoría y división solo aplican a gastos.
        put("category_id", categoryId ? Number(categoryId) : null);
        put("split", split);

        // Cashback: mandar kind+value si hay un valor > 0; al editar, vaciarlo
        // manda null explícito para SACARLO — pero solo si antes tenía.
        const cbv = normalizeAmountInput(cashbackValue).trim();
        if (cbv && Number(cbv) > 0) {
          put("cashback_kind", cashbackKind);
          put("cashback_value", cbv);
        } else if (isEdit && editing?.cashback_kind) {
          body.cashback_kind = null;
          body.cashback_value = null;
        }

        // La ciudad la deriva siempre el backend del stop_slug (nunca texto libre).
        if (stopSlug === GENERAL) {
          body.stop_slug = null;
          body.general = true;
        } else if (stop) {
          put("stop_slug", stop.slug);
        } else if (!isEdit) {
          // Create + Auto: null => backend imputa la parada de hoy.
          body.stop_slug = null;
        }
        // Edit + Auto: omitir stop_slug para no tocar la ciudad ya asignada.
      } else {
        // Los saldos son SIEMPRE sin ciudad, sin categoría y sin división.
        body.stop_slug = null;
        body.general = true;
      }

      return isEdit ? updateMovement(editing!.id, body) : createMovement(body);
    },
    onSuccess: () => {
      invalidateLedger(qc);
      toast("success", editing ? t.form.savedEdit : t.form.savedNew);
      onClose();
    },
    onError: (e) => setErr(errorDetail(e, t.errors.save)),
  });

  function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    setAmountErr(null);
    if (!isValidAmountInput(amount)) {
      // El mensaje va pegado al campo y el foco vuelve ahí: el sheet puede estar
      // scrolleado y un error al pie no se ve (el Monto está arriba de todo).
      // Incluye el 0 y los negativos: el backend los rechaza con `Field(gt=0)`
      // y la respuesta cruda de Pydantic viene en inglés.
      setAmountErr(t.form.badAmount);
      firstRef.current?.focus();
      return;
    }
    save.mutate();
  }

  const stopLabel =
    stopSlug === GENERAL
      ? t.form.summaryNoCity
      : stopSlug
        ? cityLabel(stops.find((s) => s.slug === stopSlug)?.name ?? editing?.city_name ?? stopSlug)
        : t.form.summaryToday;
  const hasCashback = Number(normalizeAmountInput(cashbackValue)) > 0;
  const summary = [
    t.split.short[split],
    stopLabel,
    paymentDate ? t.form.summaryDue(formatShortDate(paymentDate)) : null,
    hasCashback ? `cashback ${cashbackValue}${cashbackKind === "pct" ? "%" : ` ${currency}`}` : null,
  ].filter(Boolean).join(", ");

  const title = editing ? t.form.editTitle : t.form.addTitle;

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {/* El monto manda: input display grande + moneda al lado. */}
        <div className={`rounded-2xl bg-surface-2 px-4 py-3 ${amountErr ? "outline-2 outline-danger" : ""}`}>
          <div className="flex items-center gap-3">
            <input
              ref={firstRef}
              inputMode="decimal"
              placeholder={t.form.amountPlaceholder}
              aria-label={t.form.amount}
              aria-invalid={amountErr ? true : undefined}
              aria-describedby={amountErr ? "amount-error" : undefined}
              value={amount}
              onChange={(e) => { setAmount(sanitizeAmountInput(e.target.value)); setAmountErr(null); }}
              className="h-14 w-full min-w-0 bg-transparent font-display text-5xl leading-none tracking-display text-ink caret-brick outline-none font-tabular placeholder:text-ink-faint/60"
            />
            {/* wrapper de ancho fijo: el Select base trae w-full */}
            <div className="w-24 shrink-0">
              <Select
                value={currency}
                onChange={(e) => { currencyTouched.current = true; setCurrency(e.target.value); }}
                aria-label={t.form.currency}
                className="bg-surface font-semibold"
              >
                {currencyOptions.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </div>
          </div>
          {amountErr && (
            <p id="amount-error" role="alert" className="mt-1 text-sm font-semibold text-danger-ink">
              {amountErr}
            </p>
          )}
        </div>

        <Input
          aria-label={t.form.description}
          placeholder={t.form.descriptionPlaceholder}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        {/* Un toque elige, otro deselecciona: son toggles (aria-pressed), no
            radios, y el grupo necesita nombre. Los saldos no llevan categoría. */}
        {isExpense && (
          <div role="group" aria-label={t.category.label} className="-mx-2 grid grid-cols-4 gap-y-1 max-[22.4rem]:grid-cols-3">
            {categories.map((c) => {
              const active = categoryId === String(c.id);
              return (
                <motion.button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryId(active ? "" : String(c.id))}
                  aria-pressed={active}
                  whileTap={{ scale: 0.95 }}
                  className={`flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl px-0.5 py-2 text-meta transition-colors focus-ring-inset ${
                    active ? "font-bold" : "font-medium text-ink-2 hover:bg-surface-2"
                  }`}
                  style={active ? {
                    background: categoryBg(c.name),
                    boxShadow: `inset 0 0 0 2px ${categoryColor(c.name)}`,
                  } : undefined}
                >
                  <CategoryIcon name={c.name} size={44} />
                  <span className="max-w-full truncate">{categoryLabel(c.name)}</span>
                </motion.button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label id="payer-label">{isExpense ? t.form.paidBy : t.form.paidByTransfer}</Label>
          <Segmented
            labelledBy="payer-label"
            options={users.map((u) => ({ value: String(u.id), label: capitalize(u.username) }))}
            value={paidBy}
            onChange={setPaidBy}
          />
        </div>

        {/* División, ciudad, fecha y cashback no aplican a saldos. */}
        {isExpense && (
          <div>
            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              aria-expanded={showMore}
              aria-controls={moreId}
              className="flex min-h-[50px] w-full cursor-pointer items-center gap-3 rounded-xl bg-surface-2 px-4 py-2 text-left transition-colors hover:bg-border focus-ring"
            >
              <span className="min-w-0 flex-1 text-base font-medium text-ink">{summary}</span>
              <ChevronDown
                size={18}
                strokeWidth={2}
                className={`shrink-0 text-ink-3 transition-transform motion-reduce:transition-none ${showMore ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
            <div id={moreId} className="fold -mx-1" data-open={showMore} inert={!showMore}>
              <div>
                <div className="flex flex-col gap-4 px-1 pb-1 pt-4">
              <div className="flex flex-col gap-1.5">
                <Label id="split-label">{t.form.split}</Label>
                <Segmented
                  labelledBy="split-label"
                  options={SPLITS.map((v) => ({ value: v, label: t.split.short[v] }))}
                  value={split}
                  onChange={(v) => setSplit(v as MovementSplit)}
                />
              </div>
              <Field label={t.form.city}>
                <Select value={stopSlug} onChange={(e) => setStopSlug(e.target.value)}>
                  <option value="">{t.form.cityAuto}</option>
                  <option value={GENERAL}>{t.form.cityNone}</option>
                  {/* /stops no devuelve las archivadas: sin esta opción el <select>
                      de un gasto viejo quedaba en blanco (selectedIndex -1) y el
                      usuario, al tocarlo, le reasignaba la ciudad sin querer. */}
                  {editing?.stop_slug && !stops.some((s) => s.slug === editing.stop_slug) && (
                    <option value={editing.stop_slug}>
                      {t.form.cityArchived(cityLabel(editing.city_name ?? editing.stop_slug))}
                    </option>
                  )}
                  {stops.map((s) => (
                    <option key={s.slug} value={s.slug}>{cityLabel(s.name)}</option>
                  ))}
                </Select>
              </Field>
                  {/* Vacía = hoy. Futura => queda pendiente con TC provisorio (se
                      ajusta solo al llegar el día); pasada => TC histórico. */}
              <Field label={t.form.paymentDate} hint={t.form.paymentDateHint}>
                <DateField
                  value={paymentDate}
                  placeholder={t.common.today}
                  aria-label={t.form.paymentDate}
                  onChange={setPaymentDate}
                />
              </Field>
                  {/* Un solo campo con la unidad togglable (% ↔ moneda). */}
              <Field label="Cashback" hint={t.form.cashbackHint}>
                <div className="flex items-center gap-2">
                  <Input
                    inputMode="decimal"
                    placeholder="0"
                    aria-label="Cashback"
                    value={cashbackValue}
                    onChange={(e) => setCashbackValue(sanitizeAmountInput(e.target.value))}
                  />
                  <button
                    type="button"
                    onClick={() => setCashbackKind((k) => (k === "pct" ? "amount" : "pct"))}
                    aria-label={t.form.cashbackUnit(cashbackKind === "pct" ? t.form.percent : currency)}
                    className="flex min-h-[50px] w-16 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-surface-2 text-base font-semibold text-ink transition-colors hover:bg-border focus-ring"
                  >
                    {cashbackKind === "pct" ? "%" : currency}
                  </button>
                </div>
              </Field>
                </div>
              </div>
            </div>
          </div>
        )}

        <SaveBar>
          {err && <p role="alert" className="mb-2 text-sm font-semibold text-danger-ink">{err}</p>}
          <Button type="submit" loading={save.isPending} loadingLabel={t.common.saving} className="w-full">
            {t.common.save}
          </Button>
        </SaveBar>
      </form>
    </Modal>
  );
}
