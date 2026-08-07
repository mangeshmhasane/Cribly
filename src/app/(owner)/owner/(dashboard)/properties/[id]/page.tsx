import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  BedDouble,
  CalendarCheck,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Eye,
  History,
  Home,
  IndianRupee,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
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
import { getPropertyImageSettings } from "@/features/platform/settings";
import {
  chargeTypeLabels,
  genderAllowedLabels,
  propertyTypeLabels,
  sharingTypeLabels,
} from "@/features/owner/properties/validation";
import { OwnerPropertyAvailabilityForm } from "@/features/owner/properties/components/owner-property-availability-form";
import { OwnerPropertyGallery } from "@/features/owner/properties/components/owner-property-gallery";
import { OwnerPropertyImageManager } from "@/features/owner/properties/components/owner-property-image-manager";
import { ownerPropertyStatusLabels } from "@/features/owner/properties/search-params";
import { getOwnerPropertyDetail } from "@/features/owner/properties/queries";
import {
  buildPropertyCorrectionNote,
  getPropertyReviewChecklist,
  getPropertyReviewSummary,
} from "@/features/properties/review-checklist";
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

function formatAuditAction(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getTimelineNote(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const source = metadata as Record<string, unknown>;
  const note = source.note ?? source.suggestedCorrectionNote;

  return typeof note === "string" && note.length > 0 ? note : null;
}

function getWhatsAppNumber(phone: string) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 10) {
    return `91${digits}`;
  }

  return digits;
}

