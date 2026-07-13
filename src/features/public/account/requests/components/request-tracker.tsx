import Link from "next/link";
import { ArrowRight, Clock3, MapPin } from "lucide-react";
import { formatDate, formatInr } from "@/lib/format";
import { sharingTypeLabels } from "@/features/public/pgs/search-params";
import type { UserRequestItem } from "../queries";
import { getUserRequestStatusView, requestTypeLabels } from "../request-status";

type RequestTrackerProps = {
  requests: UserRequestItem[];
};

function formatBudget(request: UserRequestItem) {
  if (request.budgetMin !== null && request.budgetMax !== null) {
    return `${formatInr(request.budgetMin)} - ${formatInr(request.budgetMax)}`;
  }

  if (request.budgetMin !== null) {
    return `${formatInr(request.budgetMin)}+`;
  }

  if (request.budgetMax !== null) {
    return `Up to ${formatInr(request.budgetMax)}`;
  }

  return "Not specified";
}

function getRequestLocation(request: UserRequestItem) {
  if (request.property) {
    return `${request.property.locality}, ${request.property.city}`;
  }

  return request.preferredLocality || "Location not specified";
}

function getStatusClass(tone: "info" | "success" | "closed") {
  if (tone === "success") {
    return "border-green-200 bg-green-50 text-green-700";
  }

  if (tone === "closed") {
    return "border-muted bg-muted text-muted-foreground";
  }

  return "border-orange-200 bg-orange-50 text-orange-700";
}

function getTrackingCode(id: string) {
  return `PGF-${id.slice(-6).toUpperCase()}`;
}

export function RequestTracker({ requests }: RequestTrackerProps) {
  if (requests.length === 0) {
    return (
      <div className="grid gap-4 rounded-lg border bg-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 text-orange-700">
          <Clock3 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">No requests yet</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Your PG inquiries and help requests will appear here after submission.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/pgs"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Browse PGs
          </Link>
          <Link
            href="/request-pg"
            className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
          >
            Request help
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {requests.map((request) => {
        const status = getUserRequestStatusView(request.status);
        const requestHref = request.property ? `/pgs/${request.property.slug}` : request.sourcePath;

        return (
          <article key={request.id} className="grid gap-4 rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                    {requestTypeLabels[request.type]}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-1 text-xs font-medium ${getStatusClass(
                      status.tone,
                    )}`}
                  >
                    {status.label}
                  </span>
                  <span className="rounded-md border px-2 py-1 text-xs font-medium text-muted-foreground">
                    ID {getTrackingCode(request.id)}
                  </span>
                </div>
                <h2 className="text-xl font-semibold">
                  {request.property?.title ?? "PG finding request"}
                </h2>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {getRequestLocation(request)}
                </p>
              </div>

              <div className="text-sm text-muted-foreground">
                Submitted {formatDate(request.createdAt)}
              </div>
            </div>

            <div className="grid gap-2">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${status.progress}%` }}
                />
              </div>
              <p className="text-sm text-muted-foreground">{status.description}</p>
            </div>

            <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-3">
              <p>
                <span className="font-medium text-foreground">Budget:</span>{" "}
                {formatBudget(request)}
              </p>
              <p>
                <span className="font-medium text-foreground">Sharing:</span>{" "}
                {request.sharingType ? sharingTypeLabels[request.sharingType] : "Not sure"}
              </p>
              <p>
                <span className="font-medium text-foreground">Move-in:</span>{" "}
                {request.moveInDate ? formatDate(request.moveInDate) : "Not specified"}
              </p>
            </div>

            {request.message ? (
              <p className="rounded-md bg-muted p-3 text-sm leading-6 text-muted-foreground">
                {request.message}
              </p>
            ) : null}

            {requestHref ? (
              <div>
                <Link
                  href={requestHref}
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  View related page
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
