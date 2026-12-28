import { cn } from "@/lib/cn";

/** Superficie base: esquinas suaves y una sombra mínima, sin borde. */
export default function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl bg-surface soft-card", className)}
      {...rest}
    >
      {children}
    </div>
  );
}
