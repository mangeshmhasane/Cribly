import Image from "next/image";
import {
  getPropertyImageObjectPosition,
  propertyImageCategoryLabels,
  propertyImageFocusLabels,
  type PropertyImageCategory,
  type PropertyImageFocusPosition,
} from "@/features/properties/property-images";
import { formatDate, formatInr } from "@/lib/format";
import {
  adminPropertyStatusLabels,
  chargeTypeLabels,
  genderAllowedLabels,
  propertyTypeLabels,
  sharingTypeLabels,
} from "../admin-property-labels";
import type { AdminPropertyDetail } from "../queries";

type AdminPropertyDetailViewProps = {
  property: AdminPropertyDetail;
};

function formatMoney(value: number | null) {
  return value !== null ? formatInr(value) : "Not listed";
}

export function AdminPropertyDetailView({ property }: AdminPropertyDetailViewProps) {
  const facts = [
    ["Status", adminPropertyStatusLabels[property.status] ?? property.status],
    ["Type", propertyTypeLabels[property.propertyType] ?? property.propertyType],
    ["Gender", genderAllowedLabels[property.genderAllowed] ?? property.genderAllowed],
    ["Rent", `${formatMoney(property.minPriceNumber)} - ${formatMoney(property.maxPriceNumber)}`],
    ["Deposit", formatMoney(property.depositAmountNumber)],
    ["Maintenance", formatMoney(property.maintenanceAmountNumber)],
    ["Electricity", chargeTypeLabels[property.electricityChargeType] ?? property.electricityChargeType],
    ["Food", chargeTypeLabels[property.foodChargeType] ?? property.foodChargeType],
    [
      "Availability",
      property.availableBeds !== null
        ? `${property.availableBeds} rooms / slots available`
        : "Not listed",
    ],
    ["Updated", formatDate(property.updatedAt)],
  ];

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold">{property.title}</h1>
          {property.isVerified ? (
            <span className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
              Verified
            </span>
          ) : null}
          {property.isFeatured ? (
            <span className="rounded-md bg-orange-500 px-2 py-1 text-xs font-medium text-white">
              Featured
            </span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {property.locality}, {property.city}
        </p>
        <p className="text-sm text-muted-foreground">
          {[property.address, property.landmark, property.pincode].filter(Boolean).join(", ")}
        </p>
        {property.description ? (
          <p className="text-sm leading-6 text-muted-foreground">{property.description}</p>
        ) : null}
        {property.rejectedReason ? (
          <p className="rounded-md bg-destructive/5 p-3 text-sm text-destructive">
            {property.rejectedReason}
          </p>
        ) : null}
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Owner</h2>
        <div className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
          <p><span className="font-medium text-foreground">Name:</span> {property.ownerName}</p>
          <p><span className="font-medium text-foreground">Verification:</span> {property.owner.verificationStatus}</p>
          <p><span className="font-medium text-foreground">Phone:</span> {property.owner.contactPhone ?? property.owner.user.phone ?? "Not listed"}</p>
          <p><span className="font-medium text-foreground">Email:</span> {property.owner.user.email ?? "Not listed"}</p>
        </div>
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Listing facts</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label} className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-medium">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Room types</h2>
        {property.roomTypes.length > 0 ? (
          <div className="grid gap-3">
            {property.roomTypes.map((roomType) => (
              <div key={roomType.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium">
                  {sharingTypeLabels[roomType.sharingType] ?? roomType.sharingType} -{" "}
                  {formatMoney(roomType.monthlyRentNumber)}
                </p>
                <p className="mt-1 text-muted-foreground">Room type pricing</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No room types listed.</p>
        )}
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Amenities</h2>
        {property.amenities.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {property.amenities.map((amenity) => (
              <span key={amenity.id} className="rounded-md border px-3 py-2 text-sm">
                {amenity.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No amenities listed.</p>
        )}
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Rules</h2>
        {property.rules.length > 0 ? (
          <div className="grid gap-2">
            {property.rules.map((rule) => (
              <div key={rule.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium">{rule.title}</p>
                {rule.description ? (
                  <p className="mt-1 text-muted-foreground">{rule.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No rules listed.</p>
        )}
      </section>

      <section className="grid gap-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Images</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review all owner-uploaded photos before approval.
            </p>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
            {property.images.length} photos
          </span>
        </div>
        {property.images.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {property.images.map((image, index) => (
              <div key={image.id} className="group overflow-hidden rounded-md border bg-muted">
                <div className="relative aspect-[16/10]">
                  {index === 0 || image.isPrimary ? (
                    <span className="absolute left-3 top-3 z-10 rounded-full bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">
                      Cover
                    </span>
                  ) : null}
                  <span className="absolute right-3 top-3 z-10 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <Image
                    src={image.url}
                    alt={image.altText ?? property.title}
                    fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition group-hover:scale-[1.02]"
                    style={{ objectPosition: getPropertyImageObjectPosition(image.objectPosition) }}
                  />
                </div>
                <div className="grid gap-2 bg-background p-3">
                  <p className="truncate text-sm font-medium">
                    {image.altText ?? `Photo ${index + 1}`}
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-secondary px-2 py-1">
                      {image.category
                        ? propertyImageCategoryLabels[image.category as PropertyImageCategory]
                        : "No category"}
                    </span>
                    <span className="rounded-full bg-secondary px-2 py-1">
                      Focus:{" "}
                      {propertyImageFocusLabels[
                        (image.objectPosition ?? "CENTER") as PropertyImageFocusPosition
                      ] ?? "Center"}
                    </span>
                  </div>
                  <a
                    href={image.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex text-xs font-medium text-primary hover:underline"
                  >
                    Open full photo
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No images uploaded.</p>
        )}
      </section>
    </div>
  );
}
