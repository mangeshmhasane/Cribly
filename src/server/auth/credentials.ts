import "server-only";
import { createHmac } from "node:crypto";
import { db } from "@/server/db";
import { hashPassword, needsPasswordUpgrade, verifyPassword } from "./password";

type Portal = "owner" | "admin";
type Login = { subjectId: string; passwordHash: string };
const LIMIT = 10;

async function allowAttempt(role: Portal, email: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET is required in production");
  const key = createHmac("sha256", secret || "pg-finder-local-dev-secret")
    .update("login-rate:").update(role).update(":").update(email).digest("hex");
  const rows = await db.$queryRaw<Array<{ attempts: number }>>`
    INSERT INTO "auth_login_attempts" ("key", "windowStart", "attempts")
    VALUES (${key}, CURRENT_TIMESTAMP, 1)
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE
        WHEN "auth_login_attempts"."windowStart" <= CURRENT_TIMESTAMP - INTERVAL '15 minutes' THEN 1
        ELSE LEAST("auth_login_attempts"."attempts" + 1, ${LIMIT + 1}) END,
      "windowStart" = CASE
        WHEN "auth_login_attempts"."windowStart" <= CURRENT_TIMESTAMP - INTERVAL '15 minutes' THEN CURRENT_TIMESTAMP
        ELSE "auth_login_attempts"."windowStart" END
    RETURNING "attempts"`;
  return rows[0]?.attempts <= LIMIT;
}

export async function authenticate(role: Portal, email: string, password: string): Promise<Login | null> {
  if (!email || email.length > 254 || !password || Buffer.byteLength(password, "utf8") > 320) return null;
  if (!(await allowAttempt(role, email))) return null;
  if (role === "admin") {
    const admin = await db.adminUser.findUnique({ where: { email } });
    if (!admin || admin.status !== "ACTIVE" || !(await verifyPassword(password, admin.passwordHash))) return null;
    let passwordHash = admin.passwordHash;
    if (needsPasswordUpgrade(passwordHash)) {
      const upgraded = await hashPassword(password);
      const result = await db.adminUser.updateMany({
        where: { id: admin.id, passwordHash, status: "ACTIVE" }, data: { passwordHash: upgraded },
      });
      if (result.count !== 1) return null;
      passwordHash = upgraded;
    }
    const current = await db.adminUser.updateMany({
      where: { id: admin.id, passwordHash, status: "ACTIVE" }, data: { lastLoginAt: new Date() },
    });
    return current.count === 1 ? { subjectId: admin.id, passwordHash } : null;
  }
  const user = await db.user.findUnique({ where: { email }, include: { ownerProfile: true } });
  if (!user || user.role !== "OWNER" || user.status !== "ACTIVE" || !user.ownerProfile ||
      !(await verifyPassword(password, user.passwordHash))) return null;
  let passwordHash = user.passwordHash!;
  if (needsPasswordUpgrade(passwordHash)) {
    const upgraded = await hashPassword(password);
    const result = await db.user.updateMany({
      where: { id: user.id, passwordHash, role: "OWNER", status: "ACTIVE" }, data: { passwordHash: upgraded },
    });
    if (result.count !== 1) return null;
    passwordHash = upgraded;
  }
  const current = await db.user.updateMany({
    where: { id: user.id, passwordHash, role: "OWNER", status: "ACTIVE" }, data: { lastLoginAt: new Date() },
  });
  return current.count === 1 ? { subjectId: user.ownerProfile.id, passwordHash } : null;
}
