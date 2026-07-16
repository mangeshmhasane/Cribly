import Link from "next/link";
import { formatDate, formatInr } from "@/lib/format";

type LeadDetailViewProps = {
  lead: {
    id: string;
    type: string;
    status: string;
    sourcePage: string;
    sourcePath: string | null;
    name: string;
    phone: string;
    email: string | null;
    preferredLocality: string | null;
    budgetMinNumber: number | null;
    budgetMaxNumber: number | null;
    gender: string | null;
    sharingType: string | null;
    moveInDate: Date | null;
    message: string | null;
    inquiryDetails: unknown;
    createdAt: Date;
    updatedAt: Date;
    assignedAdmin?: {
      name: string | null;
      email: string;
    } | null;
    property: {
      title: string;
      slug: string;
      locality: string;
      city: string;
      minPriceNumber: number | null;
      status: string;
    } | null;
    notes: Array<{
      id: string;
      authorType: string;
      note: string;
      createdAt: Date;
      owner: {
        displayName: string | null;
        businessName: string | null;
        contactName: string | null;
      } | null;
      adminUser: {
        name: string | null;
        email: string;
      } | null;
    }>;
    visitBookings: Array<{
      id: string;
      preferredAt: Date | null;
      status: string;
      notes: string | null;
      createdAt: Date;
    }>;
  };
  statusLabel: string;
  typeLabel: string;
  ownerName?: string;
  showWhatsAppAction?: boolean;
};

function formatBudget(min: number | null, max: number | null) {
  if (min !== null && max !== null) {
    return `${formatInr(min)} - ${formatInr(max)}`;
  }

  if (min !== null) {
    return `${formatInr(min)}+`;
  }

  if (max !== null) {
    return `Up to ${formatInr(max)}`;
  }

  return "Not specified";
}

function getAuthorName(note: LeadDetailViewProps["lead"]["notes"][number]) {
  if (note.authorType === "ADMIN") {
    return note.adminUser?.name ?? note.adminUser?.email ?? "Admin";
  }

  if (note.authorType === "OWNER") {
    return note.owner?.businessName ?? note.owner?.displayName ?? note.owner?.contactName ?? "Owner";
  }

  return "User";
}

function renderInquiryDetails(value: unknown) {
  if (!value || typeof value !== "object") {
    return null;
  }

  return Object.entries(value as Record<string, unknown>)
    .filter(([, detail]) => detail !== null && detail !== undefined && String(detail).length > 0)
    .map(([key, detail]) => (
      <p key={key}>
        <span className="font-medium text-foreground">{key.replaceAll("_", " ")}:</span>{" "}
        {String(detail)}
      </p>
    ));
}

export function LeadDetailView({
  lead,
  statusLabel,
  typeLabel,
  ownerName,
  showWhatsAppAction = true,
}: LeadDetailViewProps) {
  const trackingCode = `CRB-${lead.id.slice(-6).toUpperCase()}`;
  const inquiryDetails = renderInquiryDetails(lead.inquiryDetails);

  return (
    <div className="grid gap-6">
      <section className="grid gap-4 rounded-lg border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                {typeLabel}
              </span>
              <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-xs font-medium text-orange-700">
                {statusLabel}
              </span>
              <span className="rounded-md border px-2 py-1 text-xs font-medium text-muted-foreground">
                {trackingCode}
              </span>
            </div>
            <h1 className="text-3xl font-semibold">{lead.name}</h1>
            <p className="text-sm text-muted-foreground">
              Submitted {formatDate(lead.createdAt)} from {lead.sourcePage.replaceAll("_", " ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`tel:${lead.phone}`}
              className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Call
            </a>
            {showWhatsAppAction ? (
              <a
                href={`https://wa.me/91${lead.phone}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
              >
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Phone</p>
          <p className="mt-1 font-semibold">{lead.phone}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Email</p>
          <p className="mt-1 font-semibold">{lead.email ?? "Not listed"}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Budget</p>
          <p className="mt-1 font-semibold">
            {formatBudget(lead.budgetMinNumber, lead.budgetMaxNumber)}
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-6">
          <div className="grid gap-3 rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">Request details</h2>
            <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              <p>
                <span className="font-medium text-foreground">Preferred locality:</span>{" "}
                {lead.preferredLocality ?? lead.property?.locality ?? "Not specified"}
              </p>
              <p>
                <span className="font-medium text-foreground">Move-in:</span>{" "}
                {lead.moveInDate ? formatDate(lead.moveInDate) : "Not specified"}
              </p>
              <p>
                <span className="font-medium text-foreground">Sharing:</span>{" "}
                {lead.sharingType?.replaceAll("_", " ") ?? "Not specified"}
              </p>
              <p>
                <span className="font-medium text-foreground">Gender:</span>{" "}
                {lead.gender?.replaceAll("_", " ") ?? "Not specified"}
              </p>
              {ownerName ? (
                <p>
                  <span className="font-medium text-foreground">Owner:</span> {ownerName}
                </p>
              ) : null}
              <p>
                <span className="font-medium text-foreground">Assigned admin:</span>{" "}
                {lead.assignedAdmin?.name ?? lead.assignedAdmin?.email ?? "Unassigned"}
              </p>
            </div>
            {lead.message ? (
              <p className="rounded-md bg-muted p-3 text-sm leading-6 text-muted-foreground">
                {lead.message}
              </p>
            ) : null}
            {inquiryDetails && inquiryDetails.length > 0 ? (
              <div className="grid gap-2 rounded-md border p-3 text-sm text-muted-foreground">
                {inquiryDetails}
              </div>
            ) : null}
          </div>

          <div className="grid gap-3 rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">Timeline</h2>
            <div className="grid gap-3">
              <div className="rounded-md border p-3">
                <p className="font-medium">Request submitted</p>
                <p className="mt-1 text-sm text-muted-foreground">{formatDate(lead.createdAt)}</p>
              </div>
              <div className="rounded-md border p-3">
                <p className="font-medium">Current status: {statusLabel}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Updated {formatDate(lead.updatedAt)}
                </p>
              </div>
              {lead.notes.map((note) => (
                <div key={note.id} className="rounded-md border p-3">
                  <p className="font-medium">{getAuthorName(note)} added a note</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{note.note}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatDate(note.createdAt)}</p>
                </div>
              ))}
              {lead.visitBookings.map((visit) => (
                <div key={visit.id} className="rounded-md border p-3">
                  <p className="font-medium">Visit {visit.status.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {visit.preferredAt ? formatDate(visit.preferredAt) : "Date not set"}
                  </p>
                  {visit.notes ? (
                    <p className="mt-1 text-sm text-muted-foreground">{visit.notes}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="grid gap-4 lg:content-start">
          <div className="grid gap-3 rounded-lg border bg-card p-4">
            <h2 className="text-lg font-semibold">Related property</h2>
            {lead.property ? (
              <div className="grid gap-2">
                <p className="font-medium">{lead.property.title}</p>
                <p className="text-sm text-muted-foreground">
                  {lead.property.locality}, {lead.property.city}
                </p>
                <p className="text-sm text-muted-foreground">
                  Starting rent:{" "}
                  {lead.property.minPriceNumber !== null
                    ? formatInr(lead.property.minPriceNumber)
                    : "Not listed"}
                </p>
                <Link
                  href={`/pgs/${lead.property.slug}`}
                  className="inline-flex h-9 w-fit items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
                >
                  Public page
                </Link>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                This lead is not linked to a specific property.
              </p>
            )}
          </div>
        </aside>
      </section>
    </div>
  );
}
