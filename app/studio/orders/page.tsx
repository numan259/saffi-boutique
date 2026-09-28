import Link from "next/link";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { money } from "@/lib/site";
import { SubmitButton } from "@/components/studio/submit-button";
import {
  fulfilmentLabels,
  fulfilmentStatuses,
  paymentLabels,
  paymentStatuses,
} from "@/lib/studio/order-labels";
import { checkStaleWithStripe } from "./actions";

const messages: Record<string, string> = {
  checked: "Checked with Stripe. Nothing new.",
  updated: "Checked with Stripe. Some orders were updated.",
  "stripe-failed": "Stripe could not be reached. Try again later.",
};

export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    payment?: string;
    page?: string;
    message?: string;
  }>;
}) {
  const { client } = await requireStudioAdmin();
  const params = await searchParams;
  const q = (params.q || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 30);
  const status = (fulfilmentStatuses as readonly string[]).includes(
    params.status || ""
  )
    ? params.status!
    : "";
  const payment = (paymentStatuses as readonly string[]).includes(
    params.payment || ""
  )
    ? params.payment!
    : "";
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(params.page || "1", 10) || 1)
  );
  let query = client
    .from("orders")
    .select(
      "id,reference,customer_name,country,created_at,status,payment_status,total_cents,price_usd,product_snapshot",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * 25, page * 25 - 1);
  if (q) query = query.ilike("reference", `%${q}%`);
  if (status) query = query.eq("status", status);
  if (payment) query = query.eq("payment_status", payment);
  const result = await query;
  if (result.error) throw new Error("Unable to load orders. Please retry.");
  function pageLink(n: number) {
    return `/studio/orders?${new URLSearchParams({ q, status, payment, page: String(n) })}`;
  }
  return (
    <>
      <Link href="/studio" className="underline">
        Back to Studio
      </Link>
      <h1 className="text-3xl">Orders</h1>
      {params.message && messages[params.message] && (
        <p role="status">{messages[params.message]}</p>
      )}
      <form className="space-y-3">
        <label className="block">
          Reference
          <input
            className="block border p-3 w-full"
            name="q"
            defaultValue={q}
            placeholder="AF-2609-0001"
          />
        </label>
        <label className="block">
          Payment
          <select
            className="block border p-3"
            name="payment"
            defaultValue={payment}
          >
            <option value="">All payments</option>
            {paymentStatuses.map(value => (
              <option key={value} value={value}>
                {paymentLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Progress
          <select
            className="block border p-3"
            name="status"
            defaultValue={status}
          >
            <option value="">All</option>
            {fulfilmentStatuses.map(value => (
              <option key={value} value={value}>
                {fulfilmentLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <button className="button">Search</button>
      </form>
      <form action={checkStaleWithStripe}>
        <SubmitButton>Check unpaid orders with Stripe</SubmitButton>
      </form>
      <p>{result.count || 0} orders</p>
      <div className="space-y-4">
        {result.data.map(order => (
          <article className="studio-order-card border p-4 space-y-2" key={order.id}>
            <Link className="underline" href={`/studio/orders/${order.id}`}>
              {order.reference}
            </Link>
            <p>
              {order.product_snapshot?.product?.name ||
                order.product_snapshot?.name ||
                "Dress"}{" "}
              ·{" "}
              {money(
                order.total_cents
                  ? order.total_cents / 100
                  : Number(order.price_usd)
              )}
            </p>
            <p>
              {order.customer_name} · {order.country}
            </p>
            <p>
              <span className={`status-pill status-pill--${order.payment_status}`}>
                {paymentLabels[order.payment_status] || order.payment_status}
              </span>{" "}
              <span className="status-pill">
                {fulfilmentLabels[order.status] || order.status}
              </span>
            </p>
            <p>
              {new Date(order.created_at).toLocaleString("en-GB", {
                timeZone: "UTC",
              })}{" "}
              UTC
            </p>
          </article>
        ))}
      </div>
      <nav className="flex gap-5" aria-label="Order pages">
        {page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
        {page * 25 < (result.count || 0) && (
          <Link href={pageLink(page + 1)}>Next</Link>
        )}
      </nav>
    </>
  );
}
