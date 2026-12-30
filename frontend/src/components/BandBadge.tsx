import Badge from "@/components/ui/Badge";
import { bandLabel, bandLevel, levelTone } from "@/lib/budget";
import { parseMoney } from "@/lib/format";
import type { BandPosition } from "@/types";

/** Veredicto contra el plan: `ahorrando`, `en plan`, `al límite` o cuánto te
 *  pasaste, en plata y contra el máximo ("USD 68 más que el plan").
 *
 *  Es el par en palabras del `BudgetBandBar`: el color de la rampa nunca viaja
 *  solo. `band_position` (del backend) decide si HAY veredicto — null en una
 *  parada futura o sin plan —; los tres números deciden el paso de la rampa,
 *  con la misma `bandLevel` que pinta la barra.
 *
 *  `wordOnly` deja "pasado", sin monto: en el hero ya hay un número grande y un
 *  desvío por día al lado se confunde con el del total. */
export default function BandBadge({
  position,
  min,
  max,
  value,
  wordOnly = false,
}: {
  position: BandPosition | null | undefined;
  min?: string | null;
  max?: string | null;
  value?: string | null;
  wordOnly?: boolean;
}) {
  const known = min != null && max != null && value != null;
  const level = known ? bandLevel(parseMoney(value), parseMoney(min), parseMoney(max)) : null;
  const over = known && !wordOnly ? parseMoney(value) - parseMoney(max) : null;
  const label = bandLabel(position, over, level);
  if (label == null) return null;
  return <Badge tone={levelTone(level)} tabular={position === "over"}>{label}</Badge>;
}
