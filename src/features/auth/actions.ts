"use server";

import { redirect } from "next/navigation";
import { verifyPassword } from "@/server/auth/password";
import { setSessionCookie } from "@/server/auth/session";
import { db } from "@/server/db";

export type AuthFormState = {
  message?: string;
};

function getCredentials(formData: FormData) {
  return {
    email: String(formData.get("email") || "").trim().toLowerCase(),
    password: String(formData.get("password") || ""),
  };
}

export async function loginOwnerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = getCredentials(formData);

  if (!email || !password) {
    return { message: "Enter email and password." };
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
    return { message: "Invalid owner email or password." };
  }

  await db.user.update({
    where: {
      id: user.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });
  await setSessionCookie("owner", user.ownerProfile.id);

  redirect("/owner/dashboard");
}

export async function loginAdminAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const { email, password } = getCredentials(formData);

  if (!email || !password) {
    return { message: "Enter email and password." };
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
    return { message: "Invalid admin email or password." };
  }

  await db.adminUser.update({
    where: {
      id: admin.id,
    },
    data: {
      lastLoginAt: new Date(),
    },
  });
  await setSessionCookie("admin", admin.id);

  redirect("/admin/dashboard");
}
