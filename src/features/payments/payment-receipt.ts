import "server-only";
import {
  billingCycleLabels,
  ownerPackagePlanLabels,
} from "@/features/owner/packages/package-plans";
import {
  getOwnerPurchaseTypeHelper,
  getOwnerPurchaseTypeLabel,
} from "@/features/payments/owner-payment-types";
import { formatDate, formatInr } from "@/lib/format";

type ReceiptPayment = {
  id: string;
  receiptNumber: string | null;
  purchaseType: string;
  quantity: number;
  addOnCode: string | null;
  plan: keyof typeof ownerPackagePlanLabels;
  billingCycle: keyof typeof billingCycleLabels;
  baseAmount: number;
  discountAmount: number;
  finalAmount: number;
  status: string;
  provider: string;
  manualPaymentMethod: string | null;
  paymentReference: string | null;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  paidAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  owner: {
    businessName: string | null;
    displayName: string | null;
    contactName: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
  };
  markedBy?: {
    name: string | null;
    email: string;
  } | null;
};

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function ownerName(payment: ReceiptPayment) {
  return (
    payment.owner.businessName ??
    payment.owner.displayName ??
    payment.owner.contactName ??
    "Owner"
  );
}

export function getPaymentDocumentLabel(status: string) {
  return status === "PAID" ? "Receipt" : "Invoice";
}

export function getPaymentDocumentFilename(payment: ReceiptPayment) {
  const prefix = getPaymentDocumentLabel(payment.status).toLowerCase();
  return `cribly-${prefix}-${payment.receiptNumber ?? payment.id}.html`;
}

export function buildPaymentReceiptHtml(payment: ReceiptPayment) {
  const documentLabel = getPaymentDocumentLabel(payment.status);
  const generatedAt = new Date();
  const paymentDate = payment.paidAt ? formatDate(payment.paidAt) : "Not paid yet";
  const expiryDate = payment.expiresAt ? formatDate(payment.expiresAt) : "Not set";
  const reference = payment.paymentReference ?? "Not submitted";
  const method = payment.manualPaymentMethod
    ? payment.manualPaymentMethod.replaceAll("_", " ")
    : payment.provider;
  const purchaseLabel = getOwnerPurchaseTypeLabel(payment.purchaseType);
  const purchaseHelper = getOwnerPurchaseTypeHelper(payment.purchaseType);
  const lineDescription =
    payment.purchaseType === "PLAN"
      ? `${ownerPackagePlanLabels[payment.plan]} plan - ${billingCycleLabels[payment.billingCycle]}`
      : `${purchaseLabel}${payment.quantity > 1 ? ` x ${payment.quantity}` : ""}`;
  const periodLabel = payment.purchaseType === "PLAN" ? "Plan period" : "Linked plan";
  const periodHelper =
    payment.purchaseType === "PLAN"
      ? `${billingCycleLabels[payment.billingCycle]} | Expires ${expiryDate}`
      : `${ownerPackagePlanLabels[payment.plan]} | ${billingCycleLabels[payment.billingCycle]}`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CRIBLY ${escapeHtml(documentLabel)} ${escapeHtml(payment.receiptNumber ?? payment.id)}</title>
  <style>
    body { margin: 0; background: #f6f8fb; color: #111827; font-family: Arial, sans-serif; }
    .page { max-width: 840px; margin: 32px auto; background: #fff; border: 1px solid #dbe3ef; border-radius: 14px; overflow: hidden; }
    .hero { padding: 28px; background: linear-gradient(135deg, #0f172a, #1d4ed8); color: #fff; }
    .brand { font-size: 28px; font-weight: 800; letter-spacing: 0; }
    .muted { color: #64748b; }
    .hero .muted { color: rgba(255,255,255,.72); }
    .content { padding: 28px; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
    .label { margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .value { margin: 8px 0 0; font-size: 17px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-top: 22px; }
    th, td { padding: 14px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f8fafc; font-size: 12px; text-transform: uppercase; color: #64748b; }
    .total { font-size: 22px; font-weight: 800; }
    .status { display: inline-block; padding: 6px 10px; border-radius: 999px; background: #ecfdf5; color: #047857; font-size: 12px; font-weight: 800; }
    .footer { padding: 18px 28px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
    @media print { body { background: #fff; } .page { margin: 0; border: 0; border-radius: 0; } }
  </style>
</head>
<body>
  <main class="page">
    <section class="hero">
      <div class="brand">CRIBLY</div>
      <p class="muted">Your crib, but make it premium.</p>
      <h1>${escapeHtml(documentLabel)}</h1>
      <p class="muted">Generated on ${escapeHtml(formatDate(generatedAt))}</p>
    </section>
    <section class="content">
      <div class="grid">
        <div class="box">
          <p class="label">${escapeHtml(documentLabel)} number</p>
          <p class="value">${escapeHtml(payment.receiptNumber ?? payment.id)}</p>
        </div>
        <div class="box">
          <p class="label">Status</p>
          <p class="value"><span class="status">${escapeHtml(payment.status)}</span></p>
        </div>
        <div class="box">
          <p class="label">Owner</p>
          <p class="value">${escapeHtml(ownerName(payment))}</p>
          <p class="muted">${escapeHtml(payment.owner.contactPhone ?? payment.owner.contactEmail ?? "")}</p>
        </div>
        <div class="box">
          <p class="label">Payment for</p>
          <p class="value">${escapeHtml(purchaseLabel)}</p>
          <p class="muted">${escapeHtml(purchaseHelper)}</p>
        </div>
        <div class="box">
          <p class="label">${escapeHtml(periodLabel)}</p>
          <p class="value">${escapeHtml(ownerPackagePlanLabels[payment.plan])}</p>
          <p class="muted">${escapeHtml(periodHelper)}</p>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(lineDescription)}</td>
            <td>${escapeHtml(formatInr(payment.baseAmount))}</td>
          </tr>
          <tr>
            <td>Discount</td>
            <td>${escapeHtml(formatInr(payment.discountAmount))}</td>
          </tr>
          <tr>
            <td class="total">Final amount</td>
            <td class="total">${escapeHtml(formatInr(payment.finalAmount))}</td>
          </tr>
        </tbody>
      </table>

      <div class="grid" style="margin-top: 22px;">
        <div class="box">
          <p class="label">Payment date</p>
          <p class="value">${escapeHtml(paymentDate)}</p>
        </div>
        <div class="box">
          <p class="label">Payment mode / reference</p>
          <p class="value">${escapeHtml(method)}</p>
          <p class="muted">${escapeHtml(reference)}</p>
        </div>
        <div class="box">
          <p class="label">Provider details</p>
          <p class="value">${escapeHtml(payment.provider)}</p>
          <p class="muted">Order: ${escapeHtml(payment.providerOrderId ?? "Not available")}</p>
          <p class="muted">Payment: ${escapeHtml(payment.providerPaymentId ?? "Not available")}</p>
        </div>
      </div>
    </section>
    <section class="footer">
      This document is generated by CRIBLY for owner subscription payment tracking. For tax-compliant invoices, connect GST and accounting details before production launch.
    </section>
  </main>
</body>
</html>`;
}
