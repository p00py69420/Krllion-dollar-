# Hairt template kit

Four message-page templates and a small builder that fills one per order.

```
templates/note.html       9,900₮   a note left on the fridge
templates/letter.html    24,900₮   an airmail letter
templates/keepsake.html  49,900₮   a pressed-flower album
templates/heirloom.html  99,000₮   our night sky
build.mjs                fills a template with one order
sample-order/            a complete Keepsake order (Mongolian, PIN + countdown) to copy from
```

## Fill an order

Run this once, in this folder:

```
npm install sharp
```

Then, for each order:

1. Make a folder for the order, with the customer's photos and voice note in it.
2. Copy `sample-order/order.json` into that folder and edit it (fields below).
3. Run `node build.mjs path/to/order.json`.
4. The finished page is written to `out/`. Publish it as a Claude artifact, then share the artifact so anyone with the link can open it.
5. Open the Hairt QR cards tool, paste the link, add the recipient's name and the PIN, and download the A6 card.

The builder checks the order against the template's limits (characters, photos, voice note, PIN, letters) and refuses a page that breaks them. It also does the following:

- Photos are rotated upright, fitted inside 1600 px, saved as JPEG at quality 80, and stripped of metadata such as GPS. They're embedded in the page, so nothing loads from elsewhere.
- With `"pin"`, all the content (words, photos, voice) is encrypted with AES-GCM. The key comes from the PIN through PBKDF2-SHA256 with 200,000 iterations. The page holds only the ciphertext, salt and IV, plus the recipient's name and the opening date. The PIN is not stored anywhere in the page.
- Every page carries `<meta name="robots" content="noindex">`. Pages make no network requests except Google Fonts.

## The placeholders

Each template file has exactly three placeholders. `build.mjs` fills them in, so you never edit them by hand.

| Placeholder | Filled with |
|---|---|
| `{{LANG}}` | `en` or `mn` |
| `{{PAGE_TITLE}}` | the browser tab title (the order's `title`, or else `to`) |
| `{{ORDER_JSON}}` | the order: public fields plus either `content` (no PIN) or `sealed` (PIN) |

## order.json fields

| Field | Templates | Notes |
|---|---|---|
| `template` | all | `note`, `letter`, `keepsake` or `heirloom` |
| `lang` | all | `mn` or `en`. Sets the page's buttons and messages. |
| `to`, `from` | all | Recipient's name and the sender's name as signed |
| `message` | note, letter | Blank line = new paragraph |
| `paper` | letter | `ivory` or `sky` |
| `place`, `postmark` | letter | Optional: place and date line on the letter; town on the postmark |
| `photos` | letter, keepsake, heirloom | `[{ "file": "photos/1.jpg", "caption": "…" }]`, with up to 3, 10 or 20 |
| `title` | keepsake, heirloom | Album or sky title, e.g. "Our first year" |
| `chapters` | keepsake, heirloom | `[{ "title": "How we met", "text": "…", "photos": [0, 1] }]`. `photos` are indexes into `photos` (Keepsake only). |
| `closing` | keepsake | Closing words at the end of the album |
| `stars` | heirloom | `[{ "photo": 0, "caption": "…", "when": "Autumn 2019" }]`, oldest first. The first memory sits at the centre of the sky. |
| `openWhen` | heirloom | Up to 5 `[{ "title": "Open when you miss me", "text": "…" }]` |
| `letterTitle`, `letter` | heirloom | The final long letter |
| `chaptersTitle` | heirloom | Heading above the chapters, e.g. "Our story" |
| `voice`, `voiceLabel` | keepsake, heirloom | Audio file (m4a, mp3, ogg, webm, wav; under 2 MB is best) and its label. It plays only when tapped. |
| `openOn` | keepsake, heirloom | `YYYY-MM-DD`. Before that date the page shows a countdown. |
| `pin` | keepsake, heirloom | 4 to 8 digits. 6 is recommended. Print it on the card. |

Character limits count all the writing in the order: Note 500, Letter 1,500, Keepsake 4,000, Heirloom 12,000.

## Good to know

- A PIN keeps the content private, but the countdown is only a gate, not a lock. Before the date, someone who opens the page source of an unlocked page could still read it. For anything that must stay hidden until the day, use a PIN as well.
- A 4-digit PIN can be guessed by someone determined enough to try every combination offline. Six digits makes that far slower.
- Keep pages under about 10 MB so they open quickly on mobile data. 20 phone photos at 1600 px come to roughly 5 to 7 MB.
