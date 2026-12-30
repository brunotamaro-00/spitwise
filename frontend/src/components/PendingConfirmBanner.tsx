import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, ChevronRight } from "lucide-react";
import { useId, useState } from "react";

import { errorDetail } from "@/api/client";
import { confirmMovement } from "@/api/movements";
import { listUsers } from "@/api/users";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Segmented from "@/components/ui/Segmented";
import { useToast } from "@/components/ui/Toast";
import { capitalize, formatShortDate, formatUsd } from "@/lib/format";
import { invalidateLedger } from "@/lib/queryClient";
import type { Movement } from "@/types";

/** Aviso de gastos futuros que llegaron a su fecha y esperan confirmación
 *  manual del pagador. Aparece desde 1 día antes de la fecha de pago y sale al
 *  confirmar.
 *
 *  Es un renglón que abre una hoja: con las tarjetas a la vista, cuatro gastos
 *  por confirmar dejaban la lista de movimientos fuera de la pantalla. */
export default function PendingConfirmBanner({ items }: { items: Movement[] }) {
  const [open, setOpen] = useState(false);
  // Al confirmar el último, la hoja se va junto con el aviso.
  if (items.length === 0) return null;
  // Los `pending` de la lista todavía NO vencieron (entran 1 día antes), así que
  // el título no puede afirmar que llegaron a su fecha si hay alguno.
  const due = items.filter((m) => m.status === "awaiting").length;
  const title =
    due === items.length
      ? items.length === 1 ? "Un gasto llegó a su fecha" : `${items.length} gastos llegaron a su fecha`
      : items.length === 1 ? "Un gasto está por vencer" : `${items.length} gastos por confirmar`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="animate-fade-in mb-3 flex min-h-[50px] w-full cursor-pointer items-center gap-3 rounded-2xl bg-accent-amber-bg px-4 py-2 text-left transition-opacity hover:opacity-85 focus-ring"
      >
        <BellRing size={18} strokeWidth={2} className="shrink-0 text-accent-amber-ink" aria-hidden="true" />
        <span className="min-w-0 flex-1 font-semibold text-ink">{title}</span>
        <ChevronRight size={18} strokeWidth={2} className="shrink-0 text-accent-amber-ink" aria-hidden="true" />
      </button>
      {open && (
        <Modal title="Confirmá quién pagó" onClose={() => setOpen(false)}>
          <div className="flex flex-col">
            {items.map((m) => <PendingRow key={m.id} mv={m} />)}
          </div>
        </Modal>
      )}
    </>
  );
}

function PendingRow({ mv }: { mv: Movement }) {
  const qc = useQueryClient();
  const toast = useToast();
  const labelId = useId();
  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: listUsers, staleTime: Infinity });
  // Pagador elegido para confirmar; arranca en quién quedó cargado por default.
  const [paidBy, setPaidBy] = useState<number>(mv.paid_by);

  const confirm = useMutation({
    mutationFn: () => confirmMovement(mv.id, paidBy !== mv.paid_by ? paidBy : undefined),
    onSuccess: () => {
      invalidateLedger(qc);
      toast("success", "Gasto confirmado");
    },
    onError: (e) => toast("error", errorDetail(e, "No se pudo confirmar. Probá de nuevo.")),
  });

  const name = mv.description || "Gasto";
  const payerName = capitalize(users.find((u) => u.id === paidBy)?.username ?? "");

  return (
    <div className="border-b border-border py-4 first:pt-1 last:border-b-0 last:pb-1">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 font-semibold leading-snug text-ink">{name}</p>
        <span className="shrink-0 font-tabular font-bold text-ink">{formatUsd(mv.amount_usd)}</span>
      </div>
      {mv.payment_date && (
        <p className="mt-0.5 text-sm text-ink-3">
          {mv.city_name ? `${mv.city_name}, se` : "Se"} paga el {formatShortDate(mv.payment_date)}
          {/* Confirmar antes de que venza deja el gasto con el TC provisorio: al
              no llegar nunca a `awaiting`, la liquidación no recalcula el real. */}
          {mv.status === "pending" && ". Todavía no venció: queda con el cambio de hoy, que puede variar un poco."}
        </p>
      )}
      <span id={labelId} className="sr-only">Quién pagó {name}</span>
      <div className="mt-3 flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Segmented
            labelledBy={labelId}
            options={users.map((u) => ({ value: String(u.id), label: capitalize(u.username) }))}
            value={String(paidBy)}
            onChange={(v) => setPaidBy(Number(v))}
          />
        </div>
        <Button
          variant="secondary"
          onClick={() => confirm.mutate()}
          loading={confirm.isPending}
          aria-label={`Confirmar ${name}, pagó ${payerName}`}
        >
          Confirmar
        </Button>
      </div>
    </div>
  );
}
