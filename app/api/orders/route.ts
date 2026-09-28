import { createHash } from "node:crypto";
import { publicCatalogueClient } from "@/lib/supabase/public";
import { orderServiceClient } from "@/lib/supabase/admin";
import { readLimitedBody } from "@/lib/request-body";
import { submissionSchema, stableJson } from "@/lib/orders/submission";
import { validateOrder, type OrderDraft } from "@/lib/orders/validation";
import { countryName, orderSummary } from "@/lib/orders/summary";
import { allowOrderAttempt } from "@/lib/orders/rate-limit";
import { whatsappLink } from "@/lib/site";
import { currency, orderTotals } from "@/lib/commerce";
import { paymentsEnabled } from "@/lib/payments/config";
import { startCheckout } from "@/lib/payments/checkout";
import type { Product } from "@/lib/types";
import { logFailure } from "@/lib/safe-log";

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
type SavedOrder = {
  reference: string;
  public_token: string;
  payment_status: string;
  product_snapshot: {
    product: Product;
    submission_hash: string;
    summary?: string;
  };
  fit_type: "standard" | "custom";
  measurement_unit: "cm" | "in";
  size: string | null;
  measurements: Record<string, string>;
  customisations: Record<string, string>;
  customer_name: string;
  email: string;
  whatsapp: string;
  country: string;
  country_code: string | null;
  notes: string;
};
async function confirmation(row: SavedOrder, hash: string) {
  if (row.product_snapshot.submission_hash !== hash)
    return reply(
      {
        error:
          "This submission key was already used for different details. Refresh before sending a new order.",
      },
      409
    );
  const payUrl = `/checkout/pay/${row.public_token}`;
  if (row.payment_status !== "enquiry") {
    // Online order: send the customer to Stripe. The order is already saved, so
    // a Stripe failure leaves a working retry link rather than a lost order.
    try {
      const checkout = await startCheckout(row.public_token);
      if (checkout.status === "redirect")
        return reply({ reference: row.reference, checkoutUrl: checkout.url, payUrl });
    } catch {
      logFailure("checkout_start_failed");
    }
    return reply({ reference: row.reference, payUrl });
  }
  const draft: OrderDraft = {
    fit: row.fit_type,
    unit: row.measurement_unit,
    size: row.size || "",
    measurements: row.measurements,
    customisations: row.customisations,
    name: row.customer_name,
    email: row.email,
    whatsapp: row.whatsapp,
    country: row.country_code || row.country,
    notes: row.notes,
  };
  const summary = row.product_snapshot.summary
    ? row.product_snapshot.summary.replace(
        "\n",
        `\nReference: ${row.reference}\n`
      )
    : orderSummary(row.product_snapshot.product, draft, row.reference);
  return reply({
    reference: row.reference,
    summary,
    whatsappUrl: whatsappLink(summary),
  });
}
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return reply({ error: "Invalid request origin." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return reply({ error: "Expected JSON." }, 415);
  let input: unknown;
  try {
    input = JSON.parse(
      new TextDecoder().decode(await readLimitedBody(request, 32768))
    );
  } catch {
    return reply({ error: "Invalid or oversized order." }, 400);
  }
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success)
    return reply({ error: "Check the order fields and try again." }, 400);
  const body = parsed.data;
  const online = paymentsEnabled();
  if (online && body.acceptedTerms !== true)
    return reply(
      { error: "Please accept the terms and refund policy to continue." },
      400
    );
  // The acknowledgement is not part of the order, so retries hash the same.
  const hashed: Partial<typeof body> = { ...body };
  delete hashed.acceptedTerms;
  const hash = createHash("sha256").update(stableJson(hashed)).digest("hex");
  try {
    const db = orderServiceClient();
    const existing = await db
      .from("orders")
      .select("*")
      .eq("idempotency_key", body.idempotencyKey)
      .maybeSingle();
    if (existing.error)
      return reply(
        { error: "Unable to check this order. Retry using the same form." },
        503
      );
    if (existing.data) return confirmation(existing.data as SavedOrder, hash);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!allowOrderAttempt(createHash("sha256").update(ip).digest("hex")))
      return reply(
        {
          error: "Too many orders. Please wait ten minutes before trying again.",
        },
        429
      );
    const result = await publicCatalogueClient()
      .from("products")
      .select("*")
      .eq("slug", body.productSlug)
      .eq("published", true)
      .maybeSingle();
    if (result.error)
      return reply({ error: "Catalogue unavailable. Please retry." }, 503);
    if (!result.data)
      return reply({ error: "This dress is no longer available." }, 404);
    const row = result.data;
    if (Number(row.price_usd) !== body.quotedPrice)
      return reply(
        {
          error:
            "The price has changed. Refresh the dress page and review the updated price before submitting.",
        },
        409
      );
    const product: Product = {
      ...row,
      price_usd: Number(row.price_usd),
      images: [],
      production_days: row.production_max_days,
      accent: "#1a0f1c",
    };
    const validated = validateOrder(body.draft, product);
    if (!validated.draft)
      return reply(
        {
          error:
            "Some options have changed or are invalid. Review your details.",
          errors: validated.errors,
        },
        400
      );
    const d = validated.draft;
    const totals = orderTotals(product.price_usd);
    const saved = await db
      .from("orders")
      .insert({
        idempotency_key: body.idempotencyKey,
        product_id: row.id,
        product_snapshot: {
          product,
          submission_hash: hash,
          summary: orderSummary(product, d, undefined, online),
        },
        price_usd: product.price_usd,
        deposit_percent: 100,
        currency,
        shipping_cents: totals.shippingCents,
        total_cents: totals.totalCents,
        payment_status: online ? "awaiting_payment" : "enquiry",
        fit_type: d.fit,
        measurement_unit: d.unit,
        size: d.fit === "standard" ? d.size : null,
        measurements: d.fit === "custom" ? d.measurements : {},
        customisations: d.customisations,
        customer_name: d.name,
        email: d.email,
        whatsapp: d.whatsapp,
        country: countryName(d.country),
        country_code: d.country,
        notes: d.notes,
      })
      .select("*")
      .single();
    if (saved.error?.code === "23505") {
      const retry = await db
        .from("orders")
        .select("*")
        .eq("idempotency_key", body.idempotencyKey)
        .maybeSingle();
      if (retry.data) return confirmation(retry.data as SavedOrder, hash);
    }
    if (saved.error || !saved.data) {
      logFailure("order_insert_failed", saved.error?.code);
      return reply(
        {
          error: "Your order could not be saved. Retry using this same form.",
        },
        503
      );
    }
    return confirmation(saved.data as SavedOrder, hash);
  } catch {
    logFailure("order_submit_failed");
    return reply(
      {
        error:
          "Order service is unavailable. Your details remain in this form; please retry.",
      },
      503
    );
  }
}
