import Link from "next/link";
import { formatDate, formatInr } from "@/lib/format";
import type { OwnerPropertyListItem } from "../queries";

type OwnerPropertyTableProps = {
  properties: OwnerPropertyListItem[];
};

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
            <th className="px-4 py-3 font-medium">Min price</th>
            <th className="px-4 py-3 font-medium">Beds</th>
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
              <td className="px-4 py-4">
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                  {property.status.replaceAll("_", " ")}
                </span>
              </td>
              <td className="px-4 py-4">
                {property.minPriceNumber !== null
                  ? formatInr(property.minPriceNumber)
                  : "Not listed"}
              </td>
              <td className="px-4 py-4">
                {property.availableBeds !== null ? property.availableBeds : "Not listed"}
              </td>
              <td className="px-4 py-4">{formatDate(property.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
