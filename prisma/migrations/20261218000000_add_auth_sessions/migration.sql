BEGIN;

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

ALTER TABLE "auth_sessions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "auth_sessions" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "auth_sessions" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "auth_sessions" FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'service_role') THEN
    REVOKE ALL ON TABLE "auth_sessions" FROM service_role;
  END IF;
END $$;

COMMIT;
