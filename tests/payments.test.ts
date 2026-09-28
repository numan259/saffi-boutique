import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  orderServiceClient: () => ({ rpc: mocks.rpc }),
}));
import { paymentsConfig } from "@/lib/payments/config";
import { POST } from "@/app/api/stripe/webhook/route";

const secret = "whsec_test_secret";
const stripe = new Stripe("sk_test_123");
function signedRequest(event: object, signingSecret = secret) {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({
    payload,
    secret: signingSecret,
  });
  return new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": header, "content-type": "application/json" },
    body: payload,
  });
}
const sessionEvent = (overrides: object = {}) => ({
  id: "evt_123",
  object: "event",
  type: "checkout.session.completed",
  livemode: false,
  data: {
    object: {
      id: "cs_test_abc",
      object: "checkout.session",
      amount_total: 18000,
      currency: "usd",
      payment_status: "paid",
      payment_intent: "pi_123",
      metadata: { order_payment_id: "11111111-1111-4111-8111-111111111111" },
      collected_information: {
        shipping_details: {
          name: "Buyer",
          address: { country: "GB", city: "London" },
        },
      },
    },
  },
  ...overrides,
});

beforeEach(() => {
  vi.stubEnv("PAYMENTS_ENABLED", "true");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
  mocks.rpc.mockReset();
  mocks.rpc.mockResolvedValue({ data: "paid", error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("payments switch", () => {
  it("stays off unless explicitly enabled with a valid key pair", () => {
    expect(paymentsConfig({}).enabled).toBe(false);
    expect(
      paymentsConfig({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: "pk_test_1", STRIPE_WEBHOOK_SECRET: secret }).enabled
    ).toBe(false);
    expect(
      paymentsConfig({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: "sk_test_1" }).enabled
    ).toBe(false);
    expect(
      paymentsConfig({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: "sk_test_1", STRIPE_WEBHOOK_SECRET: secret })
    ).toMatchObject({ enabled: true, livemode: false });
  });
  it("refuses live keys until the seller's business details are complete", () => {
    const config = paymentsConfig({
      PAYMENTS_ENABLED: "true",
      STRIPE_SECRET_KEY: "sk_live_1",
      STRIPE_WEBHOOK_SECRET: secret,
    });
    expect(config.enabled).toBe(false);
    expect(config.enabled || config.reason).toMatch(/lib\/business\.ts/);
  });
});

describe("Stripe webhook", () => {
  it("rejects unsigned and wrongly signed requests without touching the database", async () => {
    const unsigned = new Request("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: JSON.stringify(sessionEvent()),
    });
    expect((await POST(unsigned)).status).toBe(400);
    expect((await POST(signedRequest(sessionEvent(), "whsec_other"))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("applies a verified checkout event through the database function", async () => {
    const response = await POST(signedRequest(sessionEvent()));
    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("apply_checkout_session_event", {
      event_id: "evt_123",
      event_type: "checkout.session.completed",
      event_livemode: false,
      session_id: "cs_test_abc",
      payment_id: "11111111-1111-4111-8111-111111111111",
      payment_intent: "pi_123",
      amount: 18000,
      currency_code: "usd",
      is_paid: true,
      shipping: { name: "Buyer", address: { country: "GB", city: "London" } },
    });
  });
  it("asks Stripe to retry when the database is unavailable", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "08006" } });
    expect((await POST(signedRequest(sessionEvent()))).status).toBe(500);
  });
  it("ignores other modes and unrelated event types", async () => {
    expect((await POST(signedRequest(sessionEvent({ livemode: true })))).status).toBe(200);
    expect(
      (await POST(signedRequest(sessionEvent({ type: "customer.created" })))).status
    ).toBe(200);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("records refunds and disputes by payment intent", async () => {
    mocks.rpc.mockResolvedValue({ data: "refunded", error: null });
    await POST(
      signedRequest({
        id: "evt_r",
        object: "event",
        type: "charge.refunded",
        livemode: false,
        data: { object: { id: "ch_1", object: "charge", payment_intent: "pi_123", amount_refunded: 18000 } },
      })
    );
    expect(mocks.rpc).toHaveBeenCalledWith("apply_charge_event", {
      event_id: "evt_r",
      event_type: "charge.refunded",
      event_livemode: false,
      payment_intent: "pi_123",
      refunded: 18000,
      dispute_status: null,
    });
  });
  it("is unavailable while payments are switched off", async () => {
    vi.stubEnv("PAYMENTS_ENABLED", "false");
    expect((await POST(signedRequest(sessionEvent()))).status).toBe(503);
  });
});
