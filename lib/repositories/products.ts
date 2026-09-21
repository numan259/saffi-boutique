import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { publicCatalogueClient } from "@/lib/supabase/public";
import { logFailure } from "@/lib/safe-log";
import type { Product } from "@/lib/types";
export const getProducts = cache(async (): Promise<Product[]> => {
  await connection();
  const { data, error } = await publicCatalogueClient()
    .from("products")
    .select(
      "slug,name,price_usd,category,fabric,description,available_sizes,custom_available,customisable,production_max_days,source_folder,home_featured,collection_visible,product_images(id,sort_order)"
    )
    .eq("published", true)
    .order("featured_rank", { nullsFirst: false })
    .order("created_at");
  if (error) {
    logFailure("catalogue_read_failed", error.code);
    throw new Error(
      "The catalogue is temporarily unavailable. Please try again."
    );
  }
  return data
    .filter(p => p.price_usd !== null && p.product_images.length > 0)
    .map(p => ({
      ...p,
      price_usd: Number(p.price_usd),
      fabric: p.fabric || "Material to be confirmed",
      images: p.product_images
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(image => `/api/catalogue-images/${image.id}`),
      customisable: Array.isArray(p.customisable) ? p.customisable : [],
      production_days: p.production_max_days,
      accent: "#173f7a",
    }));
});
export async function getProduct(slug: string): Promise<Product | undefined> {
  return (await getProducts()).find(product => product.slug === slug);
}
export async function getCollectionProducts(): Promise<Product[]> {
  return (await getProducts()).filter(
    product => product.collection_visible !== false
  );
}
export async function getRelatedProducts(product: Product): Promise<Product[]> {
  const others = (await getCollectionProducts()).filter(
    item => item.slug !== product.slug
  );
  return [
    ...others.filter(item => item.category === product.category),
    ...others.filter(item => item.category !== product.category),
  ].slice(0, 3);
}
