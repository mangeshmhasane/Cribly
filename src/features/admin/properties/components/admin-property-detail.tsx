import Image from "next/image";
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
    ["Beds", `${property.availableBeds ?? "Not listed"} available / ${property.totalBeds ?? "not listed"} total`],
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
                <p className="mt-1 text-muted-foreground">
                  {roomType.availableBeds ?? "Not listed"} available /{" "}
                  {roomType.totalBeds ?? "not listed"} total beds
                </p>
                <p className="mt-1 text-muted-foreground">
                  {[
                    roomType.hasAc ? "AC" : null,
                    roomType.hasAttachedBath ? "Attached bath" : null,
                    roomType.foodIncluded ? "Food included" : null,
                  ]
                    .filter(Boolean)
                    .join(", ") || "No room options listed"}
                </p>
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
        <h2 className="text-lg font-semibold">Images</h2>
        {property.images.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {property.images.slice(0, 4).map((image) => (
              <div key={image.id} className="relative aspect-[16/10] overflow-hidden rounded-md border bg-muted">
                <Image
                  src={image.url}
                  alt={image.altText ?? property.title}
                  fill
                  sizes="(min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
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
