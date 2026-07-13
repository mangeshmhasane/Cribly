import "server-only";
import { db } from "@/server/db";

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

export type PropertyDetailData = NonNullable<
  Awaited<ReturnType<typeof getPublicPropertyBySlug>>
>;

export function decimalToNumber(value: DecimalLike | number | string | null | undefined) {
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

export async function getPublicPropertyBySlug(slug: string) {
  const property = await db.property.findFirst({
    where: {
      slug,
      status: "APPROVED",
    },
    select: {
      id: true,
      ownerId: true,
      title: true,
      slug: true,
      description: true,
      propertyType: true,
      genderAllowed: true,
      city: true,
      locality: true,
      address: true,
      landmark: true,
      minPrice: true,
      maxPrice: true,
      depositAmount: true,
      maintenanceAmount: true,
      electricityChargeType: true,
      foodChargeType: true,
      foodChargeAmount: true,
      availableBeds: true,
      isVerified: true,
      images: {
        orderBy: [
          {
            isPrimary: "desc",
          },
          {
            sortOrder: "asc",
          },
        ],
        select: {
          id: true,
          url: true,
          altText: true,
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
          displayName: true,
          monthlyRent: true,
          depositAmount: true,
          totalBeds: true,
          availableBeds: true,
          hasAttachedBath: true,
          hasAc: true,
        },
      },
      amenities: {
        orderBy: {
          amenity: {
            name: "asc",
          },
        },
        select: {
          amenity: {
            select: {
              id: true,
              name: true,
              slug: true,
              category: true,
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

  const roomPrices = property.roomTypes
    .map((roomType) => decimalToNumber(roomType.monthlyRent))
    .filter((price): price is number => price !== null);
  const minRoomPrice = roomPrices.length > 0 ? Math.min(...roomPrices) : null;
  const maxRoomPrice = roomPrices.length > 0 ? Math.max(...roomPrices) : null;

  return {
    ...property,
    minPriceNumber: decimalToNumber(property.minPrice) ?? minRoomPrice,
    maxPriceNumber: decimalToNumber(property.maxPrice) ?? maxRoomPrice,
    depositAmountNumber: decimalToNumber(property.depositAmount),
    maintenanceAmountNumber: decimalToNumber(property.maintenanceAmount),
    foodChargeAmountNumber: decimalToNumber(property.foodChargeAmount),
    roomTypes: property.roomTypes.map((roomType) => ({
      ...roomType,
      monthlyRentNumber: decimalToNumber(roomType.monthlyRent),
      depositAmountNumber: decimalToNumber(roomType.depositAmount),
    })),
    amenities: property.amenities.map(({ amenity }) => amenity),
  };
}
