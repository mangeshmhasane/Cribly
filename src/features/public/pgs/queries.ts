import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { getOwnerPublicLeadAccess } from "./owner-lead-access";
import type {
  CommonAmenityFilter,
  PgFilters,
  PgRuleFilter,
  RoomFeatureFilter,
  ServiceFilter,
} from "./search-params";

const WIFI_AMENITY_SLUGS = ["wifi", "wi-fi", "internet", "high-speed-wifi"];
const COLLEGE_KEYWORDS = ["college", "university", "campus", "coaching", "institute"];
const OFFICE_KEYWORDS = [
  "office",
  "work",
  "corporate",
  "business",
  "tech park",
  "it park",
  "cyber",
  "financial district",
];

const roomFeatureAmenitySlugs: Partial<Record<RoomFeatureFilter, string[]>> = {
  BED_MATTRESS: ["bed-mattress", "bed", "mattress"],
  CUPBOARD: ["cupboard", "wardrobe"],
  TV: ["tv", "television", "common-tv"],
  FRIDGE_IN_ROOM: ["fridge-in-room", "room-fridge"],
};

const commonAmenitySlugs: Record<CommonAmenityFilter, string[]> = {
  WIFI: WIFI_AMENITY_SLUGS,
  WASHING_MACHINE: ["washing-machine"],
  WATER_DISPENSER: ["water-dispenser"],
  FRIDGE_COMMON: ["fridge", "common-fridge"],
  SHOE_RACK: ["shoe-rack"],
  DUSTBIN: ["dustbin"],
  POWER_BACKUP: ["power-backup"],
  LIFT: ["lift"],
  PARKING: ["parking", "bike-parking", "car-parking"],
  LAUNDRY_BAG: ["laundry-bag"],
};

const serviceAmenitySlugs: Record<ServiceFilter, string[]> = {
  HOUSEKEEPING: ["housekeeping"],
  LAUNDRY: ["laundry", "washing-machine"],
  FOOD: ["food", "meals", "breakfast", "lunch", "dinner"],
};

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
  coverImagePosition: string | null;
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
  canRequestCallback: boolean;
  canRequestWhatsApp: boolean;
  isSaved?: boolean;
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

function buildTextSearchCondition(keywords: string[]): Prisma.PropertyWhereInput {
  return {
    OR: keywords.flatMap((keyword) => [
      {
        title: {
          contains: keyword,
          mode: "insensitive" as const,
        },
      },
      {
        description: {
          contains: keyword,
          mode: "insensitive" as const,
        },
      },
      {
        locality: {
          contains: keyword,
          mode: "insensitive" as const,
        },
      },
      {
        landmark: {
          contains: keyword,
          mode: "insensitive" as const,
        },
      },
      {
        address: {
          contains: keyword,
          mode: "insensitive" as const,
        },
      },
    ]),
  };
}

function buildAmenityCondition(slugs: string[]): Prisma.PropertyWhereInput {
  return {
    amenities: {
      some: {
        amenity: {
          slug: {
            in: slugs,
          },
        },
      },
    },
  };
}

function buildFoodAvailableCondition(): Prisma.PropertyWhereInput {
  return {
    OR: [
      {
        NOT: {
          foodChargeType: "NOT_AVAILABLE",
        },
      },
      {
        roomTypes: {
          some: {
            foodIncluded: true,
          },
        },
      },
      buildAmenityCondition(serviceAmenitySlugs.FOOD),
    ],
  };
}

