import { notFound } from "next/navigation";
import { MapPin, MessageCircle } from "lucide-react";
import { AmenityList } from "@/features/public/pgs/components/detail/amenity-list";
import { DetailSection } from "@/features/public/pgs/components/detail/detail-section";
import { FoodMenu } from "@/features/public/pgs/components/detail/food-menu";
import { InquiryForm } from "@/features/public/pgs/components/detail/inquiry-form";
import { PricingSummary } from "@/features/public/pgs/components/detail/pricing-summary";
import { PropertyActionButtons } from "@/features/public/pgs/components/detail/property-action-buttons";
import { PropertyGallery } from "@/features/public/pgs/components/detail/property-gallery";
import { PropertyOverview } from "@/features/public/pgs/components/detail/property-overview";
import { RoomTypeList } from "@/features/public/pgs/components/detail/room-type-list";
import { RulesList } from "@/features/public/pgs/components/detail/rules-list";
import { PropertyCard } from "@/features/public/pgs/components/property-card";
import {
  getPublicPropertyBySlug,
  getSimilarPublicProperties,
} from "@/features/public/pgs/detail-queries";
import { buildGoogleMapsUrl } from "@/features/public/pgs/map-links";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";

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

  const similarProperties = await getSimilarPublicProperties(property);
  const currentUser = await getCurrentUser();
  const savedProperties = currentUser
    ? await db.savedProperty.findMany({
        where: {
          userId: currentUser.id,
          propertyId: {
            in: [property.id, ...similarProperties.map((similarProperty) => similarProperty.id)],
          },
        },
        select: {
          propertyId: true,
        },
      })
    : [];
  const savedPropertyIds = new Set(savedProperties.map((saved) => saved.propertyId));
  const similarPropertiesWithSavedState = similarProperties.map((similarProperty) => ({
    ...similarProperty,
    isSaved: savedPropertyIds.has(similarProperty.id),
  }));
  const serviceSlugs = new Set([
    "housekeeping",
    "laundry",
    "wifi",
    "wi-fi",
    "internet",
    "meals",
    "breakfast",
    "lunch",
    "dinner",
    "security",
    "cctv",
    "gym",
    "workspace",
    "work-space",
    "study-table-chair",
    "terrace",
    "terrace-access",
    "games",
    "cafeteria",
  ]);
  const selectedServices = property.amenities.filter((amenity) =>
    serviceSlugs.has(amenity.slug.toLowerCase()),
  );
  const selectedAmenities = property.amenities.filter(
    (amenity) => !serviceSlugs.has(amenity.slug.toLowerCase()),
  );
  const exactAddress = [property.address, property.landmark, property.locality, property.city]
    .filter(Boolean)
    .join(", ");
  const mapUrl = buildGoogleMapsUrl({
    title: property.title,
    address: property.address,
    landmark: property.landmark,
    locality: property.locality,
    city: property.city,
    latitude: property.latitudeNumber,
    longitude: property.longitudeNumber,
  });

  return (
    <div className="grid gap-6 pb-24 sm:gap-8 lg:pb-0">
      <PropertyOverview property={property} />

      <PropertyGallery images={property.images} title={property.title} />

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="rounded-lg border bg-card p-4 shadow-sm sm:p-5">
          <p className="text-sm font-semibold text-primary">About PG</p>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            {property.description || "This PG has not added a full description yet."}
          </p>
        </div>

        <aside className="rounded-lg border bg-card p-4 shadow-sm sm:p-5 lg:content-start">
          <p className="text-sm font-semibold text-primary">Exact address</p>
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-start gap-2 text-sm leading-7 text-muted-foreground transition hover:text-primary"
          >
            <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{exactAddress}</span>
          </a>
          <PropertyActionButtons
            propertyId={property.id}
            slug={property.slug}
            title={property.title}
            mapUrl={mapUrl}
            initialSaved={savedPropertyIds.has(property.id)}
            canRequestCallback={Boolean(currentUser?.phone && property.canRequestCallback)}
          />
        </aside>
      </section>

      <nav className="sticky top-0 z-20 -mx-4 overflow-x-auto border-y bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex min-w-max gap-2">
          {[
            ["room-options", "Room options"],
            ["amenities", "Amenities"],
            ["services", "Services"],
            ["food-menu", "Food Menu"],
            ["property-rules", "Property Rules"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="rounded-full border px-4 py-2 text-sm font-medium hover:border-primary hover:text-primary"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid gap-6 sm:gap-8">
          <DetailSection title="Pricing">
            <PricingSummary property={property} />
          </DetailSection>

          <DetailSection id="room-options" title="Room options">
            <RoomTypeList roomTypes={property.roomTypes} />
          </DetailSection>

          <DetailSection id="amenities" title="Amenities">
            <AmenityList amenities={selectedAmenities} />
          </DetailSection>

          <DetailSection id="services" title="Services">
            <AmenityList amenities={selectedServices} emptyMessage="Services are not listed yet." />
          </DetailSection>

          <DetailSection id="food-menu" title="Food Menu">
            <FoodMenu foodMenu={property.foodMenu} />
          </DetailSection>

          <DetailSection id="property-rules" title="Property Rules">
            <RulesList rules={property.rules} />
          </DetailSection>

          {similarPropertiesWithSavedState.length > 0 ? (
            <DetailSection title="Similar PGs nearby">
              <div className="grid gap-4 md:grid-cols-3">
                {similarPropertiesWithSavedState.map((similarProperty) => (
                  <PropertyCard
                    key={similarProperty.id}
                    property={similarProperty}
                    isAuthenticated={Boolean(currentUser)}
                  />
                ))}
              </div>
            </DetailSection>
          ) : null}
        </div>

        <aside id="contact" className="scroll-mt-24 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:pr-1">
          <InquiryForm
            propertyId={property.id}
            defaultName={currentUser?.name}
            defaultPhone={currentUser?.phone}
          />
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 shadow-[0_-8px_24px_rgba(15,23,42,0.16)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-2 gap-2">
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border bg-background text-sm font-semibold"
          >
            <MapPin className="h-4 w-4 text-orange-600" aria-hidden="true" />
            Open map
          </a>
          <a
            href="#contact"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary text-sm font-semibold text-primary-foreground"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Enquire
          </a>
        </div>
      </div>
    </div>
  );
}
