import Link from "next/link";
import type { Metadata } from "next";
import { getCollectionProducts } from "@/lib/repositories/products";
import { categoryLabels } from "@/lib/site";
import { ProductCard } from "@/components/catalogue/product-card";
export const metadata: Metadata = {
  title: "Collection",
  alternates: { canonical: "/collection" },
};
export default async function Collection({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const products = await getCollectionProducts();
  const { category = "all" } = await searchParams;
  const categories = [
    "all",
    ...new Set(products.map(product => product.category)),
  ];
  const visible =
    category === "all"
      ? products
      : products.filter(product => product.category === category);
  return (
    <>
      <section className="page-intro container">
        <p className="eyebrow">The collection</p>
        <h1>
          {products.length} garments, <em>made slowly.</em>
        </h1>
        <p>Every piece is made to order in a small tailoring studio.</p>
      </section>
      <section className="collection-section container">
        <nav className="filter-row" aria-label="Filter collection">
          {categories.map(item => (
            <Link
              key={item}
              href={
                item === "all"
                  ? "/collection"
                  : `/collection?category=${encodeURIComponent(item)}`
              }
              className={`filter-button ${category === item ? "filter-button--active" : ""}`}
              aria-current={category === item ? "page" : undefined}
            >
              {categoryLabels[item] || item}
            </Link>
          ))}
          <span className="filter-count">
            {visible.length} {visible.length === 1 ? "piece" : "pieces"}
          </span>
        </nav>
        {visible.length ? (
          <div className="collection-grid">
            {visible.map((product, index) => (
              <ProductCard product={product} index={index} key={product.slug} />
            ))}
          </div>
        ) : (
          <p>
            No pieces in this category.{" "}
            <Link href="/collection" className="text-link">
              View all pieces
            </Link>
          </p>
        )}
      </section>
    </>
  );
}
