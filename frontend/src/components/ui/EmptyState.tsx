import Llama from "./Llama";

/** Estado vacío con la llama de Spitwise. `action` es la salida: un vacío
 *  causado por filtros sin forma de deshacerlos es un callejón sin salida. */
export default function EmptyState({ title, description, action }: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 pb-9 pt-8 text-center">
      <Llama />
      <p className="mt-4 text-lg font-bold text-ink">{title}</p>
      {description && <p className="mt-1 max-w-[30ch] text-entry text-ink-2">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
