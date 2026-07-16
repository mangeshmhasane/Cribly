import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { OwnerLeadListItem } from "../queries";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
  sharingTypeLabels,
} from "../lead-status";
import { OwnerLeadStatusForm } from "./owner-lead-status-form";

type OwnerLeadListProps = {
  leads: OwnerLeadListItem[];
};

function getStatusLabel(status: string) {
  return ownerLeadStatusLabels[status as keyof typeof ownerLeadStatusLabels] ?? status;
}

function getLeadTypeLabel(type: string) {
  return leadTypeLabels[type] ?? type;
}

function getSharingTypeLabel(type: string | null) {
  if (!type) {
    return "Not specified";
  }

  return sharingTypeLabels[type] ?? type;
}

function getWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

export function OwnerLeadList({ leads }: OwnerLeadListProps) {
  if (leads.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No leads found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          New inquiries for your properties will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {leads.map((lead) => {
        const latestNote = lead.notes[0];

        return (
          <article key={lead.id} className="grid gap-4 rounded-lg border bg-card p-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
              <div className="grid gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{lead.name}</h2>
                  <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                    {getStatusLabel(lead.status)}
                  </span>
                </div>

                <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
                  <p>
                    <span className="font-medium text-foreground">Phone:</span>{" "}
                    {lead.phone}
                  </p>
                  {lead.email ? (
                    <p>
                      <span className="font-medium text-foreground">Email:</span>{" "}
                      {lead.email}
                    </p>
                  ) : null}
                  <p>
                    <span className="font-medium text-foreground">Property:</span>{" "}
                    {lead.property
                      ? `${lead.property.title}, ${lead.property.locality}`
                      : "Not linked"}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Area:</span>{" "}
                    {lead.property?.city ?? lead.preferredLocality ?? "Not specified"}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Move-in:</span>{" "}
                    {lead.moveInDate ? formatDate(lead.moveInDate) : "Not specified"}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Sharing:</span>{" "}
                    {getSharingTypeLabel(lead.sharingType)}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Type:</span>{" "}
                    {getLeadTypeLabel(lead.type)}
                  </p>
                  <p>
                    <span className="font-medium text-foreground">Created:</span>{" "}
                    {formatDate(lead.createdAt)}
                  </p>
                </div>

                {lead.message ? (
                  <p className="rounded-md bg-muted p-3 text-sm leading-6 text-muted-foreground">
                    {lead.message}
                  </p>
                ) : null}

                {latestNote ? (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">Latest note:</span>{" "}
                    {latestNote.note}
                  </p>
                ) : null}
              </div>

              <OwnerLeadStatusForm leadId={lead.id} currentStatus={lead.status} />
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${lead.phone}`}
                className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Call
              </a>
              <a
                href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                WhatsApp
              </a>
              <Link
                href={`/owner/leads/${lead.id}`}
                className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
              >
                Open details
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
