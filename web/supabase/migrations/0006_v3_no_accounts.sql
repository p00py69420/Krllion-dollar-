-- v3: no customer accounts. Drafts are opened with a secret edit key, orders with a secret order link.
-- Every table has RLS on and NO policies for anon/authenticated: the app reads and writes only through
-- server routes using the service role. Removes everything that depended on Supabase Auth.

select cron.unschedule('hairt-expire-orders');
drop function if exists public.expire_stale_orders();

-- old storage policies (were per-user folders)
drop policy if exists "sender reads own media" on storage.objects;
drop policy if exists "sender uploads own media" on storage.objects;
drop policy if exists "sender replaces own media" on storage.objects;
drop policy if exists "sender deletes own media" on storage.objects;
drop policy if exists "admin reads payment screenshots" on storage.objects;

drop table if exists public.token_handoffs, public.unlock_attempts, public.replies, public.orders,
  public.open_when_letters, public.moments, public.letters cascade;
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop policy if exists "signed-in read active templates" on public.templates;
drop policy if exists "visitors read active templates" on public.templates;
drop policy if exists "admin updates templates" on public.templates;
drop function if exists public.is_admin() cascade;
drop function if exists public.letters_guard() cascade;
drop function if exists public.moments_limit() cascade;
drop table if exists public.profiles cascade;

revoke all on public.templates from anon, authenticated;

-- templates: butterflies arrive with Garden
update public.templates set features = features || '{"butterflies":false}'::jsonb where slug in ('note', 'letter');
update public.templates set features = features || '{"butterflies":true}'::jsonb where slug in ('garden', 'heirloom');

-- drafts ------------------------------------------------------------------
create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  edit_key_hash text not null,
  template_id uuid not null references public.templates,
  content jsonb not null default '{}'::jsonb check (pg_column_size(content) < 200000),
  password_hash text,
  unlock_at timestamptz,
  voice_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.drafts enable row level security;
revoke all on public.drafts from anon, authenticated;

-- orders ------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  draft_id uuid not null references public.drafts on delete cascade,
  template_id uuid not null references public.templates,
  provider text not null default 'bank' check (provider in ('bank', 'qpay')),
  code text not null unique check (code ~ '^HT-[2-9A-HJ-NP-Z]{5}$'),
  base_amount_mnt integer not null check (base_amount_mnt >= 0),
  amount_mnt integer not null check (amount_mnt >= 0),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  phone text not null check (phone ~ '^[0-9]{8}$'),
  email text check (email is null or char_length(email) <= 200),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'payment_claimed', 'paid', 'rejected', 'expired')),
  screenshot_path text,
  order_secret_hash text not null unique,
  letter_token_hash text unique,
  letter_token_enc text,           -- AES-GCM with a server key, so the order page can show the link again
  opened_at timestamptz,
  claimed_at timestamptz,
  paid_at timestamptz,
  reviewed_at timestamptz,
  reject_reason text check (char_length(reject_reason) <= 300),
  expires_at timestamptz not null default now() + interval '48 hours',
  created_at timestamptz not null default now()
);
create index orders_draft_idx on public.orders (draft_id);
create index orders_phone_idx on public.orders (phone);
create index orders_status_idx on public.orders (status, created_at desc);
-- an open transfer is identified by its exact amount
create unique index orders_open_amount on public.orders (amount_mnt) where status in ('awaiting_payment', 'payment_claimed');
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;

-- replies (Heirloom: one per letter) -----------------------------------------
create table public.replies (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.replies enable row level security;
revoke all on public.replies from anon, authenticated;

-- rate limits (letter passwords, /find, admin login) -----------------------
create table public.rate_limits (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_limits_key_idx on public.rate_limits (key, created_at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- 48h expiry (draft is kept) -------------------------------------------------
create function public.expire_stale_orders() returns integer
language sql security definer set search_path = '' as $$
  with x as (update public.orders set status = 'expired' where status = 'awaiting_payment' and expires_at < now() returning 1)
  select count(*)::int from x
$$;
revoke execute on function public.expire_stale_orders() from public, anon, authenticated;
select cron.schedule('hairt-expire-orders', '*/15 * * * *', $$select public.expire_stale_orders()$$);
select cron.schedule('hairt-clean-rate-limits', '17 3 * * *', $$delete from public.rate_limits where created_at < now() - interval '1 day'$$);
