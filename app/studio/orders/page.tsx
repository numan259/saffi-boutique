import Link from "next/link";
import { requireStudioAdmin } from "@/lib/studio/auth";
export default async function Orders({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { client } = await requireStudioAdmin();
  const params = await searchParams;
  const q = (params.q || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 30);
  const status = ["new", "in_production", "shipped"].includes(
    params.status || ""
  )
    ? params.status
    : "";
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(params.page || "1", 10) || 1)
  );
  let query = client
    .from("orders")
    .select(
      "id,reference,customer_name,country,created_at,status,product_snapshot",
      { count: "exact" }
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * 25, page * 25 - 1);
  if (q) query = query.ilike("reference", `%${q}%`);
  if (status) query = query.eq("status", status);
  const result = await query;
  if (result.error) throw new Error("Unable to load enquiries. Please retry.");
  function pageLink(n: number) {
    return `/studio/orders?${new URLSearchParams({ q, status: status || "", page: String(n) })}`;
  }
  return (
    <>
      <Link href="/studio" className="underline">
        Back to Studio
      </Link>
      <h1 className="text-3xl">Order enquiries</h1>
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
        <label>
          Status
          <select
            className="block border p-3"
            name="status"
            defaultValue={status}
          >
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="in_production">In production</option>
            <option value="shipped">Shipped</option>
          </select>
        </label>
        <button className="button">Search</button>
      </form>
      <p>{result.count || 0} enquiries</p>
      <div className="space-y-4">
        {result.data.map(order => (
          <article className="border p-4 space-y-2" key={order.id}>
            <Link className="underline" href={`/studio/orders/${order.id}`}>
              {order.reference}
            </Link>
            <p>
              {order.product_snapshot?.product?.name ||
                order.product_snapshot?.name ||
                "Dress"}
            </p>
            <p>
              {order.customer_name} · {order.country}
            </p>
            <p>
              {new Date(order.created_at).toLocaleString("en-GB", {
                timeZone: "UTC",
              })}{" "}
              UTC
            </p>
            <p>{order.status.replaceAll("_", " ")}</p>
          </article>
        ))}
      </div>
      <nav className="flex gap-5" aria-label="Enquiry pages">
        {page > 1 && <Link href={pageLink(page - 1)}>Previous</Link>}
        {page * 25 < (result.count || 0) && (
          <Link href={pageLink(page + 1)}>Next</Link>
        )}
      </nav>
    </>
  );
}
