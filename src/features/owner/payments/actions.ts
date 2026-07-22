"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

export type OwnerPaymentActionState = {
  ok: boolean;
  message: string;
};

const submitManualPaymentSchema = z.object({
  paymentId: z.string().min(1),
  manualPaymentMethod: z.enum(["UPI", "BANK_TRANSFER", "CASH", "OTHER"]),
  paymentReference: z
    .string()
    .trim()
    .min(3, "Enter UTR, transaction ID, receipt number, or reference.")
    .max(120, "Payment reference should be 120 characters or less."),
  ownerPaymentNote: z
    .string()
    .trim()
    .max(300, "Payment note should be 300 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function submitOwnerManualPaymentReference(
  _previousState: OwnerPaymentActionState,
  formData: FormData,
): Promise<OwnerPaymentActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No active owner profile is available for this session.",
    };
  }

  const parsed = submitManualPaymentSchema.safeParse({
    paymentId: getText(formData, "paymentId"),
    manualPaymentMethod: getText(formData, "manualPaymentMethod"),
    paymentReference: getText(formData, "paymentReference"),
    ownerPaymentNote: getText(formData, "ownerPaymentNote"),
  });

  if (!parsed.success) {
    const flattened = parsed.error.flatten();
    const fieldMessage = Object.values(flattened.fieldErrors).flat()[0];

    return {
      ok: false,
      message: fieldMessage ?? flattened.formErrors[0] ?? "Please check payment details.",
    };
  }

  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      id: parsed.data.paymentId,
      ownerId: owner.id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!payment) {
    return {
      ok: false,
      message: "Payment record not found.",
    };
  }

  if (payment.status !== "PENDING") {
    return {
      ok: false,
      message: "Only pending invoices can be updated by owner.",
    };
  }

  await db.ownerPlanPayment.update({
    where: {
      id: payment.id,
    },
    data: {
      manualPaymentMethod: parsed.data.manualPaymentMethod,
      paymentReference: parsed.data.paymentReference,
      ownerPaymentNote: parsed.data.ownerPaymentNote ?? null,
      paymentSubmittedAt: new Date(),
    },
  });

  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/dashboard");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath(`/admin/owners/${owner.id}`);

  return {
    ok: true,
    message: "Payment reference submitted. CRIBLY admin will verify and activate your plan.",
  };
}
