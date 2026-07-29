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
    return redirectTo(request, "/admin/login?error=missing");
  }

  const admin = await db.adminUser.findUnique({
    where: {
      email,
    },
  });

  if (
    !admin ||
    admin.status !== "ACTIVE" ||
    !verifyPassword(password, admin.passwordHash)
  ) {
    return redirectTo(request, "/admin/login?error=invalid");
  }

  await db.adminUser.update({
    where: {
      id: admin.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });

  const response = redirectTo(request, "/admin/dashboard");

  for (const cookieUpdate of getSessionCookieUpdates("admin", admin.id)) {
    response.cookies.set(cookieUpdate.name, cookieUpdate.value, cookieUpdate.options);
  }

  return response;
}
