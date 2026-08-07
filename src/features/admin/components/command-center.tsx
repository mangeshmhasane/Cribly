import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type CommandHeroProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
  children?: ReactNode;
};

export function CommandHero({
  eyebrow,
  title,
  description,
  actions,
  children,
}: CommandHeroProps) {
  return (
    <section className="overflow-hidden rounded-lg border bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-5 text-white shadow-sm">
      <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-start">
        <div>
          <p className="text-sm font-semibold uppercase tracking-normal text-white/65">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </section>
  );
}

type MetricCardProps = {
  label: string;
  value: string | number;
  helper?: string;
  trend?: string;
  tone?: "blue" | "emerald" | "amber" | "rose" | "purple" | "slate";
  icon: LucideIcon;
};

const metricToneClasses = {
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  rose: "bg-rose-50 text-rose-700",
  purple: "bg-purple-50 text-purple-700",
  slate: "bg-slate-100 text-slate-700",
};

const chartToneTextClasses = {
  blue: "text-blue-600",
  emerald: "text-emerald-600",
  amber: "text-amber-500",
  rose: "text-rose-500",
  purple: "text-purple-600",
  slate: "text-slate-500",
};

export function MetricCard({
  label,
  value,
  helper,
  trend,
  tone = "blue",
  icon: Icon,
}: MetricCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-normal">{value}</p>
        </div>
        <span
          className={cn(
            "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg",
            metricToneClasses[tone],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        {helper ? <span className="text-muted-foreground">{helper}</span> : <span />}
        {trend ? <span className="font-semibold text-emerald-600">{trend}</span> : null}
      </div>
    </div>
  );
}

export function SectionCard({
  id,
  title,
  description,
  action,
  children,
  className,
}: {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("rounded-lg border bg-card p-4 shadow-sm", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-normal">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function ProgressRow({
  label,
  value,
  total,
  tone = "bg-blue-600",
}: {
  label: string;
  value: number;
  total: number;
  tone?: string;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {value} / {total || 0}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function DonutMetric({
  label,
  value,
  total,
  tone = "emerald",
  helper,
}: {
  label: string;
  value: number;
  total: number;
  tone?: MetricCardProps["tone"];
  helper?: string;
}) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const colorClass = chartToneTextClasses[tone ?? "emerald"];

  return (
    <div className="grid gap-3 rounded-lg border bg-background p-4">
      <div className="flex items-center gap-4">
        <div
          className={cn("grid h-20 w-20 shrink-0 place-items-center rounded-full", colorClass)}
          style={{
            background: `conic-gradient(currentColor ${percent * 3.6}deg, hsl(var(--secondary)) 0deg)`,
          }}
        >
          <div className="grid h-14 w-14 place-items-center rounded-full bg-card text-sm font-semibold">
            {percent}%
          </div>
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{label}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {value} of {total || 0}
          </p>
          {helper ? <p className="mt-1 text-xs text-muted-foreground">{helper}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function MiniBarChart({
  items,
}: {
  items: Array<{
    label: string;
    value: number;
    tone?: string;
  }>;
}) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  return (
    <div className="grid gap-3">
      {items.map((item) => {
        const percent = Math.max(4, Math.round((item.value / maxValue) * 100));

        return (
          <div key={item.label} className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">{item.label}</span>
              <span className="text-muted-foreground">{item.value}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-secondary">
              <div
                className={cn("h-full rounded-full", item.tone ?? "bg-blue-600")}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function QuickActionCard({
  href,
  label,
  description,
  icon: Icon,
  tone = "blue",
}: {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  tone?: MetricCardProps["tone"];
}) {
  return (
    <Link
      href={href}
      className="group rounded-lg border bg-card p-4 shadow-sm transition hover:border-primary/50 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <span
          className={cn(
            "inline-flex h-11 w-11 items-center justify-center rounded-lg",
            metricToneClasses[tone ?? "blue"],
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="h-4 w-4 text-muted-foreground transition group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
      <h3 className="mt-4 font-semibold">{label}</h3>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
    </Link>
  );
}
