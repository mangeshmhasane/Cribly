import { EmptyProperties } from "@/features/public/pgs/components/empty-properties";
import {
  PgSidebarFilters,
  PgSortBar,
  PgTopSearchForm,
} from "@/features/public/pgs/components/pg-filter-form";
import { PropertyListCard } from "@/features/public/pgs/components/property-card";
import { getPublicProperties } from "@/features/public/pgs/queries";
import {
  parsePgFilters,
  type PgSearchParamsInput,
} from "@/features/public/pgs/search-params";
import { getActivePlatformCities, getLocationSuggestions } from "@/features/platform/cities";
import { getCurrentUser } from "@/server/auth/current-user";

export const dynamic = "force-dynamic";

type PgsPageProps = {
  searchParams?: Promise<PgSearchParamsInput>;
};

export default async function PgsPage({ searchParams }: PgsPageProps) {
  const filters = parsePgFilters((await searchParams) ?? {});
  const [currentUser, locationSuggestions, cityOptions] = await Promise.all([
    getCurrentUser(),
    getLocationSuggestions(),
    getActivePlatformCities(),
  ]);
  const properties = await getPublicProperties(filters, currentUser?.id);
  const searchLabel = filters.locality ?? filters.city;

  return (
    <div className="-mx-4 -my-8 bg-muted/50 sm:-mx-6 lg:-mx-8">
      <PgTopSearchForm filters={filters} locationSuggestions={locationSuggestions} />
      <PgSortBar filters={filters} />

      <div className="grid gap-5 p-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-4 lg:self-start">
          <PgSidebarFilters filters={filters} cityOptions={cityOptions} />
        </aside>

        <section className="grid gap-4">
          <div className="rounded-lg bg-background p-4">
            <p className="text-sm text-muted-foreground">
              {properties.length === 1
                ? "1 approved property found"
                : `${properties.length} approved properties found`}
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              {searchLabel ? `Showing PGs in ${searchLabel}` : "Showing verified PGs"}
            </h1>
          </div>

          {properties.length > 0 ? (
            <div className="grid gap-4">
              {properties.map((property) => (
                <PropertyListCard key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <EmptyProperties />
          )}
        </section>
      </div>
    </div>
  );
}
