import "server-only";
import type { NotificationChannel, NotificationTemplateKey, OwnerPlan } from "@prisma/client";
import { ownerPackagePlanLabels } from "@/features/owner/packages/package-plans";
import { formatDate, formatInr } from "@/lib/format";

export type NotificationRenderOwner = {
  id: string;
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  plan: OwnerPlan;
  planExpiresAt: Date | null;
  planPayments: Array<{
    finalAmount: number;
  }>;
};

export type NotificationRenderTemplate = {
  id?: string | null;
  key: NotificationTemplateKey;
  channel: NotificationChannel;
  title: string;
  body: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
};

function ownerName(owner: NotificationRenderOwner) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}

function getDaysLeft(date: Date | null) {
  if (!date) {
    return "";
  }

  return String(Math.ceil((date.getTime() - Date.now()) / 86400000));
}

function replaceVariables(value: string, variables: Record<string, string>) {
  return Object.entries(variables).reduce(
    (next, [key, replacement]) => next.replaceAll(`{{${key}}}`, replacement),
    value,
  );
}

export function renderNotificationTemplate(
  template: NotificationRenderTemplate,
  owner: NotificationRenderOwner,
  extraVariables: Record<string, string> = {},
) {
  const pendingInvoiceAmount = owner.planPayments.reduce(
    (total, payment) => total + payment.finalAmount,
    0,
  );
  const variables = {
    ownerName: ownerName(owner),
    planName: ownerPackagePlanLabels[owner.plan],
    invoiceAmount: pendingInvoiceAmount > 0 ? formatInr(pendingInvoiceAmount) : formatInr(0),
    pendingInvoiceCount: String(owner.planPayments.length),
    daysLeft: getDaysLeft(owner.planExpiresAt),
    expiryDate: owner.planExpiresAt ? formatDate(owner.planExpiresAt) : "Not set",
    discountOffer: "a special CRIBLY renewal offer",
    supportPhone: "+91 98765 43210",
    propertyName: "your PG",
    leadName: "a seeker",
    requestStatus: "updated",
    visitDate: "the scheduled time",
    ...extraVariables,
  };

  return {
    title: replaceVariables(template.title, variables),
    body: replaceVariables(template.body, variables),
    ctaLabel: template.ctaLabel ? replaceVariables(template.ctaLabel, variables) : null,
    ctaUrl: template.ctaUrl ? replaceVariables(template.ctaUrl, variables) : null,
    recipientName: ownerName(owner),
    recipientPhone: owner.contactPhone,
    recipientEmail: owner.contactEmail,
    pendingInvoiceAmount,
  };
}
