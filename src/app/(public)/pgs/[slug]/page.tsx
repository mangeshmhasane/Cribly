import { notFound } from "next/navigation";
import { AmenityList } from "@/features/public/pgs/components/detail/amenity-list";
import { DetailSection } from "@/features/public/pgs/components/detail/detail-section";
import { InquiryForm } from "@/features/public/pgs/components/detail/inquiry-form";
import { PricingSummary } from "@/features/public/pgs/components/detail/pricing-summary";
import { PropertyGallery } from "@/features/public/pgs/components/detail/property-gallery";
import { PropertyOverview } from "@/features/public/pgs/components/detail/property-overview";
import { RoomTypeList } from "@/features/public/pgs/components/detail/room-type-list";
import { RulesList } from "@/features/public/pgs/components/detail/rules-list";
import { getPublicPropertyBySlug } from "@/features/public/pgs/detail-queries";

export const dynamic = "force-dynamic";

type PgDetailPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function PgDetailPage({ params }: PgDetailPageProps) {
  const { slug } = await params;
  const property = await getPublicPropertyBySlug(slug);

  if (!property) {
    notFound();
  }

  return (
    <div className="grid gap-8">
      <PropertyOverview property={property} />
      <PropertyGallery images={property.images} title={property.title} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid gap-8">
          <DetailSection title="About this property">
            {property.description ? (
              <p className="text-sm leading-7 text-muted-foreground">
                {property.description}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Property description is not listed yet.
              </p>
            )}
          </DetailSection>

          <DetailSection title="Pricing">
            <PricingSummary property={property} />
          </DetailSection>

          <DetailSection title="Room types">
            <RoomTypeList roomTypes={property.roomTypes} />
          </DetailSection>

          <DetailSection title="Amenities">
            <AmenityList amenities={property.amenities} />
          </DetailSection>

          <DetailSection title="House rules">
            <RulesList rules={property.rules} />
          </DetailSection>
        </div>

        <aside className="lg:sticky lg:top-6">
          <InquiryForm propertyId={property.id} />
        </aside>
      </div>
    </div>
  );
}
