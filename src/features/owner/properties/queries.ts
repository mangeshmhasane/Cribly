import "server-only";
import { parseFoodMenu } from "@/features/properties/food-menu";
import { db } from "@/server/db";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { propertyRuleTitles, type PropertyRuleValues } from "./rule-mapping";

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

export async function getOwnerProperties() {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return [];
  }

  const properties = await db.property.findMany({
    where: {
      ownerId: owner.id,
    },
    orderBy: {
      updatedAt: "desc",
    },
    select: {
      id: true,
      title: true,
      city: true,
      locality: true,
      status: true,
      minPrice: true,
      availableBeds: true,
      updatedAt: true,
    },
  });

  return properties.map((property) => ({
    ...property,
    minPriceNumber: decimalToNumber(property.minPrice),
    canEdit: ["DRAFT", "REJECTED", "APPROVED"].includes(property.status),
  }));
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
