import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { AdminPropertyFilters } from "./search-params";

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

export type AdminPropertyListItem = Awaited<ReturnType<typeof getAdminProperties>>[number];
export type AdminPropertyDetail = NonNullable<
  Awaited<ReturnType<typeof getAdminPropertyDetail>>
>;
export type AdminPropertyTimelineItem = Awaited<
  ReturnType<typeof getAdminPropertyTimeline>
>[number];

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

function buildAdminPropertyWhere(filters: AdminPropertyFilters): Prisma.PropertyWhereInput {
  const conditions: Prisma.PropertyWhereInput[] = [];

  if (filters.q) {
    conditions.push({
      OR: [
        {
          title: {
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
        {
          locality: {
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

  if (filters.propertyType) {
    conditions.push({
      propertyType: filters.propertyType,
    });
  }

  if (filters.flag === "VERIFIED") {
    conditions.push({
      isVerified: true,
    });
  }

  if (filters.flag === "FEATURED") {
    conditions.push({
      isFeatured: true,
    });
  }

  if (filters.flag === "UNFLAGGED") {
    conditions.push({
      isVerified: false,
      isFeatured: false,
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

export async function getAdminProperties(filters: AdminPropertyFilters = {}) {
  const properties = await db.property.findMany({
    where: buildAdminPropertyWhere(filters),
    orderBy: [
      {
        status: "asc",
      },
      {
        updatedAt: "desc",
      },
    ],
    select: {
      id: true,
      title: true,
      city: true,
      locality: true,
      status: true,
      propertyType: true,
      isVerified: true,
      isFeatured: true,
      minPrice: true,
      updatedAt: true,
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

  return properties.map((property) => ({
    ...property,
    minPriceNumber: decimalToNumber(property.minPrice),
    ownerName:
      property.owner.businessName ??
      property.owner.displayName ??
      property.owner.contactName ??
      property.owner.user.name ??
      "Owner",
  }));
}

export async function getAdminPropertyDetail(propertyId: string) {
  const property = await db.property.findUnique({
    where: {
      id: propertyId,
    },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      city: true,
      locality: true,
      address: true,
      landmark: true,
      pincode: true,
      propertyType: true,
      genderAllowed: true,
      minPrice: true,
      maxPrice: true,
      depositAmount: true,
      maintenanceAmount: true,
      electricityChargeType: true,
      foodChargeType: true,
      noticePeriodDays: true,
      lockInPeriodDays: true,
      totalBeds: true,
      availableBeds: true,
      contactName: true,
      contactPhone: true,
      isVerified: true,
      isFeatured: true,
      rejectedReason: true,
      updatedAt: true,
      owner: {
        select: {
          id: true,
          displayName: true,
          businessName: true,
          contactName: true,
          contactPhone: true,
          verificationStatus: true,
          user: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
        },
      },
      images: {
        orderBy: {
          sortOrder: "asc",
        },
        select: {
          id: true,
          url: true,
          altText: true,
          category: true,
          objectPosition: true,
          isPrimary: true,
        },
      },
      roomTypes: {
        orderBy: {
          monthlyRent: "asc",
        },
        select: {
          id: true,
          sharingType: true,
          monthlyRent: true,
          totalBeds: true,
          availableBeds: true,
          hasAc: true,
          hasAttachedBath: true,
          foodIncluded: true,
        },
      },
      amenities: {
        select: {
          amenity: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      rules: {
        orderBy: {
          createdAt: "asc",
        },
        select: {
          id: true,
          title: true,
          description: true,
        },
      },
    },
  });

  if (!property) {
    return null;
  }

  return {
    ...property,
    ownerName:
      property.owner.businessName ??
      property.owner.displayName ??
      property.owner.contactName ??
      property.owner.user.name ??
      "Owner",
    minPriceNumber: decimalToNumber(property.minPrice),
    maxPriceNumber: decimalToNumber(property.maxPrice),
    depositAmountNumber: decimalToNumber(property.depositAmount),
    maintenanceAmountNumber: decimalToNumber(property.maintenanceAmount),
    amenities: property.amenities.map(({ amenity }) => amenity),
    roomTypes: property.roomTypes.map((roomType) => ({
      ...roomType,
      monthlyRentNumber: decimalToNumber(roomType.monthlyRent),
    })),
  };
}

export async function getAdminPropertyTimeline(propertyId: string) {
  return db.auditLog.findMany({
    where: {
      entityType: "Property",
      entityId: propertyId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      action: true,
      metadata: true,
      createdAt: true,
      adminUser: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });
}
