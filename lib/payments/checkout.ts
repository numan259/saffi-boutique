import "server-only";
import type Stripe from "stripe";
import { orderServiceClient } from "@/lib/supabase/admin";
import { paymentsConfig, stripeClient } from "./config";
import { shippingCountries, type CountryCode } from "@/lib/commerce";
import { site } from "@/lib/site";
import { logFailure } from "@/lib/safe-log";

export type CheckoutResult =
  | { status: "redirect"; url: string }
  | { status: "paid" }
  | { status: "unavailable"; message: string };

type PayableOrder = {
  id: string;
  reference: string;
  public_token: string;
  email: string;
  country_code: CountryCode;
  total_cents: number;
  currency: string;
  payment_status: string;
  status: string;
  product_snapshot: { product?: { name?: string } };
};
type PaymentRow = {
  id: string;
  stripe_session_id: string | null;
  livemode: boolean;
};

const unavailable = (message: string): CheckoutResult => ({
  status: "unavailable",
  message,
});

// Starts, or safely resumes, the single Checkout attempt for an unpaid order.
// Payment state is never changed here from a browser return; only the webhook
// and the Studio reconciliation record a payment.
export async function startCheckout(publicToken: string): Promise<CheckoutResult> {
  const config = paymentsConfig();
  if (!config.enabled)
    return unavailable("Online payment is not available yet. Please contact us.");
  const db = orderServiceClient();
  const stripe = stripeClient(config.secretKey);
  const found = await db
    .from("orders")
    .select(
      "id,reference,public_token,email,country_code,total_cents,currency,payment_status,status,product_snapshot"
    )
    .eq("public_token", publicToken)
    .maybeSingle();
  if (found.error) throw new Error("order_lookup_failed");
  const order = found.data as PayableOrder | null;
  if (!order) return unavailable("We could not find this order.");
  if (order.payment_status !== "awaiting_payment")
    return order.payment_status === "enquiry"
      ? unavailable("This order is handled by WhatsApp. Please contact us.")
      : { status: "paid" };
  if (order.status === "cancelled")
    return unavailable("This order was cancelled. Please contact us.");
  if (!Object.hasOwn(shippingCountries, order.country_code))
    return unavailable("We cannot deliver to this country. Please contact us.");

  // Two attempts: a stale session is expired first, then a fresh one is opened.
  for (let attempt = 0; attempt < 2; attempt++) {
    const opened = await db.rpc("open_order_payment", {
      target_order: order.id,
      target_livemode: config.livemode,
    });
    if (opened.error) {
      const reason = /order_\w+|payment_mode_changed/.exec(opened.error.message)?.[0];
      logFailure("checkout_open_payment_failed", reason || opened.error.code);
      if (reason === "order_not_payable") return { status: "paid" };
      throw new Error("open_payment_failed");
    }
    const payment = opened.data as PaymentRow;
    if (payment.stripe_session_id) {
      const existing = await stripe.checkout.sessions.retrieve(
        payment.stripe_session_id
      );
      if (existing.status === "open" && existing.url)
        return { status: "redirect", url: existing.url };
      if (existing.status === "complete") return { status: "paid" };
      // Expired in Stripe but its webhook has not arrived yet.
      await db
        .from("order_payments")
        .update({ status: "expired" })
        .eq("id", payment.id)
        .eq("status", "pending");
      continue;
    }
    const session = await createSession(stripe, order, payment.id);
    const saved = await db
      .from("order_payments")
      .update({ stripe_session_id: session.id })
      .eq("id", payment.id)
      .is("stripe_session_id", null)
      .select("id")
      .maybeSingle();
    if (saved.error) throw new Error("session_save_failed");
    if (!saved.data) {
      // A concurrent request stored a different session first: use that one and
      // close ours so only the recorded session can be paid.
      logFailure("checkout_session_race");
      await stripe.checkout.sessions.expire(session.id).catch(() => undefined);
      continue;
    }
    if (!session.url) throw new Error("session_without_url");
    return { status: "redirect", url: session.url };
  }
  return unavailable("Payment could not be started. Please try again.");
}

function createSession(stripe: Stripe, order: PayableOrder, paymentId: string) {
  // Identical parameters within a 10-minute window, so Stripe's idempotency key
  // returns the same session to concurrent or retried requests.
  const bucket = Math.floor(Date.now() / 600000) * 600;
  const metadata = {
    order_id: order.id,
    order_payment_id: paymentId,
    reference: order.reference,
  };
  return stripe.checkout.sessions.create(
    {
      mode: "payment",
      client_reference_id: order.id,
      customer_email: order.email,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency,
            unit_amount: order.total_cents,
            product_data: {
              name: order.product_snapshot.product?.name || "Made-to-order dress",
              description: `Order ${order.reference}. Made to order; shipping included.`,
            },
          },
        },
      ],
      shipping_address_collection: { allowed_countries: [order.country_code] },
      phone_number_collection: { enabled: false },
      metadata,
      payment_intent_data: {
        metadata,
        description: `Saffi Boutique order ${order.reference}`,
      },
      // Short-lived so an abandoned tab cannot be paid days later.
      expires_at: bucket + 60 * 60,
      success_url: `${site.url}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site.url}/checkout/pay/${order.public_token}`,
    },
    { idempotencyKey: `saffi-checkout-${paymentId}-${bucket}` }
  );
}
