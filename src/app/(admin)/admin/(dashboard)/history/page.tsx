import { PageHeader } from "@/components/layout/page-header";
import { AdminAuditFilters } from "@/features/admin/audit/components/admin-audit-filters";
import { AdminAuditTable } from "@/features/admin/audit/components/admin-audit-table";
import { getAdminAuditHistory } from "@/features/admin/audit/queries";
import {
  parseAdminAuditFilters,
  type AdminAuditSearchParamsInput,
} from "@/features/admin/audit/search-params";

type AdminHistoryPageProps = {
  searchParams: Promise<AdminAuditSearchParamsInput>;
};

function formatLabel(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function SummaryCard({
  title,
  value,
  helper,
}: {
  title: string;
  value: string | number;
  helper: string;
}) {
  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{helper}</p>
    </div>
  );
}

export default async function AdminHistoryPage({ searchParams }: AdminHistoryPageProps) {
  const filters = parseAdminAuditFilters(await searchParams);
  const history = await getAdminAuditHistory(filters);
  const topEntity = history.entityCounts[0];
  const topAction = history.actionCounts[0];
  const adminActorCount =
    history.actorCounts.find((row) => row.actorType === "ADMIN")?.count ?? 0;

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Admin control center"
        title="History"
        description="Review admin actions, owner controls, property moderation, lead assignments, and package changes from one place."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <SummaryCard
          title="Matching events"
          value={history.totalCount}
          helper="Latest 100 entries are shown below"
        />
        <SummaryCard
          title="Top entity"
          value={topEntity?.entityType ?? "None"}
          helper={topEntity ? `${topEntity.count} matching events` : "No events yet"}
        />
        <SummaryCard
          title="Admin actions"
          value={adminActorCount}
          helper={
            topAction
              ? `Most common: ${formatLabel(topAction.action)}`
              : "No action data yet"
          }
        />
      </div>

      <AdminAuditFilters
        filters={filters}
        actionOptions={history.actionOptions}
        resultCount={history.logs.length}
      />

      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Audit trail</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every row is a recorded system or admin event.
            </p>
          </div>
          {history.totalCount > history.logs.length ? (
            <p className="text-sm text-muted-foreground">
              Showing {history.logs.length} of {history.totalCount}
            </p>
          ) : null}
        </div>
        <AdminAuditTable logs={history.logs} />
      </section>
    </div>
  );
}
