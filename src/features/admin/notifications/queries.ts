import "server-only";
import { db } from "@/server/db";
import {
  getDefaultNotificationTemplate,
  notificationChannels,
  notificationTemplateKeys,
} from "./notification-template-definitions";

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type AdminNotificationTemplatesData = Awaited<
  ReturnType<typeof getAdminNotificationTemplatesData>
>;

export async function getAdminNotificationTemplatesData() {
  const now = new Date();
  const expiryWindowEnd = addDays(now, 15);

  const [
    storedTemplates,
    activeTemplateCount,
    pendingInvoiceCount,
    pendingInvoiceAmount,
    expiringOwnerCount,
    expiredOwnerCount,
    upgradeTargetCount,
    pendingPackageRequests,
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
    },
    templates,
    recentUpdates: storedTemplates
      .filter((template) => template.updatedAt)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 8),
  };
}
