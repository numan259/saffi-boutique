# Launch TODO — what is left

Updated 2026-09-28. The code for the [production launch plan](../Saffi%20Boutique%20-%20Production%20Launch%20Plan.md)
is built and tested. What remains is **answers and accounts**, plus a few
mechanical steps. Each item says exactly where the answer goes.

Decisions already made: **100% payment upfront** via Stripe hosted Checkout
(no deposit/balance), **shipping included** in the price, USD, delivery to
Europe and the USA, 2–3 weeks production.

## 1. Do first (15 minutes, unblocks everything)

- [x] Database upgrade applied and verified (2026-09-28).
- [x] Logo saved (`public/brand/Logo.jpg`). Emblem, footer logo, favicon, phone
      icon and social preview image are generated from it by
      `node scripts/prepare-brand.mjs`. Rerun that script if the logo changes.
- [x] All 15 published dresses offer S/M/L/XL and custom measurements (2026-09-28).

## 2. Answers needed from the business

| # | Question | Where it goes |
|---|----------|---------------|
| 1 | **Confirm the legal seller.** Provisionally "Shabbir Saffi, trading as Saffi Boutique". The Stripe account must be in *that* name with *their* bank, in a Stripe-supported country (not Pakistan). | Create the Stripe account; `lib/business.ts` → `legalName` |
| 2 | Business postal address | `lib/business.ts` → `address` |
| 3 | Support email for customers | `lib/business.ts` → `supportEmail` |
| 4 | Which country's law the terms follow (e.g. "England and Wales") | `lib/business.ts` → `governingLaw` |
| 5 | Exact delivery countries (a draft list of the USA, EU, UK, Norway, Switzerland and Iceland is in place) | `lib/commerce.ts` → `shippingCountries` |
| 6 | Duties wording: customer pays duties on arrival? | `lib/commerce.ts` → `dutiesNote` |
| 7 | ✅ Cancellation decided: 100% refund before fabric is cut, 75% after. Still a draft: the fault rule (report within 14 days → alteration, remake or refund). **Legal check:** EU/UK law gives a 14-day cancellation right for online orders. The exemption covers pieces made to the customer's own measurements, but may not cover standard S/M/L/XL sizes. | `lib/business.ts` → `cutFabricRefundPercent`, `reportProblemDays` |
| 8 | How long to keep customer data (draft: 24 months) | `lib/business.ts` → `retentionMonths` |
| 9 | ✅ S/M/L/XL set. The size chart uses a published Kuchi dress chart ([seengar.com](https://seengar.com/size-chart/)). Ask the maker to confirm or adjust the numbers. | `lib/orders/measurements.ts` → `sizeChart` |
| 10 | ✅ Custom measurements on: bust, waist, hips, shoulder, sleeve, length, height (standard dressmaking set). Ask the maker whether any should be dropped. | `lib/orders/measurements.ts` → `measurementFields` |
| 11 | Can customisations (colour, sleeve…) change the price? If yes, those need a quote on WhatsApp, not checkout. Today they are free-text notes at the fixed price. | Studio → Products → customisable options |
| 12 | Final names, prices, fabrics of all 15 dresses | Studio → Products |
| 13 | Domain name, social links, maker story/photo | host DNS; `components/public-content.tsx` |

When 1–4 and 7 are settled and the pages have been reviewed (by a lawyer or
someone who knows consumer law), set `policiesReviewed: true` in `lib/business.ts`.
Until then the policy pages show "This policy is being finalised" and **live**
Stripe keys are refused.

## 3. Stripe (follow [payments.md](payments.md))

- [ ] Create the account in the seller's name; complete verification.
- [ ] Test mode: add keys to `.env.local`, `PAYMENTS_ENABLED=true`, run the
      **test checklist** in payments.md end to end (includes phone checks).
- [ ] Turn on email receipts; set public business details and statement descriptor.

## 4. Hosting and go-live

- [ ] Pick a Node host (Vercel, Render, Railway or the included Dockerfile). All
      support the raw-body webhook route. Follow [deployment.md](deployment.md).
- [ ] Set production env vars (never reuse test keys): Supabase, `STRIPE_SECRET_KEY=sk_live_...`,
      the **live** webhook endpoint's `STRIPE_WEBHOOK_SECRET`, `PAYMENTS_ENABLED=true`,
      `NEXT_PUBLIC_SITE_URL=https://<domain>`, `INDEXING_ENABLED=true`
      (this also removes the "Preview site" banner).
- [ ] `node --env-file=<prod env> scripts/preflight.mjs --launch` passes.
- [ ] One real low-value order with a real card → check Stripe, Studio (Paid,
      address), receipt email, WhatsApp link → refund it in Stripe → Studio shows Refunded.
- [ ] Watch the first orders; Studio home lists any payment alerts.

## 5. Known gaps (optional, after launch)

- Rate limiting is per server process; add an edge/WAF limit on `/api/orders`
  and `/api/checkout` if you run more than one instance.
- No external error monitoring (e.g. Sentry). Stripe emails the account owner
  when webhooks keep failing; Studio shows unmatched/duplicate payments.
- Shabir's own Studio login (currently numanraza259@gmail.com is the only admin);
  see [studio-login.md](studio-login.md).
- Deferred by design: cart, customer accounts, discount codes, dashboards.
