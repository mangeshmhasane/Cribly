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
  upiId: "payments@cribly",
  accountName: "CRIBLY",
  bankName: "Add bank name",
  accountNumber: "Add account number",
  ifscCode: "Add IFSC",
  branchName: null,
  paymentQrUrl: null,
  supportPhone: "+91 98765 43210",
  supportEmail: "support@cribly.in",
  instructions:
    "Pay the exact invoice amount by UPI or bank transfer. Then submit the UTR/reference number on this page. CRIBLY admin will verify and activate your plan.",
  cashInstructions:
    "For cash payments, collect a CRIBLY receipt/reference from the operations team before submitting confirmation.",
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
