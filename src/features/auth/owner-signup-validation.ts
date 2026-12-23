import { z } from "zod";

export const ownerSignupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter owner name").max(80),
    businessName: z.string().trim().min(2, "Enter business name").max(120),
    email: z.string().trim().toLowerCase().email("Enter a valid email"),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    password: z.string().min(16, "Password must be at least 16 characters").max(80),
    confirmPassword: z.string().min(1, "Confirm your password"),
    acceptPolicies: z.literal("true", {
      error: "Accept CRIBLY policies to continue",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type OwnerSignupInput = z.infer<typeof ownerSignupSchema>;
