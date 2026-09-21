import Link from "next/link";
import { CatalogueImage as Image } from "./catalogue-image";
import type { CSSProperties } from "react";
import type { Product } from "@/lib/types";
import { money } from "@/lib/site";
export function ProductVisual({
  product,
  large = false,
}: {
  product: Product;
  large?: boolean;
}) {
  return (
    <div
      className={`product-visual ${large ? "product-visual--large" : ""}`}
      style={{ "--swatch": product.accent } as CSSProperties}
    >
      {product.images[0] ? (
        <Image
          src={product.images[0]}
          unoptimized={product.images[0].startsWith("/api/catalogue-images/")}
          alt={product.name}
          fill
          sizes={
            large
              ? "(max-width: 700px) 100vw, 50vw"
              : "(max-width: 700px) 100vw, (max-width: 900px) 50vw, 33vw"
          }
        />
      ) : (
        <span className="photo-pending">Photography coming soon</span>
      )}
    </div>
  );
}
export function ProductCard({
  product,
  index = 0,
}: {
  product: Product;
  index?: number;
}) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className={`product-card product-card--${index % 3}`}
    >
      <div className="product-card-image">
        <ProductVisual product={product} />
      </div>
      <div className="product-card-meta">
        <div>
          <h3>{product.name}</h3>
          <p>{product.fabric}</p>
        </div>
        <strong>{money(product.price_usd)}</strong>
      </div>
      <span className="card-link">View piece</span>
    </Link>
  );
}
