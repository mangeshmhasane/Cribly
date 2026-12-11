-- CreateEnum
CREATE TYPE "TenantDocumentType" AS ENUM ('ID_PROOF', 'RENT_AGREEMENT', 'TENANT_PHOTO', 'OTHER');

-- CreateTable
CREATE TABLE "tenant_documents" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "documentType" "TenantDocumentType" NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING',
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tenant_documents_tenantId_idx" ON "tenant_documents"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_documents_ownerId_status_idx" ON "tenant_documents"("ownerId", "status");

-- CreateIndex
CREATE INDEX "tenant_documents_documentType_idx" ON "tenant_documents"("documentType");

-- AddForeignKey
ALTER TABLE "tenant_documents" ADD CONSTRAINT "tenant_documents_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_documents" ADD CONSTRAINT "tenant_documents_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
