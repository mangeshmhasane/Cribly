import { NextResponse } from "next/server";
import {
  buildPaymentReceiptHtml,
  getPaymentDocumentFilename,
} from "@/features/payments/payment-receipt";
import { getCurrentOwnerProfile } from "@/server/auth/current-owner";
import { db } from "@/server/db";

type OwnerPaymentReceiptRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, { params }: OwnerPaymentReceiptRouteProps) {
  const owner = await getCurrentOwnerProfile();

  if (!owner) {
    return NextResponse.redirect(new URL("/owner/login", _request.url));
  }

  const { id } = await params;
  const payment = await db.ownerPlanPayment.findFirst({
    where: {
      id,
      ownerId: owner.id,
    },
    select: {
      id: true,
      receiptNumber: true,
      purchaseType: true,
      quantity: true,
      addOnCode: true,
      plan: true,
      billingCycle: true,
      baseAmount: true,
      discountAmount: true,
      finalAmount: true,
      status: true,
      provider: true,
      manualPaymentMethod: true,
      paymentReference: true,
      providerOrderId: true,
      providerPaymentId: true,
      paidAt: true,
      expiresAt: true,
      createdAt: true,
      owner: {
        select: {
          businessName: true,
          displayName: true,
          contactName: true,
          contactPhone: true,
          contactEmail: true,
        },
      },
      markedBy: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  if (!payment) {
    return new NextResponse("Payment document not found.", {
      status: 404,
    });
  }

  const html = buildPaymentReceiptHtml(payment);

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${getPaymentDocumentFilename(payment)}"`,
    },
  });
}
