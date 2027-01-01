# Spitwise — sistema de diseño

Decisiones vigentes del frontend (`frontend/src/`). Fuente de tokens: `src/index.css`
(`@theme` = colores/tipos/radios/sombras → utilidades Tailwind v4; `:root` = gradientes
+ motion tokens). Este archivo documenta el *porqué*; los valores viven en el CSS.

## Dirección y feel

Ledger de gastos de un viaje de pareja (Bruno + Katia), mobile-first, es-AR.
**Cálido como un cuaderno de viaje, preciso como un libro contable.** Canvas off-white
cálido (#F7F5F1), marca ladrillo/terracota (#C44428) + espresso (#342112, muestreado del
tile del logo). Nada de grises fríos ni negros puros: hasta las sombras llevan tinte
espresso. Firma de marca: la llama (`ui/Llama`). Aparece en login, vacíos, errores y al
final de las listas; nunca al lado de un monto. El "trail" de puntitos queda solo en el logo.

- **Tipografía**: Anton (display) solo desde 24px: números grandes y `PageTitle`; Hanken
  Grotesk (variable) para todo lo demás. Cifras siempre con `font-tabular`.
- **Color**: 60/30/10 — neutros cálidos dominan; brick es el único acento de acción;
  los 10 acentos categóricos (validados CVD a pares adyacentes con el validador de
  dataviz) aparecen solo pegados a su categoría, siempre con ícono + label (nunca color
  como canal único).
- **Depth**: superficies blancas sobre el canvas, sin borde y con una sombra mínima con
  tinte espresso (`.soft-card`/`.soft-pop`/`.soft-hero`). `--color-border` solo para líneas
  entre filas. Lo que flota (barra, +) usa `.soft-float`. Prohibido: sombras negras y
  bordes alrededor de cards, botones o campos.
- **Números**: es-AR (`1.234,5` — `render.ar_number` backend / `lib/format.ts` front); en inglés, en-US (`1,234.5`).
- **Idiomas**: todo texto entra en castellano y en inglés (`src/i18n`). Verificar los dos a 402px.
- **Regla dura**: nunca mostrar countdowns de días del viaje (ni restantes ni
  transcurridos).

## Jerarquía

- Un focal por página: el hero de gasto (Dashboard), la ciudad en curso (Presupuesto),
  la parada seleccionada (Ciudades), la lista (Movimientos), el CTA de demo (Login).
