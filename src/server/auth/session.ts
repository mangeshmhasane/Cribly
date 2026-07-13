import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type SessionRole = "user" | "owner" | "admin";

type SessionPayload = {
  role: SessionRole;
  subjectId: string;
};

const SESSION_COOKIE_NAME = "pg_finder_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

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

export async function readSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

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

export async function setSessionCookie(role: SessionRole, subjectId: string) {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, createSessionToken({ role, subjectId }), {
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    expires: new Date(0),
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
