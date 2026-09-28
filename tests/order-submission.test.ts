import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { stableJson } from "@/lib/orders/submission";
import products from "@/data/products.preview.json";
import { emptyDraft } from "@/lib/orders/validation";
const mocks = vi.hoisted(() => ({
  queue: [] as { data: unknown; error: unknown }[],
  insert: vi.fn(),
  product: {} as Record<string, unknown>,
  checkout: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/payments/checkout", () => ({ startCheckout: mocks.checkout }));
vi.mock("@/lib/orders/rate-limit", () => ({ allowOrderAttempt: () => true }));
vi.mock("@/lib/supabase/admin", () => ({
  orderServiceClient: () => ({
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        insert: (row: unknown) => {
          mocks.insert(row);
          return query;
        },
        maybeSingle: async () => mocks.queue.shift(),
        single: async () => mocks.queue.shift(),
      };
      return query;
    },
  }),
}));
vi.mock("@/lib/supabase/public", () => ({
  publicCatalogueClient: () => ({
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: mocks.product, error: null }),
      };
      return query;
    },
  }),
}));
import { POST } from "@/app/api/orders/route";
const product = products[0];
const body = () => ({
  productSlug: product.slug,
  quotedPrice: 180,
  idempotencyKey: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  draft: {
    ...emptyDraft(product),
    size: "M",
    name: "Test",
    email: "test@example.com",
    whatsapp: "+447700900123",
    country: "GB",
  },
});
const request = (value: unknown) =>
  new Request("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "http://localhost" },
    body: JSON.stringify(value),
  });
function saved() {
  const input = body();
  return {
    reference: "AF-2609-0001",
    public_token: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    payment_status: "enquiry",
    product_snapshot: {
      product,
      submission_hash: createHash("sha256")
        .update(stableJson(input))
        .digest("hex"),
    },
    fit_type: "standard",
    measurement_unit: "cm",
    size: "M",
    measurements: {},
    customisations: {},
    customer_name: "Test",
    email: "test@example.com",
    whatsapp: "+447700900123",
    country: "United Kingdom",
    country_code: "GB",
    notes: "",
  };
}
beforeEach(() => {
  mocks.queue = [];
  mocks.insert.mockReset();
  mocks.product = {
    ...product,
    id: "11111111-1111-4111-8111-111111111111",
    production_max_days: 21,
  };
});
it("persists server-priced enquiries before returning a reference", async () => {
  mocks.queue = [
    { data: null, error: null },
    { data: saved(), error: null },
  ];
  const r = await POST(request(body()));
  expect(r.status).toBe(200);
  expect((await r.json()).summary).toContain("Reference: AF-2609-0001");
  expect(mocks.insert.mock.calls[0][0]).toMatchObject({
    price_usd: 180,
    total_cents: 18000,
    currency: "usd",
    payment_status: "enquiry",
    country: "United Kingdom",
    country_code: "GB",
    measurements: {},
  });
});
it("returns the saved result on retries without another insert", async () => {
  mocks.queue = [{ data: saved(), error: null }];
  const r = await POST(request(body()));
  expect(r.status).toBe(200);
  expect(mocks.insert).not.toHaveBeenCalled();
});
it("handles concurrent duplicate insertion by loading the winning row", async () => {
  mocks.queue = [
    { data: null, error: null },
    { data: null, error: { code: "23505" } },
    { data: saved(), error: null },
  ];
  expect((await POST(request(body()))).status).toBe(200);
});
it("rejects changed prices and reused keys with changed contact details", async () => {
  mocks.queue = [{ data: null, error: null }];
  expect((await POST(request({ ...body(), quotedPrice: 1 }))).status).toBe(409);
  mocks.queue = [{ data: saved(), error: null }];
  expect(
    (
      await POST(
        request({ ...body(), draft: { ...body().draft, name: "Other" } })
      )
    ).status
  ).toBe(409);
  expect(mocks.insert).not.toHaveBeenCalled();
});
it("does not claim success on persistence failure", async () => {
  mocks.queue = [
    { data: null, error: null },
    { data: null, error: { code: "failure" } },
  ];
  const r = await POST(request(body()));
  expect(r.status).toBe(503);
  expect(await r.json()).not.toHaveProperty("reference");
});
it("rejects unsupported sizes before insertion", async () => {
  mocks.queue = [{ data: null, error: null }];
  expect(
    await POST(
      request({ ...body(), draft: { ...body().draft, size: "XXXXL" } })
    )
  ).toHaveProperty("status", 400);
  expect(mocks.insert).not.toHaveBeenCalled();
});

describe("with online payment switched on", () => {
  beforeEach(() => {
    vi.stubEnv("PAYMENTS_ENABLED", "true");
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_123");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_123");
    mocks.checkout.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());
  const online = () => ({ ...saved(), payment_status: "awaiting_payment" });
  it("requires the terms acknowledgement", async () => {
    expect((await POST(request(body()))).status).toBe(400);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("saves an unpaid order with a server total and returns the Stripe link", async () => {
    mocks.queue = [
      { data: null, error: null },
      { data: online(), error: null },
    ];
    mocks.checkout.mockResolvedValue({
      status: "redirect",
      url: "https://checkout.stripe.com/c/pay/cs_test",
    });
    const r = await POST(request({ ...body(), acceptedTerms: true }));
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({
      reference: "AF-2609-0001",
      checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test",
    });
    expect(mocks.insert.mock.calls[0][0]).toMatchObject({
      payment_status: "awaiting_payment",
      total_cents: 18000,
      deposit_percent: 100,
    });
  });
  it("keeps the saved order and offers a retry link when Stripe fails", async () => {
    mocks.queue = [{ data: online(), error: null }];
    mocks.checkout.mockRejectedValue(new Error("stripe down"));
    const r = await POST(request({ ...body(), acceptedTerms: true }));
    expect(r.status).toBe(200);
    const payload = await r.json();
    expect(payload.checkoutUrl).toBeUndefined();
    expect(payload.payUrl).toBe(
      "/checkout/pay/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
    );
  });
});
