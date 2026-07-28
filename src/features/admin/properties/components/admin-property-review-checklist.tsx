import { CheckCircle2, CircleAlert } from "lucide-react";
import {
  buildPropertyCorrectionNote,
  getPropertyReviewChecklist,
  getPropertyReviewSummary,
} from "@/features/properties/review-checklist";
import type { AdminPropertyDetail } from "../queries";

type AdminPropertyReviewChecklistProps = {
  property: AdminPropertyDetail;
};

export function AdminPropertyReviewChecklist({
  property,
}: AdminPropertyReviewChecklistProps) {
  const items = getPropertyReviewChecklist(property);
  const summary = getPropertyReviewSummary(items);
  const correctionNote = buildPropertyCorrectionNote(items);

  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <div>
        <h2 className="text-lg font-semibold">Review checklist</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {summary.passed} of {summary.total} checks are ready. Required checks:{" "}
          {summary.requiredPassed} of {summary.requiredTotal}.
        </p>
      </div>

      <div className="grid gap-3">
        {items.map((item) => {
          const Icon = item.ok ? CheckCircle2 : CircleAlert;

          return (
            <div key={item.label} className="flex gap-3 rounded-md border p-3">
              <span
                className={
                  item.ok
                    ? "mt-0.5 text-emerald-600"
                    : "mt-0.5 text-amber-600"
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{item.label}</p>
                  <span
                    className={
                      item.severity === "required"
                        ? "rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700"
                        : "rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700"
                    }
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{item.adminHelper}</p>
                {!item.ok ? (
                  <p className="mt-1 text-sm font-medium text-slate-800">{item.ownerFix}</p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border bg-slate-50 p-3">
        <p className="text-sm font-semibold">Suggested owner correction note</p>
        <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
          {correctionNote}
        </p>
      </div>
    </section>
  );
}
