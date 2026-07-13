import { PageHeader } from "@/components/layout/page-header";
import { AdminPropertyTable } from "@/features/admin/properties/components/admin-property-table";
import { getAdminProperties } from "@/features/admin/properties/queries";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

export default async function AdminPropertiesPage() {
  const admin = await getCurrentAdminUser();
  const properties = admin ? await getAdminProperties() : [];

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin dashboard"
        title="Properties"
        description="Review submitted listings, approve verified supply, and request corrections."
      />

      {admin ? (
        <AdminPropertyTable properties={properties} />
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
