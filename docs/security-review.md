# Security review

Reviewed 2026-09-20. This records checks performed and remaining work, not a blanket guarantee.

## Implemented and checked

- Public catalogue reads use an anonymous client and published-only RLS. Studio requires a verified Auth user plus the configured admin identity; user-editable metadata does not grant access.
- Storage is private. Public photo requests check current RLS visibility before using cached derivatives. Old web-served import copies were moved into private local assets.
- Server credentials stay server-only. The asset scanner found no configured secret in 27 built browser/public files.
- Orders validate product, price and options on the server, preserve immutable snapshots, and use unique idempotency keys for retries. Anonymous order reads/writes are denied by database grants/RLS.
- Request sizes are bounded, uploads are decoded/re-encoded with pixel and file-size limits, and image processing/cache concurrency is bounded.
- Errors log allowlisted event names and sanitized codes, not customer payloads, keys or signed URLs.
- Security headers restrict framing, object embedding and browser permissions. This is not a full script-src CSP.
- Production dependency audit reports zero known vulnerabilities after dependency cleanup and the Sharp update. Development/legacy packages are outside that result.
- Automated PostgreSQL tests cover authorization, private drafts, protected order fields and the prepared gallery upgrade. Live temporary data tests checked order retry behavior and gallery operations; fixtures were removed.

## Remaining before production acceptance

- Apply `supabase/gallery-hardening.sql`. It adds parent-row locking, stale-order checks and durable cleanup jobs. Before that, the app uses the existing gallery fallback; avoid concurrent gallery edits.
- Configure shared rate limiting and trusted proxy IP handling on the selected host. The current per-process order limiter does not protect multiple instances as one fleet.
- Confirm customer privacy wording, retention/deletion procedure and business contact with the client. Do not invent legal policies.
- Verify database and image-object backups and a restore exercise in the owning Supabase account.
- Check managed-platform security advisors, production Auth redirect/email settings and signed-in browser/mobile acceptance.
- Keep indexing disabled until the HTTPS domain and content are approved.

See [deployment](deployment.md), [status](implementation-status.md) and [Studio guide](studio-guide.md).

Additional live check: a temporary draft photo returned 404, became accessible when published, and returned 404 immediately after unpublishing even with a warm derivative cache. Its temporary database records and Storage object were removed afterward.
