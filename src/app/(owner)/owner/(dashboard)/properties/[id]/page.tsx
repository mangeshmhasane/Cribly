import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  BedDouble,
  CalendarCheck,
  ClipboardList,
  Eye,
  Home,
  IndianRupee,
  MapPin,
  Pencil,
  ShieldCheck,
  UsersRound,
  Utensils,
} from "lucide-react";
import {
  CommandHero,
  MetricCard,
  ProgressRow,
  SectionCard,
} from "@/features/admin/components/command-center";
import { adminLeadStatusLabels, leadTypeLabels } from "@/features/admin/leads/admin-lead-status";
import { foodMenuDays, foodMenuMeals } from "@/features/properties/food-menu";
import {
  chargeTypeLabels,
  genderAllowedLabels,
  propertyTypeLabels,
  sharingTypeLabels,
} from "@/features/owner/properties/validation";
import { ownerPropertyStatusLabels } from "@/features/owner/properties/search-params";
import { getOwnerPropertyDetail } from "@/features/owner/properties/queries";
import { formatDate, formatInr } from "@/lib/format";

type OwnerPropertyDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function getStatusTone(status: string) {
  if (status === "APPROVED" || status === "COMPLETED" || status === "CONVERTED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "REJECTED" || status === "LOST" || status === "SPAM") {
    return "bg-rose-50 text-rose-700";
  }

  if (status === "PENDING_REVIEW" || status === "REQUESTED") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-blue-50 text-blue-700";
}

function formatOptionalAmount(value: number | null) {
  return value !== null ? formatInr(value) : "Not listed";
}

function formatStatus(value: string) {
  return value.replaceAll("_", " ");
}

