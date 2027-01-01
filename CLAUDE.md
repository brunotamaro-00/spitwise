# CLAUDE.md — Spitwise

Contexto de arranque para cualquier agente que trabaje en este repo. Leé esto antes de tocar código.

## Qué es

> **Estado (dic 2026):** el viaje terminó y lo único desplegado es la **demo pública** en Vercel
> (proyecto `spitwise-demo`, `demo.spitwise.lat`, Postgres en Neon). La producción de Railway está
> apagada: el bot de WhatsApp y el login con contraseña siguen en el código y con tests, pero no
> corren en ningún lado. Donde este archivo dice "prod", es el modo sin `DEMO_MODE`.

**Spitwise** es el ledger de gastos de un viaje de pareja (Bruno + Katia). Registra gastos compartidos, splits, FX a USD, analytics por ciudad y el neto entre dos personas.

Dos canales:

1. **WhatsApp bot** (entrada principal) — captura en lenguaje natural, edits, borrados, Q&A y settlements ("le pasé 20 usd").
2. **Web mobile-first** — dashboard, balance, CRUD manual, drill-down por ciudad.

**Andiamo** (app hermana de itinerario) es la fuente de verdad de las paradas (ciudades, fechas, timezones, moneda local). Spitwise sincroniza stops y expone gasto a Andiamo con una API key compartida.

No hay Telegram. No es multi-grupo: el negocio asume **exactamente 2 usuarios**.

## Stack

| Capa | Tecnología |
|------|------------|
| Backend | Python ≥3.11 / 3.12, FastAPI, SQLAlchemy 2 async, asyncpg, Alembic |
| DB | PostgreSQL (Neon en la demo; local o SQLite en dev) |
| LLM | Anthropic (default) o OpenAI — parser (Haiku / gpt-4o-mini) + chat Q&A (Sonnet / gpt-5-mini) |
| WhatsApp | Meta Cloud API + HMAC webhook |
| FX | Frankfurter + DolarAPI (ARS/MEP) + override manual |
| Frontend | React 19, Vite 8, TypeScript, Tailwind v4, TanStack Query, React Router 7, Lucide |
| Deploy | Vercel, *Services* en `vercel.json`: `web` (Vite) + `api` (FastAPI serverless), en cada push a `main`. El modo completo con bot necesita **un solo** proceso persistente (`Dockerfile`; **nunca** `uvicorn --workers`: los locks son in-process) |

**Demo pública (`demo.spitwise.lat`):** el único deploy, desde `main`, gobernado por `DEMO_MODE`. Corre en funciones serverless: el arranque no siembra ni sincroniza, eso lo hace el reset diario (`GET /api/v1/demo/reset`, cron de `vercel.json`, `CRON_SECRET`). **Las migraciones no corren solas:** hay que aplicar `alembic upgrade head` contra Neon antes de pushear un cambio de esquema. Apaga el router del webhook (la demo es solo la web), **saltea el gate de contraseña del login** (entrada libre: es el punto del deploy) y `DEMO_TODAY` **congela el reloj del viaje** en `trip_time.today_in_tz` — el único punto donde la web lee la fecha. Tiene que ser el mismo valor que congela Andiamo (`NEXT_PUBLIC_DEMO_TODAY`) o cada app muestra una parada actual distinta. Seed: `scripts/seed_demo_money.py` (ver `../DEPLOY-spitwise.md`).

**`spitwise.lat` solo redirige a la demo** (`redirects` de `vercel.json`, por host). La excepción es `/sw.js`, que tiene que dar 200 ahí: es un worker de retiro (`frontend/public/sw.js`) que desinstala el de la producción vieja, que seguía sirviendo el login desde caché. No volver a poner la redirección en el dominio desde el panel de Vercel: tapa `/sw.js` y el navegador rechaza un service worker redirigido. El worker de la app es `/app-sw.js`.

**Login (`POST /auth/login`):** contraseña **del deploy**, no del usuario — `LOGIN_PASSWORDS` es una lista separada por comas y se compara constant-time contra todas las entradas, sin cortar en la primera. `AUTH_USERS`/`password_hash` siguen siendo solo el mapeo de `wa_id`: no los mezcles con el gate (el `AUTH_USERS` de la demo es literalmente `bruno:demo:`). Falla cerrado y `main._assert_prod_secrets` no deja arrancar sin la variable fuera de `DEMO_MODE`. Throttle in-process de 8 fallos/10 min por IP en `api/auth.py` — depende del proceso único, igual que los locks del bot.

**El login NO elige persona.** La contraseña es el único gate; `username` viaja como **pista** opcional (la última persona de ese dispositivo, `localStorage: spitwise_last_person`) para que Katia no tenga que cambiarse en cada sesión — vacía o desconocida entra como `DEFAULT_USERNAME` (`bruno`), y en `DEMO_MODE` la pista se ignora siempre. Los dos campos van como `Form` opcionales y **no** `OAuth2PasswordRequestForm`: ese dependency los declara obligatorios y FastAPI trata un campo vacío como ausente, así que un login sin pista contestaba 422. Quién sos se decide adentro con `POST /auth/switch` (JWT válido + `{username}` → JWT nuevo, sin contraseña): la identidad viaja en el `sub`, así que cambiarla exige token nuevo y reload completo (el buster del `PersistQueryClient` sale del JWT). En el frontend eso es `components/PersonSwitcher.tsx`: el diálogo vive una sola vez en el `Layout` (`PersonProvider`) y lo abren los avatares (`PersonButton`, en `PageHeader` y en el sidebar); ahí también está "Cerrar sesión"; se auto-abre una vez cuando todavía no hay `spitwise_last_person`, nunca en demo — y por eso **espera a que llegue `/public-config`** antes de decidir (decidirlo al montar le preguntaba "¿Quién sos?" a todo el que entraba a la demo; canario: `PersonSwitcher.test.tsx`).

**A la demo se entra con UN click, como Bruno.** "Entrar a la demo" es lo único entre la URL y el Inicio: la presentación del proyecto vive plegada en esa misma card ("Cómo está hecha") y no en un modal previo. Mientras la config no llegó, `useIsDemo` decide por el dominio. No volver a poner un diálogo antes ni después de ese botón.

La pantalla `/login` sin `DEMO_MODE` (hoy no se ve: `spitwise.lat` redirige a la demo) era la puerta de entrada de quien viene del CV, y está diseñada para eso: el CTA a `DEMO_URL` (vía `/public-config`, porque el bundle se compila en el Dockerfile y ninguna `VITE_*` de runtime llega) es el **único focal**, y el gate de contraseña vive plegado en un `<details>` ("Soy Bruno o Katia") que se abre solo cuando hay error. No re-inflar el gate ni demoter el CTA.

## Layout del repo

