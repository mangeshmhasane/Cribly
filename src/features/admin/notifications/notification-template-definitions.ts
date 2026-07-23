import type { NotificationChannel, NotificationTemplateKey } from "@prisma/client";

export const notificationTemplateKeys: NotificationTemplateKey[] = [
  "PAYMENT_REMINDER",
  "PLAN_EXPIRING",
  "PLAN_EXPIRED",
  "RENEWAL_OFFER",
  "UPGRADE_NUDGE",
];

export const notificationChannels: NotificationChannel[] = [
  "IN_APP",
  "SMS",
  "WHATSAPP",
  "EMAIL",
];

export const notificationTemplateKeyLabels: Record<NotificationTemplateKey, string> = {
  PAYMENT_REMINDER: "Payment reminder",
  PLAN_EXPIRING: "Plan expiring",
  PLAN_EXPIRED: "Plan expired",
  RENEWAL_OFFER: "Renewal offer",
  UPGRADE_NUDGE: "Upgrade nudge",
};

export const notificationChannelLabels: Record<NotificationChannel, string> = {
  IN_APP: "In-app",
  SMS: "SMS",
  WHATSAPP: "WhatsApp",
  EMAIL: "Email",
};

export const notificationTemplateHelpers: Record<NotificationTemplateKey, string> = {
  PAYMENT_REMINDER: "Sent when an owner has a pending invoice and should submit payment reference.",
  PLAN_EXPIRING: "Sent before a paid plan expires so the owner can renew early.",
  PLAN_EXPIRED: "Sent after paid access expires and lead/visibility benefits may stop.",
  RENEWAL_OFFER: "Sent when admin wants to push a renewal discount or plan continuation offer.",
  UPGRADE_NUDGE: "Sent to Free/Starter owners to move them toward paid lead access.",
};

export const templateVariables = [
  "{{ownerName}}",
  "{{planName}}",
  "{{invoiceAmount}}",
  "{{pendingInvoiceCount}}",
  "{{daysLeft}}",
  "{{expiryDate}}",
  "{{discountOffer}}",
  "{{supportPhone}}",
];

type DefaultTemplate = {
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
};

const defaultByKey: Record<NotificationTemplateKey, DefaultTemplate> = {
  PAYMENT_REMINDER: {
    title: "Payment pending for {{planName}}",
    body:
      "Hi {{ownerName}}, your CRIBLY invoice of {{invoiceAmount}} is pending. Pay using the official CRIBLY details and submit the UTR/reference to activate your plan.",
    ctaLabel: "Submit reference",
    ctaUrl: "/owner/payments",
  },
  PLAN_EXPIRING: {
    title: "{{planName}} expires in {{daysLeft}} days",
    body:
      "Hi {{ownerName}}, your CRIBLY {{planName}} plan expires on {{expiryDate}}. Renew early to avoid interruption in paid visibility and lead access.",
    ctaLabel: "Renew plan",
    ctaUrl: "/owner/packages#request-package",
  },
  PLAN_EXPIRED: {
    title: "{{planName}} has expired",
    body:
      "Hi {{ownerName}}, your CRIBLY paid plan has expired. Renew now to restore plan benefits, lead access, and visibility controls.",
    ctaLabel: "Renew now",
    ctaUrl: "/owner/packages#request-package",
  },
  RENEWAL_OFFER: {
    title: "Renew CRIBLY with {{discountOffer}}",
    body:
      "Hi {{ownerName}}, continue your CRIBLY growth with {{discountOffer}} on {{planName}}. Request renewal and our team will confirm the invoice.",
    ctaLabel: "Request renewal",
    ctaUrl: "/owner/packages#request-package",
  },
  UPGRADE_NUDGE: {
    title: "Unlock better leads with CRIBLY",
    body:
      "Hi {{ownerName}}, upgrade from {{planName}} to unlock stronger lead access, callback support, and visibility benefits on CRIBLY.",
    ctaLabel: "View plans",
    ctaUrl: "/owner/packages#request-package",
  },
};

function bodyForChannel(channel: NotificationChannel, body: string) {
  if (channel === "SMS") {
    return body.slice(0, 220);
  }

  if (channel === "WHATSAPP") {
    return `${body}\n\nReply to CRIBLY support if you need help.`;
  }

  if (channel === "EMAIL") {
    return `${body}\n\nThank you,\nTeam CRIBLY`;
  }

  return body;
}

export function getDefaultNotificationTemplate(
  key: NotificationTemplateKey,
  channel: NotificationChannel,
) {
  const template = defaultByKey[key];

  return {
    key,
    channel,
    title: template.title,
    body: bodyForChannel(channel, template.body),
    ctaLabel: template.ctaLabel,
    ctaUrl: template.ctaUrl,
    isActive: channel === "IN_APP",
  };
}
