# Hairt (Хайрт)

Private heartfelt message pages, delivered as a QR card and hosted as Claude artifacts.

| Folder | What it is |
|---|---|
| `src/` | Shared core (countdown, PIN unlock, voice player, sheets) and the four templates: `note`, `letter`, `keepsake`, `heirloom`, plus bilingual sample content |
| `site/` | Storefront and QR card tool: `*.src.html` sources and the assembled `index.html` / `qr.html` |
| `kit/` | The reusable template kit: `templates/*.html` with `{{placeholders}}`, `build.mjs` to fill one order, a sample order. See `kit/README.md`. |
| `demos/` | Built example pages (EN + MN) |
| `media/` | Sample illustrations and tone, and the script that draws them |
| `tools/` | Headless-browser checks (Playwright) |

## Rebuild after editing `src/` or `site/`

```
npm install sharp playwright
node assemble.mjs        # kit/templates/*.html
node make-demos.mjs      # demos/*.html + kit/sample-order
node assemble-site.mjs   # site/index.html (storefront)
node assemble-qr.mjs     # site/qr.html (QR card tool)
```

To fill a customer order, see `kit/README.md`.