```
spitwise/
├── CLAUDE.md                 ← este archivo
├── vercel.json               ← deploy de la demo: servicios, redirección de spitwise.lat y cron
├── Dockerfile                ← modo completo con bot, en un proceso (hoy sin uso)
├── .claude/commands/         ← skills de UI genéricos (no lógica de dominio)
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI + lifespan seed + SPA mount
│   │   ├── config.py         # pydantic-settings
│   │   ├── db/models.py      # entidades SQLAlchemy
│   │   ├── api/              # REST /api/v1 + schemas
│   │   ├── bot/              # dispatcher, capture, editor, QA, render, copy
│   │   ├── llm/              # parser + chat tool-use
│   │   ├── qa/tools.py       # tools del agente Q&A financiero
│   │   ├── qa/trip_tools.py  # tools del agente Q&A de viaje (guías/notas/documentos)
│   │   ├── whatsapp/         # Meta client, dedupe, signature
│   │   ├── categories/       # catálogo fijo de 11 categorías
│   │   ├── andiamo.py        # sync de stops
│   │   ├── andiamo_content.py # sync de guías + notas + documentos (Q&A de viaje)
│   │   ├── balance.py        # neto puro (sin I/O)
│   │   ├── budget.py         # rango de vivir vs gasto real (puro)
│   │   ├── spend.py          # user_share para analytics
│   │   ├── fx.py
│   │   └── trip_time.py
│   ├── alembic/
│   └── tests/
└── frontend/
    └── src/
        ├── App.tsx           # rutas + auth guard
        ├── pages/            # Dashboard, Budget, Cities, Movements, Login
        ├── components/       # feature + ui/*
        ├── api/              # axios wrappers
        ├── lib/              # format, charts, cn
        ├── i18n/             # textos es/en, detección de idioma
        └── types/
```

No hay README de producto: la doc operativa es `../DEPLOY-spitwise.md`, fuera del repo.

## Cómo correr local

```bash
# Backend
cd backend
cp .env.example .env          # completar SECRET_KEY, AUTH_USERS, LLM keys, etc.
pip install -e ".[dev]"
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Frontend (otra terminal)
cd frontend
npm ci
npm run dev                   # :5173, proxy /api y /webhooks → :8000
```

Lifespan de `main.py`: seed idempotente de categorías, usuarios desde `AUTH_USERS`, y sync de Andiamo si `ANDIAMO_URL` está seteada.

```bash
# Tests
cd backend && pytest
cd frontend && npm test
```

## Escenarios del bot WhatsApp (sin Meta)

Para validar que el bot entiende bien charlas reales **sin pasar por Meta**: el
script espeja `webhook.process_message` (stops → due → **dispatch**) con LLM real
(OpenAI desde `.env`) y DB SQLite in-memory. No llama a Graph API.

| Qué | Dónde |
|-----|--------|
| Runner | `backend/scripts/bot_scenario_runner.py` |
| Transcript de la última corrida | `backend/scripts/bot_scenarios.md` |
| Suite crítica (default, **10**) | `SUITE_CRITICAL` — óptima para **una** sesión Claude/Fable |
| Extras de valor (**17**) | `CONVERSATIONS_EXTRA` — con `--all` / `--only` (incluye 2 de guías/trip Q&A) |

**Default = 10 críticas** (cuotas, batch+split, day-trip, pending+saldo, corrección
corta, delete, settlement, batch+borrar, Pititas owner, moneda). Cada escenario
lleva checklist **Mirar** (qué falla / qué DB esperar) + **Dónde tocar**.

**Verificador, no solo transcript:** cada escenario declara **checks
deterministas** (estado de la DB, intent ruteado, tools llamadas — nunca
wording) y el runner sale con **exit code 1** si alguno falla. La traza sale de
`app/trace.py` (contextvar que solo encienden los runners). Cada conversación
corre con **DB e historial propios**: compartir sesión hacía que un escenario
contaminara el contexto reciente del siguiente.

**Contrato del `.md`:** cada corrida **borra y reescribe** `bot_scenarios.md`.
No acumula historial. Por mensaje publica latencia `stops_s` / `due_s` /
`dispatch_s` / `total_s`, la traza del turno y el resultado de los checks. El
catálogo editable es el Python, no el markdown.

```bash
cd backend
# Suite crítica (10)
.venv/bin/python scripts/bot_scenario_runner.py

# Crítica + 17 extras (27)
.venv/bin/python scripts/bot_scenario_runner.py --all

# Subconjunto: por índice o por id estable (los ids sobreviven al reordenamiento)
.venv/bin/python scripts/bot_scenario_runner.py --only 1,4,6
.venv/bin/python scripts/bot_scenario_runner.py --only cuotas-total,pititas-owner
.venv/bin/python scripts/bot_scenario_runner.py --from 11 --to 14

# Proveedor: default el de .env (= producción); forzable
.venv/bin/python scripts/bot_scenario_runner.py --provider anthropic
```

Requiere la API key del proveedor elegido. Hoy ficticio fijo mid-trip
(`2026-08-20`, Lisboa). Seed incluye Pititas (`is_local`,
`owner_username=katia`).

**Gate prompt→escenario:** `tests/test_prompt_coverage.py` hashea los tres
`_SYSTEM` (parser, Q&A financiero, Q&A de viaje) contra
`tests/prompt_manifest.json`. Tocar un prompt sin declarar los escenarios que
lo cubren (y el comando `--only` para reproducirlos) rompe el test.

### Canal viaje (guías + notas + documentos)

Script aparte, no mezclado con la suite financiera:

```bash
cd backend
.venv/bin/python scripts/bot_trip_scenario_runner.py
.venv/bin/python scripts/bot_trip_scenario_runner.py --only 2,3,6
.venv/bin/python scripts/bot_trip_scenario_runner.py --only auschwitz-nota,cambio-canal
.venv/bin/python scripts/bot_trip_scenario_runner.py --provider anthropic
```

Mismos checks deterministas y exit code que el runner financiero (acá miran
canal ruteado y tools: ningún escenario de viaje puede tocar `qa/tools.py`).

Carga markdown real desde `../andiamo/content/guides` + notas y documentos
alineados al Itinerary. Hoy fijo `2026-09-25` (Viena). **16 escenarios**.
Transcript → `scripts/bot_trip_scenarios.md`.

Los escenarios comparten **una sola DB** (solo se resetean los historiales): un
check con conteos absolutos cuenta lo sembrado y lo de las conversaciones
previas. Scopealo por un marcador propio del escenario (ver `note_check`).

## Demo local (datos dummy, mid-trip)

`backend/scripts/seed_demo_data.py` construye una DB SQLite local lista para
navegar la app **como si estuvieras en el medio del viaje**: itinerario de **108
noches** (alineado a Andiamo prod: paradas confirmadas incl. Puglia 5n + Sicilia 8n)
donde **HOY cae en el día 40** (faltan 68). Las fechas se
derivan de `date.today()`, así que siempre luce mid-trip. Es self-bootstrapping
(crea tablas + siembra categorías y usuarios), idempotente, y deja `backend/demo.db`
(gitignoreada). Sirve para probar `/presupuesto`, `/ciudades` (mano a mano) y `/movimientos`
con paradas pasadas / en curso / futuras (estas últimas solo con la reserva de
alojamiento, cargada hoy con `payment_date` al check-in → movimiento *pending* /
ciudad "reservado").

