# Secure session migration and deployment

This change keeps customer authentication contained. Owner and administrator sessions use separate opaque, random, host-only cookies. Only keyed token digests are stored in the new auth_sessions table; database records enforce role, expiration and revocation. Every protected request also checks the current account state and role or permission. A missing AUTH_SECRET in production fails closed.

## Compatibility and cutover

Existing signed and legacy cookies are not accepted by the new implementation. All administrators and owners must sign in again. Sessions are independent for cribly.in, www.cribly.in and each Vercel hostname, so signing in or out on one host does not sign the user in or out on another. A logout revokes the presented session for that role; an administrator should revoke other sessions separately when needed. Customer login and registration remain unavailable.

The migration is additive: it creates an auth_sessions table, an enum and indexes without editing existing account data. Expired or revoked records need a future, controlled retention and cleanup policy. Never remove the table while the new version is running.

Both authentication tables enable row-level security without public policies. Each table is created and secured within its migration transaction, and PUBLIC, anon, authenticated and service_role privileges are revoked when those roles exist. The application uses its Prisma database connection, not service_role, for these tables. Verify the actual application database role can perform the required operations; if it is not the table owner, provide narrowly scoped, reviewed access and RLS policies. Verify effective privileges and actual Data API denial in the target environment.

The two authentication migration files were amended before application in any shared environment. Never rewrite an applied migration; verify migration histories and checksums in every target before deployment.

## Deployment sequence

1. Review and test the migration against an isolated database with production-like permissions, engine and connection-pool settings. Back up and review the recovery procedure.
2. Verify a strong AUTH_SECRET is present in the target runtime without displaying or changing it, and verify exact HTTPS Origin and Host handling on the real hosting proxy. Reauthentication is expected.
3. With explicit deployment approval, apply the reviewed migration to the intended database using the project's established migration deployment procedure before serving the new application.
4. Coordinate a cutover that prevents old application instances from accepting legacy cookies after the new release starts. Mixed old and new instances would allow old authentication behavior to remain reachable. Avoid routing traffic to old code during rollback.
5. Verify owner and administrator login, protected pages, account status checks, logout and replay rejection on each intended hostname. Confirm public browsing works and customer authentication stays blocked.

For rollback, retain the additive table and customer containment. An old application version may accept legacy signed cookies and may not honor revocations made by the new version; do not route traffic back to it without a separately approved mitigation that rejects old sessions. Consider a temporary authentication outage until a safe rollback is ready.

## Operational limits

Revocation is per session token currently presented, not a global per-account or cross-host logout. Session records are not automatically pruned. Database outages reject authentication; monitoring and an operational recovery plan are needed. Proxy Origin/Host behavior and the migration must be validated in the target environment before release. Cookie deletion of historical domain variants is best effort; legacy cookies are ignored regardless of deletion.

## Password migration and account recovery

New credentials use versioned scrypt with random salts. A qualifying legacy credential is upgraded after successful verification; legacy passwords shorter than 16 characters and placeholder development records require a controlled reset. New passwords require at least 16 characters. Password changes invalidate existing sessions through the credential binding.

A signed-in super administrator can reset owner or administrator passwords after reauthentication and recording a support reference. The reset updates the credential, revokes the account's sessions, and writes an audit event in one transaction. Verify the account holder outside the application and deliver the replacement securely. If no super administrator can sign in, use a separately reviewed and tested break-glass procedure; do not re-enable the old verifier.

A persistent per-role and per-account limiter permits ten attempts per fifteen-minute window, including successful attempts. It does not provide global or IP-based throttling. Plan monitoring, retention, recovery from targeted lockouts, and an independent edge abuse-control policy.

All earlier cookies and unbound session records are rejected. Prevent old deployments, including direct deployment URLs, from accepting legacy authentication before release. Simultaneous logins from one prior session may both create new valid sessions; the earlier token is revoked, but this is not a single-session guarantee.

For isolated local verification, tests/security/run-auth-table-acl-qa.cjs requires the explicit QA opt-in and a verified loopback-only QA database. It creates fresh QA schemas, simulates schema-scoped default grants, runs migrations and authentication tests, checks effective privileges, and tests transactional visibility. It does not change global database privileges; test schemas are retained for review.
