import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { preparePhoto } from "./photo-processing";

export function selectedPhotos(form: FormData): File[] {
  return form
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0);
}
export async function uploadPhotos(
  client: SupabaseClient,
  productId: string,
  files: File[]
): Promise<string | null> {
  if (!files.length) return null;
  if (
    files.length > 10 ||
    files.reduce((sum, f) => sum + f.size, 0) > 16 * 1024 * 1024
  )
    return "Choose up to 10 photos, with a combined size of at most 16 MB.";
  const product = await client
    .from("products")
    .select("name")
    .eq("id", productId)
    .single();
  if (product.error) return "Unable to access this dress.";
  const prepared = [];
  try {
    for (const file of files)
      prepared.push(await preparePhoto(Buffer.from(await file.arrayBuffer())));
  } catch {
    return "One photo could not be processed. Use still JPEG, PNG or WebP photos under 40 megapixels.";
  }
  const last = await client
    .from("product_images")
    .select("sort_order")
    .eq("product_id", productId)
    .order("sort_order", { ascending: false })
    .limit(1);
  if (last.error) return "Unable to load the gallery. Try again.";
  const start = (last.data[0]?.sort_order ?? -1) + 1;
  for (const [index, photo] of prepared.entries()) {
    const storagePath = `${productId}/${crypto.randomUUID()}.webp`;
    const stored = await client.storage
      .from("product-images")
      .upload(storagePath, photo.bytes, {
        contentType: "image/webp",
        upsert: false,
      });
    if (stored.error)
      return `${index} photo(s) uploaded. Upload stopped; select only the remaining photos and retry.`;
    const inserted = await client
      .from("product_images")
      .insert({
        product_id: productId,
        storage_path: storagePath,
        sort_order: start + index,
        alt_text: `${product.data.name}, photo ${start + index + 1}`,
        width: photo.width,
        height: photo.height,
      });
    if (inserted.error) {
      const cleanup = await client.storage
        .from("product-images")
        .remove([storagePath]);
      return `${index} photo(s) uploaded. Gallery changed or saving failed. Refresh and select only the remaining photos.${cleanup.error ? " An unused uploaded file also needs cleanup." : ""}`;
    }
  }
  return null;
}
