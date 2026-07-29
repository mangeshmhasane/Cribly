"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import {
  defaultAutomationRules,
  defaultProviderSettings,
  getDefaultNotificationTemplate,
  notificationChannels,
  notificationTemplateKeyValues,
  notificationTemplateKeys,
} from "./notification-template-definitions";
import {
  runNotificationAutomation,
  runNotificationRetryQueue,
} from "./notification-automation-runner";
import { renderNotificationTemplate } from "./notification-rendering";

export type AdminNotificationTemplateActionState = {
  ok: boolean;
  message: string;
};

const notificationTemplateSchema = z.object({
  key: z.enum(notificationTemplateKeyValues),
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
  key: z.enum(notificationTemplateKeyValues),
  channel: z.enum(["IN_APP", "SMS", "WHATSAPP", "EMAIL"]),
  status: z.enum(["LOGGED", "SENT", "FAILED", "SKIPPED"]),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

const providerSettingSchema = z.object({
  channel: z.enum(["IN_APP", "SMS", "WHATSAPP", "EMAIL"]),
  providerName: z.string().trim().min(2, "Enter provider name.").max(80),
  senderLabel: z
    .string()
    .trim()
    .max(80, "Sender label should be 80 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  supportFrom: z
    .string()
    .trim()
    .max(120, "Support sender should be 120 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  webhookUrl: z
    .string()
    .trim()
    .max(240, "Webhook URL should be 240 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  isEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  isSandboxMode: z.enum(["true", "false"]).transform((value) => value === "true"),
  health: z.enum(["NOT_CONFIGURED", "READY", "DEGRADED", "DISABLED"]),
});

const automationRuleSchema = z.object({
  key: z.enum(notificationTemplateKeyValues),
  channel: z.enum(["IN_APP", "SMS", "WHATSAPP", "EMAIL"]),
  isEnabled: z.enum(["true", "false"]).transform((value) => value === "true"),
  triggerOffsetDays: z.coerce
    .number()
    .int()
    .min(0, "Offset cannot be negative.")
    .max(90, "Offset should be 90 days or less."),
  audiencePlan: z
    .enum(["ALL", "FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"])
    .transform((value) => (value === "ALL" ? null : value)),
  maxAttempts: z.coerce
    .number()
    .int()
    .min(1, "At least 1 attempt is required.")
    .max(5, "Keep attempts to 5 or less."),
  quietHoursStart: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter quiet start time as HH:mm."),
  quietHoursEnd: z
    .string()
    .trim()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter quiet end time as HH:mm."),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidateNotificationPaths() {
  revalidatePath("/admin/modules/notifications");
  revalidatePath("/admin/modules/health");
  revalidatePath("/admin/modules/master-data");
  revalidatePath("/admin/dashboard");
  revalidatePath("/owner/dashboard");
  revalidatePath("/owner/notifications");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/payments");
  revalidatePath("/owner/subscription");
  revalidatePath("/account/notifications");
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

    for (const provider of defaultProviderSettings) {
      await tx.platformNotificationProviderSetting.upsert({
        where: {
          channel: provider.channel,
        },
        update: {},
        create: {
          ...provider,
          updatedById: admin.id,
        },
      });
    }

    for (const rule of defaultAutomationRules) {
      await tx.platformNotificationAutomationRule.upsert({
        where: {
          key_channel: {
            key: rule.key,
            channel: rule.channel,
          },
        },
        update: {},
        create: {
          ...rule,
          updatedById: admin.id,
        },
      });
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
          providerDefaultsChecked: defaultProviderSettings.length,
          automationDefaultsChecked: defaultAutomationRules.length,
        },
      },
    });
  });

  revalidateNotificationPaths();
}

export async function updateNotificationProviderSetting(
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

  const parsed = providerSettingSchema.safeParse({
    channel: getText(formData, "channel"),
    providerName: getText(formData, "providerName"),
    senderLabel: getText(formData, "senderLabel"),
    supportFrom: getText(formData, "supportFrom"),
    webhookUrl: getText(formData, "webhookUrl"),
    isEnabled: getText(formData, "isEnabled") || "false",
    isSandboxMode: getText(formData, "isSandboxMode") || "true",
    health: getText(formData, "health") || "NOT_CONFIGURED",
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();

    return {
      ok: false,
      message:
        Object.values(flattened.fieldErrors).flat()[0] ??
        flattened.formErrors[0] ??
        "Please check provider settings.",
    };
  }

  const setting = await db.platformNotificationProviderSetting.upsert({
    where: {
      channel: parsed.data.channel,
    },
    update: {
      providerName: parsed.data.providerName,
      senderLabel: parsed.data.senderLabel ?? null,
      supportFrom: parsed.data.supportFrom ?? null,
      webhookUrl: parsed.data.webhookUrl ?? null,
      isEnabled: parsed.data.isEnabled,
      isSandboxMode: parsed.data.isSandboxMode,
      health: parsed.data.health,
      updatedById: admin.id,
    },
    create: {
      channel: parsed.data.channel,
      providerName: parsed.data.providerName,
      senderLabel: parsed.data.senderLabel ?? null,
      supportFrom: parsed.data.supportFrom ?? null,
      webhookUrl: parsed.data.webhookUrl ?? null,
      isEnabled: parsed.data.isEnabled,
      isSandboxMode: parsed.data.isSandboxMode,
      health: parsed.data.health,
      updatedById: admin.id,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_PROVIDER_SETTING_UPDATED",
      entityType: "PlatformNotificationProviderSetting",
      entityId: setting.id,
      metadata: {
        channel: setting.channel,
        providerName: setting.providerName,
        isEnabled: setting.isEnabled,
        health: setting.health,
      },
    },
  });

  revalidateNotificationPaths();

  return {
    ok: true,
    message: "Provider settings saved.",
  };
}

export async function updateNotificationAutomationRule(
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

  const parsed = automationRuleSchema.safeParse({
    key: getText(formData, "key"),
    channel: getText(formData, "channel"),
    isEnabled: getText(formData, "isEnabled") || "false",
    triggerOffsetDays: getText(formData, "triggerOffsetDays") || "0",
    audiencePlan: getText(formData, "audiencePlan") || "ALL",
    maxAttempts: getText(formData, "maxAttempts") || "1",
    quietHoursStart: getText(formData, "quietHoursStart") || "21:00",
    quietHoursEnd: getText(formData, "quietHoursEnd") || "09:00",
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();

    return {
      ok: false,
      message:
        Object.values(flattened.fieldErrors).flat()[0] ??
        flattened.formErrors[0] ??
        "Please check automation rule.",
    };
  }

  const rule = await db.platformNotificationAutomationRule.upsert({
    where: {
      key_channel: {
        key: parsed.data.key,
        channel: parsed.data.channel,
      },
    },
    update: {
      isEnabled: parsed.data.isEnabled,
      triggerOffsetDays: parsed.data.triggerOffsetDays,
      audiencePlan: parsed.data.audiencePlan,
      maxAttempts: parsed.data.maxAttempts,
      quietHoursStart: parsed.data.quietHoursStart,
      quietHoursEnd: parsed.data.quietHoursEnd,
      updatedById: admin.id,
    },
    create: {
      key: parsed.data.key,
      channel: parsed.data.channel,
      isEnabled: parsed.data.isEnabled,
      triggerOffsetDays: parsed.data.triggerOffsetDays,
      audiencePlan: parsed.data.audiencePlan,
      maxAttempts: parsed.data.maxAttempts,
      quietHoursStart: parsed.data.quietHoursStart,
      quietHoursEnd: parsed.data.quietHoursEnd,
      updatedById: admin.id,
    },
  });

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_AUTOMATION_RULE_UPDATED",
      entityType: "PlatformNotificationAutomationRule",
      entityId: rule.id,
      metadata: {
        key: rule.key,
        channel: rule.channel,
        isEnabled: rule.isEnabled,
        audiencePlan: rule.audiencePlan,
      },
    },
  });

  revalidateNotificationPaths();

  return {
    ok: true,
    message: "Automation rule saved.",
  };
}

export async function runNotificationAutomationNow(
  previousState: AdminNotificationTemplateActionState,
  formData?: FormData,
): Promise<AdminNotificationTemplateActionState> {
  void previousState;
  void formData;

  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const result = await runNotificationAutomation(admin);

  revalidateNotificationPaths();

  return {
    ok: true,
    message: `Automation checked ${result.eligibleCount} owners and logged ${result.createdCount} reminders. Skipped ${result.skippedCount}.`,
  };
}

export async function runNotificationRetryQueueNow(
  previousState: AdminNotificationTemplateActionState,
  formData?: FormData,
): Promise<AdminNotificationTemplateActionState> {
  void previousState;
  void formData;

  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const result = await runNotificationRetryQueue(admin);

  revalidateNotificationPaths();

  return {
    ok: true,
    message: `Retry queue checked ${result.failedChecked} failed records and queued ${result.retriedCount} retries.`,
  };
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
