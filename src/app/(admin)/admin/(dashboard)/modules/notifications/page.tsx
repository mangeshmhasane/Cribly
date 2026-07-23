import {
  BellRing,
  CheckCircle2,
  Clock3,
  CreditCard,
  MessageSquareText,
  PackageCheck,
  PlugZap,
  Settings2,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminNotificationDeliveryForm } from "@/features/admin/notifications/components/admin-notification-delivery-form";
import { AdminNotificationAutomationForm } from "@/features/admin/notifications/components/admin-notification-automation-form";
import { AdminNotificationAutomationRunForm } from "@/features/admin/notifications/components/admin-notification-automation-run-form";
import { AdminNotificationProviderForm } from "@/features/admin/notifications/components/admin-notification-provider-form";
import { AdminNotificationTemplateForm } from "@/features/admin/notifications/components/admin-notification-template-form";
import { createMissingNotificationDefaults } from "@/features/admin/notifications/actions";
import {
  notificationChannelLabels,
  notificationChannels,
  notificationTemplateHelpers,
  notificationTemplateKeyLabels,
  notificationTemplateKeys,
  templateVariables,
} from "@/features/admin/notifications/notification-template-definitions";
import { getAdminNotificationTemplatesData } from "@/features/admin/notifications/queries";
import { formatDate, formatInr } from "@/lib/format";

type AdminNotificationsPageProps = {
  searchParams?: Promise<{
    ownerId?: string;
    templateKey?: string;
    channel?: string;
  }>;
};

function formatStatus(value: string) {
  return value.replaceAll("_", " ").toLowerCase();
}

