import { motion } from "motion/react";
import { MapPinOff } from "lucide-react";

import Flag from "@/components/Flag";
import Button from "@/components/ui/Button";
import DateRangeField from "@/components/ui/DateRangeField";
import { Label } from "@/components/ui/Field";
import Modal, { SaveBar } from "@/components/ui/Modal";
import Switch from "@/components/ui/Switch";
import { t } from "@/i18n";
import { categoryLabel, cityLabel } from "@/i18n/data";
import { categoryBg, categoryColor, categoryIcon } from "@/lib/chartTheme";
import type { Category } from "@/types";

export type MovementFilters = {
  onlyMine: boolean;
  city: string;
  categoryId: string;
  from: string;
  to: string;
  q: string;
};

export type CityOption = { name: string; flag: string | null };

/** Valor centinela para el filtro de gastos sin parada (General / Sin ciudad).
 *  No colisiona con ningún `city_name` real (siempre derivado de un Stop). */
export const NO_CITY = "__general__";

const chipBase =
  "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors focus-ring";
const chipIdle = "border-transparent bg-surface-2 text-ink-2 hover:bg-border";

/** Bottom sheet de filtros de /movimientos: toggle "solo míos", categorías como
 *  chips con ícono (mismo lenguaje que el alta de gasto), ciudades como chips
 *  con bandera y rango de fechas. Los cambios aplican en vivo sobre la lista;
 *  "Listo" solo cierra. */
export default function MovementFiltersSheet({
  filters, categories, cities, activeCount, onChange, onClear, onClose,
}: {
  filters: MovementFilters;
  categories: Category[];
  cities: CityOption[];
  activeCount: number;
  onChange: (patch: Partial<MovementFilters>) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={t.filters.title} onClose={onClose}>
      <div className="flex flex-col gap-5 pb-4">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 p-4">
          <div>
            <p className="text-sm font-semibold text-ink">{t.filters.onlyMine}</p>
            <p className="mt-0.5 text-sm text-ink-3">{t.filters.onlyMineNote}</p>
          </div>
          <Switch
            checked={filters.onlyMine}
            onChange={(v) => onChange({ onlyMine: v })}
            label={t.filters.onlyMine}
          />
        </div>

        {categories.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label id="filter-cat-label">{t.category.label}</Label>
            <div role="group" aria-labelledby="filter-cat-label" className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const active = filters.categoryId === String(c.id);
                const Icon = categoryIcon(c.name);
                return (
                  <motion.button
                    key={c.id}
                    type="button"
                    onClick={() => onChange({ categoryId: active ? "" : String(c.id) })}
                    aria-pressed={active}
                    whileTap={{ scale: 0.94 }}
                    className={`${chipBase} ${active ? "" : chipIdle}`}
                    style={active ? {
                      background: categoryBg(c.name),
                      color: categoryColor(c.name),
                      borderColor: categoryColor(c.name),
                    } : undefined}
                  >
                    <Icon size={14} strokeWidth={2} aria-hidden="true" />
                    {categoryLabel(c.name)}
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        {cities.length > 0 && (
          <div className="flex flex-col gap-2">
            <Label id="filter-city-label">{t.filters.city}</Label>
            <div role="group" aria-labelledby="filter-city-label" className="flex flex-wrap gap-1.5">
              {cities.map((c) => {
                const active = filters.city === c.name;
                const isNone = c.name === NO_CITY;
                return (
                  <motion.button
                    key={c.name}
                    type="button"
                    onClick={() => onChange({ city: active ? "" : c.name })}
                    aria-pressed={active}
                    whileTap={{ scale: 0.94 }}
                    className={`${chipBase} ${active ? "border-brick bg-brick-bg text-brick-ink" : chipIdle}`}
                  >
                    {isNone
                      ? <MapPinOff size={14} strokeWidth={2} aria-hidden="true" />
                      : c.flag && <Flag flag={c.flag} className="text-sm leading-none" />}
                    {isNone ? t.filters.noCity : cityLabel(c.name)}
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label id="filter-dates-label">{t.filters.dates}</Label>
          <DateRangeField
            from={filters.from}
            to={filters.to}
            onChange={(r) => onChange(r)}
          />
        </div>
      </div>

      <SaveBar>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClear} disabled={activeCount === 0}>
          {t.common.clear}
        </Button>
        <Button className="flex-1" onClick={onClose}>
          {t.common.done}
        </Button>
      </div>
      </SaveBar>
    </Modal>
  );
}
