# Local containment regression harness

Run from the hotfix worktree in Windows PowerShell with Node, Git, tar, robocopy, Git for Windows OpenSSL and the existing project dependencies installed.

```powershell
npm.cmd test
npm.cmd run lint
node node_modules/typescript/bin/tsc --noEmit --incremental false
node tests/security/browser-regression.cjs
```

The browser script creates a temporary directory, exports the exact baseline commit, copies installed dependencies, and builds baseline and hotfix separately. It generates a short-lived local certificate, random synthetic signing material and a random fixture password. A Prisma substitute is preloaded and the database address points to an unreachable loopback port. It runs two local servers behind a loopback HTTPS proxy. Chromium maps the two Cribly hostnames to loopback and blocks all other requests. Historical action replays use an explicit 127.0.0.1 HTTPS connection. The proxy normalizes internal local-server redirect authorities to the test origin without modifying cookies. It never contacts the live domain or a live database.

The fixture deliberately replaces database access and must never be used for a real deployment. Browser results exercise the Next.js build and real Chromium cookie acceptance, but do not prove real Vercel routing or real database behavior. The script uses system temp space and copies node_modules, so allow several minutes and adequate disk space. Temporary certificate and fixtures are deleted after normal completion. The `CRIBLY_QA_EXISTING_TMP` and `CRIBLY_QA_KEEP_TMP` options are diagnostic only. A reused directory must be one created by this script under the system temporary directory. Delete a deliberately retained test directory only after verifying its absolute path.

The endpoint unit tests deliberately use database and external-service mocks that fail if called. Anonymous public inquiry and request-lead flows remain outside the protected-customer matrix because they intentionally support unauthenticated submissions.