export default async function AdminNotificationsPage({
  searchParams,
}: AdminNotificationsPageProps) {
  const params = (await searchParams) ?? {};
  const data = await getAdminNotificationTemplatesData(params);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Communication controls"
        title="Notifications"
        description="Configure CRIBLY owner billing templates before connecting SMS, WhatsApp, email, and in-app delivery providers."
        actions={
          <form action={createMissingNotificationDefaults}>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Create missing defaults
            </button>
          </form>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Saved templates"
            value={data.stats.savedTemplates}
            total={Math.max(data.stats.totalTemplates, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Active templates"
            value={data.stats.activeTemplateCount}
            total={Math.max(data.stats.totalTemplates, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Billing follow-up load"
            value={
              data.stats.pendingInvoiceCount +
              data.stats.expiringOwnerCount +
              data.stats.expiredOwnerCount
            }
            total={Math.max(data.stats.pendingInvoiceCount + data.stats.upgradeTargetCount, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard
          label="Templates"
          value={`${data.stats.savedTemplates} / ${data.stats.totalTemplates}`}
          helper="Saved trigger-channel variants"
          icon={MessageSquareText}
          tone="blue"
        />
        <MetricCard
          label="Pending invoices"
          value={data.stats.pendingInvoiceCount}
          helper={formatInr(data.stats.pendingInvoiceAmount)}
          icon={CreditCard}
          tone={data.stats.pendingInvoiceCount > 0 ? "amber" : "slate"}
        />
        <MetricCard
          label="Expiring plans"
          value={data.stats.expiringOwnerCount}
          helper="Next 15 days"
          icon={Clock3}
          tone={data.stats.expiringOwnerCount > 0 ? "amber" : "emerald"}
        />
        <MetricCard
          label="Expired plans"
          value={data.stats.expiredOwnerCount}
          helper="Needs renewal push"
          icon={PackageCheck}
          tone={data.stats.expiredOwnerCount > 0 ? "rose" : "slate"}
        />
        <MetricCard
          label="Upgrade targets"
          value={data.stats.upgradeTargetCount}
          helper="Free and Starter owners"
          icon={BellRing}
          tone="purple"
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Logged attempts"
          value={data.stats.loggedDeliveryCount}
          helper="Manual records"
          icon={MessageSquareText}
          tone="blue"
        />
        <MetricCard
          label="Manual sent"
          value={data.stats.sentDeliveryCount}
          helper="Marked as sent"
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          label="Failed attempts"
          value={data.stats.failedDeliveryCount}
          helper="Needs follow-up"
          icon={BellRing}
          tone={data.stats.failedDeliveryCount > 0 ? "rose" : "slate"}
        />
        <MetricCard
          label="Automation logs"
          value={data.stats.automationDeliveryCount}
          helper="Generated by rules"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Providers ready"
          value={`${data.stats.readyProviderCount} / ${notificationChannels.length}`}
          helper={`${data.stats.enabledProviderCount} enabled`}
          icon={PlugZap}
          tone={data.stats.readyProviderCount > 0 ? "emerald" : "slate"}
        />
        <MetricCard
          label="Automation rules"
          value={data.stats.enabledAutomationCount}
          helper="Enabled billing rules"
          icon={Settings2}
          tone={data.stats.enabledAutomationCount > 0 ? "blue" : "slate"}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <SectionCard
          title="Trigger strategy"
          description="Current billing triggers and why they exist."
          action={<Settings2 className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {notificationTemplateKeys.map((key) => {
              const savedCount = data.templates.filter((template) => template.key === key && template.isSaved).length;
              const activeCount = data.templates.filter((template) => template.key === key && template.isActive).length;

              return (
                <div key={key} className="rounded-lg border bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{notificationTemplateKeyLabels[key]}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {notificationTemplateHelpers[key]}
                      </p>
                    </div>
                    <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold">
                      {activeCount} active
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    {savedCount} / {Object.keys(notificationChannelLabels).length} channels saved
                  </p>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard
          title="Template variables"
          description="Use these placeholders in title or message body. Delivery integration will replace them at send time."
          action={<Smartphone className="h-5 w-5 text-blue-600" aria-hidden="true" />}
        >
          <div className="flex flex-wrap gap-2">
            {templateVariables.map((variable) => (
              <span
                key={variable}
                className="rounded-full border bg-background px-3 py-1 text-sm font-medium"
              >
                {variable}
              </span>
            ))}
          </div>

          <div className="mt-5 rounded-lg border bg-blue-50 p-4 text-sm leading-6 text-blue-950">
            Delivery providers are not connected yet. These templates prepare the content layer for
            later SMS, WhatsApp, email, and in-app delivery.
          </div>

          <div className="mt-5 grid gap-3">
            <p className="font-semibold">Recent edits</p>
            {data.recentUpdates.map((template) => (
              <div key={template.id} className="rounded-md border bg-background p-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">
                      {notificationTemplateKeyLabels[template.key]} -{" "}
                      {notificationChannelLabels[template.channel]}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      By {template.updatedBy?.name ?? template.updatedBy?.email ?? "System"}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(template.updatedAt)}</span>
                </div>
              </div>
            ))}
            {data.recentUpdates.length === 0 ? (
              <p className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
                No saved template edits yet.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <SectionCard
          title="Provider readiness"
          description="Configure visible provider metadata and delivery health. Keep actual API keys in environment variables."
          action={<PlugZap className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
        >
          <div className="grid gap-4">
            {data.providerSettings.map((setting) => (
              <AdminNotificationProviderForm key={setting.channel} setting={setting} />
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Automation rules"
          description="Control which billing reminders should run once background jobs/providers are connected."
          action={<Clock3 className="h-5 w-5 text-amber-600" aria-hidden="true" />}
        >
          <AdminNotificationAutomationRunForm />

          <div className="mb-4 grid gap-3 rounded-lg border bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <p className="font-semibold">Recommended first automation sequence</p>
            <p>
              Payment reminder on pending invoice, plan expiring 7 days before expiry,
              plan expired 1 day after expiry, and upgrade nudge for Free owners.
            </p>
          </div>
          <div className="grid gap-4">
            {data.automationRules.map((rule) => (
              <AdminNotificationAutomationForm
                key={`${rule.key}-${rule.channel}`}
                rule={rule}
              />
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <SectionCard
          title="Manual send preview"
          description="Pick an owner and template to preview the final message, then record the manual delivery attempt."
          action={<MessageSquareText className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <form action="/admin/modules/notifications" className="grid gap-3 rounded-lg border bg-background p-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Owner</span>
              <select
                name="ownerId"
                defaultValue={data.selected.ownerId}
                className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
              >
                {data.ownerOptions.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.ownerName} - {owner.plan}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Template</span>
              <select
                name="templateKey"
                defaultValue={data.selected.templateKey}
                className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
              >
                {notificationTemplateKeys.map((key) => (
                  <option key={key} value={key}>
                    {notificationTemplateKeyLabels[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium">Channel</span>
              <select
                name="channel"
                defaultValue={data.selected.channel}
                className="h-10 rounded-md border bg-card px-3 outline-none focus:ring-2 focus:ring-ring"
              >
                {notificationChannels.map((channel) => (
                  <option key={channel} value={channel}>
                    {notificationChannelLabels[channel]}
                  </option>
                ))}
              </select>
            </label>
            <div className="md:col-span-3">
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-md border px-4 text-sm font-semibold hover:bg-accent"
              >
                Update preview
              </button>
            </div>
          </form>

          {data.preview ? (
            <div className="mt-4 grid gap-4">
              <div className="rounded-lg border bg-blue-50 p-4 text-blue-950">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-blue-800">
                      {data.preview.channelLabel} preview for {data.preview.owner.ownerName}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold">{data.preview.rendered.title}</h3>
                  </div>
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold">
                    {data.preview.owner.contactPhone ?? data.preview.owner.contactEmail ?? "No contact"}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm leading-6">
                  {data.preview.rendered.body}
                </p>
                {data.preview.rendered.ctaLabel ? (
                  <p className="mt-3 text-sm font-semibold">
                    CTA: {data.preview.rendered.ctaLabel} ({data.preview.rendered.ctaUrl ?? "No URL"})
                  </p>
                ) : null}
                <p className="mt-3 text-xs text-blue-800">
                  Pending invoices: {data.preview.owner.planPayments.length} -{" "}
                  {formatInr(data.preview.rendered.pendingInvoiceAmount)}
                </p>
              </div>
              <AdminNotificationDeliveryForm
                ownerId={data.preview.owner.id}
                templateKey={data.selected.templateKey}
                channel={data.selected.channel}
              />
            </div>
          ) : (
            <p className="mt-4 rounded-lg border bg-background p-4 text-sm text-muted-foreground">
              Create an owner account first to preview notification delivery.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Recent delivery log"
          description="Manual attempts recorded before provider integrations are connected."
        >
          <div className="grid max-h-[680px] gap-3 overflow-y-auto pr-1">
            {data.recentDeliveryLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-3 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{log.renderedTitle}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {notificationTemplateKeyLabels[log.key]} - {notificationChannelLabels[log.channel]}
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-2 py-1 text-xs font-semibold">
                    {formatStatus(log.status)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  To {log.recipientName ?? "Owner"} - {log.recipientPhone ?? log.recipientEmail ?? "No contact"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  By {log.sentBy?.name ?? log.sentBy?.email ?? "System"} -{" "}
                  {formatDate(log.sentAt ?? log.createdAt)}
                </p>
                <Link
                  href={`/admin/modules/notifications/${log.id}`}
                  className="mt-3 inline-flex text-xs font-semibold text-primary hover:underline"
                >
                  View delivery detail
                </Link>
              </div>
            ))}
            {data.recentDeliveryLogs.length === 0 ? (
              <p className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
                No delivery attempts recorded yet.
              </p>
            ) : null}
          </div>
        </SectionCard>
      </section>

      <SectionCard
        title="Template editor"
        description="Edit each trigger-channel variant. Keep SMS concise; WhatsApp/email can carry richer text."
        action={<CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />}
      >
        <div className="grid gap-4 xl:grid-cols-2">
          {data.templates.map((template) => (
            <AdminNotificationTemplateForm
              key={`${template.key}-${template.channel}`}
              template={template}
            />
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