export default async function OwnerPropertyDetailPage({ params }: OwnerPropertyDetailPageProps) {
  const { id } = await params;
  const property = await getOwnerPropertyDetail(id);

  if (!property) {
    notFound();
  }

  const images = property.images;
  const primaryImage = images[0];
  const amenityGroups = Map.groupBy(property.amenities, (amenity) => amenity.category ?? "Other");
  const totalRoomBeds = property.roomTypes.reduce(
    (total, roomType) => total + (roomType.totalBeds ?? 0),
    0,
  );
  const totalAvailableBeds = property.roomTypes.reduce(
    (total, roomType) => total + (roomType.availableBeds ?? 0),
    0,
  );
  const occupancy =
    totalRoomBeds > 0 ? Math.max(0, Math.round(((totalRoomBeds - totalAvailableBeds) / totalRoomBeds) * 100)) : 0;
  const mapQuery = encodeURIComponent(`${property.address}, ${property.locality}, ${property.city}`);

  return (
    <div className="grid gap-6">
      <CommandHero
        eyebrow="My property"
        title={property.title}
        description={`${propertyTypeLabels[property.propertyType]} for ${genderAllowedLabels[property.genderAllowed]} in ${property.locality}, ${property.city}.`}
        actions={
          <>
            <Link
              href={`/owner/properties/${property.id}/edit`}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 hover:bg-white/90"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit property
            </Link>
            {property.status === "APPROVED" ? (
              <Link
                href={`/pgs/${property.slug}`}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-white/20 px-4 text-sm font-semibold text-white hover:bg-white/10"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Public view
              </Link>
            ) : null}
          </>
        }
      >
        <div className="grid gap-4 rounded-lg bg-white p-4 text-slate-950 md:grid-cols-3">
          <ProgressRow
            label="Occupancy"
            value={totalRoomBeds - totalAvailableBeds}
            total={Math.max(totalRoomBeds, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Available beds"
            value={totalAvailableBeds}
            total={Math.max(totalRoomBeds, 1)}
            tone="bg-emerald-500"
          />
          <ProgressRow
            label="New lead load"
            value={property.leadCounts.new}
            total={Math.max(property.leadCounts.total, 1)}
            tone="bg-amber-500"
          />
        </div>
      </CommandHero>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Status"
          value={ownerPropertyStatusLabels[property.status] ?? property.status}
          helper={property.isVerified ? "Verified by CRIBLY" : "Verification pending"}
          icon={ShieldCheck}
          tone={property.status === "APPROVED" ? "emerald" : "amber"}
        />
        <MetricCard
          label="Rent range"
          value={
            property.minPriceNumber !== null && property.maxPriceNumber !== null
              ? `${formatInr(property.minPriceNumber)} - ${formatInr(property.maxPriceNumber)}`
              : "Not listed"
          }
          helper={`${formatOptionalAmount(property.depositAmountNumber)} deposit`}
          icon={IndianRupee}
          tone="blue"
        />
        <MetricCard
          label="Room inventory"
          value={`${totalAvailableBeds} / ${totalRoomBeds}`}
          helper={`${occupancy}% occupied`}
          icon={BedDouble}
          tone="purple"
        />
        <MetricCard
          label="Leads"
          value={property.leadCounts.total}
          helper={`${property.leadCounts.visitScheduled} visits scheduled`}
          icon={UsersRound}
          tone="emerald"
        />
        <MetricCard
          label="Reviews"
          value={property._count.reviews}
          helper={`${property._count.visitBookings} visits`}
          icon={BadgeCheck}
          tone="slate"
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_380px]">
        <SectionCard
          title="Photos"
          description={`${images.length} uploaded photos. Add more clear room, exterior, kitchen, and common-area photos from edit page.`}
        >
          {primaryImage ? (
            <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
              <div className="overflow-hidden rounded-lg border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={primaryImage.url}
                  alt={primaryImage.altText ?? property.title}
                  className="h-80 w-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                {images.slice(1, 5).map((image) => (
                  <div key={image.id} className="overflow-hidden rounded-lg border bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={image.url}
                      alt={image.altText ?? property.title}
                      className="h-[150px] w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No photos uploaded yet.
            </p>
          )}
        </SectionCard>

        <SectionCard title="Property overview" description="Admin-facing readiness and owner operations summary.">
          <div className="grid gap-3 text-sm">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 text-blue-600" aria-hidden="true" />
              <span>
                <span className="font-medium">{property.locality}, {property.city}</span>
                <br />
                <span className="text-muted-foreground">{property.address}</span>
              </span>
            </p>
            {property.nearbyLocationNote ? (
              <p className="text-muted-foreground">{property.nearbyLocationNote}</p>
            ) : null}
            <div className="grid gap-2 rounded-md border p-3">
              <p><span className="font-medium">Electricity:</span> {chargeTypeLabels[property.electricityChargeType]}</p>
              <p><span className="font-medium">Food:</span> {chargeTypeLabels[property.foodChargeType]}</p>
              <p><span className="font-medium">Maintenance:</span> {formatOptionalAmount(property.maintenanceAmountNumber)}</p>
              <p><span className="font-medium">Notice period:</span> {property.noticePeriodDays ?? "Not listed"} days</p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent"
            >
              Open map
            </a>
          </div>
        </SectionCard>
      </section>

      <nav className="sticky top-0 z-10 flex gap-2 overflow-x-auto border-y bg-slate-50 py-3">
        {[
          ["#rooms", "Rooms"],
          ["#amenities", "Amenities"],
          ["#rules", "Rules"],
          ["#food", "Food menu"],
          ["#leads", "Leads"],
          ["#visits", "Visits"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="shrink-0 rounded-full border bg-white px-4 py-2 text-sm font-medium hover:border-primary"
          >
            {label}
          </a>
        ))}
      </nav>

      <SectionCard id="rooms" title="Room inventory" description="Room types, rent, deposit, and availability.">
        <div className="grid gap-3">
          {property.roomTypes.map((roomType) => (
            <div key={roomType.id} className="grid gap-3 rounded-lg border p-4 md:grid-cols-[1fr_auto]">
              <div>
                <h3 className="font-semibold">
                  {roomType.displayName ?? sharingTypeLabels[roomType.sharingType]}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {roomType.availableBeds ?? 0} available of {roomType.totalBeds ?? "not listed"} beds
                </p>
              </div>
              <div className="text-left md:text-right">
                <p className="text-xl font-semibold">
                  {formatOptionalAmount(roomType.monthlyRentNumber)} / month
                </p>
                <p className="text-sm text-muted-foreground">
                  Deposit: {formatOptionalAmount(roomType.depositAmountNumber)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard id="amenities" title="Amenities & services" description="Grouped by room, services, utilities, food, and lifestyle.">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from(amenityGroups.entries()).map(([category, amenities]) => (
            <div key={category} className="rounded-lg border p-4">
              <h3 className="font-semibold">{category}</h3>
              <div className="mt-3 grid gap-2">
                {amenities.map((amenity) => (
                  <p key={amenity.id} className="flex items-center gap-2 text-sm">
                    <Home className="h-4 w-4 text-blue-600" aria-hidden="true" />
                    {amenity.name}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <section className="grid gap-6 lg:grid-cols-2">
        <SectionCard id="rules" title="Property rules" description="Only rules configured by owner are visible here.">
          <div className="grid gap-3">
            {property.rules.map((rule) => (
              <div key={rule.id} className="rounded-lg border p-4">
                <p className="font-semibold">{rule.title}</p>
                {rule.description ? (
                  <p className="mt-1 text-sm text-muted-foreground">{rule.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard id="food" title="Food menu preview" description="Shows currently configured meals and timings.">
          {property.foodMenu ? (
            <div className="grid gap-3">
              {foodMenuDays.slice(0, 3).map((day) => (
                <div key={day.key} className="rounded-lg border p-4">
                  <h3 className="font-semibold">{day.label}</h3>
                  <div className="mt-3 grid gap-3">
                    {foodMenuMeals.map((meal) => {
                      const entry = property.foodMenu?.[day.key]?.[meal.key];

                      return (
                        <div key={meal.key} className="text-sm">
                          <p className="flex items-center gap-2 font-medium">
                            <Utensils className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                            {meal.label} | {entry?.time || meal.defaultTime}
                          </p>
                          <p className="mt-1 text-muted-foreground">
                            {entry?.items.length ? entry.items.join(", ") : "No items listed"}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              Food menu has not been configured.
            </p>
          )}
        </SectionCard>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <SectionCard id="leads" title="Recent leads" description="Latest seeker requests for this property.">
          {property.leads.length > 0 ? (
            <div className="grid gap-3">
              {property.leads.map((lead) => (
                <div key={lead.id} className="rounded-lg border p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{lead.name}</p>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(lead.status)}`}>
                      {adminLeadStatusLabels[lead.status] ?? lead.status}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    {leadTypeLabels[lead.type] ?? lead.type} | {lead.phone}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDate(lead.createdAt)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No leads yet.
            </p>
          )}
        </SectionCard>

        <SectionCard id="visits" title="Visit bookings" description="Recent site visit requests and outcomes.">
          {property.visitBookings.length > 0 ? (
            <div className="grid gap-3">
              {property.visitBookings.map((visit) => (
                <div key={visit.id} className="rounded-lg border p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{visit.name}</p>
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusTone(visit.status)}`}>
                      {formatStatus(visit.status)}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{visit.phone}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {visit.preferredAt ? formatDate(visit.preferredAt) : formatDate(visit.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
              No visit bookings yet.
            </p>
          )}
        </SectionCard>
      </section>

      <SectionCard title="Operational checklist" description="Use this before submitting or improving the listing.">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border p-4">
            <ClipboardList className="h-5 w-5 text-blue-600" aria-hidden="true" />
            <p className="mt-3 font-semibold">Listing quality</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {images.length >= 6 ? "Photo coverage is good." : "Add at least 6 clear photos."}
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <BedDouble className="h-5 w-5 text-purple-600" aria-hidden="true" />
            <p className="mt-3 font-semibold">Room readiness</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {property.roomTypes.length} room types configured.
            </p>
          </div>
          <div className="rounded-lg border p-4">
            <CalendarCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <p className="mt-3 font-semibold">Next action</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {property.status === "REJECTED"
                ? property.rejectedReason ?? "Resolve admin corrections."
                : property.status === "DRAFT"
                  ? "Submit for admin review when ready."
                  : "Keep availability and photos updated."}
            </p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
