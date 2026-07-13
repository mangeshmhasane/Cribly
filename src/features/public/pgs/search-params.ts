import { z } from "zod";

export const genderAllowedOptions = ["MALE", "FEMALE", "UNISEX"] as const;
export const propertyTypeOptions = ["PG", "HOSTEL", "CO_LIVING"] as const;
export const sharingTypeOptions = [
  "SINGLE",
  "DOUBLE",
  "TRIPLE",
  "FOUR_SHARING",
  "FOUR_PLUS",
] as const;
export const acPreferenceOptions = ["AC", "NON_AC"] as const;
export const budgetRangeOptions = [
  "UNDER_8000",
  "8000_12000",
  "12000_18000",
  "18000_PLUS",
] as const;
export const sortOptions = [
  "popular",
  "newest",
  "price_asc",
  "price_desc",
  "verified",
  "available_beds",
] as const;

export type GenderAllowedFilter = (typeof genderAllowedOptions)[number];
export type PropertyTypeFilter = (typeof propertyTypeOptions)[number];
export type SharingTypeFilter = (typeof sharingTypeOptions)[number];
export type AcPreferenceFilter = (typeof acPreferenceOptions)[number];
export type BudgetRangeFilter = (typeof budgetRangeOptions)[number];
export type PgSortOption = (typeof sortOptions)[number];

export type PgSearchParamsInput = Record<string, string | string[] | undefined>;

export type PgFilters = {
  city?: string;
  locality?: string;
  minRent?: number;
  maxRent?: number;
  budgetRange?: BudgetRangeFilter;
  genderAllowed?: GenderAllowedFilter;
  propertyType?: PropertyTypeFilter;
  sharingType?: SharingTypeFilter;
  foodAvailable?: boolean;
  wifiAvailable?: boolean;
  acAvailable?: boolean;
  acPreference?: AcPreferenceFilter;
  sort: PgSortOption;
};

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

const optionalNumber = z
  .preprocess((value) => {
    const first = firstValue(value);

    if (typeof first !== "string" || first.trim() === "") {
      return undefined;
    }

    const parsed = Number(first);
    return Number.isFinite(parsed) ? parsed : undefined;
  }, z.number().int().nonnegative().optional())
  .catch(undefined);

const optionalBoolean = z
  .preprocess((value) => {
    const first = firstValue(value);

    if (first === "true" || first === "1") {
      return true;
    }

    return undefined;
  }, z.boolean().optional())
  .catch(undefined);

const filtersSchema = z
  .object({
    city: optionalText,
    locality: optionalText,
    minRent: optionalNumber,
    maxRent: optionalNumber,
    budgetRange: z
      .preprocess(firstValue, z.enum(budgetRangeOptions).optional())
      .catch(undefined),
    genderAllowed: z
      .preprocess(firstValue, z.enum(genderAllowedOptions).optional())
      .catch(undefined),
    propertyType: z
      .preprocess(firstValue, z.enum(propertyTypeOptions).optional())
      .catch(undefined),
    sharingType: z
      .preprocess(firstValue, z.enum(sharingTypeOptions).optional())
      .catch(undefined),
    foodAvailable: optionalBoolean,
    wifiAvailable: optionalBoolean,
    acAvailable: optionalBoolean,
    acPreference: z
      .preprocess(firstValue, z.enum(acPreferenceOptions).optional())
      .catch(undefined),
    sort: z.preprocess(firstValue, z.enum(sortOptions).default("popular")).catch("popular"),
  })
  .transform((filters) => {
    const budgetRange = getBudgetRange(filters.budgetRange);
    const nextFilters = {
      ...filters,
      minRent: filters.minRent ?? budgetRange?.minRent,
      maxRent: filters.maxRent ?? budgetRange?.maxRent,
      acPreference: filters.acPreference ?? (filters.acAvailable ? "AC" : undefined),
    };

    if (
      nextFilters.minRent !== undefined &&
      nextFilters.maxRent !== undefined &&
      nextFilters.minRent > nextFilters.maxRent
    ) {
      return {
        ...nextFilters,
        minRent: nextFilters.maxRent,
        maxRent: nextFilters.minRent,
      };
    }

    return nextFilters;
  });

export function parsePgFilters(searchParams: PgSearchParamsInput): PgFilters {
  return filtersSchema.parse(searchParams);
}

function getBudgetRange(budgetRange?: BudgetRangeFilter) {
  switch (budgetRange) {
    case "UNDER_8000":
      return { maxRent: 8000 };
    case "8000_12000":
      return { minRent: 8000, maxRent: 12000 };
    case "12000_18000":
      return { minRent: 12000, maxRent: 18000 };
    case "18000_PLUS":
      return { minRent: 18000 };
    default:
      return null;
  }
}

export const genderAllowedLabels: Record<GenderAllowedFilter, string> = {
  MALE: "Men",
  FEMALE: "Women",
  UNISEX: "Unisex",
};

export const propertyTypeLabels: Record<PropertyTypeFilter, string> = {
  PG: "PG",
  HOSTEL: "Hostel",
  CO_LIVING: "Co-living",
};

export const sharingTypeLabels: Record<SharingTypeFilter, string> = {
  SINGLE: "Single",
  DOUBLE: "Double",
  TRIPLE: "Triple",
  FOUR_SHARING: "4 sharing",
  FOUR_PLUS: "4+ sharing",
};

export const acPreferenceLabels: Record<AcPreferenceFilter, string> = {
  AC: "AC",
  NON_AC: "Non-AC",
};

export const budgetRangeLabels: Record<BudgetRangeFilter, string> = {
  UNDER_8000: "Below Rs 8,000",
  "8000_12000": "Rs 8,000 to Rs 12,000",
  "12000_18000": "Rs 12,000 to Rs 18,000",
  "18000_PLUS": "Rs 18,000+",
};

export const sortLabels: Record<PgSortOption, string> = {
  popular: "Most relevant",
  newest: "Newest",
  price_asc: "Price - Low to high",
  price_desc: "Price - High to low",
  verified: "Verified first",
  available_beds: "Available beds first",
};
