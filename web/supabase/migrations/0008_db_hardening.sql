-- Phase 3: database hardening. Safe to run on the live database: every change either adds something
-- or tightens a rule that all current rows already satisfy (checked 2026-12-08).

-- 1. Never lose a paid order when a draft is deleted --------------------------------------------
-- orders.draft_id was ON DELETE CASCADE: deleting a draft silently deleted its orders, paid ones included.
-- RESTRICT makes such a delete fail instead. (The app only deletes drafts that have no orders.)
alter table public.orders drop constraint orders_draft_id_fkey;
alter table public.orders add constraint orders_draft_id_fkey
  foreign key (draft_id) references public.drafts(id) on delete restrict;

-- 2. Rules every order must follow ----------------------------------------------------------------
alter table public.orders
  add constraint orders_paid_has_time      check (status <> 'paid' or paid_at is not null),
  add constraint orders_claimed_has_time   check (status <> 'payment_claimed' or claimed_at is not null),
  add constraint orders_link_only_if_paid  check (letter_token_hash is null or status = 'paid'),
  add constraint orders_amount_covers_base check (amount_mnt >= base_amount_mnt),
  add constraint orders_keepsake_status_ok check (keepsake_status is null or (keepsake is not null and status = 'paid'));

-- Status can only move forward:
--   awaiting_payment → payment_claimed | paid | rejected | expired
--   payment_claimed  → paid | rejected | expired
--   paid, rejected, expired are final.
-- Protects against an app bug ever turning a paid order back into an unpaid one, or reviving an expired one.
create or replace function public.orders_status_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status is distinct from old.status and not (
       (old.status = 'awaiting_payment' and new.status in ('payment_claimed', 'paid', 'rejected', 'expired'))
    or (old.status = 'payment_claimed'  and new.status in ('paid', 'rejected', 'expired'))
  ) then
    raise exception 'order % cannot go from % to %', old.code, old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.orders_status_guard() from public, anon, authenticated;
create trigger orders_status_guard before update of status on public.orders
  for each row execute function public.orders_status_guard();

-- 3. Indexes for the queries the app actually runs --------------------------------------------------
-- Already present and kept: unique (code), unique (order_secret_hash), unique (letter_token_hash),
-- (status, created_at desc) for the admin lists, (phone), (draft_id), unique open amount, keepsake queue.
-- Expiry job: "awaiting_payment and expires_at < now()" (every 15 min and on every order-page view).
create index if not exists orders_expiring_idx on public.orders (expires_at) where status = 'awaiting_payment';
-- "Unpaid orders for this phone" (max 3) and /find (code + phone).
create index if not exists orders_phone_open_idx on public.orders (phone) where status in ('awaiting_payment', 'payment_claimed');
-- Foreign keys without an index (Supabase advisor).
create index if not exists orders_template_idx on public.orders (template_id);
create index if not exists drafts_template_idx on public.drafts (template_id);
-- Abandoned-draft cleanup: "updated_at < now() - 30 days".
create index if not exists drafts_updated_idx on public.drafts (updated_at);
-- Nightly rate-limit cleanup deletes by age.
create index if not exists rate_limits_created_idx on public.rate_limits (created_at);

-- 4. Expiry --------------------------------------------------------------------------------------------
-- Unpaid ("awaiting_payment") orders expire 48 h after creation, as before.
-- New: an "I've transferred" order that nobody reviewed for 7 days also expires, so it stops holding
-- its unique amount forever. Drafts are kept either way; the customer can order again.
create or replace function public.expire_stale_orders() returns integer
language sql security definer set search_path = '' as $$
  with x as (
    update public.orders set status = 'expired'
    where (status = 'awaiting_payment' and expires_at < now())
       or (status = 'payment_claimed' and claimed_at < now() - interval '7 days')
    returning 1)
  select count(*)::int from x
$$;
revoke all on function public.expire_stale_orders() from public, anon, authenticated;
-- The cron job hairt-expire-orders (every 15 min) already calls this function; unchanged.

-- Rate-limit rows were deleted after 1 day, but one limit (transfer screenshots) counts over 48 h.
-- Keep 3 days so no limit is cut short.
select cron.unschedule('hairt-clean-rate-limits');
select cron.schedule('hairt-clean-rate-limits', '17 3 * * *',
  $$delete from public.rate_limits where created_at < now() - interval '3 days'$$);

-- 5. Keep future tables private by default ---------------------------------------------------------
-- Supabase grants new public-schema tables to anon/authenticated by default. Every table here is
-- server-only, so remove those defaults: a new table stays closed until someone opens it on purpose.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

-- 6. Storage -----------------------------------------------------------------------------------------
-- Photos are resized in the browser (about 1 MB), voice notes are ≤ 2 min (about 2 MB) and screenshots
-- are resized too, so 5 MB per file is plenty and halves what one upload can cost.
update storage.buckets set file_size_limit = 5 * 1024 * 1024 where id = 'media';
-- 3D models: GLB/FBX only, 50 MB; the bucket is public by design (product shapes, no customer data).
