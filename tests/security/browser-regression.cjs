/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
const { spawn, spawnSync } = require("node:child_process");
const { once } = require("node:events");
const crypto = require("node:crypto");
const fs = require("node:fs");
const https = require("node:https");
const http = require("node:http");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = process.cwd();
const fixture = path.join(root, "tests/security/prisma-fixture.cjs");
const reuse = process.env.CRIBLY_QA_EXISTING_TMP;
const temp = reuse || fs.mkdtempSync(path.join(os.tmpdir(), "cribly-qa-"));
if (path.dirname(temp) !== os.tmpdir() || !path.basename(temp).startsWith("cribly-qa-")) {
  throw new Error("Invalid isolated test directory");
}
const trace = path.join(temp, "trace");
const secret = crypto.randomUUID();
const password = crypto.randomUUID();
const children = [];
let browser, proxy;
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", windowsHide: true, ...options });
  if (result.status !== 0) throw new Error(command + " failed with " + result.status + "\n" + (result.stderr || "").slice(-2500));
}
async function port() {
  const listener = net.createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const n = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  return n;
}
async function start(dir, p, env) {
  const child = spawn(process.execPath, ["--require", fixture, path.join(dir, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", String(p)], {
    cwd: dir, env, stdio: "ignore", windowsHide: true,
  });
  children.push(child);
  for (let i = 0; i < 100; i++) {
    await new Promise(resolve => setTimeout(resolve, 200));
    try { if ((await fetch(`http://127.0.0.1:${p}/owner/login`)).status === 200) return; } catch {}
  }
  throw new Error("local test server did not start");
}
(async () => {
  const archive = path.join(temp, "baseline.tar");
  const baseline = path.join(temp, "baseline");
  if (!reuse) {
    fs.mkdirSync(baseline);
    run("git", ["archive", "--format=tar", "--output=" + archive, "12ff359f70bbd8a8b791875ac28c567eefab6347"]);
    run("tar", ["-xf", archive, "-C", baseline]);
    const copied = spawnSync("robocopy", [path.join(root, "node_modules"), path.join(baseline, "node_modules"), "/E", "/NFL", "/NDL", "/NJH", "/NJS", "/NP"], { stdio: "ignore", windowsHide: true });
    if (copied.status > 7) throw new Error("dependency copy failed");
  } else if (!fs.existsSync(path.join(baseline, ".next/BUILD_ID"))) {
    throw new Error("Isolated baseline build is incomplete");
  }
  const openssl = "C:/Program Files/Git/usr/bin/openssl.exe";
  const key = path.join(temp, "key.pem"), cert = path.join(temp, "cert.pem");
  run(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost", "-keyout", key, "-out", cert]);
  const unreachableDatabase = new URL("postgresql:" + "//127.0.0.1");
  unreachableDatabase.port = "1";
  unreachableDatabase.pathname = "/cribly_dev";
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP, DATABASE_URL: unreachableDatabase.toString(), DIRECT_URL: unreachableDatabase.toString(),
    AUTH_SECRET: secret, CRIBLY_FIXTURE_PASSWORD: password, CRIBLY_FIXTURE_TRACE: trace,
    NODE_OPTIONS: "--require " + fixture.replaceAll("\\", "/") };
  if (!reuse) {
    run(process.execPath, [path.join(baseline, "node_modules/next/dist/bin/next"), "build"], { cwd: baseline, env });
    run(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "build"], { cwd: root, env });
  }

  const basePort = await port(), hotPort = await port();
  await start(baseline, basePort, env);
  await start(root, hotPort, env);
  let upstream = basePort;
  proxy = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
    if (!["cribly.in", "www.cribly.in", "cribly-chi.vercel.app"].includes(req.headers.host.split(":")[0])) { res.writeHead(403); res.end(); return; }
    const relay = http.request({ host: "127.0.0.1", port: upstream, path: req.url, method: req.method,
      headers: { ...req.headers, "x-forwarded-proto": "https" } }, response => {
      const headers = { ...response.headers };
      // Next's local listener constructs redirects with its internal loopback URL.
      // Model the public proxy's external authority without changing cookies.
      if (headers.location) {
        const destination = new URL(headers.location, "https://" + req.headers.host);
        if (["127.0.0.1", "localhost"].includes(destination.hostname)) {
          headers.location = "https://" + req.headers.host + destination.pathname + destination.search;
        }
      }
      res.writeHead(response.statusCode, headers); response.pipe(res);
    });
    relay.on("error", () => {
      if (!res.headersSent && !res.destroyed) res.writeHead(502);
      if (!res.destroyed) res.end();
    });
    req.pipe(relay);
  }).listen(0, "127.0.0.1");
  await once(proxy, "listening");
  browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP cribly.in 127.0.0.1, MAP www.cribly.in 127.0.0.1, MAP cribly-chi.vercel.app 127.0.0.1, MAP * ~NOTFOUND"] });
  const origin = "https://cribly.in:" + proxy.address().port;
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  await ctx.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.protocol === "https:" && ["cribly.in", "www.cribly.in", "cribly-chi.vercel.app"].includes(url.hostname) && url.port === String(proxy.address().port)) return route.continue();
    return route.abort();
  });
  const page = await ctx.newPage();
  const captured = [];
  page.on("request", request => {
    if (request.method() === "POST" && request.headers()["next-action"]) captured.push({
      url: request.url(), headers: request.headers(), body: request.postData(),
    });
  });
  await page.clock.install();
  await page.goto(origin + "/");
  await page.locator('input[name="phone"]').waitFor({ state: "visible" });
  await page.locator('input[name="phone"]').fill("9000000000");
  await page.locator('input[type="checkbox"]').check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.locator('input[name="otp"]').waitFor();
  await page.clock.fastForward(35000);
  await page.getByRole("button", { name: "Resend by SMS" }).click();
  await page.waitForTimeout(1000);
  const oldValidation = spawnSync("git", ["show", "12ff359:src/features/public/auth/validation.ts"], { cwd: root, encoding: "utf8" });
  const testOtp = oldValidation.stdout.match(/DEV_USER_OTP\s*=\s*"([0-9]+)"/)[1];
  await page.locator('input[name="otp"]').fill(testOtp);
  await page.getByRole("button", { name: "Verify OTP" }).click();
  await page.locator('input[name="firstName"]').waitFor();
  await page.locator('input[name="firstName"]').fill("Fixture");
  await page.locator('input[name="lastName"]').fill("Account");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.waitForTimeout(1000);
  assert.equal(captured.length, 4, "all four baseline actions captured");
  upstream = hotPort;
  fs.writeFileSync(trace, "");
  for (const request of captured) {
    const headers = { ...request.headers };
    delete headers["content-length"]; delete headers.cookie;
    const response = await new Promise((resolve, reject) => {
      const req = https.request({
        hostname: "127.0.0.1", port: proxy.address().port,
        path: new URL(request.url).pathname, method: "POST", rejectUnauthorized: false,
        headers: { ...headers, host: new URL(request.url).host },
      }, res => {
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode, cookies: res.headers["set-cookie"] || [] }));
      });
      req.on("error", reject);
      req.end(request.body);
    });
    assert.ok(response.status >= 400, "stale request rejected");
    assert.equal(response.cookies.length, 0);
  }
  assert.equal(fs.readFileSync(trace, "utf8"), "", "stale action did not access mocked DB");
  console.log("STALE-01 PASS all four captured baseline actions rejected after cutover");

  for (const host of ["cribly.in", "www.cribly.in", "cribly-chi.vercel.app"]) {
    const current = "https://" + host + ":" + proxy.address().port;
    const session = await browser.newContext({ ignoreHTTPSErrors: true });
    await session.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.protocol === "https:" && ["cribly.in", "www.cribly.in", "cribly-chi.vercel.app"].includes(url.hostname) && url.port === String(proxy.address().port)) return route.continue();
      return route.abort();
    });
    const p = await session.newPage();
    for (const role of ["owner", "admin"]) {
      await p.goto(current + "/" + role + "/login");
      await p.locator('input[name="email"]').fill("b@example.invalid");
      await p.locator('input[name="password"]').fill(password);
      const response = p.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/" + role + "/login/submit");
      await p.locator('form button[type="submit"]').click();
      assert.equal((await response).status(), 303);
      await p.waitForURL(url => url.pathname === "/" + role + "/dashboard");
      assert.ok((await session.cookies(current)).some(c => c.name === "__Host-cribly_" + role + "_session"));
      await p.reload(); assert.equal(new URL(p.url()).pathname, "/" + role + "/dashboard");
    }
    for (const role of ["owner", "admin"]) {
      const cookieName = "__Host-cribly_" + role + "_session";
      const prior = (await session.cookies(current)).find(c => c.name === cookieName);
      await p.evaluate(async ({ role, password }) => {
        const body = new URLSearchParams({ email: "a@example.invalid", password });
        await fetch("/" + role + "/login/submit", { method: "POST", body, redirect: "manual" });
      }, { role, password });
      const active = (await session.cookies(current)).find(c => c.name === cookieName);
      assert.notEqual(active.value, prior.value, "account switch rotated session");
      async function replay(value) {
        return new Promise((resolve, reject) => {
          const req = https.request({
            hostname: "127.0.0.1", port: proxy.address().port,
            path: "/" + role + "/dashboard", method: "GET", rejectUnauthorized: false,
            headers: { host: new URL(current).host, cookie: cookieName + "=" + value },
          }, res => { res.resume(); res.on("end", () => resolve(res.statusCode)); });
          req.on("error", reject); req.end();
        });
      }
      assert.equal(await replay(prior.value), 307, "old session replay denied after switch");
      fs.writeFileSync(trace, "");
      await p.goto(current + "/" + role + "/dashboard");
      assert.equal(new URL(p.url()).pathname, "/" + role + "/dashboard");
      assert.ok(fs.readFileSync(trace, "utf8").includes(role + " A"), "server authorizes switched account");
      const logoutResponse = p.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/logout");
      await p.getByRole("button", { name: "Logout" }).click();
      const logoutResult = await logoutResponse;
      assert.equal(logoutResult.status(), 303);
      const deletionHeaders = (await logoutResult.headersArray())
        .filter(h => h.name.toLowerCase() === "set-cookie").map(h => h.value);
      const legacyDeletes = deletionHeaders.filter(h => h.startsWith("pg_finder_session="));
      assert.equal(legacyDeletes.length, host.endsWith("cribly.in") ? 2 : 1, "both eligible legacy cookie scopes are sent");
      assert.ok(legacyDeletes.every(h => /path=\//i.test(h) && /max-age=0/i.test(h)));
      await p.waitForURL(url => url.pathname === "/" + role + "/login");
      assert.equal(await replay(active.value), 307, "logged-out session replay denied");
      const other = role === "owner" ? "admin" : "owner";
      assert.ok((await session.cookies(current)).some(c => c.name === "__Host-cribly_" + other + "_session"));
      await p.locator('input[name="email"]').fill("b@example.invalid");
      await p.locator('input[name="password"]').fill(password);
      await p.locator('form button[type="submit"]').click();
      await p.waitForURL(url => url.pathname === "/" + role + "/dashboard");
    }
    console.log("SESSION-01 PASS account switching, logout, replay rejection and role isolation on " + host);
    await p.goto(current + "/owner/dashboard"); assert.equal(new URL(p.url()).pathname, "/owner/dashboard");
    await p.goto(current + "/admin/dashboard"); assert.equal(new URL(p.url()).pathname, "/admin/dashboard");
    await p.goto(current + "/account");
    await p.waitForURL(url => url.pathname === "/");
    for (const role of ["owner", "admin"]) {
      assert.ok((await session.cookies(current)).some(c => c.name === "__Host-cribly_" + role + "_session"));
    }
    console.log("ROLE-01 PASS genuine cookies, dashboards, refresh, role isolation and customer denial on " + host);
    await p.goto(current + "/");
    await p.getByRole("button", { name: /login/i }).first().click();
    assert.ok((await p.getByRole("dialog").innerText()).includes("Customer login and registration are temporarily unavailable"));
    await p.getByRole("button", { name: "Close login popup" }).click();
    await p.goto(current + "/pgs");
    assert.ok(await p.getByRole("button", { name: /update search/i }).isVisible());
    await p.goto(current + "/pgs/fixture"); assert.ok((await p.locator("body").innerText()).includes("Synthetic property"));
    await p.locator('header a[href="/"]').first().click();
    await p.waitForURL(url => url.pathname === "/");
    await p.goto(current + "/pgs");
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await p.getByRole("button", { name: /filters/i }).click();
    const sheet = p.getByRole("dialog", { name: /mobile filters/i });
    await sheet.getByText("Verified PG").click();
    await sheet.getByText("Women").click();
    await sheet.getByRole("button", { name: /^show properties$/i }).click();
    await p.waitForURL(url => url.searchParams.get("quickFilter") === "VERIFIED" &&
      url.searchParams.get("genderAllowed") === "FEMALE");
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    console.log("PUBLIC-01 PASS homepage, navigation, search, mobile filters, layout, popup and synthetic detail on " + host);
    await session.close();
  }
  await ctx.close();
})().catch(error => { console.error(error.stack); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  if (proxy) await new Promise(resolve => proxy.close(resolve));
  for (const child of children) {
    if (child.exitCode === null) { child.kill(); await once(child, "exit"); }
  }
  if (!process.env.CRIBLY_QA_KEEP_TMP && path.dirname(temp) === os.tmpdir() && path.basename(temp).startsWith("cribly-qa-")) fs.rmSync(temp, { recursive: true, force: true });
});
