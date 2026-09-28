import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/repositories/products";
import { indexingEnabled } from "@/lib/seo";
import { site } from "@/lib/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingEnabled()) return [];
  const products = await getProducts();
  return [
    "/",
    "/collection",
    "/about",
    "/how-it-works",
    "/shipping-returns",
    "/terms",
    "/privacy",
    ...products.map(p => `/product/${p.slug}`),
  ].map(path => ({ url: new URL(path, site.url).toString() }));
}
