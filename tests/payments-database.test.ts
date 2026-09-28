import { beforeAll, afterAll, afterEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

// Exercises supabase/payments-upgrade.sql on a database that already holds a
// V1 enquiry, exactly as it will be applied to the live project.
const db = new PGlite();
const admin = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const product = "33333333-3333-4333-8333-333333333333";
let legacyId = "";
let key = 0;

async function role(name: "anon" | "authenticated" | "service_role", user = "") {
  await db.exec(`reset role; set role ${name};`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
}
const uuid = () =>
  `aaaaaaaa-aaaa-4aaa-8aaa-${String(++key).padStart(12, "0")}`;

async function onlineOrder(total = 18000) {
  const result = await db.query<{ id: string }>(
    `insert into public.orders (idempotency_key, product_id, product_snapshot, price_usd,
      deposit_percent, fit_type, measurement_unit, size, customer_name, email, whatsapp, country,
      country_code, currency, total_cents, payment_status)
     values ($1, $2, '{"product":{"name":"Test dress"}}', 180, 100, 'standard', 'cm', 'M',
      'Buyer', 'b@example.com', '+447700900123', 'United Kingdom', 'GB', 'usd', $3,
      'awaiting_payment') returning id`,
    [uuid(), product, total]
  );
  return result.rows[0].id;
}
async function openPayment(order: string, livemode = false) {
  const result = await db.query<{ id: string; amount_cents: number }>(
    "select (p).id, (p).amount_cents from (select public.open_order_payment($1, $2) as p) x",
    [order, livemode]
  );
  return result.rows[0];
}
async function checkoutEvent(
  eventId: string,
  type: string,
  payment: string | null,
  session: string,
  options: { paid?: boolean; amount?: number; livemode?: boolean; intent?: string } = {}
) {
  const result = await db.query<{ outcome: string }>(
    "select public.apply_checkout_session_event($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as outcome",
    [
      eventId,
      type,
      options.livemode ?? false,
      session,
      payment,
      options.intent ?? `pi_${session}`,
      options.amount ?? 18000,
      "usd",
      options.paid ?? true,
      JSON.stringify({ name: "Buyer", address: { country: "GB", city: "London" } }),
    ]
  );
  return result.rows[0].outcome;
}
async function chargeEvent(
  eventId: string,
  type: string,
  intent: string,
  refunded: number | null,
  dispute: string | null = null
) {
  const result = await db.query<{ outcome: string }>(
    "select public.apply_charge_event($1,$2,false,$3,$4,$5) as outcome",
    [eventId, type, intent, refunded, dispute]
  );
  return result.rows[0].outcome;
}
const orderState = async (id: string) =>
  (
    await db.query<{ payment_status: string; status: string; shipping_address: unknown }>(
      "select payment_status, status, shipping_address from public.orders where id = $1",
      [id]
    )
  ).rows[0];
const paymentState = async (id: string) =>
  (
    await db.query<{ status: string; refunded_cents: number; stripe_session_id: string }>(
      "select status, refunded_cents, stripe_session_id from public.order_payments where id = $1",
      [id]
    )
  ).rows[0];
async function setSession(payment: string, session: string) {
  await db.query("update public.order_payments set stripe_session_id = $2 where id = $1", [
    payment,
    session,
  ]);
}

beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
  `);
  await db.exec(fs.readFileSync("supabase/setup.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/gallery-hardening.sql", "utf8"));
  await db.exec(`
    insert into auth.users values ('${admin}'), ('${other}');
    insert into saffi_private.studio_admin (user_id) values ('${admin}');
    insert into public.products (id, slug, name, price_usd, published, details_confirmed)
      values ('${product}', 'dress', 'Dress', 180, true, true);
  `);
  const legacy = await db.query<{ id: string }>(
    `insert into public.orders (idempotency_key, product_id, product_snapshot, price_usd,
      fit_type, measurement_unit, size, customer_name, email, whatsapp, country)
     values ('99999999-9999-4999-8999-999999999999', '${product}', '{}', 180, 'standard', 'cm', 'M',
      'Legacy', 'l@example.com', '+447700900123', 'United Kingdom') returning id`
  );
  legacyId = legacy.rows[0].id;
  await db.exec(fs.readFileSync("supabase/payments-upgrade.sql", "utf8"));
}, 60000);
afterEach(async () => {
  await db.exec("reset role");
});
afterAll(async () => {
  await db.close();
});

describe("payments upgrade", () => {
  it("keeps existing orders and marks them as unpaid enquiries", async () => {
    const legacy = await orderState(legacyId);
    expect(legacy.payment_status).toBe("enquiry");
    expect(legacy.status).toBe("new");
  });

  it("hides payments and events from visitors and non-admin users", async () => {
    await role("service_role");
    const order = await onlineOrder();
    await openPayment(order);
    await role("anon");
    for (const table of ["order_payments", "payment_events", "order_status_history"])
      await expect(db.query(`select * from public.${table}`)).rejects.toThrow(
        /permission denied/
      );
    await expect(
      db.query("select public.apply_checkout_session_event('e','t',false,'s',null,null,1,'usd',true,null)")
    ).rejects.toThrow(/permission denied/);
    await role("authenticated", other);
    expect((await db.query("select * from public.order_payments")).rows).toHaveLength(0);
    await expect(
      db.query("select public.open_order_payment($1, false)", [order])
    ).rejects.toThrow(/permission denied/);
    await role("authenticated", admin);
    expect((await db.query("select * from public.order_payments")).rows.length).toBeGreaterThan(0);
    await expect(
      db.query("update public.order_payments set status = 'paid'")
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.query("update public.orders set payment_status = 'paid'")
    ).rejects.toThrow(/permission denied/);
  });

  it("requires a price snapshot and country for online orders", async () => {
    await role("service_role");
    await expect(
      db.query(
        `insert into public.orders (idempotency_key, product_id, product_snapshot, price_usd,
          fit_type, measurement_unit, size, customer_name, email, whatsapp, country, payment_status)
         values ($1, $2, '{}', 180, 'standard', 'cm', 'M', 'B', 'b@example.com', '+447700900123',
          'UK', 'awaiting_payment')`,
        [uuid(), product]
      )
    ).rejects.toThrow(/orders_online_payment_snapshot/);
  });

  it("reuses one open attempt for the frozen total", async () => {
    await role("service_role");
    const order = await onlineOrder(17999);
    const first = await openPayment(order);
    const again = await openPayment(order);
    expect(again.id).toBe(first.id);
    expect(first.amount_cents).toBe(17999);
    await expect(openPayment(order, true)).rejects.toThrow(/payment_mode_changed/);
  });

  it("records payment only from a matching paid event, once", async () => {
    await role("service_role");
    const order = await onlineOrder();
    const pay = await openPayment(order);
    await setSession(pay.id, "cs_a");
    expect(await checkoutEvent("evt_1", "checkout.session.completed", pay.id, "cs_a")).toBe("paid");
    expect(await checkoutEvent("evt_1", "checkout.session.completed", pay.id, "cs_a")).toBe(
      "duplicate_event"
    );
    expect(await checkoutEvent("evt_2", "checkout.session.completed", pay.id, "cs_a")).toBe(
      "already_recorded"
    );
    const state = await orderState(order);
    expect(state.payment_status).toBe("paid");
    expect(state.shipping_address).toMatchObject({ address: { country: "GB" } });
    // A late expiry must not undo the payment.
    expect(await checkoutEvent("evt_3", "checkout.session.expired", pay.id, "cs_a")).toBe("ignored");
    expect((await paymentState(pay.id)).status).toBe("paid");
    // The order cannot be paid for again.
    await expect(openPayment(order)).rejects.toThrow(/order_not_payable/);
  });

  it("flags wrong amounts, modes and sessions instead of crediting them", async () => {
    await role("service_role");
    const order = await onlineOrder();
    const pay = await openPayment(order);
    await setSession(pay.id, "cs_b");
    expect(
      await checkoutEvent("evt_4", "checkout.session.completed", pay.id, "cs_b", { amount: 100 })
    ).toBe("mismatch");
    expect(
      await checkoutEvent("evt_5", "checkout.session.completed", pay.id, "cs_b", { livemode: true })
    ).toBe("mismatch");
    expect(await checkoutEvent("evt_6", "checkout.session.completed", pay.id, "cs_other")).toBe(
      "mismatch"
    );
    expect(await checkoutEvent("evt_7", "checkout.session.completed", null, "cs_unknown")).toBe(
      "unmatched"
    );
    expect((await orderState(order)).payment_status).toBe("awaiting_payment");
    await role("authenticated", admin);
    const alerts = await db.query(
      "select outcome from public.payment_events where outcome in ('mismatch','unmatched')"
    );
    expect(alerts.rows).toHaveLength(4);
  });

  it("handles delayed payments, failures and expiry", async () => {
    await role("service_role");
    const order = await onlineOrder();
    const pay = await openPayment(order);
    await setSession(pay.id, "cs_c");
    expect(
      await checkoutEvent("evt_8", "checkout.session.completed", pay.id, "cs_c", { paid: false })
    ).toBe("awaiting_async_payment");
    expect((await orderState(order)).payment_status).toBe("awaiting_payment");
    expect(await checkoutEvent("evt_9", "checkout.session.async_payment_failed", pay.id, "cs_c")).toBe(
      "failed"
    );
    // A new attempt can start after failure, and succeed asynchronously.
    const retry = await openPayment(order);
    expect(retry.id).not.toBe(pay.id);
    await setSession(retry.id, "cs_d");
    expect(
      await checkoutEvent("evt_10", "checkout.session.async_payment_succeeded", retry.id, "cs_d")
    ).toBe("paid");
    expect((await orderState(order)).payment_status).toBe("paid");

    const abandoned = await onlineOrder();
    const open = await openPayment(abandoned);
    await setSession(open.id, "cs_e");
    expect(await checkoutEvent("evt_11", "checkout.session.expired", open.id, "cs_e")).toBe("expired");
    expect((await orderState(abandoned)).payment_status).toBe("awaiting_payment");
  });

  it("never credits a second successful payment for the same order", async () => {
    await role("service_role");
    const order = await onlineOrder();
    const first = await openPayment(order);
    await setSession(first.id, "cs_f");
    // Customer abandons the first tab; it is expired locally, then paid late.
    await db.query("update public.order_payments set status = 'expired' where id = $1", [first.id]);
    const second = await openPayment(order);
    await setSession(second.id, "cs_g");
    expect(await checkoutEvent("evt_12", "checkout.session.completed", second.id, "cs_g")).toBe("paid");
    expect(await checkoutEvent("evt_13", "checkout.session.completed", first.id, "cs_f")).toBe(
      "duplicate_payment"
    );
    expect((await paymentState(first.id)).status).toBe("duplicate");
    expect((await orderState(order)).payment_status).toBe("paid");
  });

  it("records refunds and disputes reported by Stripe", async () => {
    await role("service_role");
    const order = await onlineOrder();
    const pay = await openPayment(order);
    await setSession(pay.id, "cs_h");
    await checkoutEvent("evt_14", "checkout.session.completed", pay.id, "cs_h", { intent: "pi_h" });
    expect(await chargeEvent("evt_15", "charge.refunded", "pi_h", 5000)).toBe("partially_refunded");
    expect((await orderState(order)).payment_status).toBe("partially_refunded");
    // Out-of-order older refund total never lowers the recorded amount.
    expect(await chargeEvent("evt_16", "charge.refunded", "pi_h", 1000)).toBe("partially_refunded");
    expect((await paymentState(pay.id)).refunded_cents).toBe(5000);
    expect(await chargeEvent("evt_17", "charge.dispute.created", "pi_h", null)).toBe("disputed");
    expect((await orderState(order)).payment_status).toBe("disputed");
    expect(await chargeEvent("evt_18", "charge.dispute.closed", "pi_h", null, "won")).toBe(
      "partially_refunded"
    );
    expect(await chargeEvent("evt_19", "charge.refunded", "pi_h", 18000)).toBe("refunded");
    expect((await orderState(order)).payment_status).toBe("refunded");
    expect(await chargeEvent("evt_20", "charge.refunded", "pi_unknown", 100)).toBe("unmatched");
  });

  it("blocks production and shipping until paid, and records who changed status", async () => {
    await role("service_role");
    const unpaid = await onlineOrder();
    const paid = await onlineOrder();
    const pay = await openPayment(paid);
    await setSession(pay.id, "cs_i");
    await checkoutEvent("evt_21", "checkout.session.completed", pay.id, "cs_i");
    await role("authenticated", admin);
    await expect(
      db.query("update public.orders set status = 'in_production' where id = $1", [unpaid])
    ).rejects.toThrow(/Payment must be received/);
    await expect(
      db.query("update public.orders set status = 'shipped' where id = $1", [unpaid])
    ).rejects.toThrow(/Payment must be received/);
    await db.query("update public.orders set status = 'cancelled' where id = $1", [unpaid]);
    await db.query("update public.orders set status = 'in_production' where id = $1", [paid]);
    await db.query("update public.orders set status = 'shipped' where id = $1", [paid]);
    const history = await db.query<{ to_status: string; actor: string }>(
      "select to_status, actor from public.order_status_history where order_id = $1 order by id",
      [paid]
    );
    expect(history.rows).toEqual([
      { to_status: "in_production", actor: admin },
      { to_status: "shipped", actor: admin },
    ]);
    // Legacy enquiries keep their manual workflow.
    await db.query("update public.orders set status = 'in_production' where id = $1", [legacyId]);
  });

  it("lets the admin resolve alerts but not rewrite the event log", async () => {
    await role("authenticated", admin);
    await db.query(
      "update public.payment_events set resolved_at = now() where stripe_event_id = 'evt_7'"
    );
    await expect(
      db.query("update public.payment_events set outcome = 'paid' where stripe_event_id = 'evt_7'")
    ).rejects.toThrow(/permission denied/);
    await expect(db.query("delete from public.payment_events")).rejects.toThrow(
      /permission denied/
    );
  });
});
