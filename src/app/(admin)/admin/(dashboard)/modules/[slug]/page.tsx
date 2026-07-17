import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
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
    <section className="grid gap-3 rounded-lg border bg-card p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="grid gap-2">
        {items.map((item) => (
          <div key={item} className="rounded-md border bg-background p-3 text-sm">
            {item}
          </div>
        ))}
      </div>
    </section>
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
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          eyebrow={moduleDefinition.eyebrow}
          title={moduleDefinition.title}
          description={moduleDefinition.description}
        />
        <StatusBadge status={moduleDefinition.mvpStatus} />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {moduleDefinition.metrics.map((metric) => (
          <div key={metric.key} className="rounded-lg border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{metric.label}</p>
            <p className="mt-2 text-3xl font-semibold">{metrics[metric.key]}</p>
            <p className="mt-1 text-xs text-muted-foreground">{metric.helper}</p>
          </div>
        ))}
      </section>

      {moduleDefinition.relatedLinks.length > 0 ? (
        <section className="flex flex-wrap gap-2">
          {moduleDefinition.relatedLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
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
