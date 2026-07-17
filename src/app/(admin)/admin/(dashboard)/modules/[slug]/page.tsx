import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Gauge, ListChecks, Route, Workflow } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  SectionCard,
} from "@/features/admin/components/command-center";
import {
  adminModuleDefinitions,
  getAdminModuleDefinition,
} from "@/features/admin/command-center/module-definitions";
import { getAdminCommandCenterMetrics } from "@/features/admin/command-center/queries";

type AdminModulePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return adminModuleDefinitions.map((module) => ({
    slug: module.slug,
  }));
}

function StatusBadge({ status }: { status: "Live" | "Partial" | "Planned" }) {
  const className =
    status === "Live"
      ? "bg-emerald-50 text-emerald-700"
      : status === "Partial"
        ? "bg-amber-50 text-amber-700"
        : "bg-slate-100 text-slate-700";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
      {status}
    </span>
  );
}

function SectionList({ title, items }: { title: string; items: string[] }) {
  return (
    <SectionCard title={title}>
      <div className="grid gap-2">
        {items.map((item) => (
          <div key={item} className="rounded-md border bg-background p-3 text-sm">
            {item}
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

export default async function AdminModulePage({ params }: AdminModulePageProps) {
  const { slug } = await params;
  const moduleDefinition = getAdminModuleDefinition(slug);

  if (!moduleDefinition) {
    notFound();
  }

  const metrics = await getAdminCommandCenterMetrics();

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow={moduleDefinition.eyebrow}
        title={moduleDefinition.title}
        description={moduleDefinition.description}
        actions={<StatusBadge status={moduleDefinition.mvpStatus} />}
      >
        <div className="grid gap-3 rounded-lg bg-white p-4 text-slate-950 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-md border p-3">
            <ListChecks className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Controls</p>
              <p className="text-xs text-muted-foreground">{moduleDefinition.controls.length} planned</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Route className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Queues</p>
              <p className="text-xs text-muted-foreground">{moduleDefinition.queues.length} workflows</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Workflow className="h-5 w-5 text-purple-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Next work</p>
              <p className="text-xs text-muted-foreground">{moduleDefinition.nextSteps.length} tasks</p>
            </div>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {moduleDefinition.metrics.map((metric) => (
          <MetricCard
            key={metric.key}
            label={metric.label}
            value={metrics[metric.key]}
            helper={metric.helper}
            icon={Gauge}
            tone="blue"
          />
        ))}
      </section>

      {moduleDefinition.relatedLinks.length > 0 ? (
        <section className="flex flex-wrap gap-2">
          {moduleDefinition.relatedLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {link.label}
            </Link>
          ))}
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionList title="Admin Controls" items={moduleDefinition.controls} />
        <SectionList title="Operational Queues" items={moduleDefinition.queues} />
      </div>

      <SectionList title="Next Implementation Work" items={moduleDefinition.nextSteps} />
    </div>
  );
}
