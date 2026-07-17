import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/server/auth/session";

function getSafeRedirectPath(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next");

  if (!next || !next.startsWith("/") || next.startsWith("//")) {
    return "/";
  }

  return next;
}

async function logout(request: Request) {
  await clearSessionCookie();

  return NextResponse.redirect(new URL(getSafeRedirectPath(request), request.url));
}

export async function GET(request: Request) {
  return logout(request);
}

export async function POST(request: Request) {
  return logout(request);
}