```bash
cd backend
# 1) Reconstruir la DB dummy
DATABASE_URL="sqlite+aiosqlite:///$(pwd)/demo.db" \
SECRET_KEY=demo-secret-key-local-only \
AUTH_USERS="bruno:demo:5491111,katia:demo:5492222" \
ENVIRONMENT=dev \
.venv/bin/python scripts/seed_demo_data.py

# 2) Levantar el backend contra esa DB (login: solo la contraseña; Bruno/Katia se
#    elige adentro, con el avatar del header)
DATABASE_URL="sqlite+aiosqlite:///$(pwd)/demo.db" \
SECRET_KEY=demo-secret-key-local-only ENVIRONMENT=dev \
AUTH_USERS="bruno:demo:5491111,katia:demo:5492222" \
CORS_ORIGINS=http://localhost:5173 \
.venv/bin/uvicorn app.main:app --port 8000
```

Sin `--reload` ni `--workers` (el demo comparte las reglas de proceso único del bot).
Todo `/api/*` responde `Cache-Control: no-store` (middleware en `main.py`): sin eso el browser cachea heurísticamente sobre disco y llegó a servir un catálogo de categorías viejo contra una DB ya migrada — como los chips mandan `category_id`, imputaba la categoría equivocada.

## Modelo de dominio

Definido en `backend/app/db/models.py`. Tipos API en `api/schemas.py`; mirror TS en `frontend/src/types/index.ts`.

| Entidad | Rol |
|---------|-----|
| **User** | Login web + `whatsapp_wa_id` |
| **Category** | 11 fijas: Alojamiento, Comida, Cafetería, Supermercado, Transporte, Actividades, Compras, Salidas, Lavandería, Salud, Otros |
| **Movement** | `expense` \| `settlement`; `split`: `shared` \| `payer_only` \| `other_only`; FX + ciudad. Eje temporal de lista/agrupación: `created_at` (fecha de carga). `payment_date` opcional (fecha en que se paga/pagó) + `status`: `confirmed` \| `pending` (futuro con TC proxy). `cashback_kind`/`cashback_value` opcionales: cashback de tarjeta (ver invariante 10) |
| **Stop** | Parada de itinerario cacheada desde Andiamo (+ locales: ver `is_local`) |
| **StopBudget** | Plan de gasto diario de "vivir" por parada: un **rango** `daily_min_usd`–`daily_max_usd` (USD/día **por persona**). Dato autoral, no viene de Andiamo — tabla propia sin FK porque el sync borra la fila de `Stop` de una parada sin movimientos (ver invariante 11) |
| **GuideDoc / StopGuide / TripNote / TripDocument / SyncMeta** | Cache del contenido de viaje de Andiamo (guías markdown, mapeo stop→guía, notas, **metadata** de documentos, version del export) para el Q&A de viaje del bot — sync en `app/andiamo_content.py`. `TripDocument` no guarda el archivo: el binario vive en R2 y lo sirve Andiamo en `/api/documents/<id>` |
| **FxRate** | Cache diario de tasas |
| **BotPendingAction** | Flujos multi-step (categoría ambigua, confirm delete) |
| **WhatsAppSessionState** | Historial Q&A por wa_id (`qa_history` finanzas / `trip_qa_history` viaje — nunca mezclar) |
| **WhatsAppDedupe** | Idempotencia por `wamid` |

### Invariantes de negocio (no romper)

1. **Exactamente 2 usuarios** — `get_trip_users` / balance fallan si no.
2. **Balance** (`balance.py`): gastos `shared` = 50/50; `payer_only` no mueve neto; `other_only` = el otro debe todo; settlements reducen deuda del que paga.
3. **Spend personal** (`spend.py` / `user_share`) — usado en dashboard, distinto del neto.
4. **Fecha de pago** (`Movement.payment_date`, opcional; NULL = día de carga): la fecha que traiga un mensaje ("ayer", "se paga el 3-sep") elige la parada mirando el itinerario (`resolve_place`) **y se persiste**. Reglas derivadas (todas server-side, `status` nunca lo escribe el cliente):
   - **TC = fecha de pago capeada a hoy** (`fx.fx_reference_date`): pasada → histórico Frankfurter; futura o NULL → proxy del día de carga. ARS es la excepción (DolarAPI solo publica MEP vivo → siempre tasa del día en que se procesa).
   - **Futura → `status='pending'`**: cuenta en totales/analytics pero **no** en el balance (`compute_balance` lo excluye vía `balance.UNSETTLED`) ni en las líneas "le debe" del bot. Al llegar la fecha, la liquidación lazy (`app/due.py`, throttle 15 min colgado de webhook/API/lifespan, sin cron) recalcula el TC real y lo deja en **`status='awaiting'`** (TC lockeado, **una sola vez**; el query filtra solo `pending`, así ARS no driftea). `awaiting` sigue afuera del balance: espera **confirmación manual** en la web. Tasa `fallback` no liquida (reintenta) y `fx_source=manual` se liquida sin recalcular.
   - **`awaiting` → confirmación manual (web-only)**: `POST /movements/{id}/confirm` (body `{paid_by?}`) valida el pagador y lo pasa a `confirmed` — recién ahí entra al balance. Único camino de confirmación (el cliente nunca escribe `status`). Dos guardas server-side lo sostienen: un movimiento en `awaiting` **conserva** ese estado si le editan la fecha (`due.next_status_for_date` — derivarlo solo de la fecha dejaba que un edit lo confirmara de prepo), y `/confirm` **rechaza** (409) un `pending` a más de 1 día, que quedaría clavado al TC proxy porque la liquidación solo mira `status='pending'`. `/movimientos` muestra un **banner** de un renglón (`PendingConfirmBanner`) que abre una hoja con los gastos por confirmar + un **badge** en la nav; el aviso aparece desde 1 día antes de la fecha (`lib/share.needsConfirmation`: `awaiting` siempre, `pending` a ≤1 día) y sale al confirmar. El bot **no** confirma ni avisa (evita templates pagos de Meta).
   - **Pago en etapas** ("30% hoy y el resto el 3-sep"): el parser devuelve `installments` (percent/amount/date por etapa, sin aritmética del LLM) y `capture.expand_installments` genera N movimientos hermanos vía el camino batch — montos que cierran exacto con el total (la última etapa absorbe el redondeo) y sufijo `(i/n)` en la descripción. Todas las etapas comparten **una** parada y un split: `place_date` (fijado a la fecha de la última etapa, el check-in) manda en `resolve_place`, así "30% hoy y el resto el 3-sep" no parte el gasto en dos ciudades.
   - La lista y el agrupamiento por día siguen por `created_at`; `payment_date` se muestra como dato (card del bot, sheet de la web). **Nunca countdowns.**
