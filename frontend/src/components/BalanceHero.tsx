import { Check, Handshake } from "lucide-react";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import NumberPopIn from "@/components/ui/NumberPopIn";
import { formatUsd, isZeroMoney } from "@/lib/format";
import type { Balance } from "@/types";

/** Card compacta de balance: quién le debe a quién + acción de saldar.
 *  Secundaria a propósito — el protagonista del dashboard es el gasto total. */
export default function BalanceHero({ balance, names, myId, onSettle }: {
  balance: Balance; names: Record<number, string>; myId?: number; onSettle: () => void;
}) {
  const settled = !balance.debtor_id || isZeroMoney(balance.amount_usd);
  // Si soy el acreedor, me deben plata => verde. Si soy el deudor, yo debo => rojo.
  const iAmCreditor = myId != null && balance.creditor_id === myId;

  if (settled) {
    return (
      <Card className="flex items-center gap-4 p-5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-success-bg text-success">
          <Check size={22} strokeWidth={2.5} aria-hidden="true" />
        </span>
        <div>
          <p className="font-bold text-success">Están a mano</p>
          <p className="text-note text-ink-3">Ninguno le debe al otro</p>
        </div>
      </Card>
    );
  }

  const debtor = names[balance.debtor_id!] ?? "Alguien";
  const creditor = names[balance.creditor_id!] ?? "el otro";
  const strong = (n: string) => <span className="font-bold text-ink">{n}</span>;

  return (
    <Card className="flex items-center gap-3 p-4 pl-5">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-ink-2">
          {iAmCreditor ? (
            <>{strong(debtor)} te debe</>
          ) : balance.debtor_id === myId ? (
            <>Le debés a {strong(creditor)}</>
          ) : (
            <>{strong(debtor)} le debe a {strong(creditor)}</>
          )}
        </p>
        <NumberPopIn
          value={formatUsd(balance.amount_usd)}
          className={`mt-1 font-display text-wordmark leading-none font-tabular ${
            iAmCreditor ? "text-success" : "text-brick"
          }`}
        />
      </div>
      <Button variant="secondary" size="sm" onClick={onSettle}>
        <Handshake size={17} strokeWidth={2} aria-hidden="true" />
        Saldar
      </Button>
    </Card>
  );
}
