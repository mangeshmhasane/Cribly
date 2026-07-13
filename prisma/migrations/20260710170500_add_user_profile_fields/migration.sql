-- CreateEnum
CREATE TYPE "UserGender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY');

-- AlterTable
ALTER TABLE "users"
ADD COLUMN "gender" "UserGender",
ADD COLUMN "dateOfBirth" TIMESTAMP(3),
ADD COLUMN "state" TEXT,
ADD COLUMN "city" TEXT,
ADD COLUMN "occupation" TEXT,
ADD COLUMN "preferredSharingType" "SharingType";
