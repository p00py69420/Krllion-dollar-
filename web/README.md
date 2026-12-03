# Хайрт web app

Digital love letters that open with a QR code. Next.js (App Router) + TypeScript + Tailwind, Supabase, deployed on Vercel.

- `app/` pages: `/` gallery, `/templates/[slug]` live demo, `/create/[draftId]` editor, `/checkout/[draftId]`, `/letters`, `/letters/[id]/card`, `/l/[token]` recipient view, `/admin`
- `components/letter/` the letters themselves (own look per template; not the shop's design tokens)
- `lib/payments/` `PaymentProvider` interface, mock provider, QPay provider, `fulfilOrder` (the only place a letter becomes paid)
- `supabase/migrations/` schema, RLS, storage

## Privacy model
- A link token is 32 random bytes (base64url). Only its SHA-256 hash is stored. After payment the token sits in `token_handoffs` for up to 1 hour until the sender's browser collects it once.
- Anonymous visitors can't read `letters` or `moments`. `/l/[token]` loads data with the service role only after the hash matches; media come as 10-minute signed URLs from a private bucket.
- Passwords are bcrypt-hashed; 5 tries per 15 minutes per link + IP.
- Recipient pages send `noindex`, `Referrer-Policy: no-referrer`, no analytics, and a generic title (no link-preview content).

## Environment
See `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` must be set on the server for recipient pages and payments.
