import { PersonButton } from "@/components/PersonSwitcher";
import { PageTitle, Wordmark } from "@/components/ui/Brand";

/** Encabezado de cada página: título, acciones propias y quién sos, en una sola
 *  línea. En desktop el avatar ya vive en el sidebar.
 *
 *  `brand` es para el Dashboard: en el celular es la puerta de entrada, así que
 *  muestra el logo. El título queda para lectores de pantalla y desktop. */
export default function PageHeader({ title, brand = false, children }: {
  title: string;
  brand?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex min-h-11 items-center gap-1">
      {brand && (
        <span className="flex items-center gap-2.5 lg:hidden" aria-hidden="true">
          <img src="/brand/mark-tile-192.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
          <Wordmark className="text-wordmark" />
        </span>
      )}
      <PageTitle className={brand ? "sr-only lg:not-sr-only" : undefined}>{title}</PageTitle>
      <div className="-mr-1 ml-auto flex items-center gap-1">
        {children}
        <PersonButton className="lg:hidden" />
      </div>
    </header>
  );
}
