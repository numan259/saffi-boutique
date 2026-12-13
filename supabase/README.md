# Supabase database

The current project's `setup.sql` foundation and `assign-studio-admin.sql` assignment have already been applied. **Do not rerun setup.sql.** The user confirmed sign-in/sign-out for the configured Studio administrator.

The website now reads the live published catalogue and saves eligible enquiries. Private Storage contains the imported photos. Public access uses an RLS-checked image route, not public bucket URLs.

## Pending additive upgrade

Run the entire `gallery-hardening.sql` in a new SQL Editor query as postgres. It adds transaction-safe gallery reorder/delete functions and persistent cleanup jobs. Existing photo controls work before the upgrade; the stronger functions activate automatically afterward. Avoid simultaneous gallery edits until applied. This script has passed local PostgreSQL tests but has not yet been applied to the remote project.

## Baseline and access

`setup.sql` is a transactional one-time bootstrap, not a CLI-applied migration. It creates products/images/orders, constraints, RLS, a private image bucket, singleton Studio allowlist and atomic monthly AF references. Preserve it as the baseline. Before adopting CLI migrations, reconcile migration history with the live schema rather than replaying setup.

Only one Studio account is currently allowed. Replacing the account requires an intentional transfer; supporting multiple admins requires changing both database and application authorization. Do not grant access to every signed-in user. See [login guide](../docs/studio-login.md).

## Verification and operation

`pnpm test` executes the exact schema and upgrade SQL in PGlite with local Auth/Storage stand-ins. Tests cover grants/RLS, draft visibility, references/idempotency, protected order fields, gallery concurrency guards and cleanup. These do not replace managed Auth/Storage and deployed-browser checks.

The monthly reference capacity is 9,999; overflow fails instead of generating duplicate references. Never reset counters or delete real customer enquiries to make a test pass. Database backups and Storage object backups must both be verified. See [deployment](../docs/deployment.md) and [security review](../docs/security-review.md).

Update: the user has now applied gallery-hardening.sql successfully. The live cleanup RPC is available and denies anonymous access. No need to rerun the upgrade; signed-in acceptance testing remains.

## Pending: payments upgrade (2026-09-28)

Run the entire `payments-upgrade.sql` once in a new SQL Editor query as postgres,
**before deploying the matching code**. It is additive and transactional: existing
orders become `payment_status = 'enquiry'` (never assumed paid). Verify with
`node --env-file=.env.local scripts/check-database.mjs`. Tested in
`tests/payments-database.test.ts`. See [payments](../docs/payments.md).
