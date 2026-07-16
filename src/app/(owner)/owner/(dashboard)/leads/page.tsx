import { PageHeader } from "@/components/layout/page-header";
import { OwnerLeadFilters } from "@/features/owner/leads/components/owner-lead-filters";
import { OwnerLeadList } from "@/features/owner/leads/components/owner-lead-list";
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

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Owner dashboard"
        title="Leads"
        description="View inquiries, update lead status, and keep internal notes."
      />

      {owner ? (
        <>
          <OwnerLeadFilters
            filters={filters}
            resultCount={leads.length}
            leadExportAccess={owner.leadExportAccess}
          />
          <OwnerLeadList leads={leads} />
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
