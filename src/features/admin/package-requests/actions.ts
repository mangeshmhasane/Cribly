"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createOwnerNotification } from "@/features/notifications/server";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";
import {
  billingCycles,
  calculatePackageAmount,
  discountTypes,
} from "@/features/owner/packages/package-plans";

export type AdminPackageRequestActionState = {
  ok: boolean;
  message: string;
};

const reviewPackageRequestSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  billingCycle: z.enum(billingCycles),
  discountType: z.enum(discountTypes),
  discountValue: z.coerce.number().int().min(0).max(1000000),
  discountNote: z
    .string()
    .trim()
    .max(200, "Discount note should be 200 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  adminNote: z
    .string()
    .trim()
    .max(500, "Admin note should be 500 characters or less.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

function getText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function buildReceiptNumber() {
  return `CRB-${Date.now().toString(36).toUpperCase()}`;
}

export async function reviewAdminPackageRequest(
  _previousState: AdminPackageRequestActionState,
  formData: FormData,
): Promise<AdminPackageRequestActionState> {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return {
      ok: false,
      message: "No active admin user is available for this session.",
    };
  }

  const parsed = reviewPackageRequestSchema.safeParse({
    requestId: getText(formData, "requestId"),
    decision: getText(formData, "decision"),
    billingCycle: getText(formData, "billingCycle"),
    discountType: getText(formData, "discountType"),
    discountValue: getText(formData, "discountValue"),
    discountNote: getText(formData, "discountNote"),
    adminNote: getText(formData, "adminNote"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.flatten().formErrors[0] ?? "Please check package review.",
    };
  }

  const request = await db.ownerPackageRequest.findUnique({
    where: {
      id: parsed.data.requestId,
    },
    select: {
      id: true,
      ownerId: true,
      requestedPlan: true,
      currentPlan: true,
      billingCycle: true,
      status: true,
      payments: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
        },
      },
      owner: {
        select: {
          id: true,
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
          plan: true,
          planExpiresAt: true,
          notificationPreference: true,
        },
      },
    },
  });

  if (!request) {
    return {
      ok: false,
      message: "Package request not found.",
    };
  }

  if (request.status !== "PENDING") {
    return {
      ok: false,
      message: "This package request is already reviewed.",
    };
  }

  const startsAt = new Date();
  const amount = calculatePackageAmount({
    plan: request.requestedPlan,
    billingCycle: parsed.data.billingCycle,
    discountType: parsed.data.discountType,
    discountValue: parsed.data.discountValue,
  });

  await db.$transaction(async (tx) => {
    await tx.ownerPackageRequest.update({
      where: {
        id: request.id,
      },
      data: {
        status: parsed.data.decision,
        billingCycle: parsed.data.billingCycle,
        baseAmount: amount.baseAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: amount.discountAmount,
        finalAmount: amount.finalAmount,
        discountNote: parsed.data.discountNote ?? null,
        startsAt: null,
        expiresAt: null,
        adminNote: parsed.data.adminNote ?? null,
        reviewedById: admin.id,
        reviewedAt: startsAt,
      },
    });

    let paymentId: string | null = null;

    if (parsed.data.decision === "APPROVED") {
      const existingPaymentId = request.payments[0]?.id;
      const paymentData = {
        ownerId: request.ownerId,
        packageRequestId: request.id,
        purchaseType: "PLAN",
        plan: request.requestedPlan,
        billingCycle: parsed.data.billingCycle,
        baseAmount: amount.baseAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: amount.discountAmount,
        finalAmount: amount.finalAmount,
        status: "PENDING",
        provider: "RAZORPAY",
        providerOrderId: null,
        providerPaymentId: null,
        providerSignature: null,
        paymentReference: null,
        ownerPaymentNote: null,
        paymentSubmittedAt: null,
        adminNote:
          parsed.data.adminNote ?? "Subscription approved. Razorpay invoice created for owner payment.",
        paidAt: null,
        expiresAt: null,
        markedById: admin.id,
      } as const;

      const payment = existingPaymentId
        ? await tx.ownerPlanPayment.update({
            where: {
              id: existingPaymentId,
            },
            data: paymentData,
            select: {
              id: true,
              receiptNumber: true,
            },
          })
        : await tx.ownerPlanPayment.create({
            data: {
              ...paymentData,
              receiptNumber: buildReceiptNumber(),
            },
            select: {
              id: true,
              receiptNumber: true,
            },
          });

      paymentId = payment.id;

      await createOwnerNotification(
        tx,
        {
          ...request.owner,
          planPayments: [
            {
              finalAmount: amount.finalAmount,
            },
          ],
        },
        {
          key: "PAYMENT_REMINDER",
          extraVariables: {
            paymentAmount: `Rs ${amount.finalAmount.toLocaleString("en-IN")}`,
            pendingPaymentCount: "1",
          },
          sentById: admin.id,
          adminNote: `Subscription approved. Razorpay invoice ${payment.receiptNumber ?? payment.id} is ready.`,
        },
      );
    } else if (request.payments[0]?.id) {
      await tx.ownerPlanPayment.update({
        where: {
          id: request.payments[0].id,
        },
        data: {
          status: "CANCELLED",
          adminNote: parsed.data.adminNote ?? "Subscription approval rejected by admin.",
          markedById: admin.id,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorType: "ADMIN",
        actorId: admin.id,
        adminUserId: admin.id,
        action: "OWNER_PACKAGE_REQUEST_REVIEWED",
        entityType: "OwnerPackageRequest",
        entityId: request.id,
        metadata: {
          ownerId: request.ownerId,
          currentPlan: request.currentPlan,
          requestedPlan: request.requestedPlan,
          decision: parsed.data.decision,
          billingCycle: parsed.data.billingCycle,
          baseAmount: amount.baseAmount,
          discountAmount: amount.discountAmount,
          finalAmount: amount.finalAmount,
          paymentId,
        },
      },
    });
  });

  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/owners");
  revalidatePath("/admin/owners/package-requests");
  revalidatePath("/admin/payments");
  revalidatePath(`/admin/owners/${request.ownerId}`);
  revalidatePath("/owner/packages");
  revalidatePath("/owner/subscription");
  revalidatePath("/owner/profile");

  return {
    ok: true,
    message:
      parsed.data.decision === "APPROVED"
        ? "Subscription approved. Razorpay invoice is ready for owner payment."
        : "Subscription request rejected.",
  };
}
