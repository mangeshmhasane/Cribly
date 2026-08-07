"use server";

import { revalidatePath } from "next/cache";
import { clearSessionCookie, setSessionCookie } from "@/server/auth/session";
import { db } from "@/server/db";
import {
  completeUserProfileSchema,
  DEV_USER_OTP,
  requestOtpSchema,
  verifyOtpSchema,
} from "./validation";

export type UserOtpAuthState = {
  step: "mobile" | "otp" | "profile" | "authenticated";
  phone?: string;
  message?: string;
};

const invalidState = (message: string): UserOtpAuthState => ({
  step: "mobile",
  message,
});

function getFormValue(formData: FormData, key: string) {
  return String(formData.get(key) || "");
}

export async function requestUserOtpAction(
  _previousState: UserOtpAuthState,
  formData: FormData,
): Promise<UserOtpAuthState> {
  const parsed = requestOtpSchema.safeParse({
    phone: getFormValue(formData, "phone"),
    channel: getFormValue(formData, "channel") || "SMS",
  });

  if (!parsed.success) {
    return invalidState(parsed.error.issues[0]?.message || "Check the mobile number.");
  }

  return {
    step: "otp",
    phone: parsed.data.phone,
    message: `OTP sent by ${parsed.data.channel === "WHATSAPP" ? "WhatsApp" : "Text"}. Use ${DEV_USER_OTP} for local testing.`,
  };
}

export async function verifyUserOtpAction(
  _previousState: UserOtpAuthState,
  formData: FormData,
): Promise<UserOtpAuthState> {
  const parsed = verifyOtpSchema.safeParse({
    phone: getFormValue(formData, "phone"),
    otp: getFormValue(formData, "otp"),
  });

  if (!parsed.success) {
    return {
      step: "otp",
      phone: getFormValue(formData, "phone"),
      message: parsed.error.issues[0]?.message || "Check the OTP.",
    };
  }

  if (parsed.data.otp !== DEV_USER_OTP) {
    return {
      step: "otp",
      phone: parsed.data.phone,
      message: `Invalid OTP. Use ${DEV_USER_OTP} for local testing.`,
    };
  }

  const existingUser = await db.user.findUnique({
    where: {
      phone: parsed.data.phone,
    },
  });

  if (existingUser) {
    await db.user.update({
      where: {
        id: existingUser.id,
      },
      data: {
        lastLoginAt: new Date(),
      },
    });
    await clearSessionCookie("user");
    await setSessionCookie("user", existingUser.id);
    revalidatePath("/");

    return {
      step: "authenticated",
      phone: parsed.data.phone,
      message: "Login successful.",
    };
  }

  return {
    step: "profile",
    phone: parsed.data.phone,
    message: "OTP verified. Complete your profile.",
  };
}

export async function resendUserOtpAction(
  _previousState: UserOtpAuthState,
  formData: FormData,
): Promise<UserOtpAuthState> {
  const parsed = requestOtpSchema.safeParse({
    phone: getFormValue(formData, "phone"),
    channel: getFormValue(formData, "channel") || "SMS",
  });

  if (!parsed.success) {
    return invalidState(parsed.error.issues[0]?.message || "Check the mobile number.");
  }

  return {
    step: "otp",
    phone: parsed.data.phone,
    message: `OTP resent by ${parsed.data.channel === "WHATSAPP" ? "WhatsApp" : "Text"}. Use ${DEV_USER_OTP} for local testing.`,
  };
}

export async function completeUserProfileAction(
  _previousState: UserOtpAuthState,
  formData: FormData,
): Promise<UserOtpAuthState> {
  const parsed = completeUserProfileSchema.safeParse({
    phone: getFormValue(formData, "phone"),
    firstName: getFormValue(formData, "firstName"),
    lastName: getFormValue(formData, "lastName"),
  });

  if (!parsed.success) {
    return {
      step: "profile",
      phone: getFormValue(formData, "phone"),
      message: parsed.error.issues[0]?.message || "Complete your profile.",
    };
  }

  const user = await db.user.upsert({
    where: {
      phone: parsed.data.phone,
    },
    update: {
      name: `${parsed.data.firstName} ${parsed.data.lastName}`,
      role: "SEEKER",
      status: "ACTIVE",
      lastLoginAt: new Date(),
    },
    create: {
      phone: parsed.data.phone,
      name: `${parsed.data.firstName} ${parsed.data.lastName}`,
      role: "SEEKER",
      status: "ACTIVE",
      lastLoginAt: new Date(),
    },
  });

  await clearSessionCookie("user");
  await setSessionCookie("user", user.id);
  revalidatePath("/");

  return {
    step: "authenticated",
    phone: parsed.data.phone,
    message: "Signup complete.",
  };
}
