import type { ComponentType, ReactNode } from "react";

/** Resalta un dato adentro de una frase; el estilo lo pone quien la usa. */
type Mark = ComponentType<{ children: ReactNode }>;

const s = (n: number) => (n === 1 ? "" : "s");

/** Textos en castellano (voseo rioplatense). Es la fuente del tipo `Messages`:
 *  una clave que falte en `en.tsx` no compila.
 *
 *  Las frases van enteras, con sus datos como parámetros, y no en pedazos
 *  sueltos: el orden de las palabras cambia de un idioma al otro. */
export const es = {
  meta: { title: "Spitwise · Gastos del viaje" },
  trip: "Europa 2026",

  common: {
    cancel: "Cancelar",
    clear: "Limpiar",
    close: "Cerrar",
    confirm: "Confirmar",
    delete: "Borrar",
    deleting: "Borrando…",
    done: "Listo",
    edit: "Editar",
    loading: "Cargando…",
    perPerson: "por persona",
    retry: "Reintentar",
    save: "Guardar",
    saving: "Guardando…",
    today: "Hoy",
    yesterday: "Ayer",
    /** Etiqueta de la ciudad donde estás hoy. */
    hereNow: "Hoy",
    tryAgain: "Probá de nuevo.",
  },

  language: {
    /** El botón nombra el OTRO idioma, en ese idioma. */
    switchTo: "English",
    switchLabel: "Switch to English",
  },

  money: {
    perDay: "por día",
    rate: (usd: string) => `${usd}/día`,
  },

  errors: {
    title: "Algo salió mal",
    description: "No pudimos cargar los datos. Revisá la conexión y probá de nuevo.",
    offline:
      "Sin conexión con el servidor. Los datos siguen acá: probá de nuevo cuando vuelva la señal.",
    delete: "No se pudo borrar. Probá de nuevo.",
    save: "No se pudo guardar. Revisá el monto.",
    confirm: "No se pudo confirmar. Probá de nuevo.",
    settle: "No se pudo registrar el pago.",
    savePlan: "No se pudo guardar el plan.",
    deletePlan: "No se pudo borrar el plan.",
  },

  nav: {
    home: "Inicio",
    budget: "Presupuesto",
    cities: "Ciudades",
    movements: "Movimientos",
    sections: "Secciones",
    bottom: "Navegación inferior",
    goHome: "Ir al inicio",
    skip: "Saltar al contenido",
    toConfirm: (n: number) => `${n} por confirmar`,
    offline: "Sin conexión. Son los últimos datos guardados.",
    refreshing: "Actualizando datos",
  },

  demo: {
    badge: "Demo pública",
    note: "Datos inventados",
    andiamo: "Ver Andiamo ↗",
  },

  login: {
    tagline: "Los gastos del viaje, divididos sin drama.",
    demoIntro:
      "Es la misma app que usamos en el viaje, con datos inventados que se regeneran cada noche. Podés cargar, editar y borrar lo que quieras.",
    enterDemo: "Entrar a la demo",
    entering: "Entrando…",
    howBuilt: "Cómo está hecha",
    stack: "FastAPI, SQLAlchemy 2 async, PostgreSQL, React 19 y TanStack Query.",
    stackShort: "FastAPI, SQLAlchemy 2 async, PostgreSQL y React 19",
    bot: "Durante el viaje los gastos se cargaban sobre todo por un bot de WhatsApp con un LLM que entiende “35 euros de cena en Viena, mitad y mitad”. Ese canal no está en la demo.",
    andiamo:
      "Las ciudades se sincronizan en vivo desde Andiamo, mi app de itinerario. El link está arriba, en la barra.",
    fromCv: "¿Venís desde mi CV o LinkedIn?",
    realLedger:
      "Este es el ledger real del viaje: por eso pide contraseña. La demo pública es la misma app, con datos de ejemplo.",
    gate: "Soy Bruno o Katia",
    password: "Contraseña",
    enter: "Entrar",
    missing: "Ingresá la contraseña.",
    wrong: "Contraseña incorrecta.",
    throttled: "Demasiados intentos. Probá de nuevo en un minuto.",
    failed: "No se pudo entrar. Probá de nuevo.",
  },

  person: {
    title: "¿Quién sos?",
    intro: "Define de quién son los gastos que cargás y de quién es el saldo que ves.",
    switchFailed: "No se pudo cambiar de persona. Probá de nuevo.",
    entering: "Entrando…",
    you: "Sos vos",
    logout: "Cerrar sesión",
    guest: "invitado",
    button: (name: string) => `Estás como ${name}. Cambiar de persona`,
  },

  notFound: {
    title: "Página no encontrada",
    heading: "Esta página no existe",
    description: "La dirección no coincide con ninguna sección de la app.",
    back: "Volver al dashboard",
  },

  dashboard: {
    emptyTitle: "Sin gastos todavía",
    emptyDescription: "Tocá el + para cargar el primero.",
    heroEyebrow: "Tu gasto en todo el viaje",
    perDayPlanned: "por día previsto",
    latest: "Últimos movimientos",
    seeAll: "Ver todos",
  },

  balance: {
    settled: "Están a mano",
    settledNote: "Ninguno le debe al otro",
    someone: "Alguien",
    theOther: "el otro",
    owesYou: (who: ReactNode) => <>{who} te debe</>,
    youOwe: (who: ReactNode) => <>Le debés a {who}</>,
    owes: (debtor: ReactNode, creditor: ReactNode) => <>{debtor} le debe a {creditor}</>,
    settleUp: "Saldar",
  },

  settle: {
    title: "Saldar deuda",
    who: "Quién paga",
    amount: "Monto (USD)",
    submit: "Registrar pago",
    saving: "Registrando…",
    saved: "Pago registrado",
    badAmount: "Ingresá un monto mayor a cero en USD.",
    pickPayer: "Elegí quién paga.",
  },

  category: {
    title: "Gasto por categoría",
    label: "Categoría",
    none: "Sin categoría",
  },

  pace: {
    title: "Ritmo por ciudad",
    yourAverage: "Tu promedio",
    vsAverage: "vs promedio",
  },

  movement: {
    title: "Movimientos",
    one: "Movimiento",
    oneLower: "movimiento",
    count: (n: number) => `${n} movimiento${s(n)}`,
    countFiltered: (n: number, total: number) => `${n} de ${total} movimientos`,
    seeAll: (n: number) => `Ver los ${n} movimientos`,
    includesUnpaid: (n: number) =>
      n === 1
        ? "Incluye 1 gasto reservado que todavía no se pagó:"
        : `Incluye ${n} gastos reservados que todavía no se pagaron:`,
    toConfirm: "Por confirmar",
    pending: "Pendiente",
    settlement: "Saldo",
    settlementPayment: "Pago (saldo)",
    noDescription: "Sin descripción",
    approxRate: "Tasa aproximada",
    partOf: (usd: string) => `de ${usd}`,
    yourShare: "Tu parte",
    view: (name: string) => `Ver detalle de ${name}`,
    edit: (name: string) => `Editar ${name}`,
    remove: (name: string) => `Borrar ${name}`,
    deleteTitle: "Borrar movimiento",
    deleteMessage: (name: string, amount: string) => `¿Borrar "${name}" (${amount})?`,
    deleted: "Movimiento borrado",
    emptyTitle: "Sin movimientos todavía",
    emptyDescription: "Tocá el botón + para cargar el primer gasto del viaje.",
    emptySelectionTitle: "Sin movimientos",
    emptySelectionDescription: "No hay gastos para esta selección.",
    noMatchTitle: "Nada coincide",
    noMatchDescription: "Ningún movimiento coincide con los filtros aplicados.",
    clearFilters: "Limpiar filtros",
    search: "Buscar descripción o ciudad…",
    searchLabel: "Buscar movimientos",
    clearSearch: "Limpiar búsqueda",
  },

  /** Cómo se reparte un gasto. `short` para chips y filas; `long`, la ficha. */
  split: {
    short: { shared: "Compartido", payer_only: "Solo pagador", other_only: "Solo del otro" },
    long: { shared: "Compartido 50/50", payer_only: "Solo del pagador", other_only: "Solo del otro" },
  },

  sheet: {
    rate: "TC",
    manualRate: "tasa manual",
    approxRate: "tasa aproximada",
    added: "Cargado",
    due: "Se paga",
    wasDue: "Venció",
    paid: "Pagado",
    mayChange: "El monto en dólares puede cambiar un poco",
    needsConfirm: "Falta confirmarlo",
    city: "Ciudad",
    noCity: "General",
    paidBy: "Pagó",
    paidByTransfer: "Pagó (transferencia)",
    cashback: (label: string, gross: string) => `${label}, bruto ${gross}`,
    split: "División",
  },

  form: {
    addTitle: "Agregar movimiento",
    editTitle: "Editar movimiento",
    amount: "Monto",
    amountPlaceholder: "0,00",
    settlePlaceholder: "100,00",
    badAmount: "Ingresá un monto mayor a cero.",
    currency: "Moneda",
    description: "Descripción",
    descriptionPlaceholder: "¿Qué fue? Cena, taxi, museo…",
    paidBy: "Pagó",
    paidByTransfer: "Pagó (transferencia)",
    split: "División",
    city: "Ciudad",
    cityAuto: "Automática (parada de hoy)",
    cityNone: "General (sin ciudad)",
    cityArchived: (name: string) => `${name} (archivada)`,
    summaryNoCity: "sin ciudad",
    summaryToday: "ciudad de hoy",
    summaryDue: (date: string) => `se paga el ${date}`,
    paymentDate: "Fecha de pago",
    paymentDateHint: "Si es futura, queda pendiente",
    cashbackHint: "Tocá la unidad para monto fijo",
    cashbackUnit: (unit: string) => `Unidad del cashback: ${unit}`,
    percent: "porcentaje",
    savedNew: "Gasto guardado",
    savedEdit: "Cambios guardados",
  },

  filters: {
    title: "Filtros",
    active: (n: number) => `${n} filtros activos`,
    remove: (label: string) => `Quitar filtro ${label}`,
    clearAll: "Limpiar todo",
    onlyMine: "Solo lo que te toca",
    onlyMineNote: "Oculta lo que no te involucra",
    onlyMinePill: "Solo tu parte",
    city: "Ciudad",
    noCity: "Sin ciudad",
    dates: "Fechas",
    from: (d: string) => `desde ${d}`,
    until: (d: string) => `hasta ${d}`,
  },

  dates: {
    pick: "Elegir fecha",
    pickRange: "Elegir fechas",
    clear: "Borrar fecha",
    clearRange: "Borrar fechas",
    closeCalendar: "Cerrar calendario",
    prevMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    lastDayHint: "Tocá el último día · el mismo día para un solo día",
    apply: "Aplicar",
    weekdays: ["lu", "ma", "mi", "ju", "vi", "sá", "do"],
    months: [
      "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
      "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
    ],
    fullDay: (d: number, month: string, y: number) => `${d} de ${month.toLowerCase()} de ${y}`,
  },

  confirmDue: {
    due: (n: number) => (n === 1 ? "Un gasto llegó a su fecha" : `${n} gastos llegaron a su fecha`),
    soon: (n: number) => (n === 1 ? "Un gasto está por vencer" : `${n} gastos por confirmar`),
    title: "Confirmá quién pagó",
    done: "Gasto confirmado",
    expense: "Gasto",
    when: (city: string | null, date: string) =>
      city ? `${city}, se paga el ${date}` : `Se paga el ${date}`,
    early: "Todavía no venció: queda con el cambio de hoy, que puede variar un poco.",
    whoPaid: (name: string) => `Quién pagó ${name}`,
    confirmLabel: (name: string, payer: string) => `Confirmar ${name}, pagó ${payer}`,
  },

  cities: {
    title: "Ciudades",
    all: "Todas las ciudades",
    some: (n: number) => `${n} ciudades`,
    wholeTrip: "Todo el viaje",
    stops: (n: number, planned: boolean) => `${planned ? "Previsto, " : ""}${n} paradas`,
    archived: "Archivada",
    archivedLabel: "Ciudad archivada",
    booked: (n: number) => `Reservado, ${n} noche${s(n)}`,
    upcoming: (n: number) => `Próxima, ${n} noche${s(n)}`,
    current: (day: number, nights: number) => `En curso, día ${day}/${nights}`,
    countShort: (n: number) => `${n} mov.`,
    yourSpending: "Tu gasto",
    countInNights: (n: number, nights: number) =>
      `${n} movimiento${s(n)} en ${nights} noche${s(nights)}`,
    splitBar: "Cómo se reparte tu gasto por día entre dormir y vivir",
    perDay: "Por día",
    perNight: "Por noche",
    sleeping: "Dormir",
    living: "Vivir",
    movements: (n: number): string => (n === 1 ? "Movimiento" : "Movimientos"),
    nights: (n: number): string => (n === 1 ? "Noche" : "Noches"),
  },

  budget: {
    title: "Presupuesto",
    byCity: "Por ciudad",
    upcoming: "Por venir",
    upcomingCount: (n: number, unplanned: number) =>
      `${n} ${n === 1 ? "ciudad" : "ciudades"}${unplanned > 0 ? `, ${unplanned} sin plan` : ""}`,

    // Veredicto contra el plan (BandBadge).
    saving: "ahorrando",
    onPlan: "en plan",
    atLimit: "al límite",
    over: "pasado",
    overBy: (usd: string) => `${usd} más que el plan`,

    // Barra de USD por día.
    barNoSpend: (city: string, min: string, max: string, top: string) =>
      `${city}: plan de ${min} a ${max} por día; todavía sin gasto (escala de 0 a ${top} por día)`,
    bar: (city: string, spent: string, min: string, max: string, top: string) =>
      `${city}: gastás ${spent} por día; el plan va de ${min} a ${max} (escala de 0 a ${top} por día)`,

    // Fila de una ciudad.
    editPlan: (city: string) => `Editar el plan de ${city}`,
    define: "Definir",
    nights: (n: number) => `${n} noche${s(n)}`,
    plan: "plan",
    noPlan: "sin plan",

    // Hero de la ciudad en curso.
    stayProgress: (day: number, total: number) => `día ${day} de ${total}`,
    noTarget: "Sin plan para esta parada. Cargalo abajo y vas a ver si alcanza.",
    left: (days: number, perDay: ReactNode, B: Mark) => (
      <>
        para{" "}
        {days === 1 ? <B>el último día</B> : <>los <B>{days} días</B> que quedan</>} acá, {perDay} por
        día
      </>
    ),
    overPlanOf: (city: string) => `de más que el plan de ${city}`,
    spent: (usd: ReactNode) => <>Gastaste {usd}</>,
    ofPlan: (usd: ReactNode, city: string) => <>de los {usd} del plan de {city}</>,
    envelopeBar: (spent: string, plan: string) =>
      `Gastaste ${spent} de los ${plan} del plan de esta parada`,

    // Hero sin ciudad en curso.
    thePlan: "El plan",
    thePlanFinished: "El plan, viaje terminado",
    livingNights: (nights: number, perDay: ReactNode) => (
      <>Vivir {nights} noches, a {perDay} por día en promedio</>
    ),
    emptyPlan: "Sin plan",
    emptyPlanNote: "Cargá un rango por día en cada ciudad y esta pantalla te dice si venís bien.",
    startsIn: "Arranca en",
    onDate: (date: string) => `el ${date}`,
    withPlan: (band: ReactNode) => <>con {band} por día</>,

    // Colchón.
    savedSoFar: "Ahorrado en lo que va del viaje",
    overspent: "Gastado de más hasta hoy",
    savedNote: "Gastaste menos de lo que tenías planeado hasta hoy.",
    overspentNote: "Gastaste más de lo que tenías planeado hasta hoy.",
    cushionBar: (spent: string, plan: string) =>
      `Gastaste ${spent} de los ${plan} que el plan separó hasta hoy`,
    restOfTrip: (perDay: ReactNode, ahead: boolean) => (
      <>
        Con {perDay} por día en lo que queda del viaje {ahead ? "cerrás en plan." : "volvés al plan."}
      </>
    ),

    // En qué se te va.
    mixTitle: "En qué se te va",
    mixNote: (city: string) => `Tu parte en ${city}, sin alojamiento`,
    mixChip: (ratio: string) => `×${ratio} vs lo normal`,
    sameAsAverage: "igual que tu promedio",
    vsAverage: (delta: string) => `${delta} vs tu promedio`,

    // Costo del viaje.
    forecast: "Proyección del viaje",
    estimatedCost: "costo estimado del viaje",
    committed: "comprometido hasta hoy",
    living: "Vivir",
    livingProjected: "proyectado al ritmo de las ciudades que ya pasaron",
    livingSoFar: "lo que llevás gastado hasta hoy",
    lodging: "Alojamiento",
    general: "Generales",
    generalHint: "vuelos, pases, seguros",
    noBookings: "todavía sin reservas cargadas",
    allBooked: (n: number) => `las ${n} noches reservadas`,
    someBooked: (n: number, total: number) => `${n} de ${total} noches reservadas`,
    estimatedNight: (usd: string) => `${usd}/noche estimado`,

    // Veredicto de la proyección.
    onlyLiving: "El plan mide solo vivir",
    within: "Vas a terminar dentro del plan",
    endsOff: (usd: ReactNode, over: boolean) => (
      <>Vas a terminar {usd} {over ? "arriba del plan" : "abajo del plan"}</>
    ),
    livingPlan: (band: ReactNode) => <>Plan de vivir del viaje {band}</>,
    noFinishedCity:
      "Todavía no hay ninguna ciudad cerrada: la proyección aparece cuando termine la primera parada.",
    needsPlans: "Cargá planes por ciudad para poder proyectar el viaje.",
    forecastBar: (value: string, min: string, max: string) =>
      `Proyección de ${value} contra un plan de ${min} a ${max}`,

    // Cobertura del plan.
    noItinerary: "Todavía no hay itinerario",
    noneCovered: "Ninguna parada tiene plan todavía",
    allCovered: (n: number) => `Las ${n} noches del viaje tienen plan`,
    uncoveredNights: (n: number, total: number) => `${n} noche${s(n)} de ${total}`,
    uncovered: (nights: string) => `${nights} sin plan`,
    uncoveredIn: (names: string, more: number, nights: string) =>
      `Sin plan: ${names}${more > 0 ? ` y ${more} más` : ""} · ${nights}`,

    // Diálogo del plan.
    dailyPlan: "Plan por día",
    dailyPlanHint:
      "USD por persona, sin alojamiento: comida, café, super, transporte, salidas y actividades. El máximo es el límite.",
    min: "mínimo",
    max: "máximo",
    minLabel: "Mínimo por día",
    maxLabel: "Máximo por día",
    target: (usd: ReactNode) => (
      <>Objetivo {usd} por día: el centro del rango, contra el que se miden el colchón y la proyección.</>
    ),
    note: "Nota",
    noteHint: "Opcional: por qué ese rango.",
    notePlaceholder: "hostel con cocina",
    seeExpenses: (n: number) => (n === 1 ? "Ver el gasto" : `Ver los ${n} gastos`),
    saved: "Plan guardado",
    deleted: "Plan borrado",
    missingRange: "Ingresá el mínimo y el máximo por día, en USD.",
    badRange: "El máximo no puede ser menor que el mínimo.",
  },

  toast: { close: "Cerrar aviso" },
};

export type Messages = typeof es;
