import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as adminLogin } from "@/app/(admin)/admin/login/submit/route";
import { POST as ownerLogin } from "@/app/(owner)/owner/login/submit/route";
import { GET as getLogout, POST as postLogout } from "@/app/logout/route";
import { loginAdminAction, loginOwnerAction, signupOwnerAction } from "@/features/auth/actions";
import { getCurrentAdminUser, requireAdminPermission } from "@/server/auth/current-admin";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { hashPassword } from "@/server/auth/password";
import { createSession, readSession, setSessionCookie } from "@/server/auth/session";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders, cookies: async () => cookieStore }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect " + path); } }));
vi.mock("@/server/db", () => ({ db: database }));

type Role = "owner" | "admin";
type RecordEntry = { role: Role; subjectId: string; tokenHash: string; expiresAt: Date; revokedAt: Date | null };
const records = new Map<string, RecordEntry>();
const database = vi.hoisted(() => ({
  authSession: { findUnique: vi.fn(), create: vi.fn(), updateMany: vi.fn() },
  adminUser: { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  ownerProfile: { findFirst: vi.fn(), findUnique: vi.fn() },
  user: { findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  $transaction: vi.fn(), $queryRaw: vi.fn(),
}));
let requestHeaders: Headers;
const cookieStore = { set: vi.fn() };
const password = randomUUID();
const secret = randomUUID();
const fixtureHash = hashPassword(password);
const origins = ["http://localhost:3000", "https://cribly.in", "https://www.cribly.in", "https://cribly-chi.vercel.app"];
const name = (role: Role) => `__Host-cribly_${role}_session`;

beforeEach(async () => {
  const passwordHash = await fixtureHash;
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("AUTH_SECRET", secret);
  vi.stubEnv("AUTH_COOKIE_DOMAIN", ".cribly.in");
  requestHeaders = new Headers();
  records.clear();
  database.$transaction.mockReset();
  database.$queryRaw.mockResolvedValue([{ attempts: 1 }]);
  database.user.updateMany.mockResolvedValue({ count: 1 });
  database.adminUser.updateMany.mockResolvedValue({ count: 1 });
  database.ownerProfile.findUnique.mockResolvedValue({ user: { role: "OWNER", status: "ACTIVE", passwordHash } });
  database.$transaction.mockImplementation(async (fn) => fn(database));
  database.authSession.create.mockImplementation(async ({ data }) => {
    records.set(data.tokenHash, { ...data, revokedAt: null });
    return data;
  });
  database.authSession.findUnique.mockImplementation(async ({ where }) => records.get(where.tokenHash) ?? null);
  database.authSession.updateMany.mockImplementation(async ({ where, data }) => {
    let count = 0;
    for (const hash of where.tokenHash.in) {
      const entry = records.get(hash);
      if (entry && entry.role === where.role && !entry.revokedAt) {
        entry.revokedAt = data.revokedAt;
        count++;
      }
    }
    return { count };
  });
  database.adminUser.findUnique.mockImplementation(async ({ where }) => ({
    id: where.id ?? (where.email.startsWith("second") ? "admin-B" : "admin-A"),
    status: "ACTIVE", role: "SUPER_ADMIN", passwordHash: passwordHash,
  }));
  database.ownerProfile.findFirst.mockImplementation(async ({ where }) => ({
    id: where.id, user: { role: "OWNER", status: "ACTIVE" },
  }));
  database.user.findUnique.mockImplementation(async ({ where }) => ({
    id: "fixture", role: "OWNER", status: "ACTIVE", passwordHash: passwordHash,
    ownerProfile: { id: where.email.startsWith("second") ? "owner-B" : "owner-A" },
  }));
});

async function login(origin: string, role: Role, account = "first", cookie = "") {
  const form = new FormData();
  form.set("email", account + "@example.invalid");
  form.set("password", password);
  const request = new Request(origin + "/" + role + "/login/submit", {
    method: "POST", body: form,
    headers: { origin, cookie, "x-forwarded-host": "cribly.in" },
  });
  return (role === "admin" ? adminLogin : ownerLogin)(request);
}

function cookiePair(response: Response) {
  return response.headers.getSetCookie()[0].split(";")[0];
}

function access(cookie: string) {
  requestHeaders = new Headers({ cookie });
}

function logout(origin: string, role: Role, cookie: string) {
  return postLogout(new Request(origin + "/logout?next=/" + role + "/login", {
    method: "POST", headers: { origin, cookie },
  }));
}

describe.each(origins)("server sessions at %s", (origin) => {
  it.each(["owner", "admin"] as const)("switches %s accounts and rejects replay after logout", async (role) => {
    const first = await login(origin, role);
    expect(first.status).toBe(303);
    const initial = cookiePair(first);
    const active = first.headers.getSetCookie()[0].toLowerCase();
    expect(active.startsWith(name(role).toLowerCase() + "=")).toBe(true);
    for (const attribute of ["path=/", "httponly", "secure", "samesite=lax", "max-age=604800"]) {
      expect(active).toContain(attribute);
    }
    expect(active).not.toContain("domain=");
    access(initial);
    expect((await readSession(role))?.subjectId).toBe(role + "-A");

    const second = await login(origin, role, "second", initial);
    const current = cookiePair(second);
    access(initial);
    expect(await readSession(role)).toBeNull();
    access(current);
    expect((await readSession(role))?.subjectId).toBe(role + "-B");
    const result = await logout(origin, role, current);
    expect(result.status).toBe(303);
    expect(result.headers.get("location")).toBe("/" + role + "/login");
    expect(result.headers.getSetCookie().some((line) => line.startsWith(name(role) + "=;") && line.includes("Path=/"))).toBe(true);
    access(current);
    expect(await readSession(role)).toBeNull();
  });

  it("expires both legacy scopes where the host is eligible and ignores legacy tokens", async () => {
    const response = await logout(origin, "admin", "pg_finder_session=old; cribly_admin_session=old");
    const lines = response.headers.getSetCookie();
    const legacy = lines.filter((line) => line.startsWith("pg_finder_session="));
    expect(legacy).toHaveLength(new URL(origin).hostname.endsWith("cribly.in") ? 2 : 1);
    expect(legacy.every((line) => line.includes("Path=/") && line.includes("Max-Age=0"))).toBe(true);
    access("pg_finder_session=old; cribly_admin_session=old");
    expect(await readSession("admin")).toBeNull();
  });
});

describe("revocation, authorization and compatibility", () => {
  it("keeps other portal sessions active and rejects expired or revoked records", async () => {
    const admin = cookiePair(await login(origins[1], "admin"));
    const owner = cookiePair(await login(origins[1], "owner"));
    access(admin + "; " + owner);
    expect((await readSession("admin"))?.role).toBe("admin");
    expect((await readSession("owner"))?.role).toBe("owner");
    await logout(origins[1], "admin", admin + "; " + owner);
    expect(await readSession("admin")).toBeNull();
    expect((await readSession("owner"))?.role).toBe("owner");
    for (const record of records.values()) if (record.role === "owner") record.expiresAt = new Date(0);
    expect(await readSession("owner")).toBeNull();
  });

  it("denies disabled accounts, altered owner roles and insufficient admin permission", async () => {
    const admin = cookiePair(await login(origins[1], "admin"));
    const owner = cookiePair(await login(origins[1], "owner"));
    access(admin + "; " + owner);
    database.adminUser.findUnique.mockResolvedValue({ id: "admin-A", status: "SUSPENDED" });
    database.ownerProfile.findFirst.mockResolvedValue(null);
    expect(await getCurrentAdminUser()).toBeNull();
    expect(await getCurrentOwnerProfile()).toBeNull();
    expect(database.ownerProfile.findFirst).toHaveBeenCalledWith({
      where: { id: "owner-A", user: { role: "OWNER", status: "ACTIVE" } },
    });
    database.adminUser.findUnique.mockResolvedValue({ id: "admin-A", role: "SUPPORT", status: "ACTIVE", passwordHash: await fixtureHash });
    await expect(requireAdminPermission("admin.roles.manage")).rejects.toThrow("redirect /admin/dashboard?error=permission");
  });

  it("rejects tampered, duplicate, mismatched and old-format tokens", async () => {
    const current = cookiePair(await login(origins[1], "owner"));
    access(current + "; " + name("owner") + "=" + "A".repeat(43));
    expect(await readSession("owner")).toBeNull();
    access(current.replace(name("owner"), name("admin")));
    expect(await readSession("admin")).toBeNull();
    access("cribly_owner_session=legacy; pg_finder_session=legacy");
    expect(await readSession("owner")).toBeNull();
    access(current);
    expect(await readSession("user")).toBeNull();
  });

  it("keeps the new identity when old host and domain cookies coexist", async () => {
    const current = cookiePair(await login(origins[1], "owner", "second"));
    access("cribly_owner_session=oldHost; pg_finder_session=oldHost; " + current +
      "; cribly_owner_session=oldDomain; pg_finder_session=oldDomain");
    expect((await readSession("owner"))?.subjectId).toBe("owner-B");
  });

  it("invalidates an existing session after the account password changes", async () => {
    const current = cookiePair(await login(origins[1], "admin"));
    access(current);
    expect((await readSession("admin"))?.subjectId).toBe("admin-A");
    database.adminUser.findUnique.mockResolvedValue({
      id: "admin-A", status: "ACTIVE", passwordHash: await hashPassword(randomUUID()),
    });
    expect(await readSession("admin")).toBeNull();
  });

  it("rejects GET, cross-origin POST, missing origin and unsafe destinations", async () => {
    expect(getLogout().status).toBe(405);
    for (const origin of [undefined, "https://evil.invalid", "https://www.cribly.in"]) {
      const headers = new Headers();
      if (origin) headers.set("origin", origin);
      const response = await postLogout(new Request("https://cribly.in/logout", { method: "POST", headers }));
      expect(response.status).toBe(403);
      expect(response.headers.has("set-cookie")).toBe(false);
    }
    for (const next of ["//evil.invalid", "/\\evil.invalid", "https://evil.invalid", "/other"]) {
      const url = new URL("https://cribly.in/logout");
      url.searchParams.set("next", next);
      const response = await postLogout(new Request(url, { method: "POST", headers: { origin: url.origin } }));
      expect(response.status).toBe(400);
    }
  });

  it("fails closed when the production signing secret is absent", async () => {
    vi.stubEnv("AUTH_SECRET", "");
    await expect(createSession("owner", "synthetic", null)).rejects.toThrow("AUTH_SECRET");
    expect(database.authSession.create).not.toHaveBeenCalled();
  });

  it("does not issue a cookie if session storage fails", async () => {
    database.$transaction.mockRejectedValueOnce(new Error("synthetic database failure"));
    await expect(login(origins[1], "owner")).rejects.toThrow("synthetic database failure");
    expect(database.authSession.create).not.toHaveBeenCalled();
  });

  it("does not authenticate if session lookup fails", async () => {
    const current = cookiePair(await login(origins[1], "admin"));
    access(current);
    database.authSession.findUnique.mockRejectedValueOnce(new Error("synthetic database failure"));
    await expect(readSession("admin")).rejects.toThrow("synthetic database failure");
  });

  it.each(["owner", "admin"] as const)("throttles %s route and server action logins", async (role) => {
    database.$queryRaw.mockResolvedValue([{ attempts: 11 }]);
    const response = await login(origins[1], role);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toContain("error=invalid");
    expect(database.authSession.create).not.toHaveBeenCalled();
    const form = new FormData();
    form.set("email", "first@example.invalid");
    form.set("password", password);
    const action = role === "admin" ? loginAdminAction : loginOwnerAction;
    expect((await action({}, form)).message).toContain("Invalid");
    expect(cookieStore.set).not.toHaveBeenCalled();
  });

  it("uses host-only, non-secure cookies in local development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await setSessionCookie("owner", "synthetic");
    const [cookieName, , options] = cookieStore.set.mock.calls[0];
    expect(cookieName).toBe("cribly_owner_session_v2");
    expect(options).toMatchObject({ httpOnly: true, secure: false, sameSite: "lax", path: "/" });
    expect(options).not.toHaveProperty("domain");
  });

  it.each(["admin", "owner"] as const)("server action %s login creates a session", async (role) => {
    const form = new FormData();
    form.set("email", "first@example.invalid");
    form.set("password", password);
    const action = role === "admin" ? loginAdminAction : loginOwnerAction;
    await expect(action({}, form)).rejects.toThrow("redirect /" + role + "/dashboard");
    expect(cookieStore.set).toHaveBeenCalledOnce();
  });

  it("owner signup uses the same session mechanism", async () => {
    database.user.findFirst.mockResolvedValue(null);
    database.user.create.mockResolvedValue({ ownerProfile: { id: "owner-new" } });
    const form = new FormData();
    for (const [key, value] of Object.entries({
      name: "Example Name", businessName: "Example Stays", email: "new@example.invalid",
      phone: "9000000000", password, confirmPassword: password, acceptPolicies: "true",
    })) form.set(key, value);
    await expect(signupOwnerAction({}, form)).rejects.toThrow("redirect /owner/dashboard");
    expect(cookieStore.set).toHaveBeenCalledOnce();
  });
});
