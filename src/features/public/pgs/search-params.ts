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
export const quickFilterOptions = [
  "VERIFIED",
  "NO_BROKER",
  "MOVE_IN_READY",
  "NEAR_COLLEGE",
  "NEAR_OFFICE",
  "COUPLE_FRIENDLY",
] as const;
export const roomFeatureOptions = [
  "AC",
  "NON_AC",
  "ATTACHED_WASHROOM",
  "BED_MATTRESS",
  "CUPBOARD",
  "TV",
  "FRIDGE_IN_ROOM",
] as const;
export const commonAmenityOptions = [
  "WIFI",
  "WASHING_MACHINE",
  "WATER_DISPENSER",
  "FRIDGE_COMMON",
  "SHOE_RACK",
  "DUSTBIN",
  "POWER_BACKUP",
  "LIFT",
  "PARKING",
  "LAUNDRY_BAG",
] as const;
export const foodServiceOptions = ["BREAKFAST", "LUNCH", "DINNER"] as const;
export const serviceOptions = ["HOUSEKEEPING", "LAUNDRY"] as const;
export const pgRuleOptions = [
  "UNMARRIED_COUPLE_ALLOWED",
  "SMOKING_ALLOWED",
  "ALCOHOL_ALLOWED",
  "PETS_ALLOWED",
  "OUTSIDERS_ALLOWED",
] as const;
export const noticePeriodOptions = ["10", "15", "20", "30"] as const;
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
export type QuickFilter = (typeof quickFilterOptions)[number];
export type RoomFeatureFilter = (typeof roomFeatureOptions)[number];
export type CommonAmenityFilter = (typeof commonAmenityOptions)[number];
export type FoodServiceFilter = (typeof foodServiceOptions)[number];
export type ServiceFilter = (typeof serviceOptions)[number];
export type PgRuleFilter = (typeof pgRuleOptions)[number];
export type NoticePeriodFilter = (typeof noticePeriodOptions)[number];
export type PgSortOption = (typeof sortOptions)[number];

export type PgSearchParamsInput = Record<string, string | string[] | undefined>;

