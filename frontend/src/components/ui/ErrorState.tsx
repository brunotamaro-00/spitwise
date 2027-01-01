import { RefreshCw } from "lucide-react";

import { t } from "@/i18n";

import Button from "./Button";
import Card from "./Card";
import EmptyState from "./EmptyState";

/** Estado de error con la llama de Spitwise y reintento. El copy default cubre
 *  el caso genérico de red; pasá `title`/`description` cuando sepas qué falló
 *  — un error con causa conocida no debería sonar a "algo salió mal". */
export default function ErrorState({
  title = t.errors.title,
  description = t.errors.description,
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
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            {t.common.retry}
          </Button>
        )}
      />
    </Card>
  );
}
