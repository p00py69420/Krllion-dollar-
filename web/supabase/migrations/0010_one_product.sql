-- One product ("Дурсгал + захидал"): prices and production limits in settings, a printer slot and ready date per order.
-- Additive only. Nothing is dropped here (see 0011_drop_tiers.sql, which is NOT applied until the owner agrees).

-- Printer schedule on each keepsake order.
alter table public.orders
  add column if not exists production_day date,   -- the day the printer starts it (respects the daily limit)
  add column if not exists ready_on date;          -- shown to the customer as "Бэлэн болох: 12.18 орчим"
create index if not exists orders_production_day_idx on public.orders (production_day)
  where keepsake is not null and status in ('awaiting_payment', 'payment_claimed', 'paid');

-- Shop settings (edited in /admin/settings). A null price means "not for sale" and the option is hidden.
insert into public.settings (key, value) values
  ('keepsake_letter_price_mnt', '49900'::jsonb),
  ('digital_only_enabled', 'false'::jsonb),
  ('digital_only_price_mnt', 'null'::jsonb),
  ('keepsake_daily_limit', '6'::jsonb),
  ('production_days', '2'::jsonb),
  ('holiday_cutoffs', '[
    {"orderBy": "2026-12-20", "banner_mn": "Зул сараар (12.25) хүргүүлэх бол 12.20-ноос өмнө захиалаарай.", "banner_en": "For Christmas (Dec 25) delivery, order before Dec 20."},
    {"orderBy": "2026-12-27", "banner_mn": "Шинэ жилээр хүргүүлэх бол 12.27-ноос өмнө захиалаарай.", "banner_en": "For New Year delivery, order before Dec 27."}
  ]'::jsonb)
on conflict (key) do nothing;
