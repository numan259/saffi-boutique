-- Saffi Boutique: online payment upgrade (Stripe hosted Checkout, full payment).
-- Apply once in a NEW Supabase SQL Editor query as postgres, after setup.sql and
-- gallery-hardening.sql. Additive and transactional: existing dresses, photos,
-- orders and the Studio assignment are kept. Existing orders become 'enquiry'
-- (no online payment requested); they are never assumed to be paid.
begin;

-- Payment state is separate from fulfilment state (orders.status).
alter table public.orders
  add column payment_status text not null default 'enquiry' check (payment_status in (
    'enquiry', 'awaiting_payment', 'paid', 'partially_refunded', 'refunded',
    'disputed', 'dispute_lost')),
  add column country_code text check (country_code ~ '^[A-Z]{2}$'),
  add column currency text not null default 'usd' check (currency ~ '^[a-z]{3}$'),
  add column shipping_cents integer not null default 0 check (shipping_cents >= 0),
  add column total_cents integer check (total_cents > 0),
  -- Unguessable link for the customer's pay/retry page. References are sequential.
  add column public_token uuid not null unique default gen_random_uuid(),
  add column shipping_address jsonb check (jsonb_typeof(shipping_address) = 'object'),
  add column paid_at timestamptz,
  add constraint orders_online_payment_snapshot check (
    payment_status = 'enquiry' or (total_cents is not null and country_code is not null));
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('new', 'in_production', 'shipped', 'cancelled'));
create index orders_payment_status_created_at_idx on public.orders (payment_status, created_at desc);