export default async function OwnerPropertyDetailPage({ params }: OwnerPropertyDetailPageProps) {
  const { id } = await params;
  const [property, imageSettings] = await Promise.all([
    getOwnerPropertyDetail(id),
    getPropertyImageSettings(),
  ]);

  if (!property) {
    notFound();
  }

  const images = property.images;
  const amenityGroups = Map.groupBy(property.amenities, (amenity) => amenity.category ?? "Other");
  const totalRoomBeds = property.roomTypes.reduce(
    (total, roomType) => total + (roomType.totalBeds ?? 0),
    0,
  );
  const totalAvailableBeds = property.roomTypes.reduce(
    (total, roomType) => total + (roomType.availableBeds ?? 0),
    0,
  );
  const ownerAvailableSlots = property.availableBeds ?? totalAvailableBeds;
  const occupancy =
    totalRoomBeds > 0
      ? Math.max(0, Math.round(((totalRoomBeds - totalAvailableBeds) / totalRoomBeds) * 100))
      : null;
  const mapQuery = encodeURIComponent(`${property.address}, ${property.locality}, ${property.city}`);
  const reviewChecklist = getPropertyReviewChecklist(property);
  const reviewSummary = getPropertyReviewSummary(reviewChecklist);
  const correctionNote = buildPropertyCorrectionNote(reviewChecklist);
  const openIssues = [...reviewSummary.requiredIssues, ...reviewSummary.recommendedIssues];
  const canEdit = ["DRAFT", "REJECTED", "APPROVED"].includes(property.status);
  const showCorrectionGuide =
    property.status === "REJECTED" ||
    openIssues.length > 0 ||
    property.moderationTimeline.length > 0;

  return (
    <div className="grid gap-6">
      <section className="grid gap-3 rounded-lg border bg-white p-4 shadow-sm md:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-normal text-muted-foreground">
              Property snapshot
            </p>
            <h1 className="mt-1 truncate text-xl font-semibold">{property.title}</h1>
            <p className="mt-1 flex items-start gap-1 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <span className="line-clamp-2">
                {property.locality}, {property.city}
              </span>
            </p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusTone(property.status)}`}>
            {ownerPropertyStatusLabels[property.status] ?? property.status}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-blue-50 p-3">
            <p className="text-xs text-blue-700">Available</p>
            <p className="mt-1 text-lg font-semibold text-blue-950">{ownerAvailableSlots}</p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-3">
            <p className="text-xs text-emerald-700">Leads</p>
            <p className="mt-1 text-lg font-semibold text-emerald-950">{property.leadCounts.total}</p>
          </div>
          <div className="rounded-lg bg-purple-50 p-3">
            <p className="text-xs text-purple-700">Photos</p>
            <p className="mt-1 text-lg font-semibold text-purple-950">{images.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/owner/properties/${property.id}/edit`}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-semibold text-white"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Link>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold"
          >
            <MapPin className="h-4 w-4 text-blue-600" aria-hidden="true" />
            Map
          </a>
        </div>
      </section>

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
            label={occupancy !== null ? "Occupancy" : "Available slots"}
            value={occupancy !== null ? totalRoomBeds - totalAvailableBeds : ownerAvailableSlots}
            total={occupancy !== null ? Math.max(totalRoomBeds, 1) : Math.max(ownerAvailableSlots, 1)}
            tone="bg-blue-600"
          />
          <ProgressRow
            label="Owner availability"
            value={ownerAvailableSlots}
            total={Math.max(ownerAvailableSlots, 1)}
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

      <section className="grid gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-5">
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
          value={
            totalRoomBeds > 0
              ? `${totalAvailableBeds} / ${totalRoomBeds}`
              : `${ownerAvailableSlots} available`
          }
          helper={occupancy !== null ? `${occupancy}% occupied` : "Owner-updated availability"}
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

      {showCorrectionGuide ? (
        <SectionCard
          title="Admin correction guide"
          description="Use this to understand approval status and what needs to be fixed before resubmission."
          action={
            canEdit ? (
              <Link
                href={`/owner/properties/${property.id}/edit`}
                className="inline-flex h-9 items-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Fix listing
              </Link>
            ) : null
          }
        >
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
            <div className="grid gap-3">
              {property.rejectedReason ? (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
                  <p className="flex items-center gap-2 font-semibold text-rose-800">
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    Admin note
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm text-rose-800">
                    {property.rejectedReason}
                  </p>
                </div>
              ) : null}

              <div className="rounded-lg border bg-slate-50 p-4">
                <p className="font-semibold">
                  Readiness: {reviewSummary.passed}/{reviewSummary.total} checks complete
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Required checks: {reviewSummary.requiredPassed}/{reviewSummary.requiredTotal}
                  {reviewSummary.canApprove ? " complete." : " complete. Required fixes should be handled first."}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {reviewChecklist.map((item) => {
                  const Icon = item.ok ? CheckCircle2 : CircleAlert;

                  return (
                    <div key={item.key} className="flex gap-3 rounded-lg border p-3">
                      <Icon
                        className={
                          item.ok
                            ? "mt-0.5 h-5 w-5 text-emerald-600"
                            : "mt-0.5 h-5 w-5 text-amber-600"
                        }
                        aria-hidden="true"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-medium">{item.label}</p>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold capitalize text-muted-foreground">
                            {item.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {item.ok ? "Looks good." : item.ownerFix}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {openIssues.length > 0 ? (
                <div className="rounded-lg border bg-background p-4">
                  <p className="font-semibold">Suggested resubmission note</p>
                  <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                    {correctionNote}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="rounded-lg border p-4">
              <p className="flex items-center gap-2 font-semibold">
                <History className="h-4 w-4 text-blue-600" aria-hidden="true" />
                Review history
              </p>
              {property.moderationTimeline.length > 0 ? (
                <div className="mt-4 grid gap-4">
                  {property.moderationTimeline.map((item) => {
                    const note = getTimelineNote(item.metadata);

                    return (
                      <div key={item.id} className="border-l-2 border-primary/30 pl-3">
                        <div className="flex flex-wrap justify-between gap-2">
                          <p className="text-sm font-semibold">{formatAuditAction(item.action)}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(item.createdAt)}</p>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          By {item.adminUser?.name ?? item.adminUser?.email ?? "System"}
                        </p>
                        {note ? (
                          <p className="mt-2 whitespace-pre-line rounded-md bg-muted p-2 text-xs text-muted-foreground">
                            {note}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                  No admin moderation activity yet.
                </p>
              )}
            </div>
          </div>
        </SectionCard>
      ) : null}

      <section className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <OwnerPropertyAvailabilityForm
          propertyId={property.id}
          availableBeds={property.availableBeds}
        />
        <OwnerPropertyImageManager
          propertyId={property.id}
          propertyTitle={property.title}
          images={images}
          imageLimit={imageSettings.maxImages}
          maxImageSizeMb={imageSettings.maxImageSizeMb}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_380px]">
        <SectionCard
          title="Photos"
          description={`${images.length} uploaded photos. The first photo is used as the public cover image.`}
        >
          <OwnerPropertyGallery images={images} title={property.title} />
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

      <nav className="sticky top-[4.25rem] z-20 -mx-4 flex gap-2 overflow-x-auto border-y bg-slate-50/95 px-4 py-3 backdrop-blur md:top-0 md:mx-0 md:px-0">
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
            className="shrink-0 rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm hover:border-primary"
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
                <div className="flex items-start justify-between gap-3 md:block">
                  <h3 className="font-semibold">
                    {roomType.displayName ?? sharingTypeLabels[roomType.sharingType]}
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 md:hidden">
                    {roomType.availableBeds ?? 0} available
                  </span>
                </div>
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
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
            {property.rules.map((rule) => (
              <div key={rule.id} className="rounded-lg border p-3 md:p-4">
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
                <div key={lead.id} className="rounded-lg border p-3 text-sm md:p-4">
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
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Call
                    </a>
                    <a
                      href={`https://wa.me/${getWhatsAppNumber(lead.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-accent"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      WhatsApp
                    </a>
                    <Link
                      href={`/owner/leads/${lead.id}`}
                      className="inline-flex h-9 items-center justify-center rounded-md border px-3 text-xs font-semibold hover:bg-accent"
                    >
                      Details
                    </Link>
                  </div>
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
                <div key={visit.id} className="rounded-lg border p-3 text-sm md:p-4">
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
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`tel:${visit.phone}`}
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-slate-950 px-3 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Call
                    </a>
                    <a
                      href={`https://wa.me/${getWhatsAppNumber(visit.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold hover:bg-accent"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                      WhatsApp
                    </a>
                  </div>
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
