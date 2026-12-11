import "server-only";
import type { Prisma } from "@prisma/client";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import type { OwnerLeadFilters } from "./search-params";

export type OwnerLeadListItem = Awaited<ReturnType<typeof getOwnerLeads>>[number];
export type OwnerLeadDetail = NonNullable<Awaited<ReturnType<typeof getOwnerLeadById>>>;

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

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

function buildOwnerLeadWhere(ownerId: string, filters: OwnerLeadFilters): Prisma.LeadWhereInput {
  const conditions: Prisma.LeadWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        {
          name: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: filters.q,
          },
        },
        {
          email: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          preferredLocality: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          property: {
            OR: [
              {
                title: {
                  contains: filters.q,
                  mode: "insensitive",
                },
              },
              {
                locality: {
                  contains: filters.q,
                  mode: "insensitive",
                },
              },
              {
                city: {
                  contains: filters.q,
                  mode: "insensitive",
                },
              },
            ],
          },
        },
      ],
    });
  }

  if (filters.status) {
    conditions.push({
      status: filters.status,
    });
  }

  if (filters.type) {
    conditions.push({
      type: filters.type,
    });
  }

  return {
    ownerId,
    ...(conditions.length > 0 ? { AND: conditions } : {}),
  };
}

export async function getOwnerLeads(filters: OwnerLeadFilters) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return [];
  }

  return db.lead.findMany({
    where: buildOwnerLeadWhere(owner.id, filters),
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      preferredLocality: true,
      moveInDate: true,
      sharingType: true,
      type: true,
      status: true,
      createdAt: true,
      message: true,
      property: {
        select: {
          title: true,
          locality: true,
          city: true,
        },
      },
      notes: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          note: true,
          createdAt: true,
        },
      },
    },
  });
}

export async function getOwnerLeadsForExport(filters: OwnerLeadFilters) {
  const owner = await getCurrentOwnerProfile();

  if (!owner || !owner.leadExportAccess) {
    return null;
  }

  const leads = await db.lead.findMany({
    where: buildOwnerLeadWhere(owner.id, filters),
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      preferredLocality: true,
      budgetMin: true,
      budgetMax: true,
      gender: true,
      sharingType: true,
      type: true,
      status: true,
      moveInDate: true,
      message: true,
      createdAt: true,
      updatedAt: true,
      property: {
        select: {
          title: true,
          locality: true,
          city: true,
        },
      },
    },
  });

  return leads.map((lead) => ({
    ...lead,
    budgetMinNumber: decimalToNumber(lead.budgetMin),
    budgetMaxNumber: decimalToNumber(lead.budgetMax),
  }));
}

export async function getOwnerLeadById(leadId: string) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const lead = await db.lead.findFirst({
    where: {
      id: leadId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      type: true,
      status: true,
      sourcePage: true,
      sourcePath: true,
      name: true,
      phone: true,
      email: true,
      preferredLocality: true,
      budgetMin: true,
      budgetMax: true,
      gender: true,
      sharingType: true,
      moveInDate: true,
      message: true,
      inquiryDetails: true,
      createdAt: true,
      updatedAt: true,
      property: {
        select: {
          id: true,
          title: true,
          slug: true,
          locality: true,
          city: true,
          minPrice: true,
          status: true,
        },
      },
      notes: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          authorType: true,
          note: true,
          createdAt: true,
          owner: {
            select: {
              displayName: true,
              businessName: true,
              contactName: true,
            },
          },
          adminUser: {
            select: {
              name: true,
              email: true,
            },
          },
        },
      },
      visitBookings: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          preferredAt: true,
          status: true,
          notes: true,
          createdAt: true,
        },
      },
      convertedTenant: {
        select: {
          id: true,
          status: true,
          rentCycleDay: true,
        },
      },
    },
  });

  if (!lead) {
    return null;
  }

  return {
    ...lead,
    budgetMinNumber: decimalToNumber(lead.budgetMin),
    budgetMaxNumber: decimalToNumber(lead.budgetMax),
    property: lead.property
      ? {
          ...lead.property,
          minPriceNumber: decimalToNumber(lead.property.minPrice),
        }
      : null,
  };
}
