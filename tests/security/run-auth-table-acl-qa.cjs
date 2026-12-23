/* eslint-disable @typescript-eslint/no-require-imports */
const { PrismaClient } = require("@prisma/client");
const { randomUUID } = require("node:crypto");
const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const roles = ["anon", "authenticated", "service_role"];
const tables = ["auth_sessions", "auth_login_attempts"];
const privileges = ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER"];
const schemaName = () => "qa_auth_acl_" + randomUUID().replaceAll("-", "");
const validSchema = value => /^qa_auth_acl_[a-f0-9]{32}$/.test(value);

(async () => {
  if (process.env.CRIBLY_SECURE_SESSION_QA !== "yes") throw new Error("QA opt-in required");
  const url = new URL(process.env.DATABASE_URL || "");
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/cribly_secure_session_qa" ||
      url.username !== "cribly_qa_local" || !url.port || url.password || url.search) {
    throw new Error("Unsafe QA target");
  }
  const db = new PrismaClient();
  try {
    const identity = await db.$queryRaw`SELECT current_database()='cribly_secure_session_qa'
      AND current_user='cribly_qa_local' AND inet_server_addr()='127.0.0.1'::inet
      AND inet_server_port()=${Number(url.port)} AS valid`;
    if (!identity[0]?.valid) throw new Error("QA database identity mismatch");
    const existingRoles = await db.$queryRaw`SELECT count(*)::int AS count FROM pg_roles
      WHERE rolname IN ('anon', 'authenticated', 'service_role')`;
    if (existingRoles[0].count !== 3) throw new Error("QA test roles unavailable");

    async function createSchema() {
      const schema = schemaName();
      if (!validSchema(schema)) throw new Error("Invalid QA schema");
      await db.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
      await db.$executeRawUnsafe('GRANT USAGE ON SCHEMA "' + schema + '" TO anon, authenticated, service_role');
      // The default grants affect only this new isolated QA schema.
      await db.$executeRawUnsafe('ALTER DEFAULT PRIVILEGES IN SCHEMA "' + schema +
        '" GRANT ALL ON TABLES TO anon, authenticated, service_role');
      return schema;
    }
    const schema = await createSchema();
    url.searchParams.set("schema", schema);
    const env = { ...process.env, DATABASE_URL: url.toString(), DIRECT_URL: url.toString() };
    const prismaCli = path.join("node_modules", "prisma", "build", "index.js");
    const migration = spawnSync(process.execPath, [prismaCli, "migrate", "deploy"],
      { env, encoding: "utf8", timeout: 120000 });
    if (migration.status !== 0) throw new Error("Isolated migration failed");

    const rows = await db.$queryRaw`SELECT c.relname, c.relrowsecurity, c.relforcerowsecurity,
      pg_get_userbyid(c.relowner) = current_user AS owned_by_app_role,
      (SELECT count(*)::int FROM pg_policies p WHERE p.schemaname=n.nspname AND p.tablename=c.relname) AS policies,
      EXISTS (SELECT FROM aclexplode(COALESCE(c.relacl,acldefault('r',c.relowner))) a
        WHERE a.grantee=0) AS public_grants
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname=${schema} AND c.relname IN ('auth_sessions','auth_login_attempts')`;
    if (rows.length !== 2 || rows.some(row => !row.relrowsecurity || row.relforcerowsecurity ||
        !row.owned_by_app_role || row.policies !== 0 || row.public_grants)) {
      throw new Error("RLS, ownership or PUBLIC privilege check failed");
    }
    for (const table of tables) for (const role of roles) for (const privilege of privileges) {
      const result = await db.$queryRaw`SELECT has_table_privilege(${role}, format('%I.%I',${schema},${table}),${privilege}) AS allowed`;
      if (result[0].allowed) throw new Error("Unexpected effective role privilege");
    }
    for (const table of tables) {
      for (const privilege of ["SELECT", "INSERT", "UPDATE", "DELETE"]) {
        const owner = await db.$queryRaw`SELECT has_table_privilege(current_user,format('%I.%I',${schema},${table}),${privilege}) AS allowed`;
        if (!owner[0].allowed) throw new Error("Application owner access missing");
      }
      for (const role of roles) {
        let denied = false;
        try {
          await db.$transaction(async tx => {
            await tx.$executeRawUnsafe('SET LOCAL ROLE "' + role + '"');
            await tx.$queryRawUnsafe('SELECT count(*) FROM "' + schema + '"."' + table + '"');
          });
        } catch (error) {
          denied = String(error?.message).toLowerCase().includes("permission denied");
        }
        if (!denied) throw new Error("Direct role read was not denied");
      }
    }
    const migrationCount = await db.$queryRawUnsafe('SELECT count(*)::int AS count FROM "' + schema +
      '"._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL');
    if (migrationCount[0].count !== 28) throw new Error("Unexpected migration count");
    const drift = spawnSync(process.execPath, [prismaCli, "migrate", "diff",
      "--from-schema-datasource", "prisma/schema.prisma",
      "--to-schema-datamodel", "prisma/schema.prisma", "--exit-code"],
      { env, encoding: "utf8", timeout: 120000 });
    if (drift.status !== 0) throw new Error("Isolated schema drift check failed");
    const integration = spawnSync(process.execPath, [
      path.join("node_modules", "vitest", "vitest.mjs"), "run", "tests/integration/secure-sessions.postgres.test.ts",
    ], { env, encoding: "utf8", timeout: 120000 });
    if (integration.status !== 0) throw new Error("Isolated authentication regression failed");

    const probeSchema = await createSchema();
    const psqlEnv = { ...process.env, PGHOST: "127.0.0.1", PGPORT: url.port, PGUSER: "cribly_qa_local",
      PGDATABASE: "cribly_secure_session_qa", PGOPTIONS: "-c search_path=" + probeSchema };
    async function atomicProbe(migrationFile, table) {
      const source = fs.readFileSync(migrationFile, "utf8");
      const tableStart = source.indexOf('CREATE TABLE "' + table + '"');
      const tableEnd = source.indexOf("\n);", tableStart);
      if (tableStart < 0 || tableEnd < 0 || !source.startsWith("BEGIN;") || !source.trimEnd().endsWith("COMMIT;")) {
        throw new Error("Migration transaction structure invalid");
      }
      // Pause after CREATE TABLE, before the security statements, while its transaction is open.
      const split = tableEnd + "\n);".length;
      const sql = source.slice(0, split) + "\nSELECT pg_sleep(3);\n" + source.slice(split);
      const appName = "qa_acl_probe_" + randomUUID().replaceAll("-", "");
      const child = spawn("psql", ["-X", "-w", "-v", "ON_ERROR_STOP=1", "-c", sql], {
        env: { ...psqlEnv, PGAPPNAME: appName }, stdio: "ignore", windowsHide: true,
      });
      const completion = new Promise((resolve, reject) => {
        child.once("error", reject);
        child.once("close", resolve);
      });
      let sleeping = false;
      for (let i = 0; i < 100; i++) {
        const state = await db.$queryRaw`SELECT EXISTS (
          SELECT FROM pg_stat_activity WHERE application_name=${appName} AND wait_event='PgSleep') AS sleeping`;
        if (state[0].sleeping) { sleeping = true; break; }
        if (child.exitCode !== null) break;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      if (!sleeping) { child.kill(); await completion; throw new Error("Atomicity probe did not reach the pause"); }
      const visible = await db.$queryRaw`SELECT to_regclass(format('%I.%I',${probeSchema},${table})) IS NOT NULL AS visible`;
      const status = await completion;
      if (visible[0].visible || status !== 0) throw new Error("Unprotected table was visible before commit");
      const secured = await db.$queryRaw`SELECT c.relrowsecurity AND NOT has_table_privilege('anon',c.oid,'SELECT')
        AND NOT has_table_privilege('authenticated',c.oid,'SELECT')
        AND NOT has_table_privilege('service_role',c.oid,'SELECT') AS valid
        FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname=${probeSchema} AND c.relname=${table}`;
      if (!secured[0]?.valid) throw new Error("Atomicity probe committed an unprotected table");
    }
    await atomicProbe(path.join("prisma", "migrations", "20261218000000_add_auth_sessions", "migration.sql"), "auth_sessions");
    await atomicProbe(path.join("prisma", "migrations", "20261219000000_secure_credentials", "migration.sql"), "auth_login_attempts");

    // Verify access for an actual table owner that is neither superuser nor BYPASSRLS.
    const ownerSchema = await createSchema();
    const ownerRole = await db.$queryRaw`SELECT NOT rolsuper AND NOT rolbypassrls AS valid
      FROM pg_roles WHERE rolname='pg_database_owner'`;
    if (!ownerRole[0]?.valid) throw new Error("Non-superuser QA owner role unavailable");
    await db.$executeRawUnsafe('ALTER SCHEMA "' + ownerSchema + '" OWNER TO pg_database_owner');
    await db.$executeRawUnsafe('ALTER DEFAULT PRIVILEGES FOR ROLE pg_database_owner IN SCHEMA "' + ownerSchema +
      '" GRANT ALL ON TABLES TO anon, authenticated, service_role');
    for (const file of [
      path.join("prisma", "migrations", "20261218000000_add_auth_sessions", "migration.sql"),
      path.join("prisma", "migrations", "20261219000000_secure_credentials", "migration.sql"),
    ]) {
      const sql = 'SET ROLE pg_database_owner; SET search_path TO "' + ownerSchema + '";\n' + fs.readFileSync(file, "utf8");
      const result = spawnSync("psql", ["-X", "-w", "-v", "ON_ERROR_STOP=1", "-c", sql],
        { env: psqlEnv, encoding: "utf8", timeout: 30000 });
      if (result.status !== 0) throw new Error("Non-superuser owner migration failed");
    }
    const ownerWrite = spawnSync("psql", ["-X", "-w", "-v", "ON_ERROR_STOP=1", "-c",
      'BEGIN; SET LOCAL ROLE pg_database_owner; INSERT INTO "' + ownerSchema +
      '"."auth_login_attempts" ("key","windowStart","attempts") VALUES (\'synthetic\',CURRENT_TIMESTAMP,1); ' +
      'SELECT count(*) FROM "' + ownerSchema + '"."auth_login_attempts"; UPDATE "' + ownerSchema +
      '"."auth_login_attempts" SET "attempts"=2 WHERE "key"=\'synthetic\'; DELETE FROM "' + ownerSchema +
      '"."auth_login_attempts" WHERE "key"=\'synthetic\'; INSERT INTO "' + ownerSchema +
      '"."auth_sessions" ("tokenHash","role","subjectId","expiresAt") VALUES (\'synthetic\',\'admin\',\'synthetic\',CURRENT_TIMESTAMP); ' +
      'SELECT count(*) FROM "' + ownerSchema + '"."auth_sessions"; UPDATE "' + ownerSchema +
      '"."auth_sessions" SET "revokedAt"=CURRENT_TIMESTAMP WHERE "tokenHash"=\'synthetic\'; DELETE FROM "' + ownerSchema +
      '"."auth_sessions" WHERE "tokenHash"=\'synthetic\'; ROLLBACK;'],
      { env: psqlEnv, encoding: "utf8", timeout: 30000 });
    if (ownerWrite.status !== 0) throw new Error("Non-superuser owner write failed");
    const ownership = await db.$queryRaw`SELECT count(*)::int AS count FROM pg_class c
      JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname=${ownerSchema}
      AND c.relname IN ('auth_sessions','auth_login_attempts') AND c.relrowsecurity
      AND NOT c.relforcerowsecurity AND pg_get_userbyid(c.relowner)='pg_database_owner'`;
    if (ownership[0].count !== 2) throw new Error("Non-superuser table owner check failed");
    console.log("AUTH-TABLE-QA PASS: 28 migrations, no drift, role denials, owner access, authentication and atomic visibility");
    console.log("QA_SCHEMA=" + schema);
  } finally {
    await db.$disconnect();
  }
})().catch(() => {
  console.error("AUTH-TABLE-QA FAILED; inspect the isolated QA environment privately.");
  process.exitCode = 1;
});
