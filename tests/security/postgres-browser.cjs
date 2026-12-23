/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const { PrismaClient } = require("@prisma/client");
const { randomUUID, randomBytes, scryptSync } = require("node:crypto");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const net = require("node:net");
const path = require("node:path");
const assert = require("node:assert/strict");

let stage = "target validation";
let db, browser, server;
const password = randomUUID(), runId = randomUUID(), secret = randomUUID();
function passwordHash(value) {
  const salt = randomBytes(16);
  const digest = scryptSync(value, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });
  return ["scrypt-v1", salt.toString("base64url"), digest.toString("base64url")].join("$");
}
async function freePort() {
  const listener = net.createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  return port;
}

(async () => {
  if (process.env.CRIBLY_SECURE_SESSION_QA !== "yes") throw new Error("QA opt-in required");
  const url = new URL(process.env.DATABASE_URL || "");
  const schema = url.searchParams.get("schema") || "public";
  if (url.hostname !== "127.0.0.1" || url.pathname !== "/cribly_secure_session_qa" ||
      url.username !== "cribly_qa_local" || !url.port || url.password ||
      (schema !== "public" && !/^qa_auth_acl_[a-f0-9]{32}$/.test(schema))) throw new Error("Unsafe target");
  db = new PrismaClient();
  const identity = await db.$queryRaw`SELECT current_database()='cribly_secure_session_qa'
    AND current_user='cribly_qa_local' AND current_schema()=${schema} AND inet_server_addr()='127.0.0.1'::inet
    AND inet_server_port()=${Number(url.port)} AS valid`;
  if (!identity[0]?.valid) throw new Error("Database identity mismatch");
  const triggers = await db.$queryRaw`SELECT count(*)::int AS count FROM pg_trigger t
    JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE NOT t.tgisinternal AND n.nspname=current_schema()`;
  if (triggers[0].count) throw new Error("Unexpected database triggers");
  stage = "synthetic account provisioning";
  const adminEmail = `browser-admin-${runId}@example.invalid`;
  const ownerEmail = `browser-owner-${runId}@example.invalid`;
  await db.adminUser.create({ data: { email: adminEmail, role: "SUPER_ADMIN", passwordHash: passwordHash(password) } });
  const owner = await db.user.create({ data: {
    email: ownerEmail, role: "OWNER", passwordHash: passwordHash(password),
    ownerProfile: { create: { displayName: "Synthetic browser owner" } },
  } });
  stage = "local server startup";
  const port = await freePort(), origin = `http://127.0.0.1:${port}`;
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP,
    NODE_ENV: "production", NODE_OPTIONS: "--require " + path.join(process.cwd(), "tests/security/block-outbound.cjs").replaceAll("\\", "/"),
    DATABASE_URL: process.env.DATABASE_URL, DIRECT_URL: process.env.DATABASE_URL,
    AUTH_SECRET: secret, NEXT_TELEMETRY_DISABLED: "1",
  };
  server = spawn(process.execPath, [path.join(process.cwd(), "node_modules/next/dist/bin/next"), "start",
    "-H", "127.0.0.1", "-p", String(port)], { env, windowsHide: true, stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    await new Promise(resolve => setTimeout(resolve, 200));
    try { if ((await fetch(origin + "/owner/login")).status === 200) break; } catch {}
    if (i === 99) throw new Error("Local server unavailable");
  }
  browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP 127.0.0.1 127.0.0.1, MAP * ~NOTFOUND"] });
  const context = await browser.newContext();
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  for (const role of ["owner", "admin"]) {
    stage = role + " login";
    await page.goto(origin + "/" + role + "/login");
    stage = role + " email field";
    await page.locator('input[name="email"]').fill(role === "admin" ? adminEmail : ownerEmail);
    stage = role + " password field";
    await page.locator('input[name="password"]').fill(password);
    stage = role + " submit";
    const response = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/" + role + "/login/submit");
    await page.locator('form button[type="submit"]').click();
    stage = role + " login response";
    assert.equal((await response).status(), 303);
    stage = role + " dashboard navigation";
    await page.waitForURL(url => url.pathname === "/" + role + "/dashboard");
    stage = role + " dashboard refresh";
    await page.reload();
    assert.equal(new URL(page.url()).pathname, "/" + role + "/dashboard");
  }
  stage = "logout and replay";
  const adminCookie = (await context.cookies()).find(c => c.name === "__Host-cribly_admin_session");
  stage = "admin cookie acceptance";
  assert.ok(adminCookie);
  stage = "logout button";
  const response = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/logout");
  await page.getByRole("button", { name: "Logout" }).click();
  stage = "logout response";
  assert.equal((await response).status(), 303);
  stage = "logged-out cookie replay";
  const replay = await context.request.get(origin + "/admin/dashboard", {
    headers: { cookie: adminCookie.name + "=" + adminCookie.value }, maxRedirects: 0,
  });
  assert.equal(replay.status(), 307);
  stage = "preserved owner session";
  await page.goto(origin + "/owner/dashboard");
  assert.equal(new URL(page.url()).pathname, "/owner/dashboard");
  stage = "password-change invalidation";
  await db.user.update({ where: { id: owner.id }, data: { passwordHash: passwordHash(randomUUID()) } });
  await page.reload();
  await page.waitForURL(url => url.pathname === "/owner/login");
  console.log("POSTGRES-BROWSER PASS genuine logins, dashboards, logout, replay, role isolation and password-change invalidation");
  await context.close();
})().catch(error => {
  const category = /net::ERR_[A-Z_]+/.exec(String(error?.message))?.[0] || "test assertion or runtime error";
  console.error("POSTGRES-BROWSER FAILED at " + stage + " (" + category + ")");
  process.exitCode = 1;
}).finally(async () => {
  if (browser) await browser.close();
  if (server && server.exitCode === null) { server.kill(); await once(server, "exit"); }
  if (db) await db.$disconnect();
});
