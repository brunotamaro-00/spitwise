import { RefreshCw } from "lucide-react";

import Button from "./Button";
import Card from "./Card";
import EmptyState from "./EmptyState";

/** Estado de error con la llama de Spitwise y reintento. El copy default cubre
 *  el caso genérico de red; pasá `title`/`description` cuando sepas qué falló
 *  — un error con causa conocida no debería sonar a "algo salió mal". */
export default function ErrorState({
  title = "Algo salió mal",
  description = "No pudimos cargar los datos. Revisá la conexión y probá de nuevo.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Card>
      <EmptyState
        title={title}
        description={description}
        action={onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
            Reintentar
          </Button>
        )}
      />
    </Card>
  );
}
