import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { OwnerPropertyTable } from "@/features/owner/properties/components/owner-property-table";
import { getOwnerProperties } from "@/features/owner/properties/queries";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

export default async function OwnerPropertiesPage() {
  const owner = await getCurrentOwnerProfile();
  const properties = owner ? await getOwnerProperties() : [];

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
        <OwnerPropertyTable properties={properties} />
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
