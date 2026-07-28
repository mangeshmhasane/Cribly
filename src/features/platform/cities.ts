import "server-only";

import { db } from "@/server/db";

export type PopularDestination = {
  city: string;
  description: string;
  imageUrl: string;
  featured?: boolean;
};

export type PlatformCityOption = {
  city: string;
  state: string | null;
  localities: string[];
};

export const fallbackPopularDestinations: PopularDestination[] = [
  {
    city: "Mumbai",
    description: "Financial capital, colleges, and fast-moving work hubs.",
    imageUrl: "/images/destinations/mumbai.png",
    featured: true,
  },
  {
    city: "Bengaluru",
    description: "Tech parks, startup neighborhoods, and student-friendly areas.",
    imageUrl: "/images/destinations/bengaluru.png",
  },
  {
    city: "Pune",
    description: "IT corridors, colleges, and calm residential pockets.",
    imageUrl: "/images/destinations/pune.png",
  },
  {
    city: "Delhi NCR",
    description: "Corporate hubs, metro access, and wide PG choices.",
    imageUrl: "/images/destinations/delhi-ncr.png",
  },
  {
    city: "Hyderabad",
    description: "Tech districts, heritage pockets, and managed stays.",
    imageUrl: "/images/destinations/hyderabad.png",
  },
  {
    city: "Chennai",
    description: "Office corridors, campuses, and practical long-stay options.",
    imageUrl: "/images/destinations/chennai.png",
  },
  {
    city: "Udaipur",
    description: "Premium stays near a calm, scenic city lifestyle.",
    imageUrl: "/images/destinations/udaipur.png",
  },
];

export async function getPopularDestinations(): Promise<PopularDestination[]> {
  const cities = await db.platformCity.findMany({
    where: {
      isActive: true,
      isPopular: true,
    },
    orderBy: [
      { sortOrder: "asc" },
      { city: "asc" },
    ],
    take: 9,
    select: {
      city: true,
      description: true,
      imageUrl: true,
      sortOrder: true,
    },
  });

  if (cities.length === 0) {
    return fallbackPopularDestinations;
  }

  return cities.map((city, index) => ({
    city: city.city,
    description: city.description ?? "Explore verified PGs and managed stays in this city.",
    imageUrl: city.imageUrl ?? "/images/destinations/hyderabad.png",
    featured: index === 0,
  }));
}

function jsonToStringList(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

export async function getActivePlatformCities(): Promise<PlatformCityOption[]> {
  const cities = await db.platformCity.findMany({
    where: {
      isActive: true,
    },
    orderBy: [
      { sortOrder: "asc" },
      { city: "asc" },
    ],
    select: {
      city: true,
      state: true,
      localities: true,
    },
  });

  if (cities.length === 0) {
    return fallbackPopularDestinations.map((destination) => ({
      city: destination.city,
      state: null,
      localities: [],
    }));
  }

  return cities.map((city) => ({
    city: city.city,
    state: city.state,
    localities: jsonToStringList(city.localities),
  }));
}

export async function getLocationSuggestions() {
  const cities = await getActivePlatformCities();
  const suggestions = cities.flatMap((city) => [city.city, ...city.localities]);

  return Array.from(new Set(suggestions)).slice(0, 80);
}
