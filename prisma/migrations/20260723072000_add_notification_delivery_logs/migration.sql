CREATE TYPE "NotificationDeliveryStatus" AS ENUM (
    'LOGGED',
    'SENT',
    'FAILED',
    'SKIPPED'
);

CREATE TABLE "platform_notification_delivery_logs" (
    "id" TEXT NOT NULL,
    "templateId" TEXT,
    "key" "NotificationTemplateKey" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "ownerId" TEXT,
    "recipientName" TEXT,
    "recipientPhone" TEXT,
    "recipientEmail" TEXT,
    "renderedTitle" TEXT NOT NULL,
    "renderedBody" TEXT NOT NULL,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "status" "NotificationDeliveryStatus" NOT NULL DEFAULT 'LOGGED',
    "provider" TEXT NOT NULL DEFAULT 'MANUAL',
    "adminNote" TEXT,
    "sentById" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_notification_delivery_logs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "platform_notification_delivery_logs_templateId_idx"
ON "platform_notification_delivery_logs"("templateId");

CREATE INDEX "platform_notification_delivery_logs_ownerId_idx"
ON "platform_notification_delivery_logs"("ownerId");

CREATE INDEX "platform_notification_delivery_logs_sentById_idx"
ON "platform_notification_delivery_logs"("sentById");

CREATE INDEX "platform_notification_delivery_logs_key_channel_idx"
ON "platform_notification_delivery_logs"("key", "channel");

CREATE INDEX "platform_notification_delivery_logs_status_idx"
ON "platform_notification_delivery_logs"("status");

CREATE INDEX "platform_notification_delivery_logs_createdAt_idx"
ON "platform_notification_delivery_logs"("createdAt");

ALTER TABLE "platform_notification_delivery_logs"
ADD CONSTRAINT "platform_notification_delivery_logs_templateId_fkey"
FOREIGN KEY ("templateId") REFERENCES "platform_notification_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "platform_notification_delivery_logs"
ADD CONSTRAINT "platform_notification_delivery_logs_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "platform_notification_delivery_logs"
ADD CONSTRAINT "platform_notification_delivery_logs_sentById_fkey"
FOREIGN KEY ("sentById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
