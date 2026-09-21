import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
const origin = process.env.SMOKE_BASE_URL || "http://localhost:3000";
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
const { data: products, error } = await client
  .from("products")
  .select("slug,product_images(id)")
  .eq("published", true);
assert.ifError(error);
const visible = products.filter(p => p.product_images.length);
const paths = [
  "/",
  "/collection",
  "/about",
  "/how-it-works",
  ...visible.flatMap(p => [`/product/${p.slug}`, `/order/${p.slug}`]),
];
for (const path of paths) {
  const r = await fetch(new URL(path, origin));
  assert.equal(r.status, 200, path);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  const html = await r.text();
  assert.ok(html.includes("Saffi"), path);
  if (process.env.INDEXING_ENABLED !== "true")
    assert.ok(html.includes("noindex"), path);
  assert.ok(!html.includes("923001234567"), path);
}
let count = 0;
for (const p of visible)
  for (const image of p.product_images) {
    const r = await fetch(
      new URL(`/api/catalogue-images/${image.id}?w=96`, origin)
    );
    assert.equal(r.status, 200, image.id);
    assert.ok(r.headers.get("content-type")?.includes("image/webp"));
    assert.ok((await r.arrayBuffer()).byteLength > 0);
    count++;
  }
for (const path of [
  "/product/does-not-exist",
  "/order/does-not-exist",
  "/does-not-exist",
  "/images/dresses/dress1-0.webp",
])
  assert.equal((await fetch(new URL(path, origin))).status, 404, path);
for (const path of ["/studio", "/studio/products", "/studio/orders"]) {
  const r = await fetch(new URL(path, origin), { redirect: "manual" });
  assert.ok([303, 307].includes(r.status), path);
  assert.ok(r.headers.get("location")?.includes("/studio/login"), path);
}
const r = await fetch(new URL("/api/orders", origin), {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
assert.equal(r.status, 400);
assert.ok(!(await r.json()).reference);
if (process.env.INDEXING_ENABLED !== "true") {
  assert.match(
    await (await fetch(new URL("/robots.txt", origin))).text(),
    /Disallow: \/\s*$/m
  );
  assert.ok(
    !(await (await fetch(new URL("/sitemap.xml", origin))).text()).includes(
      "<loc>"
    )
  );
}
console.log(
  `PASS: ${paths.length} pages, ${count} live photos, private routes, 404s, invalid submission and indexing checks.`
);
