/* eslint-disable @typescript-eslint/no-require-imports */
const { randomUUID } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { PrismaClient } = require("@prisma/client");
const path = require("node:path");

// Creates and retains a fresh synthetic schema. It cannot target production.
(async () => {
  if (process.env.CRIBLY_BREAKGLASS_QA !== "yes") throw new Error("QA opt-in required");
  const url = new URL(process.env.DATABASE_URL || "");
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/cribly_secure_session_qa" ||
      url.username !== "cribly_qa_local" || url.password || !url.port || url.search) {
    throw new Error("Unsafe QA target");
  }
  const db = new PrismaClient();
  try {
    const identity = await db.$queryRaw`SELECT current_database()='cribly_secure_session_qa'
      AND current_user='cribly_qa_local' AND inet_server_addr()='127.0.0.1'::inet
      AND inet_server_port()=${Number(url.port)} AS valid`;
    if (!identity[0]?.valid) throw new Error("QA database identity mismatch");
    const schema = "qa_breakglass_" + randomUUID().replaceAll("-", "");
    if (!/^qa_breakglass_[a-f0-9]{32}$/.test(schema)) throw new Error("Invalid schema");
    await db.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
    url.searchParams.set("schema", schema);
    const env = { ...process.env, DATABASE_URL: url.toString(), DIRECT_URL: url.toString(),
      CRIBLY_BREAKGLASS_SCHEMA: schema };
    const prisma = spawnSync(process.execPath,
      [path.join("node_modules", "prisma", "build", "index.js"), "migrate", "deploy"],
      { env, encoding: "utf8", timeout: 120000 });
    if (prisma.status !== 0) throw new Error("QA schema migration failed");
    const test = spawnSync(process.execPath,
      [path.join("node_modules", "vitest", "vitest.mjs"), "run", "tests/integration/breakglass.postgres.test.ts"],
      { env, encoding: "utf8", timeout: 120000 });
    if (test.status !== 0) throw new Error("QA recovery tests failed");
    console.log("BREAKGLASS-QA PASS: locked super admins, rollback, audited recovery and session invalidation");
  } finally {
    await db.$disconnect();
  }
})().catch(() => {
  console.error("BREAKGLASS-QA FAILED; inspect the isolated QA environment privately.");
  process.exitCode = 1;
});
