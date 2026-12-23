"use server";

import { redirect } from "next/navigation";
import { hashPassword } from "@/server/auth/password";
import { authenticate } from "@/server/auth/credentials";
import { setSessionCookie } from "@/server/auth/session";
import { db } from "@/server/db";
import { ownerSignupSchema } from "./owner-signup-validation";

export type AuthFormState = {
  message?: string;
  fieldErrors?: Record<string, string | undefined>;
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

  const login = await authenticate("owner", email, password);
  if (!login) return { message: "Invalid owner email or password." };
  await setSessionCookie("owner", login.subjectId, login.passwordHash);

  redirect("/owner/dashboard");
}

export async function signupOwnerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = ownerSignupSchema.safeParse({
    name: String(formData.get("name") || ""),
    businessName: String(formData.get("businessName") || ""),
    email: String(formData.get("email") || ""),
    phone: String(formData.get("phone") || ""),
    password: String(formData.get("password") || ""),
    confirmPassword: String(formData.get("confirmPassword") || ""),
    acceptPolicies: String(formData.get("acceptPolicies") || ""),
  });

  if (!parsed.success) {
    const fields = parsed.error.flatten().fieldErrors;

    return {
      message: "Please check the form and try again.",
      fieldErrors: Object.fromEntries(
        Object.entries(fields).map(([key, value]) => [
          key,
          Array.isArray(value) ? value[0] : undefined,
        ]),
      ),
    };
  }

  const existingUser = await db.user.findFirst({
    where: {
      OR: [
        {
          email: parsed.data.email,
        },
        {
          phone: parsed.data.phone,
        },
      ],
    },
    select: {
      email: true,
      phone: true,
    },
  });

  if (existingUser) {
    return {
      message:
        existingUser.email === parsed.data.email
          ? "An account already exists with this email."
          : "An account already exists with this mobile number.",
    };
  }

  const owner = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash: await hashPassword(parsed.data.password),
      role: "OWNER",
      status: "ACTIVE",
      ownerProfile: {
        create: {
          displayName: parsed.data.name,
          businessName: parsed.data.businessName,
          contactName: parsed.data.name,
          contactPhone: parsed.data.phone,
          contactEmail: parsed.data.email,
          verificationStatus: "PENDING",
        },
      },
    },
    include: {
      ownerProfile: true,
    },
  });

  if (!owner.ownerProfile) {
    return {
      message: "Unable to create owner profile. Please try again.",
    };
  }

  await setSessionCookie("owner", owner.ownerProfile.id);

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

  const login = await authenticate("admin", email, password);
  if (!login) return { message: "Invalid admin email or password." };
  await setSessionCookie("admin", login.subjectId, login.passwordHash);

  redirect("/admin/dashboard");
}
