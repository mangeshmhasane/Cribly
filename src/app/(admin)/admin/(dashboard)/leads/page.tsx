import { PageHeader } from "@/components/layout/page-header";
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

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Leads"
        description="Monitor inquiries across all owners and properties."
      />

      {admin ? (
        <>
          <AdminLeadFilters filters={filters} resultCount={leads.length} />
          <AdminLeadTable leads={leads} />
        </>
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
