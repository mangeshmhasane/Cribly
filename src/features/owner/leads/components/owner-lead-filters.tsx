import Link from "next/link";
import {
  ownerLeadStatusLabels,
  ownerLeadStatusOptions,
} from "../lead-status";
import type { OwnerLeadFilters } from "../search-params";

type OwnerLeadFiltersProps = {
  filters: OwnerLeadFilters;
};

export function OwnerLeadFilters({ filters }: OwnerLeadFiltersProps) {
  return (
    <form action="/owner/leads" className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4">
      <label className="grid gap-2 text-sm">
        <span className="font-medium">Status</span>
        <select
          name="status"
          defaultValue={filters.status ?? ""}
          className="h-10 min-w-48 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All leads</option>
          {ownerLeadStatusOptions.map((status) => (
            <option key={status} value={status}>
              {ownerLeadStatusLabels[status]}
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

      <Link href="/owner/leads" className="pb-2 text-sm text-muted-foreground hover:text-foreground">
        Clear
      </Link>
    </form>
  );
}
