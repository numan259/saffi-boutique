// Run: node --env-file=.env.local scripts/import-catalogue.mjs [--apply]
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const products = JSON.parse(
  await fs.readFile("data/products.preview.json", "utf8")
);
const prepared = [];
for (const [rank, p] of products.entries()) {
  const images = [];
  for (const [order, source] of p.images.entries()) {
    if (source !== `/images/dresses/${p.source_folder}-${order}.webp`)
      throw new Error("Unexpected photo order");
    const bytes = await fs.readFile(path.join("assets/preview", source));
    const metadata = await sharp(bytes).metadata();
    if (bytes.length > 5242880) throw new Error("Photo exceeds bucket limit");
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    images.push({
      bytes,
      storage_path: `${p.source_folder}/${order}-${hash}.webp`,
      sort_order: order,
      width: metadata.width,
      height: metadata.height,
      alt_text: `${p.name}, photo ${order + 1}`,
    });
  }
  prepared.push({
    row: {
      slug: p.slug,
      name: p.name,
      category: "dresses",
      description: p.description,
      price_usd: null,
      fabric: "",
      available_sizes: [],
      custom_available: false,
      customisable: [],
      published: false,
      details_confirmed: false,
      production_min_days: 14,
      production_max_days: 21,
      source_folder: p.source_folder,
      home_featured: p.home_featured,
      collection_visible: p.collection_visible,
      featured_rank: rank,
    },
    images,
  });
}
console.log(
  `Validated ${prepared.length} dresses and ${prepared.reduce((n, p) => n + p.images.length, 0)} ordered images.`
);
if (!process.argv.includes("--apply")) {
  console.log("Dry run only. Add --apply to import drafts.");
  process.exit(0);
}
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
function check(result, stage) {
  if (result.error)
    throw new Error(
      `${stage} failed (${result.error.code || result.error.statusCode || "request error"})`
    );
  return result.data;
}
for (const { row, images } of prepared) {
  let product = check(
    await db
      .from("products")
      .select("id,published")
      .eq("source_folder", row.source_folder)
      .maybeSingle(),
    "Product lookup"
  );
  if (!product)
    product = check(
      await db.from("products").insert(row).select("id,published").single(),
      "Draft insert"
    );
  if (product.published) {
    console.log(`${row.source_folder}: published product skipped`);
    continue;
  }
  const existing = check(
    await db
      .from("product_images")
      .select("sort_order")
      .eq("product_id", product.id),
    "Images lookup"
  );
  for (const { bytes, ...image } of images) {
    if (existing.some(i => i.sort_order === image.sort_order)) continue;
    // Content-addressed objects permit recovery after an interrupted import without replacements.
    const uploaded = await db.storage
      .from("product-images")
      .upload(image.storage_path, bytes, {
        contentType: "image/webp",
        upsert: false,
      });
    if (
      uploaded.error &&
      !["409", "400"].includes(String(uploaded.error.statusCode))
    )
      check(uploaded, "Photo upload");
    if (uploaded.error) {
      const downloaded = check(
        await db.storage.from("product-images").download(image.storage_path),
        "Existing photo check"
      );
      const existingBytes = Buffer.from(await downloaded.arrayBuffer());
      if (!existingBytes.equals(bytes))
        throw new Error("Existing photo content mismatch");
    }
    check(
      await db
        .from("product_images")
        .insert({ ...image, product_id: product.id }),
      "Image insert"
    );
  }
  console.log(
    `${row.source_folder}: draft and ${images.length} photo positions ready`
  );
}
