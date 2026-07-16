import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { OwnerPropertyFilters } from "@/features/owner/properties/components/owner-property-filters";
import { OwnerPropertyTable } from "@/features/owner/properties/components/owner-property-table";
import {
  getOwnerProperties,
  getOwnerPropertyUsage,
} from "@/features/owner/properties/queries";
import {
  parseOwnerPropertyFilters,
  type OwnerPropertySearchParamsInput,
} from "@/features/owner/properties/search-params";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

type OwnerPropertiesPageProps = {
  searchParams?: Promise<OwnerPropertySearchParamsInput>;
};

export default async function OwnerPropertiesPage({ searchParams }: OwnerPropertiesPageProps) {
  const owner = await getCurrentOwnerProfile();
  const filters = parseOwnerPropertyFilters((await searchParams) ?? {});
  const [properties, usage] = owner
    ? await Promise.all([getOwnerProperties(filters), getOwnerPropertyUsage()])
    : [[], null];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          eyebrow="Owner dashboard"
          title="Properties"
          description="Create, edit, and manage your PG listings."
        />
        {owner ? (
          <Link
            href="/owner/properties/new"
            className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create property
          </Link>
        ) : null}
      </div>

      {owner ? (
        <>
          <OwnerPropertyFilters
            filters={filters}
            resultCount={properties.length}
            totalProperties={usage?.totalProperties ?? properties.length}
            propertyLimit={usage?.propertyLimit ?? 1}
            whatsappLeadAccess={usage?.whatsappLeadAccess ?? false}
            leadExportAccess={usage?.leadExportAccess ?? false}
          />
          <OwnerPropertyTable properties={properties} />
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
