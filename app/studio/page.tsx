import Link from "next/link";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { signOut } from "./actions";
import { SubmitButton } from "@/components/studio/submit-button";
import {
  alertLabels,
  alertOutcomes,
  fulfilmentLabels,
  paymentLabels,
} from "@/lib/studio/order-labels";

export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { user, client } = await requireStudioAdmin();
  const [toMake, recentOrders, alerts] = await Promise.all([
    // Paid (or legacy enquiry) orders that have not started production.
    client
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "new")
      .in("payment_status", ["paid", "enquiry"]),
    client
      .from("orders")
      .select("id,reference,status,payment_status")
      .order("created_at", { ascending: false })
      .limit(5),
    client
      .from("payment_events")
      .select("stripe_event_id,order_id,outcome")
      .in("outcome", alertOutcomes)
      .is("resolved_at", null)
      .order("received_at", { ascending: false })
      .limit(10),
  ]);
  const { message } = await searchParams;
  return (
    <>
      <h1 className="text-3xl">Your Studio</h1>
      {message === "password-saved" && (
        <p role="status">Your password has been saved.</p>
      )}
      <p>Signed in as {user.email}.</p>
      <p>
        <Link href="/studio/products" className="button">
          Manage products
        </Link>
      </p>
      <p>
        Review your dresses, edit their details and manage draft or published
        status.
      </p>
      {!!alerts.data?.length && (
        <div className="studio-alert" role="alert">
          <h2 className="text-xl">Payments needing attention</h2>
          {alerts.data.map(alert => (
            <p key={alert.stripe_event_id}>
              {alertLabels[alert.outcome]}
              {alert.order_id && (
                <>
                  {" "}
                  <Link
                    className="underline"
                    href={`/studio/orders/${alert.order_id}`}
                  >
                    Open order
                  </Link>
                </>
              )}
            </p>
          ))}
        </div>
      )}
      <p>
        <Link href="/studio/orders" className="button">
          View orders
        </Link>
      </p>
      <p>
        {toMake.error
          ? "Order count temporarily unavailable."
          : `${toMake.count || 0} orders ready to start production`}
      </p>
      {!!recentOrders.data?.length && (
        <div className="space-y-2">
          <h2 className="text-xl">Recent orders</h2>
          {recentOrders.data.map(order => (
            <p key={order.id}>
              <Link className="underline" href={`/studio/orders/${order.id}`}>
                {order.reference}
              </Link>{" "}
              · {paymentLabels[order.payment_status] || order.payment_status}{" "}
              · {fulfilmentLabels[order.status] || order.status}
            </p>
          ))}
        </div>
      )}
      <p>
        <Link href="/studio/password" className="underline">
          Change password
        </Link>
      </p>
      <form action={signOut}>
        <SubmitButton>Sign out</SubmitButton>
      </form>
    </>
  );
}