5. **Resolución de ciudad** (`bot/capture.py::resolve_place` + API): (a) ciudad explícita que matchea una parada → esa; (b) ciudad que no matchea (day-trip "Sintra") → la parada base de la fecha de referencia — `city_name` **siempre** sale de un `Stop` o es `null`, nunca texto libre; (c) sin ciudad ni fecha → parada de hoy (estricta: fuera de rango => General); (d) sin ciudad solo con flag `general` explícito o settlements. La API valida `stop_slug` contra paradas reales (422 si no existe) y deriva `city_name` del Stop.
6. **Re-precio de FX** (`fx.reprice_movement`, política única de API/editor/batch): al cambiar el neto de un movimiento existente **no** se re-cotiza a ciegas. Dos tasas están **lockeadas** (`fx.is_rate_locked`): `fx_source=manual` (invariante 6 de siempre) y `status='awaiting'` (el TC real ya lo fijó `due.py`; recotizar lo rompe en ARS, donde `get_rate_to_usd` fuerza `cache_date=today`). Y si el proveedor está caído (`src='fallback'`) pero ya había tasa buena, se **conserva** la buena — misma guarda que `due.py`. Además los bordes comparan **valores**, no presencia de campos: un cliente que re-manda el body entero no gatilla nada (`AddMovementDialog` manda diff contra `editing`). `map_fx_source` también vive en `fx.py`: no volver a duplicarlo.
7. **Itinerario** no se hardcodea: usar filas `Stop` sincronizadas.
8. **Stops locales** (`Stop.is_local`, hoy solo *Pititas*): existen solo en Spitwise. El sync de Andiamo **no** los reconcilia y las APIs de integración **no** los exponen. Un `Stop.owner_username` seteado imputa **por fecha** solo a ese usuario, y **por remitente** (no por `paid_by`). Nombrar la parada es intención explícita y matchea para **los dos** (Bruno puede mandar un gasto a Pititas si le pagó algo de ese tramo); lo que no cambia es el default por fecha. Ver `app/stops_local.py` y la sección *Stop local Pititas* de `../DEPLOY-spitwise.md`.
   - **Split por default según dueño** (`capture.owner_split`, aplicado en el bot **y** en `POST /movements`): un gasto que cae en una parada con `owner_username` no se reparte 50/50 — es de esa persona por default, sin aclararlo. El valor es relativo al pagador: paga el dueño → `payer_only`; paga el otro → `other_only` (la card muestra *Solo Katia* / *Solo Bruno* en ambos casos). Solo pisa el default `shared`; un split individual explícito en el mensaje se respeta. Pititas tiene `owner_username=katia` desde el seed; Portugal (Lisboa/Porto) lo recibe de `stops_local._sync_counterpart_owner` (paradas contenidas enteras en la ventana de Pititas → dueño = el otro viajero). Sin owner seteado, degrada a `shared`.
