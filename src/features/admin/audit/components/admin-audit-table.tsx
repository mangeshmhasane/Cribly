import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { AdminAuditLogItem } from "../queries";

type AdminAuditTableProps = {
  logs: AdminAuditLogItem[];
};

function formatAction(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getEntityHref(entityType: string, entityId: string | null) {
  if (!entityId) {
    return null;
  }

  if (entityType === "Property") {
    return `/admin/properties/${entityId}`;
  }

  if (entityType === "Lead") {
    return `/admin/leads/${entityId}`;
  }

  if (entityType === "OwnerProfile") {
    return `/admin/owners/${entityId}`;
  }

  if (entityType === "OwnerPackageRequest") {
    return "/admin/owners/package-requests";
  }

  return null;
}

function summarizeMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return [];
  }

  const source = metadata as Record<string, unknown>;
  const rows: Array<{ label: string; value: string }> = [];

  for (const [key, value] of Object.entries(source)) {
    if (value === null || value === undefined) {
      continue;
    }

    if (key === "previous" || key === "next") {
      rows.push({
        label: key,
        value: "Values captured",
      });
      continue;
    }

    const formatted =
      typeof value === "object"
        ? JSON.stringify(value)
        : String(value);

    rows.push({
      label: key,
      value: formatted.length > 90 ? `${formatted.slice(0, 90)}...` : formatted,
    });
  }

  return rows.slice(0, 5);
}

export function AdminAuditTable({ logs }: AdminAuditTableProps) {
  if (logs.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
        No history entries match these filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[980px] border-collapse text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-4 py-3 font-medium">When</th>
            <th className="px-4 py-3 font-medium">Action</th>
            <th className="px-4 py-3 font-medium">Entity</th>
            <th className="px-4 py-3 font-medium">Actor</th>
            <th className="px-4 py-3 font-medium">Details</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => {
            const href = getEntityHref(log.entityType, log.entityId);
            const metadataRows = summarizeMetadata(log.metadata);
            const actorName =
              log.adminUser?.name ?? log.adminUser?.email ?? log.actorId ?? log.actorType;

            return (
              <tr key={log.id} className="border-t align-top">
                <td className="px-4 py-4">
                  <p className="font-medium">{formatDate(log.createdAt)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(log.createdAt)}
                  </p>
                </td>
                <td className="px-4 py-4">
                  <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                    {formatAction(log.action)}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <p className="font-medium">{log.entityType}</p>
                  {href ? (
                    <Link href={href} className="mt-1 block text-xs text-primary hover:underline">
                      Open record
                    </Link>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {log.entityId ?? "No entity ID"}
                    </p>
                  )}
                </td>
                <td className="px-4 py-4">
                  <p className="font-medium">{actorName}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{log.actorType}</p>
                </td>
                <td className="px-4 py-4">
                  {metadataRows.length > 0 ? (
                    <div className="grid gap-1">
                      {metadataRows.map((row) => (
                        <p key={row.label} className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {formatAction(row.label)}:
                          </span>{" "}
                          {row.value}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">No extra details</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
