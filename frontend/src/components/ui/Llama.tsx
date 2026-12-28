import { cn } from "@/lib/cn";

/** La llama de Spitwise. Es decorativa: lo que haya que decir va en el texto de
 *  al lado. Aparece en login, vacíos, errores y al final de las listas; nunca
 *  junto a un monto. */
export default function Llama({ className }: { className?: string }) {
  return (
    <img
      src="/brand/llama.webp"
      alt=""
      width={255}
      height={360}
      draggable={false}
      className={cn("h-auto w-24 select-none", className)}
    />
  );
}

/** Cierra una lista larga: llegaste al final. */
export function ListEnd() {
  return (
    <div className="flex justify-center pt-4" aria-hidden="true">
      <Llama className="w-12 opacity-90" />
    </div>
  );
}
