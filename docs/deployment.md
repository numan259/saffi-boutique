# Deployment preparation

The application is packaged for a standard Node.js 22 server. It uses native
Sharp image processing, server actions, streamed uploads and Supabase Auth.
The standalone build is ready for runtime testing; no external deployment has
been created. Hosting account, domain, legal/privacy details and launch review
remain outstanding.

## Build and package

1. Install with `pnpm install --frozen-lockfile`.
2. Configure the public site URL, Supabase URL, publishable key and WhatsApp number
   before building. Next.js embeds `NEXT_PUBLIC_` values into browser assets.
3. Run `pnpm test`, `pnpm lint`, `pnpm build`.
4. Run `node scripts/prepare-standalone.mjs` to copy static assets into the server package.
5. Run `node --env-file=.env.local scripts/check-client-secrets.mjs` locally.
6. Run `node --env-file=.env.local scripts/preflight.mjs --launch` against the
   intended launch environment. Never print or commit the secret values.

Start the artifact with `node .next/standalone/server.js`, providing environment
variables through the host. Local testing can use Node's `--env-file=.env.local`.
The host must set PORT and bind HOSTNAME appropriately, terminate HTTPS, permit
20 MB requests, and allow enough processing time for image uploads. Large upload
requests may not fit a serverless host's default limits; verify those before choosing it.

The Dockerfile provides an optional multi-stage Node deployment. Only public values
are build arguments. Inject `SUPABASE_SECRET_KEY` and `STUDIO_ADMIN_USER_ID` at
runtime. The Docker build context excludes environment files and source photos.
Docker itself still needs testing on the chosen host.

This is not a static site. The Sites/Cloudflare Workers path needs a separate
runtime adapter and a replacement for native Sharp processing; do not upload this
Node artifact to Workers as if it were compatible. A host has not been selected.

## Before launch

- Run `supabase/gallery-hardening.sql` once in a new Supabase SQL Editor query.
  Existing gallery controls continue to work before this upgrade, but transactional
  concurrency protection and durable file-cleanup jobs activate only afterward.
- Add the exact HTTPS `/auth/callback` URL to Supabase Auth redirect URLs. Confirm
  email delivery and the assigned account login/logout on the deployed origin.
- Configure shared request limiting at the trusted reverse proxy/edge; the current
  in-memory order limiter is not shared across instances. Strip untrusted forwarded
  IP headers at that boundary. Do not enable a public deployment with unlimited
  unauthenticated order requests.
- Verify allowed sizes/custom options and privacy/contact/retention policies with
  the client. Orders persist personal measurements and contact information.
- Verify database and Storage backup/restore procedures in the Supabase account;
  a database backup alone is not evidence of image-object backups.
- Complete signed-in Studio and customer-flow checks on the real host and phones.
- Keep `INDEXING_ENABLED=false` until the real HTTPS domain and launch content
  are approved. Then rebuild with `INDEXING_ENABLED=true`; robots and sitemap
  will permit public pages while excluding Studio/Auth/order state.
- Verify a published product's title, canonical URL, social image and WhatsApp link.

## Rollback

Retain the last known-good application artifact and its public build configuration.
Redeploy that artifact if an application release fails. Do not drop tables, reset
reference counters or replay `setup.sql`. Database upgrades are additive and need
their own reviewed rollback; a code rollback must not erase customer enquiries.

## Storage, domain and recovery operations

Imported objects use `dressN/order-contenthash.webp`; newly uploaded objects use a product UUID and random file identifier. Public pages address image database IDs through `/api/catalogue-images/...`. Keep the bucket private. Original local photos are separate from both the private import assets and remote Storage.

After selecting a host, configure the domain using that host's DNS targets, choose one canonical hostname, redirect its alternate hostname, and verify HTTPS before changing `NEXT_PUBLIC_SITE_URL`. Rebuild after changing public environment variables. Pass `INDEXING_ENABLED` consistently at build and runtime because static page metadata is produced during the build.

Record the account owner, backup schedule, retention period and restoration steps privately. Test restoring a database backup into a separate project and restoring its image objects without overwriting production. Compare product/image counts and inspect a draft and published image before accepting the recovery procedure. Do not assume the database backup contains Storage file bytes.
