CREATE TYPE "OwnerPaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED');

CREATE TYPE "PaymentProvider" AS ENUM ('MANUAL', 'RAZORPAY');

CREATE TABLE "owner_plan_payments" (
  "id" TEXT NOT NULL,
  "ownerId" TEXT NOT NULL,
  "packageRequestId" TEXT,
  "plan" "OwnerPlan" NOT NULL,
  "billingCycle" "BillingCycle" NOT NULL,
  "baseAmount" INTEGER NOT NULL DEFAULT 0,
  "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  "discountValue" INTEGER NOT NULL DEFAULT 0,
  "discountAmount" INTEGER NOT NULL DEFAULT 0,
  "finalAmount" INTEGER NOT NULL DEFAULT 0,
  "status" "OwnerPaymentStatus" NOT NULL DEFAULT 'PENDING',
  "provider" "PaymentProvider" NOT NULL DEFAULT 'MANUAL',
  "receiptNumber" TEXT,
  "providerOrderId" TEXT,
  "providerPaymentId" TEXT,
  "providerSignature" TEXT,
  "adminNote" TEXT,
  "paidAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "markedById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "owner_plan_payments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "owner_plan_payments_receiptNumber_key" ON "owner_plan_payments"("receiptNumber");

CREATE INDEX "owner_plan_payments_ownerId_status_idx" ON "owner_plan_payments"("ownerId", "status");

CREATE INDEX "owner_plan_payments_packageRequestId_idx" ON "owner_plan_payments"("packageRequestId");

CREATE INDEX "owner_plan_payments_provider_idx" ON "owner_plan_payments"("provider");

CREATE INDEX "owner_plan_payments_paidAt_idx" ON "owner_plan_payments"("paidAt");

ALTER TABLE "owner_plan_payments"
ADD CONSTRAINT "owner_plan_payments_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "owner_plan_payments"
ADD CONSTRAINT "owner_plan_payments_packageRequestId_fkey"
FOREIGN KEY ("packageRequestId") REFERENCES "owner_package_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "owner_plan_payments"
ADD CONSTRAINT "owner_plan_payments_markedById_fkey"
FOREIGN KEY ("markedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
