import "server-only";
import { db } from "@/server/db";
import { decimalToNumber } from "@/features/public/pgs/detail-queries";
import { getOwnerPublicLeadAccess } from "@/features/public/pgs/owner-lead-access";
import type { PublicPropertyCardData } from "@/features/public/pgs/queries";

const WIFI_AMENITY_SLUGS = ["wifi", "wi-fi", "internet", "high-speed-wifi"];

type SavedPropertyRaw = Awaited<ReturnType<typeof getSavedPropertiesForUserRaw>>[number];

async function getSavedPropertiesForUserRaw(userId: string) {
  return db.savedProperty.findMany({
    where: {
      userId,
      property: {
        status: "APPROVED",
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      property: {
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
      },
    },
  });
}

function mapSavedProperty(saved: SavedPropertyRaw): PublicPropertyCardData {
  const property = saved.property;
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
    isVerified: property.isVerified,
    availableBeds: property.availableBeds,
    totalBeds: property.totalBeds,
    ...getOwnerPublicLeadAccess(property.owner),
    isSaved: true,
  };
}

export async function getSavedPropertiesForUser(userId: string) {
  const savedProperties = await getSavedPropertiesForUserRaw(userId);

  return savedProperties.map(mapSavedProperty);
}
