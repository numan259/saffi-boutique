"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireStudioAdmin } from "@/lib/studio/auth";

export async function reorderPhotos(
  productId: string,
  ids: string[],
  expectedIds: string[]
) {
  const { client } = await requireStudioAdmin();
  if (
    !z.uuid().safeParse(productId).success ||
    !z.array(z.uuid()).min(1).max(100).safeParse(ids).success ||
    !z.array(z.uuid()).min(1).max(100).safeParse(expectedIds).success ||
    new Set(ids).size !== ids.length
  )
    return { error: "Invalid gallery order." };
  const atomic = await client.rpc("studio_reorder_product_images", {
    target_product: productId,
    ordered_ids: ids,
    expected_ids: expectedIds,
  });
  if (!atomic.error) {
    revalidatePath(`/studio/products/${productId}`);
    revalidatePath("/studio/products");
    return {
      success: "Photo order saved. First image is the collection thumbnail.",
    };
  }
  if (atomic.error.code !== "PGRST202")
    return {
      error: "The gallery changed or could not be saved. Refresh and retry.",
    };
  const current = await client
    .from("product_images")
    .select("*")
    .eq("product_id", productId);
  if (
    current.error ||
    current.data.length !== ids.length ||
    current.data.some(row => !ids.includes(row.id))
  )
    return { error: "The gallery changed. Refresh before reordering." };
  // One INSERT ... ON CONFLICT statement; the deferrable position constraint
  // checks the complete new order at the end of the statement.
  const result = await client.from("product_images").upsert(
    ids.map((id, sort_order) => ({
      ...current.data.find(row => row.id === id),
      sort_order,
    })),
    { onConflict: "id" }
  );
  if (result.error)
    return { error: "Could not save this order. Refresh and retry." };
  revalidatePath(`/studio/products/${productId}`);
  revalidatePath("/studio/products");
  return {
    success: "Photo order saved. First image is the collection thumbnail.",
  };
}

export async function deletePhoto(imageId: string) {
  const { client } = await requireStudioAdmin();
  if (!z.uuid().safeParse(imageId).success) return { error: "Invalid photo." };
  const image = await client
    .from("product_images")
    .select("id,storage_path,product_id")
    .eq("id", imageId)
    .single();
  if (image.error) return { error: "Photo not found. Refresh and retry." };
  const atomic = await client.rpc("studio_delete_product_image", {
    target_image: imageId,
  });
  if (!atomic.error) {
    const storagePath = String(atomic.data);
    const deleted = await client.storage
      .from("product-images")
      .remove([storagePath]);
    const completed = deleted.error
      ? null
      : await client.rpc("studio_complete_image_cleanup", {
          completed_path: storagePath,
        });
    revalidatePath(`/studio/products/${image.data.product_id}`);
    revalidatePath("/studio/products");
    if (deleted.error || completed?.error)
      return {
        error: "Photo removed. File cleanup will remain queued until retried.",
        cleanupPath: storagePath,
      };
    return { success: "Photo deleted." };
  }
  if (atomic.error.code !== "PGRST202")
    return {
      error:
        "Unable to delete. Refresh and ensure this is not the last photo of a published dress.",
    };
  const product = await client
    .from("products")
    .select("published")
    .eq("id", image.data.product_id)
    .single();
  const count = await client
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", image.data.product_id);
  if (product.error || count.error)
    return { error: "Unable to check the gallery." };
  if (product.data.published && (count.count || 0) <= 1)
    return { error: "Unpublish the dress before deleting its last photo." };
  const removed = await client
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .select("id");
  if (removed.error || !removed.data.length)
    return { error: "Unable to delete. Refresh and retry." };
  const stored = await client.storage
    .from("product-images")
    .remove([image.data.storage_path]);
  revalidatePath(`/studio/products/${image.data.product_id}`);
  revalidatePath("/studio/products");
  if (stored.error)
    return {
      error: "Photo removed from the gallery; storage cleanup needs retrying.",
      cleanupPath: image.data.storage_path,
    };
  return { success: "Photo deleted." };
}

export async function retryPhotoCleanup(path: string) {
  const { client } = await requireStudioAdmin();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9/_-]*\.(webp|jpg|jpeg|png)$/.test(path))
    return { error: "Invalid file." };
  const existing = await client
    .from("product_images")
    .select("id")
    .eq("storage_path", path);
  if (existing.error || existing.data.length)
    return { error: "This photo is still in use; cleanup stopped." };
  const result = await client.storage.from("product-images").remove([path]);
  if (!result.error) {
    const completed = await client.rpc("studio_complete_image_cleanup", {
      completed_path: path,
    });
    if (completed.error && completed.error.code !== "PGRST202")
      return {
        error: "File removed; cleanup acknowledgement failed. Retry safely.",
      };
  }
  return result.error
    ? { error: "Cleanup failed. Please retry." }
    : { success: "Storage cleanup complete." };
}
