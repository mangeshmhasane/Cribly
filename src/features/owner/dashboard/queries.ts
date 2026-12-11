import "server-only";

import type { LeadStatus, Prisma, TenantRentStatus } from "@prisma/client";
import { db } from "@/server/db";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";

export type OwnerDashboardData = NonNullable<Awaited<ReturnType<typeof getOwnerDashboardData>>>;

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

const activeLeadStatuses: LeadStatus[] = ["NEW", "ASSIGNED", "CONTACTED", "VISIT_SCHEDULED", "BOOKED"];
const closedLeadStatuses: LeadStatus[] = ["CONVERTED", "LOST", "CLOSED", "SPAM"];
const activeTenantStatuses = ["ACTIVE", "NOTICE_PERIOD"] as const;

function decimalToNumber(value: DecimalLike | number | string | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (typeof value.toNumber === "function") {
    return value.toNumber();
  }

  const parsed = Number(value.toString());
  return Number.isFinite(parsed) ? parsed : null;
}

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
}

function addDays(value: Date, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

function daysBetween(from: Date, to: Date) {
  return Math.floor((startOfDay(to).getTime() - startOfDay(from).getTime()) / 86_400_000);
}

function getRentStatusLabel(status: TenantRentStatus, dueDate: Date, today: Date) {
  if (status === "PAID") {
    return "Paid";
  }

  if (status === "WAIVED") {
    return "Waived";
  }

  if (status === "PARTIAL") {
    return "Partially paid";
  }

  const dayDiff = daysBetween(today, dueDate);

  if (dayDiff < 0) {
    return "Overdue";
  }

  if (dayDiff === 0) {
    return "Due today";
  }

  return "Due soon";
}

function getVisitDateLabel(preferredAt: Date | null, today: Date) {
  if (!preferredAt) {
    return "Date pending";
  }

  const dayDiff = daysBetween(today, preferredAt);

  if (dayDiff === 0) {
    return "Today";
  }

  if (dayDiff === 1) {
    return "Tomorrow";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
  }).format(preferredAt);
}

function getTimeLabel(value: Date | null) {
  if (!value) {
    return "Time pending";
  }

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function getReminderMetadata(metadata: Prisma.JsonValue) {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return {
      tenantName: "Tenant",
      tenantPhone: null,
      propertyName: "Property",
      balanceAmount: 0,
      message: null,
    };
  }

  const data = metadata as Record<string, Prisma.JsonValue>;
  const tenantName = typeof data.tenantName === "string" ? data.tenantName : "Tenant";
  const tenantPhone = typeof data.tenantPhone === "string" ? data.tenantPhone : null;
  const propertyName = typeof data.propertyName === "string" ? data.propertyName : "Property";
  const balanceAmount = typeof data.balanceAmount === "number" ? data.balanceAmount : 0;
  const message = typeof data.message === "string" ? data.message : null;

  return {
    tenantName,
    tenantPhone,
    propertyName,
    balanceAmount,
    message,
  };
}

