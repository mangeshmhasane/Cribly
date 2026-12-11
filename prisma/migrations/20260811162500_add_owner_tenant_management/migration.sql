-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('ACTIVE', 'NOTICE_PERIOD', 'MOVED_OUT');

-- CreateEnum
CREATE TYPE "TenantRentStatus" AS ENUM ('DUE', 'PAID', 'PARTIAL', 'OVERDUE', 'WAIVED');

-- AlterEnum
ALTER TYPE "NotificationTemplateKey" ADD VALUE IF NOT EXISTS 'TENANT_RENT_DUE';

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "leadId" TEXT,
    "seekerId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "gender" "UserGender",
    "occupation" TEXT,
    "emergencyContactName" TEXT,
    "emergencyContactPhone" TEXT,
    "roomLabel" TEXT,
    "sharingType" "SharingType",
    "rentAmount" DECIMAL(10,2) NOT NULL,
    "depositAmount" DECIMAL(10,2),
    "rentCycleDay" INTEGER NOT NULL DEFAULT 1,
    "moveInDate" TIMESTAMP(3) NOT NULL,
    "noticeDate" TIMESTAMP(3),
    "moveOutDate" TIMESTAMP(3),
    "status" "TenantStatus" NOT NULL DEFAULT 'ACTIVE',
    "kycStatus" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_rent_payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "rentAmount" DECIMAL(10,2) NOT NULL,
    "paidAmount" DECIMAL(10,2),
    "status" "TenantRentStatus" NOT NULL DEFAULT 'DUE',
    "paidAt" TIMESTAMP(3),
    "paymentMode" TEXT,
    "paymentReference" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_rent_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_leadId_key" ON "tenants"("leadId");

-- CreateIndex
CREATE INDEX "tenants_ownerId_status_idx" ON "tenants"("ownerId", "status");

-- CreateIndex
CREATE INDEX "tenants_propertyId_status_idx" ON "tenants"("propertyId", "status");

-- CreateIndex
CREATE INDEX "tenants_seekerId_idx" ON "tenants"("seekerId");

-- CreateIndex
CREATE INDEX "tenants_rentCycleDay_idx" ON "tenants"("rentCycleDay");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_rent_payments_tenantId_periodStart_key" ON "tenant_rent_payments"("tenantId", "periodStart");

-- CreateIndex
CREATE INDEX "tenant_rent_payments_ownerId_status_idx" ON "tenant_rent_payments"("ownerId", "status");

-- CreateIndex
CREATE INDEX "tenant_rent_payments_propertyId_idx" ON "tenant_rent_payments"("propertyId");

-- CreateIndex
CREATE INDEX "tenant_rent_payments_dueDate_idx" ON "tenant_rent_payments"("dueDate");

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_seekerId_fkey" FOREIGN KEY ("seekerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_rent_payments" ADD CONSTRAINT "tenant_rent_payments_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_rent_payments" ADD CONSTRAINT "tenant_rent_payments_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_rent_payments" ADD CONSTRAINT "tenant_rent_payments_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
