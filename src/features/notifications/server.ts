import "server-only";

import type {
  NotificationChannel,
  NotificationTemplateKey,
  OwnerPlan,
  Prisma,
} from "@prisma/client";
import { db } from "@/server/db";
import { getDefaultNotificationTemplate } from "@/features/admin/notifications/notification-template-definitions";
import {
  renderNotificationTemplate,
  type NotificationRenderOwner,
} from "@/features/admin/notifications/notification-rendering";

type NotificationClient = Prisma.TransactionClient | typeof db;

type NotificationPreference = {
  inAppEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  promotionalEnabled: boolean;
  transactionalEnabled: boolean;
} | null;

type OwnerRecipient = NotificationRenderOwner & {
  notificationPreference?: NotificationPreference;
};

type UserRecipient = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  notificationPreference?: NotificationPreference;
};

type NotificationOptions = {
  key: NotificationTemplateKey;
  channel?: NotificationChannel;
  extraVariables?: Record<string, string>;
  provider?: string;
  adminNote?: string;
  sentById?: string | null;
  isPromotional?: boolean;
};

function isPromotionalKey(key: NotificationTemplateKey) {
  return key === "RENEWAL_OFFER" || key === "UPGRADE_NUDGE" || key === "SAVED_PG_UPDATE";
}

function canUsePreference(
  preference: NotificationPreference,
  channel: NotificationChannel,
  isPromotional: boolean,
) {
  if (!preference) {
    return !isPromotional;
  }

  if (isPromotional && !preference.promotionalEnabled) {
    return false;
  }

  if (!isPromotional && !preference.transactionalEnabled) {
    return false;
  }

  if (channel === "IN_APP") {
    return preference.inAppEnabled;
  }

  if (channel === "SMS") {
    return preference.smsEnabled;
  }

  if (channel === "WHATSAPP") {
    return preference.whatsappEnabled;
  }

  if (channel === "EMAIL") {
    return preference.emailEnabled;
  }

  return false;
}

async function getTemplate(
  client: NotificationClient,
  key: NotificationTemplateKey,
  channel: NotificationChannel,
) {
  const template = await client.platformNotificationTemplate.findUnique({
    where: {
      key_channel: {
        key,
        channel,
      },
    },
    select: {
      id: true,
      key: true,
      channel: true,
      title: true,
      body: true,
      ctaLabel: true,
      ctaUrl: true,
      isActive: true,
    },
  });

  return template?.isActive ? template : getDefaultNotificationTemplate(key, channel);
}

function userAsRenderOwner(user: UserRecipient): NotificationRenderOwner {
  return {
    id: user.id,
    businessName: user.name,
    displayName: user.name,
    contactName: user.name,
    contactPhone: user.phone,
    contactEmail: user.email,
    plan: "FREE" as OwnerPlan,
    planExpiresAt: null,
    planPayments: [],
  };
}

export async function createOwnerNotification(
  client: NotificationClient,
  owner: OwnerRecipient,
  options: NotificationOptions,
) {
  const channel = options.channel ?? "IN_APP";
  const isPromotional = options.isPromotional ?? isPromotionalKey(options.key);

  if (!canUsePreference(owner.notificationPreference ?? null, channel, isPromotional)) {
    return null;
  }

  const template = await getTemplate(client, options.key, channel);
  const rendered = renderNotificationTemplate(template, owner, options.extraVariables);

  return client.platformNotificationDeliveryLog.create({
    data: {
      templateId: "id" in template ? template.id ?? null : null,
      key: options.key,
      channel,
      ownerId: owner.id,
      recipientName: rendered.recipientName,
      recipientPhone: rendered.recipientPhone,
      recipientEmail: rendered.recipientEmail,
      renderedTitle: rendered.title,
      renderedBody: rendered.body,
      ctaLabel: rendered.ctaLabel,
      ctaUrl: rendered.ctaUrl,
      status: "LOGGED",
      provider: options.provider ?? "EVENT_HOOK",
      visibleToOwner: true,
      visibleToUser: false,
      adminNote: options.adminNote ?? null,
      sentById: options.sentById ?? null,
    },
  });
}

export async function createUserNotification(
  client: NotificationClient,
  user: UserRecipient,
  options: NotificationOptions,
) {
  const channel = options.channel ?? "IN_APP";
  const isPromotional = options.isPromotional ?? isPromotionalKey(options.key);

  if (!canUsePreference(user.notificationPreference ?? null, channel, isPromotional)) {
    return null;
  }

  const template = await getTemplate(client, options.key, channel);
  const rendered = renderNotificationTemplate(
    template,
    userAsRenderOwner(user),
    options.extraVariables,
  );

  return client.platformNotificationDeliveryLog.create({
    data: {
      templateId: "id" in template ? template.id ?? null : null,
      key: options.key,
      channel,
      userId: user.id,
      recipientName: rendered.recipientName,
      recipientPhone: rendered.recipientPhone,
      recipientEmail: rendered.recipientEmail,
      renderedTitle: rendered.title,
      renderedBody: rendered.body,
      ctaLabel: rendered.ctaLabel,
      ctaUrl: rendered.ctaUrl,
      status: "LOGGED",
      provider: options.provider ?? "EVENT_HOOK",
      visibleToOwner: false,
      visibleToUser: true,
      adminNote: options.adminNote ?? null,
      sentById: options.sentById ?? null,
    },
  });
}
