import type { PropertyDetailData } from "../../detail-queries";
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
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            Verified by CRIBLY
          </span>
        ) : null}
      </div>

      <div className="grid gap-2">
        <h1 className="text-4xl font-semibold tracking-normal">{property.title}</h1>
        <p className="text-base text-muted-foreground">
          {locationSummary}
          {nearbySummary ? ` | ${nearbySummary}` : ""}
        </p>
      </div>
    </div>
  );
}
