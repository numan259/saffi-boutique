-- Saffi Boutique: Phase 2 foundation.
-- Run this entire file ONCE in the project's Supabase SQL Editor as postgres.
-- No passwords, keys or email addresses belong in this file.
-- Transactional: an error rolls back this setup; existing data is never dropped.
begin;

create schema saffi_private;
revoke all on schema saffi_private from public, anon, authenticated;
grant usage on schema saffi_private to anon, authenticated, service_role;

-- At most one Studio account. It stays empty (access denied) until assigned.
create table saffi_private.studio_admin (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
alter table saffi_private.studio_admin enable row level security;
revoke all on saffi_private.studio_admin from public, anon, authenticated;
grant select on saffi_private.studio_admin to anon, authenticated;
grant all on saffi_private.studio_admin to service_role;
create policy studio_admin_read_self on saffi_private.studio_admin
  for select to authenticated using (user_id = (select auth.uid()));

-- Invoker security: never bypasses RLS and never trusts user-editable metadata.
create function saffi_private.is_studio_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from saffi_private.studio_admin where user_id = (select auth.uid())
  );
$$;
revoke all on function saffi_private.is_studio_admin() from public;
grant execute on function saffi_private.is_studio_admin() to anon, authenticated, service_role;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 160),
  price_usd numeric(10,2) check (price_usd > 0),
  category text not null default 'dresses',
  fabric text not null default '',
  short_description text not null default '',
  description text not null default '',
  available_sizes text[] not null default '{}',
  custom_available boolean not null default false,
  customisable jsonb not null default '[]' check (jsonb_typeof(customisable) = 'array'),
  production_min_days integer not null default 14 check (production_min_days > 0),
  production_max_days integer not null default 21,
  published boolean not null default false,
  details_confirmed boolean not null default false,
  home_featured boolean not null default false,
  collection_visible boolean not null default true,
  featured_rank integer check (featured_rank >= 0),
  source_folder text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (production_max_days >= production_min_days),
  check (not published or (details_confirmed and price_usd is not null))
);
create index products_public_collection_idx on public.products (category, featured_rank, id)
  where published and collection_visible;
create unique index products_one_home_feature_idx on public.products (home_featured)
  where home_featured;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null unique check (
    storage_path ~ '^[a-zA-Z0-9][a-zA-Z0-9/_-]*\.(webp|jpg|jpeg|png)$'
  ),
  alt_text text not null default '',
  sort_order integer not null check (sort_order >= 0),
  width integer check (width > 0),
  height integer check (height > 0),
  created_at timestamptz not null default now(),
  unique (product_id, sort_order) deferrable initially immediate
);
-- The unique product_id/sort_order index also covers the FK and gallery reads.

create table saffi_private.order_counters (
  month_key text primary key check (month_key ~ '^[0-9]{4}$'),
  last_value integer not null check (last_value between 1 and 9999)
);
alter table saffi_private.order_counters enable row level security;
revoke all on saffi_private.order_counters from public, anon, authenticated;
grant all on saffi_private.order_counters to service_role;

-- Atomic monthly allocation. A rolled-back order also rolls back its allocation.
create function saffi_private.next_order_reference() returns text
language plpgsql volatile security invoker set search_path = '' as $$
declare
  month text := to_char(timezone('UTC', now()), 'YYMM');
  allocated integer;
begin
  insert into saffi_private.order_counters as counters (month_key, last_value)
  values (month, 1)
  on conflict (month_key) do update set last_value = counters.last_value + 1
  returning last_value into allocated;
  return 'AF-' || month || '-' || lpad(allocated::text, 4, '0');
end;
$$;
revoke all on function saffi_private.next_order_reference() from public, anon, authenticated;
grant execute on function saffi_private.next_order_reference() to service_role;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default saffi_private.next_order_reference()
    check (reference ~ '^AF-[0-9]{4}-[0-9]{4}$'),
  idempotency_key uuid not null unique,
  product_id uuid not null references public.products(id) on delete restrict,
  -- Immutable order-time facts; future product edits must not rewrite old orders.
  product_snapshot jsonb not null check (jsonb_typeof(product_snapshot) = 'object'),
  price_usd numeric(10,2) not null check (price_usd > 0),
  deposit_percent integer not null default 50 check (deposit_percent between 0 and 100),
  fit_type text not null check (fit_type in ('standard', 'custom')),
  measurements jsonb not null default '{}' check (jsonb_typeof(measurements) = 'object'),
  measurement_unit text not null check (measurement_unit in ('cm', 'in')),
  size text,
  customisations jsonb not null default '{}' check (jsonb_typeof(customisations) = 'object'),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  whatsapp text not null check (char_length(whatsapp) between 8 and 30),
  country text not null check (char_length(btrim(country)) between 2 and 80),
  notes text not null default '' check (char_length(notes) <= 2000),
  status text not null default 'new' check (status in ('new', 'in_production', 'shipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (fit_type = 'standard' and nullif(btrim(size), '') is not null and measurements = '{}')
    or (fit_type = 'custom' and size is null and measurements <> '{}')
  )
);
create index orders_product_id_idx on public.orders (product_id);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_created_at_idx on public.orders (status, created_at desc);

create function saffi_private.touch_updated_at() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function saffi_private.touch_updated_at() from public, anon, authenticated;
create trigger products_updated_at before update on public.products
  for each row execute function saffi_private.touch_updated_at();
create trigger orders_updated_at before update on public.orders
  for each row execute function saffi_private.touch_updated_at();

alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.orders enable row level security;
revoke all on public.products, public.product_images, public.orders from public, anon, authenticated;
grant select on public.products, public.product_images to anon;
grant select, insert, update, delete on public.products, public.product_images to authenticated;
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
grant all on public.products, public.product_images, public.orders to service_role;

create policy products_public_read on public.products for select to anon, authenticated
  using (published);
create policy products_studio_manage on public.products for all to authenticated
  using ((select saffi_private.is_studio_admin()))
  with check ((select saffi_private.is_studio_admin()));
create policy product_images_public_read on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy product_images_studio_manage on public.product_images for all to authenticated
  using ((select saffi_private.is_studio_admin()))
  with check ((select saffi_private.is_studio_admin()));
create policy orders_studio_read on public.orders for select to authenticated
  using ((select saffi_private.is_studio_admin()));
create policy orders_studio_status on public.orders for update to authenticated
  using ((select saffi_private.is_studio_admin()))
  with check ((select saffi_private.is_studio_admin()));
-- No anonymous order reads/writes. Server validates submissions before using its secret key.

-- Private bucket: drafts cannot be fetched by guessing a public image URL.
-- Published image access uses RLS-authenticated downloads or short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', false, 5242880,
  array['image/webp', 'image/jpeg', 'image/png']);
create policy saffi_images_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images' and exists (
    select 1 from public.product_images i join public.products p on p.id = i.product_id
    where i.storage_path = storage.objects.name and p.published
  ));
create policy saffi_images_studio_manage on storage.objects for all to authenticated
  using (bucket_id = 'product-images' and (select saffi_private.is_studio_admin()))
  with check (bucket_id = 'product-images' and (select saffi_private.is_studio_admin()));

notify pgrst, 'reload schema';
commit;
select 'Saffi Boutique database foundation created. Studio access remains locked until an admin is assigned.' as result;
