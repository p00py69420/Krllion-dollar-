-- Hairt schema: templates, letters, moments, replies, orders. RLS on every table.
-- Anonymous visitors can read active templates only. Recipients never query tables directly:
-- the /l/[token] server route uses the service role after the token hash matches.

create extension if not exists pgcrypto with schema extensions;

-- profiles --------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- templates (prices live here, editable in /admin) -------------------------
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_mn text not null,
  name_en text not null,
  tagline_mn text not null default '',
  tagline_en text not null default '',
  price_mnt integer not null check (price_mnt >= 0),
  max_chars integer not null check (max_chars > 0),
  max_moments integer not null check (max_moments >= 0),
  features jsonb not null default '{}'::jsonb,
  occasions text[] not null default '{}',
  sort integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.templates enable row level security;
create policy "anyone reads active templates" on public.templates for select to anon, authenticated using (active or (select public.is_admin()));
create policy "admin updates templates" on public.templates for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- letters ---------------------------------------------------------------
create table public.letters (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references auth.users on delete cascade,
  template_id uuid not null references public.templates,
  lang text not null default 'mn' check (lang in ('mn', 'en')),
  recipient_name text not null default '' check (char_length(recipient_name) <= 60),
  signature text not null default '' check (char_length(signature) <= 60),
  body text not null default '' check (char_length(body) <= 12000),
  flower text not null default 'rose' check (flower in ('rose', 'peony', 'tulip', 'lavender', 'steppe')),
  light text not null default 'morning' check (light in ('morning', 'evening')),
  paper text not null default 'ivory' check (paper in ('ivory', 'blush', 'sky', 'sage')),
  unlock_at timestamptz,
  voice_path text,
  token_hash text unique,
  password_hash text,
  status text not null default 'draft' check (status in ('draft', 'paid', 'revoked')),
  paid_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index letters_sender_idx on public.letters (sender_id);
alter table public.letters enable row level security;
create policy "sender reads own letters" on public.letters for select to authenticated using (sender_id = (select auth.uid()));
create policy "sender creates letters" on public.letters for insert to authenticated with check (sender_id = (select auth.uid()));
create policy "sender edits own letters" on public.letters for update to authenticated using (sender_id = (select auth.uid())) with check (sender_id = (select auth.uid()));
create policy "sender deletes own drafts" on public.letters for delete to authenticated using (sender_id = (select auth.uid()) and status = 'draft');

-- Senders may only write content columns. Status, token, password and payment fields are server-only.
revoke insert, update on public.letters from anon, authenticated;
grant insert (template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path) on public.letters to authenticated;
grant update (template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path, updated_at) on public.letters to authenticated;
revoke select on public.letters from anon;

-- After payment, the template can't change (that would be a free upgrade).
create function public.letters_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status <> 'draft' and new.template_id is distinct from old.template_id
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role' then
    raise exception 'template is locked after payment';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger letters_guard before update on public.letters for each row execute function public.letters_guard();

-- moments ---------------------------------------------------------------
create table public.moments (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters on delete cascade,
  position integer not null default 0,
  title text not null default '' check (char_length(title) <= 80),
  text text not null default '' check (char_length(text) <= 800),
  photo_path text,
  photo_x real not null default 50 check (photo_x between 0 and 100),
  photo_y real not null default 50 check (photo_y between 0 and 100),
  photo_zoom real not null default 1 check (photo_zoom between 1 and 3),
  place_name text check (char_length(place_name) <= 120),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  song_url text check (char_length(song_url) <= 300),
  created_at timestamptz not null default now()
);
create index moments_letter_idx on public.moments (letter_id, position);
alter table public.moments enable row level security;
create policy "sender manages own moments" on public.moments for all to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = (select auth.uid())))
  with check (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = (select auth.uid())));
revoke all on public.moments from anon;

-- Paid letters can't grow past their template's moment limit.
create function public.moments_limit() returns trigger language plpgsql set search_path = '' as $$
declare lim int; st text; n int;
begin
  select t.max_moments, l.status into lim, st from public.letters l join public.templates t on t.id = l.template_id where l.id = new.letter_id;
  select count(*) into n from public.moments where letter_id = new.letter_id;
  if st <> 'draft' and n >= lim then raise exception 'moment limit reached for this template'; end if;
  return new;
