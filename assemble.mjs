// Dev script: assembles kit/templates/<name>.html from src/. Run after editing src/.
import fs from 'fs';
const R = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
export const FONTS = {
  note: 'family=Caveat:wght@500;700',
  letter: 'family=Caveat:wght@700&family=Lora:ital,wght@0,400;0,600;1,400',
  keepsake: 'family=Alegreya+Sans:wght@400;500&family=Cormorant+Garamond:ital,wght@0,600;1,500',
  heirloom: 'family=Spectral:ital,wght@0,300;0,400;1,300'
};
const GROUND = { note: '#F1DE9C', letter: '#1D4E9E', keepsake: '#F3E1E4', heirloom: '#14123A' };
export const core = () => R('./src/core.js');
export const tpl = n => R(`./src/${n}.js`);
const shell = n => `<!DOCTYPE html>
<!--
  Hairt message page: ${n}.
  Three placeholders below, each written as double-braced NAME, are filled per order by build.mjs (see README.md):
    LANG        en | mn
    PAGE_TITLE  browser tab title, e.g. "For Saraa"
    ORDER_JSON  the order: public fields plus either "content" (no PIN) or "sealed" (PIN, AES-GCM ciphertext)
-->
<html lang="{{LANG}}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="referrer" content="no-referrer">
<title>{{PAGE_TITLE}}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FONTS[n]}&display=swap">
<style>html,body{margin:0;height:100%;background:${GROUND[n]}}#hairt{height:100%}noscript{display:block;padding:24px;font:16px system-ui}</style>
</head>
<body>
<div id="hairt"></div>
<noscript>This message needs JavaScript to open. / Энэ зурвасыг нээхэд JavaScript хэрэгтэй.</noscript>
<script type="application/json" id="hairt-order">{{ORDER_JSON}}</script>
<script>
${core()}
</script>
<script>
${tpl(n)}
</script>
<script>
{
  const raw = JSON.parse(document.getElementById('hairt-order').textContent);
  const host = document.getElementById('hairt');
  /* Example pages carry both languages; real orders carry one. */
  const start = () => {
    let o = raw;
    if (raw.variants) {
      const k = location.hash === '#en' ? 'en' : location.hash === '#mn' ? 'mn' : raw.defaultLang || 'mn';
      o = raw.variants[k]; document.documentElement.lang = k;
      host.replaceWith(Object.assign(document.createElement('div'), { id: 'hairt' }));
    }
    HAIRT.boot(document.getElementById('hairt'), o).catch(e => console.error(e));
    if (raw.variants) {
      const sw = document.createElement('div'); sw.className = 'demo-bar';
      sw.innerHTML = '<span></span><nav><a href="#en" lang="en">English</a><a href="#mn" lang="mn">Монгол</a></nav>';
      sw.querySelector('span').textContent = HAIRT.I[o.lang].example;
      sw.querySelector('[href="#' + (o.lang) + '"]').setAttribute('aria-current', 'true');
      document.querySelector('.demo-bar')?.remove(); document.body.prepend(sw); document.body.classList.add('demo');
    }
  };
  start();
  if (raw.variants) addEventListener('hashchange', start);
}
</script>
<style>.demo #hairt{height:calc(100% - 52px)}
.demo-bar{height:52px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 8px 0 14px;background:#111;color:#fff;font:500 13px/1.2 system-ui,sans-serif}
.demo-bar nav{display:flex;gap:2px;flex:none}.demo-bar a{display:flex;align-items:center;min-height:44px;padding:0 10px;border-radius:8px;color:#fff;text-decoration:none}
.demo-bar a[aria-current]{background:#fff;color:#111}.demo-bar a:focus-visible{outline:3px solid #fff;outline-offset:-3px}</style>
</body>
</html>
`;
if (process.argv[1] && process.argv[1].endsWith('assemble.mjs')) {
  for (const n of Object.keys(FONTS)) fs.writeFileSync(new URL(`./kit/templates/${n}.html`, import.meta.url), shell(n));
  console.log('templates written');
}
