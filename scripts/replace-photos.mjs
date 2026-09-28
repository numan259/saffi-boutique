// Replaces published dress photos with edited originals from dress1/ ... dress15/.
// Run: node --env-file=.env.local scripts/replace-photos.mjs [--apply]
// Matches each file to the Storage object imported from the same folder and
// position (dressN/<position>-<hash>.webp), so Studio ordering is preserved.
// Photos whose content is unchanged are skipped. Without --apply it only reports.
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const apply = process.argv.includes("--apply");
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
function check(result, stage) {
  if (result.error)
    throw new Error(`${stage} failed (${result.error.code || result.error.statusCode || result.error.message})`);
  return result.data;
}

let changed = 0;
let unchanged = 0;
const unmatched = [];
for (let dress = 1; dress <= 15; dress++) {
  const folder = `dress${dress}`;
  const product = check(
    await db.from("products").select("id").eq("source_folder", folder).maybeSingle(),
    "Product lookup"
  );
  if (!product) {
    unmatched.push(`${folder}: no product`);
    continue;
  }
  const rows = check(
    await db.from("product_images").select("id,storage_path").eq("product_id", product.id),
    "Images lookup"
  );
  const files = (await fs.readdir(folder)).filter(name => /\.jpe?g$/i.test(name));
  for (const file of files) {
    const position = Number(file.match(/\.(\d+)\.jpe?g$/i)?.[1]);
    const row = rows.find(r => r.storage_path.startsWith(`${folder}/${position}-`));
    if (!Number.isInteger(position) || !row) {
      unmatched.push(`${folder}/${file}: no matching photo on the site`);
      continue;
    }
    // Same processing as the original import (scripts/prepare-photos.mjs).
    const bytes = await sharp(`${folder}/${file}`)
      .rotate()
      .resize({ width: 1400, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    const storage_path = `${folder}/${position}-${hash}.webp`;
    if (storage_path === row.storage_path) {
      unchanged++;
      continue;
    }
    changed++;
    console.log(`${apply ? "replace" : "would replace"} ${row.storage_path} -> ${storage_path}`);
    if (!apply) continue;
    const { width, height } = await sharp(bytes).metadata();
    const uploaded = await db.storage
      .from("product-images")
      .upload(storage_path, bytes, { contentType: "image/webp", upsert: false });
    if (uploaded.error && !["409", "400"].includes(String(uploaded.error.statusCode)))
      check(uploaded, "Photo upload");
    check(
      await db.from("product_images").update({ storage_path, width, height }).eq("id", row.id),
      "Photo record update"
    );
    // Old object is removed only after the record points at the new one.
    await db.storage.from("product-images").remove([row.storage_path]);
  }
}
console.log(`\n${changed} ${apply ? "replaced" : "to replace"}, ${unchanged} unchanged.`);
if (unmatched.length) console.log(`Not matched:\n  ${unmatched.join("\n  ")}`);
if (!apply && changed) console.log("Dry run only. Add --apply to upload.");
