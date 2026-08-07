import Link from "next/link";
import { formatDate, formatInr } from "@/lib/format";
import { adminPropertyStatusLabels, propertyTypeLabels } from "../admin-property-labels";
import type { AdminPropertyListItem } from "../queries";

type AdminPropertyTableProps = {
  properties: AdminPropertyListItem[];
};

export function AdminPropertyTable({ properties }: AdminPropertyTableProps) {
  if (properties.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No properties found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Submitted owner listings will appear here for review.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[980px] border-collapse text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-4 py-3 font-medium">Property</th>
            <th className="px-4 py-3 font-medium">Owner</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Flags</th>
            <th className="px-4 py-3 font-medium">Min price</th>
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
              </td>
              <td className="px-4 py-4">{property.ownerName}</td>
              <td className="px-4 py-4">
                {propertyTypeLabels[property.propertyType] ?? property.propertyType}
              </td>
              <td className="px-4 py-4">
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                  {adminPropertyStatusLabels[property.status] ?? property.status}
                </span>
              </td>
              <td className="px-4 py-4">
                <div className="flex flex-wrap gap-1">
                  {property.isVerified ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                      Verified
                    </span>
                  ) : null}
                  {property.isFeatured ? (
                    <span className="rounded-full bg-orange-50 px-2 py-1 text-xs font-semibold text-orange-700">
                      Featured
                    </span>
                  ) : null}
                  {!property.isVerified && !property.isFeatured ? (
                    <span className="text-xs text-muted-foreground">None</span>
                  ) : null}
                </div>
              </td>
              <td className="px-4 py-4">
                {property.minPriceNumber !== null
                  ? formatInr(property.minPriceNumber)
                  : "Not listed"}
              </td>
              <td className="px-4 py-4">{formatDate(property.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
                <Link
                  href={`/admin/properties/${property.id}`}
                  className="font-medium hover:underline"
                >
                  Review
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
