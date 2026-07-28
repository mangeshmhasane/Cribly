CREATE TYPE "OwnerPurchaseType" AS ENUM ('PLAN', 'PG_VERIFICATION', 'EXTRA_PROPERTY');

ALTER TABLE "owner_plan_payments"
ADD COLUMN "purchaseType" "OwnerPurchaseType" NOT NULL DEFAULT 'PLAN',
ADD COLUMN "quantity" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "addOnCode" TEXT;

CREATE INDEX "owner_plan_payments_purchaseType_status_idx" ON "owner_plan_payments"("purchaseType", "status");
