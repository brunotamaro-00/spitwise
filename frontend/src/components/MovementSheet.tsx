import { useQuery } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";

import { listUsers } from "@/api/users";
import CategoryIcon from "@/components/CategoryIcon";
import Flag from "@/components/Flag";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { t } from "@/i18n";
import { categoryLabel, cityLabel, descriptionLabel } from "@/i18n/data";
import { cashbackLabel, netAmount } from "@/lib/cashback";
import { capitalize, formatAmount, formatDayHeader, formatUsd, intlLocale } from "@/lib/format";
import { createdDayKey } from "@/lib/groupByDay";
import { myShare } from "@/lib/share";
import type { Category, Movement } from "@/types";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-3 last:border-b-0">
      <dt className="shrink-0 text-sm text-ink-3">{label}</dt>
      {/* Wrapea, no trunca: este sheet existe para mostrar la ficha completa,
          así que la fila de cashback ("2% · bruto CZK 1.234,56") y las ciudades
          de nombre largo tienen que verse enteras. */}
      <dd className="min-w-0 break-words text-right text-base font-semibold text-ink">{children}</dd>
    </div>
  );
}

/** Detalle de un movimiento en bottom sheet: toda la ficha (FX incluido) y
 *  acciones con targets táctiles reales — la fila de la lista queda liviana. */
export default function MovementSheet({ mv, category, flag, myId, onEdit, onDelete, onClose }: {
  mv: Movement;
  category?: Category;
  flag?: string | null;
  myId?: number;
  onEdit?: (m: Movement) => void;
  onDelete?: (m: Movement) => void;
  onClose: () => void;
}) {
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: listUsers, staleTime: Infinity });
  const isSettlement = mv.type === "settlement";
  const payer = users.find((u) => u.id === mv.paid_by);
  const share = myId != null ? myShare(mv, myId) : null;
  const fxNote =
    mv.fx_source === "manual" ? t.sheet.manualRate
      : mv.fx_source === "fallback" ? t.sheet.approxRate : null;
  const cbLabel = isSettlement ? null : cashbackLabel(mv);

  return (
    <Modal title={mv.description ? descriptionLabel(mv.description) : isSettlement ? t.movement.settlementPayment : t.movement.one} onClose={onClose}>
      <div className="flex items-center gap-4">
        <CategoryIcon name={category?.name} settlement={isSettlement} size={48} />
        <div className="min-w-0">
          <p className="font-display text-4xl leading-none tracking-display text-ink font-tabular">{formatUsd(mv.amount_usd)}</p>
          {mv.currency !== "USD" && (
            <p className="mt-1.5 font-tabular text-sm text-ink-3">
              {/* Neto local (bruto - cashback), que es lo que se convirtió a USD.
                  El TC necesita sus decimales reales (1,0850), no el de 1 decimal. */}
              {mv.currency} {formatAmount(String(netAmount(mv)))}, {t.sheet.rate}{" "}
              {Number(mv.fx_rate).toLocaleString(intlLocale(), { maximumFractionDigits: 4 })}
              {fxNote && <span className="ml-1 font-semibold text-danger">({fxNote})</span>}
            </p>
          )}
        </div>
      </div>

      <dl className="mt-4">
        {!isSettlement && <Row label={t.category.label}>{category ? categoryLabel(category.name) : t.category.none}</Row>}
        <Row label={t.sheet.added}>{capitalize(formatDayHeader(createdDayKey(mv)))}</Row>
        {/* Un `awaiting` todavía no entró al balance: llamarlo "Pagado" lo daba
            por cerrado justo cuando falta el paso de confirmarlo. */}
        {!isSettlement && mv.payment_date && (
          <Row label={mv.status === "pending" ? t.sheet.due : mv.status === "awaiting" ? t.sheet.wasDue : t.sheet.paid}>
            {capitalize(formatDayHeader(mv.payment_date))}
            {mv.status === "pending" && (
              <span className="block text-sm text-accent-amber-ink">{t.sheet.mayChange}</span>
            )}
            {mv.status === "awaiting" && (
              <span className="block text-sm text-accent-amber-ink">{t.sheet.needsConfirm}</span>
            )}
          </Row>
        )}
        {!isSettlement && (
          <Row label={t.sheet.city}>
            {mv.city_name ? (
              <span className="inline-flex items-center gap-1.5">
                {flag && <Flag flag={flag} className="text-sm" />}
                {cityLabel(mv.city_name)}
              </span>
            ) : (
              t.sheet.noCity
            )}
          </Row>
        )}
        <Row label={isSettlement ? t.sheet.paidByTransfer : t.sheet.paidBy}>
          {payer ? capitalize(payer.username) : "—"}
        </Row>
        {cbLabel && (
          <Row label="Cashback">
            {t.sheet.cashback(cbLabel, `${mv.currency} ${formatAmount(mv.amount)}`)}
          </Row>
        )}
        {!isSettlement && <Row label={t.sheet.split}>{t.split.long[mv.split]}</Row>}
        {!isSettlement && share != null && <Row label={t.movement.yourShare}>{formatUsd(String(share))}</Row>}
      </dl>

      {(onEdit || onDelete) && (
        <div className="mt-5 flex gap-2">
          {onDelete && (
            <Button variant="danger" className="flex-1" onClick={() => onDelete(mv)}>
              <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              {t.common.delete}
            </Button>
          )}
          {onEdit && (
            <Button variant="secondary" className="flex-1" onClick={() => onEdit(mv)}>
              <Pencil size={18} strokeWidth={2} aria-hidden="true" />
              {t.common.edit}
            </Button>
          )}
        </div>
      )}
    </Modal>
  );
}
