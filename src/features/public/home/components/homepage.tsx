import Image from "next/image";
import Link from "next/link";
import { ListChecks, Search, Send } from "lucide-react";
import { PropertyCard } from "@/features/public/pgs/components/property-card";
import { WhereAutocomplete } from "@/features/public/pgs/components/where-autocomplete";
import { StayTypeCarousel } from "@/features/public/home/components/stay-type-carousel";
import {
  acPreferenceLabels,
  acPreferenceOptions,
  sharingTypeLabels,
  sharingTypeOptions,
} from "@/features/public/pgs/search-params";
import type { PublicPropertyCardData } from "@/features/public/pgs/queries";

type HomepageProps = {
  featuredProperties: PublicPropertyCardData[];
  popularDestinations: Array<{
    city: string;
    description: string;
    imageUrl: string;
    featured?: boolean;
  }>;
  locationSuggestions?: string[];
  isAuthenticated?: boolean;
};

const trustSignals = [
  {
    title: "Verified PG",
    description: "Listings are structured for owner, rent, room, and amenity checks.",
    imageUrl: "/images/home/trust/verified-pg-icon.png",
  },
  {
    title: "No brokers",
    description: "Discover PGs directly through CRIBLY without broker confusion.",
    imageUrl: "/images/home/trust/no-brokers-icon.png",
  },
  {
    title: "Transparent rent",
    description: "Compare rent, deposit, food, AC, WiFi, and sharing details upfront.",
    imageUrl: "/images/home/trust/transparent-rent-icon.png",
  },
  {
    title: "Quick help",
    description: "Send an inquiry or request help when you are unsure where to stay.",
    imageUrl: "/images/home/trust/quick-help-icon.png",
  },
];

const userTypeCards = [
  {
    title: "Modern Student Housing",
    description: "Study-friendly stays near colleges and coaching hubs.",
    href: "/pgs?quickFilter=NEAR_COLLEGE&quickFilter=MOVE_IN_READY",
    imageUrl: "/images/home/student-housing.png",
  },
  {
    title: "Co-living for Professionals",
    description: "Work-ready homes close to offices and business hubs.",
    href: "/pgs?quickFilter=NEAR_OFFICE&propertyType=CO_LIVING",
    imageUrl: "/images/home/professional-coliving.png",
  },
  {
    title: "Couple-Friendly Stays",
    description: "Comfortable spaces for couples looking for a managed stay.",
    href: "/pgs?genderAllowed=UNISEX&propertyType=CO_LIVING",
    imageUrl: "/images/home/couple-friendly-stays.png",
  },
  {
    title: "Girls PG Community",
    description: "Safe, social stays for women with clear amenities.",
    href: "/pgs?genderAllowed=FEMALE",
    imageUrl: "/images/home/girls-pg-community.png",
  },
  {
    title: "Boys PG Community",
    description: "Clean, practical stays for men by budget and sharing.",
    href: "/pgs?genderAllowed=MALE",
    imageUrl: "/images/home/boys-pg-community.png",
  },
];

const howItWorks = [
  {
    title: "Search your area",
    description: "Enter a city, locality, landmark, college, office, or PG name.",
    icon: Search,
  },
  {
    title: "Compare verified PGs",
    description: "Check rent, sharing, AC, food, WiFi, and availability before visiting.",
    icon: ListChecks,
  },
  {
    title: "Send inquiry or get help",
    description: "Contact for a PG directly or request help when you are unsure.",
    icon: Send,
  },
];

