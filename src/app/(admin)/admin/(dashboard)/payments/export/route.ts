import { NextResponse } from "next/server";
import { formatDate } from "@/lib/format";
import { requireCurrentAdminUser } from "@/server/auth/current-admin";
import { getAdminPaymentsForExport } from "@/features/admin/payments/queries";
import {
  parseAdminPaymentFilters,
  type AdminPaymentSearchParamsInput,
} from "@/features/admin/payments/search-params";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import { getOwnerPurchaseTypeLabel } from "@/features/payments/owner-payment-types";

function csvCell(value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

  const text = value instanceof Date ? formatDate(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function searchParamsToInput(searchParams: URLSearchParams): AdminPaymentSearchParamsInput {
  return {
    q: searchParams.get("q") ?? undefined,
    status: searchParams.get("status") ?? undefined,
    plan: searchParams.get("plan") ?? undefined,
    billingCycle: searchParams.get("billingCycle") ?? undefined,
    provider: searchParams.get("provider") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  };
}

const paymentStatusLabels: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

export async function GET(request: Request) {
  await requireCurrentAdminUser();

  const url = new URL(request.url);
  const filters = parseAdminPaymentFilters(searchParamsToInput(url.searchParams));
  const payments = await getAdminPaymentsForExport(filters);

  const header = [
    "Payment ID",
    "Receipt Number",
    "Owner",
    "Owner Phone",
    "Owner Email",
    "Purchase Type",
    "Quantity",
    "Plan",
    "Billing Cycle",
    "Base Amount",
    "Discount Type",
    "Discount Value",
    "Discount Amount",
    "Final Amount",
    "Status",
    "Provider",
    "Manual Payment Method",
    "Payment Reference",
    "Owner Payment Note",
    "Payment Submitted At",
    "Provider Order ID",
    "Provider Payment ID",
    "Package Request Status",
    "Paid At",
    "Expires At",
    "Marked By",
    "Admin Note",
    "Created At",
  ];

  const rows = payments.map((payment) => [
    payment.id,
    payment.receiptNumber,
    payment.ownerName,
    payment.owner.contactPhone,
    payment.owner.contactEmail,
    getOwnerPurchaseTypeLabel(payment.purchaseType),
    payment.quantity,
    ownerPackagePlanLabels[payment.plan],
    billingCycleLabels[payment.billingCycle],
    payment.baseAmount,
    payment.discountType,
    payment.discountValue,
    payment.discountAmount,
    payment.finalAmount,
    paymentStatusLabels[payment.status] ?? payment.status,
    payment.provider,
    payment.manualPaymentMethod,
    payment.paymentReference,
    payment.ownerPaymentNote,
    payment.paymentSubmittedAt,
    payment.providerOrderId,
    payment.providerPaymentId,
    payment.packageRequest?.status,
    payment.paidAt,
    payment.expiresAt,
    payment.markedBy?.name ?? payment.markedBy?.email,
    payment.adminNote,
    payment.createdAt,
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const filename = `cribly-admin-payments-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
