import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { money } from "@/lib/site";
import { SubmitButton } from "@/components/studio/submit-button";
import { setOrderStatus } from "../actions";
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
  const result = await client
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (result.error) throw new Error("Unable to load enquiry.");
  if (!result.data) notFound();
  const o = result.data;
  const product = o.product_snapshot.product || o.product_snapshot;
  const phone = String(o.whatsapp).replace(/\D/g, "");
  const { message } = await searchParams;
  return (
    <>
      <Link href="/studio/orders" className="underline">
        All enquiries
      </Link>
      <h1 className="text-3xl">{o.reference}</h1>
      <p>
        Submitted{" "}
        {new Date(o.created_at).toLocaleString("en-GB", { timeZone: "UTC" })}{" "}
        UTC
      </p>
      {message && (
        <p role="status">
          {message === "saved"
            ? "Status saved."
            : "Status was not saved. The enquiry may have changed; review and retry."}
        </p>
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
            <option value="new">New</option>
            <option value="in_production">In production</option>
            <option value="shipped">Shipped</option>
          </select>
        </label>
        <SubmitButton>Save status</SubmitButton>
      </form>
      <h2 className="text-2xl">Dress and agreed enquiry price</h2>
      <Fields
        data={{
          dress: product.name,
          price: money(Number(o.price_usd)),
          deposit: `${o.deposit_percent}%`,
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
      {/^[1-9]\d{7,14}$/.test(phone) && (
        <a
          className="button"
          href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${o.customer_name}, regarding your Saffi Boutique enquiry ${o.reference}.`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Message customer on WhatsApp
        </a>
      )}
    </>
  );
}
