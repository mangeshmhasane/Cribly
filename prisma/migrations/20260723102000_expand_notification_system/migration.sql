-- AlterEnum
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'PROPERTY_APPROVED';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'PROPERTY_REJECTED';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'KYC_APPROVED';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'KYC_REJECTED';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'NEW_LEAD';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'VISIT_SCHEDULED';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'CALLBACK_REQUEST_UPDATE';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'REQUEST_PG_UPDATE';
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'SAVED_PG_UPDATE';

-- AlterTable
ALTER TABLE "platform_notification_delivery_logs"
ADD COLUMN "userId" TEXT,
ADD COLUMN "providerMessageId" TEXT,
ADD COLUMN "providerResponse" JSONB,
ADD COLUMN "errorMessage" TEXT,
ADD COLUMN "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "nextRetryAt" TIMESTAMP(3),
ADD COLUMN "visibleToOwner" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "visibleToUser" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "ownerReadAt" TIMESTAMP(3),
ADD COLUMN "userReadAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "platform_notification_preferences" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "ownerId" TEXT,
    "inAppEnabled" BOOLEAN NOT NULL DEFAULT true,
    "smsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "whatsappEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailEnabled" BOOLEAN NOT NULL DEFAULT true,
    "promotionalEnabled" BOOLEAN NOT NULL DEFAULT false,
    "transactionalEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "platform_notification_delivery_logs_userId_idx" ON "platform_notification_delivery_logs"("userId");

-- CreateIndex
CREATE INDEX "platform_notification_delivery_logs_visibleToOwner_ownerReadAt_idx" ON "platform_notification_delivery_logs"("visibleToOwner", "ownerReadAt");

-- CreateIndex
CREATE INDEX "platform_notification_delivery_logs_visibleToUser_userReadAt_idx" ON "platform_notification_delivery_logs"("visibleToUser", "userReadAt");

-- CreateIndex
CREATE INDEX "platform_notification_delivery_logs_nextRetryAt_idx" ON "platform_notification_delivery_logs"("nextRetryAt");

-- CreateIndex
CREATE UNIQUE INDEX "platform_notification_preferences_userId_key" ON "platform_notification_preferences"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "platform_notification_preferences_ownerId_key" ON "platform_notification_preferences"("ownerId");

-- CreateIndex
CREATE INDEX "platform_notification_preferences_ownerId_idx" ON "platform_notification_preferences"("ownerId");

-- CreateIndex
CREATE INDEX "platform_notification_preferences_userId_idx" ON "platform_notification_preferences"("userId");

-- AddForeignKey
ALTER TABLE "platform_notification_delivery_logs" ADD CONSTRAINT "platform_notification_delivery_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_notification_preferences" ADD CONSTRAINT "platform_notification_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_notification_preferences" ADD CONSTRAINT "platform_notification_preferences_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
