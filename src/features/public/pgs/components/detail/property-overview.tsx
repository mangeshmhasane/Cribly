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
  const addressSummary = [property.address, property.landmark].filter(Boolean).join(" near ");

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
          {getPropertyTypeLabel(property.propertyType)}
        </span>
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
          {getGenderLabel(property.genderAllowed)}
        </span>
        {property.isVerified ? (
          <span className="rounded-md bg-primary px-2 py-1 text-xs font-medium text-primary-foreground">
            Verified
          </span>
        ) : null}
      </div>

      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-normal">{property.title}</h1>
        <p className="text-base text-muted-foreground">{locationSummary}</p>
        <p className="text-sm leading-6 text-muted-foreground">{addressSummary}</p>
      </div>
    </div>
  );
}
