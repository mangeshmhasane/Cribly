BEGIN;

ALTER TABLE "auth_sessions" ADD COLUMN "credentialTag" TEXT;
CREATE TABLE "auth_login_attempts" (
  "key" TEXT NOT NULL,
  "windowStart" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL,
  CONSTRAINT "auth_login_attempts_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "auth_login_attempts_windowStart_idx" ON "auth_login_attempts"("windowStart");

ALTER TABLE "auth_login_attempts" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "auth_login_attempts" FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE "auth_login_attempts" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE "auth_login_attempts" FROM authenticated;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'service_role') THEN
    REVOKE ALL ON TABLE "auth_login_attempts" FROM service_role;
  END IF;
END $$;

COMMIT;
