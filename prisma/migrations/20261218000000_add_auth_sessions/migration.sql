CREATE TYPE "AuthSessionRole" AS ENUM ('owner', 'admin');

CREATE TABLE "auth_sessions" (
    "tokenHash" TEXT NOT NULL,
    "role" "AuthSessionRole" NOT NULL,
    "subjectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("tokenHash")
);

CREATE INDEX "auth_sessions_role_subjectId_idx" ON "auth_sessions"("role", "subjectId");
CREATE INDEX "auth_sessions_expiresAt_idx" ON "auth_sessions"("expiresAt");
