-- Payment flow: 6-digit payment code, bank statement matching, one confirm path.
-- Additive only: new columns are nullable, the new table is empty, existing rows keep working.

-- 1. Orders ------------------------------------------------------------------------------------------
alter table public.orders
  add column if not exists payment_code text,       -- 6 digits the customer writes in the transfer description
  add column if not exists order_secret_enc text,   -- encrypted copy of the order-page secret, so the "paid" email can link to it
  add column if not exists reviewed_by text,        -- who marked paid / rejected (admin + address)
  add column if not exists customer_notice text;    -- how the customer was told: email_sent | email_failed | no_email

alter table public.orders
  add constraint orders_payment_code_format check (payment_code is null or payment_code ~ '^[0-9]{6}$'),
  add constraint orders_customer_notice_ok check (customer_notice is null or customer_notice in ('email_sent', 'email_failed', 'no_email'));

-- Unique among open orders (a code can be reused once its order is closed); plain index for /find and admin search.
create unique index if not exists orders_open_payment_code on public.orders (payment_code)
  where status in ('awaiting_payment', 'payment_claimed');
create index if not exists orders_payment_code_idx on public.orders (payment_code);

-- Give open orders made before this change a code too.
do $$
declare r record; c text;
begin
  for r in select id from public.orders where payment_code is null and status in ('awaiting_payment', 'payment_claimed') loop
    loop
      c := (100000 + floor(random() * 900000))::int::text;
      exit when not exists (select 1 from public.orders where payment_code = c and status in ('awaiting_payment', 'payment_claimed'));
    end loop;
    update public.orders set payment_code = c where id = r.id;
  end loop;
end $$;

-- 2. Bank transactions ----------------------------------------------------------------------------------
-- Every incoming transfer from an imported statement. txn_key is the bank's transaction ID, or a hash of
-- date + amount + description when the statement has none, so importing the same file twice adds nothing.
-- order_id is unique: one transfer pays one order, and an order is paid by at most one transfer.
create table if not exists public.bank_transactions (
  id uuid primary key default gen_random_uuid(),
  txn_key text not null unique,
  txn_ref text,
  txn_date text,
  amount_mnt integer not null check (amount_mnt > 0),
  description text not null default '',
  order_id uuid unique references public.orders(id) on delete restrict,
  confirmed_by text,
  confirmed_at timestamptz,
  dismissed_at timestamptz,                 -- admin marked it "not an order payment"
  dismissed_by text,
  imported_at timestamptz not null default now(),
  constraint bank_txn_confirm_pair check ((order_id is null) = (confirmed_at is null)),
  constraint bank_txn_used_or_dismissed check (order_id is null or dismissed_at is null)
);
alter table public.bank_transactions enable row level security;
revoke all on public.bank_transactions from anon, authenticated;
create index if not exists bank_transactions_open_idx on public.bank_transactions (imported_at desc) where order_id is null and dismissed_at is null;

-- 3. The only way an order becomes paid ---------------------------------------------------------------------
-- Called by admin server actions only (service role). Locks the order, optionally claims the bank transaction,
-- then marks paid with the letter link the server generated. All or nothing.
-- Returns: ok | order_not_open | txn_used | txn_missing
create or replace function public.confirm_payment(
  p_order uuid, p_txn_key text, p_by text, p_token_hash text, p_token_enc text
) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.orders where id = p_order and status in ('awaiting_payment', 'payment_claimed') for update;
  if not found then return 'order_not_open'; end if;

  if p_txn_key is not null then
    update public.bank_transactions set order_id = p_order, confirmed_by = p_by, confirmed_at = now()
      where txn_key = p_txn_key and order_id is null and dismissed_at is null;
    if not found then
      if exists (select 1 from public.bank_transactions where txn_key = p_txn_key) then return 'txn_used'; end if;
      return 'txn_missing';
    end if;
  end if;

  update public.orders set
    status = 'paid', paid_at = now(), reviewed_at = now(), reviewed_by = p_by,
    letter_token_hash = p_token_hash, letter_token_enc = p_token_enc,
    keepsake_status = case when keepsake is not null then 'in_queue' else keepsake_status end,
    keepsake_updated_at = case when keepsake is not null then now() else keepsake_updated_at end
  where id = p_order;
  return 'ok';
end $$;
revoke all on function public.confirm_payment(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.confirm_payment(uuid, text, text, text, text) to service_role;
