# Production implementation status

Updated 2026-09-20. Phase numbers correspond to [plan.md](../plan.md). Implemented does not mean every production exit criterion has been verified.

| Phase                | Current position                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Business decisions | Brand, temporary contact/prices, 50/50 split, regions and production time applied. Client policies and sizing pending.                         |
| 1 Foundation         | Next.js app and responsive design implemented. Legacy reference retained.                                                                      |
| 2 Database/security  | Foundation, RLS, private Storage and admin assignment applied. Gallery upgrade applied; live API availability verified.                           |
| 3 Catalogue          | Live published-only Supabase reads; no preview fallback.                                                                                       |
| 4 Home               | Dress1 hero and collection teaser; empty catalogue handled.                                                                                    |
| 5 Collection         | Dress2-15, filters and empty states implemented.                                                                                               |
| 6 Product detail     | Ordered galleries, details and enquiry links implemented.                                                                                      |
| 7 Validation         | Fit, measurements, options and server validation implemented. Actual sizing pending.                                                           |
| 8 Order UI           | Three-step form, review and submission states implemented for products with sizing.                                                            |
| 9 Persistence        | Real references, immutable snapshots, idempotent retries and WhatsApp handoff implemented and live-tested.                                     |
| 10 How It Works      | Implemented using confirmed/provisional facts. Final policies pending.                                                                         |
| 11 About             | Implemented; authentic maker story/photos pending.                                                                                             |
| 12 Authentication    | Studio and recovery implemented. User confirmed sign-in/sign-out.                                                                              |
| 13 Studio products   | Dashboard and editing/publishing implemented.                                                                                                  |
| 14 Photos            | Upload previews/progress, reorder, cover and delete implemented. Durable cleanup/concurrency upgrade applied; signed-in acceptance checks remain. |
| 15 Studio orders     | Search, filters, pagination, details and protected status changes implemented. Signed-in browser QA pending.                                   |
| 16 SEO               | Canonical/social metadata, gated robots and sitemap implemented. Indexing disabled until launch.                                               |
| 17 Performance       | Responsive images, bounded cache/concurrency and standalone runtime verified. Device measurements pending.                                     |
| 18 Security/privacy  | Code review/fixes and clean production audit. Shared edge rate limiting and retention/privacy decisions remain.                  |
| 19 Testing           | 52 tests, lint, build and standalone HTTP checks passed. Browser/phone acceptance remains.                                                     |
| 20 Deployment        | Node packaging, Dockerfile, preflight and checklist prepared. No external deployment; Docker build untested.                                   |
| 21 Handover          | Studio guide and operational notes prepared. Training/acceptance pending.                                                                      |

## Current catalogue

All 15 imported dresses are published with approved temporary prices; dress1 is the home feature and dress2-15 form the collection. All 70 photos were imported in numeric order, `.0` first. Later Studio price edits do not rewrite saved enquiry snapshots.

Material is labelled unconfirmed. Imported dresses have no invented sizes and use direct WhatsApp enquiry. Configure valid sizing to activate the saved form. No payment is collected by the website.

## Verification evidence

- 52 tests include PostgreSQL grants/RLS, references, gallery upgrade, validation/retries, uploads, image cache and SEO gating.
- Live temporary order test preserved one reference and original price after a price change. Anonymous order reads were denied. Fixtures removed.
- Live gallery swap/deletion tests passed; fixtures removed.
- Standalone checks verified public pages, responsive sources, private Studio redirects, preview sitemap, headers and removal of old public photos.
- One sample image measured 2,872 bytes at 96px, 43,262 at 384px and 108,078 at 640px versus 207,374 at full available width. This is not a Lighthouse score.
- Production dependency audit: zero known vulnerabilities at this check. This does not cover development/legacy dependencies.
- Browser/public asset scan found no configured server credential in 27 assets.
- Browser provider unavailable; no signed-in browser or phone results are claimed.

## Remaining actions

1. Gallery upgrade applied successfully by the user. Live API availability and anonymous access denial verified. Complete signed-in reorder/delete/cleanup acceptance checks; do not rerun the upgrade or setup.
2. Obtain [client answers](client-questions.md), especially sizing, privacy, payment timing, shipping, final prices and domain/account ownership.
3. Select/configure the Node host, shared request limiting and backups; follow [deployment.md](deployment.md).
4. Complete signed-in and phone checks in [studio-guide.md](studio-guide.md).

The final standalone catalogue smoke test passed: 34 public/product/order pages, all 70 published photos, private Studio redirects, missing-resource responses, invalid submission rejection and preview indexing controls.

