import "server-only";
import type Stripe from "stripe";
import { orderServiceClient } from "@/lib/supabase/admin";
import { paymentsConfig, stripeClient } from "./config";
import { applyStripeEvent } from "./events";
import { logFailure } from "@/lib/safe-log";

type PaymentRow = {
  id: string;
  stripe_session_id: string | null;
  status: string;
};

// Re-reads Stripe for an order's Checkout attempts and applies what Stripe
// reports through the same idempotent database functions as the webhook.
// Use it when a webhook was missed or delayed. Call only after admin checks.
export async function reconcileOrderPayments(orderId: string) {
  const config = paymentsConfig();
  if (!config.enabled) return { checked: 0, changed: 0, error: "Payments are not configured." };
  const db = orderServiceClient();
  const stripe = stripeClient(config.secretKey);
  const payments = await db
    .from("order_payments")
    .select("id,stripe_session_id,status")
    .eq("order_id", orderId)
    .not("stripe_session_id", "is", null);
  if (payments.error) throw new Error("payments_load_failed");
  let changed = 0;
  for (const payment of payments.data as PaymentRow[]) {
    const session = await stripe.checkout.sessions.retrieve(
      payment.stripe_session_id!,
      { expand: ["payment_intent.latest_charge"] }
    );
    const type =
      session.status === "complete"
        ? session.payment_status === "unpaid"
          ? "checkout.session.completed"
          : session.payment_status === "paid"
            ? "checkout.session.async_payment_succeeded"
            : null
        : session.status === "expired"
          ? "checkout.session.expired"
          : null;
    if (type) {
      const outcome = await applyStripeEvent(
        db,
        `reconcile:${session.id}:${type}:${session.payment_status}`,
        type,
        session.livemode,
        session
      );
      if (!["duplicate_event", "ignored", "already_recorded"].includes(outcome)) changed++;
    }
    const intent = session.payment_intent as Stripe.PaymentIntent | null;
    const charge = intent?.latest_charge as Stripe.Charge | null | undefined;
    if (intent && charge && charge.amount_refunded > 0) {
      const outcome = await applyStripeEvent(
        db,
        `reconcile:${intent.id}:refunded:${charge.amount_refunded}`,
        "charge.refunded",
        session.livemode,
        { ...charge, payment_intent: intent.id }
      );
      if (outcome !== "duplicate_event") changed++;
    }
  }
  return { checked: payments.data.length, changed };
}

// Checks every order still waiting for payment after the Checkout window.
export async function reconcileStalePayments(limit = 25) {
  const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const stale = await orderServiceClient()
    .from("orders")
    .select("id")
    .eq("payment_status", "awaiting_payment")
    .lt("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (stale.error) throw new Error("stale_load_failed");
  let changed = 0;
  for (const order of stale.data) {
    try {
      changed += (await reconcileOrderPayments(order.id)).changed;
    } catch {
      logFailure("stripe_reconcile_failed");
    }
  }
  return { checked: stale.data.length, changed };
}
