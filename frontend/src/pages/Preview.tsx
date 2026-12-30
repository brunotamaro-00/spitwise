import { CalendarDays } from "lucide-react";
import { useState } from "react";

import BandBadge from "@/components/BandBadge";
import DeltaBadge from "@/components/DeltaBadge";
import CategoryIcon from "@/components/CategoryIcon";
import MovementRow from "@/components/MovementRow";
import Badge, { CountBadge } from "@/components/ui/Badge";
import { PageTitle, Wordmark } from "@/components/ui/Brand";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import { Field, Input, Select } from "@/components/ui/Field";
import Hero, { HeroSegments, HeroStats } from "@/components/ui/Hero";
import Llama, { ListEnd } from "@/components/ui/Llama";
import SectionHeader from "@/components/ui/SectionHeader";
import Segmented from "@/components/ui/Segmented";
import Skeleton from "@/components/ui/Skeleton";
import Switch from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { CATEGORY_META } from "@/lib/chartTheme";
import type { Category, Movement } from "@/types";

const MV: Movement = {
  id: 1, type: "expense", amount: "45.00", currency: "GBP", amount_usd: "57.15",
  fx_rate: "1.27", fx_source: "frankfurter", paid_by: 1, split: "shared",
  description: "", category_id: 2, stop_slug: "londres", city_name: "Londres",
  payment_date: null, status: "confirmed", cashback_kind: null, cashback_value: null,
  created_at: "2026-08-06T12:00:00Z",
};
const ROWS: [string, Partial<Movement>][] = [
  ["Cena", {}],
  ["Alojamiento con un nombre largo que ocupa dos renglones enteros (2/2)", { status: "pending" }],
  ["Entrada al museo", { status: "awaiting", split: "payer_only" }],
  ["Taxi con tasa aproximada", { fx_source: "fallback" }],
  ["Vista personal", { cashback_kind: "pct", cashback_value: "5" }],
  ["Pago", { type: "settlement", city_name: null, currency: "USD" }],
];

