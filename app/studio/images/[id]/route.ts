import { requireStudioAdmin } from "@/lib/studio/auth";
import { z } from "zod";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { client } = await requireStudioAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const { data, error } = await client
    .from("product_images")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!data) return new Response(null, { status: 404 });
  const result = await client.storage
    .from("product-images")
    .download(data.storage_path);
  if (result.error) return new Response(null, { status: 503 });
  return new Response(result.data, {
    headers: {
      "Content-Type": result.data.type || "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
