import "server-only";

import type {
  AdminUser,
  NotificationChannel,
  NotificationTemplateKey,
  OwnerPlan,
  Prisma,
} from "@prisma/client";
import { db } from "@/server/db";
import {
  defaultAutomationRules,
  defaultProviderSettings,
  getDefaultNotificationTemplate,
} from "./notification-template-definitions";
import { renderNotificationTemplate } from "./notification-rendering";

type AutomationOwner = {
  id: string;
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  plan: OwnerPlan;
  planExpiresAt: Date | null;
  notificationPreference: {
    inAppEnabled: boolean;
    smsEnabled: boolean;
    whatsappEnabled: boolean;
    emailEnabled: boolean;
    promotionalEnabled: boolean;
    transactionalEnabled: boolean;
  } | null;
  planPayments: Array<{
    finalAmount: number;
  }>;
};

type AutomationRule = {
  id?: string;
  key: NotificationTemplateKey;
  channel: NotificationChannel;
  isEnabled: boolean;
  triggerOffsetDays: number;
  audiencePlan: OwnerPlan | null;
  maxAttempts: number;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
};

type AutomationRunAdmin = Pick<AdminUser, "id">;

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function subtractDays(date: Date, days: number) {
  return addDays(date, -days);
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function getMinutesFromTime(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const [hours, minutes] = value.split(":").map(Number);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return null;
  }

  return hours * 60 + minutes;
}

function isWithinQuietHours(rule: AutomationRule, now: Date) {
  const start = getMinutesFromTime(rule.quietHoursStart);
  const end = getMinutesFromTime(rule.quietHoursEnd);

  if (start === null || end === null || start === end) {
    return false;
  }

  const current = now.getHours() * 60 + now.getMinutes();

  if (start < end) {
    return current >= start && current < end;
  }

  return current >= start || current < end;
}

function mergeRules(storedRules: AutomationRule[]) {
  const storedByKey = new Map(
    storedRules.map((rule) => [`${rule.key}-${rule.channel}`, rule] as const),
  );

  return defaultAutomationRules.map((defaultRule) => {
    const stored = storedByKey.get(`${defaultRule.key}-${defaultRule.channel}`);

    return {
      ...defaultRule,
      ...stored,
    };
  });
}

function buildAudienceWhere(rule: AutomationRule): Prisma.OwnerProfileWhereInput {
  return rule.audiencePlan ? { plan: rule.audiencePlan } : {};
}

function isPromotionalKey(key: NotificationTemplateKey) {
  return key === "RENEWAL_OFFER" || key === "UPGRADE_NUDGE" || key === "SAVED_PG_UPDATE";
}

