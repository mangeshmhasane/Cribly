import { Homepage } from "@/features/public/home/components/homepage";
import { getLocationSuggestions, getPopularDestinations } from "@/features/platform/cities";
import { getHomepageFeaturedProperties } from "@/features/public/pgs/queries";
import { getCurrentUser } from "@/server/auth/current-user";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredProperties, popularDestinations, locationSuggestions, currentUser] = await Promise.all([
    getHomepageFeaturedProperties(),
    getPopularDestinations(),
    getLocationSuggestions(),
    getCurrentUser(),
  ]);

  return (
    <Homepage
      featuredProperties={featuredProperties}
      popularDestinations={popularDestinations}
      locationSuggestions={locationSuggestions}
      isAuthenticated={Boolean(currentUser)}
    />
  );
}
