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
  nearbyLocationNote: "1.1 km drive to Mindspace IT Park",
  pincode: "500032",
  propertyType: "PG",
  genderAllowed: "UNISEX",
  contactName: "Ravi Kumar",
  contactPhone: "9876543210",
  depositAmount: "12000",
  maintenanceAmount: "500",
  availableRooms: "4",
  electricityChargeType: "EXTRA_ACTUAL",
  foodChargeType: "INCLUDED",
  noticePeriodDays: "30",
  lockInPeriodDays: "",
  amenityIds: ["amenity_wifi"],
  curfewTime: "11:00 PM",
  unmarriedCoupleAllowed: false,
  visitorsAllowed: true,
  guestsAllowed: false,
  smokingAllowed: false,
  drinkingAllowed: false,
  petsAllowed: false,
  outsidersAllowed: false,
  additionalRules: "",
  foodMenu: {
    monday: {
      breakfast: { time: "07:30 - 09:00", items: "Poha\nTea" },
      lunch: { time: "12:30 - 14:30", items: "Dal\nRice" },
      dinner: { time: "19:30 - 21:00", items: "Paneer\nChapati" },
    },
    tuesday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
    wednesday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
    thursday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
    friday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
    saturday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
    sunday: {
      breakfast: { time: "", items: "" },
      lunch: { time: "", items: "" },
      dinner: { time: "", items: "" },
    },
  },
  roomTypes: [
    {
      sharingType: "DOUBLE",
      monthlyRent: "12000",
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
      expect(parsed.data.foodMenu.monday.breakfast.items).toEqual(["Poha", "Tea"]);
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

  it("accepts uploaded local image paths", () => {
    const parsed = ownerPropertySchema.safeParse({
      ...validProperty,
      images: [{ url: "/uploads/properties/sample-room.webp", altText: "Room photo" }],
    });

    expect(parsed.success).toBe(true);
  });
});
