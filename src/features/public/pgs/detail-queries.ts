import "server-only";
import { parseFoodMenu } from "@/features/properties/food-menu";
import { db } from "@/server/db";
import { getOwnerPublicLeadAccess } from "./owner-lead-access";
import type { PublicPropertyCardData } from "./queries";

const WIFI_AMENITY_SLUGS = ["wifi", "wi-fi", "internet", "high-speed-wifi"];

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
      status: true,
      city: true,
      locality: true,
      address: true,
      landmark: true,
      nearbyLocationNote: true,
      latitude: true,
      longitude: true,
      minPrice: true,
      maxPrice: true,
      depositAmount: true,
      maintenanceAmount: true,
      electricityChargeType: true,
      foodChargeType: true,
      foodChargeAmount: true,
      foodMenu: true,
      availableBeds: true,
      isVerified: true,
      owner: {
        select: {
          plan: true,
          planExpiresAt: true,
          whatsappLeadAccess: true,
        },
      },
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
    latitudeNumber: decimalToNumber(property.latitude),
    longitudeNumber: decimalToNumber(property.longitude),
    roomTypes: property.roomTypes.map((roomType) => ({
      ...roomType,
      monthlyRentNumber: decimalToNumber(roomType.monthlyRent),
      depositAmountNumber: decimalToNumber(roomType.depositAmount),
    })),
    amenities: property.amenities.map(({ amenity }) => amenity),
    foodMenu: parseFoodMenu(property.foodMenu),
    ...getOwnerPublicLeadAccess(property.owner),
  };
}

type SimilarPropertyRaw = Awaited<ReturnType<typeof getSimilarPropertiesRaw>>[number];

function mapPublicPropertyCard(property: SimilarPropertyRaw): PublicPropertyCardData {
  const roomPrices = property.roomTypes
    .map((roomType) => decimalToNumber(roomType.monthlyRent))
    .filter((price): price is number => price !== null);
  const minRoomPrice = roomPrices.length > 0 ? Math.min(...roomPrices) : null;
  const propertyMinPrice = decimalToNumber(property.minPrice);
  const startingPrice =
    propertyMinPrice !== null && minRoomPrice !== null
      ? Math.min(propertyMinPrice, minRoomPrice)
      : propertyMinPrice ?? minRoomPrice;
  const coverImage = property.images[0] ?? null;
  const amenitySlugs = property.amenities.map(({ amenity }) => amenity.slug.toLowerCase());

  return {
    id: property.id,
    slug: property.slug,
    title: property.title,
    locality: property.locality,
    city: property.city,
    coverImageUrl: coverImage?.url ?? null,
    coverImageAlt: coverImage?.altText ?? property.title,
    coverImagePosition: coverImage?.objectPosition ?? null,
    startingPrice,
    genderAllowed: property.genderAllowed,
    propertyType: property.propertyType,
    sharingTypes: Array.from(new Set(property.roomTypes.map((roomType) => roomType.sharingType))),
    hasFood: property.foodChargeType !== "NOT_AVAILABLE",
    hasWifi: WIFI_AMENITY_SLUGS.some((slug) => amenitySlugs.includes(slug)),
    hasAcRoom: property.roomTypes.some((roomType) => roomType.hasAc),
    isVerified: property.status === "APPROVED",
    availableBeds: property.availableBeds,
    totalBeds: property.totalBeds,
    ...getOwnerPublicLeadAccess(property.owner),
  };
}

async function getSimilarPropertiesRaw(property: {
  id: string;
  city: string;
  locality: string;
}) {
  return db.property.findMany({
    where: {
      id: {
        not: property.id,
      },
      status: "APPROVED",
      OR: [
        {
          locality: {
            equals: property.locality,
            mode: "insensitive",
          },
        },
        {
          city: {
            equals: property.city,
            mode: "insensitive",
          },
        },
      ],
    },
    orderBy: [
      {
        locality: "asc",
      },
      {
        isFeatured: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      locality: true,
      city: true,
      minPrice: true,
      genderAllowed: true,
      propertyType: true,
      foodChargeType: true,
      status: true,
      availableBeds: true,
      totalBeds: true,
      owner: {
        select: {
          plan: true,
          planExpiresAt: true,
          whatsappLeadAccess: true,
        },
      },
      images: {
        orderBy: [
          {
            isPrimary: "desc",
          },
          {
            sortOrder: "asc",
          },
        ],
        take: 1,
        select: {
          url: true,
          altText: true,
          objectPosition: true,
        },
      },
      amenities: {
        select: {
          amenity: {
            select: {
              slug: true,
            },
          },
        },
      },
      roomTypes: {
        select: {
          sharingType: true,
          monthlyRent: true,
          hasAc: true,
        },
      },
    },
  });
}

export async function getSimilarPublicProperties(property: {
  id: string;
  city: string;
  locality: string;
}) {
  const similarProperties = await getSimilarPropertiesRaw(property);

  return similarProperties.map(mapPublicPropertyCard);
}
