import { describe, expect, it } from "vitest";
import { adminPropertyModerationSchema } from "../../../src/features/admin/properties/validation";

describe("adminPropertyModerationSchema", () => {
  it("accepts approve action", () => {
    const parsed = adminPropertyModerationSchema.safeParse({
      propertyId: "property_1",
      action: "approve",
      note: "",
    });

    expect(parsed.success).toBe(true);
  });

  it("accepts reject action with note", () => {
    const parsed = adminPropertyModerationSchema.safeParse({
      propertyId: "property_1",
      action: "reject",
      note: "Photos are unclear.",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects unknown moderation actions", () => {
    const parsed = adminPropertyModerationSchema.safeParse({
      propertyId: "property_1",
      action: "publish",
      note: "",
    });

    expect(parsed.success).toBe(false);
  });
});
