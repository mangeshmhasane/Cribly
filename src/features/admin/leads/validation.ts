import { z } from "zod";
import { adminLeadStatusOptions } from "./admin-lead-status";

export const adminLeadStatusUpdateSchema = z.object({
  leadId: z.string().min(1),
  status: z.enum(adminLeadStatusOptions),
  note: z
    .string()
    .trim()
    .max(500, "Note should be 500 characters or less")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});
