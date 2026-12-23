import { createHash, createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { authenticate } from "@/server/auth/credentials";
import { hashPassword } from "@/server/auth/password";
import { createSession, readSession, revokeSessionCookies } from "@/server/auth/session";
import { resetPortalPasswordAction } from "@/features/admin/roles/actions";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders, cookies: async () => ({}) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/auth/current-admin", () => ({ requireAdminPermission: async () => actor }));

let requestHeaders = new Headers();
let actor: { id: string; email: string; role: string };
const enabled = process.env.CRIBLY_SECURE_SESSION_QA === "yes";
const qa = describe.skipIf(!enabled);
const db = new PrismaClient();
const syntheticPassword = randomUUID();
const suffix = randomUUID();
let adminId = "", secondAdminId = "", ownerId = "", ownerUserId = "", adminEmail = "", ownerEmail = "", storedHash = "";

function useCookie(role: "owner" | "admin", token: string) {
  requestHeaders = new Headers({ cookie: `cribly_${role}_session_v2=${token}` });
}

qa("isolated PostgreSQL secure sessions", () => {
  beforeAll(async () => {
    const target = new URL(process.env.DATABASE_URL ?? "");
    const schema = target.searchParams.get("schema") ?? "public";
    if (target.hostname !== "127.0.0.1" || target.pathname !== "/cribly_secure_session_qa" ||
        target.username !== "cribly_qa_local" || !target.port || target.password ||
        (schema !== "public" && !/^qa_auth_acl_[a-f0-9]{32}$/.test(schema))) {
      throw new Error("Unsafe PostgreSQL QA target");
    }
    const identity = await db.$queryRaw<Array<{ valid: boolean }>>`
      SELECT current_database() = 'cribly_secure_session_qa'
       AND current_user = 'cribly_qa_local'
       AND inet_server_addr() = '127.0.0.1'::inet AND current_schema() = ${schema}
       AND inet_server_port() = ${Number(target.port)} AS valid`;
    if (!identity[0]?.valid) throw new Error("PostgreSQL QA identity mismatch");
    const triggers = await db.$queryRaw<Array<{ count: bigint }>>`
      SELECT count(*)::bigint AS count FROM pg_trigger t
      JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE NOT t.tgisinternal AND n.nspname=current_schema()`;
    if (triggers[0].count !== BigInt(0)) throw new Error("Unexpected QA database triggers");
    process.env.AUTH_SECRET = randomUUID();
    storedHash = await hashPassword(syntheticPassword);
    adminEmail = `admin-${suffix}@example.invalid`;
    const admin = await db.adminUser.create({ data: { email: adminEmail, passwordHash: storedHash, role: "SUPER_ADMIN" } });
    actor = { id: admin.id, email: adminEmail, role: "SUPER_ADMIN" };
    const secondAdmin = await db.adminUser.create({ data: { email: `admin2-${suffix}@example.invalid`, passwordHash: storedHash, role: "ADMIN" } });
    ownerEmail = `owner-${suffix}@example.invalid`;
    const owner = await db.user.create({ data: {
      email: ownerEmail, role: "OWNER", passwordHash: storedHash,
      ownerProfile: { create: { displayName: "Synthetic owner" } },
    }, include: { ownerProfile: true } });
    adminId = admin.id;
    secondAdminId = secondAdmin.id;
    ownerId = owner.ownerProfile!.id;
    ownerUserId = owner.id;
  });

  afterAll(async () => { await db.$disconnect(); });

  it("authenticates synthetic accounts and creates role-isolated records", async () => {
    expect((await authenticate("admin", adminEmail, syntheticPassword))?.subjectId).toBe(adminId);
    expect((await authenticate("owner", ownerEmail, syntheticPassword))?.subjectId).toBe(ownerId);
    const admin = await createSession("admin", adminId, null, storedHash);
    const owner = await createSession("owner", ownerId, null, storedHash);
    useCookie("admin", admin);
    expect((await readSession("admin"))?.subjectId).toBe(adminId);
    expect(await readSession("owner")).toBeNull();
    useCookie("owner", owner);
    expect((await readSession("owner"))?.subjectId).toBe(ownerId);
  });

  it("revokes previous tokens on concurrent switching and rejects logout replay", async () => {
    const old = await createSession("admin", adminId, null, storedHash);
    const oldCookie = `cribly_admin_session_v2=${old}`;
    const [first, second] = await Promise.all([
      createSession("admin", secondAdminId, oldCookie, storedHash),
      createSession("admin", adminId, oldCookie, storedHash),
    ]);
    useCookie("admin", old);
    expect(await readSession("admin")).toBeNull();
    useCookie("admin", first);
    expect((await readSession("admin"))?.subjectId).toBe(secondAdminId);
    const response = new Response();
    await revokeSessionCookies(response, new Request("http://localhost/logout", { headers: {
      host: "localhost", cookie: `cribly_admin_session_v2=${first}`,
    } }), "admin");
    expect(await readSession("admin")).toBeNull();
    useCookie("admin", second);
    expect((await readSession("admin"))?.subjectId).toBe(adminId);
  });

  it("requires reauthentication, records an audit event and revokes sessions for a controlled reset", async () => {
    const old = await createSession("owner", ownerId, null, storedHash);
    const otherDevice = await createSession("owner", ownerId, null, storedHash);
    const replacement = randomUUID();
    const form = new FormData();
    for (const [key, value] of Object.entries({
      role: "owner", email: ownerEmail, password: replacement, confirmPassword: replacement,
      actorPassword: syntheticPassword, ticket: "synthetic-ticket-123",
    })) form.set(key, value);
    form.set("actorPassword", randomUUID());
    await resetPortalPasswordAction(form);
    useCookie("owner", old);
    expect((await readSession("owner"))?.subjectId).toBe(ownerId);
    form.set("actorPassword", syntheticPassword);
    await db.adminUser.update({ where: { id: adminId }, data: { role: "ADMIN" } });
    await resetPortalPasswordAction(form);
    expect((await readSession("owner"))?.subjectId).toBe(ownerId);
    await db.adminUser.update({ where: { id: adminId }, data: { role: "SUPER_ADMIN" } });
    await resetPortalPasswordAction(form);
    expect(await readSession("owner")).toBeNull();
    useCookie("owner", otherDevice);
    expect(await readSession("owner")).toBeNull();
    expect(await db.authSession.count({ where: { role: "owner", subjectId: ownerId, revokedAt: null } })).toBe(0);
    expect((await authenticate("owner", ownerEmail, replacement))?.subjectId).toBe(ownerId);
    const count = await db.auditLog.count({ where: { action: "PORTAL_PASSWORD_RESET", entityId: ownerId } });
    expect(count).toBe(1);
    await db.user.update({ where: { id: ownerUserId }, data: { passwordHash: storedHash } });
    const adminSession = await createSession("admin", secondAdminId, null, storedHash);
    form.set("role", "admin");
    form.set("email", `admin2-${suffix}@example.invalid`);
    await resetPortalPasswordAction(form);
    useCookie("admin", adminSession);
    expect(await readSession("admin")).toBeNull();
    expect((await authenticate("admin", `admin2-${suffix}@example.invalid`, replacement))?.subjectId).toBe(secondAdminId);
  });

  it("rejects expired sessions, disabled accounts, old cookies and password-change replay", async () => {
    const token = await createSession("owner", ownerId, null, storedHash);
    useCookie("owner", token);
    await db.user.update({ where: { id: ownerUserId }, data: { status: "SUSPENDED" } });
    expect(await readSession("owner")).toBeNull();
    await db.user.update({ where: { id: ownerUserId }, data: { status: "ACTIVE" } });
    await db.authSession.updateMany({ where: { role: "owner", subjectId: ownerId }, data: { expiresAt: new Date(0) } });
    expect(await readSession("owner")).toBeNull();
    const fresh = await createSession("owner", ownerId, null, storedHash);
    useCookie("owner", fresh);
    await db.user.update({ where: { id: ownerUserId }, data: { passwordHash: await hashPassword(randomUUID()) } });
    expect(await readSession("owner")).toBeNull();
    requestHeaders = new Headers({ cookie: "pg_finder_session=legacy; cribly_owner_session=legacy" });
    expect(await readSession("owner")).toBeNull();
  });

  it("does not revoke an existing session when creation fails", async () => {
    const prior = await createSession("admin", adminId, null, storedHash);
    await expect(createSession("admin", "missing-synthetic-account", `cribly_admin_session_v2=${prior}`))
      .rejects.toThrow("Session account is unavailable");
    useCookie("admin", prior);
    expect((await readSession("admin"))?.subjectId).toBe(adminId);
    await expect(db.$transaction(async tx => {
      await tx.authSession.updateMany({ where: { role: "admin", subjectId: adminId }, data: { revokedAt: new Date() } });
      throw new Error("synthetic rollback");
    })).rejects.toThrow("synthetic rollback");
    expect((await readSession("admin"))?.subjectId).toBe(adminId);
  });

  it("upgrades a strong legacy credential and enforces persistent login throttling", async () => {
    const password = randomUUID();
    const legacyHash = createHash("sha256").update("pg-finder-dev-salt:" + password).digest("hex");
    const email = `legacy-${suffix}@example.invalid`;
    await db.adminUser.create({ data: { email, passwordHash: legacyHash, role: "ADMIN" } });
    expect(await authenticate("admin", email, password)).not.toBeNull();
    const updated = await db.adminUser.findUniqueOrThrow({ where: { email } });
    expect(updated.passwordHash.startsWith("scrypt-v1$")).toBe(true);
    const limitedEmail = `limited-${suffix}@example.invalid`;
    await db.adminUser.create({ data: { email: limitedEmail, passwordHash: storedHash, role: "ADMIN" } });
    for (let i = 0; i < 10; i++) expect(await authenticate("admin", limitedEmail, randomUUID())).toBeNull();
    expect(await authenticate("admin", limitedEmail, syntheticPassword)).toBeNull();
  }, 30000);

  it("counts simultaneous attempts atomically", async () => {
    const email = `parallel-${suffix}@example.invalid`;
    await Promise.all(Array.from({ length: 12 }, () => authenticate("owner", email, syntheticPassword)));
    const key = createHmac("sha256", process.env.AUTH_SECRET!)
      .update("login-rate:owner:").update(email).digest("hex");
    const entry = await db.authLoginAttempt.findUniqueOrThrow({ where: { key } });
    expect(entry.attempts).toBe(11);
  });
});