/** Kitchen-sink dev-only (`/preview`): cada primitivo con TODOS sus estados.
 *  Es la herramienta de verificación visual del sistema — todo primitivo nuevo
 *  se agrega acá en el mismo commit que lo crea (ver .interface-design/system.md).
 *  No se registra en producción: la ruta solo existe bajo import.meta.env.DEV. */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function Preview() {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [split, setSplit] = useState("shared");
  const [onlyMine, setOnlyMine] = useState(true);

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-8 p-4 pb-24 lg:max-w-3xl">
      <PageTitle>Preview</PageTitle>

      <Section title="Marca">
        <Card className="flex flex-col items-start gap-3 p-5">
          <Wordmark className="text-wordmark" />
          <span className="espresso-panel rounded-xl px-4 py-2">
            <Wordmark tone="dark" className="text-wordmark" />
          </span>
        </Card>
      </Section>

      <Section title="Button — variantes × estados">
        <Card className="flex flex-col gap-3 p-5">
          {(["primary", "secondary", "ghost", "danger"] as const).map((v) => (
            <div key={v} className="flex flex-wrap items-center gap-2">
              <Button variant={v}>{v}</Button>
              <Button variant={v} size="sm">sm</Button>
              <Button variant={v} disabled>disabled</Button>
              <Button variant={v} loading loadingLabel="Guardando…">Guardar</Button>
            </div>
          ))}
        </Card>
      </Section>

      <Section title="Badge — tonos × tamaños">
        <Card className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>neutral</Badge>
            <Badge tone="teal">teal</Badge>
            <Badge tone="amber">amber</Badge>
            <Badge tone="brick">brick</Badge>
            <Badge tone="amber" size="sm">Por confirmar</Badge>
            <Badge tone="teal" size="sm">CB 5%</Badge>
            <Badge tone="brick" size="sm">Hoy</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <BandBadge position="under" min="40" max="60" value="30" />
            <BandBadge position="in" min="40" max="60" value="45" />
            <BandBadge position="over" min="40" max="60" value="128" />
            <DeltaBadge pct={40} />
            <DeltaBadge pct={-22} compact />
            <DeltaBadge pct={4} />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <CountBadge count={4} aria-label="4 por confirmar" />
            <CountBadge count={12} size="sm" aria-label="12 por confirmar" />
            <CountBadge count={3} tone="brick" size="sm" aria-label="3 filtros activos" />
          </div>
        </Card>
      </Section>

      <Section title="SectionHeader — variantes">
        <Card className="flex flex-col gap-4 p-5">
          <SectionHeader>Título simple</SectionHeader>
          <SectionHeader hint="por persona">Con hint</SectionHeader>
          <SectionHeader action={<Button variant="ghost" size="sm">Ver todos</Button>}>
            Con acción
          </SectionHeader>
        </Card>
      </Section>

      <Section title="CategoryIcon y filas de movimiento">
        <Card className="flex flex-wrap gap-2 p-5">
          {Object.keys(CATEGORY_META).map((n) => <CategoryIcon key={n} name={n} />)}
          <CategoryIcon />
          <CategoryIcon settlement />
        </Card>
        <div className="list-surface">
          {ROWS.map(([label, patch]) => (
            <MovementRow key={label} mv={{ ...MV, description: label, ...patch }} myId={1} readOnly
              preferShare={label.startsWith("Vista personal")} category={{ id: 2, name: "Comida" } as Category} />
          ))}
        </div>
      </Section>

      <Section title="Llama y fin de lista">
        <Card className="flex items-end justify-around p-5">
          <Llama />
          <ListEnd />
        </Card>
      </Section>

      <Section title="Hero — normal / loading">
        <Hero eyebrow="Tu gasto en todo el viaje">
          <p className="mt-2 font-display text-6xl leading-none tracking-display font-tabular">
            USD 9.447
          </p>
          <p className="mt-3 text-sm text-white/85">207 movimientos</p>
          <div className="mt-5">
            <HeroSegments label="Dormir y vivir" segments={[
              { key: "a", weight: 48, className: "bg-white" },
              { key: "b", weight: 72, className: "bg-brick-soft" },
            ]} />
          </div>
          <HeroStats items={[
            { label: "Por día", Icon: CalendarDays, unit: "USD", value: "120" },
            { label: "Dormir", dot: "bg-white", unit: "USD", value: "48" },
            { label: "Vivir", dot: "bg-brick-soft", unit: "USD", value: "72" },
          ]} />
        </Hero>
        <Hero eyebrow="Cargando" loading>
          <span />
        </Hero>
      </Section>

      <Section title="Formulario">
        <Card className="flex flex-col gap-4 p-5">
          <Field label="Descripción" hint="opcional">
            <Input placeholder="Cena en el mercado" />
          </Field>
          <Field label="Con error"><Input aria-invalid defaultValue="0" /></Field>
          <Field label="Categoría">
            <Select defaultValue="comida">
              <option value="comida">Comida</option>
              <option value="transporte">Transporte</option>
            </Select>
          </Field>
        </Card>
      </Section>

      <Section title="Controles — Segmented / Switch">
        <Card className="flex flex-col gap-4 p-5">
          <Segmented
            options={[
              { value: "shared", label: "Compartido" },
              { value: "payer_only", label: "Solo pagador" },
              { value: "other_only", label: "Solo del otro" },
            ]}
            value={split}
            onChange={setSplit}
          />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Solo lo que te toca</span>
            <Switch checked={onlyMine} onChange={setOnlyMine} label="Solo lo que te toca" />
          </div>
        </Card>
      </Section>

      <Section title="Feedback">
        <Card className="flex flex-wrap items-center gap-2 p-5">
          <Button variant="secondary" size="sm" onClick={() => toast("success", "Gasto guardado")}>
            Toast éxito
          </Button>
          <Button variant="secondary" size="sm" onClick={() => toast("error", "No se pudo confirmar. Probá de nuevo.")}>
            Toast error
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirming(true)}>
            ConfirmDialog
          </Button>
        </Card>
      </Section>

      <Section title="Loading / vacío / error">
        <Card className="flex flex-col gap-3 p-5">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </Card>
        <Card>
          <EmptyState
            title="Nada por acá"
            description="Cuando cargues un gasto lo vas a ver en esta lista."
            action={<Button size="sm">Agregar gasto</Button>}
          />
        </Card>
        <ErrorState onRetry={() => toast("success", "Reintentado")} />
      </Section>

      {confirming && (
        <ConfirmDialog
          title="¿Borrar el gasto?"
          message="Esta acción no se puede deshacer."
          onConfirm={() => setConfirming(false)}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  );
}
