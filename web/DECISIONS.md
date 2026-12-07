# Visual quality pass — decisions

Answered by Sanchir on 2026-12-07. Follow these; change them only when Sanchir does.

## Direction
- **Feeling:** classic romantic and cozy vintage, **split by template**:
  - Note (Тэмдэглэл) and Letter (Захидал): classic romantic (wax, roses, serif, warm gold).
  - Garden (Цэцэрлэг) and Heirloom (Өв): cozy vintage (wood, candle warmth, film grain).
- **Scene build:** mix: real 3D flowers (three.js / React Three Fiber) on a photo table texture.
- **Customer:** mixed ages. **Phone-first.**

## Scene
- **Flowers:** rose, peony, tulip, lavender. (Lily and wild steppe flowers are dropped.)
- **Camera:** the **sender chooses** top-down flat-lay or angled (~45°) in the editor.
- **Motion:** rich: the opening, plus moving light, petals, butterflies and gentle camera drift.
- **Tables:** day = pale oak; candlelight = dark walnut.

## Assets
- **Budget:** $0. Paid models only as a shortlist for Sanchir to buy, never bought or downloaded by Claude.
- **AI models:** yes, Meshy community (CC0) and models Sanchir generates in his Meshy account.
- **Meshy plan:** free. Models Sanchir generates are **CC BY 4.0**: credit "Model created with Meshy, CC BY 4.0" on /credits for each one.
- **Licenses:** CC0 and CC-BY (CC-BY authors named in credits). Pexels and Unsplash allowed.
- Never: NC, ND (if modified), editorial-only, unknown license, anything from 2-luv.com.

## Өв (Heirloom) candle
- **Pillar** candle, **3D shader flame**, **lights the scene** (warm flicker on letter and flowers), **no interaction**.
- Reduced motion: still lit candle, no flicker.

## Light and dark mode
- **Default:** follow the phone/system setting; header toggle Light / Dark / System, saved, no flash on load.
- **Dark tokens:** warm near-black background `#1A1517`, accent stays `#ff385c`; all text AA in both modes.
- **Letter scene:** not affected by site dark mode; only the sender's Day/Candlelight choice controls it.

## Specifics
- Letter text on phones: **17px**. Opening animation: **~3 s**.
- Letter page weight on mobile: **≤ 5 MB**.
- Credits: **only the /credits page** (linked from the shop footer), not inside letters.
