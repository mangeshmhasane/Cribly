import { z } from "zod";
import { ownerLeadStatusOptions } from "./lead-status";

export const ownerLeadStatusUpdateSchema = z.object({
  leadId: z.string().min(1),
  status: z.enum(ownerLeadStatusOptions),
  note: z
    .string()
    .trim()
    .max(500, "Note should be 500 characters or less")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});
