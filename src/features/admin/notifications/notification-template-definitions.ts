import type {
  NotificationChannel,
  NotificationProviderHealth,
  NotificationTemplateKey,
  OwnerPlan,
} from "@prisma/client";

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

export const notificationProviderHealthLabels: Record<NotificationProviderHealth, string> = {
  NOT_CONFIGURED: "Not configured",
  READY: "Ready",
  DEGRADED: "Degraded",
  DISABLED: "Disabled",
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

export const notificationAudiencePlanLabels: Record<OwnerPlan | "ALL", string> = {
  ALL: "All plans",
  FREE: "Free",
  STARTER: "Starter",
  GROWTH: "Growth",
  PREMIUM: "Premium",
  ENTERPRISE: "Enterprise",
};

export const ownerPlanOptions: OwnerPlan[] = [
  "FREE",
  "STARTER",
  "GROWTH",
  "PREMIUM",
  "ENTERPRISE",
];

export const defaultProviderSettings = notificationChannels.map((channel) => ({
  channel,
  providerName: channel === "IN_APP" ? "CRIBLY in-app" : "Manual",
  senderLabel: channel === "EMAIL" ? "CRIBLY" : null,
  supportFrom: channel === "EMAIL" ? "support@cribly.in" : null,
  webhookUrl: null,
  isEnabled: channel === "IN_APP",
  isSandboxMode: channel !== "IN_APP",
  health: channel === "IN_APP" ? "READY" : "NOT_CONFIGURED",
})) satisfies Array<{
  channel: NotificationChannel;
  providerName: string;
  senderLabel: string | null;
  supportFrom: string | null;
  webhookUrl: string | null;
  isEnabled: boolean;
  isSandboxMode: boolean;
  health: NotificationProviderHealth;
}>;

export const defaultAutomationRules = [
  {
    key: "PAYMENT_REMINDER",
    channel: "IN_APP",
    isEnabled: true,
    triggerOffsetDays: 0,
    audiencePlan: null,
    maxAttempts: 2,
    quietHoursStart: "21:00",
    quietHoursEnd: "09:00",
  },
  {
    key: "PLAN_EXPIRING",
    channel: "IN_APP",
    isEnabled: true,
    triggerOffsetDays: 7,
    audiencePlan: null,
    maxAttempts: 2,
    quietHoursStart: "21:00",
    quietHoursEnd: "09:00",
  },
  {
    key: "PLAN_EXPIRED",
    channel: "IN_APP",
    isEnabled: true,
    triggerOffsetDays: 1,
    audiencePlan: null,
    maxAttempts: 2,
    quietHoursStart: "21:00",
    quietHoursEnd: "09:00",
  },
  {
    key: "UPGRADE_NUDGE",
    channel: "IN_APP",
    isEnabled: true,
    triggerOffsetDays: 14,
    audiencePlan: "FREE",
    maxAttempts: 1,
    quietHoursStart: "21:00",
    quietHoursEnd: "09:00",
  },
] satisfies Array<{
  key: NotificationTemplateKey;
  channel: NotificationChannel;
  isEnabled: boolean;
  triggerOffsetDays: number;
  audiencePlan: OwnerPlan | null;
  maxAttempts: number;
  quietHoursStart: string;
  quietHoursEnd: string;
}>;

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
