import "server-only";
import { db } from "@/server/db";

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

export async function getAdminOwners() {
  const owners = await db.ownerProfile.findMany({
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
