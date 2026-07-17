import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { AdminLeadFilters } from "./search-params";

export type AdminLeadListItem = Awaited<ReturnType<typeof getAdminLeads>>[number];
export type AdminLeadDetail = NonNullable<Awaited<ReturnType<typeof getAdminLeadById>>>;
export type AdminLeadAssignableAdmin = Awaited<
  ReturnType<typeof getAssignableAdminUsers>
>[number];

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

function buildAdminLeadWhere(filters: AdminLeadFilters): Prisma.LeadWhereInput {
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
                user: {
                  name: {
                    contains: filters.q,
                    mode: "insensitive",
                  },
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

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getAdminLeads(filters: AdminLeadFilters) {
  const leads = await db.lead.findMany({
    where: buildAdminLeadWhere(filters),
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      status: true,
      type: true,
      preferredLocality: true,
      sourcePage: true,
      createdAt: true,
      property: {
        select: {
          title: true,
          locality: true,
          city: true,
        },
      },
      assignedAdmin: {
        select: {
          name: true,
          email: true,
        },
      },
      owner: {
        select: {
          displayName: true,
          businessName: true,
          contactName: true,
          user: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  return leads.map((lead) => ({
    ...lead,
    ownerName: lead.owner
      ? lead.owner.businessName ??
        lead.owner.displayName ??
        lead.owner.contactName ??
        lead.owner.user.name ??
        "Owner"
      : "Not assigned",
  }));
}

export async function getAdminLeadById(leadId: string) {
  const lead = await db.lead.findUnique({
    where: {
      id: leadId,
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
      assignedAdmin: {
        select: {
          name: true,
          email: true,
        },
      },
      owner: {
        select: {
          id: true,
          displayName: true,
          businessName: true,
          contactName: true,
          contactPhone: true,
          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      },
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
    },
  });

  if (!lead) {
    return null;
  }

  return {
    ...lead,
    budgetMinNumber: decimalToNumber(lead.budgetMin),
    budgetMaxNumber: decimalToNumber(lead.budgetMax),
    ownerName: lead.owner
      ? lead.owner.businessName ??
        lead.owner.displayName ??
        lead.owner.contactName ??
        lead.owner.user.name ??
        "Owner"
      : "Not assigned",
    property: lead.property
      ? {
          ...lead.property,
          minPriceNumber: decimalToNumber(lead.property.minPrice),
        }
      : null,
  };
}

export async function getAssignableAdminUsers() {
  return db.adminUser.findMany({
    where: {
      status: "ACTIVE",
    },
    orderBy: [
      {
        role: "asc",
      },
      {
        email: "asc",
      },
    ],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });
}
