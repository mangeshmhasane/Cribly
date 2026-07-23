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
import { renderNotificationTemplate } from "./notification-rendering";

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

const manualDeliverySchema = z.object({
  ownerId: z.string().min(1, "Select owner."),
  key: z.enum([
    "PAYMENT_REMINDER",
    "PLAN_EXPIRING",
    "PLAN_EXPIRED",
    "RENEWAL_OFFER",
    "UPGRADE_NUDGE",
  ]),
  channel: z.enum(["IN_APP", "SMS", "WHATSAPP", "EMAIL"]),
  status: z.enum(["LOGGED", "SENT", "FAILED", "SKIPPED"]),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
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

export async function recordManualNotificationDelivery(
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

  const parsed = manualDeliverySchema.safeParse({
    ownerId: getText(formData, "ownerId"),
    key: getText(formData, "key"),
    channel: getText(formData, "channel"),
    status: getText(formData, "status") || "LOGGED",
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();

    return {
      ok: false,
      message:
        Object.values(flattened.fieldErrors).flat()[0] ??
        flattened.formErrors[0] ??
        "Please check delivery details.",
    };
  }

  const owner = await db.ownerProfile.findUnique({
    where: {
      id: parsed.data.ownerId,
    },
    select: {
      id: true,
      businessName: true,
      displayName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
      plan: true,
      planExpiresAt: true,
      planPayments: {
        where: {
          status: "PENDING",
        },
        select: {
          finalAmount: true,
        },
      },
    },
  });

  if (!owner) {
    return {
      ok: false,
      message: "Owner not found.",
    };
  }

  const template =
    await db.platformNotificationTemplate.findUnique({
      where: {
        key_channel: {
          key: parsed.data.key,
          channel: parsed.data.channel,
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
      },
    });
  const selectedTemplate =
    template ?? getDefaultNotificationTemplate(parsed.data.key, parsed.data.channel);
  const rendered = renderNotificationTemplate(selectedTemplate, owner);

  const delivery = await db.platformNotificationDeliveryLog.create({
    data: {
      templateId: template?.id ?? null,
      key: parsed.data.key,
      channel: parsed.data.channel,
      ownerId: owner.id,
      recipientName: rendered.recipientName,
      recipientPhone: rendered.recipientPhone,
      recipientEmail: rendered.recipientEmail,
      renderedTitle: rendered.title,
      renderedBody: rendered.body,
      ctaLabel: rendered.ctaLabel,
      ctaUrl: rendered.ctaUrl,
      status: parsed.data.status,
      provider: "MANUAL",
      adminNote: parsed.data.adminNote ?? null,
      sentById: admin.id,
      sentAt: ["SENT", "LOGGED"].includes(parsed.data.status) ? new Date() : null,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_DELIVERY_MANUAL_LOGGED",
      entityType: "PlatformNotificationDeliveryLog",
      entityId: delivery.id,
      metadata: {
        key: parsed.data.key,
        channel: parsed.data.channel,
        ownerId: owner.id,
        status: parsed.data.status,
      },
    },
  });

  revalidateNotificationPaths();

  return {
    ok: true,
    message: "Manual notification delivery recorded.",
  };
}
