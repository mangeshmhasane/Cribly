import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  completeUserProfileAction, requestUserOtpAction, resendUserOtpAction, verifyUserOtpAction,
} from "@/features/public/auth/actions";
import { createSessionToken, readSession } from "@/server/auth/session";
import { updateUserProfileAction } from "@/features/public/account/actions";
import { GET as openAttachment } from "@/app/(public)/account/support/attachments/[id]/open/route";
import AccountPage from "@/app/(public)/account/page";
import { POST as adminLogin } from "@/app/(admin)/admin/login/submit/route";
import { POST as ownerLogin } from "@/app/(owner)/owner/login/submit/route";
import { hashPassword } from "@/server/auth/password";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect " + path); } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/db", () => ({ db: database }));

const database = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), update: vi.fn(), upsert: vi.fn() },
  ownerProfile: { findUnique: vi.fn() },
  adminUser: { findUnique: vi.fn(), update: vi.fn() },
  supportTicketAttachment: { findFirst: vi.fn() },
}));
const cookieStore = { getAll: vi.fn(), set: vi.fn() };
const secret = randomUUID();
const testPassword = randomUUID();
const message = "Customer login and registration are temporarily unavailable while we upgrade our authentication system. You can continue to explore available properties.";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_SECRET", secret);
  cookieStore.getAll.mockReturnValue([]);
});

describe("customer containment", () => {
  it.each([requestUserOtpAction, resendUserOtpAction, verifyUserOtpAction, completeUserProfileAction])(
    "blocks a direct authentication action without cookies or database access", async (action) => {
      expect(await action()).toEqual({ step: "mobile", message });
      expect(database.user.findUnique).not.toHaveBeenCalled();
      expect(database.user.update).not.toHaveBeenCalled();
      expect(database.user.upsert).not.toHaveBeenCalled();
      expect(cookieStore.set).not.toHaveBeenCalled();
    },
  );

  it.each(["cribly_user_session", "pg_finder_session"])("rejects %s on protected pages, actions and routes", async (name) => {
    const token = createSessionToken({ role: "user", subjectId: "synthetic-user" });
    cookieStore.getAll.mockImplementation((key) => key === name ? [{ name, value: token }] : []);
    expect(await readSession("user")).toBeNull();
    expect(await readSession()).toBeNull();
    await expect(AccountPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect /");
    await expect(updateUserProfileAction(new FormData())).rejects.toThrow("redirect /");
    const response = await openAttachment(new NextRequest("http://localhost/account/support/attachments/fixture/open"),
      { params: Promise.resolve({ id: "fixture" }) });
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/");
    expect(database.user.findUnique).not.toHaveBeenCalled();
    expect(database.user.update).not.toHaveBeenCalled();
    expect(database.supportTicketAttachment.findFirst).not.toHaveBeenCalled();
  });

  it.each(["owner", "admin"] as const)("preserves %s authentication and generic lookup", async (role) => {
    const token = createSessionToken({ role, subjectId: "synthetic-" + role });
    cookieStore.getAll.mockImplementation((key) => key === "cribly_" + role + "_session" ? [{ value: token }] : []);
    expect((await readSession(role))?.subjectId).toBe("synthetic-" + role);
    expect((await readSession())?.role).toBe(role);
  });

  it("keeps an unrelated legacy owner session usable", async () => {
    const token = createSessionToken({ role: "owner", subjectId: "synthetic-owner" });
    cookieStore.getAll.mockImplementation((key) => key === "pg_finder_session" ? [{ value: token }] : []);
    expect(await readSession("user")).toBeNull();
    expect((await readSession("owner"))?.role).toBe("owner");
    expect((await readSession())?.role).toBe("owner");
  });

  it.each(["owner", "admin"] as const)("allows successful %s login with synthetic database records", async (role) => {
    if (role === "owner") database.user.findUnique.mockResolvedValue({
      id: "user", role: "OWNER", status: "ACTIVE", passwordHash: hashPassword(testPassword), ownerProfile: { id: "owner" },
    });
    else database.adminUser.findUnique.mockResolvedValue({
      id: "admin", status: "ACTIVE", passwordHash: hashPassword(testPassword),
    });
    const form = new FormData();
    form.set("email", "synthetic@example.invalid");
    form.set("password", testPassword);
    const response = await (role === "owner" ? ownerLogin : adminLogin)(
      new Request("http://localhost/" + role + "/login/submit", { method: "POST", body: form }),
    );
    expect(response.status).toBe(303);
    expect(new URL(response.headers.get("location")!).pathname).toBe("/" + role + "/dashboard");
    expect(response.headers.getSetCookie().some((line) => line.startsWith("cribly_" + role + "_session="))).toBe(true);
  });
});
