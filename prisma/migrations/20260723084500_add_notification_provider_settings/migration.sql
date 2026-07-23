-- CreateEnum
CREATE TYPE "NotificationProviderHealth" AS ENUM ('NOT_CONFIGURED', 'READY', 'DEGRADED', 'DISABLED');

-- CreateTable
CREATE TABLE "platform_notification_provider_settings" (
    "id" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "providerName" TEXT NOT NULL DEFAULT 'Manual',
    "senderLabel" TEXT,
    "supportFrom" TEXT,
    "webhookUrl" TEXT,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "isSandboxMode" BOOLEAN NOT NULL DEFAULT true,
    "health" "NotificationProviderHealth" NOT NULL DEFAULT 'NOT_CONFIGURED',
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "lastTestedAt" TIMESTAMP(3),
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_notification_provider_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_notification_automation_rules" (
    "id" TEXT NOT NULL,
    "key" "NotificationTemplateKey" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT false,
    "triggerOffsetDays" INTEGER NOT NULL DEFAULT 0,
    "audiencePlan" "OwnerPlan",
    "maxAttempts" INTEGER NOT NULL DEFAULT 1,
    "quietHoursStart" TEXT,
    "quietHoursEnd" TEXT,
    "lastRunAt" TIMESTAMP(3),
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_notification_automation_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platform_notification_provider_settings_channel_key" ON "platform_notification_provider_settings"("channel");

-- CreateIndex
CREATE INDEX "platform_notification_provider_settings_isEnabled_idx" ON "platform_notification_provider_settings"("isEnabled");

-- CreateIndex
CREATE INDEX "platform_notification_provider_settings_health_idx" ON "platform_notification_provider_settings"("health");

-- CreateIndex
CREATE INDEX "platform_notification_provider_settings_updatedById_idx" ON "platform_notification_provider_settings"("updatedById");

-- CreateIndex
CREATE UNIQUE INDEX "platform_notification_automation_rules_key_channel_key" ON "platform_notification_automation_rules"("key", "channel");

-- CreateIndex
CREATE INDEX "platform_notification_automation_rules_isEnabled_idx" ON "platform_notification_automation_rules"("isEnabled");

-- CreateIndex
CREATE INDEX "platform_notification_automation_rules_audiencePlan_idx" ON "platform_notification_automation_rules"("audiencePlan");

-- CreateIndex
CREATE INDEX "platform_notification_automation_rules_updatedById_idx" ON "platform_notification_automation_rules"("updatedById");

-- AddForeignKey
ALTER TABLE "platform_notification_provider_settings" ADD CONSTRAINT "platform_notification_provider_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_notification_automation_rules" ADD CONSTRAINT "platform_notification_automation_rules_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
