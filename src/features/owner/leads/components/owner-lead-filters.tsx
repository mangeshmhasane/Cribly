import Link from "next/link";
import {
  leadTypeLabels,
  ownerLeadStatusLabels,
  ownerLeadStatusOptions,
} from "../lead-status";
import { ownerLeadTypeOptions, type OwnerLeadFilters } from "../search-params";

type OwnerLeadFiltersProps = {
  filters: OwnerLeadFilters;
  resultCount: number;
  leadExportAccess: boolean;
};

function buildExportHref(filters: OwnerLeadFilters) {
  const params = new URLSearchParams();

  if (filters.q) {
    params.set("q", filters.q);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.type) {
    params.set("type", filters.type);
  }

  const query = params.toString();
  return query ? `/owner/leads/export?${query}` : "/owner/leads/export";
}

export function OwnerLeadFilters({
  filters,
  resultCount,
  leadExportAccess,
}: OwnerLeadFiltersProps) {
  return (
    <form action="/owner/leads" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">Lead controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resultCount} lead{resultCount === 1 ? "" : "s"} found
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {leadExportAccess ? (
            <Link
              href={buildExportHref(filters)}
              className="text-sm font-medium hover:underline"
            >
              Export CSV
            </Link>
          ) : (
            <span className="text-sm text-muted-foreground">Export disabled</span>
          )}
          <Link href="/owner/leads" className="text-sm font-medium hover:underline">
            Clear filters
          </Link>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_190px_190px_auto]">
        <label className="grid gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={filters.q ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Seeker, phone, property, area"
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
            {ownerLeadStatusOptions.map((status) => (
              <option key={status} value={status}>
                {ownerLeadStatusLabels[status]}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-medium">
          Lead type
          <select
            name="type"
            defaultValue={filters.type ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All types</option>
            {ownerLeadTypeOptions.map((type) => (
              <option key={type} value={type}>
                {leadTypeLabels[type] ?? type}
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
