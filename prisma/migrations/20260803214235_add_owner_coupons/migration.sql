-- CreateTable
CREATE TABLE "owner_coupons" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "discountType" "DiscountType" NOT NULL,
    "discountValue" INTEGER NOT NULL,
    "maxUses" INTEGER,
    "perOwnerLimit" INTEGER NOT NULL DEFAULT 1,
    "applicablePlans" TEXT NOT NULL DEFAULT 'ALL',
    "applicableBillingCycles" TEXT NOT NULL DEFAULT 'ALL',
    "startsAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "owner_coupons_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "owner_plan_payments" ADD COLUMN "couponId" TEXT;
ALTER TABLE "owner_plan_payments" ADD COLUMN "couponCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "owner_coupons_code_key" ON "owner_coupons"("code");
CREATE INDEX "owner_coupons_code_idx" ON "owner_coupons"("code");
CREATE INDEX "owner_coupons_isActive_idx" ON "owner_coupons"("isActive");
CREATE INDEX "owner_coupons_startsAt_idx" ON "owner_coupons"("startsAt");
CREATE INDEX "owner_coupons_expiresAt_idx" ON "owner_coupons"("expiresAt");
CREATE INDEX "owner_plan_payments_couponId_idx" ON "owner_plan_payments"("couponId");

-- AddForeignKey
ALTER TABLE "owner_coupons" ADD CONSTRAINT "owner_coupons_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "owner_plan_payments" ADD CONSTRAINT "owner_plan_payments_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "owner_coupons"("id") ON DELETE SET NULL ON UPDATE CASCADE;
