import "server-only";
import { db } from "@/server/db";

export const OWNER_PAYMENT_SETTINGS_KEY = "owner_manual_payment";

export type PlatformPaymentInstructions = {
  id: string | null;
  key: string;
  isActive: boolean;
  upiId: string | null;
  accountName: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  branchName: string | null;
  paymentQrUrl: string | null;
  supportPhone: string | null;
  supportEmail: string | null;
  instructions: string | null;
  cashInstructions: string | null;
  updatedAt: Date | null;
  updatedBy: {
    name: string | null;
    email: string;
  } | null;
};

export const fallbackPaymentInstructions: PlatformPaymentInstructions = {
  id: null,
  key: OWNER_PAYMENT_SETTINGS_KEY,
  isActive: true,
  upiId: null,
  accountName: "CRIBLY",
  bankName: null,
  accountNumber: null,
  ifscCode: null,
  branchName: null,
  paymentQrUrl: null,
  supportPhone: null,
  supportEmail: "contact@cribly.in",
  instructions:
    "CRIBLY accepts owner package payments through Razorpay online checkout only.",
  cashInstructions: null,
  updatedAt: null,
  updatedBy: null,
};

export async function getPlatformPaymentInstructions(): Promise<PlatformPaymentInstructions> {
  const setting = await db.platformPaymentSetting.findUnique({
    where: {
      key: OWNER_PAYMENT_SETTINGS_KEY,
    },
    select: {
      id: true,
      key: true,
      isActive: true,
      upiId: true,
      accountName: true,
      bankName: true,
      accountNumber: true,
      ifscCode: true,
      branchName: true,
      paymentQrUrl: true,
      supportPhone: true,
      supportEmail: true,
      instructions: true,
      cashInstructions: true,
      updatedAt: true,
      updatedBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!setting) {
    return fallbackPaymentInstructions;
  }

  return {
    ...fallbackPaymentInstructions,
    ...setting,
  };
}
