import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { money } from "@/lib/site";
import { stripeDashboardUrl } from "@/lib/payments/config";
import { SubmitButton } from "@/components/studio/submit-button";
import {
  alertLabels,
  alertOutcomes,
  fulfilmentLabels,
  fulfilmentStatuses,
  paymentLabels,
} from "@/lib/studio/order-labels";
import {
  checkOrderWithStripe,
  resolvePaymentAlert,
  setOrderStatus,
} from "../actions";

function Fields({ data }: { data: Record<string, unknown> }) {
  return (
    <dl className="space-y-2">
      {Object.entries(data).map(([key, value]) => (
        <div key={key}>
          <dt className="font-semibold">{key.replaceAll("_", " ")}</dt>
          <dd className="whitespace-pre-wrap break-words">
            {typeof value === "object"
              ? JSON.stringify(value)
              : String(value ?? "")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
const when = (value: string | null) =>
  value
    ? `${new Date(value).toLocaleString("en-GB", { timeZone: "UTC" })} UTC`
    : "";
const messages: Record<string, string> = {
  saved: "Status saved.",
  retry: "Status was not saved. The order may have changed; review and retry.",
  unpaid:
    "Not saved: this order is not paid. It cannot go into production or be shipped until payment is received.",
  checked: "Checked with Stripe. Nothing new.",
  updated: "Checked with Stripe. This order was updated.",
  "payments-off": "Online payments are not configured on this server.",
  "stripe-failed": "Stripe could not be reached. Try again later.",
};
type Address = {
  name?: string | null;
  address?: Record<string, string | null>;
};

export default async function Order({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ message?: string }>;
}) {
  const { client } = await requireStudioAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [result, payments, events, history] = await Promise.all([
    client.from("orders").select("*").eq("id", id).maybeSingle(),
    client
      .from("order_payments")
      .select("*")
      .eq("order_id", id)
      .order("created_at"),
    client
      .from("payment_events")
      .select("stripe_event_id,event_type,outcome,received_at,resolved_at")
      .eq("order_id", id)
      .order("received_at"),
    client
      .from("order_status_history")
      .select("from_status,to_status,changed_at")
      .eq("order_id", id)
      .order("changed_at"),
  ]);
  if (result.error) throw new Error("Unable to load order.");
  if (!result.data) notFound();
  const o = result.data;
  const product = o.product_snapshot.product || o.product_snapshot;
  const phone = String(o.whatsapp).replace(/\D/g, "");
  const { message } = await searchParams;
  const shipping = o.shipping_address as Address | null;
  const alerts = (events.data || []).filter(
    event => alertOutcomes.includes(event.outcome) && !event.resolved_at
  );
  const canProduce = ["paid", "partially_refunded", "enquiry"].includes(
    o.payment_status
  );
  return (
    <>
      <Link href="/studio/orders" className="underline">
        All orders
      </Link>
      <h1 className="text-3xl">{o.reference}</h1>
      <p>Submitted {when(o.created_at)}</p>
      {message && messages[message] && <p role="status">{messages[message]}</p>}
      {alerts.map(alert => (
        <div className="studio-alert" role="alert" key={alert.stripe_event_id}>
          <p>{alertLabels[alert.outcome]}</p>
          <form action={resolvePaymentAlert}>
            <input type="hidden" name="event_id" value={alert.stripe_event_id} />
            <input type="hidden" name="order_id" value={id} />
            <SubmitButton>Mark as handled</SubmitButton>
          </form>
        </div>
      ))}
      <h2 className="text-2xl">Payment</h2>
      <p>
        <span className={`status-pill status-pill--${o.payment_status}`}>
          {paymentLabels[o.payment_status] || o.payment_status}
        </span>
      </p>
      <Fields
        data={{
          total: money(o.total_cents ? o.total_cents / 100 : Number(o.price_usd)),
          shipping: o.shipping_cents ? money(o.shipping_cents / 100) : "Included",
          paid_at: when(o.paid_at),
        }}
      />
      {(payments.data || []).map(payment => (
        <div className="border p-3 space-y-1" key={payment.id}>
          <p>
            {money(payment.amount_cents / 100)} ·{" "}
            {paymentLabels[payment.status] || payment.status}
            {payment.refunded_cents
              ? ` · ${money(payment.refunded_cents / 100)} refunded`
              : ""}
            {payment.livemode ? "" : " · test mode"}
          </p>
          <p>Started {when(payment.created_at)}</p>
          {payment.stripe_payment_intent_id ? (
            <a
              className="underline"
              href={stripeDashboardUrl("payments", payment.stripe_payment_intent_id, payment.livemode)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Stripe (refunds are made there)
            </a>
          ) : (
            payment.stripe_session_id && (
              <a
                className="underline"
                href={stripeDashboardUrl("checkout/sessions", payment.stripe_session_id, payment.livemode)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open checkout in Stripe
              </a>
            )
          )}
        </div>
      ))}
      {o.payment_status !== "enquiry" && (
        <form action={checkOrderWithStripe}>
          <input type="hidden" name="id" value={id} />
          <SubmitButton>Check payment with Stripe</SubmitButton>
        </form>
      )}
      <h2 className="text-2xl">Progress</h2>
      {!canProduce && (
        <p>Production and shipping unlock once this order is paid.</p>
      )}
      <form action={setOrderStatus} className="space-y-3">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="updated_at" value={o.updated_at} />
        <label>
          Status
          <select
            name="status"
            className="block border p-3"
            defaultValue={o.status}
          >
            {fulfilmentStatuses.map(value => (
              <option
                key={value}
                value={value}
                disabled={
                  !canProduce &&
                  value !== o.status &&
                  (value === "in_production" || value === "shipped")
                }
              >
                {fulfilmentLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton>Save status</SubmitButton>
      </form>
      {!!history.data?.length && (
        <ul className="space-y-1">
          {history.data.map((entry, index) => (
            <li key={index}>
              {when(entry.changed_at)}:{" "}
              {fulfilmentLabels[entry.from_status] || entry.from_status} →{" "}
              {fulfilmentLabels[entry.to_status] || entry.to_status}
            </li>
          ))}
        </ul>
      )}
      <h2 className="text-2xl">Dress</h2>
      <Fields
        data={{
          dress: product.name,
          price_at_order: money(Number(o.price_usd)),
          fabric: product.fabric || "Unconfirmed",
        }}
      />
      <h2 className="text-2xl">Fit</h2>
      <Fields
        data={{
          fit: o.fit_type,
          size: o.size,
          unit: o.measurement_unit,
          ...o.measurements,
        }}
      />
      <h2 className="text-2xl">Customisations</h2>
      <Fields data={o.customisations} />
      <h2 className="text-2xl">Customer</h2>
      <Fields
        data={{
          name: o.customer_name,
          email: o.email,
          whatsapp: o.whatsapp,
          country: o.country,
          notes: o.notes,
        }}
      />
      {shipping?.address && (
        <>
          <h2 className="text-2xl">Delivery address</h2>
          <p className="whitespace-pre-wrap">
            {[
              shipping.name,
              shipping.address.line1,
              shipping.address.line2,
              [shipping.address.postal_code, shipping.address.city]
                .filter(Boolean)
                .join(" "),
              shipping.address.state,
              shipping.address.country,
            ]
              .filter(Boolean)
              .join("\n")}
          </p>
        </>
      )}
      {/^[1-9]\d{7,14}$/.test(phone) && (
        <a
          className="button"
          href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${o.customer_name}, regarding your Saffi Boutique order ${o.reference}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Message customer on WhatsApp
        </a>
      )}
      {o.email && (
        <p>
          <a className="underline" href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Saffi Boutique order ${o.reference}`)}`}>
            Email customer instead
          </a>
        </p>
      )}
      {!!events.data?.length && (
        <details>
          <summary>Stripe event log</summary>
          <ul className="space-y-1">
            {events.data.map(event => (
              <li key={event.stripe_event_id}>
                {when(event.received_at)} · {event.event_type} · {event.outcome}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}
