import { z } from "zod";

export const adminPropertyStatusOptions = [
  "DRAFT",
  "PENDING_REVIEW",
  "APPROVED",
  "REJECTED",
  "INACTIVE",
  "ARCHIVED",
] as const;

export const adminPropertyTypeOptions = ["PG", "HOSTEL", "CO_LIVING"] as const;
export const adminPropertyFlagOptions = ["VERIFIED", "FEATURED", "UNFLAGGED"] as const;

export type AdminPropertyStatusFilter = (typeof adminPropertyStatusOptions)[number];
export type AdminPropertyTypeFilter = (typeof adminPropertyTypeOptions)[number];
export type AdminPropertyFlagFilter = (typeof adminPropertyFlagOptions)[number];

export type AdminPropertyFilters = {
  q?: string;
  status?: AdminPropertyStatusFilter;
  propertyType?: AdminPropertyTypeFilter;
  flag?: AdminPropertyFlagFilter;
};

export type AdminPropertySearchParamsInput = Record<string, string | string[] | undefined>;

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
  status: z.preprocess(firstValue, z.enum(adminPropertyStatusOptions).optional()).catch(undefined),
  propertyType: z
    .preprocess(firstValue, z.enum(adminPropertyTypeOptions).optional())
    .catch(undefined),
  flag: z.preprocess(firstValue, z.enum(adminPropertyFlagOptions).optional()).catch(undefined),
});

export function parseAdminPropertyFilters(
  searchParams: AdminPropertySearchParamsInput,
): AdminPropertyFilters {
  return filtersSchema.parse(searchParams);
}

export const adminPropertyFlagLabels: Record<AdminPropertyFlagFilter, string> = {
  VERIFIED: "Verified",
  FEATURED: "Featured",
  UNFLAGGED: "No flags",
};
