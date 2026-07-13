import { Homepage } from "@/features/public/home/components/homepage";
import { getHomepageFeaturedProperties } from "@/features/public/pgs/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredProperties = await getHomepageFeaturedProperties();

  return <Homepage featuredProperties={featuredProperties} />;
}
