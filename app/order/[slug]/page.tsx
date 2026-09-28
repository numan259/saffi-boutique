import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProduct } from "@/lib/repositories/products";
import { OrderForm } from "@/components/order/order-form";
import { whatsappLink } from "@/lib/site";
import { paymentsEnabled } from "@/lib/payments/config";
export const metadata: Metadata = {
  title: "Order",
  robots: { index: false, follow: false },
};
export default async function OrderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  if (!product.available_sizes.length && !product.custom_available)
    return (
      <section className="container py-16">
        <h1>Enquire about {product.name}</h1>
        <p>
          Sizing and options are being confirmed. Contact us before ordering.
        </p>
        <a
          className="button"
          href={
            whatsappLink(
              `Hello, I am interested in ${product.name}. Please confirm the current price and sizing.`
            ) || "/collection"
          }
        >
          Enquire on WhatsApp
        </a>
      </section>
    );
  return (
    <OrderForm
      key={product.slug}
      product={product}
      paymentsLive={paymentsEnabled()}
    />
  );
}
