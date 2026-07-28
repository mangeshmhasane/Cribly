-- CreateEnum
CREATE TYPE "LegalPolicyAudience" AS ENUM ('USERS', 'OWNERS', 'BOTH');

-- CreateEnum
CREATE TYPE "LegalPolicyStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'INACTIVE');

-- CreateTable
CREATE TABLE "legal_policies" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "routePath" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "audience" "LegalPolicyAudience" NOT NULL DEFAULT 'BOTH',
    "status" "LegalPolicyStatus" NOT NULL DEFAULT 'PUBLISHED',
    "content" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3),
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "legal_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_policy_versions" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "audience" "LegalPolicyAudience" NOT NULL,
    "status" "LegalPolicyStatus" NOT NULL,
    "content" TEXT NOT NULL,
    "changeNote" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_policy_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "legal_policies_key_key" ON "legal_policies"("key");

-- CreateIndex
CREATE UNIQUE INDEX "legal_policies_slug_key" ON "legal_policies"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "legal_policies_routePath_key" ON "legal_policies"("routePath");

-- CreateIndex
CREATE INDEX "legal_policies_audience_idx" ON "legal_policies"("audience");

-- CreateIndex
CREATE INDEX "legal_policies_status_idx" ON "legal_policies"("status");

-- CreateIndex
CREATE INDEX "legal_policies_sortOrder_idx" ON "legal_policies"("sortOrder");

-- CreateIndex
CREATE INDEX "legal_policies_updatedById_idx" ON "legal_policies"("updatedById");

-- CreateIndex
CREATE UNIQUE INDEX "legal_policy_versions_policyId_version_key" ON "legal_policy_versions"("policyId", "version");

-- CreateIndex
CREATE INDEX "legal_policy_versions_policyId_idx" ON "legal_policy_versions"("policyId");

-- CreateIndex
CREATE INDEX "legal_policy_versions_createdById_idx" ON "legal_policy_versions"("createdById");

-- CreateIndex
CREATE INDEX "legal_policy_versions_status_idx" ON "legal_policy_versions"("status");

-- CreateIndex
CREATE INDEX "legal_policy_versions_createdAt_idx" ON "legal_policy_versions"("createdAt");

-- AddForeignKey
ALTER TABLE "legal_policies" ADD CONSTRAINT "legal_policies_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_policy_versions" ADD CONSTRAINT "legal_policy_versions_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "legal_policies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_policy_versions" ADD CONSTRAINT "legal_policy_versions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
