import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";

export type AdminRequestPgFilters = {
  q?: string;
  status?: "ALL" | "NEW" | "ASSIGNED" | "CONTACTED" | "VISIT_SCHEDULED" | "CONVERTED" | "LOST" | "CLOSED";
};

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

function buildRequestPgWhere(filters: AdminRequestPgFilters): Prisma.LeadWhereInput {
  const conditions: Prisma.LeadWhereInput[] = [
    {
      type: "REQUEST_PG",
    },
  ];

  if (filters.status && filters.status !== "ALL") {
    conditions.push({
      status: filters.status,
    });
  }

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
          message: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  return {
    AND: conditions,
  };
}

function buildSuggestedPropertyWhere(lead: {
  preferredLocality: string | null;
  budgetMin: DecimalLike | number | string | null;
  budgetMax: DecimalLike | number | string | null;
  gender: string | null;
  sharingType: string | null;
}): Prisma.PropertyWhereInput {
  const budgetMin = decimalToNumber(lead.budgetMin);
  const budgetMax = decimalToNumber(lead.budgetMax);
  const conditions: Prisma.PropertyWhereInput[] = [
    {
      status: "APPROVED",
    },
  ];

  if (lead.preferredLocality) {
    conditions.push({
      OR: [
        {
          locality: {
            contains: lead.preferredLocality,
            mode: "insensitive",
          },
        },
        {
          city: {
            contains: lead.preferredLocality,
            mode: "insensitive",
          },
        },
        {
          landmark: {
            contains: lead.preferredLocality,
            mode: "insensitive",
          },
        },
        {
          address: {
            contains: lead.preferredLocality,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  if (lead.gender) {
    conditions.push({
      genderAllowed: {
        in: lead.gender === "UNISEX" ? ["UNISEX"] : [lead.gender as "MALE" | "FEMALE", "UNISEX"],
      },
    });
  }

  if (lead.sharingType) {
    conditions.push({
      roomTypes: {
        some: {
          sharingType: lead.sharingType as "SINGLE" | "DOUBLE" | "TRIPLE" | "FOUR_SHARING" | "FOUR_PLUS",
        },
      },
    });
  }

  if (budgetMin !== null || budgetMax !== null) {
    conditions.push({
      OR: [
        {
          roomTypes: {
            some: {
              monthlyRent: {
                ...(budgetMin !== null ? { gte: budgetMin } : {}),
                ...(budgetMax !== null ? { lte: budgetMax } : {}),
              },
            },
          },
        },
        {
          minPrice: {
            ...(budgetMax !== null ? { lte: budgetMax } : {}),
          },
          maxPrice: {
            ...(budgetMin !== null ? { gte: budgetMin } : {}),
          },
        },
      ],
    });
  }

  return {
    AND: conditions,
  };
}

function scoreSuggestedProperty(property: {
  isVerified: boolean;
  isFeatured: boolean;
  images: Array<{ id: string }>;
  availableBeds: number | null;
  minPriceNumber: number | null;
}) {
  let score = 50;

  if (property.isVerified) {
    score += 20;
  }

  if (property.isFeatured) {
    score += 8;
  }

  if (property.images.length >= 3) {
    score += 10;
  }

  if ((property.availableBeds ?? 0) > 0) {
    score += 10;
  }

  if (property.minPriceNumber !== null) {
    score += 2;
  }

  return Math.min(score, 100);
}

export async function getAdminRequestPgData(filters: AdminRequestPgFilters = {}, selectedLeadId?: string) {
  const [stats, leads] = await Promise.all([
    db.lead.groupBy({
      by: ["status"],
      where: {
        type: "REQUEST_PG",
      },
      _count: {
        _all: true,
      },
    }),
    db.lead.findMany({
      where: buildRequestPgWhere(filters),
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        status: true,
        preferredLocality: true,
        budgetMin: true,
        budgetMax: true,
        gender: true,
        sharingType: true,
        moveInDate: true,
        message: true,
        createdAt: true,
        updatedAt: true,
        assignedAdmin: {
          select: {
            name: true,
            email: true,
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
        visitBookings: {
          select: {
            id: true,
          },
        },
      },
    }),
  ]);

  const mappedLeads = leads.map((lead) => ({
    ...lead,
    budgetMinNumber: decimalToNumber(lead.budgetMin),
    budgetMaxNumber: decimalToNumber(lead.budgetMax),
  }));
  const selectedLead = mappedLeads.find((lead) => lead.id === selectedLeadId) ?? mappedLeads[0] ?? null;
  const suggestedProperties = selectedLead
    ? await db.property.findMany({
        where: buildSuggestedPropertyWhere(selectedLead),
        orderBy: [
          {
            isVerified: "desc",
          },
          {
            updatedAt: "desc",
          },
        ],
        take: 8,
        select: {
          id: true,
          slug: true,
          title: true,
          locality: true,
          city: true,
          genderAllowed: true,
          propertyType: true,
          isVerified: true,
          isFeatured: true,
          minPrice: true,
          availableBeds: true,
          images: {
            orderBy: {
              sortOrder: "asc",
            },
            take: 1,
            select: {
              id: true,
              url: true,
              altText: true,
              objectPosition: true,
            },
          },
          roomTypes: {
            orderBy: {
              monthlyRent: "asc",
            },
            take: 3,
            select: {
              sharingType: true,
              monthlyRent: true,
            },
          },
          owner: {
            select: {
              id: true,
              businessName: true,
              displayName: true,
              contactName: true,
            },
          },
        },
      })
    : [];
  const mappedSuggestions = suggestedProperties
    .map((property) => ({
      ...property,
      minPriceNumber: decimalToNumber(property.minPrice),
      roomTypes: property.roomTypes.map((roomType) => ({
        ...roomType,
        monthlyRentNumber: decimalToNumber(roomType.monthlyRent),
      })),
    }))
    .map((property) => ({
      ...property,
      matchScore: scoreSuggestedProperty(property),
      ownerName:
        property.owner.businessName ??
        property.owner.displayName ??
        property.owner.contactName ??
        "Owner",
    }))
    .sort((first, second) => second.matchScore - first.matchScore);

  const countByStatus = new Map(stats.map((item) => [item.status, item._count._all]));

  return {
    stats: {
      total: stats.reduce((total, item) => total + item._count._all, 0),
      new: countByStatus.get("NEW") ?? 0,
      assigned: countByStatus.get("ASSIGNED") ?? 0,
      contacted: countByStatus.get("CONTACTED") ?? 0,
      visitScheduled: countByStatus.get("VISIT_SCHEDULED") ?? 0,
      converted: countByStatus.get("CONVERTED") ?? 0,
      closed: (countByStatus.get("CLOSED") ?? 0) + (countByStatus.get("LOST") ?? 0),
    },
    leads: mappedLeads,
    selectedLead,
    suggestedProperties: mappedSuggestions,
  };
}
