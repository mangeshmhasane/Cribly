import "server-only";

import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";

const notificationSelect = {
  id: true,
  key: true,
  channel: true,
  provider: true,
  renderedTitle: true,
  renderedBody: true,
  ctaLabel: true,
  ctaUrl: true,
  status: true,
  createdAt: true,
  sentAt: true,
  ownerReadAt: true,
  userReadAt: true,
} as const;

const defaultPreference = {
  inAppEnabled: true,
  smsEnabled: true,
  whatsappEnabled: true,
  emailEnabled: true,
  promotionalEnabled: false,
  transactionalEnabled: true,
};

export async function getOwnerNotificationCenterData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const [notifications, unreadCount, preference] = await Promise.all([
    db.platformNotificationDeliveryLog.findMany({
      where: {
        ownerId: owner.id,
        visibleToOwner: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 80,
      select: notificationSelect,
    }),
    db.platformNotificationDeliveryLog.count({
      where: {
        ownerId: owner.id,
        visibleToOwner: true,
        ownerReadAt: null,
      },
    }),
    db.platformNotificationPreference.findUnique({
      where: {
        ownerId: owner.id,
      },
    }),
  ]);

  return {
    owner,
    notifications,
    unreadCount,
    preference: preference ?? defaultPreference,
  };
}

export async function getOwnerUnreadNotificationCount(ownerId: string) {
  return db.platformNotificationDeliveryLog.count({
    where: {
      ownerId,
      visibleToOwner: true,
      ownerReadAt: null,
    },
  });
}

export async function getUserNotificationCenterData() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  const [notifications, unreadCount, preference] = await Promise.all([
    db.platformNotificationDeliveryLog.findMany({
      where: {
        userId: user.id,
        visibleToUser: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 80,
      select: notificationSelect,
    }),
    db.platformNotificationDeliveryLog.count({
      where: {
        userId: user.id,
        visibleToUser: true,
        userReadAt: null,
      },
    }),
    db.platformNotificationPreference.findUnique({
      where: {
        userId: user.id,
      },
    }),
  ]);

  return {
    user,
    notifications,
    unreadCount,
    preference: preference ?? defaultPreference,
  };
}

export async function getUserUnreadNotificationCount(userId: string) {
  return db.platformNotificationDeliveryLog.count({
    where: {
      userId,
      visibleToUser: true,
      userReadAt: null,
    },
  });
}
