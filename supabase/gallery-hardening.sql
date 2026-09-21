-- Apply once in a NEW Supabase SQL Editor query as postgres.
-- Additive upgrade: keeps existing dresses, photos, orders and admin assignment.
begin;

create table saffi_private.image_cleanup_jobs (
  storage_path text primary key,
  product_id uuid not null,
  created_at timestamptz not null default now()
);
alter table saffi_private.image_cleanup_jobs enable row level security;
revoke all on saffi_private.image_cleanup_jobs from public, anon, authenticated;
grant select, insert, delete on saffi_private.image_cleanup_jobs to authenticated;
grant all on saffi_private.image_cleanup_jobs to service_role;
create policy cleanup_admin on saffi_private.image_cleanup_jobs for all to authenticated
  using ((select saffi_private.is_studio_admin()))
  with check ((select saffi_private.is_studio_admin()));

create function public.studio_reorder_product_images(target_product uuid, ordered_ids uuid[], expected_ids uuid[])
returns void language plpgsql security invoker set search_path = '' as $$
declare
  current_ids uuid[];
begin
  if not saffi_private.is_studio_admin() then
    raise exception 'Studio access required' using errcode = '42501';
  end if;
  perform 1 from public.products where id = target_product for update;
  if not found then raise exception 'Product not found'; end if;
  select array_agg(id order by sort_order) into current_ids from public.product_images where product_id = target_product;
  if current_ids is distinct from expected_ids then raise exception 'Gallery changed; refresh before saving'; end if;
  if cardinality(ordered_ids) is null or cardinality(ordered_ids) = 0
     or cardinality(ordered_ids) <> cardinality(current_ids)
     or (select count(distinct id) from unnest(ordered_ids) as id) <> cardinality(ordered_ids)
     or not (ordered_ids @> current_ids and ordered_ids <@ current_ids) then
    raise exception 'Invalid gallery order';
  end if;
  update public.product_images as image set sort_order = positions.position - 1
    from unnest(ordered_ids) with ordinality as positions(id, position)
    where image.id = positions.id and image.product_id = target_product;
end;
$$;
revoke all on function public.studio_reorder_product_images(uuid,uuid[],uuid[]) from public, anon;
grant execute on function public.studio_reorder_product_images(uuid,uuid[],uuid[]) to authenticated;

create function public.studio_delete_product_image(target_image uuid)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  parent_id uuid;
  parent_published boolean;
  image_path text;
begin
  if not saffi_private.is_studio_admin() then
    raise exception 'Studio access required' using errcode = '42501';
  end if;
  select product_id into parent_id from public.product_images where id = target_image;
  if parent_id is null then raise exception 'Photo not found'; end if;
  select published into parent_published from public.products where id = parent_id for update;
  select storage_path into image_path from public.product_images where id = target_image and product_id = parent_id;
  if image_path is null then raise exception 'Photo changed; refresh before deleting'; end if;
  if parent_published and (select count(*) from public.product_images where product_id = parent_id) <= 1 then
    raise exception 'Unpublish the dress before deleting its last photo';
  end if;
  insert into saffi_private.image_cleanup_jobs(storage_path,product_id) values(image_path,parent_id);
  delete from public.product_images where id = target_image;
  return image_path;
end;
$$;
revoke all on function public.studio_delete_product_image(uuid) from public, anon;
grant execute on function public.studio_delete_product_image(uuid) to authenticated;

create function public.studio_pending_image_cleanup()
returns table(storage_path text, product_id uuid) language sql stable security invoker set search_path = '' as $$
  select storage_path, product_id from saffi_private.image_cleanup_jobs
    where (select saffi_private.is_studio_admin()) order by created_at;
$$;
revoke all on function public.studio_pending_image_cleanup() from public, anon;
grant execute on function public.studio_pending_image_cleanup() to authenticated;

create function public.studio_complete_image_cleanup(completed_path text)
returns void language sql security invoker set search_path = '' as $$
  delete from saffi_private.image_cleanup_jobs where storage_path = completed_path
    and (select saffi_private.is_studio_admin());
$$;
revoke all on function public.studio_complete_image_cleanup(text) from public, anon;
grant execute on function public.studio_complete_image_cleanup(text) to authenticated;

notify pgrst, 'reload schema';
commit;
select 'Gallery transactions and durable cleanup queue installed.' as result;
