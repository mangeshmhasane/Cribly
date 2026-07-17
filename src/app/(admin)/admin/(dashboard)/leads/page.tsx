import { CalendarCheck, CircleAlert, PhoneCall, Route, UserRoundCheck, UsersRound } from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { AdminLeadFilters } from "@/features/admin/leads/components/admin-lead-filters";
import { AdminLeadTable } from "@/features/admin/leads/components/admin-lead-table";
import { getAdminLeads } from "@/features/admin/leads/queries";
import {
  parseAdminLeadFilters,
  type AdminLeadSearchParamsInput,
} from "@/features/admin/leads/search-params";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

type AdminLeadsPageProps = {
  searchParams?: Promise<AdminLeadSearchParamsInput>;
};

export default async function AdminLeadsPage({ searchParams }: AdminLeadsPageProps) {
  const filters = parseAdminLeadFilters((await searchParams) ?? {});
  const admin = await getCurrentAdminUser();
  const leads = admin ? await getAdminLeads(filters) : [];
  const newLeads = leads.filter((lead) => lead.status === "NEW").length;
  const contactedLeads = leads.filter((lead) => lead.status === "CONTACTED").length;
  const visitLeads = leads.filter((lead) => lead.status === "VISIT_SCHEDULED").length;
  const convertedLeads = leads.filter((lead) => lead.status === "CONVERTED").length;
  const unassignedLeads = leads.filter((lead) => !lead.assignedAdmin).length;

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="Admin command center"
        title="Leads"
        description="Monitor seeker inquiries, callback requests, visit intent, owner response, and admin assignment."
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="New"
            value={newLeads}
            total={Math.max(leads.length, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Contacted"
            value={contactedLeads}
            total={Math.max(leads.length, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="Visit scheduled"
            value={visitLeads}
            total={Math.max(leads.length, 1)}
            tone="bg-purple-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Total leads"
          value={leads.length}
          helper="Leads in this view"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="New"
          value={newLeads}
          helper="Needs first response"
          icon={CircleAlert}
          tone="amber"
        />
        <MetricCard
          label="Contacted"
          value={contactedLeads}
          helper="Owner/admin reached out"
          icon={PhoneCall}
          tone="emerald"
        />
        <MetricCard
          label="Visit scheduled"
          value={visitLeads}
          helper="High-intent seekers"
          icon={CalendarCheck}
          tone="purple"
        />
        <MetricCard
          label="Converted"
          value={convertedLeads}
          helper={`${unassignedLeads} unassigned`}
          icon={UserRoundCheck}
          tone="emerald"
        />
      </section>

      {admin ? (
        <SectionCard
          title="Lead operations"
          description="Search, assign, update status, and open individual lead details."
          action={
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              {leads.length} results
            </span>
          }
        >
          <div className="grid gap-4">
            <AdminLeadFilters filters={filters} resultCount={leads.length} />
            <AdminLeadTable leads={leads} />
          </div>
        </SectionCard>
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Admin user required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No active admin user is available for this session. Add an admin user or set
            DEV_ADMIN_USER_ID while auth is pending.
          </p>
        </div>
      )}
    </div>
  );
}
