# Production implementation status

Updated 2026-09-28 against the [production launch plan](../Saffi%20Boutique%20-%20Production%20Launch%20Plan.md).
What is left is listed in [launch-todo.md](launch-todo.md).

Decisions (2026-09-28): **100% payment upfront** through Stripe hosted Checkout
(the plan's 50/50 deposit and balance flow is not used), **shipping included**,
USD, Europe and the USA. There is no Stripe account yet, so payment is built in
test mode and stays switched off (`PAYMENTS_ENABLED`).

| Phase | Status | Exit check evidence |
| ----- | ------ | ------------------- |
| 0 Business decisions | Partly done | Payment model and shipping decided. Seller identity, Stripe account, policies and sizing open ([launch-todo](launch-todo.md) section 2). Live keys are refused until `lib/business.ts` is complete. |
| 1 Audit | Done | V1 catalogue, Studio, RLS and enquiry snapshots were already working. Outdated "50% deposit / balance / shipping confirmed on WhatsApp" wording was removed from home, product, order, how-it-works, WhatsApp summary and Studio. |
| 2 Supabase for payments | Built, **not yet applied** | `supabase/payments-upgrade.sql`: `order_payments`, `payment_events` (dedupe/audit), `order_status_history`, separate payment status, frozen `total_cents`, country code, unguessable pay token, a guard that blocks production until paid. `tests/payments-database.test.ts` applies it on top of a V1 database: legacy orders survive as unpaid enquiries, RLS hides payments from visitors, admins cannot edit payment state. |
| 3 Authoritative pricing/form | Done | Server recomputes the total from the published product; client price mismatch → 409; country must be in the supported list; terms acknowledgement is required when payments are on; idempotent retries (`tests/order-submission.test.ts`). |
| 4 Checkout + webhook | Done (test mode) | Hosted Checkout for the frozen total, address limited to the chosen country, idempotent session creation, retry page, success page is read-only. Webhook: raw-body signature, mode check, idempotent DB functions, 500 on transient errors. Refunds/disputes are recorded. Studio reconcile buttons. `tests/payments.test.ts` + DB tests cover success, failure, expiry, async, duplicates, mismatches and out-of-order events. Real Stripe test-mode run pending an account. |
| 5 Balance + Studio orders | Done (balance N/A) | No balance step with full payment. Studio shows payment/progress states, attempts, events, address, Stripe links and status history; production and shipping are blocked until paid. |
| 6 Content and trust | Mostly done | Terms, privacy and shipping/refund pages (drafts until reviewed), footer links, sitemap, noindex on checkout. Rebranded to the logo (black/silver/magenta, Poppins + Michroma). Real sizes, maker story and logo file pending. |
| 7 Hardening/tests | Done in code | 75 automated tests, lint, types and build pass. Preflight checks Stripe keys and `--launch` readiness; `scripts/check-database.mjs` checks the upgrade. Phone and real test-mode runs pending. |
| 8 Production release | Not started | Needs the Stripe account, host and domain. |
| 9 Handover | Docs ready | [studio-guide](studio-guide.md), [payments](payments.md) operations section. |

Earlier V1 phase notes are in git history (commit cbb0f4c).