9. **El parser recibe el catálogo de paradas** (`load_city_names`): sin él, el LLM solo reconoce ciudades por cultura general y se pierde las de nombre propio (*Pititas*, *Highlands*). Si agregás una parada de nombre raro, no hace falta tocar el prompt — sale de la DB.
10. **Cashback** (`app/cashback.py`, `Movement.cashback_kind`/`cashback_value`): cashback de tarjeta declarado al cargar el gasto. `amount` siempre guarda el **bruto** tipeado (lo que dice el ticket / lo que se ve al editar); el **neto** es derivado (`net_amount`, `kind='pct'`→% / `'amount'`→monto fijo local, clamp a ≥0) y se **hornea en `amount_usd`** con la regla única de todo borde de escritura: `amount_usd = net_amount(...) × fx_rate` (fx_rate = tasa de mercado pura). De ahí sale que balance, spend, analytics e integración reflejan el neto **sin tocarlos** (todos ya usan `amount_usd`). El cashback **baja el gasto para los dos** (un shared con cashback reparte el neto). NULL = sin cashback (net == gross). Solo en `expense` (nunca settlement). En la web se muestra el neto + badge/row; el bruto solo al editar. Un cashback fijo mayor al gasto se descarta en TODOS los canales (`normalize_cashback` con el monto, además de `validate_cashback` en la API): sin eso el bot aceptaba "20 euros con 50 de cashback" y el neto clampeaba a 0. Cuotas: el cashback en `pct` se replica a cada etapa; `amount` fijo + cuotas no se reparte (edge documentado). Sumar un sitio que compute `amount_usd` obliga a partir del neto — no dupliques `amount * rate`.
11. **Presupuesto de "vivir"** (`app/budget.py`, `StopBudget`): "vivir" = todo menos alojamiento y generales, y **no es un campo**: es el `other_usd`/`other_per_day_usd` que ya calcula `build_trip_pace` (alojamiento prorrateado afuera, generales excluidos por no tener `stop_slug`, todo en `user_share`). `budget.py` es puro y **consume la lista `cities` de `build_trip_pace`** — nunca re-agrega movimientos: duplicar el prorrateo o `user_share` es la forma garantizada de que `/ciudades` y `/presupuesto` se contradigan.
    - **El plan es un rango, no un número** (`daily_min_usd`–`daily_max_usd`, USD/día por persona, uno por parada y compartido por los dos — los tramos que difieren ya son paradas distintas: Portugal vs Pititas). `PRESUPUESTO.md` siempre dio bandas y colapsarlas a un punto era precisión falsa. **El techo es el límite** (`band_position` = `over` recién arriba de `max`) y el **centro es el objetivo**: contra él se miden devengado, varianza, colchón, proyección y `remaining_daily`. Una banda de ancho cero (`min == max`) reproduce exactamente el modelo de target único de antes — ese es el test de no-regresión. `edge_delta_pct` mide contra el borde violado y es `None` adentro del rango: adentro no hay desvío que reportar, ese es el punto de tener rango.
    - Una parada sin banda **no se compara ni se extrapola**: baja la cobertura, y la página nunca muestra una varianza sin la línea de cobertura al lado. `in_itinerary` (de `analytics.py`) es la frontera que evita que las paradas del otro sumen noches fantasma al presupuesto del viaje.
    - **Colchón y ritmo necesario** (`budget.trip_cushion`): `cushion_usd` = devengado del plan hasta hoy − gastado (signo sin clampear), `needed_daily_usd` = a cuánto por día hay que ir en lo que queda. `remaining_nights` suma "hoy" **solo si hoy cae dentro de una parada cubierta** — en un día de traslado entre dos paradas, hoy no es ninguna de las dos.
    - Un one-off caro imputado a una ciudad (vuelo, entrada) cuenta como vivir y hace picar ese día — es correcto, no un bug. El presupuesto es **web-only**: el bot no lo lee ni lo escribe, deflecta a `/presupuesto`.
    - **El hero de la parada en curso es el POTE, no una tasa** (`budget.current_city_budget`, `lib/budget.stayEnvelope`, `components/budget/CurrentHero`): el número grande es `remaining_budget_usd` — lo que queda del pote de esta ciudad (`envelope_usd` = **centro** × noches; `envelope_max_usd` es el techo y solo se marca en la barra). Antes acá vivía `remaining_daily_usd` ("USD 80 por día hasta el check-out"): se divide por los días que faltan, así que un almuerzo caro lo movía 10%, el último día concentraba todo el remanente, y era la única de las tres cifras de la card que no era real (el hero decía 80, la barra 36/día, el plan 57–83). La tasa sigue existiendo, como lectura secundaria. **Una sola tasa alimenta las dos lecturas** (`pote = tasa × días restantes` y la sub-línea por día), así que cierran entre sí: gastar hoy baja un poco la tasa de los días que quedan, y eso es correcto — el pote es finito. **Hubo una fila HOY** (gasto del día contra su tasa, alimentada por un `other_today_usd` en `build_trip_pace`) y se sacó entera, backend incluido: era un cuarto número en la card focal y no cambiaba ninguna decisión.
      - **Un solo permiso en la página, y es el hero.** El strip de `CushionCard` dice "Ritmo del resto del viaje", no "Podés gastar": dos permisos de scope distinto en la misma pantalla es la forma más rápida de que ninguno se crea.
      - **Las dos primeras cards están podadas a propósito** (la demo pública la abre gente que entra de cero, y el hero llegó a pedir cuatro conceptos). El hero dice el pote, el plazo en días de la parada y cuánto va gastado — se fueron la banda por día (57–83) y el plan devengado hasta hoy, que necesitaban su propia leyenda; el veredicto de ritmo viaja en **una palabra** en el `BandBadge`. Por eso `StayEnvelopeBar` es una barra que se llena y nada más: sin poste ni techo, con eje `max(pote, gastado)` — así el final de la barra **es** el número que el pie escribe al lado (con el techo como eje terminaba en una cifra que no estaba escrita en ningún lado). No usa `BAR_MAX_USD`: ese eje fijo es de las barras de USD/día. Pasados de pote **no** pinta todo el relleno de rojo: el tramo que entraba en el plan queda blanco y solo el exceso va en `brick-soft`, que es la parte accionable (sobre el espresso del hero la rampa no llega a 3:1). `CushionCard` sigue la misma regla — un número, una barra sin rótulos (la resta ya está dibujada) y **una frase** con el ritmo del resto del viaje, que antes era un segundo display con su conteo de noches y el plan promedio al lado.
      - Cambiar la forma de lo cacheado obliga a subir `CACHE_SCHEMA_VERSION` (`lib/queryClient.ts`): la caché persistida de 7 días hidrata el payload viejo y la página **crashea** hasta el refetch (pasó con el bloque `cost`).
    - **La barra tiene eje fijo** (`lib/budget.BAR_MAX_USD` = USD 120/día por persona) y el color sale de **una** función, `bandLevel` → rampa `--color-heat-*` (teal ahorrando · verde en plan · dorado al límite · naranja pasado · rojo pasado fuerte). Escalar cada barra contra su propio plan —lo que hacía antes— dejaba a Londres (plan 68–95, real 81) y a una parada de plan 20–30 con el relleno a la misma altura: prolijo y mudo. Fuera del eje el relleno capea, nunca crece: cuánto se pasó lo dice el `BandBadge`, **en plata y contra el máximo** ("USD 68 más que el plan"), no en porcentaje. La rampa **sí llega al rojo**, revirtiendo el "nunca rojo" viejo de `Badge`/`BandBadge`: pasarse fuerte es lo único de esta página que tiene que verse de lejos. La barra lleva **una sola marca, el máximo** (antes eran tres postes y la zona del plan en 8 px), y el color nunca viaja solo (siempre el `BandBadge` con la palabra + el `aria-label` con los tres números).
    - **"En qué se te va" dice las dos cosas**: proporción (`ratio` = share de la parada / share del viaje, base **comprometida**) y magnitud (`per_day_usd`/`delta_per_day_usd`, base **devengada** — `living_by_category_accrued` de `analytics.py`, sin paradas futuras). Unificar las bases rompe una de las dos: un prepago de la próxima ciudad es parte de la mezcla pero no de un promedio por día vivido. Canarios: la suma de `per_day_usd` da `other_per_day_usd` de la ciudad.
    - **El costo del viaje entero se compone, no se juzga** (`budget.trip_cost`, bloque `cost`, hero de `TripCostCard`): vivir proyectado + alojamiento (lo reservado **más** una estimación de las noches que faltan a `per_night_usd`) + generales comprometidos. Los generales **no se extrapolan** (los vuelos y pases del tramo que falta ya están comprados; espeja `analytics._project`) y sin una sola noche reservada `lodging_estimated_usd` es `None`: no se inventa un precio por noche. `basis` (`projected` | `committed`) es el interruptor del copy — sin ninguna ciudad cerrada no hay ritmo y el total es "lo comprometido hasta hoy", no una proyección; el frontend no lo deduce de un `null` suelto (`lib/budget.tripCostRead`). Las noches sin reservar salen de `fixed.total_nights` y **no** de `projection.budget_nights` (universos distintos: uno son los días del itinerario, el otro las noches elegibles). El **veredicto contra la banda sigue midiendo solo vivir** y por eso la barra vive abajo del divisor con el eyebrow "el plan mide solo vivir": dormir y los generales son plata comprometida, y pintar el total de rojo contra una banda que no lo mide es un veredicto inventado. **Hay un solo total del viaje en la app**: la card (`components/budget/TripCostCard`) es la misma en el Dashboard y al pie de `/presupuesto`, con la misma query key `["budget"]`; la diferencia es que `/presupuesto` le cuelga abajo el veredicto de vivir (`ProjectionCard` la envuelve pasándoselo como `children`) y el Dashboard no. Reemplazó a la card "Ritmo del viaje", que mostraba `trip.projected_total_usd` (`analytics._project`: ritmo all-in × noches) e **ignoraba las reservas futuras ya cargadas**: dos totales calculados distinto en dos pantallas era la forma garantizada de que la app se contradiga a sí misma. El campo sigue en el payload de `/dashboard/pace` pero ya no lo renderiza nadie.

## API (prefijo `/api/v1`)

Auth JWT Bearer salvo lo indicado.

