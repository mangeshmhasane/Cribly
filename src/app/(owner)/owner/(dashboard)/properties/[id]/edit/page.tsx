import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { updateOwnerProperty } from "@/features/owner/properties/actions";
import { OwnerPropertyForm } from "@/features/owner/properties/components/owner-property-form";
import {
  getAmenitiesForOwnerForm,
  getOwnerPropertyForEdit,
} from "@/features/owner/properties/queries";
import { getActivePlatformCities } from "@/features/platform/cities";
import { getPropertyImageSettings } from "@/features/platform/settings";

type EditOwnerPropertyPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditOwnerPropertyPage({
  params,
}: EditOwnerPropertyPageProps) {
  const { id } = await params;
  const [property, amenities, cityOptions, imageSettings] = await Promise.all([
    getOwnerPropertyForEdit(id),
    getAmenitiesForOwnerForm(),
    getActivePlatformCities(),
    getPropertyImageSettings(),
  ]);

  if (!property) {
    notFound();
  }

  const action = updateOwnerProperty.bind(null, property.id);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Owner dashboard"
        title="Edit property"
        description="Update listing details, room types, amenities, rules, and image URLs."
      />

      <OwnerPropertyForm
        mode="edit"
        property={property}
        amenities={amenities}
        cityOptions={cityOptions}
        imageLimit={imageSettings.maxImages}
        maxImageSizeMb={imageSettings.maxImageSizeMb}
        action={action}
      />
    </div>
  );
}
