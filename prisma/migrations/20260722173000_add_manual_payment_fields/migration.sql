-- Add owner-submitted manual payment details for offline invoice verification.
CREATE TYPE "ManualPaymentMethod" AS ENUM ('UPI', 'BANK_TRANSFER', 'CASH', 'OTHER');

ALTER TABLE "owner_plan_payments"
ADD COLUMN "manualPaymentMethod" "ManualPaymentMethod",
ADD COLUMN "paymentReference" TEXT,
ADD COLUMN "ownerPaymentNote" TEXT,
ADD COLUMN "paymentSubmittedAt" TIMESTAMP(3);
