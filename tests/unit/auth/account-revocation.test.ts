import { beforeEach, expect, it, vi } from "vitest";
import { updateAdminOwnerControls } from "@/features/admin/owners/actions";
import { updateAdminUserRoleAction } from "@/features/admin/roles/actions";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/current-admin", () => ({
  getCurrentAdminUser: async () => ({ id: "actor", role: "SUPER_ADMIN" }),
  requireAdminPermission: async () => ({ id: "actor", role: "SUPER_ADMIN" }),
}));
vi.mock("@/features/notifications/server", () => ({ createOwnerNotification: vi.fn() }));
vi.mock("@/server/db", () => ({ db: database }));

const database = vi.hoisted(() => ({
  ownerProfile: { findUnique: vi.fn(), update: vi.fn() },
  user: { update: vi.fn() },
  adminUser: { findUnique: vi.fn(), update: vi.fn(), count: vi.fn() },
  authSession: { updateMany: vi.fn() },
  auditLog: { create: vi.fn() },
  $transaction: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  database.$transaction.mockImplementation(async fn => fn(database));
  database.adminUser.findUnique.mockResolvedValue({ id: "target", role: "ADMIN", status: "ACTIVE" });
  database.adminUser.count.mockResolvedValue(1);
  database.ownerProfile.findUnique.mockResolvedValue({ id: "owner", userId: "user" });
});

it("revokes administrator sessions when an account is suspended", async () => {
  const form = new FormData();
  form.set("adminId", "target");
  form.set("role", "ADMIN");
  form.set("status", "SUSPENDED");
  await updateAdminUserRoleAction(form);
  expect(database.authSession.updateMany).toHaveBeenCalledWith({
    where: { role: "admin", subjectId: "target", revokedAt: null },
    data: { revokedAt: expect.any(Date) },
  });
});

it("revokes owner sessions when an account is suspended", async () => {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    ownerId: "owner", verificationStatus: "SUSPENDED", plan: "FREE", propertyLimit: "1",
    whatsappLeadAccess: "false", leadExportAccess: "false",
  })) form.set(key, value);
  await updateAdminOwnerControls({ ok: false, message: "" }, form);
  expect(database.authSession.updateMany).toHaveBeenCalledWith({
    where: { role: "owner", subjectId: "owner", revokedAt: null },
    data: { revokedAt: expect.any(Date) },
  });
});
