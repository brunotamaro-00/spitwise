import type { Messages } from "./es";

const s = (n: number) => (n === 1 ? "" : "s");

/** Textos en inglés. No es una traducción palabra por palabra: cada frase dice
 *  lo que la pantalla quiere decir, como lo diría alguien en inglés. Glosario
 *  para que la app no se contradiga:
 *
 *  - "plan" (rango de gasto de una parada) → **budget**
 *  - "vivir" (todo menos dormir y generales) → **day-to-day**; "living costs"
 *    en inglés incluye el alquiler, que es justo lo que acá queda afuera
 *  - "dormir" / "alojamiento" → **lodging**
 *  - "generales" (vuelos, pases, seguros) → **trip-wide**
 *  - "movimiento" → **transaction** (incluye los saldos, no solo gastos)
 *  - "saldar" → **settle up** */
export const en: Messages = {
  meta: { title: "Spitwise · Trip expenses" },
  trip: "Europe 2026",

  common: {
    cancel: "Cancel",
    clear: "Clear",
    close: "Close",
    confirm: "Confirm",
    delete: "Delete",
    deleting: "Deleting…",
    done: "Done",
    edit: "Edit",
    loading: "Loading…",
    perPerson: "per person",
    retry: "Try again",
    save: "Save",
    saving: "Saving…",
    today: "Today",
    yesterday: "Yesterday",
    hereNow: "Now",
    tryAgain: "Please try again.",
  },

  language: {
    switchTo: "Español",
    switchLabel: "Cambiar a español",
  },

  money: {
    perDay: "a day",
    rate: (usd) => `${usd}/day`,
  },

  errors: {
    title: "Something went wrong",
    description: "We couldn't load your data. Check your connection and try again.",
    offline: "Can't reach the server. Nothing was lost: try again once you're back online.",
    delete: "Couldn't delete it. Please try again.",
    save: "Couldn't save it. Check the amount.",
    confirm: "Couldn't confirm it. Please try again.",
    settle: "Couldn't record the payment.",
    savePlan: "Couldn't save the budget.",
    deletePlan: "Couldn't delete the budget.",
  },

  nav: {
    home: "Home",
    budget: "Budget",
    cities: "Cities",
    movements: "Transactions",
    sections: "Sections",
    bottom: "Bottom navigation",
    goHome: "Go to home",
    skip: "Skip to content",
    toConfirm: (n) => `${n} to confirm`,
    offline: "You're offline. Showing the last saved data.",
    refreshing: "Refreshing data",
  },

  demo: {
    badge: "Public demo",
    note: "Made-up data",
    andiamo: "See Andiamo ↗",
  },

  login: {
    tagline: "Trip expenses, split without the drama.",
    demoIntro:
      "This is the same app we used on our trip, filled with made-up data that resets every night. Add, edit and delete anything you like.",
    enterDemo: "Open the demo",
    entering: "Signing in…",
    howBuilt: "How it's built",
    stack: "FastAPI, async SQLAlchemy 2, PostgreSQL, React 19 and TanStack Query.",
    stackShort: "FastAPI, async SQLAlchemy 2, PostgreSQL and React 19",
    bot: "During the trip we logged most expenses through a WhatsApp bot, with an LLM that understands messages like “35 euros for dinner in Vienna, split evenly”. That channel isn't part of the demo.",
    andiamo:
      "Cities sync live from Andiamo, my itinerary app. You'll find the link in the bar at the top.",
    fromCv: "Here from my résumé or LinkedIn?",
    realLedger:
      "This is the real ledger from our trip, so it's behind a password. The public demo is the same app with sample data.",
    gate: "I'm Bruno or Katia",
    password: "Password",
    enter: "Sign in",
    missing: "Enter the password.",
    wrong: "Wrong password.",
    throttled: "Too many attempts. Try again in a minute.",
    failed: "Couldn't sign you in. Please try again.",
  },

  person: {
    title: "Who are you?",
    intro: "This sets who your new expenses belong to and whose balance you see.",
    switchFailed: "Couldn't switch person. Please try again.",
    entering: "Switching…",
    you: "That's you",
    logout: "Log out",
    guest: "guest",
    button: (name) => `You're viewing as ${name}. Switch person`,
  },

  notFound: {
    title: "Page not found",
    heading: "This page doesn't exist",
    description: "That address doesn't match any section of the app.",
    back: "Back to home",
  },

  dashboard: {
    emptyTitle: "No expenses yet",
    emptyDescription: "Tap + to add the first one.",
    heroEyebrow: "Your spending for the whole trip",
    perDayPlanned: "a day, planned",
    latest: "Latest transactions",
    seeAll: "See all",
  },

  balance: {
    settled: "You're all settled up",
    settledNote: "Nobody owes anything",
    someone: "Someone",
    theOther: "the other person",
    owesYou: (who) => <>{who} owes you</>,
    youOwe: (who) => <>You owe {who}</>,
    owes: (debtor, creditor) => <>{debtor} owes {creditor}</>,
    settleUp: "Settle up",
  },

  settle: {
    title: "Settle up",
    who: "Who's paying",
    amount: "Amount (USD)",
    submit: "Record payment",
    saving: "Recording…",
    saved: "Payment recorded",
    badAmount: "Enter an amount in USD greater than zero.",
    pickPayer: "Choose who's paying.",
  },

  category: {
    title: "Spending by category",
    label: "Category",
    none: "Uncategorized",
  },

  pace: {
    title: "Daily spend by city",
    yourAverage: "Your average",
    vsAverage: "vs average",
  },

  movement: {
    title: "Transactions",
    one: "Transaction",
    oneLower: "transaction",
    count: (n) => `${n} transaction${s(n)}`,
    countFiltered: (n, total) => `${n} of ${total} transactions`,
    seeAll: (n) => `See all ${n} transactions`,
    includesUnpaid: (n) => `Includes ${n} booked expense${s(n)} not paid yet:`,
    toConfirm: "To confirm",
    pending: "Upcoming",
    settlement: "Settle-up",
    settlementPayment: "Settle-up payment",
    noDescription: "No description",
    approxRate: "Approximate exchange rate",
    partOf: (usd) => `of ${usd}`,
    yourShare: "Your share",
    view: (name) => `View details for ${name}`,
    edit: (name) => `Edit ${name}`,
    remove: (name) => `Delete ${name}`,
    deleteTitle: "Delete transaction",
    deleteMessage: (name, amount) => `Delete “${name}” (${amount})?`,
    deleted: "Transaction deleted",
    emptyTitle: "No transactions yet",
    emptyDescription: "Tap the + button to add the trip's first expense.",
    emptySelectionTitle: "No transactions",
    emptySelectionDescription: "There are no expenses for this selection.",
    noMatchTitle: "No matches",
    noMatchDescription: "No transactions match these filters.",
    clearFilters: "Clear filters",
    search: "Search description or city…",
    searchLabel: "Search transactions",
    clearSearch: "Clear search",
  },

  split: {
    short: { shared: "Shared", payer_only: "Payer only", other_only: "Other only" },
    long: { shared: "Split 50/50", payer_only: "Payer only", other_only: "The other person only" },
  },

  sheet: {
    rate: "rate",
    manualRate: "set manually",
    approxRate: "approximate",
    added: "Added",
    due: "Due",
    wasDue: "Was due",
    paid: "Paid on",
    mayChange: "The dollar amount may change slightly",
    needsConfirm: "Still needs confirming",
    city: "City",
    noCity: "Trip-wide",
    paidBy: "Paid by",
    paidByTransfer: "Transferred by",
    cashback: (label, gross) => `${label}, ${gross} before cashback`,
    split: "Split",
  },

  form: {
    addTitle: "Add transaction",
    editTitle: "Edit transaction",
    amount: "Amount",
    amountPlaceholder: "0.00",
    settlePlaceholder: "100.00",
    badAmount: "Enter an amount greater than zero.",
    currency: "Currency",
    description: "Description",
    descriptionPlaceholder: "What was it? Dinner, taxi, museum…",
    paidBy: "Paid by",
    paidByTransfer: "Transferred by",
    split: "Split",
    city: "City",
    cityAuto: "Automatic (today's stop)",
    cityNone: "Trip-wide (no city)",
    cityArchived: (name) => `${name} (archived)`,
    summaryNoCity: "no city",
    summaryToday: "today's city",
    summaryDue: (date) => `due ${date}`,
    paymentDate: "Payment date",
    paymentDateHint: "Future dates stay as upcoming",
    cashbackHint: "Tap the unit for a fixed amount",
    cashbackUnit: (unit) => `Cashback unit: ${unit}`,
    percent: "percentage",
    savedNew: "Expense saved",
    savedEdit: "Changes saved",
  },

  filters: {
    title: "Filters",
    active: (n) => `${n} active filter${s(n)}`,
    remove: (label) => `Remove filter ${label}`,
    clearAll: "Clear all",
    onlyMine: "Only what's yours",
    onlyMineNote: "Hides anything that doesn't involve you",
    onlyMinePill: "Your share only",
    city: "City",
    noCity: "No city",
    dates: "Dates",
    from: (d) => `from ${d}`,
    until: (d) => `until ${d}`,
  },

  dates: {
    pick: "Pick a date",
    pickRange: "Pick dates",
    clear: "Clear date",
    clearRange: "Clear dates",
    closeCalendar: "Close calendar",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    lastDayHint: "Tap the last day, or the same day again for just one",
    apply: "Apply",
    weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    months: [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ],
    fullDay: (d, month, y) => `${month} ${d}, ${y}`,
  },

  confirmDue: {
    due: (n) => (n === 1 ? "One expense is due" : `${n} expenses are due`),
    soon: (n) => (n === 1 ? "One expense is due soon" : `${n} expenses to confirm`),
    title: "Confirm who paid",
    done: "Expense confirmed",
    expense: "Expense",
    when: (city, date) => (city ? `${city}, due ${date}` : `Due ${date}`),
    early: "It isn't due yet, so it keeps today's exchange rate, which may shift slightly.",
    whoPaid: (name) => `Who paid for ${name}`,
    confirmLabel: (name, payer) => `Confirm ${name}, paid by ${payer}`,
  },

  cities: {
    title: "Cities",
    all: "All cities",
    some: (n) => `${n} cities`,
    wholeTrip: "Whole trip",
    stops: (n, planned) => `${planned ? "Planned, " : ""}${n} stop${s(n)}`,
    archived: "Archived",
    archivedLabel: "Archived city",
    booked: (n) => `Booked, ${n} night${s(n)}`,
    upcoming: (n) => `Upcoming, ${n} night${s(n)}`,
    current: (day, nights) => `Now, day ${day}/${nights}`,
    countShort: (n) => `${n} item${s(n)}`,
    yourSpending: "Your spending",
    countInNights: (n, nights) =>
      `${n} transaction${s(n)} over ${nights} night${s(nights)}`,
    splitBar: "How your daily spend splits between lodging and day-to-day",
    perDay: "Per day",
    perNight: "Per night",
    sleeping: "Lodging",
    living: "Day-to-day",
    movements: (n) => (n === 1 ? "Transaction" : "Transactions"),
    nights: (n) => (n === 1 ? "Night" : "Nights"),
  },

  budget: {
    title: "Budget",
    byCity: "By city",
    upcoming: "Coming up",
    upcomingCount: (n, unplanned) =>
      `${n} ${n === 1 ? "city" : "cities"}${unplanned > 0 ? `, ${unplanned} without a budget` : ""}`,

    saving: "under budget",
    onPlan: "on budget",
    atLimit: "near the limit",
    over: "over budget",
    overBy: (usd) => `${usd} over budget`,

    barNoSpend: (city, min, max, top) =>
      `${city}: budget of ${min} to ${max} a day; nothing spent yet (scale from 0 to ${top} a day)`,
    bar: (city, spent, min, max, top) =>
      `${city}: you're spending ${spent} a day; the budget is ${min} to ${max} (scale from 0 to ${top} a day)`,

    editPlan: (city) => `Edit the budget for ${city}`,
    define: "Set",
    nights: (n) => `${n} night${s(n)}`,
    plan: "budget",
    noPlan: "no budget yet",

    stayProgress: (day, total) => `day ${day} of ${total}`,
    noTarget: "No budget for this stop yet. Set one below to see if you're on track.",
    left: (days, perDay, B) => (
      <>
        left for {days === 1 ? <B>your last day</B> : <>your last <B>{days} days</B></>} here,{" "}
        {perDay} a day
      </>
    ),
    overPlanOf: (city) => `over your ${city} budget`,
    spent: (usd) => <>You've spent {usd}</>,
    ofPlan: (usd, city) => <>of your {usd} {city} budget</>,
    envelopeBar: (spent, plan) => `You've spent ${spent} of the ${plan} budget for this stop`,

    thePlan: "The budget",
    thePlanFinished: "The budget, now that the trip is over",
    livingNights: (nights, perDay) => (
      <>{nights} nights of day-to-day spending, averaging {perDay} a day</>
    ),
    emptyPlan: "No budget yet",
    emptyPlanNote: "Set a daily range for each city and this screen will tell you if you're on track.",
    startsIn: "Starts in",
    onDate: (date) => `on ${date}`,
    withPlan: (band) => <>with {band} a day</>,

    savedSoFar: "Saved so far on this trip",
    overspent: "Overspent so far",
    savedNote: "You've spent less than you'd budgeted up to today.",
    overspentNote: "You've spent more than you'd budgeted up to today.",
    cushionBar: (spent, plan) => `You've spent ${spent} of the ${plan} budgeted up to today`,
    restOfTrip: (perDay, ahead) => (
      <>
        Keep it to {perDay} a day for the rest of the trip and you'll{" "}
        {ahead ? "finish on budget." : "be back on budget."}
      </>
    ),

    mixTitle: "Where your money goes",
    mixNote: (city) => `Your share in ${city}, excluding lodging`,
    mixChip: (ratio) => `${ratio}× your usual`,
    sameAsAverage: "same as your average",
    vsAverage: (delta) => `${delta} vs your average`,

    forecast: "Trip forecast",
    estimatedCost: "estimated cost of the trip",
    committed: "committed so far",
    living: "Day-to-day",
    livingProjected: "projected from your pace in the cities so far",
    livingSoFar: "what you've spent so far",
    lodging: "Lodging",
    general: "Trip-wide",
    generalHint: "flights, passes, insurance",
    noBookings: "no bookings added yet",
    allBooked: (n) => `all ${n} nights booked`,
    someBooked: (n, total) => `${n} of ${total} nights booked`,
    estimatedNight: (usd) => `rest estimated at ${usd}/night`,

    onlyLiving: "The budget only covers day-to-day spending",
    within: "You're on track to finish within budget",
    endsOff: (usd, over) => (
      <>You're on track to finish {usd} {over ? "over budget" : "under budget"}</>
    ),
    livingPlan: (band) => <>Day-to-day budget for the trip: {band}</>,
    noFinishedCity:
      "You haven't finished a city yet. The forecast will show up once your first stop is over.",
    needsPlans: "Set a budget for your cities to see a forecast for the trip.",
    forecastBar: (value, min, max) => `Forecast of ${value} against a budget of ${min} to ${max}`,

    noItinerary: "No itinerary yet",
    noneCovered: "No stop has a budget yet",
    allCovered: (n) => `All ${n} nights of the trip have a budget`,
    uncoveredNights: (n, total) => `${n} of ${total} nights`,
    uncovered: (nights) => `${nights} without a budget`,
    uncoveredIn: (names, more, nights) =>
      `No budget for ${names}${more > 0 ? ` and ${more} more` : ""} · ${nights}`,

    dailyPlan: "Daily budget",
    dailyPlanHint:
      "USD per person, excluding lodging: food, coffee, groceries, transport, nights out and activities. The maximum is your limit.",
    min: "minimum",
    max: "maximum",
    minLabel: "Daily minimum",
    maxLabel: "Daily maximum",
    target: (usd) => (
      <>Target: {usd} a day, the middle of the range. Your savings and forecast are measured against it.</>
    ),
    note: "Note",
    noteHint: "Optional: why this range.",
    notePlaceholder: "hostel with a kitchen",
    seeExpenses: (n) => (n === 1 ? "See the expense" : `See all ${n} expenses`),
    saved: "Budget saved",
    deleted: "Budget deleted",
    missingRange: "Enter a daily minimum and maximum, in USD.",
    badRange: "The maximum can't be lower than the minimum.",
  },

  toast: { close: "Dismiss" },
};
