import { describe, expect, it } from "vitest";
import { getUserProfileCompletion } from "@/features/public/account/profile-completion";
import { userProfileSchema } from "@/features/public/account/validation";

describe("user profile validation", () => {
  it("allows an empty optional profile", () => {
    const parsed = userProfileSchema.safeParse({
      name: "",
      email: "",
      gender: "",
      dateOfBirth: "",
      state: "",
      city: "",
      occupation: "",
      preferredSharingType: "",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects invalid email when provided", () => {
    const parsed = userProfileSchema.safeParse({
      name: "Mangesh",
      email: "wrong-email",
      gender: "",
      dateOfBirth: "",
      state: "",
      city: "",
      occupation: "",
      preferredSharingType: "",
    });

    expect(parsed.success).toBe(false);
  });

  it("calculates profile completion percentage", () => {
    expect(
      getUserProfileCompletion({
        name: "Mangesh",
        phone: "9876543210",
        email: null,
        gender: null,
        dateOfBirth: null,
        state: null,
        city: null,
        occupation: null,
        preferredSharingType: null,
      }),
    ).toBe(22);
  });
});
