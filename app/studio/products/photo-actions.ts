"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { selectedPhotos, uploadPhotos } from "@/lib/studio/photo-upload";

export async function addPhotos(
  _state: { error?: string; success?: string },
  form: FormData
) {
  const { client } = await requireStudioAdmin();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) return { error: "Invalid dress." };
  const files = selectedPhotos(form);
  if (!files.length) return { error: "Choose at least one photo." };
  const error = await uploadPhotos(client, id.data, files);
  revalidatePath(`/studio/products/${id.data}`);
  revalidatePath("/studio/products");
  return error ? { error } : { success: `${files.length} photo(s) uploaded.` };
}
