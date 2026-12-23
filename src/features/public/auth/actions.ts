"use server";

export type UserOtpAuthState = {
  step: "mobile" | "otp" | "profile" | "authenticated";
  phone?: string;
  message?: string;
};

const unavailable = (): UserOtpAuthState => ({
  step: "mobile",
  message: "Customer login and registration are temporarily unavailable while we upgrade our authentication system. You can continue to explore available properties.",
});

export async function requestUserOtpAction(): Promise<UserOtpAuthState> {
  return unavailable();
}

export async function resendUserOtpAction(): Promise<UserOtpAuthState> {
  return unavailable();
}

export async function verifyUserOtpAction(): Promise<UserOtpAuthState> {
  return unavailable();
}

export async function completeUserProfileAction(): Promise<UserOtpAuthState> {
  return unavailable();
}
