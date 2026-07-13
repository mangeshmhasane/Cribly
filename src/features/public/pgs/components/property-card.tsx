import Link from "next/link";
import Image from "next/image";
import { formatInr } from "@/lib/format";
import type { PublicPropertyCardData } from "../queries";
import {
  genderAllowedLabels,
  propertyTypeLabels,
  sharingTypeLabels,
  type GenderAllowedFilter,
  type PropertyTypeFilter,
  type SharingTypeFilter,
} from "../search-params";

type PropertyCardProps = {
  property: PublicPropertyCardData;
};

function getGenderLabel(value: string) {
  return genderAllowedLabels[value as GenderAllowedFilter] ?? value;
}

function getPropertyTypeLabel(value: string) {
  return propertyTypeLabels[value as PropertyTypeFilter] ?? value;
}

function getSharingLabel(value: string) {
  return sharingTypeLabels[value as SharingTypeFilter] ?? value;
}

export function PropertyCard({ property }: PropertyCardProps) {
  return (
    <article className="overflow-hidden rounded-lg border bg-card">
      <div className="relative aspect-[4/3] bg-muted">
        {property.coverImageUrl ? (
          <Image
            src={property.coverImageUrl}
            alt={property.coverImageAlt ?? property.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
            Photo coming soon
          </div>
        )}
        {property.isVerified ? (
          <span className="absolute left-3 top-3 rounded-md bg-background px-2 py-1 text-xs font-medium text-foreground shadow-sm">
            Verified
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 p-4">
        <div className="grid gap-1">
          <p className="text-xs font-medium uppercase tracking-normal text-muted-foreground">
            {getPropertyTypeLabel(property.propertyType)}
          </p>
          <h2 className="line-clamp-2 text-lg font-semibold">{property.title}</h2>
          <p className="text-sm text-muted-foreground">
            {property.locality}, {property.city}
          </p>
        </div>

        <div className="grid gap-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Starting rent</p>
            <p className="text-base font-semibold">
              {property.startingPrice !== null
                ? `${formatInr(property.startingPrice)} / month`
                : "Price on request"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {getGenderLabel(property.genderAllowed)}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasFood ? "Food available" : "Food not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasWifi ? "WiFi" : "WiFi not listed"}
            </span>
            {property.hasAcRoom ? (
              <span className="rounded-md bg-secondary px-2 py-1 text-xs">AC rooms</span>
            ) : null}
          </div>
        </div>

        <Link
          href={`/pgs/${property.slug}`}
          className="inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
        >
          View details
        </Link>
      </div>
    </article>
  );
}

export function PropertyListCard({ property }: PropertyCardProps) {
  const sharingSummary =
    property.sharingTypes.length > 0
      ? property.sharingTypes.map(getSharingLabel).join(", ")
      : "Sharing options on request";
  const bedSummary =
    property.availableBeds !== null
      ? `${property.availableBeds} beds available`
      : "Availability on request";

  return (
    <article className="grid overflow-hidden rounded-lg border bg-card shadow-sm transition hover:border-primary/50 md:grid-cols-[220px_minmax(0,1fr)_190px]">
      <Link href={`/pgs/${property.slug}`} className="relative block min-h-56 bg-muted md:min-h-full">
        {property.coverImageUrl ? (
          <Image
            src={property.coverImageUrl}
            alt={property.coverImageAlt ?? property.title}
            fill
            sizes="(min-width: 1024px) 220px, 100vw"
            className="object-cover"
          />
        ) : (
          <span className="flex h-full min-h-56 items-center justify-center px-4 text-center text-sm text-muted-foreground">
            Photo coming soon
          </span>
        )}
        {property.isVerified ? (
          <span className="absolute left-3 top-3 rounded-md bg-background px-2 py-1 text-xs font-medium text-foreground shadow-sm">
            Verified
          </span>
        ) : null}
      </Link>

      <div className="grid gap-4 p-4">
        <div className="grid gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border px-2 py-1 text-xs font-medium">
              {getPropertyTypeLabel(property.propertyType)}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {getGenderLabel(property.genderAllowed)}
            </span>
          </div>
          <Link href={`/pgs/${property.slug}`} className="text-xl font-semibold hover:underline">
            {property.title}
          </Link>
          <p className="text-sm font-medium text-primary">
            {property.locality}, {property.city}
          </p>
        </div>

        <div className="grid gap-2 text-sm text-muted-foreground">
          <p>{sharingSummary}</p>
          <p>{bedSummary}</p>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasFood ? "Food available" : "Food not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasWifi ? "WiFi" : "WiFi not listed"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs">
              {property.hasAcRoom ? "AC rooms" : "Non-AC rooms"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 border-t p-4 md:border-l md:border-t-0 md:text-right">
        <div>
          <p className="text-xs text-muted-foreground">Starting rent</p>
          <p className="mt-1 text-2xl font-semibold">
            {property.startingPrice !== null ? formatInr(property.startingPrice) : "On request"}
          </p>
          <p className="text-xs text-muted-foreground">per month</p>
        </div>
        <Link
          href={`/pgs/${property.slug}`}
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
