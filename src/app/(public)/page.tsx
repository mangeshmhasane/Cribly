import { Homepage } from "@/features/public/home/components/homepage";
import { getLocationSuggestions, getPopularDestinations } from "@/features/platform/cities";
import { getHomepageFeaturedProperties } from "@/features/public/pgs/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredProperties, popularDestinations, locationSuggestions] = await Promise.all([
    getHomepageFeaturedProperties(),
    getPopularDestinations(),
    getLocationSuggestions(),
  ]);

  return (
    <Homepage
      featuredProperties={featuredProperties}
      popularDestinations={popularDestinations}
      locationSuggestions={locationSuggestions}
    />
  );
}
