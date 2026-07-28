import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { getAdminOwners } from "@/features/admin/owners/queries";
import { createAdminProperty } from "@/features/owner/properties/actions";
import { OwnerPropertyForm } from "@/features/owner/properties/components/owner-property-form";
import { getAmenitiesForOwnerForm } from "@/features/owner/properties/queries";
import { getActivePlatformCities } from "@/features/platform/cities";
import { getPropertyImageSettings } from "@/features/platform/settings";
import { getCurrentAdminUser } from "@/server/auth/current-admin";

export default async function NewAdminPropertyPage() {
  const admin = await getCurrentAdminUser();
  const [owners, amenities, cityOptions, imageSettings] = await Promise.all([
    admin ? getAdminOwners() : Promise.resolve([]),
    getAmenitiesForOwnerForm(),
    getActivePlatformCities(),
    getPropertyImageSettings(),
  ]);
  const activeOwners = owners.filter((owner) => owner.user.status === "ACTIVE");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin command center"
        title="Create property"
        description="Create a listing for any active owner and save it as draft or submit for review."
      />

      {!admin ? (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Admin user required</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            No active admin user is available for this session.
          </p>
        </div>
      ) : activeOwners.length === 0 ? (
        <div className="rounded-lg border bg-card p-6">
          <h2 className="text-lg font-semibold">Create an owner first</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            A property must be connected to an active owner account.
          </p>
          <Link href="/admin/owners" className="mt-4 inline-flex font-medium hover:underline">
            Go to owners
          </Link>
        </div>
      ) : (
        <OwnerPropertyForm
          mode="create"
          amenities={amenities}
          cityOptions={cityOptions}
          imageLimit={imageSettings.maxImages}
          maxImageSizeMb={imageSettings.maxImageSizeMb}
          action={createAdminProperty}
          extraFields={
            <section className="grid gap-4 rounded-lg border bg-card p-4">
              <div>
                <h2 className="text-lg font-semibold">Owner assignment</h2>
                <p className="text-sm text-muted-foreground">
                  Select the owner who will manage this listing after admin creates it.
                </p>
              </div>
              <label className="grid gap-2 text-sm font-medium md:max-w-xl">
                Owner account
                <select
                  name="ownerId"
                  required
                  className="h-10 rounded-md border bg-background px-3 text-sm"
                >
                  <option value="">Select owner</option>
                  {activeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.ownerName} - {owner.contactPhone ?? owner.user.phone ?? "No phone"}
                    </option>
                  ))}
                </select>
              </label>
            </section>
          }
        />
      )}
    </div>
  );
}