export function Homepage({
  featuredProperties,
  popularDestinations,
  locationSuggestions,
  isAuthenticated = false,
}: HomepageProps) {
  return (
    <div className="grid gap-10 sm:gap-12">
      <section className="-mx-4 grid gap-6 bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#ff6b4a] px-4 pb-8 pt-7 text-white sm:-mx-6 sm:gap-8 sm:px-6 sm:pb-10 sm:pt-8 lg:-mx-8 lg:px-8">
        <div className="mx-auto grid w-full max-w-4xl gap-3 text-center">
          <h1 className="text-3xl font-semibold leading-tight tracking-normal sm:text-5xl">
            Your crib, but make it premium.
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-white/90 sm:text-base">
            Search by area, landmark, college, office, or PG name. Compare verified
            stays without broker confusion.
          </p>
        </div>

        <form
          action="/pgs"
          className="mx-auto grid w-full max-w-5xl gap-3 rounded-xl bg-background p-4 text-foreground shadow-lg md:grid-cols-[minmax(220px,1fr)_180px_160px_auto]"
        >
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Where to
            <WhereAutocomplete
              name="locality"
              suggestions={locationSuggestions}
              className="h-12 rounded-md border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              placeholder="Area, landmark, college, office or PG name"
            />
          </label>

          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            Sharing
            <select
              name="sharingType"
              className="h-12 rounded-md border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              defaultValue=""
            >
              <option value="">Any sharing</option>
              {sharingTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {sharingTypeLabels[option]}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-medium text-muted-foreground">
            AC / Non-AC
            <select
              name="acPreference"
              className="h-12 rounded-md border bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              defaultValue=""
            >
              <option value="">Any</option>
              {acPreferenceOptions.map((option) => (
                <option key={option} value={option}>
                  {acPreferenceLabels[option]}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="h-12 w-full self-end rounded-full bg-orange-500 px-8 text-sm font-semibold text-white transition hover:bg-orange-600 md:w-auto"
          >
            Search
          </button>
        </form>
      </section>

      <section className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
        <div className="flex snap-x snap-mandatory gap-3 sm:grid sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {trustSignals.map((item) => (
            <article
              key={item.title}
              className="group flex min-w-[68vw] max-w-[17rem] snap-start flex-col rounded-lg border bg-card p-3 shadow-sm transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg sm:min-w-0 sm:max-w-none sm:p-4"
            >
              <div className="flex h-24 items-center justify-center rounded-md bg-gradient-to-br from-violet-50 via-white to-orange-50 sm:h-28">
                <Image
                  src={item.imageUrl}
                  alt=""
                  width={160}
                  height={120}
                  className="h-20 w-auto object-contain transition duration-300 group-hover:scale-105 sm:h-24"
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-3 text-base font-semibold tracking-normal sm:mt-4">
                {item.title}
              </h2>
              <p className="mt-1 text-sm leading-5 text-muted-foreground sm:mt-2 sm:leading-6">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 rounded-lg border bg-card p-6 shadow-sm md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <h2 className="text-2xl font-semibold">Not sure where to stay?</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Tell us your budget, preferred location, and move-in date. We will help
            you find suitable PG options.
          </p>
        </div>
        <Link
          href="/request-pg"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Get help finding a PG
        </Link>
      </section>

      <section>
        <StayTypeCarousel cards={userTypeCards} />
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Popular destinations</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore premium stays in India&apos;s top student and work hubs.
            </p>
          </div>
          <Link href="/pgs" className="text-sm font-medium text-primary hover:underline">
            Explore all stays
          </Link>
        </div>
        <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <div className="flex snap-x snap-mandatory gap-4 sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
            {popularDestinations.map((destination) => (
              <Link
                key={destination.city}
                href={`/pgs?city=${encodeURIComponent(destination.city)}`}
                className={`group relative min-w-[78vw] max-w-[22rem] snap-start overflow-hidden rounded-lg border bg-muted shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-w-0 sm:max-w-none ${
                  destination.featured
                    ? "h-64 sm:h-80 lg:col-span-1 lg:row-span-2 lg:h-auto lg:min-h-[30rem]"
                    : "h-64 sm:h-56"
                }`}
              >
                <Image
                  src={destination.imageUrl}
                  alt={`${destination.city} destination`}
                  fill
                  sizes={
                    destination.featured
                      ? "(min-width: 1024px) 25vw, 100vw"
                      : "(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  }
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />
                <span className="absolute inset-x-0 bottom-0 grid gap-1 p-5 text-white">
                  <span
                    className={
                      destination.featured
                        ? "text-2xl font-semibold sm:text-3xl"
                        : "text-2xl font-semibold"
                    }
                  >
                    {destination.city}
                  </span>
                  <span className="max-w-sm text-sm leading-5 text-white/90">
                    {destination.description}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold">Featured PGs</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Approved listings appear here when available.
            </p>
          </div>
          <Link href="/pgs" className="text-sm font-medium hover:underline">
            View all
          </Link>
        </div>

        {featuredProperties.length > 0 ? (
          <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
            <div className="flex snap-x snap-mandatory gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {featuredProperties.map((property) => (
                <div
                  key={property.id}
                  className="min-w-[82vw] max-w-[22rem] snap-start sm:min-w-0 sm:max-w-none"
                >
                  <PropertyCard property={property} isAuthenticated={isAuthenticated} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">
            Featured properties will appear after approved listings are available.
          </div>
        )}
      </section>

      <section className="grid gap-4">
        <h2 className="text-2xl font-semibold">How CRIBLY works</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {howItWorks.map((item, index) => {
            const Icon = item.icon;

            return (
              <div key={item.title} className="rounded-lg border bg-card p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-sm font-semibold text-orange-700">
                    {index + 1}
                  </span>
                  <Icon className="h-5 w-5 text-orange-700" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
