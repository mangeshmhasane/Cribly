import { z } from "zod";
import {
  genderAllowedOptions,
  sharingTypeOptions,
} from "@/features/public/pgs/search-params";

export const foodPreferenceOptions = ["ANY", "FOOD_REQUIRED", "NO_FOOD"] as const;

export const foodPreferenceLabels: Record<(typeof foodPreferenceOptions)[number], string> = {
  ANY: "No preference",
  FOOD_REQUIRED: "Food required",
  NO_FOOD: "No food needed",
};

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

const requiredMoney = z
  .string()
  .trim()
  .min(1, "Enter budget")
  .transform((value) => Number(value))
  .pipe(z.number().int().nonnegative("Enter a valid budget"));

export const requestPgSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name").max(80),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    city: z.string().trim().min(2, "Enter city").max(80),
    targetArea: z.string().trim().min(2, "Enter target area").max(100),
    officeOrCollegeLocation: z
      .string()
      .trim()
      .min(2, "Enter office or college location")
      .max(140),
    moveInDate: z
      .string()
      .trim()
      .min(1, "Enter move-in date")
      .transform((value) => new Date(value))
      .refine((value) => !Number.isNaN(value.getTime()), {
        message: "Enter a valid move-in date",
      }),
    budgetMin: requiredMoney,
    budgetMax: requiredMoney,
    gender: z.enum(genderAllowedOptions),
    sharingType: z.enum(sharingTypeOptions),
    foodPreference: z.enum(foodPreferenceOptions).default("ANY"),
    message: optionalText(700),
    acceptPolicies: z.literal("true", {
      error: "Accept CRIBLY policies to continue",
    }),
  })
  .refine((value) => value.budgetMin <= value.budgetMax, {
    path: ["budgetMax"],
    message: "Max budget should be greater than min budget",
  });

export type RequestPgInput = z.infer<typeof requestPgSchema>;
