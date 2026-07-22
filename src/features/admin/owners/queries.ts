import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { AdminOwnerFilters } from "./search-params";

export type AdminOwnerListItem = Awaited<ReturnType<typeof getAdminOwners>>[number];
export type AdminOwnerDetail = NonNullable<Awaited<ReturnType<typeof getAdminOwnerDetail>>>;

function getOwnerName(owner: {
  businessName: string | null;
  displayName: string | null;
  contactName: string | null;
  user?: { name: string | null } | null;
}) {
  return owner.businessName ?? owner.displayName ?? owner.contactName ?? owner.user?.name ?? "Owner";
}

function buildAdminOwnerWhere(filters: AdminOwnerFilters): Prisma.OwnerProfileWhereInput {
  const conditions: Prisma.OwnerProfileWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        { displayName: { contains: filters.q, mode: "insensitive" } },
        { businessName: { contains: filters.q, mode: "insensitive" } },
        { contactName: { contains: filters.q, mode: "insensitive" } },
        { contactPhone: { contains: filters.q } },
        { contactEmail: { contains: filters.q, mode: "insensitive" } },
        { user: { name: { contains: filters.q, mode: "insensitive" } } },
        { user: { email: { contains: filters.q, mode: "insensitive" } } },
        { user: { phone: { contains: filters.q } } },
      ],
    });
  }

  if (filters.verificationStatus) {
    conditions.push({ verificationStatus: filters.verificationStatus });
  }

  if (filters.plan) {
    conditions.push({ plan: filters.plan });
  }

  if (filters.accountStatus) {
    conditions.push({ user: { status: filters.accountStatus } });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getAdminOwners(filters: AdminOwnerFilters = {}) {
  const owners = await db.ownerProfile.findMany({
    where: buildAdminOwnerWhere(filters),
    orderBy: [
      {
        verificationStatus: "asc",
      },
      {
        updatedAt: "desc",
      },
    ],
    select: {
      id: true,
      displayName: true,
      businessName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
      verificationStatus: true,
      plan: true,
      propertyLimit: true,
      whatsappLeadAccess: true,
      leadExportAccess: true,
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
          leads: true,
        },
      },
    },
  });

  return owners.map((owner) => ({
    ...owner,
    ownerName: getOwnerName(owner),
  }));
}

export async function getAdminOwnerDetail(ownerId: string) {
  const owner = await db.ownerProfile.findUnique({
    where: {
      id: ownerId,
    },
    select: {
      id: true,
      displayName: true,
      businessName: true,
      contactName: true,
      contactPhone: true,
      contactEmail: true,
      verificationStatus: true,
      plan: true,
      propertyLimit: true,
      whatsappLeadAccess: true,
      leadExportAccess: true,
      billingCycle: true,
      planBaseAmount: true,
      planDiscountAmount: true,
      planFinalAmount: true,
      discountType: true,
      discountValue: true,
      discountNote: true,
      planStartedAt: true,
      planExpiresAt: true,
      verifiedAt: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          name: true,
          email: true,
          phone: true,
          status: true,
          lastLoginAt: true,
        },
      },
      properties: {
        orderBy: {
          updatedAt: "desc",
        },
        select: {
          id: true,
          title: true,
          city: true,
          locality: true,
          status: true,
          isVerified: true,
          isFeatured: true,
          availableBeds: true,
          updatedAt: true,
        },
      },
      documents: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          documentType: true,
          status: true,
          fileUrl: true,
          fileName: true,
          rejectionReason: true,
          createdAt: true,
          updatedAt: true,
        },
      },
      leads: {
        orderBy: {
          createdAt: "desc",
        },
        take: 8,
        select: {
          id: true,
          name: true,
          phone: true,
          status: true,
          type: true,
          createdAt: true,
          property: {
            select: {
              title: true,
              locality: true,
            },
          },
        },
      },
      packageRequests: {
        orderBy: {
          createdAt: "desc",
        },
        take: 8,
        select: {
          id: true,
          currentPlan: true,
          requestedPlan: true,
          status: true,
          billingCycle: true,
          baseAmount: true,
          discountType: true,
          discountValue: true,
          discountAmount: true,
          finalAmount: true,
          discountNote: true,
          startsAt: true,
          expiresAt: true,
          reviewedAt: true,
          adminNote: true,
          createdAt: true,
          reviewedBy: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      planPayments: {
        orderBy: {
          createdAt: "desc",
        },
        take: 8,
        select: {
          id: true,
          plan: true,
          billingCycle: true,
          baseAmount: true,
          discountAmount: true,
          finalAmount: true,
          status: true,
          provider: true,
          manualPaymentMethod: true,
          paymentReference: true,
          ownerPaymentNote: true,
          paymentSubmittedAt: true,
          receiptNumber: true,
          providerOrderId: true,
          providerPaymentId: true,
          adminNote: true,
          paidAt: true,
          expiresAt: true,
          createdAt: true,
          markedBy: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      _count: {
        select: {
          properties: true,
          leads: true,
        },
      },
    },
  });

  if (!owner) {
    return null;
  }

  return {
    ...owner,
    ownerName: getOwnerName(owner),
  };
}
