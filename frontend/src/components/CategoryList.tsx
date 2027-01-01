import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import CategoryIcon from "@/components/CategoryIcon";
import Card from "@/components/ui/Card";
import SectionHeader from "@/components/ui/SectionHeader";
import { t } from "@/i18n";
import { categoryLabel } from "@/i18n/data";
import { categoryColor } from "@/lib/chartTheme";
import { cn } from "@/lib/cn";
import { formatUsd, parseMoney } from "@/lib/format";
import type { CategorySpend } from "@/types";

/** En qué se va la plata: una fila por categoría, de mayor a menor, con su
 *  monto y su parte del total. Sin centavos: el exacto está al entrar. Con `linkFor`, cada fila abre sus movimientos;
 *  "Sin categoría" no, porque la lista no tiene cómo filtrarla. */
export default function CategoryList({ data, title = t.category.title, linkFor, wide = false }: {
  data: CategorySpend[];
  title?: string;
  linkFor?: (categoryId: number) => string;
  /** En desktop, dos columnas cuando la card ocupa todo el ancho. */
  wide?: boolean;
}) {
  const total = data.reduce((acc, c) => acc + parseMoney(c.total_usd), 0);
  if (data.length === 0) return null;

  return (
    <Card className="h-full px-3 pb-3 pt-5">
      <SectionHeader className="mb-2 px-2">{title}</SectionHeader>
      <ul className={cn(wide && "lg:grid lg:grid-cols-2 lg:gap-x-6")}>
        {data.map((c) => {
          const name = c.name ? categoryLabel(c.name) : t.category.none;
          const pct = total > 0 ? (parseMoney(c.total_usd) / total) * 100 : 0;
          const to = c.category_id != null ? linkFor?.(c.category_id) : undefined;
          const body = (
            <>
              <CategoryIcon name={c.name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold text-ink">{name}</span>
                  <span className="shrink-0 font-tabular font-semibold text-ink">{formatUsd(c.total_usd, "whole")}</span>
                </span>
                <span className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <span
                      className="block h-full rounded-full"
                      style={{ width: `${Math.max(pct, 2)}%`, background: categoryColor(c.name) }}
                    />
                  </span>
                  <span className="w-9 shrink-0 text-right font-tabular text-meta text-ink-3">
                    {pct.toFixed(0)}%
                  </span>
                </span>
              </span>
              {to && <ChevronRight size={18} strokeWidth={2} className="shrink-0 text-ink-faint max-[22.4rem]:hidden" aria-hidden="true" />}
            </>
          );
          const row = "flex min-h-14 items-center gap-3 rounded-2xl px-2 py-2";
          return (
            <li key={c.category_id ?? "none"}>
              {to ? (
                <Link to={to} className={cn(row, "transition-colors hover:bg-surface-2/60 active:bg-surface-2 focus-ring-inset")}>
                  {body}
                </Link>
              ) : (
                <div className={row}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
