-- Public template: replace studio-admin@example.com with your intended admin email before running.
-- Run this entire file in a NEW Supabase SQL Editor query as postgres.
-- setup.sql has already been applied; do not run it again.
-- Assigns the existing Auth account. Does not send email or set a password.
begin;

do $$
declare
  selected_user uuid;
  existing_admin uuid;
begin
  select id into strict selected_user from auth.users
    where lower(email) = 'studio-admin@example.com';

  lock table saffi_private.studio_admin in exclusive mode;
  select user_id into existing_admin from saffi_private.studio_admin;
  if existing_admin is null then
    insert into saffi_private.studio_admin (user_id) values (selected_user);
  elsif existing_admin <> selected_user then
    raise exception 'A different Studio admin is already assigned. No changes made.';
  end if;
exception
  when no_data_found then
    raise exception 'The selected email has no Auth account. Create it first.';
  when too_many_rows then
    raise exception 'Multiple Auth accounts match this email. Resolve them before assignment.';
end;
$$;

commit;
select 'Studio access assigned to studio-admin@example.com. Password and email verification setup still required before login.' as result;
