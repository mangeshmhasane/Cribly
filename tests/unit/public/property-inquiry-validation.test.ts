import { describe, expect, it } from "vitest";
import { propertyInquirySchema } from "../../../src/features/public/pgs/inquiry-validation";

describe("propertyInquirySchema", () => {
  it("accepts a valid property inquiry", () => {
    const parsed = propertyInquirySchema.safeParse({
      propertyId: "property_1",
      intent: "INQUIRY",
      name: "Rohan Verma",
      phone: "9876543210",
      moveInDate: "2026-08-20",
      sharingType: "DOUBLE",
      message: "Please call after 6 PM.",
      acceptPolicies: "true",
    });

    expect(parsed.success).toBe(true);
  });

  it("accepts callback and WhatsApp contact intents", () => {
    for (const intent of ["CALLBACK", "WHATSAPP"]) {
      const parsed = propertyInquirySchema.safeParse({
        propertyId: "property_1",
        intent,
        name: "Rohan Verma",
        phone: "9876543210",
        moveInDate: "",
        sharingType: "",
        message: "",
        acceptPolicies: "true",
      });

      expect(parsed.success).toBe(true);
    }
  });

  it("rejects missing property id", () => {
    const parsed = propertyInquirySchema.safeParse({
      propertyId: "",
      name: "Rohan Verma",
      phone: "9876543210",
      moveInDate: "",
      sharingType: "",
      message: "",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects invalid phone numbers", () => {
    const parsed = propertyInquirySchema.safeParse({
      propertyId: "property_1",
      name: "Rohan Verma",
      phone: "555",
      moveInDate: "",
      sharingType: "",
      message: "",
    });

    expect(parsed.success).toBe(false);
  });
});
