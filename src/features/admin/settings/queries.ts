import "server-only";

import { db } from "@/server/db";

export async function getPlatformSettingsData() {
  const [settings, cities, amenities, auditLogs] = await Promise.all([
    db.platformSetting.findMany({
      orderBy: [
        { group: "asc" },
        { key: "asc" },
      ],
      select: {
        id: true,
        key: true,
        group: true,
        label: true,
        value: true,
        valueType: true,
        description: true,
        isEditable: true,
        updatedAt: true,
        updatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
    db.platformCity.findMany({
      orderBy: [
        { sortOrder: "asc" },
        { city: "asc" },
      ],
      select: {
        id: true,
        city: true,
        slug: true,
        state: true,
        description: true,
        imageUrl: true,
        localities: true,
        isPopular: true,
        isActive: true,
        sortOrder: true,
        updatedAt: true,
      },
    }),
    db.amenity.findMany({
      orderBy: [
        { category: "asc" },
        { name: "asc" },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        _count: {
          select: {
            properties: true,
          },
        },
      },
    }),
    db.auditLog.findMany({
      where: {
        entityType: {
          in: ["PlatformSetting", "PlatformCity"],
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 8,
      select: {
        id: true,
        action: true,
        entityType: true,
        createdAt: true,
        adminUser: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    }),
  ]);

  return {
    settings,
    cities,
    amenities,
    auditLogs,
    stats: {
      settings: settings.length,
      cities: cities.length,
      activeCities: cities.filter((city) => city.isActive).length,
      popularCities: cities.filter((city) => city.isPopular && city.isActive).length,
      amenities: amenities.length,
    },
  };
}
