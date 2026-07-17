import Link from "next/link";
import {
  CalendarCheck,
  CheckCircle2,
  Download,
  PhoneCall,
  UserPlus,
  XCircle,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { OwnerLeadFilters } from "@/features/owner/leads/components/owner-lead-filters";
import { OwnerLeadList } from "@/features/owner/leads/components/owner-lead-list";
import { ownerLeadStatusLabels } from "@/features/owner/leads/lead-status";
import { getOwnerLeads } from "@/features/owner/leads/queries";
import {
  parseOwnerLeadFilters,
  type OwnerLeadSearchParamsInput,
} from "@/features/owner/leads/search-params";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

type OwnerLeadsPageProps = {
  searchParams?: Promise<OwnerLeadSearchParamsInput>;
};

export default async function OwnerLeadsPage({ searchParams }: OwnerLeadsPageProps) {
  const filters = parseOwnerLeadFilters((await searchParams) ?? {});
  const owner = await getCurrentOwnerProfile();
  const leads = owner ? await getOwnerLeads(filters) : [];
  const newLeads = leads.filter((lead) => lead.status === "NEW").length;
  const contactedLeads = leads.filter((lead) => lead.status === "CONTACTED").length;
  const visitLeads = leads.filter((lead) => lead.status === "VISIT_SCHEDULED").length;
  const bookedLeads = leads.filter((lead) => lead.status === "BOOKED").length;
  const lostLeads = leads.filter((lead) => lead.status === "LOST" || lead.status === "SPAM").length;
  const totalLeads = Math.max(leads.length, 1);
  const statusRows = Object.entries(ownerLeadStatusLabels).map(([status, label]) => ({
    status,
    label,
    count: leads.filter((lead) => lead.status === status).length,
  }));

  return (
    <div className="grid gap-6">
      {owner ? (
        <>
          <CommandHero
            eyebrow="Owner portal"
            title="Leads"
            description="Manage seeker inquiries, callback requests, visit schedules, notes, and conversion status from one lead desk."
            actions={
              owner.leadExportAccess ? (
                <Link
                  href="/owner/leads/export"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Export
                </Link>
              ) : null
            }
          >
            <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
              <ProgressRow
                label="New leads"
                value={newLeads}
                total={totalLeads}
                tone="bg-blue-600"
              />
              <ProgressRow
                label="Contacted"
                value={contactedLeads}
                total={totalLeads}
                tone="bg-emerald-500"
              />
              <ProgressRow
                label="Visit scheduled"
                value={visitLeads}
                total={totalLeads}
                tone="bg-purple-500"
              />
            </div>
          </CommandHero>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="New Leads"
              value={newLeads}
              helper="Needs first response"
              icon={UserPlus}
              tone="blue"
            />
            <MetricCard
              label="Contacted"
              value={contactedLeads}
              helper="Follow-up started"
              icon={PhoneCall}
              tone="emerald"
            />
            <MetricCard
              label="Visit Scheduled"
              value={visitLeads}
              helper="Site visits planned"
              icon={CalendarCheck}
              tone="purple"
            />
            <MetricCard
              label="Booked"
              value={bookedLeads}
              helper="High intent"
              icon={CheckCircle2}
              tone="emerald"
            />
            <MetricCard
              label="Lost / Spam"
              value={lostLeads}
              helper="Closed negative"
              icon={XCircle}
              tone="rose"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
            <div className="grid gap-6">
              <OwnerLeadFilters
                filters={filters}
                resultCount={leads.length}
                leadExportAccess={owner.leadExportAccess}
              />
              <OwnerLeadList leads={leads} />
            </div>

            <SectionCard
              title="Lead Status Mix"
              description="A quick Image 8-style side summary for this filtered list."
            >
              <div className="grid gap-4">
                {statusRows.map((row, index) => (
                  <ProgressRow
                    key={row.status}
                    label={row.label}
                    value={row.count}
                    total={totalLeads}
                    tone={index % 2 === 0 ? "bg-blue-600" : "bg-emerald-500"}
                  />
                ))}
              </div>
            </SectionCard>
          </section>
        </>
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Owner profile required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No owner profile is available for this session. Add an owner profile or set
            DEV_OWNER_PROFILE_ID while the auth module is still pending.
          </p>
        </div>
      )}
    </div>
  );
}
