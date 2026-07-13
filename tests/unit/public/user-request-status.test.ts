import { describe, expect, it } from "vitest";
import type { LeadStatus } from "@prisma/client";
import { getUserRequestStatusView } from "../../../src/features/public/account/requests/request-status";

describe("getUserRequestStatusView", () => {
  it("maps every lead status to a seeker-friendly tracking state", () => {
    const statuses: LeadStatus[] = [
      "NEW",
      "ASSIGNED",
      "CONTACTED",
      "VISIT_SCHEDULED",
      "BOOKED",
      "CONVERTED",
      "LOST",
      "CLOSED",
      "SPAM",
    ];

    for (const status of statuses) {
      const view = getUserRequestStatusView(status);

      expect(view.label.length).toBeGreaterThan(0);
      expect(view.description.length).toBeGreaterThan(0);
      expect(view.progress).toBeGreaterThan(0);
      expect(view.progress).toBeLessThanOrEqual(100);
    }
  });

  it("treats completed and closed statuses differently", () => {
    expect(getUserRequestStatusView("CONVERTED")).toMatchObject({
      label: "Completed",
      tone: "success",
    });
    expect(getUserRequestStatusView("CLOSED")).toMatchObject({
      label: "Closed",
      tone: "closed",
    });
  });
});
