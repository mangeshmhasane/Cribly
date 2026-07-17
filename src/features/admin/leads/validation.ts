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

export const adminLeadIdSchema = z.object({
  leadId: z.string().min(1),
});

export const adminLeadAssignmentSchema = z.object({
  leadId: z.string().min(1),
  assignedAdminId: z.string().min(1, "Select an admin."),
});

export const adminLeadNoteSchema = z.object({
  leadId: z.string().min(1),
  note: z.string().trim().min(1, "Enter a note before saving.").max(500),
});
