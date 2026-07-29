import { formatDate, formatInr } from "@/lib/format";
import type { OwnerPackagePageData } from "../queries";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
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

function getRequestDisplayStatus(request: OwnerPackagePageData["packageRequests"][number]) {
  const payment = request.payments[0];

  if (payment?.status === "PAID") {
    return {
      label: "Paid and active",
      className: "bg-emerald-50 text-emerald-700",
      helper: payment.paidAt ? `Paid ${formatDate(payment.paidAt)}` : "Payment completed",
    };
  }

  if (payment?.status === "PENDING") {
    return {
      label: "Invoice ready",
      className: "bg-blue-50 text-blue-700",
      helper: "Pay online from the invoice section",
    };
  }

  if (payment && ["FAILED", "CANCELLED", "EXPIRED"].includes(payment.status)) {
    return {
      label: "Payment needs retry",
      className: "bg-rose-50 text-rose-700",
      helper: `Invoice ${payment.status.toLowerCase()}`,
    };
  }

  if (request.status === "PENDING") {
    return {
      label: "Awaiting admin approval",
      className: "bg-amber-50 text-amber-700",
      helper: "Admin will approve pricing first",
    };
  }

  if (request.status === "REJECTED" || request.status === "CANCELLED") {
    return {
      label: request.status === "REJECTED" ? "Rejected" : "Cancelled",
      className: "bg-rose-50 text-rose-700",
      helper: "No invoice created",
    };
  }

  return {
    label: "Approved",
    className: getStatusClass(request.status),
    helper: "Waiting for invoice",
  };
}

export function OwnerPackageRequestHistory({ requests }: OwnerPackageRequestHistoryProps) {
  return (
    <div className="grid gap-4">
      {requests.length > 0 ? (
        <div className="overflow-hidden rounded-md border">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Subscription</th>
                <th className="px-4 py-3 font-medium">Billing</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => {
                const displayStatus = getRequestDisplayStatus(request);
                const payment = request.payments[0];

                return (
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
                        {formatInr(payment?.finalAmount ?? request.finalAmount ?? request.baseAmount ?? 0)}
                      </p>
                      {request.discountAmount ? (
                        <p className="mt-1 text-xs text-emerald-700">
                          Discount {formatInr(request.discountAmount)}
                        </p>
                      ) : null}
                      {payment?.receiptNumber ? (
                        <p className="mt-1 text-xs text-muted-foreground">{payment.receiptNumber}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-md px-2 py-1 text-xs font-semibold ${displayStatus.className}`}>
                        {displayStatus.label}
                      </span>
                      <p className="mt-1 text-xs text-muted-foreground">{displayStatus.helper}</p>
                    </td>
                    <td className="px-4 py-3">{formatDate(request.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-md border bg-background p-4 text-sm text-muted-foreground">
          No subscription approval history yet.
        </p>
      )}
    </div>
  );
}
