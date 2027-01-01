import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import PageHeader from "@/components/PageHeader";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import { t } from "@/i18n";

/** Catch-all para URLs desconocidas: mantiene el chrome (nav) y ofrece volver. */
export default function NotFound() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t.notFound.title} />
      <Card className="animate-rise-in stagger-1">
        <EmptyState
          title={t.notFound.heading}
          description={t.notFound.description}
        />
        <div className="flex justify-center pb-8">
          <Link
            to="/"
            className="flex items-center gap-1 rounded-lg text-sm font-semibold text-brick transition-colors hover:text-brick-hover focus-ring"
          >
            {t.notFound.back}
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </Card>
    </div>
  );
}
