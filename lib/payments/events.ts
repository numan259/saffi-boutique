import "server-only";
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";

export const handledEventTypes = new Set([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
]);

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id || null;

export function shippingFromSession(session: Stripe.Checkout.Session) {
  const details = session.collected_information?.shipping_details;
  if (!details?.address) return null;
  return { name: details.name, address: details.address };
}

// Applies one Stripe event to the database. Each call is atomic and idempotent
// on eventId; the database decides every state transition.
export async function applyStripeEvent(
  db: SupabaseClient,
  eventId: string,
  type: string,
  livemode: boolean,
  object: unknown
): Promise<string> {
  if (type.startsWith("checkout.session.")) {
    const session = object as Stripe.Checkout.Session;
    const paymentId = session.metadata?.order_payment_id;
    const result = await db.rpc("apply_checkout_session_event", {
      event_id: eventId,
      event_type: type,
      event_livemode: livemode,
      session_id: session.id,
      payment_id: paymentId && /^[0-9a-f-]{36}$/i.test(paymentId) ? paymentId : null,
      payment_intent: idOf(session.payment_intent),
      amount: session.amount_total,
      currency_code: session.currency,
      is_paid: session.payment_status === "paid",
      shipping: shippingFromSession(session),
    });
    if (result.error) throw new Error(`checkout_event_failed:${result.error.code}`);
    return String(result.data);
  }
  if (type === "charge.refunded") {
    const charge = object as Stripe.Charge;
    return chargeEvent(db, eventId, type, livemode, idOf(charge.payment_intent), charge.amount_refunded, null);
  }
  if (type === "charge.dispute.created" || type === "charge.dispute.closed") {
    const dispute = object as Stripe.Dispute;
    return chargeEvent(db, eventId, type, livemode, idOf(dispute.payment_intent), null, dispute.status);
  }
  return "ignored";
}

async function chargeEvent(
  db: SupabaseClient,
  eventId: string,
  type: string,
  livemode: boolean,
  paymentIntent: string | null,
  refunded: number | null,
  disputeStatus: string | null
) {
  if (!paymentIntent) return "ignored";
  const result = await db.rpc("apply_charge_event", {
    event_id: eventId,
    event_type: type,
    event_livemode: livemode,
    payment_intent: paymentIntent,
    refunded,
    dispute_status: disputeStatus,
  });
  if (result.error) throw new Error(`charge_event_failed:${result.error.code}`);
  return String(result.data);
}