create table public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  purpose text not null default 'full' check (purpose in ('full', 'deposit', 'balance')),
  amount_cents integer not null check (amount_cents > 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  status text not null default 'pending' check (status in (
    'pending', 'paid', 'failed', 'expired', 'partially_refunded', 'refunded',
    'disputed', 'dispute_lost', 'duplicate')),
  livemode boolean not null,
  stripe_session_id text unique,
  stripe_payment_intent_id text unique,
  refunded_cents integer not null default 0 check (refunded_cents >= 0 and refunded_cents <= amount_cents),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One live Checkout attempt, and at most one credited payment, per order and purpose.
create unique index order_payments_one_open_idx on public.order_payments (order_id, purpose)
  where status = 'pending';
create unique index order_payments_one_credited_idx on public.order_payments (order_id, purpose)
  where status in ('paid', 'partially_refunded', 'refunded', 'disputed', 'dispute_lost');
create index order_payments_order_idx on public.order_payments (order_id, created_at);
create trigger order_payments_updated_at before update on public.order_payments
  for each row execute function saffi_private.touch_updated_at();

-- Append-only webhook log keyed by Stripe event ID: deduplication and audit.
create table public.payment_events (
  stripe_event_id text primary key check (char_length(stripe_event_id) between 1 and 255),
  event_type text not null,
  livemode boolean not null,
  order_id uuid references public.orders(id) on delete set null,
  order_payment_id uuid references public.order_payments(id) on delete set null,
  outcome text not null default 'received',
  received_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index payment_events_order_idx on public.payment_events (order_id, received_at);
create index payment_events_attention_idx on public.payment_events (received_at desc)
  where outcome in ('unmatched', 'mismatch', 'duplicate_payment') and resolved_at is null;

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text not null,
  to_status text not null,
  actor uuid,
  changed_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, changed_at);

-- No production or shipping until paid. Legacy/enquiry orders keep the old
-- manual workflow. Every fulfilment change is recorded with its actor.
create function saffi_private.guard_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    if new.status in ('in_production', 'shipped')
       and new.payment_status not in ('enquiry', 'paid', 'partially_refunded') then
      raise exception 'Payment must be received before production or shipping'
        using errcode = 'P0001';
    end if;
    insert into public.order_status_history (order_id, from_status, to_status, actor)
      values (new.id, old.status, new.status, (select auth.uid()));
  end if;
  return new;
end;
$$;
revoke all on function saffi_private.guard_order_status() from public, anon, authenticated;
create trigger orders_guard_status before update on public.orders
  for each row execute function saffi_private.guard_order_status();

alter table public.order_payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.order_status_history enable row level security;
revoke all on public.order_payments, public.payment_events, public.order_status_history
  from public, anon, authenticated;
grant select on public.order_payments, public.payment_events, public.order_status_history to authenticated;
grant update (resolved_at) on public.payment_events to authenticated;
grant all on public.order_payments, public.payment_events, public.order_status_history to service_role;
create policy order_payments_studio_read on public.order_payments for select to authenticated
  using ((select saffi_private.is_studio_admin()));
create policy payment_events_studio_read on public.payment_events for select to authenticated
  using ((select saffi_private.is_studio_admin()));
create policy payment_events_studio_resolve on public.payment_events for update to authenticated
  using ((select saffi_private.is_studio_admin()))
  with check ((select saffi_private.is_studio_admin()));
create policy order_status_history_studio_read on public.order_status_history for select to authenticated
  using ((select saffi_private.is_studio_admin()));

-- Returns the order's live pending attempt, or creates one for the frozen total.
create function public.open_order_payment(target_order uuid, target_livemode boolean)
returns public.order_payments language plpgsql security invoker set search_path = '' as $$
declare
  ord public.orders;
  pay public.order_payments;
begin
  select * into ord from public.orders where id = target_order for update;
  if not found then raise exception 'order_not_found'; end if;
  if ord.payment_status <> 'awaiting_payment' then raise exception 'order_not_payable'; end if;
  if ord.status = 'cancelled' then raise exception 'order_cancelled'; end if;
  select * into pay from public.order_payments
    where order_id = target_order and purpose = 'full' and status = 'pending';
  if found then
    if pay.livemode <> target_livemode then raise exception 'payment_mode_changed'; end if;
    return pay;
  end if;
  insert into public.order_payments (order_id, purpose, amount_cents, currency, livemode)
    values (target_order, 'full', ord.total_cents, ord.currency, target_livemode)
    returning * into pay;
  return pay;
end;
$$;

-- Mirrors the credited payment's state on its order.
create function saffi_private.sync_order_payment(pay public.order_payments)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if pay.status in ('paid', 'partially_refunded', 'refunded', 'disputed', 'dispute_lost') then
    update public.orders set payment_status = pay.status,
      paid_at = coalesce(paid_at, pay.paid_at)
      where id = pay.order_id and payment_status <> pay.status;
  end if;
end;
$$;

-- Idempotent, order-tolerant handling of checkout.session.* events.
create function public.apply_checkout_session_event(
  event_id text, event_type text, event_livemode boolean, session_id text,
  payment_id uuid, payment_intent text, amount integer, currency_code text,
  is_paid boolean, shipping jsonb)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  inserted integer;
  pay public.order_payments;
  result text;
begin
  insert into public.payment_events (stripe_event_id, event_type, livemode)
    values (event_id, event_type, event_livemode) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return 'duplicate_event'; end if;

  if payment_id is not null then
    select * into pay from public.order_payments where id = payment_id for update;
  end if;
  if pay.id is null then
    select * into pay from public.order_payments where stripe_session_id = session_id for update;
  end if;
  if pay.id is null then
    update public.payment_events set outcome = 'unmatched' where stripe_event_id = event_id;
    return 'unmatched';
  end if;
  perform 1 from public.orders where id = pay.order_id for update;

  if (pay.stripe_session_id is not null and pay.stripe_session_id <> session_id)
     or pay.livemode <> event_livemode
     or (amount is not null and amount <> pay.amount_cents)
     or (currency_code is not null and lower(currency_code) <> pay.currency) then
    result := 'mismatch';
  elsif (event_type = 'checkout.session.completed' and is_paid)
     or event_type = 'checkout.session.async_payment_succeeded' then
    if pay.status in ('paid', 'partially_refunded', 'refunded', 'disputed', 'dispute_lost', 'duplicate') then
      result := 'already_recorded';
    elsif exists (select 1 from public.order_payments other
        where other.order_id = pay.order_id and other.purpose = pay.purpose and other.id <> pay.id
          and other.status in ('paid', 'partially_refunded', 'refunded', 'disputed', 'dispute_lost')) then
      -- A second successful charge for the same order: never credit it twice.
      update public.order_payments set status = 'duplicate', stripe_session_id = session_id,
        stripe_payment_intent_id = coalesce(payment_intent, stripe_payment_intent_id), paid_at = now()
        where id = pay.id;
      result := 'duplicate_payment';
    else
      update public.order_payments set status = 'paid', stripe_session_id = session_id,
        stripe_payment_intent_id = coalesce(payment_intent, stripe_payment_intent_id), paid_at = now()
        where id = pay.id returning * into pay;
      update public.orders set shipping_address = coalesce(shipping, shipping_address)
        where id = pay.order_id;
      perform saffi_private.sync_order_payment(pay);
      result := 'paid';
    end if;
  elsif event_type = 'checkout.session.completed' then
    update public.order_payments set stripe_session_id = session_id,
      stripe_payment_intent_id = coalesce(payment_intent, stripe_payment_intent_id)
      where id = pay.id;
    update public.orders set shipping_address = coalesce(shipping, shipping_address)
      where id = pay.order_id;
    result := 'awaiting_async_payment';
  elsif event_type = 'checkout.session.async_payment_failed' then
    update public.order_payments set status = 'failed' where id = pay.id and status = 'pending';
    result := case when found then 'failed' else 'ignored' end;
  elsif event_type = 'checkout.session.expired' then
    update public.order_payments set status = 'expired' where id = pay.id and status = 'pending';
    result := case when found then 'expired' else 'ignored' end;
  else
    result := 'ignored';
  end if;

  update public.payment_events set outcome = result, order_id = pay.order_id, order_payment_id = pay.id
    where stripe_event_id = event_id;
  return result;
end;
$$;

-- Refunds and disputes, matched by PaymentIntent. Refunds are made in Stripe;
-- this only records what Stripe reports.
create function public.apply_charge_event(
  event_id text, event_type text, event_livemode boolean, payment_intent text,
  refunded integer, dispute_status text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  inserted integer;
  pay public.order_payments;
  next_status text;
  settled text;
begin
  insert into public.payment_events (stripe_event_id, event_type, livemode)
    values (event_id, event_type, event_livemode) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return 'duplicate_event'; end if;
  select * into pay from public.order_payments where stripe_payment_intent_id = payment_intent for update;
  if not found or pay.livemode <> event_livemode then
    update public.payment_events set outcome = 'unmatched' where stripe_event_id = event_id;
    return 'unmatched';
  end if;
  perform 1 from public.orders where id = pay.order_id for update;

  if event_type = 'charge.refunded' then
    pay.refunded_cents := least(pay.amount_cents, greatest(pay.refunded_cents, coalesce(refunded, 0)));
  end if;
  settled := case
    when pay.refunded_cents >= pay.amount_cents then 'refunded'
    when pay.refunded_cents > 0 then 'partially_refunded'
    else 'paid' end;
  next_status := case
    when pay.status in ('pending', 'failed', 'expired', 'duplicate') then pay.status
    when event_type = 'charge.dispute.created' then 'disputed'
    when event_type = 'charge.dispute.closed' and dispute_status = 'lost' then 'dispute_lost'
    when event_type = 'charge.dispute.closed' then settled
    when pay.status in ('disputed', 'dispute_lost') then pay.status
    else settled end;
  update public.order_payments set refunded_cents = pay.refunded_cents, status = next_status
    where id = pay.id returning * into pay;
  perform saffi_private.sync_order_payment(pay);
  update public.payment_events set outcome = next_status, order_id = pay.order_id, order_payment_id = pay.id
    where stripe_event_id = event_id;
  return next_status;
end;
$$;

revoke all on function public.open_order_payment(uuid, boolean) from public, anon, authenticated;
revoke all on function saffi_private.sync_order_payment(public.order_payments) from public, anon, authenticated;
revoke all on function public.apply_checkout_session_event(text, text, boolean, text, uuid, text, integer, text, boolean, jsonb)
  from public, anon, authenticated;
revoke all on function public.apply_charge_event(text, text, boolean, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.open_order_payment(uuid, boolean) to service_role;
grant execute on function saffi_private.sync_order_payment(public.order_payments) to service_role;
grant execute on function public.apply_checkout_session_event(text, text, boolean, text, uuid, text, integer, text, boolean, jsonb)
  to service_role;
grant execute on function public.apply_charge_event(text, text, boolean, text, integer, text) to service_role;

notify pgrst, 'reload schema';
commit;
select 'Online payment tables installed. Existing orders are marked as enquiries (unpaid).' as result;
