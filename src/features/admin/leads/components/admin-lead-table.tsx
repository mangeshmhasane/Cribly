import Link from "next/link";
import { formatDate } from "@/lib/format";
import { adminLeadStatusLabels, leadTypeLabels } from "../admin-lead-status";
import type { AdminLeadListItem } from "../queries";

type AdminLeadTableProps = {
  leads: AdminLeadListItem[];
};

export function AdminLeadTable({ leads }: AdminLeadTableProps) {
  if (leads.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No leads found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Platform inquiries will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[920px] border-collapse text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-4 py-3 font-medium">Seeker</th>
            <th className="px-4 py-3 font-medium">Property</th>
            <th className="px-4 py-3 font-medium">Owner</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id} className="border-t">
              <td className="px-4 py-4">
                <p className="font-medium">{lead.name}</p>
                <p className="mt-1 text-muted-foreground">{lead.phone}</p>
                {lead.email ? <p className="text-muted-foreground">{lead.email}</p> : null}
              </td>
              <td className="px-4 py-4">
                <p>
                  {lead.property
                    ? `${lead.property.title}, ${lead.property.locality}`
                    : "Not linked"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.property?.city ?? lead.preferredLocality ?? "Area not specified"}
                </p>
              </td>
              <td className="px-4 py-4">{lead.ownerName}</td>
              <td className="px-4 py-4">
                <p>{leadTypeLabels[lead.type] ?? lead.type}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.sourcePage.replace(/_/g, " ").toLowerCase()}
                </p>
              </td>
              <td className="px-4 py-4">
                <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                  {adminLeadStatusLabels[lead.status as keyof typeof adminLeadStatusLabels] ??
                    lead.status}
                </span>
              </td>
              <td className="px-4 py-4">
                <p>{formatDate(lead.createdAt)}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {lead.assignedAdmin?.name ?? "Unassigned"}
                </p>
              </td>
              <td className="px-4 py-4 text-right">
                <Link
                  href={`/admin/leads/${lead.id}`}
                  className="font-medium hover:underline"
                >
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
