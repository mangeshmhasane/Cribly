import { z } from "zod";

export const adminPropertyModerationSchema = z.object({
  propertyId: z.string().min(1),
  action: z.enum([
    "approve",
    "reject",
    "request_changes",
    "toggle_verified",
    "toggle_featured",
    "make_inactive",
    "reactivate",
    "archive",
  ]),
  note: z
    .string()
    .trim()
    .max(1000, "Note should be 1000 characters or less")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  suggestedCorrectionNote: z
    .string()
    .trim()
    .max(1500, "Correction note should be 1500 characters or less")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});
