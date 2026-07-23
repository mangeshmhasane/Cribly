"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { getCurrentUser } from "@/server/auth/current-user";
import { db } from "@/server/db";

const preferenceSchema = z.object({
  inAppEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  smsEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  whatsappEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  emailEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  promotionalEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  transactionalEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parsePreferences(formData: FormData) {
  return preferenceSchema.safeParse({
    inAppEnabled: getText(formData, "inAppEnabled") || "false",
    smsEnabled: getText(formData, "smsEnabled") || "false",
    whatsappEnabled: getText(formData, "whatsappEnabled") || "false",
    emailEnabled: getText(formData, "emailEnabled") || "false",
    promotionalEnabled: getText(formData, "promotionalEnabled") || "false",
    transactionalEnabled: getText(formData, "transactionalEnabled") || "false",
  });
}

export async function markOwnerNotificationRead(formData: FormData) {
  const owner = await getCurrentOwnerProfile();
  const notificationId = getText(formData, "notificationId");

  if (!owner || !notificationId) {
    return;
  }

  await db.platformNotificationDeliveryLog.updateMany({
    where: {
      id: notificationId,
      ownerId: owner.id,
      visibleToOwner: true,
    },
    data: {
      ownerReadAt: new Date(),
    },
  });

  revalidatePath("/owner/notifications");
}

export async function markAllOwnerNotificationsRead() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return;
  }

  await db.platformNotificationDeliveryLog.updateMany({
    where: {
      ownerId: owner.id,
      visibleToOwner: true,
      ownerReadAt: null,
    },
    data: {
      ownerReadAt: new Date(),
    },
  });

  revalidatePath("/owner/notifications");
  revalidatePath("/owner/dashboard");
}

export async function updateOwnerNotificationPreferences(formData: FormData) {
  const owner = await getCurrentOwnerProfile();
  const parsed = parsePreferences(formData);

  if (!owner || !parsed.success) {
    return;
  }

  await db.platformNotificationPreference.upsert({
    where: {
      ownerId: owner.id,
    },
    update: parsed.data,
    create: {
      ownerId: owner.id,
      ...parsed.data,
    },
  });

  revalidatePath("/owner/notifications");
}

export async function markUserNotificationRead(formData: FormData) {
  const user = await getCurrentUser();
  const notificationId = getText(formData, "notificationId");

  if (!user || !notificationId) {
    return;
  }

  await db.platformNotificationDeliveryLog.updateMany({
    where: {
      id: notificationId,
      userId: user.id,
      visibleToUser: true,
    },
    data: {
      userReadAt: new Date(),
    },
  });

  revalidatePath("/account/notifications");
}

export async function markAllUserNotificationsRead() {
  const user = await getCurrentUser();

  if (!user) {
    return;
  }

  await db.platformNotificationDeliveryLog.updateMany({
    where: {
      userId: user.id,
      visibleToUser: true,
      userReadAt: null,
    },
    data: {
      userReadAt: new Date(),
    },
  });

  revalidatePath("/account/notifications");
}

export async function updateUserNotificationPreferences(formData: FormData) {
  const user = await getCurrentUser();
  const parsed = parsePreferences(formData);

  if (!user || !parsed.success) {
    return;
  }

  await db.platformNotificationPreference.upsert({
    where: {
      userId: user.id,
    },
    update: parsed.data,
    create: {
      userId: user.id,
      ...parsed.data,
    },
  });

  revalidatePath("/account/notifications");
}
