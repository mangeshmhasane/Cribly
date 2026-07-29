import "server-only";
import type { Prisma } from "@prisma/client";
import { getPlatformPaymentInstructions } from "@/features/payments/platform-payment-settings";
import { db } from "@/server/db";
import type { AdminPaymentFilters } from "./search-params";

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export type AdminPaymentOperationsData = Awaited<ReturnType<typeof getAdminPaymentOperationsData>>;

const razorpayWebhookAuditActions = [
  "RAZORPAY_PAYMENT_CAPTURED_WEBHOOK",
  "RAZORPAY_PAYMENT_FAILED_WEBHOOK",
  "RAZORPAY_WEBHOOK_INVALID_SIGNATURE",
  "RAZORPAY_WEBHOOK_INVALID_JSON",
  "RAZORPAY_WEBHOOK_IGNORED_MISSING_IDS",
  "RAZORPAY_WEBHOOK_PAYMENT_NOT_FOUND",
  "RAZORPAY_WEBHOOK_DUPLICATE_PAID_EVENT",
  "RAZORPAY_WEBHOOK_EVENT_IGNORED",
  "RAZORPAY_WEBHOOK_NON_PENDING_PAYMENT",
];

function getEndOfDay(value: string) {
  const date = new Date(`${value}T23:59:59.999Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function getStartOfDay(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function buildPaymentWhere(filters: AdminPaymentFilters): Prisma.OwnerPlanPaymentWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  const from = filters.from ? getStartOfDay(filters.from) : undefined;
  const to = filters.to ? getEndOfDay(filters.to) : undefined;

  if (from) {
    createdAt.gte = from;
  }

  if (to) {
    createdAt.lte = to;
  }

  return {
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.plan ? { plan: filters.plan } : {}),
    ...(filters.billingCycle ? { billingCycle: filters.billingCycle } : {}),
    ...(filters.provider ? { provider: filters.provider } : {}),
    ...(Object.keys(createdAt).length > 0 ? { createdAt } : {}),
    ...(filters.q
      ? {
          OR: [
            {
              receiptNumber: {
                contains: filters.q,
                mode: "insensitive",
              },
            },
            {
              providerOrderId: {
                contains: filters.q,
                mode: "insensitive",
              },
            },
            {
              providerPaymentId: {
                contains: filters.q,
                mode: "insensitive",
              },
            },
            {
              owner: {
                OR: [
                  {
                    businessName: {
                      contains: filters.q,
                      mode: "insensitive",
                    },
                  },
                  {
                    displayName: {
                      contains: filters.q,
                      mode: "insensitive",
                    },
                  },
                  {
                    contactName: {
                      contains: filters.q,
                      mode: "insensitive",
                    },
                  },
                  {
                    contactPhone: {
                      contains: filters.q,
                      mode: "insensitive",
                    },
                  },
                  {
                    contactEmail: {
                      contains: filters.q,
                      mode: "insensitive",
                    },
                  },
                  {
                    user: {
                      OR: [
                        {
                          name: {
                            contains: filters.q,
                            mode: "insensitive",
                          },
                        },
                        {
                          email: {
                            contains: filters.q,
                            mode: "insensitive",
                          },
                        },
                        {
                          phone: {
                            contains: filters.q,
                            mode: "insensitive",
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        }
      : {}),
  };
}

const paymentSelect = {
  id: true,
  receiptNumber: true,
  purchaseType: true,
  quantity: true,
  addOnCode: true,
  plan: true,
  billingCycle: true,
  baseAmount: true,
  discountType: true,
  discountValue: true,
  discountAmount: true,
  finalAmount: true,
  status: true,
  provider: true,
  manualPaymentMethod: true,
  paymentReference: true,
  ownerPaymentNote: true,
  paymentSubmittedAt: true,
  providerOrderId: true,
  providerPaymentId: true,
  adminNote: true,
  paidAt: true,
  expiresAt: true,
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
      planExpiresAt: true,
      verificationStatus: true,
      _count: {
        select: {
          properties: true,
          leads: true,
        },
      },
    },
  },
  packageRequest: {
    select: {
      id: true,
      status: true,
      message: true,
      createdAt: true,
    },
  },
  markedBy: {
    select: {
      name: true,
      email: true,
    },
  },
} satisfies Prisma.OwnerPlanPaymentSelect;

function withOwnerName<T extends { owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
} }>(payment: T) {
  return {
    ...payment,
    ownerName:
      payment.owner.businessName ??
      payment.owner.displayName ??
      payment.owner.contactName ??
      "Owner",
  };
}

export async function getAdminPaymentOperationsData(filters: AdminPaymentFilters = {}) {
  const now = new Date();
  const renewalWindowEnd = addDays(now, 15);
  const stalePendingCutoff = addDays(now, -1);
  const webhookWindowStart = addDays(now, -7);
  const where = buildPaymentWhere(filters);

  const [
    payments,
    totalPayments,
    pendingPayments,
    paidPayments,
    failedPayments,
    paidAggregate,
    pendingAggregate,
    failedAggregate,
    discountAggregate,
    awaitingCheckoutPayments,
    checkoutStartedPayments,
    stalePendingPayments,
    recentWebhookSuccessCount,
    recentWebhookIssueCount,
    planRevenue,
    expiringOwners,
    expiredOwners,
    paymentInstructions,
    ownersForInvoice,
  ] = await Promise.all([
    db.ownerPlanPayment.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      take: 80,
      select: paymentSelect,
    }),
    db.ownerPlanPayment.count({ where }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: "PENDING",
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: "PAID",
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: {
          in: ["FAILED", "CANCELLED", "EXPIRED"],
        },
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        ...where,
        status: "PAID",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        ...where,
        status: "PENDING",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        ...where,
        status: {
          in: ["FAILED", "CANCELLED", "EXPIRED"],
        },
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        ...where,
        status: "PAID",
      },
      _sum: {
        discountAmount: true,
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: "PENDING",
        providerOrderId: null,
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: "PENDING",
        providerOrderId: {
          not: null,
        },
      },
    }),
    db.ownerPlanPayment.count({
      where: {
        ...where,
        status: "PENDING",
        createdAt: {
          lt: stalePendingCutoff,
        },
      },
    }),
    db.auditLog.count({
      where: {
        entityType: "OwnerPlanPayment",
        action: "RAZORPAY_PAYMENT_CAPTURED_WEBHOOK",
        createdAt: {
          gte: webhookWindowStart,
        },
      },
    }),
    db.auditLog.count({
      where: {
        entityType: "OwnerPlanPayment",
        action: {
          in: razorpayWebhookAuditActions.filter(
            (action) => action !== "RAZORPAY_PAYMENT_CAPTURED_WEBHOOK",
          ),
        },
        createdAt: {
          gte: webhookWindowStart,
        },
      },
    }),
    db.ownerPlanPayment.groupBy({
      by: ["plan"],
      where: {
        ...where,
        status: "PAID",
      },
      _count: {
        id: true,
      },
      _sum: {
        finalAmount: true,
        discountAmount: true,
      },
      orderBy: {
        _sum: {
          finalAmount: "desc",
        },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          gte: now,
          lte: renewalWindowEnd,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 12,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        billingCycle: true,
        planFinalAmount: true,
        planExpiresAt: true,
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        plan: {
          not: "FREE",
        },
        planExpiresAt: {
          lt: now,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: 12,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        billingCycle: true,
        planFinalAmount: true,
        planExpiresAt: true,
        _count: {
          select: {
            properties: true,
            leads: true,
          },
        },
      },
    }),
    getPlatformPaymentInstructions(),
    db.ownerProfile.findMany({
      where: {
        user: {
          status: "ACTIVE",
        },
      },
      orderBy: [
        {
          businessName: "asc",
        },
        {
          displayName: "asc",
        },
      ],
      take: 200,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        plan: true,
        billingCycle: true,
        propertyLimit: true,
        planExpiresAt: true,
        _count: {
          select: {
            properties: true,
          },
        },
      },
    }),
  ]);
  const paymentIds = payments.map((payment) => payment.id);
  const recentPaymentAuditLogs = paymentIds.length
    ? await db.auditLog.findMany({
        where: {
          entityType: "OwnerPlanPayment",
          entityId: {
            in: paymentIds,
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 24,
        select: {
          id: true,
          action: true,
          entityId: true,
          createdAt: true,
          adminUser: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      })
    : [];
  const recentRazorpayWebhookLogs = await db.auditLog.findMany({
    where: {
      entityType: "OwnerPlanPayment",
      action: {
        in: razorpayWebhookAuditActions,
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 16,
    select: {
      id: true,
      action: true,
      entityId: true,
      createdAt: true,
      adminUser: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });
  const auditById = new Map(
    [...recentRazorpayWebhookLogs, ...recentPaymentAuditLogs].map((log) => [log.id, log]),
  );

  return {
    stats: {
      totalPayments,
      pendingPayments,
      paidPayments,
      failedPayments,
      paidAmount: paidAggregate._sum.finalAmount ?? 0,
      pendingAmount: pendingAggregate._sum.finalAmount ?? 0,
      failedAmount: failedAggregate._sum.finalAmount ?? 0,
      discountAmount: discountAggregate._sum.discountAmount ?? 0,
      awaitingCheckoutPayments,
      checkoutStartedPayments,
      stalePendingPayments,
      recentWebhookSuccessCount,
      recentWebhookIssueCount,
      expiringOwners: expiringOwners.length,
      expiredOwners: expiredOwners.length,
    },
    payments: payments.map(withOwnerName),
    failedPaymentRecords: payments
      .filter((payment) => ["FAILED", "CANCELLED", "EXPIRED"].includes(payment.status))
      .map(withOwnerName),
    planRevenue: planRevenue.map((plan) => ({
      plan: plan.plan,
      count: plan._count.id,
      amount: plan._sum.finalAmount ?? 0,
      discountAmount: plan._sum.discountAmount ?? 0,
    })),
    expiringOwners: expiringOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    expiredOwners: expiredOwners.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    paymentInstructions,
    ownersForInvoice: ownersForInvoice.map((owner) => ({
      ...owner,
      ownerName: owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner",
    })),
    recentPaymentAuditLogs: [...auditById.values()]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 32),
  };
}

export async function getAdminPaymentsForExport(filters: AdminPaymentFilters = {}) {
  const payments = await db.ownerPlanPayment.findMany({
    where: buildPaymentWhere(filters),
    orderBy: {
      createdAt: "desc",
    },
    select: paymentSelect,
  });

  return payments.map(withOwnerName);
}
