import Link from "next/link";
import { formatDate, formatInr } from "@/lib/format";
import type { OwnerPropertyListItem } from "../queries";
import { ownerPropertyStatusLabels } from "../search-params";
import { propertyTypeLabels } from "../validation";
import { OwnerPropertyDeleteForm } from "./owner-property-delete-form";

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
    <div className="overflow-hidden rounded-lg border bg-card">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-4 py-3 font-medium">Property</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Min price</th>
            <th className="px-4 py-3 font-medium">Beds</th>
            <th className="px-4 py-3 font-medium">Performance</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="px-4 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {properties.map((property) => (
            <tr key={property.id} className="border-t">
              <td className="px-4 py-4">
                <p className="font-medium">{property.title}</p>
                <p className="mt-1 text-muted-foreground">
                  {property.locality}, {property.city}
                </p>
                {property.rejectedReason ? (
                  <p className="mt-2 text-xs text-destructive">{property.rejectedReason}</p>
                ) : null}
              </td>
              <td className="px-4 py-4">
                <span
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusClass(
                    property.status,
                  )}`}
                >
                  {ownerPropertyStatusLabels[property.status] ?? property.status}
                </span>
                {property.isVerified ? (
                  <p className="mt-2 text-xs font-medium text-emerald-700">Verified</p>
                ) : null}
              </td>
              <td className="px-4 py-4">
                {propertyTypeLabels[property.propertyType] ?? property.propertyType}
              </td>
              <td className="px-4 py-4">
                {property.minPriceNumber !== null
                  ? formatInr(property.minPriceNumber)
                  : "Not listed"}
              </td>
              <td className="px-4 py-4">
                <p>{property.availableBeds !== null ? property.availableBeds : "Not listed"}</p>
                {property.totalBeds !== null ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    of {property.totalBeds} total
                  </p>
                ) : null}
              </td>
              <td className="px-4 py-4">
                <div className="grid gap-1 text-xs">
                  <span className="font-semibold">{property.leadCounts.total} total leads</span>
                  <span className="text-muted-foreground">
                    {property.leadCounts.new} new | {property.leadCounts.contacted} contacted
                  </span>
                  <span className="text-muted-foreground">
                    {property.leadCounts.visitScheduled} visits | {property.leadCounts.booked} booked
                  </span>
                </div>
              </td>
              <td className="px-4 py-4">{formatDate(property.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
                <div className="flex flex-col items-end gap-2">
                  {property.status === "APPROVED" ? (
                    <Link
                      href={`/pgs/${property.slug}`}
                      className="font-medium hover:underline"
                    >
                      View public
                    </Link>
                  ) : null}
                  {property.canEdit ? (
                    <Link
                      href={`/owner/properties/${property.id}/edit`}
                      className="font-medium text-foreground hover:underline"
                    >
                      Edit
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">Under review</span>
                  )}
                  <OwnerPropertyDeleteForm propertyId={property.id} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
