import { Pencil, Trash2 } from "lucide-react";

import CategoryIcon from "@/components/CategoryIcon";
import Flag from "@/components/Flag";
import { t } from "@/i18n";
import { cityLabel, descriptionLabel } from "@/i18n/data";
import { cashbackLabel, netAmount } from "@/lib/cashback";
import { formatAmount, formatUsd } from "@/lib/format";
import { myShare } from "@/lib/share";
import type { Category, Movement } from "@/types";

/** Fila de un movimiento: qué fue, dónde y cuánto. A la derecha van el USD y la
 *  moneda original; "tu parte" vive en el detalle, salvo en las vistas
 *  personales (`preferShare`), donde es el monto principal. */
export default function MovementRow({ mv, myId, category, flag, onOpen, onEdit, onDelete, readOnly = false, preferShare = false }: {
  mv: Movement;
  myId?: number;
  category?: Category;
  flag?: string | null;
  /** Tocar la fila abre el detalle (bottom sheet): el target táctil es toda la fila. */
  onOpen?: (m: Movement) => void;
  onEdit?: (m: Movement) => void;
  onDelete?: (m: Movement) => void;
  readOnly?: boolean;
  /** En vistas personales (Ciudades), el primary es "tu parte". */
  preferShare?: boolean;
}) {
  const isSettlement = mv.type === "settlement";
  const cbLabel = isSettlement ? null : cashbackLabel(mv);
  const share = myId != null ? myShare(mv, myId) : 0;
  const showSharePrimary = preferShare && !isSettlement && myId != null;

  // Con el total ya a la vista, repetirlo como "de USD X" no agrega nada.
  const isPart = showSharePrimary && Math.abs(share - Number(mv.amount_usd)) >= 0.005;
  const status = mv.status === "awaiting" ? t.movement.toConfirm : mv.status === "pending" ? t.movement.pending : null;
  // Lo compartido es lo normal, así que no se anota: solo se dice la excepción.
  const splitLabel = isSettlement
    ? t.movement.settlement
    : mv.split === "shared" ? null : t.split.short[mv.split];
  const description = mv.description ? descriptionLabel(mv.description) : null;
  const name = description ?? t.movement.oneLower;

  const body = (
    <>
      <CategoryIcon name={category?.name} settlement={isSettlement} />

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words font-semibold leading-snug text-ink">
          {description ?? (isSettlement ? t.movement.settlementPayment : t.movement.noDescription)}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-ink-3">
          {status && <span className="font-semibold text-accent-amber-ink">{status}</span>}
          {mv.city_name && (
            <span className="inline-flex min-w-0 items-center gap-1">
              {flag && <Flag flag={flag} className="shrink-0 text-meta" />}
              {cityLabel(mv.city_name)}
            </span>
          )}
          {splitLabel && <span>{splitLabel}</span>}
          {cbLabel && (
            <span className="font-semibold text-accent-teal-ink">Cashback {cbLabel}</span>
          )}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className="font-tabular font-bold leading-snug text-ink">
          {formatUsd(showSharePrimary ? String(share) : mv.amount_usd)}
          {mv.fx_source === "fallback" && (
            <span className="ml-1 text-danger" title={t.movement.approxRate}>≈</span>
          )}
        </p>
        {isPart ? (
          <p className="mt-0.5 font-tabular text-sm text-ink-3">{t.movement.partOf(formatUsd(mv.amount_usd))}</p>
        ) : (
          mv.currency !== "USD" && (
            <p className="mt-0.5 font-tabular text-sm text-ink-3">
              {mv.currency} {formatAmount(String(netAmount(mv)))}
            </p>
          )
        )}
      </div>
    </>
  );

  return (
    <div className="list-row flex items-center">
      {onOpen ? (
        <button
          onClick={() => onOpen(mv)}
          aria-label={t.movement.view(name)}
          className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2 focus-ring-inset"
        >
          {body}
        </button>
      ) : (
        <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-2.5">{body}</div>
      )}

      {/* Acciones inline solo en desktop; en mobile viven en el sheet de detalle. */}
      {!readOnly && (
        <div className="hidden shrink-0 pr-2 items-center lg:flex">
          <button
            aria-label={t.movement.edit(name)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink focus-ring"
            onClick={() => onEdit?.(mv)}
          >
            <Pencil size={14} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            aria-label={t.movement.remove(name)}
            className="focus-ring-danger flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-danger-bg hover:text-danger"
            onClick={() => onDelete?.(mv)}
          >
            <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
