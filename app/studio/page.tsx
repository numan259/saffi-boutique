import Link from "next/link";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { signOut } from "./actions";
import { SubmitButton } from "@/components/studio/submit-button";

export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { user, client } = await requireStudioAdmin();
  const [newOrders, recentOrders] = await Promise.all([
    client
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    client
      .from("orders")
      .select("id,reference,status")
      .order("created_at", { ascending: false })
      .limit(5),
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
      <p>
        <Link href="/studio/orders" className="button">
          View order enquiries
        </Link>
      </p>
      <p>
        {newOrders.error
          ? "Enquiry count temporarily unavailable."
          : `${newOrders.count || 0} new enquiries`}
      </p>
      {!!recentOrders.data?.length && (
        <div className="space-y-2">
          <h2 className="text-xl">Recent enquiries</h2>
          {recentOrders.data.map(order => (
            <p key={order.id}>
              <Link className="underline" href={`/studio/orders/${order.id}`}>
                {order.reference}
              </Link>{" "}
              · {order.status.replaceAll("_", " ")}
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
