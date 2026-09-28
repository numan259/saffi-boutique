import { paymentsConfig, stripeClient } from "@/lib/payments/config";
import { applyStripeEvent, handledEventTypes } from "@/lib/payments/events";
import { orderServiceClient } from "@/lib/supabase/admin";
import { readLimitedBody } from "@/lib/request-body";
import { logFailure } from "@/lib/safe-log";

export const dynamic = "force-dynamic";
const reply = (status: number, body = "") =>
  new Response(body, { status, headers: { "Cache-Control": "no-store" } });

// The only place a website payment is recorded. The signature is checked
// against the raw body; a non-2xx reply makes Stripe retry the event.
export async function POST(request: Request) {
  const config = paymentsConfig();
  if (!config.enabled) return reply(503, "Payments are not configured.");
  const signature = request.headers.get("stripe-signature");
  if (!signature) return reply(400, "Missing signature.");
  let raw: string;
  try {
    raw = new TextDecoder().decode(await readLimitedBody(request, 512 * 1024));
  } catch {
    return reply(413, "Payload too large.");
  }
  let event;
  try {
    event = stripeClient(config.secretKey).webhooks.constructEvent(
      raw,
      signature,
      config.webhookSecret
    );
  } catch {
    return reply(400, "Invalid signature.");
  }
  if (event.livemode !== config.livemode) {
    logFailure("stripe_event_mode_mismatch", event.type);
    return reply(200, "Ignored: wrong mode.");
  }
  if (!handledEventTypes.has(event.type)) return reply(200, "Ignored.");
  try {
    const outcome = await applyStripeEvent(
      orderServiceClient(),
      event.id,
      event.type,
      event.livemode,
      event.data.object
    );
    if (["unmatched", "mismatch", "duplicate_payment"].includes(outcome))
      logFailure("stripe_event_needs_review", `${event.type}:${outcome}`);
    return reply(200, outcome);
  } catch (error) {
    logFailure(
      "stripe_event_failed",
      error instanceof Error ? error.message : "unknown"
    );
    return reply(500, "Temporary failure; retry.");
  }
}
