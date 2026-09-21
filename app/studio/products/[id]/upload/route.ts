import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { selectedPhotos, uploadPhotos } from "@/lib/studio/photo-upload";
import { readLimitedBody } from "@/lib/request-body";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  const { client } = await requireStudioAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return Response.json({ error: "Invalid dress." }, { status: 400 });
  let form: FormData;
  try {
    const bytes = await readLimitedBody(request, 20 * 1024 * 1024);
    form = await new Response(bytes, {
      headers: { "Content-Type": request.headers.get("content-type") || "" },
    }).formData();
  } catch {
    return Response.json(
      { error: "Upload too large or unreadable. Limit each batch to 16 MB." },
      { status: 400 }
    );
  }
  const files = selectedPhotos(form);
  if (!files.length)
    return Response.json(
      { error: "Choose at least one photo." },
      { status: 400 }
    );
  const error = await uploadPhotos(client, id, files);
  return Response.json(
    error ? { error } : { success: `${files.length} photo(s) uploaded.` },
    { status: error ? 400 : 200, headers: { "Cache-Control": "no-store" } }
  );
}
