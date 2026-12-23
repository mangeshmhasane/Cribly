import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  completeUserProfileAction, requestUserOtpAction, resendUserOtpAction, verifyUserOtpAction,
} from "@/features/public/auth/actions";
import { createSession, readSession } from "@/server/auth/session";
import { updateUserProfileAction } from "@/features/public/account/actions";
import { GET as openAttachment } from "@/app/(public)/account/support/attachments/[id]/open/route";
import AccountPage from "@/app/(public)/account/page";
import { POST as adminLogin } from "@/app/(admin)/admin/login/submit/route";
import { POST as ownerLogin } from "@/app/(owner)/owner/login/submit/route";
import { hashPassword } from "@/server/auth/password";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore, headers: async () => requestHeaders }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect " + path); } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/db", () => ({ db: database }));

const database = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(), upsert: vi.fn() },
  ownerProfile: { findUnique: vi.fn() },
  adminUser: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  supportTicketAttachment: { findFirst: vi.fn() },
  authSession: { findUnique: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
  $transaction: vi.fn(), $queryRaw: vi.fn(),
}));
const cookieStore = { getAll: vi.fn(), set: vi.fn() };
let requestHeaders = new Headers();
const secret = randomUUID();
const testPassword = randomUUID();
const fixtureHash = hashPassword(testPassword);
const message = "Customer login and registration are temporarily unavailable while we upgrade our authentication system. You can continue to explore available properties.";

beforeEach(async () => {
  const passwordHash = await fixtureHash;
  vi.clearAllMocks();
  vi.stubEnv("AUTH_SECRET", secret);
  cookieStore.getAll.mockReturnValue([]);
  requestHeaders = new Headers();
  database.$queryRaw.mockResolvedValue([{ attempts: 1 }]);
  database.user.updateMany.mockResolvedValue({ count: 1 });
  database.adminUser.updateMany.mockResolvedValue({ count: 1 });
  database.ownerProfile.findUnique.mockResolvedValue({ user: { role: "OWNER", status: "ACTIVE", passwordHash } });
  database.adminUser.findUnique.mockResolvedValue({ status: "ACTIVE", passwordHash });
  database.$transaction.mockImplementation(async (fn) => fn(database));
  database.authSession.create.mockImplementation(async ({ data }) => data);
  database.authSession.updateMany.mockResolvedValue({ count: 0 });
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
    requestHeaders = new Headers({ cookie: name + "=legacy-token" });
    expect(await readSession("user")).toBeNull();
    expect(await readSession()).toBeNull();
    await expect(AccountPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("redirect /");
    await expect(updateUserProfileAction(new FormData())).rejects.toThrow("redirect /");
    const response = await openAttachment(new NextRequest("http://localhost/account/support/attachments/fixture/open"),
      { params: Promise.resolve({ id: "fixture" }) });
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!, "http://localhost").pathname).toBe("/");
    expect(database.user.findUnique).not.toHaveBeenCalled();
    expect(database.user.update).not.toHaveBeenCalled();
    expect(database.supportTicketAttachment.findFirst).not.toHaveBeenCalled();
  });

  it.each(["owner", "admin"] as const)("preserves %s authentication and generic lookup", async (role) => {
    const token = await createSession(role, "synthetic-" + role, null);
    requestHeaders = new Headers({ cookie: `cribly_${role}_session_v2=${token}` });
    const stored = database.authSession.create.mock.results.at(-1)!.value;
    database.authSession.findUnique.mockResolvedValue({ ...(await stored),
      role, subjectId: "synthetic-" + role, revokedAt: null, expiresAt: new Date(Date.now() + 60000),
    });
    expect((await readSession(role))?.subjectId).toBe("synthetic-" + role);
    expect((await readSession())?.role).toBe(role);
  });

  it("does not accept a legacy owner session", async () => {
    requestHeaders = new Headers({ cookie: "pg_finder_session=legacy-token" });
    expect(await readSession("user")).toBeNull();
    expect(await readSession("owner")).toBeNull();
    expect(await readSession()).toBeNull();
  });

  it.each(["owner", "admin"] as const)("allows successful %s login with synthetic database records", async (role) => {
    if (role === "owner") database.user.findUnique.mockResolvedValue({
      id: "user", role: "OWNER", status: "ACTIVE", passwordHash: await fixtureHash, ownerProfile: { id: "owner" },
    });
    else database.adminUser.findUnique.mockResolvedValue({
      id: "admin", status: "ACTIVE", passwordHash: await fixtureHash,
    });
    const form = new FormData();
    form.set("email", "synthetic@example.invalid");
    form.set("password", testPassword);
    const response = await (role === "owner" ? ownerLogin : adminLogin)(
      new Request("http://localhost/" + role + "/login/submit", { method: "POST", body: form, headers: { origin: "http://localhost" } }),
    );
    expect(response.status).toBe(303);
    expect(new URL(response.headers.get("location")!, "http://localhost").pathname).toBe("/" + role + "/dashboard");
    expect(response.headers.getSetCookie().some((line) => line.startsWith("cribly_" + role + "_session_v2="))).toBe(true);
  });
});
