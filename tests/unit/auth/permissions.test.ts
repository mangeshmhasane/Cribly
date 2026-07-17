import { describe, expect, it } from "vitest";
import {
  canOwnerCreateProperty,
  getOwnerPlanAccess,
  hasAdminPermission,
  hasEveryAdminPermission,
  hasSomeAdminPermission,
} from "@/server/auth/permissions";

describe("admin permissions", () => {
  it("gives super admins full access", () => {
    expect(hasAdminPermission("SUPER_ADMIN", "admin.roles.manage")).toBe(true);
    expect(hasAdminPermission("SUPER_ADMIN", "admin.properties.review")).toBe(true);
  });

  it("keeps standard admins away from platform-critical settings", () => {
    expect(hasAdminPermission("ADMIN", "admin.properties.review")).toBe(true);
    expect(hasAdminPermission("ADMIN", "admin.roles.manage")).toBe(false);
    expect(hasAdminPermission("ADMIN", "admin.settings.manage")).toBe(false);
  });

  it("handles missing roles safely", () => {
    expect(hasAdminPermission(null, "admin.dashboard.view")).toBe(false);
    expect(hasEveryAdminPermission(undefined, ["admin.dashboard.view"])).toBe(false);
    expect(hasSomeAdminPermission(undefined, ["admin.dashboard.view"])).toBe(false);
  });
});

describe("owner plan access", () => {
  it("falls back to free access when plan is missing", () => {
    expect(getOwnerPlanAccess(null).propertyLimit).toBe(1);
  });

  it("checks property creation against package limits", () => {
    expect(canOwnerCreateProperty({ plan: "FREE", currentPropertyCount: 0 })).toBe(true);
    expect(canOwnerCreateProperty({ plan: "FREE", currentPropertyCount: 1 })).toBe(false);
    expect(
      canOwnerCreateProperty({
        plan: "FREE",
        currentPropertyCount: 1,
        explicitPropertyLimit: 2,
      }),
    ).toBe(true);
  });
});
