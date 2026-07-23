CREATE TYPE "NotificationTemplateKey" AS ENUM (
    'PAYMENT_REMINDER',
    'PLAN_EXPIRING',
    'PLAN_EXPIRED',
    'RENEWAL_OFFER',
    'UPGRADE_NUDGE'
);

CREATE TYPE "NotificationChannel" AS ENUM (
    'IN_APP',
    'SMS',
    'WHATSAPP',
    'EMAIL'
);

CREATE TABLE "platform_notification_templates" (
    "id" TEXT NOT NULL,
    "key" "NotificationTemplateKey" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_notification_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "platform_notification_templates_key_channel_key"
ON "platform_notification_templates"("key", "channel");

CREATE INDEX "platform_notification_templates_isActive_idx"
ON "platform_notification_templates"("isActive");

CREATE INDEX "platform_notification_templates_updatedById_idx"
ON "platform_notification_templates"("updatedById");

ALTER TABLE "platform_notification_templates"
ADD CONSTRAINT "platform_notification_templates_updatedById_fkey"
FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