| Área | Endpoints |
|------|-----------|
| Auth | `POST /auth/login` (solo contraseña), `POST /auth/switch` (cambiar de persona ya adentro), `GET /auth/me` |
| Users | `GET /users` |
| Movements | CRUD — orden fijo por `created_at` desc (sin `?sort`) |
| Balance | `GET /balance` |
| Categories | `GET /categories` |
| Dashboard | `/dashboard/summary`, `/by-category`, `/pace` (ritmo $/día: alojamiento prorrateado por noches, generales por todo el viaje — ver `app/analytics.py`) |
| City analytics | `/dashboard/city/summary\|by-category\|movements` filtrado por `slugs` |
| Budget | `GET /budget` (análisis completo: ciudad en curso, colchón, filas por ciudad, proyección, fijos), `PUT /budget/{slug}` (upsert de la banda `daily_min_usd`/`daily_max_usd`; 422 si el slug no es una parada real o si el máximo es menor que el mínimo), `DELETE /budget/{slug}` |
| Stops | `GET /stops` (excluye candidatas y archivadas) |
| Config | `GET /config` (JWT) — `andiamo_url` para deep links del frontend; `GET /public-config` (sin auth) — agrega `demo` y `country` (idioma), que el frontend necesita en `/login` donde todavía no hay JWT |
| Integration | `GET /cities/spend`, `GET /cities/spend-detail?slug=`, `GET /trip/spend`, `POST /andiamo/sync-hook` (todos `X-Api-Key`; body opcional `{event}`: `stops.changed` default, `notes.changed`, `documents.changed`, `guides.changed`), `POST /andiamo/sync` (JWT) |
| Webhook | `GET/POST /webhooks/whatsapp` |
| Health | `GET /health` |

## Bot WhatsApp

Flujo (`api/webhook.py` → `bot/dispatcher.py`):

```
Meta POST → HMAC → dedupe wamid → 200 inmediato
         → BackgroundTasks + asyncio.Lock por wa_id
         → ensure_stops_fresh (lazy 6h)
         → dispatch() → Meta send
```

Orden en `dispatch`:

1. Resolver usuario por `whatsapp_wa_id`
2. Interactive (botones) → `interactive.py`
3. Fast path sin LLM: `borrar` / `ayuda` / `help`, y consultas `saldo` / `total` (`bot/quick.py`)
4. Parser LLM (un solo retry, **solo** ante falla técnica: refusal / structured output vacío / proveedor caído → `ParsedMessage.parse_failure`) → intents: `expense`/`settlement` → `capture.py`; `edit`/`delete` → `editor.py`; `question` → `qa.py`; `trip_question` → `trip_qa.py`; `unknown` → finanzas si el mensaje trae señales inequívocas de plata (`quick.ledger_signal`), si no el canal Q&A con historial fresco más reciente (`trip_qa.latest_fresh_channel`), si no help. Un `parse_failure` NO se rutea a ningún agente: se dice que se trabó.

Reglas del bot:

- Strings UX → `bot/copy.py` y `bot/render.py` (voseo rioplatense; nunca exponer errores técnicos).
- **Loop de chat** (`llm/chat.py`): `run()` devuelve `ChatResult` con outcome (`ok`,
  `iteration_cap`, `budget_exceeded`, `empty_completion`, `provider_error`,
  `tool_error`) + traza segura. Presupuestos separados de rondas, tool calls
  (`qa_max_tool_calls`) y tiempo, con una **llamada final sin tools** reservada
  para sintetizar la evidencia ya juntada. Sin texto usable, cada canal degrada
  con su copy (`copy.chat_degraded`) y **ese turno no se guarda en el historial**.
  Si una acción ya se aplicó (`ActionContext.performed`), se confirma el efecto real.
- **Guardas de grounding** (prohibir no alcanza, hay que verificar): en viaje, una
  respuesta con datos concretos, sin tools en el turno y sin hilo previo se
  reemplaza por una negativa grounded; en finanzas, negar gastos ("no hay gastos",
  "USD 0") sin haber llamado `aggregate_expenses`/`list_movements` tampoco se manda.
- Números en es-AR (`1.234,5`) — mismo criterio en backend `render.ar_number` y frontend `lib/format.ts` (la web, además, tiene su formato en inglés).
- Q&A: tools en `qa/tools.py`; **delete nunca es directo** — crea pending + botones de confirmación.
- **Presupuesto: fuera del bot, deflecta a la app**. No hay tool de presupuesto (`budget_status` se eliminó). "¿Vamos bien en X?" sigue ruteando a `question` (no a `trip_question`: ahí caería en la guía `presupuesto.md` de Andiamo, peor), y el `_SYSTEM` del Q&A financiero tiene una regla que lo manda a `/presupuesto` con el deep link de `copy.link_budget()` — nunca lo estima ni lo deriva del promedio del viaje, que es justo el número equivocado (el plan es un rango por parada). `_EVIDENCE_TOOLS` vuelve a ser solo `aggregate_expenses`/`list_movements`. Escenario `presupuesto-deflect`.
  - **El borde que hay que cuidar**: se deflecta compararse contra el PLAN, no lo YA GASTADO. "¿Cuánto gastamos por día?" / "promedio por día" / "cuánto llevamos gastado" son datos del ledger y se responden con `aggregate_expenses` + `get_itinerary` como siempre. Una regla de deflección redactada de más se los come — el canario es el escenario `promedio-dia`.
- **Q&A de viaje** (`bot/trip_qa.py` + `qa/trip_tools.py`): canal AISLADO del financiero — prompt, tools (search/list/read de guías + notas + `search_documents`) e historial propios. Grounded: solo responde con lo que hay en `guide_docs`/`trip_notes`/`trip_documents`; si no está, lo dice. Respuestas cortas + deep-link `{andiamo_url}/guias/<guide>/<doc>`. Preguntas de plata las deriva al canal financiero. No mezclar tools/prompt entre los dos agentes.
  - **Documento ≠ guía**: "¿dónde está el voucher del hostel?" pide un ARCHIVO (`search_documents` → `{andiamo_url}/api/documents/<id>` + la parada), no lo que dice la guía. El link pide sesión abierta en Andiamo (no es signed URL): es el caso normal en el celu. Por eso el parser manda a `trip_question` las preguntas por un documento aunque digan "entrada" o "pasaje" — palabras que si no leen como gasto.
- **Notas dictadas** (`bot/trip_notes.py` + `andiamo_notes.py`): intent `trip_note` del parser → preview + botones `note_save:`/`note_cancel:` (pending `note_create`) → `POST {ANDIAMO_URL}/api/integration/notes`. La parada sale de `capture.resolve_place` (mismas reglas que un gasto). Un reintento inmediato; si falla dos veces el pending queda ABIERTO para re-tocar Guardar. Spitwise **nunca** escribe `trip_notes`: esa tabla es cache del sync, la fuente de verdad es Andiamo. Borde caro: una nota con un monto adentro ("anotá que cobra 20 de depósito") NO es un gasto — escenario `nota-con-plata`.
- Escritura: nada entra a medias en silencio. Cuotas declaradas que no cierran no
  se guardan (se pide la aclaración), montos <= 0 se rechazan igual que en la API,
  y todo descarte (tope de 10 gastos, cashback fijo en cuotas, batch multi-moneda
  no reescalable) se dice en la respuesta.
