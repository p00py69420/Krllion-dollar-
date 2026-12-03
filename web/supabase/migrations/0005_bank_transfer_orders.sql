-- Manual bank transfer: order codes, unique amounts, payment claims, admin review, 48h expiry.
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'failed', 'cancelled', 'awaiting_payment', 'payment_claimed', 'rejected', 'expired'));
alter table public.orders drop constraint orders_provider_check;
alter table public.orders add constraint orders_provider_check check (provider in ('mock', 'qpay', 'bank'));

alter table public.orders
  add column code text check (code ~ '^HT-[0-9]{4}$'),
  add column base_amount_mnt integer check (base_amount_mnt >= 0),
  add column claimed_at timestamptz,
  add column screenshot_path text,
  add column reject_reason text check (char_length(reject_reason) <= 300),
  add column reviewed_at timestamptz,
  add column reviewed_by uuid references auth.users,
  add column expires_at timestamptz;

-- While an order is open, its code and its exact amount identify it uniquely in the bank statement.
create unique index orders_open_code on public.orders (code) where status in ('awaiting_payment', 'payment_claimed');
create unique index orders_open_amount on public.orders (amount_mnt) where provider = 'bank' and status in ('awaiting_payment', 'payment_claimed');
create index orders_status_created_idx on public.orders (status, created_at desc);

-- Admin can read every order, letter and payment screenshot. Writes stay server-only.
create policy "admin reads all orders" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "admin reads all letters" on public.letters for select to authenticated using ((select public.is_admin()));
create policy "admin reads payment screenshots" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[2] = 'payments' and (select public.is_admin()));

-- Unpaid transfers expire after 48 hours. The letter was never marked paid, so it stays a draft.
create function public.expire_stale_orders() returns integer
language sql security definer set search_path = '' as $$
  with x as (
    update public.orders set status = 'expired'
    where provider = 'bank' and status = 'awaiting_payment' and expires_at < now()
    returning 1
  ) select count(*)::int from x
$$;
revoke execute on function public.expire_stale_orders() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('hairt-expire-orders', '*/15 * * * *', $$select public.expire_stale_orders()$$);