function buildRuleTextCondition(rule: PgRuleFilter): Prisma.PropertyWhereInput {
  if (rule === "UNMARRIED_COUPLE_ALLOWED") {
    return {
      OR: [
        {
          genderAllowed: "UNISEX",
        },
        {
          rules: {
            some: {
              OR: [
                {
                  title: {
                    contains: "couple",
                    mode: "insensitive",
                  },
                },
                {
                  description: {
                    contains: "couple",
                    mode: "insensitive",
                  },
                },
              ],
            },
          },
        },
      ],
    };
  }

  const ruleKeywords: Record<Exclude<PgRuleFilter, "UNMARRIED_COUPLE_ALLOWED">, string[]> = {
    SMOKING_ALLOWED: ["smoking"],
    ALCOHOL_ALLOWED: ["alcohol", "drinking"],
    PETS_ALLOWED: ["pet", "pets"],
    OUTSIDERS_ALLOWED: ["outsider", "visitor", "guest"],
  };

  return {
    rules: {
      some: {
        AND: [
          {
            OR: ruleKeywords[rule].map((keyword) => ({
              title: {
                contains: keyword,
                mode: "insensitive" as const,
              },
            })),
          },
          {
            description: {
              contains: "yes",
              mode: "insensitive",
            },
          },
        ],
      },
    },
  };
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

  if (filters.quickFilters.includes("VERIFIED")) {
    conditions.push({
      isVerified: true,
    });
  }

  if (filters.quickFilters.includes("MOVE_IN_READY")) {
    conditions.push({
      OR: [
        {
          availableBeds: {
            gt: 0,
          },
        },
        {
          roomTypes: {
            some: {
              availableBeds: {
                gt: 0,
              },
            },
          },
        },
      ],
    });
  }

  if (filters.quickFilters.includes("NEAR_COLLEGE")) {
    conditions.push(buildTextSearchCondition(COLLEGE_KEYWORDS));
  }

  if (filters.quickFilters.includes("NEAR_OFFICE")) {
    conditions.push(buildTextSearchCondition(OFFICE_KEYWORDS));
  }

  if (filters.quickFilters.includes("COUPLE_FRIENDLY")) {
    conditions.push(buildRuleTextCondition("UNMARRIED_COUPLE_ALLOWED"));
  }

  if (filters.propertyType) {
    conditions.push({
      propertyType: filters.propertyType,
    });
  }

  if (filters.sharingTypes.length > 0) {
    conditions.push({
      roomTypes: {
        some: {
          sharingType: {
            in: filters.sharingTypes,
          },
        },
      },
    });
  }

  if (filters.foodAvailable) {
    conditions.push(buildFoodAvailableCondition());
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

  if (filters.roomFeatures.includes("AC") || filters.acPreference === "AC" || filters.acAvailable) {
    conditions.push({
      roomTypes: {
        some: {
          hasAc: true,
        },
      },
    });
  }

  if (filters.roomFeatures.includes("NON_AC") || filters.acPreference === "NON_AC") {
    conditions.push({
      roomTypes: {
        some: {
          hasAc: false,
        },
      },
    });
  }

  if (filters.roomFeatures.includes("ATTACHED_WASHROOM")) {
    conditions.push({
      roomTypes: {
        some: {
          hasAttachedBath: true,
        },
      },
    });
  }

  for (const roomFeature of filters.roomFeatures) {
    const slugs = roomFeatureAmenitySlugs[roomFeature];

    if (slugs) {
      conditions.push(buildAmenityCondition(slugs));
    }
  }

  for (const amenity of filters.commonAmenities) {
    conditions.push(buildAmenityCondition(commonAmenitySlugs[amenity]));
  }

  for (const service of filters.services) {
    conditions.push(
      service === "FOOD"
        ? buildFoodAvailableCondition()
        : buildAmenityCondition(serviceAmenitySlugs[service]),
    );
  }

  for (const rule of filters.pgRules) {
    conditions.push(buildRuleTextCondition(rule));
  }

  if (filters.noticePeriod) {
    conditions.push({
      noticePeriodDays: Number(filters.noticePeriod),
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

export async function getPublicProperties(filters: PgFilters, userId?: string) {
  const where = buildPropertyWhere(filters);

  const [properties, savedProperties] = await Promise.all([
    db.property.findMany({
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
    }),
    userId
      ? db.savedProperty.findMany({
          where: {
            userId,
          },
          select: {
            propertyId: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const savedPropertyIds = new Set(savedProperties.map((saved) => saved.propertyId));
  const now = new Date();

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
      coverImagePosition: coverImage?.objectPosition ?? null,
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
      ...getOwnerPublicLeadAccess(property.owner, now),
      isSaved: savedPropertyIds.has(property.id),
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

  const now = new Date();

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
      coverImagePosition: coverImage?.objectPosition ?? null,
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
      ...getOwnerPublicLeadAccess(property.owner, now),
    };
  });
}
