# Story sites (Түүх сайт)

Custom websites for couples, made by hand for each order. Each couple gets one folder and one private link:
`https://<your-site>/s/<slug>`.

| Where | What |
|---|---|
| `stories/<slug>/story.ts` | Their words, dates, colours, fonts, 3D keepsake, music and the order of sections |
| `public/stories/<slug>/` | Their photos, song and video clips |
| `stories/index.ts` | The list of all couples (the new-story script adds each one) |
| `stories/offer.ts` | Add-on packages and prices in the Түүх сайт section of the home page (`/#stories`). **The prices are placeholders, so set your own.** |
| `components/story/` | The engine: scroll, 3D, sound, sections. You don't need to touch it for an order. |

## Make a new couple's site

Run these in the `web` folder:

```
npm run story:new saraa-temuulen          # add "-- --en" for an English site
npm run story:photos saraa-temuulen-x7Kq2mB9pL "C:\Orders\Saraa\photos"
npm run dev                                # open http://localhost:3000/s/saraa-temuulen-x7Kq2mB9pL
```

1. `story:new` adds a random 10-character tail to the slug (for example `-x7Kq2mB9pL`) so the link can't be guessed. Don't use `--exact` for a real couple.

> **Privacy:** a couple's words and photos live in this repo. Keep the GitHub repository **private**. The build stops on purpose if it finds a real couple's story while the repo is public.
2. `story:photos` prepares every photo in the folder: it turns it upright, resizes it to at most 2000 px, saves it as WebP and removes GPS and camera data. The photos are numbered `01.webp`, `02.webp` and so on, in file-name order. Songs (mp3/m4a) and videos (mp4/webm) are copied as they are. The script prints the lines to paste into `story.ts`.
3. Open `stories/<slug>/story.ts` and fill it in. The comments in the file explain each field. Check the page in the browser as you go.
4. Deploy (push to the repo connected to Vercel). Send the couple the link, or print a QR card for it.

## Sections

Use any sections, in any order, as many times as you like.

| `type` | What the reader sees |
|---|---|
| `hero` | Their two names, with the 3D keepsake between them |
| `chapter` | A memory: date, place, title, paragraphs, 1–3 photos that open as they're scrolled into view. `align: 'right'` puts the text on the right |
| `quote` | One big sentence whose words light up as they scroll |
| `polaroids` | Prints that drop onto the table. Tap one to see it full size |
| `film` | A full-screen reel with letterbox bars, grain, light leaks and subtitles. Use `frames` of photos, or `video: p('clip.mp4')` |
| `letter` | A folded letter that opens, writes itself and gets a wax seal |
| `counter` | A live count of days, hours, minutes and seconds together |
| `sky` | A constellation where each star is a memory. Tap a star to read it |
| `finale` | The last words, a burst of hearts, and a replay button. Add `ask: { yes: 'Тийм!', no: 'Үгүй', after: '…' }` for an answer button: Yes launches fireworks and shows `after` in handwriting; the optional No runs away from the finger and gives up after four tries. Good for proposals, or `yes: 'I love you too'` for anniversaries |

The couple's names gather out of glowing dust when the seal breaks, and photos are loaded behind the seal (a thin ring fills around it) so nothing pops in mid-story.

Each section can set where the 3D keepsake sits while it is on screen: `artifact: 'center' | 'left' | 'right' | 'small' | 'hidden'`.

## Making it feel like theirs

- **Sky**: 3–4 colour stops that the page blends through as it is scrolled, such as morning → dusk → night. Pick them from their photos. `ink` is the text colour for that stop. Keep it readable.
- **Fonts**: pick a display, body and handwriting font. For Mongolian text use only the fonts marked for it in the template, because the others are missing Ө and Ү.
- **Keepsake**: a `ring` (engagement), a `heart` (anniversary) or a `rose` (wedding, apology, Valentine's). Set the metal, gem or petal colour.
- **Music**: their song (`{ src: p('song.mp3'), title: '…' }`), or a music box generated in the browser: `steppe`, `night` or `rain`. Nothing plays until they tap the seal.
- **Particles**: `embers`, `petals`, `snow`, `fireflies` or `lanterns`.
- **Extra CSS**: `css: '.story .st-h2 { letter-spacing: .02em }'` applies only to that couple's page.

## Privacy

Pages are sent with `noindex` and use a generic tab title. Links include the random tail. Anyone who has the link can open the page, so tell the couple to share it carefully. Photos are served from `public/`, so don't put anything in a story that they wouldn't want someone with the link to see.

## The examples

`saraa-temuulen` (proposal, ring), `anu-bold` (anniversary, heart, constellation) and `emma-leo` (English, rose) are shown in the Түүх сайт section of the home page. Their pictures are painted by `npm run story:samples`, so there are no real people or stock photos.
