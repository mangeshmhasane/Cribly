import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { updateOwnerProperty } from "@/features/owner/properties/actions";
import { OwnerPropertyForm } from "@/features/owner/properties/components/owner-property-form";
import {
  getAmenitiesForOwnerForm,
  getOwnerPropertyForEdit,
} from "@/features/owner/properties/queries";

type EditOwnerPropertyPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditOwnerPropertyPage({
  params,
}: EditOwnerPropertyPageProps) {
  const { id } = await params;
  const [property, amenities] = await Promise.all([
    getOwnerPropertyForEdit(id),
    getAmenitiesForOwnerForm(),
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
        action={action}
      />
    </div>
  );
}
