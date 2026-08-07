import Link from "next/link";
import {
  BadgeCheck,
  BedDouble,
  Eye,
  MapPin,
  Pencil,
  UsersRound,
} from "lucide-react";
import { formatDate, formatInr } from "@/lib/format";
import type { OwnerPropertyListItem } from "../queries";
import { ownerPropertyStatusLabels } from "../search-params";
import { propertyTypeLabels } from "../validation";

type OwnerPropertyTableProps = {
  properties: OwnerPropertyListItem[];
};

function getStatusClass(status: string) {
  if (status === "APPROVED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "REJECTED" || status === "ARCHIVED") {
    return "bg-rose-50 text-rose-700";
  }

  if (status === "PENDING_REVIEW") {
    return "bg-amber-50 text-amber-700";
  }

  return "bg-secondary text-secondary-foreground";
}

export function OwnerPropertyTable({ properties }: OwnerPropertyTableProps) {
  if (properties.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No properties yet</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Create your first PG listing and save it as a draft or submit it for review.
        </p>
        <Link
          href="/owner/properties/new"
          className="mt-5 inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Create property
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:hidden">
        {properties.map((property) => {
          const rent =
            property.minPriceNumber !== null ? formatInr(property.minPriceNumber) : "Not listed";
          const leadTotal = Math.max(property.leadCounts.total, 1);
          const hotLeadPercent = Math.round(
            ((property.leadCounts.new + property.leadCounts.visitScheduled) / leadTotal) * 100,
          );

          return (
            <article key={property.id} className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="grid gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="line-clamp-2 text-lg font-semibold leading-snug">
                        {property.title}
                      </h2>
                      {property.isVerified ? (
                        <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Verified" />
                      ) : null}
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" aria-hidden="true" />
                      <span className="line-clamp-1">
                        {property.locality}, {property.city}
                      </span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${getStatusClass(
                      property.status,
                    )}`}
                  >
                    {ownerPropertyStatusLabels[property.status] ?? property.status}
                  </span>
                </div>

                {property.rejectedReason ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    <p className="font-semibold">Admin correction note</p>
                    <p className="mt-1 line-clamp-3 whitespace-pre-line">{property.rejectedReason}</p>
                  </div>
                ) : null}

                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">Rent</p>
                    <p className="mt-1 font-semibold">{rent}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">Slots</p>
                    <p className="mt-1 font-semibold">
                      {property.availableBeds !== null ? property.availableBeds : "-"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-muted-foreground">Leads</p>
                    <p className="mt-1 font-semibold">{property.leadCounts.total}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="rounded-full bg-blue-50 px-2 py-1 font-semibold text-blue-700">
                    {propertyTypeLabels[property.propertyType] ?? property.propertyType}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">
                    Updated {formatDate(property.updatedAt)}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                    {hotLeadPercent}% hot/open
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t bg-slate-50 p-3">
                <Link
                  href={`/owner/properties/${property.id}`}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
                >
                  {property.status === "REJECTED" ? "View fixes" : "Overview"}
                </Link>
                {property.canEdit ? (
                  <Link
                    href={`/owner/properties/${property.id}/edit`}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-card px-3 text-sm font-semibold"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Link>
                ) : (
                  <span className="inline-flex h-10 items-center justify-center rounded-md border bg-card px-3 text-sm text-muted-foreground">
                    Under review
                  </span>
                )}
                {property.status === "APPROVED" ? (
                  <Link
                    href={`/pgs/${property.slug}`}
                    className="col-span-2 inline-flex h-10 items-center justify-center gap-2 rounded-md border bg-card px-3 text-sm font-semibold"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    Public view
                  </Link>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden gap-4 md:grid">
      {properties.map((property) => {
        const rent =
          property.minPriceNumber !== null ? formatInr(property.minPriceNumber) : "Not listed";
        const leadTotal = Math.max(property.leadCounts.total, 1);
        const hotLeadPercent = Math.round(
          ((property.leadCounts.new + property.leadCounts.visitScheduled) / leadTotal) * 100,
        );

        return (
          <article
            key={property.id}
            className="grid gap-4 rounded-lg border bg-card p-4 shadow-sm xl:grid-cols-[1fr_auto]"
          >
            <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold">{property.title}</h2>
                  {property.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  {property.locality}, {property.city}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${getStatusClass(
                      property.status,
                    )}`}
                  >
                    {ownerPropertyStatusLabels[property.status] ?? property.status}
                  </span>
                  <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                    {propertyTypeLabels[property.propertyType] ?? property.propertyType}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    Updated {formatDate(property.updatedAt)}
                  </span>
                </div>
                {property.rejectedReason ? (
                  <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    <p className="font-semibold">Admin correction note</p>
                    <p className="mt-1 whitespace-pre-line">{property.rejectedReason}</p>
                  </div>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <BedDouble className="h-4 w-4 text-purple-600" aria-hidden="true" />
                    Availability
                  </p>
                  <p className="mt-2 text-lg font-semibold">
                    {property.availableBeds !== null
                      ? `${property.availableBeds} slots`
                      : "Not listed"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total {property.totalBeds ?? "not listed"}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-sm text-muted-foreground">Starting rent</p>
                  <p className="mt-2 text-lg font-semibold">{rent}</p>
                  <p className="text-xs text-muted-foreground">Monthly</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <UsersRound className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Leads
                  </p>
                  <p className="mt-2 text-lg font-semibold">{property.leadCounts.total}</p>
                  <p className="text-xs text-muted-foreground">{hotLeadPercent}% hot/open</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:w-44 xl:flex-col xl:items-stretch">
              {property.status === "APPROVED" ? (
                <Link
                  href={`/pgs/${property.slug}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Public view
                </Link>
              ) : null}
              <Link
                href={`/owner/properties/${property.id}`}
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {property.status === "REJECTED" ? "View fixes" : "Overview"}
              </Link>
              {property.canEdit ? (
                <Link
                  href={`/owner/properties/${property.id}/edit`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Edit
                </Link>
              ) : (
                <span className="inline-flex h-10 items-center justify-center rounded-md border px-3 text-sm text-muted-foreground">
                  Under review
                </span>
              )}
            </div>
          </article>
        );
      })}
      </div>
    </div>
  );
}
