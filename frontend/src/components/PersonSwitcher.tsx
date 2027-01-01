import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";

import { lastPerson, logout, rememberPerson, switchUser } from "@/api/auth";
import { listUsers } from "@/api/users";
import LanguageSwitch from "@/components/LanguageSwitch";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { t } from "@/i18n";
import { cn } from "@/lib/cn";
import { capitalize } from "@/lib/format";
import { usePublicConfig } from "@/lib/useConfig";
import { useMe } from "@/lib/useMe";

const OpenPerson = createContext<() => void>(() => {});

/**
 * Quién sos, decidido adentro de la app — el login solo abre la puerta.
 *
 * Acá la persona NO es una preferencia de vista como en Andiamo: viaja en el
 * `sub` del JWT y define `paid_by`, el balance y `/auth/me`. Por eso cambiarla
 * pide un token nuevo (`POST /auth/switch`) y termina en un reload completo: el
 * `PersistQueryClient` se monta con un buster derivado del JWT, así que remontar
 * es la única forma de no arrastrar la caché de la otra persona.
 *
 * Se auto-abre una vez por dispositivo cuando todavía no hay a quién recordar
 * (`spitwise_last_person`), que es exactamente el primer login de alguien real.
 * Espera a saber si es la demo: la config llega después de montar, y decidirlo
 * antes le preguntaba "¿Quién sos?" a todo el que entraba a la demo.
 * En la demo nunca: quien llega desde el CV entra como Bruno y no le
 * preguntamos nada — pero el switcher sigue a mano, que el split por persona es
 * de lo que hay para mostrar.
 *
 * El diálogo vive una sola vez en el `Layout` y los avatares (`PersonButton`:
 * encabezado de cada página y sidebar) solo lo abren. Con el diálogo adentro de
 * cada avatar, el prompt inicial se abría dos veces, uno encima del otro.
 */
export default function PersonProvider({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe();
  const config = usePublicConfig();
  // Si hay a quién recordar se mira una sola vez, al montar: si se recalculara,
  // `switchUser` (que escribe la clave) cerraría el diálogo a mitad de la mutación.
  const [firstTime, setFirstTime] = useState(() => lastPerson() === "");
  const prompting = firstTime && config?.demo === false;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const { data: users = [] } = useQuery({ queryKey: ["users"], queryFn: listUsers });

  const showing = open || prompting;
  const show = useCallback(() => setOpen(true), []);

  function close() {
    setFirstTime(false);
    setOpen(false);
    setErr(null);
  }

  function choose(username: string) {
    if (username === me?.username) {
      // Ya sos esa persona: no hace falta token nuevo ni reload. Pero sí hay que
      // recordarlo, o el prompt del primer login volvería a aparecer mañana.
      rememberPerson(username);
      close();
      return;
    }
    setErr(null);
    setBusy(username);
    void switchUser(username)
      .then(() => { window.location.assign("/"); })
      .catch(() => {
        setErr(t.person.switchFailed);
        setBusy(null);
      });
  }

  return (
    <OpenPerson.Provider value={show}>
      {children}

      {showing && (
        <Modal title={t.person.title} onClose={close} locked={busy !== null} size="sm">
          <p className="mb-4 text-sm leading-snug text-ink-2">
            {t.person.intro}
          </p>

          {err ? (
            <p role="alert" className="mb-3 rounded-xl bg-danger-bg px-3 py-2 text-sm font-semibold text-danger">
              {err}
            </p>
          ) : null}

          <div className="space-y-2">
            {users.map((u, i) => {
              const active = u.username === me?.username;
              return (
                <button
                  key={u.id}
                  type="button"
                  autoFocus={i === 0}
                  disabled={busy !== null}
                  onClick={() => { choose(u.username); }}
                  className={`flex w-full min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl px-3 text-left transition-colors disabled:opacity-55 focus-ring ${
                    active ? "bg-brick-bg text-brick-ink" : "bg-surface-2 text-ink hover:bg-border"
                  }`}
                >
                  <Initial name={u.username} className="bg-surface" />
                  <span className="flex-1 text-base font-bold">{capitalize(u.username)}</span>
                  {busy === u.username ? (
                    <span className="text-meta font-semibold text-ink-3">{t.person.entering}</span>
                  ) : active ? (
                    <span className="text-meta font-semibold text-brick-ink">{t.person.you}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* En el prompt del primer ingreso no va: recién estás entrando. */}
          {!prompting && (
            <div className="mt-3 flex flex-col gap-1">
              <LanguageSwitch className="min-h-[50px] w-full text-base" disabled={busy !== null} />
              <Button
                variant="ghost"
                disabled={busy !== null}
                className="w-full"
                onClick={() => { void logout().then(() => { window.location.assign("/login"); }); }}
              >
                <LogOut size={18} strokeWidth={2} aria-hidden="true" />
                {t.person.logout}
              </Button>
            </div>
          )}
        </Modal>
      )}
    </OpenPerson.Provider>
  );
}

function Initial({ name, className }: { name: string | undefined; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-bold text-ink-2",
        className,
      )}
    >
      {name ? capitalize(name).slice(0, 1) : ""}
    </span>
  );
}

/** Avatar que abre el selector de persona. `withName` lo usa el sidebar. */
export function PersonButton({ withName = false, className }: { withName?: boolean; className?: string }) {
  const open = useContext(OpenPerson);
  const { data: me } = useMe();
  return (
    <button
      type="button"
      onClick={open}
      aria-haspopup="dialog"
      aria-label={t.person.button(me ? capitalize(me.username) : t.person.guest)}
      className={cn(
        "flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 rounded-full transition-opacity hover:opacity-75 focus-ring",
        className,
      )}
    >
      <Initial name={me?.username} className={withName ? "bg-surface-2" : "soft-card"} />
      {withName && me && <span className="text-sm font-semibold text-ink-2">{capitalize(me.username)}</span>}
    </button>
  );
}
