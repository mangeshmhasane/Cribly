import { z } from "zod";
import { sharingTypeOptions } from "./search-params";

export const propertyInquiryIntentOptions = ["INQUIRY", "CALLBACK", "WHATSAPP"] as const;

const optionalText = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined));

export const propertyInquirySchema = z.object({
  propertyId: z.string().min(1),
  intent: z.enum(propertyInquiryIntentOptions).default("INQUIRY"),
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  moveInDate: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? new Date(value) : undefined))
    .refine((value) => value === undefined || !Number.isNaN(value.getTime()), {
      message: "Enter a valid move-in date",
    }),
  sharingType: z
    .enum(sharingTypeOptions)
    .optional()
    .or(z.literal(""))
    .transform((value) => (value === "" ? undefined : value)),
  message: optionalText(500),
  acceptPolicies: z.literal("true", {
    error: "Accept CRIBLY policies to continue",
  }),
});

export type PropertyInquiryInput = z.infer<typeof propertyInquirySchema>;
