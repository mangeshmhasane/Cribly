import Link from "next/link";
import {
  CalendarDays,
  Eye,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  UserRound,
} from "lucide-react";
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

function getStatusClass(status: string) {
  if (status === "NEW") {
    return "bg-blue-50 text-blue-700";
  }

  if (status === "CONTACTED" || status === "BOOKED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "VISIT_SCHEDULED") {
    return "bg-purple-50 text-purple-700";
  }

  if (status === "LOST" || status === "SPAM") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-secondary text-secondary-foreground";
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

function LeadActionButtons({ lead }: { lead: OwnerLeadListItem }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`tel:${lead.phone}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90"
        aria-label={`Call ${lead.name}`}
        title="Call"
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
      </a>
      <a
        href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border hover:bg-accent"
        aria-label={`WhatsApp ${lead.name}`}
        title="WhatsApp"
      >
        <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
      </a>
      <Link
        href={`/owner/leads/${lead.id}`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md border hover:bg-accent"
        aria-label={`Open details for ${lead.name}`}
        title="Details"
      >
        <Eye className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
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
    <>
      <div className="hidden overflow-hidden rounded-lg border bg-card shadow-sm xl:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[24%]" />
            <col className="w-[16%]" />
            <col className="w-[18%]" />
            <col className="w-[18%]" />
          </colgroup>
          <thead className="bg-muted text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Lead</th>
              <th className="px-4 py-3 font-medium">Requirement</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Last note</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => {
              const latestNote = lead.notes[0];

              return (
                <tr key={lead.id} className="border-t align-top">
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                        <UserRound className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{lead.name}</p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusClass(
                            lead.status,
                          )}`}
                        >
                          {getStatusLabel(lead.status)}
                        </span>
                        <p className="mt-2 flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                          <span className="truncate">{lead.phone}</span>
                        </p>
                        {lead.email ? (
                          <p className="mt-1 flex items-center gap-2 text-muted-foreground">
                            <Mail className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                            <span className="truncate">{lead.email}</span>
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {lead.property
                            ? `${lead.property.title}, ${lead.property.locality}`
                            : lead.preferredLocality ?? "Preferred area not specified"}
                        </span>
                        <span className="block truncate text-muted-foreground">
                          {lead.property?.city ?? lead.preferredLocality ?? "Not specified"}
                        </span>
                      </span>
                    </p>
                    <p className="mt-2 text-muted-foreground">
                      Sharing: {getSharingTypeLabel(lead.sharingType)}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {lead.moveInDate ? formatDate(lead.moveInDate) : "Move-in not specified"}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium">{getLeadTypeLabel(lead.type)}</p>
                    <p className="mt-1 text-muted-foreground">Created {formatDate(lead.createdAt)}</p>
                    {lead.message ? (
                      <p className="mt-2 line-clamp-2 rounded-md bg-muted p-2 text-xs text-muted-foreground">
                        {lead.message}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-4">
                    <p className="line-clamp-4 rounded-md border bg-background p-3 text-muted-foreground">
                      {latestNote?.note ?? "No internal note yet."}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <div className="grid gap-3">
                      <LeadActionButtons lead={lead} />
                      <OwnerLeadStatusForm
                        leadId={lead.id}
                        currentStatus={lead.status}
                        compact
                        showNote={false}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {leads.map((lead) => {
          const latestNote = lead.notes[0];

          return (
            <article key={lead.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="grid gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="line-clamp-1 text-lg font-semibold">{lead.name}</h2>
                    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      {lead.phone}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${getStatusClass(lead.status)}`}>
                    {getStatusLabel(lead.status)}
                  </span>
                </div>

                <div className="grid gap-2 rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="flex gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground">
                        {lead.property
                          ? `${lead.property.title}, ${lead.property.locality}`
                          : lead.preferredLocality ?? "Preferred area not specified"}
                      </span>
                      <span className="text-muted-foreground">
                        {lead.property?.city ?? lead.preferredLocality ?? "Not specified"}
                      </span>
                    </span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <span>
                      <span className="block font-medium text-foreground">Source</span>
                      {getLeadTypeLabel(lead.type)}
                    </span>
                    <span>
                      <span className="block font-medium text-foreground">Move-in</span>
                      {lead.moveInDate ? formatDate(lead.moveInDate) : "Not specified"}
                    </span>
                  </div>
                </div>

                <p className="line-clamp-3 rounded-lg border bg-background p-3 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Last note: </span>
                  {latestNote?.note ?? "No internal note yet."}
                </p>
              </div>

              <div className="grid gap-3 border-t bg-slate-50 p-3">
                <LeadActionButtons lead={lead} />
                <OwnerLeadStatusForm
                  leadId={lead.id}
                  currentStatus={lead.status}
                  compact
                  showNote={false}
                />
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden gap-4 md:grid xl:hidden">
        {leads.map((lead) => {
          const latestNote = lead.notes[0];

          return (
            <article key={lead.id} className="grid gap-4 rounded-lg border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{lead.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{lead.phone}</p>
                </div>
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusClass(lead.status)}`}>
                  {getStatusLabel(lead.status)}
                </span>
              </div>
              <div className="grid gap-2 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Requirement:</span>{" "}
                  {lead.property
                    ? `${lead.property.title}, ${lead.property.locality}`
                    : lead.preferredLocality ?? "Preferred area not specified"}
                </p>
                <p>
                  <span className="font-medium text-foreground">Source:</span>{" "}
                  {getLeadTypeLabel(lead.type)}
                </p>
                <p>
                  <span className="font-medium text-foreground">Last note:</span>{" "}
                  {latestNote?.note ?? "No internal note yet."}
                </p>
              </div>
              <div className="grid gap-3">
                <LeadActionButtons lead={lead} />
                <OwnerLeadStatusForm
                  leadId={lead.id}
                  currentStatus={lead.status}
                  compact
                  showNote={false}
                />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
