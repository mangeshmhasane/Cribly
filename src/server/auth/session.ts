import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "@/server/db";

export type SessionRole = "user" | "owner" | "admin";
type PortalRole = Exclude<SessionRole, "user">;
type SessionPayload = { role: SessionRole; subjectId: string };

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const LEGACY_NAMES = {
  user: "cribly_user_session",
  owner: "cribly_owner_session",
  admin: "cribly_admin_session",
} as const;

function cookieName(role: PortalRole) {
  return process.env.NODE_ENV === "production"
    ? `__Host-cribly_${role}_session`
    : `cribly_${role}_session_v2`;
}

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required in production");
  }
  return value || "pg-finder-local-dev-secret";
}

function tokenHash(token: string) {
  return createHmac("sha256", secret()).update(token).digest("hex");
}

function credentialTag(passwordHash: string) {
  return createHmac("sha256", secret()).update("credential:").update(passwordHash).digest("hex");
}

function tokensForRole(cookieHeader: string | null, role: PortalRole) {
  const prefix = cookieName(role) + "=";
  return (cookieHeader ?? "").split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(prefix))
    .map((part) => part.slice(prefix.length))
    .filter((token) => /^[A-Za-z0-9_-]{43}$/.test(token))
    .slice(0, 20);
}

export async function createSession(role: PortalRole, subjectId: string, cookieHeader: string | null, expectedPasswordHash?: string) {
  // Check configuration before changing session state.
  secret();
  const token = randomBytes(32).toString("base64url");
  const oldHashes = tokensForRole(cookieHeader, role).map(tokenHash);
  const now = new Date();
  await db.$transaction(async (tx) => {
    const credential = role === "admin"
      ? await tx.adminUser.findUnique({ where: { id: subjectId }, select: { passwordHash: true, status: true } })
      : (await tx.ownerProfile.findUnique({
        where: { id: subjectId },
        select: { user: { select: { passwordHash: true, status: true, role: true } } },
      }))?.user;
    if (!credential || credential.status !== "ACTIVE" ||
        (role === "owner" && (!("role" in credential) || credential.role !== "OWNER")) || !credential.passwordHash ||
        (expectedPasswordHash !== undefined && credential.passwordHash !== expectedPasswordHash)) {
      throw new Error("Session account is unavailable");
    }
    if (oldHashes.length) {
      await tx.authSession.updateMany({
        where: { role, tokenHash: { in: oldHashes }, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    await tx.authSession.create({
      data: {
        role,
        subjectId,
        tokenHash: tokenHash(token),
        credentialTag: credentialTag(credential.passwordHash),
        expiresAt: new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000),
      },
    });
  });
  return token;
}

export function setSessionOnResponse(response: Response, role: PortalRole, token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie",
    `${cookieName(role)}=${token}; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${secure}`);
}

export async function setSessionCookie(role: PortalRole, subjectId: string, expectedPasswordHash?: string) {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const token = await createSession(role, subjectId, requestHeaders.get("cookie"), expectedPasswordHash);
  cookieStore.set(cookieName(role), token, {
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function readSession(role?: SessionRole): Promise<SessionPayload | null> {
  if (role === "user") return null;
  const requestHeaders = await headers();
  const roles: PortalRole[] = role ? [role] : ["admin", "owner"];
  for (const sessionRole of roles) {
    const tokens = tokensForRole(requestHeaders.get("cookie"), sessionRole);
    // Ambiguous duplicate credentials fail closed.
    if (new Set(tokens).size > 1) return null;
    if (!tokens.length) continue;
    const session = await db.authSession.findUnique({
      where: { tokenHash: tokenHash(tokens[0]) },
    });
    if (session && session.role === sessionRole && !session.revokedAt &&
        session.expiresAt.getTime() > Date.now() && session.credentialTag) {
      const credential = sessionRole === "admin"
        ? await db.adminUser.findUnique({ where: { id: session.subjectId }, select: { passwordHash: true, status: true } })
        : (await db.ownerProfile.findUnique({
          where: { id: session.subjectId },
          select: { user: { select: { passwordHash: true, status: true, role: true } } },
        }))?.user;
      if (!credential || credential.status !== "ACTIVE" ||
          (sessionRole === "owner" && (!("role" in credential) || credential.role !== "OWNER")) || !credential.passwordHash ||
          credentialTag(credential.passwordHash) !== session.credentialTag) return null;
      return { role: sessionRole, subjectId: session.subjectId };
    }
  }
  return null;
}

function allowedLegacyDomain(host: string | null) {
  const hostname = host?.toLowerCase().match(/^([a-z0-9.-]+)(?::[0-9]+)?$/)?.[1];
  const configured = (process.env.AUTH_COOKIE_DOMAIN ||
    (process.env.NODE_ENV === "production" ? ".cribly.in" : "")).toLowerCase().replace(/^\./, "");
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*cribly\.in$/.test(configured)) return undefined;
  return hostname === configured || hostname?.endsWith(`.${configured}`) ? configured : undefined;
}

export async function revokeSessionCookies(response: Response, request: Request, role: SessionRole) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  if (role !== "user") {
    const hashes = tokensForRole(request.headers.get("cookie"), role).map(tokenHash);
    if (hashes.length) {
      await db.authSession.updateMany({
        where: { role, tokenHash: { in: hashes }, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    response.headers.append("Set-Cookie",
      `${cookieName(role)}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure}`);
  }
  const host = request.headers.get("host") ?? new URL(request.url).host;
  const domain = allowedLegacyDomain(host);
  for (const name of [LEGACY_NAMES[role], "pg_finder_session"]) {
    const expired = `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax${secure}`;
    response.headers.append("Set-Cookie", expired);
    if (domain) response.headers.append("Set-Cookie", `${expired}; Domain=${domain}`);
  }
}
