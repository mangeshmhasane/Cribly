import Link from "next/link";
import type { AdminUser, SupportTicketPriority, SupportTicketStatus } from "@prisma/client";
import { ArrowLeft, Clock3, Mail, Paperclip, UserRoundCheck } from "lucide-react";
import { formatDate } from "@/lib/format";
import { supportAttachmentHelpText } from "@/features/support/support-attachments";
import { getSupportSlaState } from "@/features/support/support-sla";
import {
  supportEmail,
  supportTicketPriorities,
  supportTicketPriorityLabels,
  supportTicketStatuses,
  supportTicketStatusLabels,
} from "@/features/support/support-labels";

type SupportTicketDetailProps = {
  ticket: {
    id: string;
    ticketNumber: string;
    subject: string;
    description: string;
    category: string;
    priority: SupportTicketPriority;
    status: SupportTicketStatus;
    relatedEntityType: string | null;
    relatedEntityId: string | null;
    createdAt: Date;
    updatedAt: Date;
    user: { name: string | null; phone: string | null; email: string | null } | null;
    owner: {
      businessName: string | null;
      displayName: string | null;
      contactName: string | null;
      contactPhone: string | null;
      contactEmail: string | null;
    } | null;
    assignedAdmin: { id: string; name: string | null; email: string } | null;
    messages: Array<{
      id: string;
      authorType: string;
      body: string;
      isInternal: boolean;
      createdAt: Date;
      user: { name: string | null; phone: string | null; email: string | null } | null;
      owner: { businessName: string | null; displayName: string | null; contactName: string | null } | null;
      adminUser: { name: string | null; email: string } | null;
      attachments: Array<{
        id: string;
        fileUrl: string;
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        isInternal: boolean;
        uploadedByType: string;
        createdAt: Date;
      }>;
    }>;
  };
  backHref: string;
  replyAction: (formData: FormData) => void | Promise<void>;
  adminUpdateAction?: (formData: FormData) => void | Promise<void>;
  admins?: Array<Pick<AdminUser, "id" | "name" | "email">>;
  viewer: "user" | "owner" | "admin";
};

function getAuthorName(message: SupportTicketDetailProps["ticket"]["messages"][number]) {
  if (message.authorType === "ADMIN") {
    return message.adminUser?.name ?? message.adminUser?.email ?? "CRIBLY support";
  }

  if (message.authorType === "OWNER") {
    return (
      message.owner?.businessName ??
      message.owner?.displayName ??
      message.owner?.contactName ??
      "Owner"
    );
  }

  return message.user?.name ?? message.user?.phone ?? message.user?.email ?? "User";
}

function requesterName(ticket: SupportTicketDetailProps["ticket"]) {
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

function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  }

  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getAttachmentHref(viewer: SupportTicketDetailProps["viewer"], attachmentId: string) {
  if (viewer === "admin") {
    return `/admin/modules/support/attachments/${attachmentId}/open`;
  }

  if (viewer === "owner") {
    return `/owner/support/attachments/${attachmentId}/open`;
  }

  return `/account/support/attachments/${attachmentId}/open`;
}

