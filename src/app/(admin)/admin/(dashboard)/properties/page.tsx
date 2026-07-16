import { PageHeader } from "@/components/layout/page-header";
import { AdminPropertyFilters } from "@/features/admin/properties/components/admin-property-filters";
import { AdminPropertyTable } from "@/features/admin/properties/components/admin-property-table";
import { getAdminProperties } from "@/features/admin/properties/queries";
import {
  parseAdminPropertyFilters,
  type AdminPropertySearchParamsInput,
} from "@/features/admin/properties/search-params";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

type AdminPropertiesPageProps = {
  searchParams: Promise<AdminPropertySearchParamsInput>;
};

export default async function AdminPropertiesPage({ searchParams }: AdminPropertiesPageProps) {
  const admin = await getCurrentAdminUser();
  const filters = parseAdminPropertyFilters(await searchParams);
  const properties = admin ? await getAdminProperties(filters) : [];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Properties"
        description="Review submitted listings, approve verified supply, and request corrections."
      />

      {admin ? (
        <>
          <AdminPropertyFilters filters={filters} resultCount={properties.length} />
          <AdminPropertyTable properties={properties} />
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
