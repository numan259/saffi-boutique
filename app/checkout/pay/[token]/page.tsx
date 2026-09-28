import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { orderByToken } from "@/lib/payments/orders";
import { paymentsEnabled } from "@/lib/payments/config";
import { money, whatsappLink } from "@/lib/site";
import { priceNote } from "@/lib/commerce";

export const metadata: Metadata = {
  title: "Complete your payment",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const notices: Record<string, string> = {
  failed: "Payment could not be started. Please try again in a moment.",
  unavailable: "Online payment is not available for this order right now.",
  paid: "This order is already paid.",
};

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ message?: string }>;
}) {
  const { token } = await params;
  if (!z.uuid().safeParse(token).success) notFound();
  const order = await orderByToken(token);
  if (!order) notFound();
  const { message } = await searchParams;
  const name = order.product_snapshot.product?.name || "Your dress";
  const paid = !["awaiting_payment", "enquiry"].includes(order.payment_status);
  const canPay =
    order.payment_status === "awaiting_payment" &&
    order.status !== "cancelled" &&
    paymentsEnabled();
  const help = whatsappLink(
    `Hello, I have a question about my Saffi Boutique order ${order.reference}.`
  );
  return (
    <section className="container checkout-page">
      <p className="eyebrow">Order {order.reference}</p>
      <h1>{paid ? "Payment received" : "Complete your payment"}</h1>
      {message && notices[message] && (
        <p role="status" className="checkout-notice">
          {notices[message]}
        </p>
      )}
      <dl className="checkout-facts">
        <div>
          <dt>Piece</dt>
          <dd>{name}</dd>
        </div>
        {order.total_cents && (
          <div>
            <dt>Total</dt>
            <dd>
              {money(order.total_cents / 100)} · {priceNote.toLowerCase()}
            </dd>
          </div>
        )}
      </dl>
      {paid ? (
        <p>
          Thank you. Your order is in the production queue. We will contact you
          on WhatsApp with updates.
        </p>
      ) : canPay ? (
        <form action="/api/checkout" method="post" className="space-y-3">
          <input type="hidden" name="token" value={order.public_token} />
          <p>
            Your order is saved but not yet paid. Production starts once payment
            is confirmed.
          </p>
          <button className="button button--dark">Pay securely with Stripe</button>
        </form>
      ) : (
        <p>Please contact us to complete this order.</p>
      )}
      <p className="checkout-links">
        {help && (
          <a href={help} target="_blank" rel="noopener noreferrer">
            Questions? Message us on WhatsApp
          </a>
        )}
        <Link href="/collection">Back to the collection</Link>
      </p>
    </section>
  );
}
