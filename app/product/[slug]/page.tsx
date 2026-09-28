import Link from "next/link";
import { priceNote, dutiesNote } from "@/lib/commerce";
import { paymentsEnabled } from "@/lib/payments/config";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getProduct, getRelatedProducts } from "@/lib/repositories/products";
import { ProductCard } from "@/components/catalogue/product-card";
import { ProductGallery } from "@/components/catalogue/product-gallery";
import {
  money,
  categoryLabels,
  whatsappLink,
  site,
} from "@/lib/site";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Piece not found" };
  return {
    title: product.name,
    description: product.description,
    alternates: { canonical: `/product/${product.slug}` },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.description,
      images: product.images.slice(0, 1),
    },
    openGraph: {
      title: product.name,
      description: product.description,
      url: `/product/${product.slug}`,
      ...(product.images[0] ? { images: [product.images[0]] } : {}),
    },
  };
}
export default async function ProductPage({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product);
  const whatsapp = whatsappLink(
    `Hello, I have a question about ${product.name}: ${site.url}/product/${product.slug}`
  );
  return (
    <>
      <section className="product-detail container">
        <Link href="/collection" className="back-link">
          <ArrowLeft size={16} /> Back to collection
        </Link>
        <div className="product-detail-grid">
          <ProductGallery product={product} priority />
          <div className="product-detail-copy">
            <p className="eyebrow">
              {categoryLabels[product.category] || product.category}
            </p>
            <h1>{product.name}</h1>
            <div className="product-price">
              {money(product.price_usd)}{" "}
              <span>{priceNote}</span>
            </div>
            <p>
              {paymentsEnabled()
                ? "Pay in full at secure checkout. Production starts once payment is confirmed."
                : "Payment is arranged with us after you send your order enquiry."}
            </p>
            <p>
              Delivery to {site.deliveryRegion}. {dutiesNote}
            </p>
            <p className="product-description">{product.description}</p>
            <dl className="product-facts">
              <div>
                <dt>Fabric</dt>
                <dd>{product.fabric}</dd>
              </div>
              <div>
                <dt>Made in</dt>
                <dd>Pakistan, by hand</dd>
              </div>
              <div>
                <dt>Production</dt>
                <dd>{site.productionTime}, plus delivery</dd>
              </div>
              <div>
                <dt>Sizes</dt>
                <dd>
                  {product.available_sizes.join(", ") ||
                    (!product.custom_available
                      ? "Confirm sizing on WhatsApp"
                      : "")}
                  {product.custom_available ? " or custom measurements" : ""}
                </dd>
              </div>
            </dl>
            {product.customisable.length > 0 && (
              <div className="custom-options">
                <p>Can be customised for</p>
                <div>
                  {product.customisable.map(option => (
                    <span key={option}>{option}</span>
                  ))}
                </div>
              </div>
            )}
            <Link
              href={`/order/${product.slug}`}
              className="button button--dark button--wide"
            >
              Order this piece
            </Link>
            {whatsapp && (
              <p className="detail-help">
                <a href={whatsapp}>
                  Questions before ordering? Message us on WhatsApp
                </a>
              </p>
            )}
          </div>
        </div>
      </section>
      <section className="home-section container">
        <h2>Related pieces</h2>
        <div className="featured-grid">
          {related.map(product => (
            <ProductCard product={product} key={product.slug} />
          ))}
        </div>
      </section>
    </>
  );
}
