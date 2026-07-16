-- CreateEnum
CREATE TYPE "PackageRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "owner_package_requests" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "requestedPlan" "OwnerPlan" NOT NULL,
    "currentPlan" "OwnerPlan" NOT NULL,
    "status" "PackageRequestStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "adminNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "owner_package_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "owner_package_requests_ownerId_idx" ON "owner_package_requests"("ownerId");

-- CreateIndex
CREATE INDEX "owner_package_requests_status_idx" ON "owner_package_requests"("status");

-- CreateIndex
CREATE INDEX "owner_package_requests_requestedPlan_idx" ON "owner_package_requests"("requestedPlan");

-- CreateIndex
CREATE INDEX "owner_package_requests_reviewedById_idx" ON "owner_package_requests"("reviewedById");

-- AddForeignKey
ALTER TABLE "owner_package_requests" ADD CONSTRAINT "owner_package_requests_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "owner_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "owner_package_requests" ADD CONSTRAINT "owner_package_requests_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
