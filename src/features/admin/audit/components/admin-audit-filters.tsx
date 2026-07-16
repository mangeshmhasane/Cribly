import {
  adminAuditActorTypeOptions,
  adminAuditEntityTypeOptions,
  type AdminAuditFilters,
} from "../search-params";

type AdminAuditFiltersProps = {
  filters: AdminAuditFilters;
  actionOptions: string[];
  resultCount: number;
};

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function AdminAuditFilters({
  filters,
  actionOptions,
  resultCount,
}: AdminAuditFiltersProps) {
  return (
    <form action="/admin/history" className="grid gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-normal">History controls</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Showing latest {resultCount} audit events.
          </p>
        </div>
        <a
          href="/admin/history"
          className="inline-flex h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-accent"
        >
          Clear
        </a>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_180px_160px]">
        <input
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Search action, admin, or entity ID"
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />

        <select
          name="action"
          defaultValue={filters.action ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All actions</option>
          {actionOptions.map((action) => (
            <option key={action} value={action}>
              {formatLabel(action)}
            </option>
          ))}
        </select>

        <select
          name="entityType"
          defaultValue={filters.entityType ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All entities</option>
          {adminAuditEntityTypeOptions.map((entityType) => (
            <option key={entityType} value={entityType}>
              {entityType}
            </option>
          ))}
        </select>

        <select
          name="actorType"
          defaultValue={filters.actorType ?? ""}
          className="h-10 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">All actors</option>
          {adminAuditActorTypeOptions.map((actorType) => (
            <option key={actorType} value={actorType}>
              {formatLabel(actorType)}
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
