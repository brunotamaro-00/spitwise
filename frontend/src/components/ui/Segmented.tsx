import { useEffect, useLayoutEffect, useRef } from "react";

/** Grupo de botones exclusivos (segmented control) con pill deslizante: el
 *  pill blanco se desliza entre opciones (patrón tabs-sliding). JS mide
 *  offsetLeft/offsetWidth del botón activo y los escribe inline; el CSS
 *  (.seg-pill) tweenea. En primer paint y resize se posiciona sin animar
 *  (snap). Sin borde: offsetLeft y el pill (left:0) comparten origen.
 *
 *  A11y: es opción ÚNICA, así que va como `radiogroup`/`radio` y no con
 *  `aria-pressed` (que describe toggles independientes: un lector anunciaba
 *  "Bruno, pressed / Katia, not pressed" como si se pudieran prender las dos).
 *  Eso obliga al contrato de teclado del patrón: un solo tab-stop (el activo) y
 *  flechas para moverse. */
export default function Segmented({ options, value, onChange, labelledBy }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  labelledBy?: string;
}) {
  const pillRef = useRef<HTMLSpanElement>(null);
  const btnRefs = useRef(new Map<string, HTMLButtonElement>());
  const mounted = useRef(false);

  function place(animate: boolean) {
    const pill = pillRef.current;
    const btn = btnRefs.current.get(value);
    if (!pill || !btn) return;
    const apply = () => {
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      pill.style.width = `${btn.offsetWidth}px`;
    };
    if (animate) {
      apply();
    } else {
      const prev = pill.style.transition;
      pill.style.transition = "none";
      apply();
      void pill.offsetWidth; // fuerza reflow para que el próximo cambio anime
      pill.style.transition = prev;
    }
  }

  // Snap la primera vez que hay un botón activo que medir; después, anima. Las
  // opciones pueden llegar más tarde que el valor (la lista de usuarios): sin
  // mirar también eso, el pill se quedaba sin ancho y no se veía.
  const ready = options.some((o) => o.value === value);
  useLayoutEffect(() => {
    if (!ready) return;
    place(mounted.current);
    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, ready, options.length]);

  // Reposicionar sin animar en resize (usa el `value` vigente vía ref indirecto).
  const placeRef = useRef(place);
  placeRef.current = place;
  useEffect(() => {
    const onResize = () => placeRef.current(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Flechas: mueve la selección al vecino y le lleva el foco (patrón radiogroup).
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = options[(i + delta + options.length) % options.length];
    onChange(next.value);
    btnRefs.current.get(next.value)?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="relative flex rounded-full bg-surface-2 p-1"
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="seg-pill pointer-events-none absolute bottom-1 left-0 top-1 w-0 rounded-full bg-surface soft-card"
      />
      {options.map((o, i) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            ref={(el) => { if (el) btnRefs.current.set(o.value, el); }}
            type="button"
            role="radio"
            aria-checked={active}
            // Un solo tab-stop por grupo: Tab entra y sale, las flechas navegan.
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`relative z-10 min-h-[44px] flex-1 cursor-pointer rounded-full px-2 text-sm font-semibold transition-colors focus-ring ${
              active ? "text-ink" : "text-ink-3 hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
