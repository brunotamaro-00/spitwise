import { cn } from "@/lib/cn";

/** Título de sección/card. `hint` = aclaración tenue a la derecha;
 *  `action` = link/botón a la derecha (excluyentes en la práctica).
 *  `as` fija el nivel semántico real (h2 default; h3 dentro de una sección). */
export default function SectionHeader({
  as: Tag = "h2",
  hint,
  action,
  className,
  children,
}: {
  as?: "h2" | "h3";
  hint?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <Tag className="text-lg font-bold leading-snug text-ink">{children}</Tag>
      {hint && <span className="shrink-0 text-note font-medium text-ink-3">{hint}</span>}
      {action && <span className="shrink-0 self-center">{action}</span>}
    </div>
  );
}
