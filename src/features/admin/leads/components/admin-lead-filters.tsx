import Link from "next/link";
import { adminLeadStatusLabels, adminLeadStatusOptions } from "../admin-lead-status";
import type { AdminLeadFilters } from "../search-params";

type AdminLeadFiltersProps = {
  filters: AdminLeadFilters;
};

export function AdminLeadFilters({ filters }: AdminLeadFiltersProps) {
  return (
    <form action="/admin/leads" className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Status</span>
        <select
          name="status"
          defaultValue={filters.status ?? ""}
          className="h-10 min-w-48 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All leads</option>
          {adminLeadStatusOptions.map((status) => (
            <option key={status} value={status}>
              {adminLeadStatusLabels[status]}
            </option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        Apply
      </button>
      <Link href="/admin/leads" className="pb-2 text-sm text-muted-foreground hover:text-foreground">
        Clear
      </Link>
    </form>
  );
}
