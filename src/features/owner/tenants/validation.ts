import { z } from "zod";

export const tenantStatusValues = ["ACTIVE", "NOTICE_PERIOD", "MOVED_OUT"] as const;
export const tenantKycStatusValues = ["PENDING", "APPROVED", "REJECTED"] as const;
export const tenantGenderValues = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"] as const;
export const tenantSharingTypeValues = ["SINGLE", "DOUBLE", "TRIPLE", "FOUR_SHARING", "FOUR_PLUS"] as const;
export const tenantDocumentTypeValues = ["ID_PROOF", "RENT_AGREEMENT", "TENANT_PHOTO", "OTHER"] as const;

const optionalText = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined));

export const tenantFormSchema = z.object({
  propertyId: z.string().min(1, "Select a property."),
  leadId: optionalText.optional(),
  name: z.string().trim().min(2, "Enter tenant name."),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10 digit mobile number."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  gender: z.enum(tenantGenderValues).optional().or(z.literal("")),
  occupation: optionalText.optional(),
  emergencyContactName: optionalText.optional(),
  emergencyContactPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid emergency number.")
    .optional()
    .or(z.literal("")),
  roomLabel: optionalText.optional(),
  sharingType: z.enum(tenantSharingTypeValues).optional().or(z.literal("")),
  rentAmount: z.coerce.number().positive("Enter monthly rent."),
  depositAmount: z.coerce.number().min(0).optional().or(z.literal("")),
  rentCycleDay: z.coerce.number().int().min(1).max(28),
  moveInDate: z.string().min(1, "Select move-in date."),
  notes: optionalText.optional(),
});

export const tenantUpdateFormSchema = tenantFormSchema.extend({
  tenantId: z.string().min(1),
});

export const tenantStatusSchema = z.object({
  tenantId: z.string().min(1),
  status: z.enum(tenantStatusValues),
  noticeDate: z.string().optional(),
  moveOutDate: z.string().optional(),
});

export const tenantKycStatusSchema = z.object({
  tenantId: z.string().min(1),
  kycStatus: z.enum(tenantKycStatusValues),
});

export const markRentPaidSchema = z.object({
  tenantId: z.string().min(1),
  paidAmount: z.coerce.number().positive("Enter paid amount."),
  paymentMode: optionalText.optional(),
  paymentReference: optionalText.optional(),
  notes: optionalText.optional(),
});

export const rentReminderSchema = z.object({
  paymentId: z.string().min(1),
});

export const tenantDocumentUploadSchema = z.object({
  tenantId: z.string().min(1),
  documentType: z.enum(tenantDocumentTypeValues),
});