export function SupportTicketDetail({
  ticket,
  backHref,
  replyAction,
  adminUpdateAction,
  admins = [],
  viewer,
}: SupportTicketDetailProps) {
  const visibleMessages =
    viewer === "admin" ? ticket.messages : ticket.messages.filter((message) => !message.isInternal);
  const sla = getSupportSlaState(ticket.priority, ticket.status, ticket.updatedAt);

  return (
    <div className="grid gap-6">
      <Link href={backHref} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to support
      </Link>

      <section className="rounded-lg border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase text-muted-foreground">{ticket.ticketNumber}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal">{ticket.subject}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Created {formatDate(ticket.createdAt)} by {requesterName(ticket)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-secondary px-3 py-1 text-sm font-semibold">
              {supportTicketStatusLabels[ticket.status]}
            </span>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
              {supportTicketPriorityLabels[ticket.priority]}
            </span>
          </div>
        </div>
        <p className="mt-5 whitespace-pre-line text-sm leading-6 text-muted-foreground">
          {ticket.description}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">Support email: {supportEmail}</p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className={`rounded-lg border p-4 ${slaClassName(sla.tone)}`}>
          <Clock3 className="h-5 w-5" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold">{sla.label}</p>
          <p className="mt-1 text-xs">{sla.helper}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <UserRoundCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold">Assigned admin</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {ticket.assignedAdmin?.name ?? ticket.assignedAdmin?.email ?? "Unassigned"}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <Mail className="h-5 w-5 text-primary" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold">Support identity</p>
          <p className="mt-1 text-xs text-muted-foreground">{supportEmail}</p>
        </div>
      </section>

      {viewer === "admin" && adminUpdateAction ? (
        <form action={adminUpdateAction} className="grid gap-3 rounded-lg border bg-card p-4 shadow-sm lg:grid-cols-4">
          <input type="hidden" name="ticketId" value={ticket.id} />
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Status</span>
            <select name="status" defaultValue={ticket.status} className="h-10 rounded-md border bg-background px-3">
              {supportTicketStatuses.map((status) => (
                <option key={status} value={status}>{supportTicketStatusLabels[status]}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Priority</span>
            <select name="priority" defaultValue={ticket.priority} className="h-10 rounded-md border bg-background px-3">
              {supportTicketPriorities.map((priority) => (
                <option key={priority} value={priority}>{supportTicketPriorityLabels[priority]}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Assign admin</span>
            <select name="assignedAdminId" defaultValue={ticket.assignedAdmin?.id ?? ""} className="h-10 rounded-md border bg-background px-3">
              <option value="">Unassigned</option>
              {admins.map((admin) => (
                <option key={admin.id} value={admin.id}>{admin.name ?? admin.email}</option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
              Save ticket
            </button>
          </div>
        </form>
      ) : null}

      <section className="grid gap-3">
        <h2 className="text-xl font-semibold">Conversation</h2>
        {visibleMessages.map((message) => (
          <article
            key={message.id}
            className={`rounded-lg border p-4 shadow-sm ${
              message.isInternal ? "bg-amber-50" : "bg-card"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">
                {getAuthorName(message)}
                {message.isInternal ? " (internal note)" : ""}
              </p>
              <p className="text-xs text-muted-foreground">{formatDate(message.createdAt)}</p>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
              {message.body}
            </p>
            {message.attachments.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {message.attachments.map((attachment) => (
                  <Link
                    key={attachment.id}
                    href={getAttachmentHref(viewer, attachment.id)}
                    target="_blank"
                    className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary/50"
                  >
                    <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                    {attachment.fileName}
                    <span className="text-muted-foreground">({formatFileSize(attachment.sizeBytes)})</span>
                  </Link>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </section>

      <form action={replyAction} className="grid gap-3 rounded-lg border bg-card p-4 shadow-sm">
        <input type="hidden" name="ticketId" value={ticket.id} />
        <label className="grid gap-1 text-sm">
          <span className="font-medium">{viewer === "admin" ? "Reply / internal note" : "Reply"}</span>
          <textarea
            name="body"
            required
            minLength={2}
            rows={4}
            className="rounded-md border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-ring"
            placeholder="Write a reply..."
          />
        </label>
        {viewer === "admin" ? (
          <label className="flex w-fit items-center gap-2 text-sm">
            <input type="checkbox" name="isInternal" value="true" />
            Internal note only
          </label>
        ) : null}
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Attachments</span>
          <input
            name="attachments"
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className="rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <span className="text-xs text-muted-foreground">{supportAttachmentHelpText}</span>
        </label>
        <button type="submit" className="inline-flex h-10 w-fit items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          Send reply
        </button>
      </form>
    </div>
  );
}
