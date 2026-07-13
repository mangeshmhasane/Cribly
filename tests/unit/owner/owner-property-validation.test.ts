import { describe, expect, it } from "vitest";
import { ownerPropertySchema } from "../../../src/features/owner/properties/validation";

const validProperty = {
  intent: "draft",
  title: "Green Leaf PG Gachibowli",
  description: "Clean PG near DLF Road.",
  city: "Hyderabad",
  locality: "Gachibowli",
  address: "DLF Road, Gachibowli",
  landmark: "DLF Cyber City",
  pincode: "500032",
  propertyType: "PG",
  genderAllowed: "UNISEX",
  contactName: "Ravi Kumar",
  contactPhone: "9876543210",
  depositAmount: "12000",
  maintenanceAmount: "500",
  electricityChargeType: "EXTRA_ACTUAL",
  foodChargeType: "INCLUDED",
  noticePeriodDays: "30",
  lockInPeriodDays: "",
  amenityIds: ["amenity_wifi"],
  curfewTime: "11:00 PM",
  visitorsAllowed: true,
  guestsAllowed: false,
  smokingAllowed: false,
  drinkingAllowed: false,
  additionalRules: "",
  roomTypes: [
    {
      sharingType: "DOUBLE",
      monthlyRent: "12000",
      availableBeds: "3",
      totalBeds: "10",
      hasAc: true,
      hasAttachedBath: true,
      foodIncluded: true,
    },
  ],
  images: [
    {
      url: "https://placehold.co/1200x800",
      altText: "PG room",
    },
  ],
};

describe("ownerPropertySchema", () => {
  it("accepts a valid owner property draft", () => {
    const parsed = ownerPropertySchema.safeParse(validProperty);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.depositAmount).toBe(12000);
      expect(parsed.data.roomTypes[0]?.monthlyRent).toBe(12000);
    }
  });

  it("rejects invalid pincode and contact phone", () => {
    const parsed = ownerPropertySchema.safeParse({
      ...validProperty,
      pincode: "500",
      contactPhone: "123",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects invalid image URLs", () => {
    const parsed = ownerPropertySchema.safeParse({
      ...validProperty,
      images: [{ url: "not-a-url", altText: "" }],
    });

    expect(parsed.success).toBe(false);
  });
});
