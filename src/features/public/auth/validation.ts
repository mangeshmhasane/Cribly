import { z } from "zod";

export const DEV_USER_OTP = "123456";

export function normalizeIndianMobile(value: string) {
  return value.trim();
}

const mobileSchema = z
  .string()
  .trim()
  .min(1, "Enter mobile number.")
  .transform(normalizeIndianMobile)
  .refine((value) => /^[6-9]\d{9}$/.test(value), {
    message: "Enter a valid 10 digit Indian mobile number.",
  });

export const requestOtpSchema = z.object({
  phone: mobileSchema,
  channel: z.enum(["SMS", "WHATSAPP"]).default("SMS"),
});

export const verifyOtpSchema = z.object({
  phone: mobileSchema,
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6 digit OTP."),
});

export const completeUserProfileSchema = z.object({
  phone: mobileSchema,
  firstName: z.string().trim().min(1, "Enter first name.").max(50),
  lastName: z.string().trim().min(1, "Enter last name.").max(50),
});
