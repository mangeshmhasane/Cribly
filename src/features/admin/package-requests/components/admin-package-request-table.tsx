import Link from "next/link";
import { formatDate, formatInr } from "@/lib/format";
import {
  billingCycleLabels,
  ownerPackagePlanConfig,
  ownerPackagePlanLabels,
  packageRequestStatusLabels,
} from "@/features/owner/packages/package-plans";
import type { AdminPackageRequestItem } from "../queries";
import { AdminPackageRequestReviewForm } from "./admin-package-request-review-form";

type AdminPackageRequestTableProps = {
  requests: AdminPackageRequestItem[];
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

function invoiceAmount(request: AdminPackageRequestItem) {
  const payment = request.payments[0];
  return payment?.finalAmount ?? request.finalAmount ?? request.baseAmount ?? 0;
}

function discountAmount(request: AdminPackageRequestItem) {
  const payment = request.payments[0];
  return payment?.discountAmount ?? request.discountAmount ?? 0;
}

export function AdminPackageRequestTable({ requests }: AdminPackageRequestTableProps) {
  if (requests.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">No plan requests</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Owner subscription, renewal, and upgrade requests will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {requests.map((request) => {
        const requestedConfig = ownerPackagePlanConfig[request.requestedPlan];
        const isPending = request.status === "PENDING";
        const payment = request.payments[0];
        const resolvedDiscount = discountAmount(request);

        return (
          <article
            key={request.id}
            className="grid gap-4 rounded-lg border bg-card p-5 lg:grid-cols-[1fr_360px]"
          >
            <div className="grid gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{request.ownerName}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {request.owner.contactPhone ?? request.owner.user.phone ?? "Phone not listed"} -{" "}
                    {request.owner.contactEmail ?? request.owner.user.email ?? "Email not listed"}
                  </p>
                </div>
                <span
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusClass(
                    request.status,
                  )}`}
                >
                  {packageRequestStatusLabels[request.status] ?? request.status}
                </span>
              </div>

              <div className="grid gap-3 text-sm md:grid-cols-3">
                <div className="rounded-md bg-muted p-3">
                  <p className="text-muted-foreground">Current plan</p>
                  <p className="mt-1 font-semibold">
                    {ownerPackagePlanLabels[request.currentPlan]}
                  </p>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <p className="text-muted-foreground">Requested plan</p>
                  <p className="mt-1 font-semibold">
                    {ownerPackagePlanLabels[request.requestedPlan]}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {billingCycleLabels[request.billingCycle]}
                  </p>
                </div>
                <div className="rounded-md bg-muted p-3">
                  <p className="text-muted-foreground">Invoice value</p>
                  <p className="mt-1 font-semibold">{formatInr(invoiceAmount(request))}</p>
                  {resolvedDiscount > 0 ? (
                    <p className="mt-1 text-xs text-emerald-700">
                      Discount {formatInr(resolvedDiscount)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-5">
                <span>
                  Usage: {request.owner._count.properties} properties,{" "}
                  {request.owner._count.leads} leads
                </span>
                <span>{requestedConfig.propertyLimit} listing limit</span>
                <span>WhatsApp: {requestedConfig.whatsappLeadAccess ? "Enabled" : "Disabled"}</span>
                <span>
                  Payment: {payment ? `${payment.status} via ${payment.provider}` : "Not created"}
                </span>
                <span>
                  Current expiry:{" "}
                  {request.owner.planExpiresAt ? formatDate(request.owner.planExpiresAt) : "Not set"}
                </span>
              </div>

              {payment ? (
                <div className="grid gap-3 rounded-md border bg-background p-3 text-sm md:grid-cols-4">
                  <div>
                    <p className="text-muted-foreground">Invoice</p>
                    <p className="mt-1 font-medium">{payment.receiptNumber ?? payment.id}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Status</p>
                    <p className="mt-1 font-medium">
                      {payment.status} / {payment.provider}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Final amount</p>
                    <p className="mt-1 font-medium">{formatInr(payment.finalAmount)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">
                      {payment.paidAt ? "Paid on" : "Created on"}
                    </p>
                    <p className="mt-1 font-medium">
                      {formatDate(payment.paidAt ?? payment.createdAt)}
                    </p>
                  </div>
                  {payment.expiresAt ? (
                    <p className="text-xs text-muted-foreground md:col-span-4">
                      Access expiry after approval: {formatDate(payment.expiresAt)}
                    </p>
                  ) : null}
                  {payment.paymentReference ? (
                    <p className="text-xs text-muted-foreground md:col-span-4">
                      Owner reference: {payment.paymentReference}
                      {payment.manualPaymentMethod ? ` (${payment.manualPaymentMethod})` : ""}
                      {payment.paymentSubmittedAt
                        ? ` - submitted ${formatDate(payment.paymentSubmittedAt)}`
                        : ""}
                    </p>
                  ) : null}
                  {payment.ownerPaymentNote ? (
                    <p className="text-xs text-muted-foreground md:col-span-4">
                      Owner note: {payment.ownerPaymentNote}
                    </p>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
                  No invoice exists yet. Approval will create and mark the manual invoice as paid.
                </div>
              )}

              {request.message ? (
                <p className="rounded-md border bg-background p-3 text-sm text-muted-foreground">
                  {request.message}
                </p>
              ) : null}

              {request.adminNote ? (
                <p className="text-sm text-muted-foreground">Admin note: {request.adminNote}</p>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <Link
                  href={`/admin/owners/${request.owner.id}`}
                  className="font-medium hover:underline"
                >
                  Open owner
                </Link>
                <span className="text-muted-foreground">Requested {formatDate(request.createdAt)}</span>
                {request.reviewedBy ? (
                  <span className="text-muted-foreground">
                    Reviewed by {request.reviewedBy.name ?? request.reviewedBy.email}
                  </span>
                ) : null}
              </div>
            </div>

            <AdminPackageRequestReviewForm
              requestId={request.id}
              requestedPlan={request.requestedPlan}
              defaultBillingCycle={request.billingCycle}
              disabled={!isPending}
            />
          </article>
        );
      })}
    </div>
  );
}