- `/login` (2026-08): hero de marca + **una** card (copy + CTA + línea de stack) y el
  gate de contraseña plegado en un `<details>` discreto que se abre solo con error.
  Se fueron el separador "o" y los chips Bruno/Katia — la persona se decide adentro.
  **Rechazo explícito**: nada de franja de stat editorial ahí (se probó un "2 canales
  de carga" y Bruno lo bajó); la card manda a la demo y punto.
- Jerarquía por peso + color antes que por tamaño: metadata en `text-ink-3`,
  labels `font-semibold`, valores `font-bold`/Anton.
- Rótulos en minúscula normal, nunca en mayúsculas. Los datos no se encadenan con "·":
  van en renglones, columnas o una frase.
- Una fila de movimiento muestra qué, dónde y cuánto. "Tu parte" vive en el detalle, salvo
  en vistas personales (`preferShare`), donde es el monto principal.

## Escalas

- **Spacing**: escala default de Tailwind (base 0.25rem). Ritmo de página `gap-5`;
  padding de card estándar `p-5` (heros `p-6 lg:p-7`, listas densas `px-5 py-1`).
- **Radios**: `xl` 0.75rem campos · `2xl` 1rem cards · `full` botones, chips y segmented ·
  32% íconos de categoría (`CategoryIcon`) · 1.75rem hojas. Regla concéntrica en anidados: outer = inner + padding.
- **Tipos**: ver tokens `--text-*` en `@theme` (F1b de la auditoría 2026-08).
- **Motion**: escala transitions.dev en `:root` (`--duration-*`, `--ease-*`,
  `--distance-*`, `--scale-*`, `--blur-*`) + espejo JS en `lib/motion.ts`. Los
  springs van sin rebote y cerrar es más rápido que abrir (`SHEET_OPEN`/`SHEET_CLOSE`). Los `setTimeout` derivan de la misma escala.
- **Z-scale**: ver tokens `--z-*` (F1c) — nav < sidebar < banner < overlay/modal < toast. Todo lo
  sticky o fixed de arriba se apoya en `--banner-h` (lo mide `DemoBanner`).

## A11y (contratos que no se negocian)

- Focus: `focus-ring` (outline 2px brick + offset; variantes `-inverse`, `-inset`,
  `-danger`, `-within`). Nunca ring translúcido.
- Contraste AA documentado token por token en `index.css` (por eso existen las
  variantes `-ink`). Texto secundario = `ink-3`; `ink-faint` SOLO placeholders sobre
  `surface`.
- Tap targets ≥44px (extender con pseudo-elemento si lo visual es menor).
- `prefers-reduced-motion` apaga todo movimiento (CSS + `useReducedMotion`).
- Inputs a 16px mínimo (evita zoom de iOS).

## Patrones de componentes

- Primitivos en `components/ui/*`; lógica de feature fuera de ui/.
- `cn()` = clsx + tailwind-merge: los overrides por `className` son confiables.
- Estados de datos — dos patrones, elegidos por la forma de la página:
  - **Secciones independientes** (Dashboard): `ui/AsyncSection` por sección —
    skeleton + error inline con retry; una caída no esconde lo que sí cargó.
  - **Vista compuesta de un solo estado** (Presupuesto, Ciudades): error de
    página completa con retry + skeleton global; la página parcial no sirve.
  - Empty siempre con salida (`EmptyState` + acción). Nunca un dato falso como
    placeholder (el flash "USD 0" fue bug) — skeleton hasta tener data real.
- Botón primario = `ui/Button` (también para links con apariencia de botón). Cualquier
  forma pill con texto chico = `ui/Badge` (F3).
- **Encabezado** = `PageHeader`: título, acciones y avatar en una línea. El diálogo de
  persona vive una sola vez en el `Layout` (`PersonProvider`); los avatares solo lo abren.
- **Listas** = `.list-surface` + `.list-row`: de borde a borde en el celular, card desde
  640px. Por día, `MovementDays` con el día fijo arriba.
- **Categorías** = `CategoryList`. No hay donut: repetía la lista. Cada fila abre sus
  movimientos con `mine=1`, para que la lista sume lo mismo que la fila.
- **Formularios largos**: lo que casi siempre queda como viene se resume en un renglón que
  se abre (`.fold` + `inert`), y la acción va en `SaveBar`, siempre a la vista (`--kb`).
- Kitchen-sink dev-only en `/preview` (`pages/Preview.tsx`): todo primitivo nuevo se
  agrega ahí con TODOS sus estados en el mismo commit.

## Medidas de referencia

- `Button` md — min-h 50px · px-20px · radio full · text-base/600 (+ `loading`/`loadingLabel`;
  `buttonClasses()` para links-CTA). `sm` — 44px · px-16px.
- `Badge` md — px-8 py-2 text-meta/700 pill · sm — px-6 text-meta. Tonos neutral/teal/amber/brick
  (tinte suave + texto -ink; nunca rojo: informa, no alarma). `CountBadge` — h-5/h-4 sólido.
- `SectionHeader` — text-lg/700, sin ícono, `hint`/`action` a la derecha; `as` fija h2/h3.
- `Hero` — `color-espresso` liso, sin degradado: lo oscuro se mira, lo ladrillo se toca. Padding lg
  (p-6/7) o md (p-5); `HeroStats` para tres cifras de apoyo (centradas: Anton y, debajo, rótulo con su ícono en el mismo renglón) con `HeroSegments` arriba solo si reparte esas cifras; `loading` = skeletons blancos sobre el
  espresso. Encima, la rampa `heat` no llega a 3:1: el exceso va en `brick-soft` (5,9:1).
- Barra flotante — ítems de 48px; botón + de 60px al lado, nunca encima del contenido
  (en desktop queda fijo abajo a la derecha). Debajo de 360px solo la sección actual
  muestra su nombre.
- Tap targets ≥44px (Toast usa expansor `before:-inset-2.5`); mínimo duro 40px.
- Verificación visual: SIEMPRE viewport iPhone 17 (402×874 CSS px, DPR 3, mobile UA).

## Escala tipográfica (tokens `--text-*`)

Cuatro tamaños de texto: `text-meta` 12 (el mínimo) · `text-sm` 14 · `text-base` 16 ·
`text-lg` 18. Display: `wordmark` 1.8rem · `title` 1.9rem · `splash` 2.5rem. No hay 13 ni 15:
un píxel de diferencia no se lee como jerarquía.
Íconos: 14 · 18 · 20 · 24, siempre con trazo 2.
Tracking: `display` −0.02em (Anton grande).
El −0.035em del Wordmark es spec del logo (vive en Brand.tsx, no es token).
**Al sumar un token `--text-*`/`--tracking-*`: registrarlo también en `lib/cn.ts`**
(twMerge lo clasificaría como color y pisa `text-white` — bug real cazado por tests).

## Anti-drift

- Ritmo por ciudad: un solo color (espresso, nunca rojo) en cuatro opacidades según cuánto se pasó la ciudad
  del promedio (`paceOpacity`: debajo, ±10%, hasta +50%, más). Hoy se marca con la etiqueta.
- Gasto por categoría y Ritmo por ciudad se muestran enteros, sin plegar; las ciudades, de la
  primera a la última.
- Charts: `chartTheme.ts` referencia colores por `var(--color-*)`; los hex viven SOLO en
  `index.css`. `chartTheme.test.ts` falla si una referencia cuelga o si vuelve un hex.
- Motion: springs de superficie = `SPRING_POP`/`SPRING_SLIDE`/`SHEET_*` (lib/motion.ts).
- Banderas: subset local en `public/flags` (scripts/fetch-flags.mjs) + fallback CDN.

## Registro de auditorías

- **2026-12 (fases 3 y 4)**: aviso de confirmación en un renglón, Ritmo por ciudad sin Recharts,
  desvíos en plata, voz en "vos", Hoy/Ayer, cuatro tamaños de texto y de
  ícono, y entrada a la demo en un click.

- **2026-12 (mejoras del sistema de diseño, fases 1 y 2)**: llama y wordmark corregidos (el
  wordmark sale de `logo-claro.svg`, no del recorte del master), bandera de Inglaterra local,
  "por confirmar" solo para lo que pide acción, un único "por día" del viaje y hero espresso.
- **2026-12**: rediseño sutil inspirado en Botardo Expenses (solo estética). Mismos datos,
  cálculos y secciones; cambian superficies, navegación, orden del Dashboard y formulario.
- **2026-08**: auditoría integral (plan `tranquil-stirring-stallman`). Baseline
  pre-cambios en `.playwright-mcp/baseline/`. Identidad conservada; trabajo = tokens
  tipográficos, primitivos extraídos, estados consistentes, drift de charts, motion,
  a11y, assets offline.
