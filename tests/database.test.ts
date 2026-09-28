import { beforeAll, afterAll, afterEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";

const db = new PGlite();
const admin = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const published = "33333333-3333-4333-8333-333333333333";
const draft = "44444444-4444-4444-8444-444444444444";
async function role(
  name: "anon" | "authenticated" | "service_role",
  user = ""
) {
  await db.exec(`reset role; set role ${name};`);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [
    user,
  ]);
}
const insertOrder = (key: string) =>
  db.query<{ reference: string }>(
    `
  insert into public.orders (idempotency_key, product_id, product_snapshot, price_usd,
    fit_type, measurement_unit, size, customer_name, email, whatsapp, country)
  values ($1, $2, '{"name":"Test dress"}', 180, 'standard', 'cm', 'M',
    'Test Buyer', 'test@example.com', '+447700900123', 'United Kingdom') returning reference
`,
    [key, published]
  );

beforeAll(async () => {
  // Emulate Supabase's platform schemas/roles; actual project integration is a separate check.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema storage to anon, authenticated, service_role;
    grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
  `);
  await db.exec(fs.readFileSync("supabase/setup.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/gallery-hardening.sql", "utf8"));
  await db.exec(fs.readFileSync("supabase/payments-upgrade.sql", "utf8"));
  await db.exec(`
    insert into auth.users values ('${admin}'), ('${other}');
    insert into saffi_private.studio_admin (user_id) values ('${admin}');
    insert into public.products (id, slug, name, price_usd, published, details_confirmed)
      values ('${published}', 'published-dress', 'Published dress', 180, true, true),
             ('${draft}', 'draft-dress', 'Draft dress', 180, false, false);
    insert into public.product_images (product_id, storage_path, sort_order)
      values ('${published}', 'published/0.webp', 0), ('${draft}', 'draft/0.webp', 0);
    insert into storage.objects (bucket_id, name) values
      ('product-images', 'published/0.webp'), ('product-images', 'draft/0.webp');
  `);
}, 60000);
afterEach(async () => {
  await db.exec("reset role");
});
afterAll(async () => {
  await db.close();
});

describe("database security foundation", () => {
  it("denies gallery transaction functions to visitors and unassigned users", async () => {
    await role("anon");
    await expect(
      db.query("select public.studio_pending_image_cleanup()")
    ).rejects.toThrow(/permission denied/);
    await role("authenticated", other);
    await expect(
      db.query("select public.studio_reorder_product_images($1,'{}','{}')", [
        draft,
      ])
    ).rejects.toThrow(/Studio access required/);
  });
  it("exposes only published products, image rows and image objects to visitors", async () => {
    await role("anon");
    expect((await db.query("select slug from public.products")).rows).toEqual([
      { slug: "published-dress" },
    ]);
    expect(
      (await db.query("select storage_path from public.product_images")).rows
    ).toEqual([{ storage_path: "published/0.webp" }]);
    expect((await db.query("select name from storage.objects")).rows).toEqual([
      { name: "published/0.webp" },
    ]);
  });
  it("denies public order reads and direct catalogue writes", async () => {
    await role("anon");
    await expect(db.query("select * from public.orders")).rejects.toThrow(
      /permission denied/
    );
    await expect(
      db.query(
        "insert into public.products (slug,name) values ('forged','forged')"
      )
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.query("select saffi_private.next_order_reference()")
    ).rejects.toThrow(/permission denied/);
  });
  it("denies unassigned signed-in users admin access or self-promotion", async () => {
    await role("authenticated", other);
    expect((await db.query("select * from public.orders")).rows).toHaveLength(
      0
    );
    expect((await db.query("select * from public.products")).rows).toHaveLength(
      1
    );
    await expect(
      db.query("update saffi_private.studio_admin set user_id = $1", [other])
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.query(
        "insert into public.products (slug,name) values ('forged','forged')"
      )
    ).rejects.toThrow(/row-level security/);
    await expect(
      db.query(
        "insert into storage.objects (bucket_id,name) values ('product-images','forged.webp')"
      )
    ).rejects.toThrow(/row-level security/);
  });
  it("allows the designated admin to see drafts and manage catalogue", async () => {
    await role("authenticated", admin);
    expect((await db.query("select * from public.products")).rows).toHaveLength(
      2
    );
    expect((await db.query("select * from storage.objects")).rows).toHaveLength(
      2
    );
    await db.query(
      "update public.products set description = 'Updated' where id = $1",
      [draft]
    );
  });
  it("keeps the bucket private and accepts only a single admin", async () => {
    expect((await db.query("select public from storage.buckets")).rows).toEqual(
      [{ public: false }]
    );
    await expect(
      db.query("insert into saffi_private.studio_admin (user_id) values ($1)", [
        other,
      ])
    ).rejects.toThrow(/duplicate key/);
  });
  it("allocates unique references and rejects reused idempotency keys", async () => {
    await role("service_role");
    const a = await insertOrder("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    const b = await insertOrder("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");
    expect(a.rows[0].reference).toMatch(/^AF-\d{4}-0001$/);
    expect(b.rows[0].reference).toMatch(/^AF-\d{4}-0002$/);
    await expect(
      insertOrder("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")
    ).rejects.toThrow(/duplicate key/);
    await role("authenticated", other);
    expect((await db.query("select * from public.orders")).rows).toHaveLength(
      0
    );
  });
  it("allows admin status updates but blocks edits to original order facts", async () => {
    await role("authenticated", admin);
    const changed = await db.query(
      "update public.orders set status = 'in_production' returning status"
    );
    expect(changed.rows).toHaveLength(2);
    await expect(
      db.query("update public.orders set price_usd = 1")
    ).rejects.toThrow(/permission denied/);
    await expect(
      db.query("update public.orders set status = 'invalid'")
    ).rejects.toThrow(/check constraint/);
    await expect(
      insertOrder("cccccccc-cccc-4ccc-8ccc-cccccccccccc")
    ).rejects.toThrow(/permission denied/);
  });
  it("prevents publishing unconfirmed product details", async () => {
    await role("authenticated", admin);
    await expect(
      db.query("update public.products set published = true where id = $1", [
        draft,
      ])
    ).rejects.toThrow(/check constraint/);
  });
  it("atomically swaps image positions using the same upsert pattern as Studio", async () => {
    await role("authenticated", admin);
    const added = await db.query<{ id: string }>(
      "insert into public.product_images (product_id,storage_path,sort_order) values ($1,'draft/1.webp',1) returning id",
      [draft]
    );
    const first = await db.query<{ id: string }>(
      "select id from public.product_images where product_id=$1 and sort_order=0",
      [draft]
    );
    await db.query(
      `insert into public.product_images (id,product_id,storage_path,sort_order) values ($1,$3,'draft/0.webp',1),($2,$3,'draft/1.webp',0) on conflict(id) do update set sort_order=excluded.sort_order`,
      [first.rows[0].id, added.rows[0].id, draft]
    );
    expect(
      (
        await db.query(
          "select storage_path from public.product_images where product_id=$1 order by sort_order",
          [draft]
        )
      ).rows
    ).toEqual([
      { storage_path: "draft/1.webp" },
      { storage_path: "draft/0.webp" },
    ]);
  });
  it("uses transactional reorder without resurrecting missing rows and detects stale order", async () => {
    await role("authenticated", admin);
    const rows = await db.query<{ id: string }>(
      "select id from public.product_images where product_id=$1 order by sort_order",
      [draft]
    );
    const ids = rows.rows.map(row => row.id);
    const next = [...ids].reverse();
    await db.query("select public.studio_reorder_product_images($1,$2,$3)", [
      draft,
      next,
      ids,
    ]);
    expect(
      (
        await db.query<{ id: string }>(
          "select id from public.product_images where product_id=$1 order by sort_order",
          [draft]
        )
      ).rows.map(row => row.id)
    ).toEqual(next);
    await expect(
      db.query("select public.studio_reorder_product_images($1,$2,$3)", [
        draft,
        ids,
        ids,
      ])
    ).rejects.toThrow(/Gallery changed/);
  });
  it("protects the final published image and durably queues draft-image cleanup", async () => {
    await role("authenticated", admin);
    const publicImage = (
      await db.query<{ id: string }>(
        "select id from public.product_images where product_id=$1",
        [published]
      )
    ).rows[0].id;
    await expect(
      db.query("select public.studio_delete_product_image($1)", [publicImage])
    ).rejects.toThrow(/last photo/);
    const draftImage = (
      await db.query<{ id: string }>(
        "select id from public.product_images where product_id=$1 order by sort_order limit 1",
        [draft]
      )
    ).rows[0].id;
    const removed = await db.query<{ studio_delete_product_image: string }>(
      "select public.studio_delete_product_image($1)",
      [draftImage]
    );
    const queued = await db.query(
      "select * from public.studio_pending_image_cleanup()"
    );
    expect(queued.rows).toHaveLength(1);
    await db.query("select public.studio_complete_image_cleanup($1)", [
      removed.rows[0].studio_delete_product_image,
    ]);
    expect(
      (await db.query("select * from public.studio_pending_image_cleanup()"))
        .rows
    ).toHaveLength(0);
  });
});
