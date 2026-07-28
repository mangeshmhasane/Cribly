import { NextResponse } from "next/server";
import {
  buildPaymentReceiptHtml,
  getPaymentDocumentFilename,
} from "@/features/payments/payment-receipt";
import { getCurrentAdminUser } from "@/server/auth/current-admin";
import { db } from "@/server/db";

type AdminPaymentReceiptRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, { params }: AdminPaymentReceiptRouteProps) {
  const admin = await getCurrentAdminUser();

  if (!admin) {
    return NextResponse.redirect(new URL("/admin/login", _request.url));
  }

  const { id } = await params;
  const payment = await db.ownerPlanPayment.findUnique({
    where: {
      id,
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
