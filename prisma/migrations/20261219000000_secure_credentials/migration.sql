ALTER TABLE "auth_sessions" ADD COLUMN "credentialTag" TEXT;
CREATE TABLE "auth_login_attempts" (
  "key" TEXT NOT NULL,
  "windowStart" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL,
  CONSTRAINT "auth_login_attempts_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "auth_login_attempts_windowStart_idx" ON "auth_login_attempts"("windowStart");
