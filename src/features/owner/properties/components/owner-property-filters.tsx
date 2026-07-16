import Link from "next/link";
import { propertyTypeLabels, propertyTypeOptions } from "../validation";
import {
  ownerPropertyStatusLabels,
  ownerPropertyStatusOptions,
  type OwnerPropertyFilters,
} from "../search-params";

type OwnerPropertyFiltersProps = {
  filters: OwnerPropertyFilters;
  resultCount: number;
  totalProperties: number;
  propertyLimit: number;
  whatsappLeadAccess: boolean;
  leadExportAccess: boolean;
};

function getUsagePercent(total: number, limit: number) {
  if (limit <= 0) {
    return total > 0 ? 100 : 0;
  }

  return Math.min(100, Math.round((total / limit) * 100));
}

export function OwnerPropertyFilters({
  filters,
  resultCount,
  totalProperties,
  propertyLimit,
  whatsappLeadAccess,
  leadExportAccess,
}: OwnerPropertyFiltersProps) {
  const usagePercent = getUsagePercent(totalProperties, propertyLimit);

  return (
    <section className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form action="/owner/properties" className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-normal">
                Property controls
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {resultCount} listing{resultCount === 1 ? "" : "s"} found
              </p>
            </div>
            <Link href="/owner/properties" className="text-sm font-medium hover:underline">
              Clear filters
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_170px_auto]">
            <label className="grid gap-1 text-sm font-medium">
              Search
              <input
                name="q"
                defaultValue={filters.q ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                placeholder="Property, city, locality, landmark"
              />
            </label>

            <label className="grid gap-1 text-sm font-medium">
              Status
              <select
                name="status"
                defaultValue={filters.status ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">All status</option>
                {ownerPropertyStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {ownerPropertyStatusLabels[status]}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-sm font-medium">
              Type
              <select
                name="propertyType"
                defaultValue={filters.propertyType ?? ""}
                className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">All types</option>
                {propertyTypeOptions.map((type) => (
                  <option key={type} value={type}>
                    {propertyTypeLabels[type]}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="h-10 self-end rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Apply
            </button>
          </div>
        </form>

        <div className="grid gap-3 rounded-md border bg-background p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Package usage</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {totalProperties} of {propertyLimit} listing slots used
              </p>
            </div>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold">
              {usagePercent}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${usagePercent}%` }} />
          </div>
          <div className="grid gap-1 text-xs text-muted-foreground">
            <span>WhatsApp leads: {whatsappLeadAccess ? "Enabled" : "Disabled"}</span>
            <span>Lead export: {leadExportAccess ? "Enabled" : "Disabled"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
