import type { Metadata } from "next";
import Link from "next/link";
import { orderBySession } from "@/lib/payments/orders";
import { money, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

// Shows the state recorded by the webhook. It never records a payment itself:
// arriving here only means the customer came back from Stripe.
export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;
  const found =
    session_id && /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(session_id)
      ? await orderBySession(session_id)
      : null;
  if (!found)
    return (
      <section className="container checkout-page">
        <h1>We could not find this payment</h1>
        <p>
          If you were charged, your order is safe. Please contact us with your
          order reference.
        </p>
        <Link className="button" href="/collection">
          Back to the collection
        </Link>
      </section>
    );
  const { order, paymentStatus } = found;
  const paid = paymentStatus !== "pending" && paymentStatus !== "failed" && paymentStatus !== "expired";
  const help = whatsappLink(
    `Hello, I have just ordered from Saffi Boutique. My order reference is ${order.reference}.`
  );
  return (
    <section className="container checkout-page">
      <p className="eyebrow">Order {order.reference}</p>
      <h1>{paid ? "Thank you — payment received" : "Payment processing"}</h1>
      {paid ? (
        <p>
          Your {order.product_snapshot.product?.name || "dress"} is now in the
          production queue.
          {order.total_cents ? ` We received ${money(order.total_cents / 100)}.` : ""}{" "}
          Stripe will email your receipt.
        </p>
      ) : paymentStatus === "pending" ? (
        <>
          <p>
            We are waiting for the payment confirmation from Stripe. This
            usually takes a few seconds; some payment methods take longer.
          </p>
          <meta httpEquiv="refresh" content="5" />
          <p>This page refreshes automatically.</p>
        </>
      ) : (
        <p>
          This payment did not complete.{" "}
          <Link className="underline" href={`/checkout/pay/${order.public_token}`}>
            Try again
          </Link>
          .
        </p>
      )}
      <p>
        Keep your reference: <strong>{order.reference}</strong>
      </p>
      {help && (
        <a className="button" href={help} target="_blank" rel="noopener noreferrer">
          Message us on WhatsApp
        </a>
      )}
    </section>
  );
}