- El "último movimiento corregible" es **por remitente** (`created_by`) e incluye
  los pagos de saldo: son dos chats contra el mismo ledger.
- Descripciones estandarizadas: el prompt pide sentence case + nombres propios; `app/textnorm.normalize_description` (nombres propios = Stops de la DB) es la red de seguridad en todos los bordes de escritura (capture, editor, API). One-off para datos viejos: `scripts/normalize_descriptions.py`.
- Split por defecto shared; cambio de split vía NL (`edit`). Los botones legacy `split_*` se eliminaron.
- **Canal documentos** (`bot/documents/` + `llm/vision.py` + `andiamo_documents.py`): un adjunto (imagen/PDF) NUNCA entra al parser financiero — rama propia en `dispatch` antes del camino de texto. Vision (OpenAI, `OPENAI_VISION_MODEL`) extrae `{kind, doc_date, stop_slug, label, note}` con catálogo dinámico de Stops y kinds (`documents/kinds.py`, espejo del enum de Andiamo; desync degrada a `other`). Reglas del prompt: `doc_date` = fecha en que se NECESITA el doc (nunca compra/emisión; rango → primera), traslados → parada DESTINO, caption del usuario pisa ciudad/fecha y alimenta la nota (la IA redacta, no pega). Preview + botones `doc_save:`/`doc_cancel:` (pending `doc_upload`); al confirmar se re-descarga de Meta y se sube multipart a `POST {ANDIAMO_URL}/api/integration/documents` (X-Api-Key; Andiamo es dueño del storage R2). Con preview fresco (`DOC_PENDING_FRESH_MINUTES`), un texto puede corregirlo ('es en York') — costo en el camino financiero: UNA query indexada; sin pending, cero.
- **Corrección de gasto reciente** (`editor.recent_movement` + `describe_recent`): tras cargar un gasto, el parser recibe ese último gasto como contexto (`last_expense`, ventana `EDIT_RECENT_TTL_MINUTES`, default 15). Una corrección natural sin monto nuevo (_contalo solo para katia_, _era en Paris_, _fueron 45_, _pagó bruno_, _es transporte_) se clasifica `edit` con `ref_last` y edita ese movimiento. Red de seguridad en `dispatcher`: un `expense` sin monto con un gasto fresco a la vista no da dead-end ("no le pesqué el monto") sino que guía a corregir el último.

## Frontend

Rutas (`App.tsx`): `/login`, `/` Dashboard (en pantalla se llama "Inicio"), `/presupuesto`, `/ciudades`, `/movimientos` (JWT en `localStorage.auth_token`). `/viaje` quedó como redirect a `/presupuesto`.

- Tokens de diseño en `frontend/src/index.css` (Anton + Hanken Grotesk, paleta brick/terracotta).
- Primitivos en `components/ui/*`; charts en HTML/CSS propio + `lib/chartTheme.ts` (sin librería: Recharts se sacó, solo lo usaba el Ritmo por ciudad).
- **Voz:** lo tuyo va en "tu/vos" ("Tu gasto", "Gastaste"); el plural queda para lo que es de los dos. Los días de las listas dicen "Hoy"/"Ayer" contra `useTripToday()`, nunca contra el reloj del dispositivo.
- Base visual (detalle en `.interface-design/system.md`): superficies sin borde, botones y chips en píldora, texto mínimo 12px, targets de 44px, sin rótulos en mayúsculas ni datos encadenados con "·". Navegación en barra flotante con el + al lado; todo lo sticky/fixed de arriba usa `--banner-h`. `PageHeader`, `MovementDays`, `CategoryList`, `CategoryIcon` y `SaveBar` son los compartidos.
- En `/movimientos` y el Dashboard la fila muestra el monto total; en Ciudades y "Solo míos" (`preferShare`), mi parte. No mezclar las dos lecturas en una misma fila sin decir "de USD X".
- **Idiomas (`src/i18n/`): castellano en España y Latinoamérica hispana, inglés en el resto, Brasil incluido.**
  - Quién decide, en orden: `?lang=es|en` o el botón de idioma (se recuerda en `spitwise_lang`) → país por IP (`country` de `/public-config`, que reenvía `x-vercel-ip-country`; se recuerda en `spitwise_country`) → huso horario, para acertar el primer render sin esperar a la red. Regla y listas en `locale.ts`.
  - Todo texto visible va en `es.tsx` **y** `en.tsx` (`Messages = typeof es`: si falta una clave no compila). Frases enteras con parámetros, nunca pedazos. El inglés no es literal: el glosario está arriba de `en.tsx` ("plan" → budget, "vivir" → day-to-day, "generales" → trip-wide).
  - `t` y `locale` son live bindings: se leen al renderizar, **nunca** en una constante a nivel módulo (quedaría congelada). Al cambiar de idioma, `LocaleRoot` vuelve a montar la app.
  - La base sigue en castellano y es la clave de todo (íconos, filtros, deep links). Lo que llega de la API se traduce **solo al mostrar** con `i18n/data.ts` (`categoryLabel`, `cityLabel`, `countryLabel`, `descriptionLabel`, `errorLabel`); lo que escribió una persona queda como está. Una categoría nueva o un gasto nuevo en los seeds de la demo piden su entrada ahí (`data.test.ts` falla si falta).
  - Números, fechas y montos tipeados dependen del idioma (`lib/format.ts`): `1.234,5` y `06/08` vs. `1,234.5` y `Aug 6`.
  - **Vista previa al compartir el link:** quien la arma no ejecuta JS, así que sale del HTML: `index.html` en inglés y `public/es.html` en castellano. `vercel.json` manda ahí a los lectores de links (por `user-agent`) que piden `/` desde un país de habla hispana, o con `?lang=es`. El país es el de **quien lee el link**: WhatsApp lo lee desde el celular de quien lo manda; LinkedIn o Slack, desde sus servidores. La lista de países está repetida en `vercel.json` y en `locale.ts` (`sharePreview.test.ts` verifica que coincidan).
  - El bot sigue solo en castellano.
- Iconos: Lucide (no emoji en chrome UI; banderas de país OK).
- Alias `@/` → `src/`.
- Tests con Node ≥25: `NODE_OPTIONS=--no-experimental-webstorage npm test` (el `localStorage` propio de Node pisa al de jsdom y fallan 6).
- **Pruebas visuales / browser (MCP Playwright o Claude in Chrome):** siempre con viewport **iPhone 17** — `402×874` CSS px, `deviceScaleFactor: 3`, mobile UA. No probar el frontend en desktop por defecto.

## Patrones a seguir

- Lógica de bot en `app/bot/`, no en routers API.
- Reutilizar `compute_balance`, `user_share`, `convert_to_usd` — no duplicar reglas.
- Updates parciales de movimientos: `MovementUpdate` + `model_fields_set`, no `MovementIn`.
- Tests backend: `FakeLLM` + fixtures de `conftest.py` (SQLite in-memory).
- Secretos solo en las variables de Vercel o en `.env` local — nunca committear `.env`. El repo es **público**.
- Cuentas **personales** de Vercel y Neon (las mismas de Andiamo), no Kavak.

