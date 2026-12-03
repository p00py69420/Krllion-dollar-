-- Senders never read password or link hashes, even their own. They get a flag instead.
alter table public.letters add column has_password boolean generated always as (password_hash is not null) stored;
revoke select on public.letters from authenticated;
grant select (id, sender_id, template_id, lang, recipient_name, signature, body, flower, light, paper, unlock_at, voice_path, has_password, status, paid_at, opened_at, created_at, updated_at) on public.letters to authenticated;
