import Link from "next/link";
import {
  adminLeadStatusLabels,
  adminLeadStatusOptions,
  leadTypeLabels,
} from "../admin-lead-status";
import { adminLeadTypeOptions, type AdminLeadFilters } from "../search-params";

type AdminLeadFiltersProps = {
  filters: AdminLeadFilters;
  resultCount: number;
};

export function AdminLeadFilters({ filters, resultCount }: AdminLeadFiltersProps) {
  return (
    <form action="/admin/leads" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">Lead controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resultCount} lead{resultCount === 1 ? "" : "s"} found
          </p>
        </div>
        <Link href="/admin/leads" className="text-sm font-medium hover:underline">
          Clear filters
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_190px_190px_auto]">
        <label className="grid gap-1 text-sm font-medium">
          Search
          <input
            name="q"
            defaultValue={filters.q ?? ""}
            className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Seeker, phone, property, owner, area"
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
            {adminLeadStatusOptions.map((status) => (
              <option key={status} value={status}>
                {adminLeadStatusLabels[status]}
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
            {adminLeadTypeOptions.map((type) => (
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
