import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { authenticate } from "@/server/auth/credentials";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, readSession } from "@/server/auth/session";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => requestHeaders }));

const enabled = process.env.CRIBLY_BREAKGLASS_QA === "yes";
const qa = describe.skipIf(!enabled);
const db = new PrismaClient();
let requestHeaders = new Headers();
const fixturePassword = randomUUID();
const replacementPassword = randomUUID();
const fixtureId = randomUUID();
let targetId = "", targetEmail = "", originalSession = "";

// Rehearsal only: not an operator tool and deliberately restricted to the QA schema.
async function rehearseRecovery(simulateAuditFailure: boolean) {
  const replacement = await hashPassword(replacementPassword);
  return db.$transaction(async (tx) => {
    const target = await tx.adminUser.findUniqueOrThrow({ where: { id: targetId } });
    if (target.role !== "SUPER_ADMIN" || target.status !== "ACTIVE") throw new Error("Unexpected target state");
    const changed = await tx.adminUser.updateMany({
      where: { id: target.id, role: "SUPER_ADMIN", status: "ACTIVE", passwordHash: target.passwordHash },
      data: { passwordHash: replacement },
    });
    if (changed.count !== 1) throw new Error("Target changed concurrently");
    await tx.authSession.updateMany({
      where: { role: "admin", subjectId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await tx.auditLog.create({ data: {
      actorType: "SYSTEM", actorId: "synthetic-operator",
      adminUserId: simulateAuditFailure ? "synthetic-nonexistent-actor" : null,
      action: "BREAK_GLASS_ADMIN_CREDENTIAL_RESET", entityType: "AdminUser", entityId: target.id,
      metadata: { ticket: "synthetic-ticket", approver: "synthetic-approver" },
    } });
  });
}

qa("break-glass recovery against an isolated PostgreSQL schema", () => {
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? "");
    const schema = process.env.CRIBLY_BREAKGLASS_SCHEMA ?? "";
    if (url.hostname !== "127.0.0.1" || url.pathname !== "/cribly_secure_session_qa" ||
        url.username !== "cribly_qa_local" || url.password || !url.port ||
        !/^qa_breakglass_[a-f0-9]{32}$/.test(schema) ||
        url.searchParams.get("schema") !== schema) throw new Error("Unsafe QA target");
    const identity = await db.$queryRaw<Array<{ valid: boolean }>>`
      SELECT current_database()='cribly_secure_session_qa' AND current_user='cribly_qa_local'
        AND current_schema()=${schema} AND inet_server_addr()='127.0.0.1'::inet
        AND inet_server_port()=${Number(url.port)} AS valid`;
    if (!identity[0]?.valid) throw new Error("QA database identity mismatch");
    const hooks = await db.$queryRaw<Array<{ count: bigint }>>`
      SELECT (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid
        JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE NOT t.tgisinternal AND n.nspname=current_schema())
      + (SELECT count(*) FROM pg_rules WHERE schemaname=current_schema()) AS count`;
    if (hooks[0].count !== BigInt(0)) throw new Error("Unexpected QA triggers or rules");
    if (await db.adminUser.count() !== 0) throw new Error("Rehearsal schema is not empty");
    process.env.AUTH_SECRET = randomUUID();
    const hash = await hashPassword(fixturePassword);
    targetEmail = `recovery-${fixtureId}@example.invalid`;
    const target = await db.adminUser.create({ data: { email: targetEmail, role: "SUPER_ADMIN", passwordHash: hash } });
    const second = await db.adminUser.create({ data: {
      email: `locked-${fixtureId}@example.invalid`, role: "SUPER_ADMIN", passwordHash: await hashPassword(randomUUID()),
    } });
    targetId = target.id;
    originalSession = await createSession("admin", target.id, null, hash);
    await db.adminUser.updateMany({
      where: { id: { in: [target.id, second.id] } },
      data: { passwordHash: "dev-only-placeholder-password-hash" },
    });
  });

  afterAll(async () => { await db.$disconnect(); });

  it("confirms every super administrator is unable to authenticate", async () => {
    const all = await db.adminUser.findMany({ where: { role: "SUPER_ADMIN" } });
    expect(all).toHaveLength(2);
    for (const account of all) {
      expect(await verifyPassword(fixturePassword, account.passwordHash)).toBe(false);
      expect(await authenticate("admin", account.email, fixturePassword)).toBeNull();
    }
    requestHeaders = new Headers({ cookie: `cribly_admin_session_v2=${originalSession}` });
    expect(await readSession("admin")).toBeNull();
  });

  it("rolls back credential and revocation changes if the audit write fails", async () => {
    await expect(rehearseRecovery(true)).rejects.toThrow();
    expect(await authenticate("admin", targetEmail, replacementPassword)).toBeNull();
    const pending = await db.authSession.count({ where: { role: "admin", subjectId: targetId, revokedAt: null } });
    expect(pending).toBe(1);
    expect(await db.auditLog.count({ where: { action: "BREAK_GLASS_ADMIN_CREDENTIAL_RESET", entityId: targetId } })).toBe(0);
  });

  it("recovers exactly one account, revokes its old session and persists the audit event", async () => {
    await rehearseRecovery(false);
    expect((await authenticate("admin", targetEmail, replacementPassword))?.subjectId).toBe(targetId);
    expect(await readSession("admin")).toBeNull();
    expect(await db.authSession.count({ where: { role: "admin", subjectId: targetId, revokedAt: null } })).toBe(0);
    const audit = await db.auditLog.findMany({ where: { action: "BREAK_GLASS_ADMIN_CREDENTIAL_RESET", entityId: targetId } });
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit[0].metadata).includes(replacementPassword)).toBe(false);
    const other = await db.adminUser.findFirstOrThrow({ where: { role: "SUPER_ADMIN", id: { not: targetId } } });
    expect(await verifyPassword(fixturePassword, other.passwordHash)).toBe(false);
  });
});
