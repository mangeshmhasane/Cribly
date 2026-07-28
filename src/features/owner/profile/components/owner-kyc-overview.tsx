import { CheckCircle2, Clock3, FileQuestion, FileText, XCircle } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { OwnerDocumentItem } from "../queries";
import {
  ownerDocumentStatusLabels,
  ownerDocumentTypeLabels,
  ownerDocumentTypeOptions,
  requiredOwnerDocumentTypes,
} from "../document-labels";

type OwnerKycOverviewProps = {
  documents: OwnerDocumentItem[];
};

function getLatestDocumentsByType(documents: OwnerDocumentItem[]) {
  const latestByType = new Map<string, OwnerDocumentItem>();

  for (const document of documents) {
    const current = latestByType.get(document.documentType);

    if (!current || document.updatedAt > current.updatedAt) {
      latestByType.set(document.documentType, document);
    }
  }

  return latestByType;
}

function getStatusTone(status?: string) {
  if (status === "APPROVED") {
    return {
      icon: CheckCircle2,
      badge: "bg-emerald-50 text-emerald-700",
      iconClass: "text-emerald-600",
      label: "Approved",
    };
  }

  if (status === "REJECTED") {
    return {
      icon: XCircle,
      badge: "bg-rose-50 text-rose-700",
      iconClass: "text-rose-600",
      label: "Rejected",
    };
  }

  if (status === "PENDING") {
    return {
      icon: Clock3,
      badge: "bg-amber-50 text-amber-700",
      iconClass: "text-amber-600",
      label: "Pending review",
    };
  }

  return {
    icon: FileQuestion,
    badge: "bg-slate-100 text-slate-700",
    iconClass: "text-slate-500",
    label: "Not uploaded",
  };
}

export function OwnerKycOverview({ documents }: OwnerKycOverviewProps) {
  const latestByType = getLatestDocumentsByType(documents);
  const approvedRequired = requiredOwnerDocumentTypes.filter(
    (type) => latestByType.get(type)?.status === "APPROVED",
  ).length;
  const optionalTypes = ownerDocumentTypeOptions.filter(
    (type) => !requiredOwnerDocumentTypes.includes(type as (typeof requiredOwnerDocumentTypes)[number]),
  );
  const recentActivity = [...documents]
    .sort((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime())
    .slice(0, 5);

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
      <div className="grid gap-4 rounded-lg border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Verification checklist</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Submit these documents once. Replacing a document sends it back for admin review.
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            {approvedRequired}/{requiredOwnerDocumentTypes.length} required approved
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {requiredOwnerDocumentTypes.map((type) => {
            const document = latestByType.get(type);
            const tone = getStatusTone(document?.status);
            const Icon = tone.icon;

            return (
              <article key={type} className="rounded-lg border bg-background p-4">
                <div className="flex items-start gap-3">
                  <Icon className={`mt-0.5 h-5 w-5 ${tone.iconClass}`} aria-hidden="true" />
                  <div>
                    <p className="font-semibold">{ownerDocumentTypeLabels[type]}</p>
                    <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${tone.badge}`}>
                      {tone.label}
                    </span>
                    {document?.rejectionReason ? (
                      <p className="mt-2 text-xs text-rose-700">{document.rejectionReason}</p>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="grid gap-2 rounded-lg bg-slate-50 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground">Optional supporting documents</p>
          <div className="flex flex-wrap gap-2">
            {optionalTypes.map((type) => {
              const document = latestByType.get(type);
              const tone = getStatusTone(document?.status);

              return (
                <span key={type} className={`rounded-full px-3 py-1 text-xs font-semibold ${tone.badge}`}>
                  {ownerDocumentTypeLabels[type]}: {ownerDocumentStatusLabels[document?.status ?? ""] ?? "Optional"}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 rounded-lg border bg-card p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold">KYC timeline</h2>
          <p className="mt-1 text-sm text-muted-foreground">Latest document activity for this account.</p>
        </div>

        {recentActivity.length > 0 ? (
          <div className="grid gap-3">
            {recentActivity.map((document) => {
              const tone = getStatusTone(document.status);

              return (
                <div key={document.id} className="flex gap-3 rounded-md border p-3 text-sm">
                  <FileText className={`mt-0.5 h-4 w-4 ${tone.iconClass}`} aria-hidden="true" />
                  <div>
                    <p className="font-medium">
                      {ownerDocumentTypeLabels[document.documentType] ?? document.documentType}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {ownerDocumentStatusLabels[document.status] ?? document.status} on{" "}
                      {formatDate(document.updatedAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
            No KYC activity yet.
          </p>
        )}
      </div>
    </section>
  );
}
