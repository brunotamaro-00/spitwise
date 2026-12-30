import { ArrowUpRight, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";

import { isAuthenticated, login } from "@/api/auth";
import { Wordmark } from "@/components/ui/Brand";
import Button, { buttonClasses } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import Llama from "@/components/ui/Llama";
import { useIsDemo, usePublicConfig } from "@/lib/useConfig";

const DEFAULT_DEMO_URL = "https://demo.spitwise.lat";

export default function Login() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const config = usePublicConfig();
  const isDemo = useIsDemo();
  const demoUrl = config?.demo_url ?? DEFAULT_DEMO_URL;

  if (isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  async function enter() {
    if (!isDemo && !password) {
      setErr("Ingresá la contraseña.");
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      // Quién sos no se elige acá: `login` manda la última persona del
      // dispositivo como pista y el backend resuelve el resto (api/auth.py).
      await login(password);
      // Full reload: remonta PersistQueryClient con buster del JWT nuevo.
      window.location.assign("/");
    } catch (e) {
      const status = (e as { response?: { status?: number } }).response?.status;
      setErr(
        status === 429
          ? "Demasiados intentos. Probá de nuevo en un minuto."
          : status === 401
            ? "Contraseña incorrecta."
            : "No se pudo entrar. Probá de nuevo.",
      );
      setBusy(false);
    }
  }

  return (
    // overflow-x-hidden y no overflow-hidden: si el viewport es más bajo que el
    // contenido (barra del navegador, tipografía agrandada), preferimos scroll
    // antes que recortar la card.
    <div className="relative flex flex-1 flex-col overflow-x-hidden">
      <div className="relative mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3.5 px-5 py-4">
        <header className="animate-rise-in espresso-panel relative flex items-end justify-between overflow-hidden rounded-3xl pl-6 soft-hero">
          <div className="min-w-0 py-6">
            <p className="text-sm font-medium text-espresso-ink-2">Europa 2026</p>
            <h1 className="mt-2">
              <Wordmark tone="dark" className="text-splash" />
            </h1>
            <p className="mt-2 max-w-[22ch] text-sm text-espresso-ink-2">
              Los gastos del viaje, divididos sin drama.
            </p>
          </div>
          <Llama className="-mb-2 mt-5 w-32 shrink-0 max-[22.4rem]:w-24" />
        </header>

        {isDemo ? (
          /* En el propio deploy de demo no hay contraseña ni persona que elegir:
             una pantalla, un botón, adentro (siempre como Bruno, ver
             api/auth.py). La presentación va plegada acá y no en un modal: cada
             diálogo antes de la app es un click más para quien viene del CV. */
          <Card className="animate-rise-in stagger-2 p-5">
            <p className="text-base leading-snug text-ink-2">
              Es la misma app que usamos en el viaje, con datos inventados que se regeneran cada
              noche. Podés cargar, editar y borrar lo que quieras.
            </p>
            <Button
              className="mt-4 w-full"
              loading={busy}
              loadingLabel="Entrando…"
              onClick={() => void enter()}
            >
              Entrar a la demo
            </Button>
            <p role="alert" className="mt-3 text-sm font-semibold text-danger-ink empty:hidden">
              {err}
            </p>
            <details className="group mt-2">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-center gap-1 rounded-full text-sm font-semibold text-ink-3 transition-colors hover:text-ink-2 focus-ring [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  size={14}
                  strokeWidth={2}
                  className="transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"
                  aria-hidden="true"
                />
                Cómo está hecha
              </summary>
              <div className="flex flex-col gap-3 pt-1 text-sm leading-relaxed text-ink-2">
                <p>FastAPI, SQLAlchemy 2 async, PostgreSQL, React 19 y TanStack Query.</p>
                <p>
                  Durante el viaje los gastos se cargaban sobre todo por un bot de WhatsApp con un LLM
                  que entiende &ldquo;35 euros de cena en Viena, mitad y mitad&rdquo;. Ese canal no está en
                  la demo.
                </p>
                {config?.andiamo_url && (
                  <p>
                    Las ciudades se sincronizan en vivo desde Andiamo, mi app de itinerario. El link
                    está arriba, en la barra.
                  </p>
                )}
              </div>
            </details>
          </Card>
        ) : (
          <>
            {/* Casi todo el tráfico de spitwise.lat llega desde el CV, así que la
                demo es el único focal de la pantalla y la contraseña se pliega
                abajo. */}
            <Card className="animate-rise-in stagger-2 p-5">
              <p className="mb-1 text-lg font-bold text-ink">
                ¿Venís desde mi CV o LinkedIn?
              </p>
              <p className="text-base leading-snug text-ink-2">
                Este es el ledger real del viaje: por eso pide contraseña. La demo pública es la
                misma app, con datos de ejemplo.
              </p>

              <a
                href={demoUrl}
                rel="noopener"
                className={buttonClasses({ className: "mt-4 flex min-h-[52px] w-full" })}
              >
                Entrar a la demo
                <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
              </a>
              <p className="mt-2.5 text-center text-meta text-ink-3">
                FastAPI, SQLAlchemy 2 async, PostgreSQL y React 19
              </p>
            </Card>

            {/* El gate no compite con el CTA: vive plegado. `<details>` nativo —
                sin JS de apertura, sin estado que sincronizar. */}
            <details open={err !== null} className="group animate-rise-in stagger-3">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-center gap-1 rounded-full text-sm font-semibold text-ink-3 transition-colors hover:text-ink-2 focus-ring [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  size={14}
                  strokeWidth={2}
                  className="transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"
                  aria-hidden="true"
                />
                Soy Bruno o Katia
              </summary>

              <Card className="mt-2 p-5">
                <form
                  className="flex flex-col gap-3.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void enter();
                  }}
                >
                  <Field label="Contraseña">
                    <Input
                      type="password"
                      name="password"
                      autoComplete="current-password"
                      enterKeyHint="go"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); }}
                      aria-invalid={err !== null || undefined}
                      aria-describedby={err ? "login-error" : undefined}
                    />
                  </Field>

                  <Button type="submit" loading={busy} loadingLabel="Entrando…">
                    Entrar
                  </Button>

                  {/* Región siempre presente: si apareciera recién con el error,
                      algunos lectores de pantalla no anuncian el primero. */}
                  <p
                    id="login-error"
                    role="alert"
                    aria-live="polite"
                    className="text-sm font-semibold text-danger empty:hidden"
                  >
                    {err}
                  </p>
                </form>
              </Card>
            </details>
          </>
        )}
      </div>
    </div>
  );
}
