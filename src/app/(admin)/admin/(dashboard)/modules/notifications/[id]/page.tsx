import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BellRing } from "lucide-react";
import { SectionCard } from "@/features/admin/components/command-center";
import {
  notificationChannelLabels,
  notificationTemplateKeyLabels,
} from "@/features/admin/notifications/notification-template-definitions";
import { getAdminNotificationDeliveryDetail } from "@/features/admin/notifications/queries";
import { formatDate } from "@/lib/format";

type AdminNotificationDeliveryDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function pretty(value: unknown) {
  if (!value) {
    return "Not available";
  }

  if (typeof value === "string") {
    return value;
  }

  return JSON.stringify(value, null, 2);
}

export default async function AdminNotificationDeliveryDetailPage({
  params,
}: AdminNotificationDeliveryDetailPageProps) {
  const { id } = await params;
  const delivery = await getAdminNotificationDeliveryDetail(id);

  if (!delivery) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <Link
        href="/admin/modules/notifications"
        className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to notifications
      </Link>

      <SectionCard
        title="Notification delivery detail"
        description="Inspect rendered message, recipient, read status, provider metadata, and retry details."
        action={<BellRing className="h-5 w-5 text-primary" aria-hidden="true" />}
      >
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <div className="rounded-lg border bg-background p-5">
            <p className="text-xs font-semibold uppercase text-muted-foreground">
              {notificationTemplateKeyLabels[delivery.key]} -{" "}
              {notificationChannelLabels[delivery.channel]}
            </p>
            <h1 className="mt-2 text-2xl font-semibold">{delivery.renderedTitle}</h1>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-muted-foreground">
              {delivery.renderedBody}
            </p>
            {delivery.ctaLabel ? (
              <p className="mt-4 text-sm font-semibold">
                CTA: {delivery.ctaLabel} ({delivery.ctaUrl ?? "No URL"})
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 rounded-lg border bg-background p-5 text-sm">
            <div>
              <p className="text-muted-foreground">Status</p>
              <p className="font-semibold">{delivery.status}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Provider</p>
              <p className="font-semibold">{delivery.provider}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Recipient</p>
              <p className="font-semibold">{delivery.recipientName ?? "Not available"}</p>
              <p>{delivery.recipientPhone ?? delivery.recipientEmail ?? "No contact stored"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Created</p>
              <p>{formatDate(delivery.createdAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Read status</p>
              <p>Owner: {delivery.ownerReadAt ? formatDate(delivery.ownerReadAt) : "Unread"}</p>
              <p>User: {delivery.userReadAt ? formatDate(delivery.userReadAt) : "Unread"}</p>
            </div>
          </div>
        </div>
      </SectionCard>

      <section className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Owner/User" description="Linked recipient records.">
          <div className="grid gap-3 text-sm">
            <p>
              Owner:{" "}
              <span className="font-semibold">
                {delivery.owner?.businessName ??
                  delivery.owner?.displayName ??
                  delivery.owner?.contactName ??
                  "Not linked"}
              </span>
            </p>
            <p>
              User:{" "}
              <span className="font-semibold">
                {delivery.user?.name ?? delivery.user?.phone ?? delivery.user?.email ?? "Not linked"}
              </span>
            </p>
            <p>Sent by: {delivery.sentBy?.name ?? delivery.sentBy?.email ?? "System"}</p>
          </div>
        </SectionCard>

        <SectionCard title="Provider and retry" description="Future external provider trace.">
          <div className="grid gap-3 text-sm">
            <p>Provider message ID: {delivery.providerMessageId ?? "Not available"}</p>
            <p>Retry count: {delivery.retryCount}</p>
            <p>Next retry: {delivery.nextRetryAt ? formatDate(delivery.nextRetryAt) : "Not queued"}</p>
            <p>Error: {delivery.errorMessage ?? "No error recorded"}</p>
          </div>
        </SectionCard>

        <SectionCard title="Admin note" description="Internal operations context.">
          <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">
            {delivery.adminNote ?? "No admin note."}
          </p>
        </SectionCard>
      </section>

      <SectionCard title="Provider response" description="Raw response captured from provider adapter later.">
        <pre className="max-h-96 overflow-auto rounded-lg border bg-slate-950 p-4 text-xs text-white">
          {pretty(delivery.providerResponse)}
        </pre>
      </SectionCard>
    </div>
  );
}
