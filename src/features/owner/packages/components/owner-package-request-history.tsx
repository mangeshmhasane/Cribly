import { formatDate, formatInr } from "@/lib/format";
import type { OwnerPackagePageData } from "../queries";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
  packageRequestStatusLabels,
} from "../package-plans";

type OwnerPackageRequestHistoryProps = {
  requests: OwnerPackagePageData["packageRequests"];
};

function getStatusClass(status: string) {
  if (status === "APPROVED") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (status === "REJECTED" || status === "CANCELLED") {
    return "bg-rose-50 text-rose-700";
  }

  return "bg-amber-50 text-amber-700";
}

export function OwnerPackageRequestHistory({ requests }: OwnerPackageRequestHistoryProps) {
  return (
    <section className="grid gap-4 rounded-lg border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">Plan request history</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Track subscription renewals, upgrades, billing changes, and admin decisions.
        </p>
      </div>

      {requests.length > 0 ? (
        <div className="overflow-hidden rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Request</th>
                <th className="px-4 py-3 font-medium">Billing</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id} className="border-t">
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {ownerPackagePlanLabels[request.currentPlan]} to{" "}
                      {ownerPackagePlanLabels[request.requestedPlan]}
                    </p>
                    {request.adminNote ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Admin note: {request.adminNote}
                      </p>
                    ) : null}
                    {request.message ? (
                      <p className="mt-1 text-xs text-muted-foreground">{request.message}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p>{billingCycleLabels[request.billingCycle]}</p>
                    {request.expiresAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Expires {formatDate(request.expiresAt)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold">
                      {formatInr(request.finalAmount ?? request.baseAmount ?? 0)}
                    </p>
                    {request.discountAmount ? (
                      <p className="mt-1 text-xs text-emerald-700">
                        Discount {formatInr(request.discountAmount)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusClass(
                        request.status,
                      )}`}
                    >
                      {packageRequestStatusLabels[request.status] ?? request.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatDate(request.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No plan requests yet.
        </p>
      )}
    </section>
  );
}
