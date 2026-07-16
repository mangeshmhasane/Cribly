import { z } from "zod";

export const adminOwnerControlsSchema = z.object({
  ownerId: z.string().min(1),
  verificationStatus: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]),
  plan: z.enum(["FREE", "STARTER", "GROWTH", "PREMIUM"]),
  propertyLimit: z.coerce.number().int().min(0).max(500),
  whatsappLeadAccess: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  leadExportAccess: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});
