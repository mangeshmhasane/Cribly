import "server-only";
import type { NotificationChannel, NotificationTemplateKey } from "@prisma/client";
import { db } from "@/server/db";
import {
  defaultAutomationRules,
  defaultProviderSettings,
  getDefaultNotificationTemplate,
  notificationChannelLabels,
  notificationChannels,
  notificationTemplateKeys,
} from "./notification-template-definitions";
import { renderNotificationTemplate } from "./notification-rendering";

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type AdminNotificationTemplatesData = Awaited<
  ReturnType<typeof getAdminNotificationTemplatesData>
>;

export type AdminNotificationTemplateSearch = {
  ownerId?: string;
  templateKey?: string;
  channel?: string;
};

function isTemplateKey(value: string | undefined): value is NotificationTemplateKey {
  return notificationTemplateKeys.includes(value as NotificationTemplateKey);
}

function isNotificationChannel(value: string | undefined): value is NotificationChannel {
  return notificationChannels.includes(value as NotificationChannel);
}

function ownerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";
}

export async function getAdminNotificationTemplatesData(
  search: AdminNotificationTemplateSearch = {},
) {
  const now = new Date();
  const expiryWindowEnd = addDays(now, 15);
  const selectedTemplateKey = isTemplateKey(search.templateKey)
    ? search.templateKey
    : "PAYMENT_REMINDER";
  const selectedChannel = isNotificationChannel(search.channel) ? search.channel : "IN_APP";

  const [
    storedTemplates,
    activeTemplateCount,
    pendingInvoiceCount,
    pendingInvoiceAmount,
    expiringOwnerCount,
    expiredOwnerCount,
    upgradeTargetCount,
    pendingPackageRequests,
    ownerOptions,
    recentDeliveryLogs,
    loggedDeliveryCount,
    sentDeliveryCount,
    failedDeliveryCount,
    providerSettings,
    automationRules,
    enabledProviderCount,
    readyProviderCount,
    enabledAutomationCount,
    automationDeliveryCount,
    recentAutomationRuns,
  ] = await Promise.all([
    db.platformNotificationTemplate.findMany({
      orderBy: [
        {
          key: "asc",
        },
        {
          channel: "asc",
        },
      ],
      select: {
        id: true,
        key: true,
        channel: true,
        title: true,
        body: true,
        ctaLabel: true,
        ctaUrl: true,
        isActive: true,
        updatedAt: true,
        updatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.platformNotificationTemplate.count({ where: { isActive: true } }),
    db.ownerPlanPayment.count({ where: { status: "PENDING" } }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PENDING",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerProfile.count({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: expiryWindowEnd,
        },
      },
    }),
    db.ownerProfile.count({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          lt: now,
        },
      },
    }),
    db.ownerProfile.count({
      where: {
        plan: {
          in: ["FREE", "STARTER"],
        },
      },
    }),
    db.ownerPackageRequest.count({ where: { status: "PENDING" } }),
    db.ownerProfile.findMany({
      orderBy: {
        updatedAt: "desc",
      },
      take: 80,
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
          orderBy: {
            createdAt: "desc",
          },
          take: 5,
          select: {
            finalAmount: true,
          },
        },
      },
    }),
    db.platformNotificationDeliveryLog.findMany({
      orderBy: {
        createdAt: "desc",
      },
      take: 12,
      select: {
        id: true,
        key: true,
        channel: true,
        status: true,
        provider: true,
        retryCount: true,
        errorMessage: true,
        recipientName: true,
        recipientPhone: true,
        recipientEmail: true,
        renderedTitle: true,
        sentAt: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            businessName: true,
            displayName: true,
            contactName: true,
          },
        },
        sentBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.platformNotificationDeliveryLog.count({ where: { status: "LOGGED" } }),
    db.platformNotificationDeliveryLog.count({ where: { status: "SENT" } }),
    db.platformNotificationDeliveryLog.count({ where: { status: "FAILED" } }),
    db.platformNotificationProviderSetting.findMany({
      orderBy: {
        channel: "asc",
      },
      select: {
        id: true,
        channel: true,
        providerName: true,
        senderLabel: true,
        supportFrom: true,
        webhookUrl: true,
        isEnabled: true,
        isSandboxMode: true,
        health: true,
        failureCount: true,
        lastTestedAt: true,
        updatedAt: true,
        updatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.platformNotificationAutomationRule.findMany({
      orderBy: [
        {
          key: "asc",
        },
        {
          channel: "asc",
        },
      ],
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
        lastRunAt: true,
        updatedAt: true,
        updatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.platformNotificationProviderSetting.count({ where: { isEnabled: true } }),
    db.platformNotificationProviderSetting.count({ where: { health: "READY", isEnabled: true } }),
    db.platformNotificationAutomationRule.count({ where: { isEnabled: true } }),
    db.platformNotificationDeliveryLog.count({ where: { provider: "AUTOMATION" } }),
    db.auditLog.findMany({
      where: {
        action: {
          in: ["NOTIFICATION_AUTOMATION_RUN", "NOTIFICATION_RETRY_QUEUE_RUN"],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 6,
      select: {
        id: true,
        action: true,
        metadata: true,
        createdAt: true,
        adminUser: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  const templates = notificationTemplateKeys.flatMap((key) =>
    notificationChannels.map((channel) => {
      const stored = storedTemplates.find(
        (template) => template.key === key && template.channel === channel,
      );

      return {
        ...getDefaultNotificationTemplate(key, channel),
        ...stored,
        isSaved: Boolean(stored),
      };
    }),
  );

  const hydratedAutomationRules = defaultAutomationRules.map((defaultRule) => {
    const stored = automationRules.find(
      (rule) => rule.key === defaultRule.key && rule.channel === defaultRule.channel,
    );

    return {
      ...defaultRule,
      ...stored,
      isSaved: Boolean(stored),
    };
  });
  const activeAutomationRules = hydratedAutomationRules.filter((rule) => rule.isEnabled);
  const pausedAutomationRules = hydratedAutomationRules.filter((rule) => !rule.isEnabled);
  const activeRulesWithoutReadyProvider = activeAutomationRules.filter((rule) => {
    const provider = providerSettings.find((setting) => setting.channel === rule.channel);
    const defaultProvider = defaultProviderSettings.find((setting) => setting.channel === rule.channel);
    const mergedProvider = {
      ...defaultProvider,
      ...provider,
    };

    return !mergedProvider.isEnabled || mergedProvider.health !== "READY";
  });

  return {
    stats: {
      totalTemplates: templates.length,
      savedTemplates: storedTemplates.length,
      activeTemplateCount,
      pendingInvoiceCount,
      pendingInvoiceAmount: pendingInvoiceAmount._sum.finalAmount ?? 0,
      expiringOwnerCount,
      expiredOwnerCount,
      upgradeTargetCount,
      pendingPackageRequests,
      loggedDeliveryCount,
      sentDeliveryCount,
      failedDeliveryCount,
      enabledProviderCount,
      readyProviderCount,
      enabledAutomationCount,
      automationDeliveryCount,
      pausedAutomationCount: pausedAutomationRules.length,
      activeRulesWithoutReadyProviderCount: activeRulesWithoutReadyProvider.length,
    },
    providerSettings: defaultProviderSettings.map((defaultSetting) => {
      const stored = providerSettings.find((setting) => setting.channel === defaultSetting.channel);

      return {
        ...defaultSetting,
        ...stored,
        isSaved: Boolean(stored),
      };
    }),
    automationRules: hydratedAutomationRules,
    activeAutomationRules,
    pausedAutomationRules,
    activeRulesWithoutReadyProvider,
    templates,
    ownerOptions: ownerOptions.map((owner) => ({
      ...owner,
      ownerName: ownerName(owner),
      pendingInvoiceAmount: owner.planPayments.reduce(
        (total, payment) => total + payment.finalAmount,
        0,
      ),
    })),
    selected: {
      ownerId: search.ownerId ?? ownerOptions[0]?.id ?? "",
      templateKey: selectedTemplateKey,
      channel: selectedChannel,
    },
    preview: (() => {
      const selectedOwner =
        ownerOptions.find((owner) => owner.id === search.ownerId) ?? ownerOptions[0] ?? null;

      if (!selectedOwner) {
        return null;
      }

      const template =
        storedTemplates.find(
          (item) => item.key === selectedTemplateKey && item.channel === selectedChannel,
        ) ?? getDefaultNotificationTemplate(selectedTemplateKey, selectedChannel);
      const rendered = renderNotificationTemplate(template, selectedOwner);

      return {
        owner: {
          ...selectedOwner,
          ownerName: ownerName(selectedOwner),
        },
        template,
        rendered,
        channelLabel: notificationChannelLabels[selectedChannel],
      };
    })(),
    recentDeliveryLogs,
    recentUpdates: storedTemplates
      .filter((template) => template.updatedAt)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 8),
    recentAutomationRuns,
  };
}

export async function getAdminNotificationDeliveryDetail(id: string) {
  return db.platformNotificationDeliveryLog.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      key: true,
      channel: true,
      status: true,
      provider: true,
      providerMessageId: true,
      providerResponse: true,
      errorMessage: true,
      retryCount: true,
      nextRetryAt: true,
      recipientName: true,
      recipientPhone: true,
      recipientEmail: true,
      renderedTitle: true,
      renderedBody: true,
      ctaLabel: true,
      ctaUrl: true,
      visibleToOwner: true,
      visibleToUser: true,
      ownerReadAt: true,
      userReadAt: true,
      adminNote: true,
      sentAt: true,
      createdAt: true,
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          phone: true,
          email: true,
        },
      },
      template: {
        select: {
          id: true,
          title: true,
          body: true,
          isActive: true,
        },
      },
      sentBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });
}
