"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import {
  getDefaultNotificationTemplate,
  notificationChannels,
  notificationTemplateKeys,
} from "./notification-template-definitions";

export type AdminNotificationTemplateActionState = {
  ok: boolean;
  message: string;
};

const notificationTemplateSchema = z.object({
  key: z.enum([
    "PAYMENT_REMINDER",
    "PLAN_EXPIRING",
    "PLAN_EXPIRED",
    "RENEWAL_OFFER",
    "UPGRADE_NUDGE",
  ]),
  channel: z.enum(["IN_APP", "SMS", "WHATSAPP", "EMAIL"]),
  title: z.string().trim().min(2, "Enter template title.").max(160),
  body: z.string().trim().min(10, "Enter template body.").max(1200),
  ctaLabel: z
    .string()
    .trim()
    .max(80, "CTA label should be 80 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  ctaUrl: z
    .string()
    .trim()
    .max(240, "CTA URL should be 240 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidateNotificationPaths() {
  revalidatePath("/admin/modules/notifications");
  revalidatePath("/admin/dashboard");
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/payments");
}

export async function updateNotificationTemplate(
  _previousState: AdminNotificationTemplateActionState,
  formData: FormData,
): Promise<AdminNotificationTemplateActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = notificationTemplateSchema.safeParse({
    key: getText(formData, "key"),
    channel: getText(formData, "channel"),
    title: getText(formData, "title"),
    body: getText(formData, "body"),
    ctaLabel: getText(formData, "ctaLabel"),
    ctaUrl: getText(formData, "ctaUrl"),
    isActive: getText(formData, "isActive") || "false",
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();

    return {
      ok: false,
      message:
        Object.values(flattened.fieldErrors).flat()[0] ??
        flattened.formErrors[0] ??
        "Please check notification template.",
    };
  }

  const template = await db.platformNotificationTemplate.upsert({
    where: {
      key_channel: {
        key: parsed.data.key,
        channel: parsed.data.channel,
      },
    },
    update: {
      title: parsed.data.title,
      body: parsed.data.body,
      ctaLabel: parsed.data.ctaLabel ?? null,
      ctaUrl: parsed.data.ctaUrl ?? null,
      isActive: parsed.data.isActive,
      updatedById: admin.id,
    },
    create: {
      key: parsed.data.key,
      channel: parsed.data.channel,
      title: parsed.data.title,
      body: parsed.data.body,
      ctaLabel: parsed.data.ctaLabel ?? null,
      ctaUrl: parsed.data.ctaUrl ?? null,
      isActive: parsed.data.isActive,
      updatedById: admin.id,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_TEMPLATE_UPDATED",
      entityType: "PlatformNotificationTemplate",
      entityId: template.id,
      metadata: {
        key: template.key,
        channel: template.channel,
        isActive: template.isActive,
      },
    },
  });

  revalidateNotificationPaths();

  return {
    ok: true,
    message: "Notification template saved.",
  };
}

export async function createMissingNotificationDefaults() {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return;
  }

  let createdCount = 0;

  await db.$transaction(async (tx) => {
    for (const key of notificationTemplateKeys) {
      for (const channel of notificationChannels) {
        const existing = await tx.platformNotificationTemplate.findUnique({
          where: {
            key_channel: {
              key,
              channel,
            },
          },
          select: {
            id: true,
          },
        });

        if (existing) {
          continue;
        }

        const template = getDefaultNotificationTemplate(key, channel);

        await tx.platformNotificationTemplate.create({
          data: {
            ...template,
            updatedById: admin.id,
          },
        });
        createdCount += 1;
      }
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "NOTIFICATION_TEMPLATE_DEFAULTS_CREATED",
        entityType: "PlatformNotificationTemplate",
        metadata: {
          createdCount,
        },
      },
    });
  });

  revalidateNotificationPaths();
}
