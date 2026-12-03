-- 3D-printed keepsake add-on: products, delivery price, keepsake on orders, permanent short QR links.

-- products ------------------------------------------------------------------
create table public.keepsake_products (
  id uuid primary key default gen_random_uuid(),
  name_mn text not null check (char_length(name_mn) between 1 and 80),
  name_en text not null check (char_length(name_en) between 1 and 80),
  price_mnt integer not null default 0 check (price_mnt >= 0),
  model_url text check (model_url is null or model_url ~* '\.(glb|fbx)(\?.*)?$'),  -- null = placeholder plaque
  colors jsonb not null default '[]'::jsonb,      -- [{id, name_mn, name_en, hex}]
  qr_area jsonb not null default '{}'::jsonb,     -- {x, y, z, size} in model units, facing +Z
  text_area jsonb not null default '{}'::jsonb,   -- {x, y, z, width, height} in model units, facing +Z
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.keepsake_products enable row level security;
revoke all on public.keepsake_products from anon, authenticated;

insert into public.keepsake_products (name_mn, name_en, price_mnt, model_url, colors, qr_area, text_area, sort)
values (
  'Дурсгал (удахгүй)', 'Keepsake (coming soon)', 0, null,
  '[{"id":"ivory","name_mn":"Зааны ясан","name_en":"Ivory","hex":"#F1E9DA"},
    {"id":"blush","name_mn":"Ягаавтар","name_en":"Blush","hex":"#E7B3B6"},
    {"id":"sage","name_mn":"Ногоовтор","name_en":"Sage","hex":"#B9C8AE"},
    {"id":"charcoal","name_mn":"Хар саарал","name_en":"Charcoal","hex":"#3A3A3C"}]'::jsonb,
  '{"x":0,"y":12,"z":4.05,"size":46}'::jsonb,
  '{"x":0,"y":-28,"z":4.05,"width":68,"height":11}'::jsonb,
  0
);

-- shop settings (delivery price) ----------------------------------------------
create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
insert into public.settings (key, value) values ('delivery_price_mnt', '0'::jsonb);

-- keepsake on an order --------------------------------------------------------
alter table public.orders
  add column keepsake jsonb,                         -- {productId, product, color, names, delivery}
  add column keepsake_mnt integer not null default 0 check (keepsake_mnt >= 0),
  add column delivery_mnt integer not null default 0 check (delivery_mnt >= 0),
  add column keepsake_status text check (keepsake_status in ('in_queue', 'printing', 'ready', 'delivered')),
  add column keepsake_updated_at timestamptz;
create index orders_keepsake_idx on public.orders (keepsake_status, paid_at desc) where keepsake is not null;

-- permanent short link for printed QR codes: /q/<short_id> -> the letter's current link -----
alter table public.drafts
  add column short_id text unique check (short_id ~ '^[0-9A-Za-z]{10}$'),
  add column short_active boolean not null default true;

-- 3D model files uploaded from /admin (public: models are product shapes, not customer data) --
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('models', 'models', true, 52428800, array['model/gltf-binary', 'application/octet-stream'])
on conflict (id) do nothing;
