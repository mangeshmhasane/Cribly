import Link from "next/link";
import { AlertTriangle, IndianRupee, LockKeyhole, UsersRound, UserRoundCheck } from "lucide-react";
import {
  CommandHero,
  MetricCard,
} from "@/features/admin/components/command-center";
import { OwnerTenantRegister } from "@/features/owner/tenants/components/owner-tenant-register";
import { getOwnerTenantsData } from "@/features/owner/tenants/queries";
import { formatInr } from "@/lib/format";

export default async function OwnerTenantsPage() {
  const data = await getOwnerTenantsData();

  if (!data) {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h1 className="text-lg font-semibold">Owner profile required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          No owner profile is available for this session.
        </p>
      </div>
    );
  }

  if (!data.tenantAccess.enabled) {
    return (
      <div className="grid gap-6">
        <CommandHero
          eyebrow="Owner portal"
          title="Tenant Management"
          description="Manage tenants, rent cycles, payment status, and rent reminders from CRIBLY."
          actions={
            <Link
              href="/owner/subscription#choose-plan"
              className="inline-flex h-10 items-center rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              View plans
            </Link>
          }
        >
          <div className="rounded-lg bg-white p-4 text-slate-950">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold">Available from Starter plan</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">{data.tenantAccess.reason}</p>
              </div>
            </div>
          </div>
        </CommandHero>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            ["Starter", "Up to 25 active tenants with rent tracking."],
            ["Growth", "Up to 100 tenants with stronger operations workflow."],
            ["Pro", "Higher tenant capacity for multi-property operators."],
          ].map(([title, description]) => (
            <div key={title} className="rounded-lg border bg-card p-4 shadow-sm">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
          ))}
        </section>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Owner portal"
        title="Tenants"
        description="Manage active tenants, room assignments, rent due dates, payment history, and move-out status from one desk."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">Rent workflow</p>
            <p className="mt-1 text-lg font-semibold">Monthly cycle reminders</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Due soon</p>
            <p className="mt-1 text-lg font-semibold">{data.stats.dueSoon} tenants</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Overdue</p>
            <p className="mt-1 text-lg font-semibold">{data.stats.overdue} tenants</p>
          </div>
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Tenants"
          value={data.stats.total}
          helper="All tenant records"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="Active Tenants"
          value={data.stats.active}
          helper="Currently staying"
          icon={UserRoundCheck}
          tone="emerald"
        />
        <MetricCard
          label="Monthly Rent"
          value={formatInr(data.stats.monthlyRent)}
          helper="Active tenant rent total"
          icon={IndianRupee}
          tone="purple"
        />
        <MetricCard
          label="Overdue Rent"
          value={data.stats.overdue}
          helper="Needs follow-up"
          icon={AlertTriangle}
          tone={data.stats.overdue > 0 ? "rose" : "slate"}
        />
      </section>

      <OwnerTenantRegister
        tenants={data.tenants}
        properties={data.properties}
        tenantAccess={data.tenantAccess}
      />
    </div>
  );
}
