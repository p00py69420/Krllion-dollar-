import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const stub = `window.QRious=function(o){const c=o.element;c.width=c.height=o.size;const g=c.getContext('2d');g.fillStyle=o.background;g.fillRect(0,0,o.size,o.size);g.fillStyle=o.foreground;const n=29,s=o.size/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(((x*7+y*13)^(x*y))%3===0||(x<7&&y<7)||(x>21&&y<7)||(x<7&&y>21))g.fillRect(x*s,y*s,s,s)}`;
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.route(/fonts\./, r => r.abort());
await p.route(/cdnjs/, r => r.fulfill({ contentType: 'application/javascript', body: stub }));
await p.goto('file:///home/claude/hairt/site/qr.html'); await p.waitForTimeout(1200);
await p.screenshot({ path: 'shots/qr-page.png' });
for (const t of ['note', 'letter', 'keepsake', 'heirloom']) {
  await p.locator(`[name=tpl][value=${t}]`).check({ force: true }); await p.fill('#pin', t === 'keepsake' || t === 'heirloom' ? '482913' : '');
  await p.waitForTimeout(500);
  const d = await p.evaluate(() => document.getElementById('card').toDataURL('image/jpeg', .8));
  require('fs').writeFileSync(`shots/card-${t}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
}
await p.locator('#dl').click(); await p.waitForTimeout(2500); console.log('status:', await p.textContent('#status'));
await b.close();
