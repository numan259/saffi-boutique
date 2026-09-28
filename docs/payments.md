# Online payments (Stripe)

Customers pay the **full dress price** (shipping included) through Stripe's hosted
Checkout. There is no deposit or balance step. Payment is off until
`PAYMENTS_ENABLED=true`; while off, orders are saved as WhatsApp enquiries as before.

## How it works

1. The order form posts to `/api/orders`. The server re-reads the published
   product, validates size/measurements/country, and saves the order with a frozen
   `total_cents` and `payment_status = awaiting_payment`.
2. `lib/payments/checkout.ts` opens (or reuses) one pending `order_payments` row
   and one Stripe Checkout Session for exactly that amount. The session only
   accepts a delivery address in the country the customer chose.
3. The customer pays on Stripe. **Only the webhook** (`/api/stripe/webhook`)
   records the payment, through the database function
   `apply_checkout_session_event`. The success page only displays what the
   database says; it never marks anything paid.
4. The order shows as **Paid** in Studio and can move to In production. The
   database refuses In production / Shipped for unpaid online orders.
5. Refunds and disputes are done **in the Stripe Dashboard**. Stripe's
   `charge.refunded` / `charge.dispute.*` events update the order automatically.

If a customer abandons Stripe, the cancel link returns them to
`/checkout/pay/<private token>` where they can try again. Checkout links expire
after about an hour; a fresh one is created on retry. A second successful charge
for the same order is never credited: it is flagged as a duplicate in Studio for
refund.

## Safety properties (tested in `tests/payments*.test.ts`)

- Browser-supplied prices are ignored; the charged amount comes from the frozen order.
- Webhook signature verified on the raw body; wrong mode (test vs live) ignored.
- Each Stripe event is processed once (`payment_events` primary key); retries and
  out-of-order events are safe; database errors return 500 so Stripe retries.
- Amount, currency, session or mode mismatches are **flagged, not credited**.
- Visitors cannot read orders, payments or events (RLS). The admin can read them
  but cannot change payment state.
- Live keys are refused until `lib/business.ts` is complete.

## Set up (test mode first)

1. Apply `supabase/payments-upgrade.sql` once in the Supabase SQL Editor, then run
   `node --env-file=.env.local scripts/check-database.mjs`. **Do this before
   deploying the new code**: the order form writes the new columns.
2. Create the Stripe account in the name of the real seller (see `launch-todo.md`).
3. Dashboard → Developers → API keys: copy the **test** secret key into
   `STRIPE_SECRET_KEY`.
4. Local webhook testing with the Stripe CLI:
   ```sh
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Put the printed `whsec_...` in `STRIPE_WEBHOOK_SECRET`, set
   `PAYMENTS_ENABLED=true`, restart `pnpm dev`.
5. Deployed environments: Dashboard → Developers → Webhooks → Add endpoint
   `https://<domain>/api/stripe/webhook` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `charge.refunded`
   - `charge.dispute.created`
   - `charge.dispute.closed`

   Use that endpoint's own signing secret. Test and live endpoints are separate.
6. Stripe Dashboard → Settings → Emails: turn on **successful payment** and
   **refund** receipts (the site does not send its own emails).
7. Stripe Dashboard → Settings → Public details: business name, support email,
   statement descriptor (e.g. `SAFFI BOUTIQUE`).

## Test checklist (staging, test mode)

Test cards: `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` is declined;
`4000 0025 0000 3155` requires 3-D Secure. Any future date and CVC.

- [ ] Successful payment → Studio shows Paid, delivery address, event log.
- [ ] Declined card → order stays Not paid yet; retry from the cancel page works.
- [ ] Close the Stripe tab → reopen the pay link → one working session, no duplicate.
- [ ] `stripe trigger checkout.session.expired` (or wait) → attempt shows Expired.
- [ ] Resend an event from the Dashboard → no change (duplicate ignored).
- [ ] Stop the webhook forwarder, pay, then press **Check payment with Stripe** in
      Studio → order becomes Paid.
- [ ] Partial and full refund in the Dashboard → Studio shows Partly refunded / Refunded.
- [ ] Try setting an unpaid order to In production → refused.
- [ ] Phone checks: Android Chrome and iPhone Safari, from product page to receipt.

## Operations

- **Missed webhook**: Studio → order → *Check payment with Stripe*, or Orders →
  *Check unpaid orders with Stripe* (checks unpaid orders older than 15 minutes).
- **Alert "could not match"**: a Stripe payment with no order. Find it in the
  Dashboard by time/amount; refund or contact the customer, then *Mark as handled*.
- **Alert "charged twice"**: refund the duplicate payment in Stripe.
- **Dispute**: respond in the Stripe Dashboard before the deadline; do not ship
  undelivered orders while disputed.
- **Rotating keys**: create a new key in Stripe, update the host's environment,
  redeploy, then revoke the old key. Webhook secrets: roll in the endpoint settings.
