# Saffi Boutique — production launch plan

**Starting point:** The existing Next.js App Router site and connected Supabase project. This is a successor to the enquiry-only V1 plan, not an instruction to rebuild pages or reconnect Supabase. Work through the phases in order. At each phase, preserve working catalogue and Studio features, and record its exit checks in `docs/implementation-status.md`.

**Customer journey:** Social link → collection → product → fit and customisation → shipping/contact details → final price and deposit review → Stripe hosted Checkout → confirmed payment → order enters production queue → WhatsApp for questions/updates → separately requested final balance → shipment. A submitted form or Stripe redirect alone does **not** mean the deposit was paid.

## Phase 0 — lock business and merchant decisions

- Confirm who legally sells and receives the money (Shabir, a UK entity/uncle, etc.), the exact Stripe account holder and payout bank, business address, support contact, and who handles refunds, disputes, taxes and fulfillment. Use that entity's real details on the site and receipts. Do not borrow another person's Stripe account without an actual merchant arrangement.
- Verify the merchant account can accept live payments and the chosen currency/payment methods. Stripe currently lists the UK as supported and does not list Pakistan for standard payments; customer location is a separate question. Do not launch paid checkout until the legitimate merchant account is operational. [Stripe availability](https://stripe.com/global).
- Confirm whether customers pay **100% upfront** or a **50% deposit and 50% later**. This plan assumes the provisional 50/50 arrangement. Decide exactly when the balance becomes due, whether payment is required before shipment, and whether the balance is paid through a second Stripe link/invoice. Do not imply an automatic later charge.
- Confirm USD pricing, shipping cost per supported destination, exclusions, carrier, duties/import taxes, delivery estimates **after** the 2–3 week production window, cancellation, returns and alterations for made-to-order goods. Replace V1's “worldwide shipping included” with only the confirmed policy; the current stated market is Europe and the USA.
- Collect final products, sizes/measurements, images, social links, domain and approved copy; decide whether customisation affects price and whether a quote is required. Do not allow a variable-price commission into fixed-price checkout.
- Draft accurate terms, privacy, shipping and returns/refund pages against the merchant's actual operations and applicable selling markets. Obtain business/legal review before launch where needed.

**Exit:** Merchant identity and live Stripe capability verified; pricing, deposit, balance, supported shipping countries, tax/duties, refunds and product content signed off. If any remains unresolved, build the independent phases but keep payment disabled.

## Phase 1 — audit the existing implementation

- Compare repository routes, Supabase migrations/RLS, Storage, Auth, Studio CRUD, order form and deployed environment with the V1 plan. Mark each feature `working`, `needs change` or `missing`; preserve finished work.
- Find all outdated claims: “enquiry only,” “deposit after WhatsApp,” “worldwide shipping included,” “remainder on delivery,” and Stripe listed as deferred. Replace them consistently in home/product/order/FAQ/email/Studio after Phase 0 decisions.
- Record current env keys and migrations; make a separate production configuration, with no secrets in Git or browser bundles. Establish staging with Stripe test mode and a safe Supabase test dataset.

**Exit:** A short gap list and working staging build; no guesswork about what V1 has already implemented.

## Phase 2 — extend Supabase for financial orders

- Keep existing `products`, `product_images`, `orders` and human references; add migrations rather than recreating tables. Snapshot immutable order values at checkout: product name/ID, options, measurements, unit, unit price, shipping, tax if applicable, currency, total, deposit due and remaining due (integer minor units). A later product-price edit must not change an existing order.
- Add `order_payments` or equivalent: order ID, purpose (`deposit`/`balance`), amount, currency, Stripe Checkout Session ID, PaymentIntent ID, payment state (`pending`, `paid`, `failed`, `expired`, `refunded`, `partially_refunded`, `disputed`), timestamps, refund amount. Constrain unique Stripe IDs and prevent more than one successful payment for the same purpose.
- Separate payment state from fulfillment state (`awaiting_deposit`, `deposit_paid`, `in_production`, `balance_due`, `paid_in_full`, `shipped`, `cancelled`). Add a minimal append-only `payment_events` table keyed by Stripe event ID for webhook deduplication/audit. Keep the old reference format, generated atomically in the database.
- Store a country code and actual shipping address securely when required for delivery. Collect only needed PII. Use explicit constraints, indexes, foreign keys and migration/backfill for existing enquiries; label historic entries as unpaid/legacy instead of assuming payment.
- RLS: public reads only published products/images; no public read of orders/payments/events; Studio access only for the verified admin identity, including server-side authorization. Service-role key stays server-only. Back up before migration and test rollback on staging.

**Exit:** Migrations repeat cleanly on staging; prior orders survive; public clients cannot read private order/payment data; product changes leave past totals intact.

## Phase 3 — make checkout prices and form authoritative

- Keep the existing standard/custom fit and measurement UX. Validate all submitted fields and product-specific options server-side; never accept browser-supplied price, deposit, shipping or currency as truth.
- Server computes eligibility, shipping, tax treatment, total, deposit and balance from published product/config. Decide the supported destination **before** charging. For custom work with unknown price, show “request a quote” and defer payment until a fixed quote is approved.
- Review screen clearly shows item, customisations, total price, shipping, any tax/duties wording, deposit due now, exact balance due later and when it will be requested. Link terms/privacy/refund policy and require any necessary checkout acknowledgement.
- Create a `pending_payment` order plus one pending deposit payment on the server, using a submission idempotency key. Generate the customer reference once. Repeated clicks/retries reuse the live payment attempt when suitable and never create duplicate paid orders.

**Exit:** Tampered client prices/options cannot change charges; unsupported destinations fail before Checkout; abandoned orders are distinguishable from paid orders.

## Phase 4 — Stripe hosted Checkout and webhook

- Add `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` only on the server; keep separate test/live keys and webhook endpoints. Create a Checkout Session in `payment` mode for the computed **deposit amount only**, with the order/payment ID in metadata and `client_reference_id`; use an idempotency key. Restrict payment methods to those supported for the merchant and currency, or explicitly handle delayed methods.
- The success URL includes only the Stripe session identifier; the cancel URL returns to an actionable retry page. Do not put contact details or private order data in URLs. The success page retrieves server-verified state and may show “payment processing” until the webhook arrives. It must not update payment status itself.
- Verify the webhook signature against the **raw request body**. Handle `checkout.session.completed` after checking `payment_status`, plus `checkout.session.async_payment_succeeded`/`async_payment_failed` if delayed methods are enabled, and `checkout.session.expired`. Match account/mode, session, amount, currency and internal order. Process events idempotently, tolerate retries/out-of-order delivery, and return non-2xx for transient errors so Stripe retries. Initiate production only once a deposit is truly paid. [Stripe webhooks](https://docs.stripe.com/webhooks) · [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).
- Reconcile refunds/disputes through relevant Stripe events and an admin review queue; do not edit database flags as a substitute for a real Stripe refund. Add a restricted reconciliation job/manual command that checks stale pending attempts against Stripe.

**Exit:** Test-mode success, failed card, cancelled/expired checkout, delayed payment, duplicate webhook and webhook-before-return all leave the correct state. No client-side action can mark an order paid.

## Phase 5 — collect the balance and run Studio orders

- Studio list shows reference, customer/product, deposit/balance amounts and independent payment/fulfillment states. Detail shows submitted measurements, address, payment history, Stripe links/IDs, WhatsApp contact and event dates, without exposing card data.
- After production milestones, an admin explicitly requests the remaining balance through **a second hosted Checkout Session** for the frozen balance amount (or a Stripe invoice if the business chooses that workflow). Store it as a separate payment record. Send its link through the chosen approved customer channel. Do not ship until the agreed payment policy is met.
- Protect balance links against accidental duplicate requests. If final shipping cost/price changes, require an explicit revised quote and customer acceptance; never silently change the frozen total. Record admin status changes with time and actor.
- Keep WhatsApp for product questions and production/shipping updates, but write the order before redirect and use the paid reference/state in messaging. Provide a fallback when WhatsApp fails.

**Exit:** Shabir can find a paid order, see how much is owed, request and verify the balance, and mark shipped from a phone; two deposits or two balances cannot be credited accidentally.

## Phase 6 — public content and trust

- Finish/verify home, collection, product, how-it-works, about, contact and error pages using actual product data. Show production 2–3 weeks **plus** destination-dependent delivery estimates, and payment stages beside prices and checkout CTA.
- Complete real product imagery, sizes, fabric descriptions and measurement guide. Remove placeholder photos and unverified claims. Ensure no unpublished item can be ordered, including from a stale link.
- Publish merchant identity/contact, privacy, terms, shipping, cancellation/returns/refunds pages and order support instructions. State any duties/taxes accurately. Provide accessible forms, clear field errors, keyboard navigation, contrast and small-phone layouts.
- Add page/product titles, canonical/OG images, sitemap for published pages, and `noindex` for Studio, checkout return and private order pages. Optimize mobile images and avoid unnecessary scripts.

**Exit:** Someone arriving from TikTok can understand the actual full payment and delivery process before paying; content and policies match the configured checkout rules.

## Phase 7 — hardening and meaningful test coverage

- Security: inspect RLS and Storage rules, verify admin identity on **every** privileged mutation, validate uploads/MIME/size, rate-limit checkout creation/form submissions, protect against CSRF where applicable, escape customer content, limit PII in logs, set retention/backup procedures and restrict Stripe dashboard access with MFA.
- Automated tests: server calculation/rounding and country rules; deposit/balance arithmetic; stale price/product; idempotency; webhook signature and transition behavior; migration/backfill. Integration tests exercise Supabase RLS and Stripe test-mode flows. Avoid mocking away the decisive payment behavior.
- End-to-end test on staging: standard and custom orders; 50/50 payment; failed/cancelled/retried/expired checkout; webhook retry; refund/dispute; second payment; admin product/image CRUD; unauthenticated Studio denial. Run Android Chrome, iPhone Safari and narrow layouts. Check accessibility and slow mobile image loading.
- Set up error monitoring with redacted context and alerts for failed webhooks, unmatched payments and production exceptions; document a way to manually reconcile an order against Stripe.

**Exit:** Critical payment and admin tests pass, no known order-loss/security blocker, and Shabir completes one end-to-end test from his own phone.

## Phase 8 — production release

- Deploy production Supabase migrations, RLS, Auth, Storage, products and verified backups. Configure Stripe live merchant account, live API keys, production webhook endpoint and endpoint secret. Never reuse test IDs/keys. Choose a Next.js host after confirming its runtime supports Stripe server routes and raw-body webhooks.
- Configure domain, HTTPS, email sender (if used), DNS, env vars, support details and Stripe receipt/business settings. Restrict deployment and admin access. Run a prelaunch checklist against actual live pages and prices.
- Make one authorized low-value **real** order with a supported card/destination; confirm Stripe payment, webhook, Supabase order/payment, Studio visibility, customer confirmation, WhatsApp and balance request. Refund the test order in Stripe and verify local reconciliation. Then enable public checkout and watch first orders/webhook failures closely.

**Exit:** Real payment reconciles to exactly one order and can be refunded; domain, legal copy and support contact are live; Shabir knows how to handle payment failures and customer questions.

## Phase 9 — handover and first-month checks

- Give Shabir a short Studio guide: edit product, photo order, publish, inspect deposit, request balance, process refund in Stripe, mark shipped, contact customer, and resolve a mismatched payment. Document developer setup, migrations, secrets rotation, deploy/rollback, backups and webhook replay/reconciliation.
- Review first orders for checkout drop-off, country/shipping confusion, measurement mistakes, failed payments, support messages and Studio usage. Fix observed issues; defer carts, customer accounts, discount codes and advanced dashboards until needed.

## Launch definition of done

- [ ] Business/merchant, deposit, balance, destinations, shipping, tax/duties and refund policy confirmed and reflected in UI.
- [ ] All published products are real, correctly priced, and orderable only where fulfillment is possible.
- [ ] Server snapshots total/deposit/balance and validates the order before creating Stripe Checkout.
- [ ] Verified webhook alone records payment; duplicate/out-of-order events and retries are safe.
- [ ] Balance payment and refunds reconcile in Studio; no order begins production without paid deposit.
- [ ] Supabase RLS, admin authorization, secrets, PII handling, backups and monitoring are checked.
- [ ] Customer/admin mobile journeys and one live payment plus refund pass on the production domain.
- [ ] Shabir has a usable operations guide and access to the correct merchant/Studio accounts.

### Current-source implementation notes

Stripe's [country availability](https://stripe.com/global), [Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment), [webhook signature guidance](https://docs.stripe.com/webhooks), and [partial invoice payments](https://docs.stripe.com/invoicing/partial-payments) should be rechecked against the chosen merchant account during implementation. A 50% deposit Checkout Session followed by a separate 50% balance payment is this plan's proposed workflow; Stripe does not automatically turn one deposit charge into a later balance charge.
