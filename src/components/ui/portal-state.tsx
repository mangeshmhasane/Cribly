import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Lock, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type PortalStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ title, description, action, className }: PortalStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border bg-card px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mb-4 rounded-full bg-blue-50 p-3 text-blue-600">
        <Search className="size-6" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? (
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title, description, action, className }: PortalStateProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-red-200 bg-red-50 px-6 py-5 text-red-950",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-5 text-red-600" aria-hidden="true" />
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description ? <p className="mt-1 text-sm leading-6 text-red-800">{description}</p> : null}
          {action ? <div className="mt-4">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function PermissionDenied({ title, description, action, className }: PortalStateProps) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-card px-6 py-6 text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-amber-50 p-2 text-amber-600">
          <Lock className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
          {action ? <div className="mt-4">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function LoadingSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-3 rounded-lg border bg-card p-4", className)} aria-busy="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />
      ))}
    </div>
  );
}

type StatusBadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "premium";

const statusBadgeClasses: Record<StatusBadgeTone, string> = {
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  danger: "border-red-200 bg-red-50 text-red-700",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  premium: "border-purple-200 bg-purple-50 text-purple-700",
};

export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusBadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold",
        statusBadgeClasses[tone],
        className,
      )}
    >
      {tone === "success" ? <CheckCircle2 className="size-3.5" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
