import { PageHeader } from "@/components/layout/page-header";
import { createOwnerProperty } from "@/features/owner/properties/actions";
import { OwnerPropertyForm } from "@/features/owner/properties/components/owner-property-form";
import { getAmenitiesForOwnerForm } from "@/features/owner/properties/queries";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

export default async function NewOwnerPropertyPage() {
  const owner = await getCurrentOwnerProfile();
  const amenities = await getAmenitiesForOwnerForm();

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Owner dashboard"
        title="Create property"
        description="Save a draft or submit a PG listing for admin review."
      />

      {owner ? (
        <OwnerPropertyForm
          mode="create"
          amenities={amenities}
          action={createOwnerProperty}
        />
      ) : (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Owner profile required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No owner profile is available for this session.
          </p>
        </div>
      )}
    </div>
  );
}
