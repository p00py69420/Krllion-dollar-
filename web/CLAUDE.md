# Hairt (Хайрт): notes for working on this code

Read AGENTS.md too (Next.js 16 differs from older versions).

## The product
- **One product: "Дурсгал + захидал".** A 3D-printed keepsake (shape, colour, names line, QR code) that opens a digital love letter when scanned.
- **Every letter has every feature.** No tiers, no locked features, no upsells. Limits are the same for everyone (`lib/product.ts`): 6,000 characters, 12 moments, 3 "Open when…" letters.
  - Optional extras the sender switches on in the editor: password, opening day with countdown, voice note (2 min), "Open when…" letters, one reply, day→night light, place and song per moment, background music.
- **Prices live in admin settings** (`/admin/settings`, table `settings`, read by `lib/shop.ts`), never in code.
  - Keepsake + letter price; default 49,900₮, set by the owner.
  - Ulaanbaatar delivery fee.
  - "Digital letter only": toggle plus its own price, default **off**, meant for people abroad.
  - **A null price means not for sale: hide that option.** Never show "price not set" to customers.
- **The server always takes the price from settings**, never from the browser (`app/api/drafts/[id]/order`).
- **Production, with one printer:**
  - Admin sets the maximum new keepsake orders per day and how many days printing takes.
  - Each keepsake order gets a `production_day` and a `ready_on` date. Customers see "Бэлэн болох: 12.18 орчим".
  - Holiday order-by dates show a banner for 3 weeks before each date. The banner text is written by the owner because of Mongolian grammar.
- **No tier names** (Note / Letter / Garden / Heirloom / Тэмдэглэл / Захидал / Цэцэрлэг / Өв) anywhere customers can see them.
  - The `templates` table remains only because `drafts.template_id` and `orders.template_id` reference it.
  - New drafts use the full row (`mainTemplate()`).
  - Migration 0011 proposes dropping the old tier columns. **Ask the owner before applying it.**

## Editor order
1. Дурсгал: shape, colour, names, live 3D preview with this letter's real QR (`components/keepsake`). The digital-only choice appears here when it's enabled.
2. Захидлын харагдах байдал: flower, table, light, paper, language.
3. Захидал.
4. Дурсамжууд, plus extras, grouped and collapsed.
5. Урьдчилан үзэх, then checkout: delivery, name, phone, optional email, then the payment popup.

## Letter opening (`components/letter/Letter.tsx`)
- One GSAP timeline, at most 3.5 s: seal cracks → flap rotates open in 3D → sheet slides out → the real letter grows from the sheet and unfolds (two folds) while the table eases closer → lines fade in → moments appear.
- The letter is laid out (hidden) from the first render, so nothing jumps or shifts.
- There is a skip button ("Алгасах"). With reduced motion, the open letter is shown at once with a fade.
- Music starts on the seal tap, which is the gesture browsers require before playing sound.

## Music
- Built-in tracks are Kevin MacLeod / incompetech.com, CC BY 4.0. The list is `lib/music.json`.
- Files are downloaded at build time by `scripts/fetch-music.mjs` into `public/music`; they are not in git.
- Credits:
  - shown under the letter, in the form `Хөгжим: "Title" Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0`;
  - listed on /credits and in CREDITS.md.
- Pixabay Music is allowed (no credit required, but list it in CREDITS.md). Nothing with a non-commercial license.
- A pasted Spotify or YouTube link replaces the built-in track as an embed.

## Rules that stay
- Payments: manual bank transfer. A 6-digit payment code plus a unique amount.
  - Only admin server actions set `paid`, through the database function `confirm_payment`. Never from the client.
  - Telegram notifies the owner; email notifies the customer. Both go through the `Notifier` interface in `lib/notify.ts`.
- Tokens and secrets are stored only as hashes, or encrypted. Never paste secret keys in chat or put them in code.
- Ask before applying anything to the live database. Deploy to a Vercel preview; production only after the owner approves.
- Before finishing: `npm run lint`, `npm run typecheck`, `node tests/match.test.mjs`, and `npm run test:e2e` against a deployment.
