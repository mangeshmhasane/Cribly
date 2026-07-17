import Link from "next/link";
import { ownerPlanLabels, ownerVerificationStatusLabels } from "../owner-labels";
import {
  adminOwnerAccountStatusOptions,
  adminOwnerPlanOptions,
  adminOwnerVerificationStatusOptions,
  type AdminOwnerFilters,
} from "../search-params";

type AdminOwnerFiltersProps = {
  filters: AdminOwnerFilters;
  resultCount: number;
};

function formatAccountStatus(status: string) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function AdminOwnerFilters({ filters, resultCount }: AdminOwnerFiltersProps) {
  return (
    <form action="/admin/owners" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">Owner controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resultCount} owners match the current view.
          </p>
        </div>
        <Link
          href="/admin/owners"
          className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
        >
          Clear
        </Link>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_190px_160px_160px]">
        <input
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Search owner, phone, email, business"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <select
          name="verificationStatus"
          defaultValue={filters.verificationStatus ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All verification</option>
          {adminOwnerVerificationStatusOptions.map((status) => (
            <option key={status} value={status}>
              {ownerVerificationStatusLabels[status]}
            </option>
          ))}
        </select>
        <select
          name="plan"
          defaultValue={filters.plan ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All packages</option>
          {adminOwnerPlanOptions.map((plan) => (
            <option key={plan} value={plan}>
              {ownerPlanLabels[plan]}
            </option>
          ))}
        </select>
        <select
          name="accountStatus"
          defaultValue={filters.accountStatus ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All accounts</option>
          {adminOwnerAccountStatusOptions.map((status) => (
            <option key={status} value={status}>
              {formatAccountStatus(status)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Apply filters
        </button>
      </div>
    </form>
  );
}
