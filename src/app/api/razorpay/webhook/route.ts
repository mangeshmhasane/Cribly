import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import {
  activatePaidOwnerPayment,
  ownerPaymentActivationSelect,
} from "@/features/payments/owner-payment-activation";
import { verifyRazorpayWebhookSignature } from "@/features/payments/razorpay";
import { db } from "@/server/db";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        status?: string;
        amount?: number;
        error_description?: string;
      };
    };
  };
};

function revalidatePaymentPaths(ownerId: string) {
  revalidatePath("/admin/payments");
  revalidatePath("/admin/modules/revenue");
  revalidatePath("/admin/dashboard");
  revalidatePath("/owner/payments");
  revalidatePath("/owner/packages");
  revalidatePath("/owner/subscription");
  revalidatePath("/owner/dashboard");
  revalidatePath(`/admin/owners/${ownerId}`);
}

async function logWebhookAttempt(args: {
  action: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  await db.auditLog.create({
    data: {
      actorType: "SYSTEM",
      action: args.action,
      entityType: "OwnerPlanPayment",
      entityId: args.entityId ?? null,
      metadata: args.metadata ?? {},
    },
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature({ rawBody, signature })) {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_INVALID_SIGNATURE",
      metadata: {
        hasSignature: Boolean(signature),
        rawBodyLength: rawBody.length,
      },
    });

    return NextResponse.json({ ok: false, message: "Invalid signature." }, { status: 401 });
  }

  let payload: RazorpayWebhookPayload;

  try {
    payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_INVALID_JSON",
      metadata: {
        rawBodyLength: rawBody.length,
      },
    });

    return NextResponse.json({ ok: false, message: "Invalid JSON." }, { status: 400 });
  }

  const paymentEntity = payload.payload?.payment?.entity;
  const providerOrderId = paymentEntity?.order_id;
  const providerPaymentId = paymentEntity?.id;

  if (!providerOrderId || !providerPaymentId) {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_IGNORED_MISSING_IDS",
      metadata: {
        event: payload.event,
      },
    });

    return NextResponse.json({ ok: true, message: "Webhook ignored." });
  }

  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      providerOrderId,
    },
    select: {
      ...ownerPaymentActivationSelect,
      status: true,
      providerOrderId: true,
    },
  });

  if (!payment) {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_PAYMENT_NOT_FOUND",
      metadata: {
        event: payload.event,
        providerOrderId,
        providerPaymentId,
      },
    });

    return NextResponse.json({ ok: true, message: "Payment record not found; webhook ignored." });
  }

  if (payment.status === "PAID") {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_DUPLICATE_PAID_EVENT",
      entityId: payment.id,
      metadata: {
        ownerId: payment.ownerId,
        event: payload.event,
        providerOrderId,
        providerPaymentId,
      },
    });

    return NextResponse.json({ ok: true, message: "Payment already verified." });
  }

  if (payload.event === "payment.failed") {
    await db.$transaction(async (tx) => {
      await tx.ownerPlanPayment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: "FAILED",
          provider: "RAZORPAY",
          providerPaymentId,
          paymentReference: providerPaymentId,
          paymentSubmittedAt: new Date(),
          adminNote: paymentEntity.error_description ?? "Razorpay payment failed.",
        },
      });

      await tx.auditLog.create({
        data: {
          actorType: "SYSTEM",
          action: "RAZORPAY_PAYMENT_FAILED_WEBHOOK",
          entityType: "OwnerPlanPayment",
          entityId: payment.id,
          metadata: {
            ownerId: payment.ownerId,
            purchaseType: payment.purchaseType,
            providerOrderId,
            providerPaymentId,
            event: payload.event,
          },
        },
      });
    });

    revalidatePaymentPaths(payment.ownerId);

    return NextResponse.json({ ok: true, message: "Payment marked failed." });
  }

  if (!["payment.captured", "order.paid"].includes(payload.event ?? "")) {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_EVENT_IGNORED",
      entityId: payment.id,
      metadata: {
        ownerId: payment.ownerId,
        event: payload.event,
        providerOrderId,
        providerPaymentId,
      },
    });

    return NextResponse.json({ ok: true, message: "Webhook event ignored." });
  }

  if (payment.status !== "PENDING") {
    await logWebhookAttempt({
      action: "RAZORPAY_WEBHOOK_NON_PENDING_PAYMENT",
      entityId: payment.id,
      metadata: {
        ownerId: payment.ownerId,
        event: payload.event,
        status: payment.status,
        providerOrderId,
        providerPaymentId,
      },
    });

    return NextResponse.json({ ok: true, message: "Payment is not pending." });
  }

  const paidAt = new Date();

  await db.$transaction(async (tx) => {
    await tx.ownerPlanPayment.update({
      where: {
        id: payment.id,
      },
      data: {
        provider: "RAZORPAY",
        providerPaymentId,
        paymentReference: providerPaymentId,
        paymentSubmittedAt: paidAt,
      },
    });

    await activatePaidOwnerPayment(tx, payment, paidAt, "Razorpay webhook verified.");

    await tx.auditLog.create({
      data: {
        actorType: "SYSTEM",
        action: "RAZORPAY_PAYMENT_CAPTURED_WEBHOOK",
        entityType: "OwnerPlanPayment",
        entityId: payment.id,
        metadata: {
          ownerId: payment.ownerId,
          purchaseType: payment.purchaseType,
          plan: payment.plan,
          billingCycle: payment.billingCycle,
          finalAmount: payment.finalAmount,
          providerOrderId,
          providerPaymentId,
          event: payload.event,
        },
      },
    });
  });

  revalidatePaymentPaths(payment.ownerId);

  return NextResponse.json({ ok: true, message: "Payment verified." });
}
