import { NextResponse } from "next/server";
import { verifyPassword } from "@/server/auth/password";
import { getSessionCookieUpdates } from "@/server/auth/session";
import { db } from "@/server/db";

function redirectTo(request: Request, path: string) {
  return NextResponse.redirect(new URL(path, request.url), 303);
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return redirectTo(request, "/owner/login?error=missing");
  }

  const user = await db.user.findUnique({
    where: {
      email,
    },
    include: {
      ownerProfile: true,
    },
  });

  if (
    !user ||
    user.role !== "OWNER" ||
    user.status !== "ACTIVE" ||
    !user.ownerProfile ||
    !verifyPassword(password, user.passwordHash)
  ) {
    return redirectTo(request, "/owner/login?error=invalid");
  }

  await db.user.update({
    where: {
      id: user.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });

  const response = redirectTo(request, "/owner/dashboard");

  for (const cookieUpdate of getSessionCookieUpdates("owner", user.ownerProfile.id)) {
    response.cookies.set(cookieUpdate.name, cookieUpdate.value, cookieUpdate.options);
  }

  return response;
}
