import { describe, expect, it } from "vitest";
import { requestPgSchema } from "../../../src/features/public/request-pg/validation";

const validRequest = {
  name: "Ananya Sharma",
  phone: "9876543210",
  city: "Hyderabad",
  targetArea: "Gachibowli",
  officeOrCollegeLocation: "DLF Cyber City",
  moveInDate: "2026-08-15",
  budgetMin: "9000",
  budgetMax: "18000",
  gender: "FEMALE",
  sharingType: "DOUBLE",
  foodPreference: "FOOD_REQUIRED",
  message: "Need WiFi and meals.",
  acceptPolicies: "true",
};

describe("requestPgSchema", () => {
  it("accepts a complete concierge request", () => {
    const parsed = requestPgSchema.safeParse(validRequest);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.budgetMin).toBe(9000);
      expect(parsed.data.moveInDate).toBeInstanceOf(Date);
    }
  });

  it("rejects invalid Indian mobile numbers", () => {
    const parsed = requestPgSchema.safeParse({
      ...validRequest,
      phone: "12345",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects a max budget below min budget", () => {
    const parsed = requestPgSchema.safeParse({
      ...validRequest,
      budgetMin: "20000",
      budgetMax: "10000",
    });

    expect(parsed.success).toBe(false);
  });
});