end $$;
create trigger moments_limit before insert on public.moments for each row execute function public.moments_limit();

-- "Open when…" letters (Heirloom) -----------------------------------------
create table public.open_when_letters (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters on delete cascade,
  position integer not null default 0,
  title text not null default '' check (char_length(title) <= 80),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now()
);
alter table public.open_when_letters enable row level security;
create policy "sender manages own open-when letters" on public.open_when_letters for all to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = (select auth.uid())))
  with check (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = (select auth.uid())));
revoke all on public.open_when_letters from anon;

-- replies (Heirloom: one reply from the recipient, written by the server) ---
create table public.replies (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null unique references public.letters on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.replies enable row level security;
create policy "sender reads replies to own letters" on public.replies for select to authenticated
  using (exists (select 1 from public.letters l where l.id = letter_id and l.sender_id = (select auth.uid())));
revoke all on public.replies from anon;
revoke insert, update, delete on public.replies from authenticated;

-- orders (written by the server only) ----------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  letter_id uuid not null references public.letters on delete cascade,
  sender_id uuid not null references auth.users on delete cascade,
  template_id uuid not null references public.templates,
  amount_mnt integer not null check (amount_mnt >= 0),
  provider text not null check (provider in ('mock', 'qpay')),
  provider_ref text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_letter_idx on public.orders (letter_id);
alter table public.orders enable row level security;
create policy "sender reads own orders" on public.orders for select to authenticated using (sender_id = (select auth.uid()));
revoke all on public.orders from anon;
revoke insert, update, delete on public.orders from authenticated;

-- Server-only helpers: no policies, so only the service role can touch them. --
-- A freshly issued link is held here for up to an hour so the sender's browser can collect it once.
create table public.token_handoffs (
  letter_id uuid primary key references public.letters on delete cascade,
  token text not null,
  expires_at timestamptz not null default now() + interval '1 hour'
);
alter table public.token_handoffs enable row level security;
revoke all on public.token_handoffs from anon, authenticated;

-- Password attempts, for "5 tries per 15 minutes per token + IP".
create table public.unlock_attempts (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index unlock_attempts_key_idx on public.unlock_attempts (key, created_at);
alter table public.unlock_attempts enable row level security;
revoke all on public.unlock_attempts from anon, authenticated;

-- Storage: one private bucket. Each sender writes under their own user-id folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-m4a'])
on conflict (id) do nothing;
create policy "sender reads own media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sender uploads own media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sender replaces own media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "sender deletes own media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Seed the four templates. Change prices any time in /admin.
insert into public.templates (slug, name_mn, name_en, tagline_mn, tagline_en, price_mnt, max_chars, max_moments, features, occasions, sort) values
('note', 'Тэмдэглэл', 'Note', 'Цэцгийн дунд лацдсан ганц захидал', 'One sealed letter among the flowers', 9900, 600, 0,
  '{"photos":false,"petals":false,"place":false,"song":false,"password":false,"countdown":false,"voice":false,"open_when":0,"day_night":false,"reply":false}',
  '{birthday,apology,just_because}', 1),
('letter', 'Захидал', 'Letter', 'Захидал, гурван дурсамж, унах дэлбээ', 'A letter, three moments and falling petals', 24900, 1500, 3,
  '{"photos":true,"petals":true,"place":false,"song":false,"password":false,"countdown":false,"voice":false,"open_when":0,"day_night":false,"reply":false}',
  '{birthday,apology,long_distance,just_because}', 2),
('garden', 'Цэцэрлэг', 'Garden', 'Газар, дуу, нууц үг, нээгдэх өдөртэй зургаан дурсамж', 'Six moments with places and songs, a password and an opening date', 49900, 3000, 6,
  '{"photos":true,"petals":true,"place":true,"song":true,"password":true,"countdown":true,"voice":false,"open_when":0,"day_night":false,"reply":false}',
  '{birthday,anniversary,long_distance}', 3),
('heirloom', 'Өв', 'Heirloom', 'Өдрөөс шөнө болох тэнгэр, арван хоёр дурсамж, хариу захидал', 'Twelve moments under a sky that turns from day to night, and a reply', 99000, 6000, 12,
  '{"photos":true,"petals":true,"place":true,"song":true,"password":true,"countdown":true,"voice":true,"open_when":3,"day_night":true,"reply":true}',
  '{anniversary,birthday,long_distance}', 4);
