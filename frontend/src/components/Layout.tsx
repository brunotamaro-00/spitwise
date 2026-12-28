import { useQuery } from "@tanstack/react-query";
import { CloudOff, LayoutDashboard, ListOrdered, Map, Plus, RefreshCw, Target } from "lucide-react";
import { motion } from "motion/react";
import { useLayoutEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigationType } from "react-router-dom";

import { listMovements } from "@/api/movements";
import AddMovementDialog from "@/components/AddMovementDialog";
import PersonProvider, { PersonButton } from "@/components/PersonSwitcher";
import { CountBadge } from "@/components/ui/Badge";
import { Wordmark } from "@/components/ui/Brand";
import { DURATION, EASE_SMOOTH_OUT, SPRING_SLIDE } from "@/lib/motion";
import { needsConfirmation } from "@/lib/share";
import { useTripToday } from "@/lib/useTripToday";
import { useOnline } from "@/lib/useOnline";
import { usePullToRefresh } from "@/lib/usePullToRefresh";

const TABS = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/presupuesto", label: "Presupuesto", Icon: Target },
  { to: "/ciudades", label: "Ciudades", Icon: Map },
  { to: "/movimientos", label: "Movimientos", Icon: ListOrdered },
];

export default function Layout() {
  const location = useLocation();
  const [adding, setAdding] = useState(false);
  const online = useOnline();
  const { pull, refreshing } = usePullToRefresh();
  // Contador de gastos por confirmar → badge sutil sobre el tab Movimientos.
  // Comparte cache con /movimientos (misma queryKey).
  const { data: movements = [] } = useQuery({ queryKey: ["movements"], queryFn: listMovements });
  const tripToday = useTripToday();
  const confirmCount = movements.filter((m) => needsConfirmation(m, tripToday)).length;

  // Una página nueva arranca arriba. Sin esto, tocar una categoría a mitad del
  // Dashboard abría Movimientos ya scrolleado. Volver atrás conserva el lugar.
  const navType = useNavigationType();
  useLayoutEffect(() => {
    if (navType !== "POP") window.scrollTo(0, 0);
  }, [location.pathname, navType]);

  const addButton = (className: string) => (
    <motion.button
      type="button"
      onClick={() => {
        if ("vibrate" in navigator) navigator.vibrate?.(10);
        setAdding(true);
      }}
      aria-label="Agregar movimiento"
      whileTap={{ scale: 0.94 }}
      transition={SPRING_SLIDE}
      className={`focus-ring h-[3.75rem] w-[3.75rem] shrink-0 cursor-pointer items-center justify-center rounded-full bg-brick text-white transition-colors hover:bg-brick-hover soft-float ${className}`}
    >
      <Plus size={26} strokeWidth={2.25} aria-hidden="true" />
    </motion.button>
  );

  return (
    <PersonProvider>
    <div className="min-h-dvh lg:flex">
      {/* Skip link: primer tab-stop de la página; visible solo con foco. */}
      <a
        href="#contenido"
        className="focus-ring sr-only rounded-lg soft-pop focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-(--z-toast) focus:block focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink"
      >
        Saltar al contenido
      </a>
      {/* Sidebar (desktop) */}
      <aside className="fixed bottom-0 left-0 top-(--banner-h) z-(--z-sidebar) hidden w-60 flex-col bg-surface px-4 py-6 lg:flex">
        <NavLink
          to="/"
          end
          aria-label="Ir al dashboard"
          className="flex items-center gap-3 rounded-lg px-2 transition-opacity hover:opacity-80 focus-ring"
        >
          <img src="/brand/mark-tile-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 object-contain drop-shadow-sm" />
          <div>
            <Wordmark className="text-wordmark" />
            <p className="mt-0.5 text-meta font-medium text-ink-3">
              Europa 2026
            </p>
          </div>
        </NavLink>
        <nav aria-label="Secciones" className="mt-8 flex flex-col gap-1">
          {TABS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex min-h-[48px] items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors focus-ring ${
                  isActive ? "bg-brick-bg text-brick-ink" : "text-ink-2 hover:bg-surface-2 hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                  {label}
                  {to === "/movimientos" && confirmCount > 0 && (
                    <CountBadge
                      count={confirmCount}
                      className="ml-auto"
                      aria-label={`${confirmCount} por confirmar`}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <PersonButton withName className="mt-auto self-start px-1 pr-4" />
      </aside>

      {/* Contenido */}
      <div className="flex-1 lg:pl-60">
        {!online && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 bg-espresso px-4 py-1.5 text-xs font-semibold text-espresso-ink"
          >
            <CloudOff size={14} strokeWidth={2} aria-hidden="true" />
            Sin conexión. Son los últimos datos guardados.
          </div>
        )}
        {/* Indicador de pull-to-refresh (solo aparece al tirar o refrescar). */}
        {(pull > 0 || refreshing) && (
          <div
            role="status"
            aria-label="Actualizando datos"
            className="flex justify-center overflow-hidden lg:hidden"
            style={{ height: refreshing ? 44 : pull * 0.4 }}
          >
            <RefreshCw
              size={18}
              strokeWidth={2}
              className={`mt-3 text-brick ${refreshing ? "animate-spin" : ""}`}
              style={refreshing ? undefined : { transform: `rotate(${pull * 2.5}deg)`, opacity: Math.min(pull / 72, 1) }}
              aria-hidden="true"
            />
          </div>
        )}
        {/* pb: el último ítem tiene que poder quedar por encima de la barra. */}
        <main id="contenido" className="mx-auto max-w-lg p-4 pb-[calc(max(0.875rem,env(safe-area-inset-bottom))+6rem)] lg:max-w-5xl lg:p-8 lg:pb-28">
          {/* key por ruta: cada cambio de tab remonta el contenido y dispara
              las animaciones de entrada de la página. */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.fast, ease: EASE_SMOOTH_OUT }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {addButton("fixed bottom-8 right-8 z-(--z-nav) hidden lg:flex")}

      {/* Barra flotante (mobile), con el + al lado: así nunca tapa un monto. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-(--z-nav) flex justify-center gap-2 bg-linear-to-t from-canvas from-35% to-transparent px-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-8 lg:hidden">
        <nav
          aria-label="Navegación inferior"
          className="pointer-events-auto flex min-w-0 max-w-md flex-1 rounded-[1.875rem] bg-surface p-1.5 soft-float"
        >
          {TABS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `relative flex h-12 min-w-0 flex-auto cursor-pointer flex-col items-center justify-center rounded-3xl px-1 text-meta font-semibold leading-none tracking-[-0.01em] transition-colors focus-ring-inset ${
                  isActive ? "text-brick-ink" : "text-ink-3 hover:text-ink"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* layoutId: el fondo se desliza de una sección a la otra. */}
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={SPRING_SLIDE}
                      className="absolute inset-0 rounded-3xl bg-brick-bg"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative">
                    <Icon size={21} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
                    {to === "/movimientos" && confirmCount > 0 && (
                      <CountBadge
                        count={confirmCount}
                        size="sm"
                        className="absolute -right-3 -top-1.5"
                        aria-label={`${confirmCount} por confirmar`}
                      />
                    )}
                  </span>
                  {/* En pantallas muy angostas los cuatro nombres no entran a
                      12px: queda visible el de la sección actual. */}
                  <span className={`relative mt-1 ${isActive ? "" : "max-[22.4rem]:sr-only"}`}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        {addButton("pointer-events-auto flex")}
      </div>

      {adding && <AddMovementDialog editing={null} onClose={() => setAdding(false)} />}
    </div>
    </PersonProvider>
  );
}
