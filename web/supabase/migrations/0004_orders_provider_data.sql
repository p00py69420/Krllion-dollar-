-- What the payment page needs to show (QPay QR image, bank app links). Written by the server only.
alter table public.orders add column provider_data jsonb not null default '{}'::jsonb;