function canUseChannel(owner: AutomationOwner, channel: NotificationChannel, key: NotificationTemplateKey) {
  const preference = owner.notificationPreference;

  if (!preference) {
    return !isPromotionalKey(key);
  }

  if (isPromotionalKey(key) && !preference.promotionalEnabled) {
    return false;
  }

  if (!isPromotionalKey(key) && !preference.transactionalEnabled) {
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

async function getEligibleOwners(rule: AutomationRule, now: Date): Promise<AutomationOwner[]> {
  const audienceWhere = buildAudienceWhere(rule);
  const ownerSelect = {
    id: true,
    businessName: true,
    displayName: true,
    contactName: true,
    contactPhone: true,
    contactEmail: true,
    plan: true,
    planExpiresAt: true,
    notificationPreference: {
      select: {
        inAppEnabled: true,
        smsEnabled: true,
        whatsappEnabled: true,
        emailEnabled: true,
        promotionalEnabled: true,
        transactionalEnabled: true,
      },
    },
    planPayments: {
      where: {
        status: "PENDING",
      },
      select: {
        finalAmount: true,
      },
    },
  } satisfies Prisma.OwnerProfileSelect;

  if (rule.key === "PAYMENT_REMINDER") {
    const cutoff = subtractDays(now, rule.triggerOffsetDays);

    return db.ownerProfile.findMany({
      where: {
        ...audienceWhere,
        planPayments: {
          some: {
            status: "PENDING",
            createdAt: {
              lte: cutoff,
            },
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 250,
      select: ownerSelect,
    });
  }

  if (rule.key === "PLAN_EXPIRING" || rule.key === "RENEWAL_OFFER") {
    const windowDays = Math.max(rule.triggerOffsetDays, 1);

    return db.ownerProfile.findMany({
      where: {
        ...audienceWhere,
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: addDays(now, windowDays),
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 250,
      select: ownerSelect,
    });
  }

  if (rule.key === "PLAN_EXPIRED") {
    return db.ownerProfile.findMany({
      where: {
        ...audienceWhere,
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          lte: subtractDays(now, rule.triggerOffsetDays),
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 250,
      select: ownerSelect,
    });
  }

  if (rule.key === "UPGRADE_NUDGE") {
    const defaultPlans: OwnerPlan[] = rule.audiencePlan ? [rule.audiencePlan] : ["FREE", "STARTER"];

    return db.ownerProfile.findMany({
      where: {
        plan: {
          in: defaultPlans,
        },
        updatedAt: {
          lte: subtractDays(now, rule.triggerOffsetDays),
        },
      },
      orderBy: {
        updatedAt: "asc",
      },
      take: 250,
      select: ownerSelect,
    });
  }

  return [];
}

async function hasReachedDailyAttemptLimit(
  ownerId: string,
  rule: AutomationRule,
  since: Date,
) {
  const count = await db.platformNotificationDeliveryLog.count({
    where: {
      ownerId,
      key: rule.key,
      channel: rule.channel,
      provider: "AUTOMATION",
      createdAt: {
        gte: since,
      },
    },
  });

  return count >= rule.maxAttempts;
}

export async function runNotificationAutomation(admin: AutomationRunAdmin) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const storedRules = await db.platformNotificationAutomationRule.findMany({
    select: {
      id: true,
      key: true,
      channel: true,
      isEnabled: true,
      triggerOffsetDays: true,
      audiencePlan: true,
      maxAttempts: true,
      quietHoursStart: true,
      quietHoursEnd: true,
    },
  });
  const enabledRules = mergeRules(storedRules).filter((rule) => rule.isEnabled);
  const storedProviders = await db.platformNotificationProviderSetting.findMany({
    select: {
      channel: true,
      providerName: true,
      isEnabled: true,
      health: true,
    },
  });
  const providerByChannel = new Map(
    defaultProviderSettings
      .map((defaultProvider) => {
        const stored = storedProviders.find(
          (provider) => provider.channel === defaultProvider.channel,
        );

        return {
          ...defaultProvider,
          ...stored,
        };
      })
      .map((provider) => [provider.channel, provider] as const),
  );
  const storedTemplates = await db.platformNotificationTemplate.findMany({
    where: {
      isActive: true,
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

  let eligibleCount = 0;
  let createdCount = 0;
  let skippedCount = 0;
  let disabledProviderCount = 0;
  let quietHoursRuleCount = 0;
  const ruleSummaries: Array<{
    key: NotificationTemplateKey;
    channel: NotificationChannel;
    eligible: number;
    created: number;
    skipped: number;
  }> = [];

  for (const rule of enabledRules) {
    if (isWithinQuietHours(rule, now)) {
      quietHoursRuleCount += 1;
      ruleSummaries.push({
        key: rule.key,
        channel: rule.channel,
        eligible: 0,
        created: 0,
        skipped: 0,
      });
      continue;
    }

    const provider = providerByChannel.get(rule.channel);

    if (!provider?.isEnabled || provider.health === "DISABLED") {
      disabledProviderCount += 1;
      continue;
    }

    const template =
      storedTemplates.find(
        (storedTemplate) => storedTemplate.key === rule.key && storedTemplate.channel === rule.channel,
      ) ?? getDefaultNotificationTemplate(rule.key, rule.channel);
    const owners = await getEligibleOwners(rule, now);
    let ruleCreatedCount = 0;
    let ruleSkippedCount = 0;

    eligibleCount += owners.length;

    for (const owner of owners) {
      if (!canUseChannel(owner, rule.channel, rule.key)) {
        skippedCount += 1;
        ruleSkippedCount += 1;
        continue;
      }

      const reachedLimit = await hasReachedDailyAttemptLimit(owner.id, rule, todayStart);

      if (reachedLimit) {
        skippedCount += 1;
        ruleSkippedCount += 1;
        continue;
      }

      const rendered = renderNotificationTemplate(template, owner);

      await db.platformNotificationDeliveryLog.create({
        data: {
          templateId: "id" in template ? template.id ?? null : null,
          key: rule.key,
          channel: rule.channel,
          ownerId: owner.id,
          recipientName: rendered.recipientName,
          recipientPhone: rendered.recipientPhone,
          recipientEmail: rendered.recipientEmail,
          renderedTitle: rendered.title,
          renderedBody: rendered.body,
          ctaLabel: rendered.ctaLabel,
          ctaUrl: rendered.ctaUrl,
          status: "LOGGED",
          provider: "AUTOMATION",
          adminNote: `Automation generated from ${rule.key} rule.`,
          sentById: admin.id,
        },
      });

      createdCount += 1;
      ruleCreatedCount += 1;
    }

    await db.platformNotificationAutomationRule.updateMany({
      where: {
        key: rule.key,
        channel: rule.channel,
      },
      data: {
        lastRunAt: now,
      },
    });

    ruleSummaries.push({
      key: rule.key,
      channel: rule.channel,
      eligible: owners.length,
      created: ruleCreatedCount,
      skipped: ruleSkippedCount,
    });
  }

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_AUTOMATION_RUN",
      entityType: "PlatformNotificationAutomationRule",
      metadata: {
        eligibleCount,
        createdCount,
        skippedCount,
        disabledProviderCount,
        quietHoursRuleCount,
        ruleSummaries,
      },
    },
  });

  return {
    eligibleCount,
    createdCount,
    skippedCount,
    disabledProviderCount,
    quietHoursRuleCount,
    ruleSummaries,
  };
}

export async function runNotificationRetryQueue(admin: AutomationRunAdmin) {
  const now = new Date();
  const failedLogs = await db.platformNotificationDeliveryLog.findMany({
    where: {
      status: "FAILED",
      retryCount: {
        lt: 3,
      },
      OR: [
        {
          nextRetryAt: null,
        },
        {
          nextRetryAt: {
            lte: now,
          },
        },
      ],
    },
    orderBy: {
      createdAt: "asc",
    },
    take: 100,
    select: {
      id: true,
      templateId: true,
      key: true,
      channel: true,
      ownerId: true,
      userId: true,
      recipientName: true,
      recipientPhone: true,
      recipientEmail: true,
      renderedTitle: true,
      renderedBody: true,
      ctaLabel: true,
      ctaUrl: true,
      provider: true,
      retryCount: true,
      visibleToOwner: true,
      visibleToUser: true,
    },
  });
  let retriedCount = 0;

  for (const failedLog of failedLogs) {
    const nextRetryCount = failedLog.retryCount + 1;

    await db.platformNotificationDeliveryLog.create({
      data: {
        templateId: failedLog.templateId,
        key: failedLog.key,
        channel: failedLog.channel,
        ownerId: failedLog.ownerId,
        userId: failedLog.userId,
        recipientName: failedLog.recipientName,
        recipientPhone: failedLog.recipientPhone,
        recipientEmail: failedLog.recipientEmail,
        renderedTitle: failedLog.renderedTitle,
        renderedBody: failedLog.renderedBody,
        ctaLabel: failedLog.ctaLabel,
        ctaUrl: failedLog.ctaUrl,
        status: "LOGGED",
        provider: "RETRY_QUEUE",
        retryCount: nextRetryCount,
        visibleToOwner: failedLog.visibleToOwner,
        visibleToUser: failedLog.visibleToUser,
        adminNote: `Retry ${nextRetryCount} queued from failed delivery ${failedLog.id}.`,
        sentById: admin.id,
      },
    });

    await db.platformNotificationDeliveryLog.update({
      where: {
        id: failedLog.id,
      },
      data: {
        nextRetryAt: addDays(now, 1),
      },
    });

    retriedCount += 1;
  }

  await db.auditLog.create({
    data: {
      actorType: "ADMIN",
      actorId: admin.id,
      adminUserId: admin.id,
      action: "NOTIFICATION_RETRY_QUEUE_RUN",
      entityType: "PlatformNotificationDeliveryLog",
      metadata: {
        failedChecked: failedLogs.length,
        retriedCount,
      },
    },
  });

  return {
    failedChecked: failedLogs.length,
    retriedCount,
  };
}
