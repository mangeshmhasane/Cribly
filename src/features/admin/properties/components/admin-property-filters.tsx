import Link from "next/link";
import {
  adminPropertyFlagLabels,
  adminPropertyFlagOptions,
  adminPropertyStatusOptions,
  adminPropertyTypeOptions,
  type AdminPropertyFilters,
} from "../search-params";
import {
  adminPropertyStatusLabels,
  propertyTypeLabels,
} from "../admin-property-labels";

type AdminPropertyFiltersProps = {
  filters: AdminPropertyFilters;
  resultCount: number;
};

function hiddenValue(value: unknown) {
  return value === undefined || value === null ? "" : String(value);
}

export function AdminPropertyFilters({ filters, resultCount }: AdminPropertyFiltersProps) {
  return (
    <form action="/admin/properties" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">Property controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resultCount} listing{resultCount === 1 ? "" : "s"} found
          </p>
        </div>
        <Link href="/admin/properties" className="text-sm font-medium hover:underline">
          Clear filters
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_180px_160px_150px_auto]">
        <label className="grid gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={filters.q ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Property, owner, city, locality"
          />
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Status
          <select
            name="status"
            defaultValue={hiddenValue(filters.status)}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All status</option>
            {adminPropertyStatusOptions.map((status) => (
              <option key={status} value={status}>
                {adminPropertyStatusLabels[status]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Type
          <select
            name="propertyType"
            defaultValue={hiddenValue(filters.propertyType)}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All types</option>
            {adminPropertyTypeOptions.map((type) => (
              <option key={type} value={type}>
                {propertyTypeLabels[type]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Flag
          <select
            name="flag"
            defaultValue={hiddenValue(filters.flag)}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All flags</option>
            {adminPropertyFlagOptions.map((flag) => (
              <option key={flag} value={flag}>
                {adminPropertyFlagLabels[flag]}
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
  );
}
