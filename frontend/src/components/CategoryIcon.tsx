import { Handshake } from "lucide-react";

import { categoryBg, categoryColor, categoryIcon } from "@/lib/chartTheme";

/** Ícono de categoría sobre su tinte, en cuadrado redondeado. El color nunca va
 *  solo: al lado siempre está el nombre. `settlement` = pago de saldo. */
export default function CategoryIcon({ name, settlement = false, size = 40 }: {
  name?: string | null;
  settlement?: boolean;
  size?: number;
}) {
  const Icon = settlement ? Handshake : categoryIcon(name);
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-[32%]"
      style={{
        width: size,
        height: size,
        background: settlement ? "var(--color-surface-2)" : categoryBg(name ?? null),
        color: settlement ? "var(--color-ink-3)" : categoryColor(name ?? null),
      }}
    >
      <Icon size={Math.round(size * 0.48)} strokeWidth={2} />
    </span>
  );
}
