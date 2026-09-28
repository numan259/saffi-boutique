import "server-only";
import Stripe from "stripe";
import { missingBusinessDetails } from "@/lib/business";

export type PaymentsConfig =
  | { enabled: false; reason: string }
  | {
      enabled: true;
      secretKey: string;
      webhookSecret: string;
      livemode: boolean;
    };

// Checkout is offered only when explicitly switched on with a matching key pair.
// Live keys additionally require the seller's business details to be complete.
export function paymentsConfig(
  env: Record<string, string | undefined> = process.env
): PaymentsConfig {
  if (env.PAYMENTS_ENABLED !== "true")
    return { enabled: false, reason: "PAYMENTS_ENABLED is not true" };
  const secretKey = env.STRIPE_SECRET_KEY || "";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET || "";
  const livemode = secretKey.startsWith("sk_live_");
  if (!livemode && !secretKey.startsWith("sk_test_"))
    return { enabled: false, reason: "STRIPE_SECRET_KEY is missing or invalid" };
  if (!webhookSecret.startsWith("whsec_"))
    return { enabled: false, reason: "STRIPE_WEBHOOK_SECRET is missing" };
  if (livemode) {
    const missing = missingBusinessDetails();
    if (missing.length)
      return {
        enabled: false,
        reason: `Live payments need lib/business.ts: ${missing.join(", ")}`,
      };
  }
  return { enabled: true, secretKey, webhookSecret, livemode };
}

export const paymentsEnabled = () => paymentsConfig().enabled;

let client: { key: string; stripe: Stripe } | undefined;
export function stripeClient(secretKey: string) {
  if (client?.key !== secretKey)
    client = {
      key: secretKey,
      stripe: new Stripe(secretKey, { maxNetworkRetries: 2, timeout: 20000 }),
    };
  return client.stripe;
}

export function stripeDashboardUrl(
  kind: "payments" | "checkout/sessions",
  id: string,
  livemode: boolean
) {
  return `https://dashboard.stripe.com/${livemode ? "" : "test/"}${kind}/${encodeURIComponent(id)}`;
}
