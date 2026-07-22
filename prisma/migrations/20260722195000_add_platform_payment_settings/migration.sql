CREATE TABLE "platform_payment_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "upiId" TEXT,
    "accountName" TEXT,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "branchName" TEXT,
    "paymentQrUrl" TEXT,
    "supportPhone" TEXT,
    "supportEmail" TEXT,
    "instructions" TEXT,
    "cashInstructions" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_payment_settings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "platform_payment_settings_key_key" ON "platform_payment_settings"("key");
CREATE INDEX "platform_payment_settings_isActive_idx" ON "platform_payment_settings"("isActive");
CREATE INDEX "platform_payment_settings_updatedById_idx" ON "platform_payment_settings"("updatedById");

ALTER TABLE "platform_payment_settings"
ADD CONSTRAINT "platform_payment_settings_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
