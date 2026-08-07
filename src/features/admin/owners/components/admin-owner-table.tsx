import Link from "next/link";
import { formatDate } from "@/lib/format";
import type { AdminOwnerListItem } from "../queries";
import { ownerPlanLabels, ownerVerificationStatusLabels } from "../owner-labels";

type AdminOwnerTableProps = {
  owners: AdminOwnerListItem[];
};

function getStatusClass(status: string) {
  if (status === "VERIFIED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "SUSPENDED" || status === "REJECTED") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-amber-50 text-amber-700";
}

export function AdminOwnerTable({ owners }: AdminOwnerTableProps) {
  if (owners.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No owners found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          New owner signups will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[1040px] border-collapse text-sm">
        <thead className="bg-muted text-left">
          <tr>
            <th className="px-4 py-3 font-medium">Owner</th>
            <th className="px-4 py-3 font-medium">Verification</th>
            <th className="px-4 py-3 font-medium">Package</th>
            <th className="px-4 py-3 font-medium">Properties</th>
            <th className="px-4 py-3 font-medium">Leads</th>
            <th className="px-4 py-3 font-medium">Rights</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="px-4 py-3 text-right font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {owners.map((owner) => (
            <tr key={owner.id} className="border-t">
              <td className="px-4 py-4">
                <p className="font-medium">{owner.ownerName}</p>
                <p className="mt-1 text-muted-foreground">
                  {owner.contactPhone ?? owner.user.phone ?? "Phone not listed"}
                </p>
                <p className="text-muted-foreground">
                  {owner.contactEmail ?? owner.user.email ?? "Email not listed"}
                </p>
              </td>
              <td className="px-4 py-4">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(
                    owner.verificationStatus,
                  )}`}
                >
                  {ownerVerificationStatusLabels[owner.verificationStatus]}
                </span>
              </td>
              <td className="px-4 py-4">
                <p className="font-medium">{ownerPlanLabels[owner.plan]}</p>
                <p className="text-xs text-muted-foreground">
                  Limit: {owner.propertyLimit} properties
                </p>
              </td>
              <td className="px-4 py-4">{owner._count.properties}</td>
              <td className="px-4 py-4">{owner._count.leads}</td>
              <td className="px-4 py-4">
                <div className="grid gap-1 text-xs text-muted-foreground">
                  <span>WhatsApp: {owner.whatsappLeadAccess ? "On" : "Off"}</span>
                  <span>Export: {owner.leadExportAccess ? "On" : "Off"}</span>
                </div>
              </td>
              <td className="px-4 py-4">{formatDate(owner.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
                <Link
                  href={`/admin/owners/${owner.id}`}
                  className="font-medium hover:underline"
                >
                  Manage
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
