import Link from "next/link";
import { GalleryManager } from "@/components/studio/gallery-manager";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { ProductForm } from "@/components/studio/product-form";
import type { StudioProduct } from "@/lib/studio/products";
import { PhotoUpload } from "@/components/studio/photo-upload";
import { CleanupQueue } from "@/components/studio/cleanup-queue";
export default async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; photoError?: string }>;
}) {
  const { client } = await requireStudioAdmin();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await client
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Unable to load product.");
  if (!data) notFound();
  const images = await client
    .from("product_images")
    .select("id,alt_text,sort_order")
    .eq("product_id", id)
    .order("sort_order");
  if (images.error) throw new Error("Unable to load photos.");
  const cleanup = await client.rpc("studio_pending_image_cleanup");
  const pendingPaths = (cleanup.data || [])
    .filter((row: { product_id: string }) => row.product_id === id)
    .map((row: { storage_path: string }) => row.storage_path);
  return (
    <>
      <Link href="/studio/products" className="underline">
        All products
      </Link>
      <h1 className="text-3xl">Edit {data.name}</h1>
      <p>
        {data.published ? "Published" : "Draft"}
        {data.home_featured ? " · Home feature" : ""}
      </p>
      {(await searchParams).saved && <p role="status">Product saved.</p>}
      {(await searchParams).photoError && (
        <p role="alert">
          Your dress was saved, but photos need attention:{" "}
          {(await searchParams).photoError}
        </p>
      )}
      <ProductForm key={data.updated_at} product={data as StudioProduct} />
      <h2 className="text-2xl">Photos in gallery order</h2>
      <PhotoUpload productId={id} />
      <CleanupQueue paths={pendingPaths} />
      <GalleryManager productId={id} images={images.data} />
      <p>
        New uploads are added after the existing photos. To choose a cover for a
        new dress, upload that photo first.
      </p>
    </>
  );
}
