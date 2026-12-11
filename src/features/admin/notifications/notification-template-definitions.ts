import type {
  NotificationChannel,
  NotificationProviderHealth,
  NotificationTemplateKey,
  OwnerPlan,
} from "@prisma/client";

export const notificationTemplateKeyValues = [
  "PAYMENT_REMINDER",
  "PLAN_EXPIRING",
  "PLAN_EXPIRED",
  "RENEWAL_OFFER",
  "UPGRADE_NUDGE",
  "PROPERTY_APPROVED",
  "PROPERTY_REJECTED",
  "KYC_APPROVED",
  "KYC_REJECTED",
  "NEW_LEAD",
  "VISIT_SCHEDULED",
  "CALLBACK_REQUEST_UPDATE",
  "REQUEST_PG_UPDATE",
  "SAVED_PG_UPDATE",
  "SUPPORT_TICKET_UPDATE",
  "TENANT_RENT_DUE",
] as const;

export const notificationTemplateKeys: NotificationTemplateKey[] = [
  ...notificationTemplateKeyValues,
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
  PROPERTY_APPROVED: "Property approved",
  PROPERTY_REJECTED: "Property rejected",
  KYC_APPROVED: "KYC approved",
  KYC_REJECTED: "KYC rejected",
  NEW_LEAD: "New lead",
  VISIT_SCHEDULED: "Visit scheduled",
  CALLBACK_REQUEST_UPDATE: "Callback update",
  REQUEST_PG_UPDATE: "Request PG update",
  SAVED_PG_UPDATE: "Saved PG update",
  SUPPORT_TICKET_UPDATE: "Support ticket update",
  TENANT_RENT_DUE: "Tenant rent due",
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
  PROPERTY_APPROVED: "Sent when admin approves a submitted property listing.",
  PROPERTY_REJECTED: "Sent when admin rejects or requests changes for a property.",
  KYC_APPROVED: "Sent when owner KYC is approved.",
  KYC_REJECTED: "Sent when owner KYC needs correction.",
  NEW_LEAD: "Sent to owners when a new seeker lead is generated.",
  VISIT_SCHEDULED: "Sent when a visit is scheduled or updated.",
  CALLBACK_REQUEST_UPDATE: "Sent to seekers when callback request status changes.",
  REQUEST_PG_UPDATE: "Sent to seekers when CRIBLY updates their Request PG tracking.",
  SAVED_PG_UPDATE: "Sent to seekers when a saved PG has an important update.",
  SUPPORT_TICKET_UPDATE: "Sent to users and owners when CRIBLY replies to or updates a support ticket.",
  TENANT_RENT_DUE: "Sent to owners when a tenant rent cycle is due or overdue.",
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
  "{{propertyName}}",
  "{{leadName}}",
  "{{tenantName}}",
  "{{rentAmount}}",
  "{{rentDueDate}}",
  "{{rentStatus}}",
  "{{requestStatus}}",
  "{{visitDate}}",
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
  providerName: channel === "IN_APP" ? "CRIBLY in-app" : "Provider not connected",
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
      "Hi {{ownerName}}, your CRIBLY invoice of {{invoiceAmount}} is pending. Complete Razorpay checkout to activate your plan.",
    ctaLabel: "Pay online",
    ctaUrl: "/owner/subscription",
  },
  PLAN_EXPIRING: {
    title: "{{planName}} expires in {{daysLeft}} days",
    body:
      "Hi {{ownerName}}, your CRIBLY {{planName}} plan expires on {{expiryDate}}. Renew early to avoid interruption in paid visibility and lead access.",
    ctaLabel: "Renew plan",
    ctaUrl: "/owner/subscription#choose-plan",
  },
  PLAN_EXPIRED: {
    title: "{{planName}} has expired",
    body:
      "Hi {{ownerName}}, your CRIBLY paid plan has expired. Renew now to restore plan benefits, lead access, and visibility controls.",
    ctaLabel: "Renew now",
    ctaUrl: "/owner/subscription#choose-plan",
  },
  RENEWAL_OFFER: {
    title: "Renew CRIBLY with {{discountOffer}}",
    body:
      "Hi {{ownerName}}, continue your CRIBLY growth with {{discountOffer}} on {{planName}}. Request renewal and our team will confirm the invoice.",
    ctaLabel: "Request renewal",
    ctaUrl: "/owner/subscription#choose-plan",
  },
  UPGRADE_NUDGE: {
    title: "Unlock better leads with CRIBLY",
    body:
      "Hi {{ownerName}}, upgrade from {{planName}} to unlock stronger lead access, callback support, and visibility benefits on CRIBLY.",
    ctaLabel: "View plans",
    ctaUrl: "/owner/subscription#choose-plan",
  },
  PROPERTY_APPROVED: {
    title: "{{propertyName}} is approved",
    body:
      "Hi {{ownerName}}, {{propertyName}} is now approved on CRIBLY. Keep photos, pricing, and availability updated to get better leads.",
    ctaLabel: "View property",
    ctaUrl: "/owner/properties",
  },
  PROPERTY_REJECTED: {
    title: "{{propertyName}} needs changes",
    body:
      "Hi {{ownerName}}, admin has requested changes for {{propertyName}}. Please review the remarks and resubmit the listing.",
    ctaLabel: "Fix listing",
    ctaUrl: "/owner/properties",
  },
  KYC_APPROVED: {
    title: "KYC approved",
    body:
      "Hi {{ownerName}}, your CRIBLY KYC is approved. You can continue managing listings and leads with verified-owner confidence.",
    ctaLabel: "Open profile",
    ctaUrl: "/owner/profile",
  },
  KYC_REJECTED: {
    title: "KYC needs correction",
    body:
      "Hi {{ownerName}}, your CRIBLY KYC needs correction. Please upload the requested document again from Profile & KYC.",
    ctaLabel: "Update KYC",
    ctaUrl: "/owner/profile",
  },
  NEW_LEAD: {
    title: "New lead from {{leadName}}",
    body:
      "Hi {{ownerName}}, you have a new CRIBLY lead for {{propertyName}}. Review the requirement and respond quickly.",
    ctaLabel: "View leads",
    ctaUrl: "/owner/leads",
  },
  VISIT_SCHEDULED: {
    title: "Visit scheduled for {{propertyName}}",
    body:
      "Hi {{ownerName}}, a visit is scheduled for {{propertyName}} on {{visitDate}}. Please confirm availability and keep the room ready.",
    ctaLabel: "View bookings",
    ctaUrl: "/owner/bookings",
  },
  CALLBACK_REQUEST_UPDATE: {
    title: "Callback request {{requestStatus}}",
    body:
      "Hi {{ownerName}}, your callback request status is {{requestStatus}}. CRIBLY will keep you updated on the next step.",
    ctaLabel: "Track request",
    ctaUrl: "/account/requests",
  },
  REQUEST_PG_UPDATE: {
    title: "Request PG status: {{requestStatus}}",
    body:
      "Hi {{ownerName}}, your CRIBLY Request PG status is {{requestStatus}}. We will share suitable PG options as they are matched.",
    ctaLabel: "Track request",
    ctaUrl: "/account/requests",
  },
  SAVED_PG_UPDATE: {
    title: "Saved PG update",
    body:
      "Hi {{ownerName}}, one of your saved PGs has an important update. Open saved PGs to review availability and pricing.",
    ctaLabel: "Open saved PGs",
    ctaUrl: "/account/saved",
  },
  SUPPORT_TICKET_UPDATE: {
    title: "Support ticket updated",
    body:
      "Hi {{ownerName}}, CRIBLY updated your support ticket {{ticketNumber}}. Status: {{ticketStatus}}.",
    ctaLabel: "Open support ticket",
    ctaUrl: "{{supportTicketUrl}}",
  },
  TENANT_RENT_DUE: {
    title: "Rent {{rentStatus}}: {{tenantName}}",
    body:
      "Hi {{ownerName}}, {{tenantName}} has rent {{rentStatus}} for {{propertyName}}. Amount: {{rentAmount}}. Due date: {{rentDueDate}}.",
    ctaLabel: "Open tenants",
    ctaUrl: "/owner/tenants",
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
