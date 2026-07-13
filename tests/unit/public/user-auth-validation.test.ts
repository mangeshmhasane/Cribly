import { describe, expect, it } from "vitest";
import {
  completeUserProfileSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from "@/features/public/auth/validation";

describe("user OTP auth validation", () => {
  it("accepts exactly 10 digit Indian mobile numbers", () => {
    const parsed = requestOtpSchema.parse({
      phone: "9876543210",
      channel: "SMS",
    });

    expect(parsed.phone).toBe("9876543210");
  });

  it("rejects mobile numbers shorter than 10 digits", () => {
    const parsed = requestOtpSchema.safeParse({
      phone: "987654321",
      channel: "SMS",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects mobile numbers longer than 10 digits", () => {
    const parsed = requestOtpSchema.safeParse({
      phone: "98765432101",
      channel: "SMS",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects characters and special characters in mobile numbers", () => {
    const parsed = requestOtpSchema.safeParse({
      phone: "98765abc10",
      channel: "SMS",
    });

    expect(parsed.success).toBe(false);
  });

  it("requires a 6 digit OTP", () => {
    expect(
      verifyOtpSchema.safeParse({
        phone: "9876543210",
        otp: "123456",
      }).success,
    ).toBe(true);
    expect(
      verifyOtpSchema.safeParse({
        phone: "9876543210",
        otp: "12345",
      }).success,
    ).toBe(false);
  });

  it("requires first and last name after OTP for new users", () => {
    const parsed = completeUserProfileSchema.safeParse({
      phone: "9876543210",
      firstName: "Mangesh",
      lastName: "Mhasane",
    });

    expect(parsed.success).toBe(true);
  });
});
