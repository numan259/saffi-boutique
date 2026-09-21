import { z } from "zod";
import { publicCatalogueClient } from "@/lib/supabase/public";
import { resizedCatalogueImage } from "@/lib/catalogue-image-cache";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const width = Number(new URL(request.url).searchParams.get("w") || 1400);
  if (![96, 192, 384, 640, 960, 1400].includes(width))
    return new Response(null, { status: 400 });
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404, headers });
  const client = publicCatalogueClient();
  const { data, error } = await client
    .from("product_images")
    .select("storage_path")
    .eq("id", id)
    .maybeSingle();
  if (error) return new Response(null, { status: 503, headers });
  if (!data) return new Response(null, { status: 404, headers });
  try {
    const bytes = await resizedCatalogueImage(
      data.storage_path,
      width,
      async () => {
        const photo = await client.storage
          .from("product-images")
          .download(data.storage_path);
        if (photo.error) throw new Error("Image unavailable");
        return photo.data;
      }
    );
    return new Response(bytes, {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
