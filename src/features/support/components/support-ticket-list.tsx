import Link from "next/link";
import { AlertCircle, Clock3, MessageSquareText, Paperclip, UserRoundCheck } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { SupportTicketListItem } from "@/features/support/queries";
import { getSupportSlaState } from "@/features/support/support-sla";
import {
  supportTicketCategoryLabels,
  supportTicketPriorityLabels,
  supportTicketStatusLabels,
} from "@/features/support/support-labels";

type SupportTicketListProps = {
  tickets: SupportTicketListItem[];
  baseHref: string;
};

function requesterName(ticket: SupportTicketListItem) {
  return (
    ticket.owner?.businessName ??
    ticket.owner?.displayName ??
    ticket.owner?.contactName ??
    ticket.user?.name ??
    ticket.user?.phone ??
    ticket.user?.email ??
    "Requester"
  );
}

function slaClassName(tone: string) {
  if (tone === "rose") {
    return "bg-rose-50 text-rose-700";
  }

  if (tone === "amber") {
    return "bg-amber-50 text-amber-700";
  }

  if (tone === "emerald") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (tone === "slate") {
    return "bg-slate-100 text-slate-700";
  }

  return "bg-blue-50 text-blue-700";
}

function assignedAdminName(ticket: SupportTicketListItem) {
  return ticket.assignedAdmin?.name ?? ticket.assignedAdmin?.email ?? "Unassigned";
}

export function SupportTicketList({ tickets, baseHref }: SupportTicketListProps) {
  return (
    <div className="grid gap-3">
      {tickets.map((ticket) => {
        const sla = getSupportSlaState(ticket.priority, ticket.status, ticket.updatedAt);

        return (
          <Link
            key={ticket.id}
            href={`${baseHref}/${ticket.id}`}
            className="grid gap-3 rounded-lg border bg-card p-4 shadow-sm transition hover:border-primary/50"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">
                  {ticket.ticketNumber} - {supportTicketCategoryLabels[ticket.category]}
                </p>
                <h3 className="mt-1 text-lg font-semibold">{ticket.subject}</h3>
                <p className="mt-1 text-sm text-muted-foreground">By {requesterName(ticket)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
                  {supportTicketStatusLabels[ticket.status]}
                </span>
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                  {supportTicketPriorityLabels[ticket.priority]}
                </span>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${slaClassName(sla.tone)}`}>
                  {sla.label}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                {ticket._count.messages} messages
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                {ticket._count.attachments} files
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                Updated {formatDate(ticket.updatedAt)} - {sla.helper}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserRoundCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {assignedAdminName(ticket)}
              </span>
              {ticket.priority === "URGENT" ? (
                <span className="inline-flex items-center gap-1.5 text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Urgent
                </span>
              ) : null}
            </div>
          </Link>
        );
      })}
      {tickets.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
          No support tickets yet.
        </div>
      ) : null}
    </div>
  );
}
