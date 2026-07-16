import "server-only";
import type { Prisma } from "@prisma/client";
import { parseFoodMenu } from "@/features/properties/food-menu";
import { db } from "@/server/db";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { propertyRuleTitles, type PropertyRuleValues } from "./rule-mapping";
import type { OwnerPropertyFilters } from "./search-params";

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

export type OwnerPropertyListItem = Awaited<ReturnType<typeof getOwnerProperties>>[number];
export type OwnerPropertyFormData = NonNullable<
  Awaited<ReturnType<typeof getOwnerPropertyForEdit>>
>;

function mapRulesToValues(
  rules: Array<{
    title: string;
    description: string | null;
  }>,
): PropertyRuleValues {
  const findDescription = (title: string) =>
    rules.find((rule) => rule.title === title)?.description ?? undefined;
  const isAllowed = (title: string) => {
    const description = findDescription(title);
    return description === "Allowed" || description === "Yes";
  };

  return {
    curfewTime: findDescription(propertyRuleTitles.curfewTime),
    unmarriedCoupleAllowed: isAllowed(propertyRuleTitles.unmarriedCoupleAllowed),
    visitorsAllowed: isAllowed(propertyRuleTitles.visitorsAllowed),
    guestsAllowed: isAllowed(propertyRuleTitles.guestsAllowed),
    smokingAllowed: isAllowed(propertyRuleTitles.smokingAllowed),
    drinkingAllowed: isAllowed(propertyRuleTitles.drinkingAllowed),
    petsAllowed: isAllowed(propertyRuleTitles.petsAllowed),
    outsidersAllowed: isAllowed(propertyRuleTitles.outsidersAllowed),
    additionalRules: findDescription(propertyRuleTitles.additionalRules),
  };
}

function buildOwnerPropertyWhere(
  ownerId: string,
  filters: OwnerPropertyFilters,
): Prisma.PropertyWhereInput {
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
          address: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
        {
          landmark: {
            contains: filters.q,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  if (filters.status) {
    conditions.push({
      status: filters.status,
    });
  } else {
    conditions.push({
      status: {
        not: "ARCHIVED",
      },
    });
  }

  if (filters.propertyType) {
    conditions.push({
      propertyType: filters.propertyType,
    });
  }

  return {
    ownerId,
    ...(conditions.length > 0 ? { AND: conditions } : {}),
  };
}

export async function getOwnerProperties(filters: OwnerPropertyFilters = {}) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return [];
  }

  const properties = await db.property.findMany({
    where: buildOwnerPropertyWhere(owner.id, filters),
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      id: true,
      slug: true,
      title: true,
      city: true,
      locality: true,
      status: true,
      propertyType: true,
      isVerified: true,
      rejectedReason: true,
      minPrice: true,
      availableBeds: true,
      totalBeds: true,
      updatedAt: true,
      _count: {
        select: {
          leads: true,
        },
      },
      leads: {
        select: {
          status: true,
        },
      },
    },
  });

  return properties.map((property) => ({
    ...property,
    minPriceNumber: decimalToNumber(property.minPrice),
    canEdit: ["DRAFT", "REJECTED", "APPROVED"].includes(property.status),
    leadCounts: {
      total: property._count.leads,
      new: property.leads.filter((lead) => lead.status === "NEW").length,
      contacted: property.leads.filter((lead) => lead.status === "CONTACTED").length,
      visitScheduled: property.leads.filter((lead) => lead.status === "VISIT_SCHEDULED").length,
      booked: property.leads.filter((lead) => lead.status === "BOOKED").length,
      converted: property.leads.filter((lead) => lead.status === "CONVERTED").length,
      lost: property.leads.filter((lead) => lead.status === "LOST").length,
    },
  }));
}

export async function getOwnerPropertyUsage() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const totalProperties = await db.property.count({
    where: {
      ownerId: owner.id,
      status: {
        notIn: ["ARCHIVED"],
      },
    },
  });

  return {
    totalProperties,
    propertyLimit: owner.propertyLimit ?? 1,
    whatsappLeadAccess: owner.whatsappLeadAccess,
    leadExportAccess: owner.leadExportAccess,
  };
}

export async function getAmenitiesForOwnerForm() {
  return db.amenity.findMany({
    orderBy: [
      {
        category: "asc",
      },
      {
        name: "asc",
      },
    ],
    select: {
      id: true,
      name: true,
      category: true,
    },
  });
}

export async function getOwnerPropertyForEdit(propertyId: string) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return null;
  }

  const property = await db.property.findFirst({
    where: {
      id: propertyId,
      ownerId: owner.id,
      status: {
        in: ["DRAFT", "REJECTED", "APPROVED"],
      },
    },
    select: {
      id: true,
      title: true,
      description: true,
      city: true,
      locality: true,
      address: true,
      landmark: true,
      nearbyLocationNote: true,
      pincode: true,
      propertyType: true,
      genderAllowed: true,
      status: true,
      depositAmount: true,
      maintenanceAmount: true,
      availableBeds: true,
      totalBeds: true,
      electricityChargeType: true,
      foodChargeType: true,
      foodMenu: true,
      noticePeriodDays: true,
      lockInPeriodDays: true,
      contactName: true,
      contactPhone: true,
      amenities: {
        select: {
          amenityId: true,
        },
      },
      rules: {
        select: {
          title: true,
          description: true,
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
          availableBeds: true,
          totalBeds: true,
          hasAc: true,
          hasAttachedBath: true,
          foodIncluded: true,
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
        },
      },
    },
  });

  if (!property) {
    return null;
  }

  const {
    depositAmount,
    maintenanceAmount,
    amenities,
    rules,
    roomTypes,
    ...propertyFields
  } = property;

  return {
    ...propertyFields,
    depositAmountNumber: decimalToNumber(depositAmount),
    maintenanceAmountNumber: decimalToNumber(maintenanceAmount),
    amenityIds: amenities.map((amenity) => amenity.amenityId),
    ruleValues: mapRulesToValues(rules),
    foodMenu: parseFoodMenu(property.foodMenu),
    roomTypes: roomTypes.map(({ monthlyRent, ...roomType }) => ({
      ...roomType,
      monthlyRentNumber: decimalToNumber(monthlyRent),
    })),
  };
}