export async function getOwnerDashboardData() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const last30Days = startOfDay(addDays(now, -30));
  const next7DaysEnd = endOfDay(addDays(now, 7));

  const [
    totalProperties,
    approvedProperties,
    pendingProperties,
    draftProperties,
    rejectedProperties,
    totalLeads,
    activeLeads,
    leadsNeedingFollowUp,
    convertedLeadsLast30,
    totalLeadsLast30,
    leadStatusCounts,
    propertyLeadStatusCounts,
    leadPivotProperties,
    recentLeads,
    actionNeededProperties,
    upcomingVisits,
    todayVisitCount,
    activeTenants,
    rentItems,
    rentDueSoonCount,
    overdueRentCount,
    pendingPlanPayments,
    recentRentReminderLogs,
  ] = await Promise.all([
    db.property.count({ where: { ownerId: owner.id } }),
    db.property.count({ where: { ownerId: owner.id, status: "APPROVED" } }),
    db.property.count({ where: { ownerId: owner.id, status: "PENDING_REVIEW" } }),
    db.property.count({ where: { ownerId: owner.id, status: "DRAFT" } }),
    db.property.count({ where: { ownerId: owner.id, status: "REJECTED" } }),
    db.lead.count({ where: { ownerId: owner.id } }),
    db.lead.count({ where: { ownerId: owner.id, status: { in: activeLeadStatuses } } }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["NEW", "ASSIGNED"],
        },
        updatedAt: {
          lt: addDays(now, -1),
        },
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        status: "CONVERTED",
        updatedAt: {
          gte: last30Days,
        },
      },
    }),
    db.lead.count({
      where: {
        ownerId: owner.id,
        createdAt: {
          gte: last30Days,
        },
      },
    }),
    db.lead.groupBy({
      by: ["status"],
      where: {
        ownerId: owner.id,
      },
      _count: {
        _all: true,
      },
    }),
    db.lead.groupBy({
      by: ["propertyId", "status"],
      where: {
        ownerId: owner.id,
        propertyId: {
          not: null,
        },
        createdAt: {
          gte: last30Days,
        },
      },
      _count: {
        _all: true,
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 6,
      select: {
        id: true,
        title: true,
        locality: true,
        city: true,
        status: true,
        availableBeds: true,
        minPrice: true,
        _count: {
          select: {
            leads: true,
            visitBookings: true,
            tenants: true,
            images: true,
          },
        },
      },
    }),
    db.lead.findMany({
      where: {
        ownerId: owner.id,
        status: {
          notIn: closedLeadStatuses,
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        name: true,
        phone: true,
        status: true,
        type: true,
        createdAt: true,
        updatedAt: true,
        property: {
          select: {
            title: true,
            locality: true,
          },
        },
      },
    }),
    db.property.findMany({
      where: {
        ownerId: owner.id,
        status: {
          in: ["REJECTED", "DRAFT"],
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 4,
      select: {
        id: true,
        title: true,
        locality: true,
        city: true,
        status: true,
        rejectedReason: true,
        updatedAt: true,
      },
    }),
    db.visitBooking.findMany({
      where: {
        ownerId: owner.id,
        status: {
          in: ["REQUESTED", "CONFIRMED"],
        },
        OR: [
          {
            preferredAt: {
              gte: todayStart,
              lte: addDays(now, 14),
            },
          },
          {
            preferredAt: null,
          },
        ],
      },
      orderBy: [
        {
          preferredAt: "asc",
        },
        {
          createdAt: "desc",
        },
      ],
      take: 5,
      select: {
        id: true,
        name: true,
        phone: true,
        preferredAt: true,
        status: true,
        property: {
          select: {
            title: true,
            locality: true,
          },
        },
      },
    }),
    db.visitBooking.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["REQUESTED", "CONFIRMED"],
        },
        preferredAt: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    }),
    db.tenant.findMany({
      where: {
        ownerId: owner.id,
        status: {
          in: [...activeTenantStatuses],
        },
      },
      select: {
        id: true,
        rentAmount: true,
        status: true,
        property: {
          select: {
            id: true,
          },
        },
      },
    }),
    db.tenantRentPayment.findMany({
      where: {
        ownerId: owner.id,
        OR: [
          {
            status: {
              in: ["DUE", "PARTIAL", "OVERDUE"],
            },
          },
          {
            status: "PAID",
            paidAt: {
              gte: last30Days,
            },
          },
        ],
      },
      orderBy: {
        dueDate: "asc",
      },
      take: 8,
      select: {
        id: true,
        dueDate: true,
        rentAmount: true,
        paidAmount: true,
        status: true,
        tenant: {
          select: {
            id: true,
            name: true,
            phone: true,
            roomLabel: true,
          },
        },
        property: {
          select: {
            title: true,
            locality: true,
          },
        },
      },
    }),
    db.tenantRentPayment.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["DUE", "PARTIAL"],
        },
        dueDate: {
          gte: todayStart,
          lte: next7DaysEnd,
        },
      },
    }),
    db.tenantRentPayment.count({
      where: {
        ownerId: owner.id,
        status: {
          in: ["DUE", "PARTIAL", "OVERDUE"],
        },
        dueDate: {
          lt: todayStart,
        },
      },
    }),
    db.ownerPlanPayment.findMany({
      where: {
        ownerId: owner.id,
        status: "PENDING",
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 3,
      select: {
        id: true,
        plan: true,
        billingCycle: true,
        finalAmount: true,
        receiptNumber: true,
        createdAt: true,
      },
    }),
    db.auditLog.findMany({
      where: {
        actorType: "OWNER",
        actorId: owner.id,
        action: "TENANT_RENT_REMINDER_SENT",
        entityType: "TenantRentPayment",
        createdAt: {
          gte: last30Days,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 12,
      select: {
        id: true,
        entityId: true,
        metadata: true,
        createdAt: true,
      },
    }),
  ]);

  const lastReminderByPaymentId = new Map(
    recentRentReminderLogs
      .filter((log) => log.entityId)
      .map((log) => [log.entityId as string, log.createdAt]),
  );

  const rentRows = rentItems.map((item) => {
    const rentAmount = decimalToNumber(item.rentAmount) ?? 0;
    const paidAmount = decimalToNumber(item.paidAmount) ?? 0;
    const balanceAmount = Math.max(0, rentAmount - paidAmount);

    return {
      ...item,
      rentAmountNumber: rentAmount,
      paidAmountNumber: paidAmount,
      balanceAmount,
      statusLabel: getRentStatusLabel(item.status, item.dueDate, now),
      daysFromDue: daysBetween(now, item.dueDate),
      lastReminderAt: lastReminderByPaymentId.get(item.id) ?? null,
    };
  });

  const overdueRentRows = rentRows.filter((item) =>
    item.status !== "PAID" &&
    item.status !== "WAIVED" &&
    (item.status === "OVERDUE" || item.dueDate < todayStart),
  );
  const dueSoonRentRows = rentRows.filter((item) =>
    item.status !== "PAID" &&
    item.status !== "WAIVED" &&
    item.dueDate >= todayStart &&
    item.dueDate <= next7DaysEnd,
  );
  const rentCollectedThisMonth = rentRows
    .filter((item) => item.status === "PAID")
    .reduce((total, item) => total + item.paidAmountNumber, 0);
  const rentDueAmount = [...overdueRentRows, ...dueSoonRentRows].reduce(
    (total, item) => total + item.balanceAmount,
    0,
  );
  const overdueRentAmount = overdueRentRows.reduce((total, item) => total + item.balanceAmount, 0);
  const activeTenantCount = activeTenants.length;
  const availableBeds = leadPivotProperties.reduce(
    (total, property) => total + (property.availableBeds ?? 0),
    0,
  );
  const occupiedUnits = activeTenantCount;
  const estimatedCapacity = occupiedUnits + availableBeds;
  const occupancyPercent =
    estimatedCapacity > 0 ? Math.round((occupiedUnits / estimatedCapacity) * 100) : null;
  const conversionPercent =
    totalLeadsLast30 > 0 ? Math.round((convertedLeadsLast30 / totalLeadsLast30) * 100) : 0;

  return {
    owner,
    timeframe: {
      label: "Last 30 days",
      from: last30Days,
      to: now,
    },
    stats: {
      totalProperties,
      approvedProperties,
      pendingProperties,
      draftProperties,
      rejectedProperties,
      totalLeads,
      activeLeads,
      leadsNeedingFollowUp,
      convertedLeadsLast30,
      totalLeadsLast30,
      conversionPercent,
      todayVisitCount,
      upcomingVisitCount: upcomingVisits.length,
      activeTenantCount,
      rentDueSoonCount,
      overdueRentCount,
      rentDueAmount,
      overdueRentAmount,
      rentCollectedThisMonth,
      occupancyPercent,
      availableBeds,
    },
    leadStatusCounts: leadStatusCounts.map((row) => ({
      status: row.status,
      count: row._count._all,
    })),
    propertyLeadPivot: leadPivotProperties.map((property) => {
      const statusCounts = propertyLeadStatusCounts
        .filter((row) => row.propertyId === property.id)
        .map((row) => ({
          status: row.status,
          count: row._count._all,
        }));
      const propertyLeads = statusCounts.reduce((total, row) => total + row.count, 0);
      const propertyConverted = statusCounts
        .filter((row) => row.status === "CONVERTED")
        .reduce((total, row) => total + row.count, 0);

      return {
        ...property,
        minPriceNumber: decimalToNumber(property.minPrice),
        statusCounts,
        totalLeads: propertyLeads,
        convertedLeads: propertyConverted,
        conversionPercent:
          propertyLeads > 0 ? Math.round((propertyConverted / propertyLeads) * 100) : 0,
      };
    }),
    recentLeads: recentLeads.map((lead) => ({
      ...lead,
      ageHours: Math.max(0, Math.round((now.getTime() - lead.updatedAt.getTime()) / 3_600_000)),
      needsFollowUp: ["NEW", "ASSIGNED"].includes(lead.status) && lead.updatedAt < addDays(now, -1),
    })),
    actionNeededProperties,
    upcomingVisits: upcomingVisits.map((visit) => ({
      ...visit,
      dateLabel: getVisitDateLabel(visit.preferredAt, now),
      timeLabel: getTimeLabel(visit.preferredAt),
    })),
    rentRows,
    overdueRentRows,
    dueSoonRentRows,
    recentRentReminders: recentRentReminderLogs.map((log) => ({
      id: log.id,
      paymentId: log.entityId,
      createdAt: log.createdAt,
      ...getReminderMetadata(log.metadata),
    })),
    pendingPlanPayments,
  };
}
