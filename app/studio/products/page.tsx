import Link from "next/link";
import Image from "next/image";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { money } from "@/lib/site";
export default async function Products() {
  const { client } = await requireStudioAdmin();
  const { data, error } = await client
    .from("products")
    .select(
      "id,name,category,price_usd,published,home_featured,product_images(id,sort_order)"
    )
    .order("featured_rank", { nullsFirst: false })
    .order("created_at");
  if (error) throw new Error("Unable to load products. Please retry.");
  return (
    <>
      <Link href="/studio" className="underline">
        Back to Studio
      </Link>
      <h1 className="text-3xl">Products</h1>
      <p role="note">
        Published products appear on the website. Drafts stay hidden. Current
        prices are temporary.
      </p>
      <Link href="/studio/products/new" className="button">
        Add a dress
      </Link>
      <p>
        {data.length} products. Review unconfirmed details before publishing.
      </p>
      <div className="space-y-5">
        {data.map(p => {
          const cover = p.product_images.sort(
            (a, b) => a.sort_order - b.sort_order
          )[0];
          return (
            <article key={p.id} className="flex gap-4 border p-4">
              {cover && (
                <Image
                  src={`/studio/images/${cover.id}`}
                  width={90}
                  height={120}
                  unoptimized
                  className="object-contain self-start"
                  alt={p.name}
                />
              )}
              <div className="min-w-0 space-y-2">
                <h2 className="text-xl">{p.name}</h2>
                <p>
                  {p.published ? "Published" : "Draft"}
                  {p.home_featured ? " · Home feature" : ""}
                </p>
                <p>
                  {p.category} ·{" "}
                  {p.price_usd ? money(p.price_usd) : "Price unconfirmed"}
                </p>
                <Link className="underline" href={`/studio/products/${p.id}`}>
                  Edit product
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
