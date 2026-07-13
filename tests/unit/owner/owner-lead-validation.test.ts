import { describe, expect, it } from "vitest";
import { ownerLeadStatusUpdateSchema } from "../../../src/features/owner/leads/validation";

describe("ownerLeadStatusUpdateSchema", () => {
  it("accepts valid owner lead status updates", () => {
    const parsed = ownerLeadStatusUpdateSchema.safeParse({
      leadId: "lead_1",
      status: "CONTACTED",
      note: "Called once, follow up tomorrow.",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects unsupported statuses", () => {
    const parsed = ownerLeadStatusUpdateSchema.safeParse({
      leadId: "lead_1",
      status: "CLOSED",
      note: "",
    });

    expect(parsed.success).toBe(false);
  });

  it("rejects overlong notes", () => {
    const parsed = ownerLeadStatusUpdateSchema.safeParse({
      leadId: "lead_1",
      status: "LOST",
      note: "x".repeat(501),
    });

    expect(parsed.success).toBe(false);
  });
});