## Variables de entorno (nombres)

Mínimo local (`.env.example`): `DATABASE_URL`, `FRANKFURTER_URL`, `DOLARAPI_URL`, `SPITWISE_URL`, `ENVIRONMENT`.

Deploy y features (ver `config.py` y `../DEPLOY-spitwise.md`):

- Auth: `SECRET_KEY`, `LOGIN_PASSWORDS` (lista separada por comas), `AUTH_USERS` (`user:pass:wa_id,...` — solo el `wa_id` se usa), `JWT_EXPIRE_DAYS`, `CORS_ORIGINS`
- Demo: `DEMO_MODE`, `DEMO_TODAY`, `CRON_SECRET`, `DEMO_URL` (solo sin `DEMO_MODE`)
- LLM: `LLM_PROVIDER`, `ANTHROPIC_*`, `OPENAI_*`, `CHAT_TIMEOUT_SECONDS`, `QA_*`
- WhatsApp: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_GRAPH_VERSION`
- Integración: `TRIP_SHARED_API_KEY`, `ANDIAMO_URL`
- Deploy: `FRONTEND_DIST` (seteado en Docker)

## Entry points rápidos

| Qué | Dónde |
|-----|--------|
| App factory | `backend/app/main.py` |
| Settings | `backend/app/config.py` |
| Models | `backend/app/db/models.py` |
| API aggregator | `backend/app/api/router.py` |
| Webhook | `backend/app/api/webhook.py` |
| Bot router | `backend/app/bot/dispatcher.py` |
| Parser LLM | `backend/app/llm/parser.py` |
| Q&A tools | `backend/app/qa/tools.py` |
| Q&A de viaje (guías/notas/documentos) | `backend/app/bot/trip_qa.py` + `backend/app/qa/trip_tools.py` |
| Notas dictadas por chat | `backend/app/bot/trip_notes.py` + `backend/app/andiamo_notes.py` |
| Sync contenido Andiamo | `backend/app/andiamo_content.py` |
| Frontend routes | `frontend/src/App.tsx` |
| Design tokens | `frontend/src/index.css` |
| Deploy | `../DEPLOY-spitwise.md` (fuera del repo) |
| Presupuesto (rango de vivir) | `backend/app/budget.py` + `backend/app/api/budget.py` |
| Escenarios bot (sin Meta) | `backend/scripts/bot_scenario_runner.py` (default 10 críticas) → `bot_scenarios.md` |

## Antes de cambiar cosas sensibles

- Webhook: Meta timeout ~5s → el 200 **siempre** antes del LLM.
- `analytics.build_trip_pace` tiene ahora **dos** consumidores (`/dashboard/pace` y `app/budget.py` vía `dashboard.load_trip_pace`): cambiar la forma del dict de ciudad rompe el presupuesto en silencio. `in_itinerary` es el flag del que depende que las paradas del otro (Pititas) no le inflen las noches al presupuesto del viaje. El canario es `test_budget_current_matches_pace`.
- `living_by_category` (por ciudad y del viaje) también sale de `build_trip_pace`, del mismo loop que parte alojamiento vs resto: **la suma del dict tiene que dar `other_usd`**. Calcularlo aparte en `budget.py` sería la forma de que el desglose de "En qué se te va" no cierre con el total de la ciudad. Canario: `test_living_by_category_sums_to_other`.
- Multi-worker / horarios de process → rompe locks y pending del bot **y** las guardas del sync de Andiamo (`_refresh_running`/`_dirty` en `andiamo.py` **y** en `andiamo_content.py`) **y** el throttle de la liquidación lazy (`_last_check` en `due.py`).
- Sync de stops: Andiamo pushea `POST /andiamo/sync-hook` en cada alta/edición/borrado (patrón pull-on-ping); el TTL 6h queda como fallback. La reconciliación **archiva** (`Stop.is_archived`) los stops borrados en Andiamo que tienen movimientos y borra los que no; payload vacío o parcial nunca toca el snapshot.
- Sync de contenido (guías/notas/documentos, `andiamo_content.py`): **NUNCA** colgarlo del path caliente del webhook — solo lifespan, sync-hook y lazy dentro de `handle_trip_question` (dispara task, no bloquea). Andiamo lo alimenta con `GET /api/guides/export` (bulk con `version`; no-op si no cambió), `GET /api/notes` y `GET /api/integration/documents`; sus mutaciones pingean `notes.changed` / `documents.changed`. Payload inválido nunca arrasa el snapshot. **`notes_only=True` significa "saltear las guías"**, no "solo notas": sincroniza notas *y* documentos, que son metadata chica y no justifican un tercer flag de dirty. Notas y documentos comparten la asimetría con las guías: lista vacía **sí** vacía la tabla (borrar el último es legítimo).
- Catálogo de categorías (`categories/catalog.py`): el orden es `sort_order` y `Otros` va último. Todo lo demás es derivado (seed, prompt del parser vía `load_categories`, emojis del bot, API) — sumar una categoría son **4 lugares**: la tupla acá, su nombre en inglés en `CATEGORY_EN` (`frontend/src/i18n/data.ts`), una entrada en `CATEGORY_META` (`frontend/src/lib/chartTheme.ts`: ícono + color + fondo, más su token `--color-accent-*` en `index.css`) y el `MAP` de `andiamo/src/lib/categoryIcons.ts`. Los tres frontends degradan solos (ícono Tag + gris), así que olvidarse no rompe: se ve feo.
  - La **descripción es el clasificador**, no documentación: se inyecta en el prompt del parser. Si dos se pisan (p. ej. "supermercado" viviendo en Comida y en Supermercado), el LLM elige mal. Mantenerlas mutuamente excluyentes y marcar el borde explícito.
  - Color nuevo: correr `scripts/validate_palette.js` de la skill dataviz sobre los 11 hex antes de commitear. La paleta está validada a **pares adyacentes** (no all-pairs, que no pasa ni con los 6 originales); el peor caso CVD está en la banda 6–8, legal porque el color siempre viene con ícono + label.
  - Actualizar `tests/test_categories_seed.py` (lista exacta + count).
- Contrato Andiamo (`/cities/spend`, sync de stops): coordinar key `TRIP_SHARED_API_KEY` en ambos servicios.
- `?user=` en `/cities/spend-detail` y `/trip/spend`: filtra a la parte de esa persona vía `user_share` (mitad de un compartido, entero de uno propio) y **omite los privados del otro** — Andiamo lo usa para que cada uno vea solo sus gastos. `amount` se escala junto al share para que la moneda local cierre con el USD. Sin el param, gross del hogar (contrato original intacto). Un username desconocido es **400, nunca fallback a gross**: degradar le filtraría a uno los gastos privados del otro. `/cities/spend` sigue siendo gross-only.
