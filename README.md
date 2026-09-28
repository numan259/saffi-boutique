# Saffi Boutique

Next.js catalogue and private Studio backed by Supabase Auth, PostgreSQL and private Storage. All 15 imported dresses and 70 photos are connected. Temporary prices are approved for display; final business details remain pending.

## Development

Use Node.js 22.12 or later and pnpm 10. For a new checkout, copy `.env.example` to `.env.local` and configure it. Preserve the existing local configuration. Never commit credentials or place a secret key in a `NEXT_PUBLIC_` variable.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000 or http://localhost:3000/studio/login. Restart by pressing Ctrl+C in the running terminal and running `pnpm dev` again. The current database is already configured: **do not rerun supabase/setup.sql**.

## Verification

```sh
pnpm test
pnpm lint
pnpm build
node --env-file=.env.local scripts/preflight.mjs
node --env-file=.env.local scripts/check-client-secrets.mjs
node --env-file=.env.local scripts/check-database.mjs
```

With the server running, `node --env-file=.env.local scripts/smoke-test.mjs` checks public pages, all published photos and unauthenticated Studio access. Set `SMOKE_BASE_URL` to test a different origin.

## Project map

- `app/`, `components/`, `lib/`: active Next.js application.
- `supabase/`: applied foundation and separate additive upgrades.
- `assets/preview/images/dresses/`: private local import assets, not web-served.
- `dress1/` through `dress15/`: original photos.
- `data/products.preview.json`: import seed, not a public fallback catalogue.
- `client/`, `server/`, `shared/`: retained legacy Vite reference.

Published pages read Supabase with anonymous RLS. Server-only credentials handle validated order inserts. With `PAYMENTS_ENABLED=true` customers pay the full price through Stripe hosted Checkout and only the verified webhook records payment ([payments](docs/payments.md)); otherwise orders are saved as WhatsApp enquiries. Imported dresses use WhatsApp enquiry until actual sizing is configured.

**What is left before launch:** [docs/launch-todo.md](docs/launch-todo.md).

See [phase status](docs/implementation-status.md), [Studio guide](docs/studio-guide.md), [client questions](docs/client-questions.md), [security review](docs/security-review.md) and [deployment instructions](docs/deployment.md). The production Node artifact is tested locally; external hosting and final launch review remain outstanding.
