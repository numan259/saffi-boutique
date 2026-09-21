"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { selectedPhotos, uploadPhotos } from "@/lib/studio/photo-upload";
import {
  productEditorSchema,
  publishProblem,
  type SaveState,
} from "@/lib/studio/products";

export async function saveProduct(
  _state: SaveState,
  form: FormData
): Promise<SaveState> {
  const { client } = await requireStudioAdmin();
  const id = String(form.get("id") || "");
  if (id && !z.uuid().safeParse(id).success)
    return { error: "Invalid product." };
  const list = (key: string) =>
    String(form.get(key) || "")
      .split(",")
      .map(v => v.trim())
      .filter(Boolean);
  const raw = Object.fromEntries(form);
  const parsed = productEditorSchema.safeParse({
    ...raw,
    price_usd: raw.price_usd === "" ? null : Number(raw.price_usd),
    available_sizes: list("available_sizes"),
    customisable: list("customisable"),
    production_min_days: Number(raw.production_min_days),
    production_max_days: Number(raw.production_max_days),
    custom_available: raw.custom_available === "on",
    details_confirmed: raw.details_confirmed === "on",
    collection_visible: raw.collection_visible === "on",
  });
  if (!parsed.success)
    return {
      error: parsed.error.issues
        .map(i => `${i.path.join(" ")}: ${i.message}`)
        .join(" "),
    };
  const intent = form.get("intent");
  if (!["save", "publish", "unpublish"].includes(String(intent)))
    return { error: "Choose a save action." };
  let published = false;
  let version = "";
  if (id) {
    const { data, error } = await client
      .from("products")
      .select("published,updated_at,slug")
      .eq("id", id)
      .single();
    if (error || !data)
      return { error: "Unable to load this product. Refresh and try again." };
    version = String(form.get("updated_at") || "");
    if (version !== data.updated_at)
      return {
        error: "This product changed in another session. Reload before saving.",
      };
    if (
      data.published &&
      data.slug !== parsed.data.slug &&
      form.get("confirm_slug") !== "on"
    )
      return {
        error:
          "Confirm the URL change before changing a published product's slug.",
      };
    published = data.published;
  }
  if (intent === "publish") published = true;
  if (intent === "unpublish") published = false;
  if (published) {
    const { count, error } = id
      ? await client
          .from("product_images")
          .select("id", { count: "exact", head: true })
          .eq("product_id", id)
      : { count: 0, error: null };
    if (error)
      return { error: "Unable to verify product images. Please retry." };
    const problem = publishProblem(parsed.data, count || 0);
    if (problem) return { error: problem };
  }
  const row = { ...parsed.data, published };
  const result = id
    ? await client
        .from("products")
        .update(row)
        .eq("id", id)
        .eq("updated_at", version)
        .select("id")
        .maybeSingle()
    : await client.from("products").insert(row).select("id").single();
  if (result.error)
    return {
      error:
        result.error.code === "23505"
          ? "That URL slug is already in use. Choose another."
          : "Unable to save. Check the fields and try again.",
    };
  if (!result.data)
    return {
      error: "This product changed while saving. Reload before trying again.",
    };
  revalidatePath("/studio");
  const photoError = await uploadPhotos(
    client,
    result.data.id,
    selectedPhotos(form)
  );
  revalidatePath("/studio/products");
  redirect(
    `/studio/products/${result.data.id}?saved=1${photoError ? `&photoError=${encodeURIComponent(photoError)}` : ""}`
  );
}
