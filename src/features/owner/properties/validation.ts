import { z } from "zod";
import { foodMenuDays, foodMenuMeals } from "@/features/properties/food-menu";

export const propertyTypeOptions = ["PG", "HOSTEL", "CO_LIVING"] as const;
export const genderAllowedOptions = ["MALE", "FEMALE", "UNISEX"] as const;
export const chargeTypeOptions = [
  "INCLUDED",
  "EXTRA_FIXED",
  "EXTRA_ACTUAL",
  "NOT_AVAILABLE",
] as const;
export const sharingTypeOptions = [
  "SINGLE",
  "DOUBLE",
  "TRIPLE",
  "FOUR_SHARING",
  "FOUR_PLUS",
] as const;

export const propertyTypeLabels = {
  PG: "PG",
  HOSTEL: "Hostel",
  CO_LIVING: "Co-living",
} as const;

export const genderAllowedLabels = {
  MALE: "Men",
  FEMALE: "Women",
  UNISEX: "Unisex",
} as const;

export const chargeTypeLabels = {
  INCLUDED: "Included",
  EXTRA_FIXED: "Extra fixed",
  EXTRA_ACTUAL: "As per actuals",
  NOT_AVAILABLE: "Not available",
} as const;

export const sharingTypeLabels = {
  SINGLE: "Single",
  DOUBLE: "Double",
  TRIPLE: "Triple",
  FOUR_SHARING: "4 sharing",
  FOUR_PLUS: "4+ sharing",
} as const;

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

const optionalNumber = z
  .string()
  .trim()
  .optional()
  .transform((value) => {
    if (!value) {
      return undefined;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  })
  .pipe(z.number().nonnegative().optional());

const optionalInteger = z
  .string()
  .trim()
  .optional()
  .transform((value) => {
    if (!value) {
      return undefined;
    }

    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : undefined;
  })
  .pipe(z.number().int().nonnegative().optional());

const imageUrl = z.string().refine((value) => {
  if (value.startsWith("/uploads/") || value.startsWith("/images/")) {
    return true;
  }

  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}, "Enter a valid image URL or uploaded image path");

const roomTypeSchema = z.object({
  sharingType: z.enum(sharingTypeOptions).or(z.literal("")),
  monthlyRent: optionalNumber,
});

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(imageUrl.optional()),
  altText: optionalText(120),
});

const foodMenuMealSchema = z.object({
  time: optionalText(40),
  items: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .transform((value) =>
      value
        ? value
            .split(/\r?\n/)
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
    ),
});

const foodMenuDaySchema = z.object(
  Object.fromEntries(foodMenuMeals.map((meal) => [meal.key, foodMenuMealSchema])),
);

const foodMenuSchema = z.object(
  Object.fromEntries(foodMenuDays.map((day) => [day.key, foodMenuDaySchema])),
);

export const ownerPropertySchema = z.object({
  intent: z.enum(["draft", "review"]),
  title: z.string().trim().min(3, "Enter a property title").max(140),
  description: optionalText(2000),
  city: z.string().trim().min(2, "Enter city").max(80),
  locality: z.string().trim().min(2, "Enter locality").max(100),
  address: z.string().trim().min(5, "Enter address").max(240),
  landmark: optionalText(120),
  nearbyLocationNote: optionalText(180),
  pincode: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(z.string().regex(/^\d{6}$/, "Enter a 6-digit pincode").optional()),
  propertyType: z.enum(propertyTypeOptions),
  genderAllowed: z.enum(genderAllowedOptions),
  contactName: optionalText(100),
  contactPhone: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(
      z
        .string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
        .optional(),
    ),
  depositAmount: optionalNumber,
  maintenanceAmount: optionalNumber,
  availableRooms: optionalInteger,
  electricityChargeType: z.enum(chargeTypeOptions),
  foodChargeType: z.enum(chargeTypeOptions),
  noticePeriodDays: optionalInteger,
  lockInPeriodDays: optionalInteger,
  amenityIds: z.array(z.string()).default([]),
  curfewTime: optionalText(40),
  unmarriedCoupleAllowed: z.boolean(),
  visitorsAllowed: z.boolean(),
  guestsAllowed: z.boolean(),
  smokingAllowed: z.boolean(),
  drinkingAllowed: z.boolean(),
  petsAllowed: z.boolean(),
  outsidersAllowed: z.boolean(),
  additionalRules: optionalText(1000),
  foodMenu: foodMenuSchema,
  roomTypes: z.array(roomTypeSchema).default([]),
  images: z.array(imageSchema).default([]),
});

export type OwnerPropertyInput = z.infer<typeof ownerPropertySchema>;