export type PgFilters = {
  city?: string;
  locality?: string;
  minRent?: number;
  maxRent?: number;
  budgetRange?: BudgetRangeFilter;
  quickFilters: QuickFilter[];
  genderAllowed?: GenderAllowedFilter;
  propertyType?: PropertyTypeFilter;
  sharingTypes: SharingTypeFilter[];
  foodAvailable?: boolean;
  wifiAvailable?: boolean;
  acAvailable?: boolean;
  acPreference?: AcPreferenceFilter;
  roomFeatures: RoomFeatureFilter[];
  commonAmenities: CommonAmenityFilter[];
  foodServices: FoodServiceFilter[];
  services: ServiceFilter[];
  pgRules: PgRuleFilter[];
  noticePeriod?: NoticePeriodFilter;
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

function enumArray<T extends readonly [string, ...string[]]>(options: T) {
  return z
    .preprocess((value) => {
      const values = Array.isArray(value) ? value : value === undefined ? [] : [value];
      return values.filter((entry): entry is string => typeof entry === "string");
    }, z.array(z.enum(options)).default([]))
    .catch([]);
}

const filtersSchema = z
  .object({
    city: optionalText,
    locality: optionalText,
    minRent: optionalNumber,
    maxRent: optionalNumber,
    budgetRange: z
      .preprocess(firstValue, z.enum(budgetRangeOptions).optional())
      .catch(undefined),
    quickFilter: enumArray(quickFilterOptions),
    genderAllowed: z
      .preprocess(firstValue, z.enum(genderAllowedOptions).optional())
      .catch(undefined),
    propertyType: z
      .preprocess(firstValue, z.enum(propertyTypeOptions).optional())
      .catch(undefined),
    sharingType: z
      .preprocess((value) => {
        const values = Array.isArray(value) ? value : value === undefined ? [] : [value];
        return values.filter((entry): entry is string => typeof entry === "string" && entry !== "");
      }, z.array(z.enum(sharingTypeOptions)).default([]))
      .catch([]),
    foodAvailable: optionalBoolean,
    wifiAvailable: optionalBoolean,
    acAvailable: optionalBoolean,
    acPreference: z
      .preprocess(firstValue, z.enum(acPreferenceOptions).optional())
      .catch(undefined),
    roomFeature: enumArray(roomFeatureOptions),
    commonAmenity: enumArray(commonAmenityOptions),
    foodService: enumArray(foodServiceOptions),
    service: enumArray(serviceOptions),
    pgRule: enumArray(pgRuleOptions),
    noticePeriod: z
      .preprocess(firstValue, z.enum(noticePeriodOptions).optional())
      .catch(undefined),
    sort: z.preprocess(firstValue, z.enum(sortOptions).default("popular")).catch("popular"),
  })
  .transform((filters) => {
    const budgetRange = getBudgetRange(filters.budgetRange);
    const roomFeatures = Array.from(
      new Set([
        ...filters.roomFeature,
        ...(filters.acPreference ? [filters.acPreference] : []),
        ...(filters.acAvailable ? ["AC" as const] : []),
      ]),
    );
    const normalizedFilters = {
      city: filters.city,
      locality: filters.locality,
      quickFilters: filters.quickFilter,
      minRent: filters.minRent ?? budgetRange?.minRent,
      maxRent: filters.maxRent ?? budgetRange?.maxRent,
      budgetRange: filters.budgetRange,
      genderAllowed: filters.genderAllowed,
      propertyType: filters.propertyType,
      foodAvailable: filters.foodAvailable,
      wifiAvailable: filters.wifiAvailable,
      acAvailable: filters.acAvailable,
      acPreference: filters.acPreference ?? (filters.acAvailable ? "AC" : undefined),
      sharingTypes: filters.sharingType,
      roomFeatures,
      commonAmenities: filters.commonAmenity,
      foodServices: filters.foodService,
      services: filters.service,
      pgRules: filters.pgRule,
      noticePeriod: filters.noticePeriod,
      sort: filters.sort,
    };
    const compactFilters = Object.fromEntries(
      Object.entries(normalizedFilters).filter(([, value]) => value !== undefined),
    ) as PgFilters;

    if (
      compactFilters.minRent !== undefined &&
      compactFilters.maxRent !== undefined &&
      compactFilters.minRent > compactFilters.maxRent
    ) {
      return {
        ...compactFilters,
        minRent: compactFilters.maxRent,
        maxRent: compactFilters.minRent,
      };
    }

    return compactFilters;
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

export const quickFilterLabels: Record<QuickFilter, string> = {
  VERIFIED: "Verified PG",
  NO_BROKER: "No broker",
  MOVE_IN_READY: "Move-in ready",
  NEAR_COLLEGE: "Near college",
  NEAR_OFFICE: "Near office",
  COUPLE_FRIENDLY: "Couple friendly",
};

export const roomFeatureLabels: Record<RoomFeatureFilter, string> = {
  AC: "AC",
  NON_AC: "Non-AC",
  ATTACHED_WASHROOM: "Attached washroom",
  BED_MATTRESS: "Bed + Mattress",
  CUPBOARD: "Cupboard",
  TV: "TV",
  FRIDGE_IN_ROOM: "Fridge in the room",
};

export const commonAmenityLabels: Record<CommonAmenityFilter, string> = {
  WIFI: "WiFi",
  WASHING_MACHINE: "Washing machine",
  WATER_DISPENSER: "Water dispenser",
  FRIDGE_COMMON: "Fridge common",
  SHOE_RACK: "Shoe rack",
  DUSTBIN: "Dustbin",
  POWER_BACKUP: "Power backup",
  LIFT: "Lift",
  PARKING: "Parking",
  LAUNDRY_BAG: "Laundry bag",
};

export const foodServiceLabels: Record<FoodServiceFilter, string> = {
  BREAKFAST: "Breakfast",
  LUNCH: "Lunch",
  DINNER: "Dinner",
};

export const serviceLabels: Record<ServiceFilter, string> = {
  HOUSEKEEPING: "Housekeeping",
  LAUNDRY: "Laundry",
};

export const pgRuleLabels: Record<PgRuleFilter, string> = {
  UNMARRIED_COUPLE_ALLOWED: "Unmarried couple allowed",
  SMOKING_ALLOWED: "Smoking allowed",
  ALCOHOL_ALLOWED: "Alcohol allowed",
  PETS_ALLOWED: "Pets allowed",
  OUTSIDERS_ALLOWED: "Outsiders allowed",
};

export const noticePeriodLabels: Record<NoticePeriodFilter, string> = {
  "10": "10 days",
  "15": "15 days",
  "20": "20 days",
  "30": "30 days",
};

export const sortLabels: Record<PgSortOption, string> = {
  popular: "Most relevant",
  newest: "Newest",
  price_asc: "Price - Low to high",
  price_desc: "Price - High to low",
  verified: "Verified first",
  available_beds: "Available beds first",
};
