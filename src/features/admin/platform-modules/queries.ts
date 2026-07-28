import "server-only";

import { db } from "@/server/db";
import { ensureDefaultLegalPolicies } from "@/features/legal/queries";
import { defaultProviderSettings } from "@/features/admin/notifications/notification-template-definitions";

const recentLimit = 8;

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

export async function getTrustModuleData() {
  const [
    suspendedOwners,
    rejectedOwners,
    pendingKycDocuments,
    rejectedKycDocuments,
    rejectedProperties,
    pendingProperties,
    verifiedProperties,
    propertiesWithNoImages,
    propertiesMissingContact,
    urgentSafetyTickets,
    riskyOwners,
    riskyProperties,
    recentAuditLogs,
  ] = await Promise.all([
    db.ownerProfile.count({ where: { verificationStatus: "SUSPENDED" } }),
    db.ownerProfile.count({ where: { verificationStatus: "REJECTED" } }),
    db.ownerDocument.count({ where: { status: "PENDING" } }),
    db.ownerDocument.count({ where: { status: "REJECTED" } }),
    db.property.count({ where: { status: "REJECTED" } }),
    db.property.count({ where: { status: "PENDING_REVIEW" } }),
    db.property.count({ where: { isVerified: true, status: "APPROVED" } }),
    db.property.count({
      where: {
        status: { not: "ARCHIVED" },
        images: { none: {} },
      },
    }),
    db.property.count({
      where: {
        status: { not: "ARCHIVED" },
        OR: [{ contactPhone: null }, { contactName: null }],
      },
    }),
    db.supportTicket.count({
      where: {
        category: "SAFETY",
        priority: { in: ["HIGH", "URGENT"] },
        status: { notIn: ["RESOLVED", "CLOSED"] },
      },
    }),
    db.ownerProfile.findMany({
      where: {
        verificationStatus: { in: ["SUSPENDED", "REJECTED", "UNDER_REVIEW"] },
      },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        businessName: true,
        displayName: true,
        contactName: true,
        contactPhone: true,
        verificationStatus: true,
        updatedAt: true,
        user: {
          select: {
            name: true,
            email: true,
            phone: true,
            status: true,
          },
        },
        _count: {
          select: {
            properties: true,
            documents: true,
            leads: true,
          },
        },
      },
    }),
    db.property.findMany({
      where: {
        status: { not: "ARCHIVED" },
        OR: [
          { status: "REJECTED" },
          { images: { none: {} } },
          { contactPhone: null },
          { isVerified: false, status: "APPROVED" },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        title: true,
        city: true,
        locality: true,
        status: true,
        isVerified: true,
        contactName: true,
        contactPhone: true,
        rejectedReason: true,
        updatedAt: true,
        owner: {
          select: {
            businessName: true,
            displayName: true,
            contactName: true,
            verificationStatus: true,
          },
        },
        _count: {
          select: {
            images: true,
            leads: true,
          },
        },
      },
    }),
    db.auditLog.findMany({
      where: {
        OR: [
          { entityType: "Property" },
          { entityType: "OwnerProfile" },
          { entityType: "OwnerDocument" },
          { action: { contains: "SUSPEND" } },
          { action: { contains: "REJECT" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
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

  return {
    stats: {
      suspendedOwners,
      rejectedOwners,
      pendingKycDocuments,
      rejectedKycDocuments,
      rejectedProperties,
      pendingProperties,
      verifiedProperties,
      propertiesWithNoImages,
      propertiesMissingContact,
      urgentSafetyTickets,
      riskQueue:
        suspendedOwners +
        rejectedOwners +
        pendingKycDocuments +
        rejectedKycDocuments +
        rejectedProperties +
        propertiesWithNoImages +
        propertiesMissingContact +
        urgentSafetyTickets,
    },
    riskyOwners,
    riskyProperties,
    recentAuditLogs,
  };
}

export async function getMasterDataModuleData() {
  const [settings, cities, amenities, propertyCityGroups, auditLogs] = await Promise.all([
    db.platformSetting.findMany({
      orderBy: [{ group: "asc" }, { key: "asc" }],
      select: {
        id: true,
        key: true,
        group: true,
        label: true,
        value: true,
        valueType: true,
        description: true,
        isEditable: true,
        updatedAt: true,
      },
    }),
    db.platformCity.findMany({
      orderBy: [{ sortOrder: "asc" }, { city: "asc" }],
      select: {
        id: true,
        city: true,
        slug: true,
        state: true,
        description: true,
        imageUrl: true,
        localities: true,
        isPopular: true,
        isActive: true,
        sortOrder: true,
        updatedAt: true,
      },
    }),
    db.amenity.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        _count: {
          select: {
            properties: true,
          },
        },
      },
    }),
    db.property.groupBy({
      by: ["city"],
      where: {
        status: { not: "ARCHIVED" },
      },
      _count: { _all: true },
      orderBy: { _count: { city: "desc" } },
    }),
    db.auditLog.findMany({
      where: {
        entityType: { in: ["PlatformSetting", "PlatformCity", "Amenity"] },
      },
      orderBy: { createdAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        action: true,
        entityType: true,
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
  const cityNames = new Set(cities.map((city) => city.city.toLowerCase()));
  const unmanagedPropertyCities = propertyCityGroups
    .filter((city) => !cityNames.has(city.city.toLowerCase()))
    .map((city) => ({
      city: city.city,
      properties: city._count._all,
    }));

  return {
    settings,
    cities,
    amenities,
    propertyCityGroups: propertyCityGroups.map((city) => ({
      city: city.city,
      properties: city._count._all,
    })),
    unmanagedPropertyCities,
    auditLogs,
    stats: {
      settings: settings.length,
      cities: cities.length,
      activeCities: cities.filter((city) => city.isActive).length,
      popularCities: cities.filter((city) => city.isPopular && city.isActive).length,
      amenities: amenities.length,
      unusedAmenities: amenities.filter((amenity) => amenity._count.properties === 0).length,
      unmanagedCities: unmanagedPropertyCities.length,
    },
  };
}

export async function getContentModuleData() {
  await ensureDefaultLegalPolicies();

  const [policies, cities, featuredProperties, auditLogs] = await Promise.all([
    db.legalPolicy.findMany({
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: {
        id: true,
        title: true,
        slug: true,
        routePath: true,
        audience: true,
        status: true,
        description: true,
        publishedAt: true,
        updatedAt: true,
        _count: {
          select: {
            versions: true,
          },
        },
      },
    }),
    db.platformCity.findMany({
      orderBy: [{ sortOrder: "asc" }, { city: "asc" }],
      select: {
        id: true,
        city: true,
        slug: true,
        description: true,
        imageUrl: true,
        isActive: true,
        isPopular: true,
        updatedAt: true,
      },
    }),
    db.property.findMany({
      where: {
        status: "APPROVED",
        isFeatured: true,
      },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        title: true,
        slug: true,
        city: true,
        locality: true,
        isVerified: true,
        updatedAt: true,
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: {
            url: true,
            altText: true,
          },
        },
      },
    }),
    db.auditLog.findMany({
      where: {
        OR: [
          { entityType: { in: ["LegalPolicy", "LegalPolicyVersion", "PlatformCity"] } },
          { action: { contains: "FEATURED" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        action: true,
        entityType: true,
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
  const cityCardsMissingImages = cities.filter((city) => city.isPopular && !city.imageUrl);

  return {
    policies,
    cities,
    featuredProperties,
    cityCardsMissingImages,
    auditLogs,
    stats: {
      policies: policies.length,
      publishedPolicies: policies.filter((policy) => policy.status === "PUBLISHED").length,
      draftPolicies: policies.filter((policy) => policy.status === "DRAFT").length,
      inactivePolicies: policies.filter((policy) => policy.status === "INACTIVE").length,
      popularCities: cities.filter((city) => city.isPopular && city.isActive).length,
      inactiveCities: cities.filter((city) => !city.isActive).length,
      featuredProperties: featuredProperties.length,
      contentIssues:
        policies.filter((policy) => policy.status !== "PUBLISHED").length +
        cityCardsMissingImages.length,
    },
  };
}

export async function getRevenueModuleData() {
  const now = new Date();
  const renewalWindowEnd = new Date(now);
  renewalWindowEnd.setDate(renewalWindowEnd.getDate() + 15);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    paidAggregate,
    paidMonthAggregate,
    pendingAggregate,
    discountAggregate,
    totalPayments,
    pendingPayments,
    paidPayments,
    failedPayments,
    packageRequests,
    pendingPackageRequests,
    approvedPackageRequests,
    rejectedPackageRequests,
    paidOwnerCount,
    freeOwnerCount,
    planMix,
    planRevenue,
    leadsThisMonth,
    activeProperties,
    pendingRequests,
    pendingPaymentRecords,
    expiringOwners,
    expiredOwners,
    recentAuditLogs,
  ] = await Promise.all([
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
        paidAt: {
          gte: monthStart,
        },
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PENDING",
      },
      _sum: {
        finalAmount: true,
      },
    }),
    db.ownerPlanPayment.aggregate({
      where: {
        status: "PAID",
      },
      _sum: {
        discountAmount: true,
      },
    }),
    db.ownerPlanPayment.count(),
    db.ownerPlanPayment.count({ where: { status: "PENDING" } }),
    db.ownerPlanPayment.count({ where: { status: "PAID" } }),
    db.ownerPlanPayment.count({
      where: {
        status: {
          in: ["FAILED", "CANCELLED", "EXPIRED"],
        },
      },
    }),
    db.ownerPackageRequest.count(),
    db.ownerPackageRequest.count({ where: { status: "PENDING" } }),
    db.ownerPackageRequest.count({ where: { status: "APPROVED" } }),
    db.ownerPackageRequest.count({ where: { status: "REJECTED" } }),
    db.ownerProfile.count({ where: { plan: { not: "FREE" } } }),
    db.ownerProfile.count({ where: { plan: "FREE" } }),
    db.ownerProfile.groupBy({
      by: ["plan"],
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: "desc",
        },
      },
    }),
    db.ownerPlanPayment.groupBy({
      by: ["plan"],
      where: {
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
    db.lead.count({
      where: {
        createdAt: {
          gte: monthStart,
        },
      },
    }),
    db.property.count({
      where: {
        status: "APPROVED",
      },
    }),
    db.ownerPackageRequest.findMany({
      where: {
        status: "PENDING",
      },
      orderBy: {
        createdAt: "asc",
      },
      take: recentLimit,
      select: {
        id: true,
        requestedPlan: true,
        currentPlan: true,
        billingCycle: true,
        baseAmount: true,
        discountAmount: true,
        finalAmount: true,
        message: true,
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
            _count: {
              select: {
                properties: true,
                leads: true,
              },
            },
          },
        },
      },
    }),
    db.ownerPlanPayment.findMany({
      where: {
        status: "PENDING",
      },
      orderBy: {
        createdAt: "asc",
      },
      take: recentLimit,
      select: {
        id: true,
        receiptNumber: true,
        plan: true,
        billingCycle: true,
        finalAmount: true,
        paymentReference: true,
        manualPaymentMethod: true,
        paymentSubmittedAt: true,
        createdAt: true,
        owner: {
          select: {
            id: true,
            businessName: true,
            displayName: true,
            contactName: true,
            contactPhone: true,
            contactEmail: true,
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
          gte: now,
          lte: renewalWindowEnd,
        },
      },
      orderBy: {
        planExpiresAt: "asc",
      },
      take: recentLimit,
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
      take: recentLimit,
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
    db.auditLog.findMany({
      where: {
        OR: [
          { entityType: "OwnerPackageRequest" },
          { entityType: "OwnerPlanPayment" },
          { action: { contains: "PACKAGE" } },
          { action: { contains: "PAYMENT" } },
        ],
      },
      orderBy: {
        createdAt: "desc",
      },
      take: recentLimit,
      select: {
        id: true,
        action: true,
        entityType: true,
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

  const ownerName = (owner: {
    businessName: string | null;
    displayName: string | null;
    contactName: string | null;
  }) => owner.businessName ?? owner.displayName ?? owner.contactName ?? "Owner";

  return {
    stats: {
      paidAmount: paidAggregate._sum.finalAmount ?? 0,
      paidMonthAmount: paidMonthAggregate._sum.finalAmount ?? 0,
      pendingAmount: pendingAggregate._sum.finalAmount ?? 0,
      discountAmount: discountAggregate._sum.discountAmount ?? 0,
      totalPayments,
      pendingPayments,
      paidPayments,
      failedPayments,
      packageRequests,
      pendingPackageRequests,
      approvedPackageRequests,
      rejectedPackageRequests,
      paidOwnerCount,
      freeOwnerCount,
      leadsThisMonth,
      activeProperties,
      expiringOwnerCount: expiringOwners.length,
      expiredOwnerCount: expiredOwners.length,
    },
    planMix: planMix.map((plan) => ({
      plan: plan.plan,
      owners: plan._count.id,
    })),
    planRevenue: planRevenue.map((plan) => ({
      plan: plan.plan,
      count: plan._count.id,
      amount: plan._sum.finalAmount ?? 0,
      discountAmount: plan._sum.discountAmount ?? 0,
    })),
    pendingRequests: pendingRequests.map((request) => ({
      ...request,
      ownerName: ownerName(request.owner),
    })),
    pendingPayments: pendingPaymentRecords.map((payment) => ({
      ...payment,
      ownerName: ownerName(payment.owner),
    })),
    expiringOwners: expiringOwners.map((owner) => ({
      ...owner,
      ownerName: ownerName(owner),
    })),
    expiredOwners: expiredOwners.map((owner) => ({
      ...owner,
      ownerName: ownerName(owner),
    })),
    recentAuditLogs,
  };
}

export async function getHealthModuleData() {
  const since24h = daysAgo(1);
  const since7d = daysAgo(7);

  const [
    providerSettings,
    failedNotifications24h,
    failedNotifications7d,
    deliveryVolume24h,
    openSupportTickets,
    urgentSupportTickets,
    unassignedSupportTickets,
    pendingPayments,
    failedPayments,
    pendingPropertyReviews,
    newLeads,
    unassignedLeads,
    recentFailedNotifications,
    recentAuditLogs,
  ] = await Promise.all([
    db.platformNotificationProviderSetting.findMany({
      orderBy: { channel: "asc" },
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
      },
    }),
    db.platformNotificationDeliveryLog.count({
      where: { status: "FAILED", createdAt: { gte: since24h } },
    }),
    db.platformNotificationDeliveryLog.count({
      where: { status: "FAILED", createdAt: { gte: since7d } },
    }),
    db.platformNotificationDeliveryLog.count({
      where: { createdAt: { gte: since24h } },
    }),
    db.supportTicket.count({ where: { status: { notIn: ["RESOLVED", "CLOSED"] } } }),
    db.supportTicket.count({
      where: {
        priority: { in: ["HIGH", "URGENT"] },
        status: { notIn: ["RESOLVED", "CLOSED"] },
      },
    }),
    db.supportTicket.count({
      where: {
        assignedAdminId: null,
        status: { notIn: ["RESOLVED", "CLOSED"] },
      },
    }),
    db.ownerPlanPayment.count({ where: { status: "PENDING" } }),
    db.ownerPlanPayment.count({ where: { status: "FAILED" } }),
    db.property.count({ where: { status: "PENDING_REVIEW" } }),
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.count({ where: { assignedAdminId: null, status: { in: ["NEW", "ASSIGNED"] } } }),
    db.platformNotificationDeliveryLog.findMany({
      where: { status: "FAILED" },
      orderBy: { createdAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        key: true,
        channel: true,
        provider: true,
        errorMessage: true,
        recipientPhone: true,
        recipientEmail: true,
        createdAt: true,
      },
    }),
    db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: recentLimit,
      select: {
        id: true,
        action: true,
        entityType: true,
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

  const normalizedProviderSettings = defaultProviderSettings.map((defaultSetting) => {
    const stored = providerSettings.find((provider) => provider.channel === defaultSetting.channel);

    return {
      id: stored?.id ?? defaultSetting.channel,
      channel: defaultSetting.channel,
      providerName: stored?.providerName ?? defaultSetting.providerName,
      senderLabel: stored?.senderLabel ?? defaultSetting.senderLabel,
      supportFrom: stored?.supportFrom ?? defaultSetting.supportFrom,
      webhookUrl: stored?.webhookUrl ?? defaultSetting.webhookUrl,
      isEnabled: stored?.isEnabled ?? defaultSetting.isEnabled,
      isSandboxMode: stored?.isSandboxMode ?? defaultSetting.isSandboxMode,
      health: stored?.health ?? defaultSetting.health,
      failureCount: stored?.failureCount ?? 0,
      lastTestedAt: stored?.lastTestedAt ?? null,
      updatedAt: stored?.updatedAt ?? null,
      isSaved: Boolean(stored),
    };
  });

  const readyProviders = normalizedProviderSettings.filter(
    (provider) => provider.isEnabled && provider.health === "READY",
  ).length;
  const degradedProviders = normalizedProviderSettings.filter(
    (provider) => provider.health === "DEGRADED",
  ).length;
  const disabledProviders = normalizedProviderSettings.filter(
    (provider) => !provider.isEnabled || provider.health === "DISABLED",
  ).length;
  const healthScore = Math.max(
    0,
    100 -
      failedNotifications24h * 4 -
      degradedProviders * 12 -
      urgentSupportTickets * 4 -
      failedPayments * 6,
  );

  return {
    providerSettings: normalizedProviderSettings,
    recentFailedNotifications,
    recentAuditLogs,
    stats: {
      healthScore,
      providers: normalizedProviderSettings.length,
      readyProviders,
      degradedProviders,
      disabledProviders,
      failedNotifications24h,
      failedNotifications7d,
      deliveryVolume24h,
      openSupportTickets,
      urgentSupportTickets,
      unassignedSupportTickets,
      pendingPayments,
      failedPayments,
      pendingPropertyReviews,
      newLeads,
      unassignedLeads,
    },
  };
}
