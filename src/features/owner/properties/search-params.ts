import { z } from "zod";
import { propertyTypeOptions } from "./validation";

export const ownerPropertyStatusOptions = [
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "INACTIVE",
  "ARCHIVED",
] as const;

export type OwnerPropertyStatusFilter = (typeof ownerPropertyStatusOptions)[number];
export type OwnerPropertyTypeFilter = (typeof propertyTypeOptions)[number];

export type OwnerPropertyFilters = {
  q?: string;
  status?: OwnerPropertyStatusFilter;
  propertyType?: OwnerPropertyTypeFilter;
};

export type OwnerPropertySearchParamsInput = Record<string, string | string[] | undefined>;

const firstValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
};

const optionalText = z
  .preprocess((value) => {
    const first = firstValue(value);

    if (typeof first !== "string") {
      return undefined;
    }

    const trimmed = first.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }, z.string().max(100).optional())
  .catch(undefined);

const filtersSchema = z.object({
  q: optionalText,
  status: z
    .preprocess(firstValue, z.enum(ownerPropertyStatusOptions).optional())
    .catch(undefined),
  propertyType: z
    .preprocess(firstValue, z.enum(propertyTypeOptions).optional())
    .catch(undefined),
});

export function parseOwnerPropertyFilters(
  searchParams: OwnerPropertySearchParamsInput,
): OwnerPropertyFilters {
  return filtersSchema.parse(searchParams);
}

export const ownerPropertyStatusLabels: Record<OwnerPropertyStatusFilter, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Under review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};
