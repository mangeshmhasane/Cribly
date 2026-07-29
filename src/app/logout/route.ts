import { NextResponse } from "next/server";
import { clearSessionCookie, type SessionRole } from "@/server/auth/session";

function getSafeRedirectPath(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next");

  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/";
  }

  return next;
}

async function logout(request: Request) {
  const nextPath = getSafeRedirectPath(request);
  const role: SessionRole = nextPath.startsWith("/admin")
    ? "admin"
    : nextPath.startsWith("/owner")
      ? "owner"
      : "user";

  await clearSessionCookie(role);

  return NextResponse.redirect(new URL(nextPath, request.url));
}

export async function GET(request: Request) {
  return logout(request);
}

export async function POST(request: Request) {
  return logout(request);
}
