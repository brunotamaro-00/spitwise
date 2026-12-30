import { BAR_MAX_USD, bandGeometry, bandLevel } from "@/lib/budget";
import { formatUsd } from "@/lib/format";

/* Relleno = dónde estás, en la rampa de ritmo (`--color-heat-*`): teal si
   ahorrás, verde en plan, dorado pegado al máximo, naranja pasado y rojo
   pasado fuerte. */
const FILL = {
  save: "bg-heat-save",
  plan: "bg-heat-plan",
  edge: "bg-heat-edge",
  over: "bg-heat-over",
  far: "bg-heat-far",
} as const;

/** El gasto diario contra el plan: una barra y **una sola marca**, el máximo.
 *
 *  La escala es SIEMPRE la misma (USD 120/día), así que el largo del relleno se
 *  compara entre filas. Antes llevaba tres postes, la zona del plan y el
 *  excedente en otro tono, todo en 8 px: había que aprender a leerla. Cuánto se
 *  pasó lo dice en plata el `BandBadge` de al lado, así que el color nunca es el
 *  único canal; `aria-label` dice los tres números. */
export default function BudgetBandBar({ min, max, value, label }: {
  min: string;
  max: string;
  /** null = todavía no hay ritmo (parada futura): solo se dibuja el máximo. */
  value: string | null;
  /** Nombre de la parada, para la descripción accesible. */
  label: string;
}) {
  const lo = Number(min);
  const hi = Number(max);
  const real = value == null ? null : Number(value);
  // Mismo criterio que `budget._band` en el backend: un piso <= 0 o una banda
  // invertida no es un plan. `Number("")` da 0, así que el chequeo tiene que
  // ser `> 0` y no `isFinite`, o un plan vacío dibujaba una barra degenerada.
  if (!(lo > 0) || !(hi >= lo)) return null;

  const g = bandGeometry(hi, real);
  const level = bandLevel(real, lo, hi);

  const scale = `escala de 0 a ${formatUsd(String(BAR_MAX_USD), "whole")} por día`;
  const aria =
    real == null
      ? `${label}: plan de ${formatUsd(min, "whole")} a ${formatUsd(max, "whole")} por día; todavía sin gasto (${scale})`
      : `${label}: gastás ${formatUsd(value!, "whole")} por día; el plan va de ` +
        `${formatUsd(min, "whole")} a ${formatUsd(max, "whole")} (${scale})`;

  return (
    <div className="relative flex h-3.5 items-center" role="img" aria-label={aria}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
        {g.value != null && level != null && (
          <div
            data-testid="fill"
            className={`h-full rounded-full ${FILL[level]}`}
            style={{ width: `${Math.max(g.value, 1.5)}%` }}
          />
        )}
      </div>
      <span
        data-testid="limit"
        aria-hidden="true"
        className="absolute h-3.5 w-0.5 rounded-full bg-ink"
        style={{ left: `calc(${g.limit}% - 1px)` }}
      />
    </div>
  );
}
