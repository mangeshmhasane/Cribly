import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type SessionRole = "user" | "owner" | "admin";

type SessionPayload = {
  role: SessionRole;
  subjectId: string;
};

const SESSION_COOKIE_NAME = "pg_finder_session";
const ROLE_SESSION_COOKIE_NAMES: Record<SessionRole, string> = {
  user: "cribly_user_session",
  owner: "cribly_owner_session",
  admin: "cribly_admin_session",
};
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

type SessionCookieOptions = {
  domain?: string;
  expires?: Date;
  httpOnly: true;
  maxAge: number;
  path: "/";
  sameSite: "lax";
  secure: boolean;
};

function getSecret() {
  return process.env.AUTH_SECRET || "pg-finder-local-dev-secret";
}

function encode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function decode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value: string) {
  return createHmac("sha256", getSecret()).update(value).digest("base64url");
}

function isValidSignature(value: string, signature: string) {
  const expected = sign(value);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);

  return (
    expectedBuffer.length === actualBuffer.length &&
    timingSafeEqual(expectedBuffer, actualBuffer)
  );
}

export function createSessionToken(payload: SessionPayload) {
  const value = encode(JSON.stringify(payload));

  return `${value}.${sign(value)}`;
}

function getActiveCookieOptions(): SessionCookieOptions {
  return {
    domain: getAuthCookieDomain(),
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  };
}

function getClearedCookieOptions(): SessionCookieOptions {
  return {
    domain: getAuthCookieDomain(),
    expires: new Date(0),
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  };
}

function withoutDomain(options: SessionCookieOptions): SessionCookieOptions {
  const rest = { ...options };
  delete rest.domain;

  return rest;
}

function getAuthCookieDomain() {
  return process.env.AUTH_COOKIE_DOMAIN || (process.env.NODE_ENV === "production" ? ".cribly.in" : undefined);
}

export function getSessionCookieUpdates(role: SessionRole, subjectId: string) {
  const token = createSessionToken({ role, subjectId });
  const options = getActiveCookieOptions();

  return [
    {
      name: ROLE_SESSION_COOKIE_NAMES[role],
      value: token,
      options,
    },
    {
      name: SESSION_COOKIE_NAME,
      value: token,
      options,
    },
  ];
}

export function getClearedSessionCookieUpdates(role?: SessionRole) {
  const cookieNames = role
    ? [ROLE_SESSION_COOKIE_NAMES[role], SESSION_COOKIE_NAME]
    : [SESSION_COOKIE_NAME, ...Object.values(ROLE_SESSION_COOKIE_NAMES)];
  const options = getClearedCookieOptions();

  return cookieNames.map((name) => ({
    name,
    value: "",
    options,
  }));
}

function parseSessionToken(token: string | undefined): SessionPayload | null {
  if (!token) {
    return null;
  }

  const [value, signature] = token.split(".");

  if (!value || !signature || !isValidSignature(value, signature)) {
    return null;
  }

  try {
    const payload = JSON.parse(decode(value)) as SessionPayload;

    if (!["user", "owner", "admin"].includes(payload.role) || !payload.subjectId) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function readSession(role?: SessionRole): Promise<SessionPayload | null> {
  if (role === "user") return null;

  const cookieStore = await cookies();

  if (role) {
    const roleSessions = cookieStore
      .getAll(ROLE_SESSION_COOKIE_NAMES[role])
      .map((cookie) => parseSessionToken(cookie.value));
    const roleSession = roleSessions.find((session) => session?.role === role);

    if (roleSession?.role === role) {
      return roleSession;
    }

    const legacySessions = cookieStore
      .getAll(SESSION_COOKIE_NAME)
      .map((cookie) => parseSessionToken(cookie.value));
    const legacySession = legacySessions.find((session) => session?.role === role);

    return legacySession?.role === role ? legacySession : null;
  }

  for (const sessionRole of ["admin", "owner"] as const) {
    const session = cookieStore
      .getAll(ROLE_SESSION_COOKIE_NAMES[sessionRole])
      .map((cookie) => parseSessionToken(cookie.value))
      .find((payload) => payload?.role === sessionRole);

    if (session?.role === sessionRole) {
      return session;
    }
  }

  return (
    cookieStore
      .getAll(SESSION_COOKIE_NAME)
      .map((cookie) => parseSessionToken(cookie.value))
      .find((session) => session && session.role !== "user") ?? null
  );
}

export async function setSessionCookie(role: SessionRole, subjectId: string) {
  const cookieStore = await cookies();

  for (const cookieUpdate of getSessionCookieUpdates(role, subjectId)) {
    cookieStore.set(cookieUpdate.name, cookieUpdate.value, cookieUpdate.options);
  }
}

function clearCookie(cookieStore: Awaited<ReturnType<typeof cookies>>, name: string) {
  const options = getClearedCookieOptions();

  cookieStore.set(name, "", options);

  if (options.domain) {
    cookieStore.set(name, "", withoutDomain(options));
  }
}

export async function clearSessionCookie(role?: SessionRole) {
  const cookieStore = await cookies();

  if (role) {
    clearCookie(cookieStore, ROLE_SESSION_COOKIE_NAMES[role]);
    clearCookie(cookieStore, SESSION_COOKIE_NAME);
    return;
  }

  clearCookie(cookieStore, SESSION_COOKIE_NAME);

  for (const cookieName of Object.values(ROLE_SESSION_COOKIE_NAMES)) {
    clearCookie(cookieStore, cookieName);
  }
}
