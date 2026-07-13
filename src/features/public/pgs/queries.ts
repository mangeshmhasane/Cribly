import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import type { PgFilters } from "./search-params";

const WIFI_AMENITY_SLUGS = ["wifi", "wi-fi", "internet", "high-speed-wifi"];

type DecimalLike = {
  toNumber?: () => number;
  toString: () => string;
};

export type PublicPropertyCardData = {
  id: string;
  slug: string;
  title: string;
  locality: string;
  city: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  startingPrice: number | null;
  genderAllowed: string;
  propertyType: string;
  sharingTypes: string[];
  hasFood: boolean;
  hasWifi: boolean;
  hasAcRoom: boolean;
  isVerified: boolean;
  availableBeds: number | null;
  totalBeds: number | null;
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

function buildRentFilter(filters: PgFilters): Prisma.PropertyWhereInput | null {
  const { minRent, maxRent } = filters;

  if (minRent === undefined && maxRent === undefined) {
    return null;
  }

  if (minRent !== undefined && maxRent !== undefined) {
    return {
      OR: [
        {
          roomTypes: {
            some: {
              monthlyRent: {
                gte: minRent,
                lte: maxRent,
              },
            },
          },
        },
        {
          AND: [
            {
              minPrice: {
                lte: maxRent,
              },
            },
            {
              maxPrice: {
                gte: minRent,
              },
            },
          ],
        },
      ],
    };
  }

  if (maxRent !== undefined) {
    return {
      OR: [
        {
          minPrice: {
            lte: maxRent,
          },
        },
        {
          roomTypes: {
            some: {
              monthlyRent: {
                lte: maxRent,
              },
            },
          },
        },
      ],
    };
  }

  if (minRent !== undefined) {
    return {
      OR: [
        {
          maxPrice: {
            gte: minRent,
          },
        },
        {
          roomTypes: {
            some: {
              monthlyRent: {
                gte: minRent,
              },
            },
          },
        },
      ],
    };
  }

  return null;
}

function buildPropertyWhere(filters: PgFilters): Prisma.PropertyWhereInput {
  const conditions: Prisma.PropertyWhereInput[] = [
    {
      status: "APPROVED",
    },
  ];

  if (filters.city) {
    conditions.push({
      city: {
        contains: filters.city,
        mode: "insensitive",
      },
    });
  }

  if (filters.locality) {
    conditions.push({
      OR: [
        {
          locality: {
            contains: filters.locality,
            mode: "insensitive",
          },
        },
        {
          city: {
            contains: filters.locality,
            mode: "insensitive",
          },
        },
        {
          title: {
            contains: filters.locality,
            mode: "insensitive",
          },
        },
        {
          landmark: {
            contains: filters.locality,
            mode: "insensitive",
          },
        },
        {
          address: {
            contains: filters.locality,
            mode: "insensitive",
          },
        },
      ],
    });
  }

  if (filters.genderAllowed) {
    conditions.push({
      genderAllowed: filters.genderAllowed,
    });
  }

  if (filters.propertyType) {
    conditions.push({
      propertyType: filters.propertyType,
    });
  }

  if (filters.sharingType) {
    conditions.push({
      roomTypes: {
        some: {
          sharingType: filters.sharingType,
        },
      },
    });
  }

  if (filters.foodAvailable) {
    conditions.push({
      NOT: {
        foodChargeType: "NOT_AVAILABLE",
      },
    });
  }

  if (filters.wifiAvailable) {
    conditions.push({
      amenities: {
        some: {
          amenity: {
            slug: {
              in: WIFI_AMENITY_SLUGS,
            },
          },
        },
      },
    });
  }

  if (filters.acPreference === "AC" || filters.acAvailable) {
    conditions.push({
      roomTypes: {
        some: {
          hasAc: true,
        },
      },
    });
  }

  if (filters.acPreference === "NON_AC") {
    conditions.push({
      roomTypes: {
        some: {
          hasAc: false,
        },
      },
    });
  }

  const rentFilter = buildRentFilter(filters);

  if (rentFilter) {
    conditions.push(rentFilter);
  }

  return {
    AND: conditions,
  };
}

function getOrderBy(sort: PgFilters["sort"]): Prisma.PropertyOrderByWithRelationInput[] {
  if (sort === "price_asc") {
    return [
      {
        minPrice: "asc",
      },
      {
        createdAt: "desc",
      },
    ];
  }

  if (sort === "price_desc") {
    return [
      {
        minPrice: "desc",
      },
      {
        createdAt: "desc",
      },
    ];
  }

  if (sort === "verified") {
    return [
      {
        isVerified: "desc",
      },
      {
        isFeatured: "desc",
      },
      {
        createdAt: "desc",
      },
    ];
  }

  if (sort === "available_beds") {
    return [
      {
        availableBeds: "desc",
      },
      {
        createdAt: "desc",
      },
    ];
  }

  return [
    {
      isFeatured: "desc",
    },
    {
      isVerified: "desc",
    },
    {
      createdAt: "desc",
    },
  ];
}

export async function getPublicProperties(filters: PgFilters) {
  const where = buildPropertyWhere(filters);

  const properties = await db.property.findMany({
    where,
    orderBy: getOrderBy(filters.sort),
    take: 48,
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
      isVerified: true,
      availableBeds: true,
      totalBeds: true,
      createdAt: true,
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

  return properties.map<PublicPropertyCardData>((property) => {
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
    const amenitySlugs = property.amenities.map(({ amenity }) =>
      amenity.slug.toLowerCase(),
    );

    return {
      id: property.id,
      slug: property.slug,
      title: property.title,
      locality: property.locality,
      city: property.city,
      coverImageUrl: coverImage?.url ?? null,
      coverImageAlt: coverImage?.altText ?? property.title,
      startingPrice,
      genderAllowed: property.genderAllowed,
      propertyType: property.propertyType,
      sharingTypes: Array.from(
        new Set(property.roomTypes.map((roomType) => roomType.sharingType)),
      ),
      hasFood: property.foodChargeType !== "NOT_AVAILABLE",
      hasWifi: WIFI_AMENITY_SLUGS.some((slug) => amenitySlugs.includes(slug)),
      hasAcRoom: property.roomTypes.some((roomType) => roomType.hasAc),
      isVerified: property.isVerified,
      availableBeds: property.availableBeds,
      totalBeds: property.totalBeds,
    };
  });
}

export async function getHomepageFeaturedProperties() {
  const properties = await db.property.findMany({
    where: {
      status: "APPROVED",
    },
    orderBy: [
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
      isVerified: true,
      availableBeds: true,
      totalBeds: true,
      createdAt: true,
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

  return properties.map<PublicPropertyCardData>((property) => {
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
    const amenitySlugs = property.amenities.map(({ amenity }) =>
      amenity.slug.toLowerCase(),
    );

    return {
      id: property.id,
      slug: property.slug,
      title: property.title,
      locality: property.locality,
      city: property.city,
      coverImageUrl: coverImage?.url ?? null,
      coverImageAlt: coverImage?.altText ?? property.title,
      startingPrice,
      genderAllowed: property.genderAllowed,
      propertyType: property.propertyType,
      sharingTypes: Array.from(
        new Set(property.roomTypes.map((roomType) => roomType.sharingType)),
      ),
      hasFood: property.foodChargeType !== "NOT_AVAILABLE",
      hasWifi: WIFI_AMENITY_SLUGS.some((slug) => amenitySlugs.includes(slug)),
      hasAcRoom: property.roomTypes.some((roomType) => roomType.hasAc),
      isVerified: property.isVerified,
      availableBeds: property.availableBeds,
      totalBeds: property.totalBeds,
    };
  });
}
