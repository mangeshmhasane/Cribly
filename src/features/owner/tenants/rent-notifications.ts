import "server-only";

import { createOwnerNotification } from "@/features/notifications/server";
import { formatDate, formatInr } from "@/lib/format";
import { db } from "@/server/db";
import { getTenantFeatureAccess } from "./access";
import { decimalToNumber, getCurrentRentPeriod, getTenantRentStatus } from "./rent-period";

export async function syncTenantRentNotifications(now = new Date()) {
  const tenants = await db.tenant.findMany({
    where: {
      status: {
        in: ["ACTIVE", "NOTICE_PERIOD"],
      },
    },
    select: {
      id: true,
      name: true,
      rentAmount: true,
      rentCycleDay: true,
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
          planExpiresAt: true,
          notificationPreference: true,
          planPayments: {
            where: {
              status: "PENDING",
            },
            select: {
              finalAmount: true,
            },
          },
        },
      },
      property: {
        select: {
          title: true,
        },
      },
      rentPayments: {
        orderBy: {
          periodStart: "desc",
        },
        take: 1,
        select: {
          periodStart: true,
          dueDate: true,
          status: true,
          paidAt: true,
        },
      },
    },
  });

  let created = 0;
  let skipped = 0;

  for (const tenant of tenants) {
    const tenantAccess = getTenantFeatureAccess(tenant.owner, now);

    if (!tenantAccess.rentNotificationsEnabled) {
      skipped += 1;
      continue;
    }

    const period = getCurrentRentPeriod(now, tenant.rentCycleDay);
    const payment =
      tenant.rentPayments.find(
        (rentPayment) => rentPayment.periodStart.getTime() === period.periodStart.getTime(),
      ) ?? null;
    const rentStatus = getTenantRentStatus({
      status: payment?.status,
      dueDate: payment?.dueDate ?? period.dueDate,
      paidAt: payment?.paidAt,
      now,
    });

    if (rentStatus.tone !== "amber" && rentStatus.tone !== "rose") {
      skipped += 1;
      continue;
    }

    const notificationMarker = `tenant-rent:${tenant.id}:${period.periodStart.toISOString()}`;
    const existing = await db.platformNotificationDeliveryLog.findFirst({
      where: {
        ownerId: tenant.owner.id,
        key: "TENANT_RENT_DUE",
        adminNote: notificationMarker,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    await createOwnerNotification(db, tenant.owner, {
      key: "TENANT_RENT_DUE",
      extraVariables: {
        tenantName: tenant.name,
        propertyName: tenant.property.title,
        rentAmount: formatInr(decimalToNumber(tenant.rentAmount) ?? 0),
        rentDueDate: formatDate(payment?.dueDate ?? period.dueDate),
        rentStatus: rentStatus.label.toLowerCase(),
      },
      adminNote: notificationMarker,
      provider: "TENANT_RENT_SYNC",
    });

    created += 1;
  }

  return {
    checked: tenants.length,
    created,
    skipped,
  };
}
