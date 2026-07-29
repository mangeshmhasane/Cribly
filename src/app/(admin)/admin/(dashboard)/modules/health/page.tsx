import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BellRing,
  CheckCircle2,
  CreditCard,
  Headphones,
  HeartPulse,
  ServerCog,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { createMissingNotificationDefaults } from "@/features/admin/notifications/actions";
import { AdminNotificationProviderForm } from "@/features/admin/notifications/components/admin-notification-provider-form";
import { getHealthModuleData } from "@/features/admin/platform-modules/queries";
import { formatDate } from "@/lib/format";
import { requireAdminPermission } from "@/server/auth/current-admin";

function healthClass(status: string) {
  if (status === "READY") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "DEGRADED") {
    return "bg-amber-50 text-amber-700";
  }

  if (status === "DISABLED") {
    return "bg-slate-100 text-slate-700";
  }

  return "bg-rose-50 text-rose-700";
}

function scoreTone(score: number) {
  if (score >= 85) {
    return "emerald" as const;
  }

  if (score >= 65) {
    return "amber" as const;
  }

  return "rose" as const;
}

export default async function AdminHealthModulePage() {
  await requireAdminPermission("admin.platformHealth.view");
  const data = await getHealthModuleData();
  const workloadTotal =
    data.stats.openSupportTickets +
    data.stats.pendingPayments +
    data.stats.pendingPropertyReviews +
    data.stats.newLeads;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Technical operations"
        title="Platform Health"
        description="Monitor CRIBLY communication providers, failed notifications, support pressure, payment issues, lead queues, and moderation workload."
        actions={
          <>
            <Link
              href="/admin/modules/notifications"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              Notifications
            </Link>
            <form action={createMissingNotificationDefaults}>
              <button
                type="submit"
                className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
              >
                Create defaults
              </button>
            </form>
            <Link
              href="/admin/modules/support"
              className="inline-flex h-10 items-center rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              Support queue
            </Link>
          </>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Health score"
            value={data.stats.healthScore}
            total={100}
            tone={data.stats.healthScore >= 85 ? "bg-emerald-500" : data.stats.healthScore >= 65 ? "bg-amber-500" : "bg-rose-500"}
          />
          <ProgressRow
            label="Ready providers"
            value={data.stats.readyProviders}
            total={Math.max(data.stats.providers, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Ops workload"
            value={workloadTotal}
            total={Math.max(workloadTotal + data.stats.readyProviders, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Health score"
          value={`${data.stats.healthScore}%`}
          helper="Synthetic MVP health indicator"
          icon={HeartPulse}
          tone={scoreTone(data.stats.healthScore)}
        />
        <MetricCard
          label="Failed notifications"
          value={data.stats.failedNotifications24h}
          helper={`${data.stats.failedNotifications7d} in last 7 days`}
          icon={WifiOff}
          tone={data.stats.failedNotifications24h > 0 ? "rose" : "emerald"}
        />
        <MetricCard
          label="Open support"
          value={data.stats.openSupportTickets}
          helper={`${data.stats.urgentSupportTickets} urgent/high`}
          icon={Headphones}
          tone={data.stats.urgentSupportTickets > 0 ? "rose" : "blue"}
        />
        <MetricCard
          label="Payment issues"
          value={data.stats.failedPayments}
          helper={`${data.stats.pendingPayments} pending payments`}
          icon={CreditCard}
          tone={data.stats.failedPayments > 0 ? "rose" : "amber"}
        />
        <MetricCard
          label="Unassigned leads"
          value={data.stats.unassignedLeads}
          helper={`${data.stats.newLeads} new leads`}
          icon={BellRing}
          tone="purple"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
        <SectionCard
          title="Communication Providers"
          description="Provider configuration and readiness for in-app, SMS, WhatsApp, and email channels. Keep secrets/API keys in environment variables."
          action={<Link href="/admin/modules/notifications" className="text-sm font-medium text-primary hover:underline">Manage providers</Link>}
        >
          <div className="grid gap-3 md:grid-cols-2">
            {data.providerSettings.map((provider) => (
              <div key={provider.channel} className="grid gap-3">
                <div className="rounded-lg border bg-background p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{provider.channel.replaceAll("_", " ")}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {provider.providerName} {provider.senderLabel ? `| ${provider.senderLabel}` : ""}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${healthClass(provider.health)}`}>
                      {provider.health.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-2 text-sm text-muted-foreground">
                    <p>Enabled: {provider.isEnabled ? "Yes" : "No"}</p>
                    <p>Sandbox: {provider.isSandboxMode ? "Yes" : "No"}</p>
                    <p>Failures: {provider.failureCount}</p>
                    <p>Last tested: {provider.lastTestedAt ? formatDate(provider.lastTestedAt) : "Not tested"}</p>
                    <p>Saved: {provider.isSaved ? "Yes" : "Default draft"}</p>
                  </div>
                </div>
                <AdminNotificationProviderForm setting={provider} />
              </div>
            ))}
            {data.providerSettings.length === 0 ? (
              <p className="rounded-lg border bg-background p-4 text-sm text-muted-foreground">
                Provider settings are not configured yet.
              </p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="Operational Queues"
          description="Live queues that can affect user experience or admin response time."
          action={<Activity className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {[
              ["Pending property reviews", data.stats.pendingPropertyReviews, "/admin/properties?status=PENDING_REVIEW", "Listings waiting for moderation"],
              ["Open support tickets", data.stats.openSupportTickets, "/admin/modules/support", "Customer and owner support pressure"],
              ["Unassigned support tickets", data.stats.unassignedSupportTickets, "/admin/modules/support", "Needs admin ownership"],
              ["Pending payments", data.stats.pendingPayments, "/admin/payments", "Razorpay invoice follow-up"],
              ["New leads", data.stats.newLeads, "/admin/leads", "Fresh seeker/owner demand"],
              ["Unassigned leads", data.stats.unassignedLeads, "/admin/leads", "Needs admin routing"],
            ].map(([label, value, href, helper]) => (
              <Link key={label} href={String(href)} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3 transition hover:border-primary/50">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 text-amber-600" aria-hidden="true" />
                  <div>
                    <p className="font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">{helper}</p>
                  </div>
                </div>
                <span className="text-xl font-semibold">{value}</span>
              </Link>
            ))}
          </div>
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <SectionCard
          title="Failed Notification Logs"
          description="Recent provider failures or failed delivery attempts."
          action={<WifiOff className="h-5 w-5 text-rose-600" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.recentFailedNotifications.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{log.key.replaceAll("_", " ")}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {log.channel} via {log.provider}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
                </div>
                <p className="mt-3 text-sm text-rose-700">
                  {log.errorMessage ?? "No provider error message recorded."}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Recipient: {log.recipientPhone ?? log.recipientEmail ?? "Not listed"}
                </p>
              </div>
            ))}
            {data.recentFailedNotifications.length === 0 ? (
              <div className="rounded-lg border bg-background p-4">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <p className="font-semibold">No failed notification logs found.</p>
                </div>
              </div>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard
          title="System Activity"
          description="Latest admin/platform events. Use this as a first audit stop when something feels off."
          action={<ServerCog className="h-5 w-5 text-primary" aria-hidden="true" />}
        >
          <div className="grid gap-3">
            {data.recentAuditLogs.map((log) => (
              <div key={log.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 text-blue-600" aria-hidden="true" />
                    <div>
                      <p className="font-medium">{log.action.replaceAll("_", " ")}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{log.entityType}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(log.createdAt)}</span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  By {log.adminUser?.name ?? log.adminUser?.email ?? "System"}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>
      </section>
    </div>
  );
}
