import { z } from "zod";

export const adminOwnerControlsSchema = z.object({
  ownerId: z.string().min(1),
  verificationStatus: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]),
  plan: z.enum(["FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"]),
  propertyLimit: z.coerce.number().int().min(0).max(500),
  whatsappLeadAccess: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
  leadExportAccess: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});

export const createAdminOwnerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter owner name.").max(80),
    businessName: z.string().trim().min(2, "Enter business name.").max(120),
    email: z.string().trim().toLowerCase().email("Enter a valid email."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10 digit mobile number."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
    verificationStatus: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]),
    plan: z.enum(["FREE", "STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"]),
    propertyLimit: z.coerce.number().int().min(0).max(500),
    whatsappLeadAccess: z
      .enum(["true", "false"])
      .transform((value) => value === "true"),
    leadExportAccess: z
      .enum(["true", "false"])
      .transform((value) => value === "true"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const adminOwnerDocumentReviewSchema = z.object({
  documentId: z.string().min(1),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
  rejectionReason: z
    .string()
    .trim()
    .max(300, "Rejection reason should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export const adminMarkOwnerPaymentPaidSchema = z.object({
  paymentId: z.string().min(1),
  manualPaymentMethod: z
    .enum(["UPI", "BANK_TRANSFER", "CASH", "OTHER"])
    .optional()
    .or(z.literal(""))
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  paymentReference: z
    .string()
    .trim()
    .max(120, "Payment reference should be 120 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export const adminUpdateOwnerPaymentStatusSchema = z.object({
  paymentId: z.string().min(1),
  status: z.enum(["FAILED", "CANCELLED", "EXPIRED"]),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export const adminRenewOwnerPlanSchema = z.object({
  ownerId: z.string().min(1),
  plan: z.enum(["STARTER", "GROWTH", "PREMIUM", "ENTERPRISE"]),
  billingCycle: z.enum(["MONTHLY", "QUARTERLY", "HALF_YEARLY", "YEARLY"]),
  discountType: z.enum(["NONE", "PERCENT", "FIXED"]),
  discountValue: z.coerce.number().int().min(0).max(1000000),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export const adminExtendOwnerPlanSchema = z.object({
  ownerId: z.string().min(1),
  days: z.coerce.number().int().min(1, "Enter at least 1 day.").max(365),
  adminNote: z
    .string()
    .trim()
    .max(300, "Admin note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});
