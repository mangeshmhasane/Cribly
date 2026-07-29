"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";
import { billingCycles, calculatePackageAmount, ownerPackagePlans } from "./package-plans";

export type OwnerPackageActionState = {
  ok: boolean;
  message: string;
};

const requestPackageSchema = z.object({
  requestedPlan: z.enum(ownerPackagePlans),
  billingCycle: z.enum(billingCycles),
  message: z
    .string()
    .trim()
    .max(500, "Message should be 500 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function requestOwnerPackageUpgrade(
  _previousState: OwnerPackageActionState,
  formData: FormData,
): Promise<OwnerPackageActionState> {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return {
      ok: false,
      message: "No owner profile is available for this session.",
    };
  }

  const parsed = requestPackageSchema.safeParse({
    requestedPlan: getText(formData, "requestedPlan"),
    billingCycle: getText(formData, "billingCycle"),
    message: getText(formData, "message"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check subscription approval details.",
    };
  }

  if (parsed.data.requestedPlan === owner.plan) {
    const ownerCycle = owner.billingCycle ?? "MONTHLY";
    if (parsed.data.billingCycle === ownerCycle) {
      return {
        ok: false,
      message: "You are already on this subscription and billing cycle.",
      };
    }
  }

  if (parsed.data.requestedPlan === "FREE") {
    return {
      ok: false,
      message: "Free plan does not need subscription approval.",
    };
  }

  const pendingRequest = await db.ownerPackageRequest.findFirst({
    where: {
      ownerId: owner.id,
      status: "PENDING",
    },
    select: {
      id: true,
    },
  });

  if (pendingRequest) {
    return {
      ok: false,
      message: "You already have a pending subscription approval.",
    };
  }

  const pendingPlanInvoice = await db.ownerPlanPayment.findFirst({
    where: {
      ownerId: owner.id,
      purchaseType: "PLAN",
      status: "PENDING",
    },
    select: {
      id: true,
    },
  });

  if (pendingPlanInvoice) {
    return {
      ok: false,
      message: "You already have a pending subscription invoice. Please pay it before choosing another plan.",
    };
  }

  const amount = calculatePackageAmount({
    plan: parsed.data.requestedPlan,
    billingCycle: parsed.data.billingCycle,
  });

  await db.ownerPackageRequest.create({
    data: {
      ownerId: owner.id,
      currentPlan: owner.plan,
      requestedPlan: parsed.data.requestedPlan,
      billingCycle: parsed.data.billingCycle,
      baseAmount: amount.baseAmount,
      discountAmount: 0,
      finalAmount: amount.finalAmount,
      message: parsed.data.message,
    },
  });

  revalidatePath("/owner/packages");
  revalidatePath("/owner/subscription");
  revalidatePath("/owner/profile");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath("/admin/dashboard");

  return {
    ok: true,
    message: "Subscription sent for approval. CRIBLY admin will approve pricing and generate a Razorpay invoice.",
  };
}
