import type { PropertyDetailData } from "../../detail-queries";
import { buildGoogleMapsUrl } from "../../map-links";
import { ExternalLink, MapPin, ShieldCheck } from "lucide-react";
import {
  genderAllowedLabels,
  propertyTypeLabels,
  type GenderAllowedFilter,
  type PropertyTypeFilter,
} from "../../search-params";

type PropertyOverviewProps = {
  property: PropertyDetailData;
};

function getGenderLabel(value: string) {
  return genderAllowedLabels[value as GenderAllowedFilter] ?? value;
}

function getPropertyTypeLabel(value: string) {
  return propertyTypeLabels[value as PropertyTypeFilter] ?? value;
}

export function PropertyOverview({ property }: PropertyOverviewProps) {
  const locationSummary = [property.locality, property.city].filter(Boolean).join(", ");
  const nearbySummary = property.nearbyLocationNote ?? property.landmark;
  const isVerified = property.status === "APPROVED";
  const mapUrl = buildGoogleMapsUrl({
    title: property.title,
    address: property.address,
    landmark: property.landmark,
    locality: property.locality,
    city: property.city,
    latitude: property.latitudeNumber,
    longitude: property.longitudeNumber,
  });

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
          {getPropertyTypeLabel(property.propertyType)}
        </span>
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
          {getGenderLabel(property.genderAllowed)}
        </span>
        {isVerified ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified by CRIBLY
          </span>
        ) : null}
      </div>

      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold leading-tight tracking-normal sm:text-3xl lg:text-4xl">
          {property.title}
        </h1>
        <a
          href={mapUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex w-fit max-w-full items-start gap-2 text-sm text-muted-foreground transition hover:text-primary sm:text-base"
        >
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-600">
            <MapPin className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>
            {locationSummary}
            {nearbySummary ? ` | ${nearbySummary}` : ""}
          </span>
          <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
