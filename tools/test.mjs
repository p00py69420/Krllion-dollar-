import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const D = '/home/claude/hairt/demos/', S = '/home/claude/hairt/shots/';
const page = async (file, w = 360, h = 740, hash = '') => {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  p.on('console', m => m.type() === 'error' && !/ERR_|fonts/.test(m.text()) && console.log('  console:', file, m.text()));
  p.on('pageerror', e => console.log('  pageerror:', file, e.message));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.goto('file://' + D + file + hash); await p.waitForTimeout(1500); return p;
};
const sh = async (p, n) => p.screenshot({ path: S + n + '.png' });
const q = (p, sel) => p.locator('#hairt').locator(sel);
{ const p = await page('note.html'); await sh(p, 'note-mn'); await p.goto('file://' + D + 'note.html#en'); await p.waitForTimeout(1500); await sh(p, 'note-en'); }
{ const p = await page('letter.html', 360, 740, '#en'); await sh(p, 'letter-1'); await q(p, '.env').click(); await p.waitForTimeout(2600); await sh(p, 'letter-2');
  await q(p,'.app').evaluate(a => a.scrollTop = 600); await p.waitForTimeout(400); await sh(p, 'letter-3'); await q(p, '.print').first().click(); await p.waitForTimeout(500); await sh(p, 'letter-4'); }
{ const p = await page('keepsake.html'); await sh(p, 'keep-1'); await q(p, '.skip').click(); await p.waitForTimeout(300); await sh(p, 'keep-2');
  await q(p, '.cover').click(); await p.waitForTimeout(2000); await sh(p, 'keep-3'); await q(p,'.app').evaluate(a => a.scrollTop = 700); await p.waitForTimeout(400); await sh(p, 'keep-4'); }
{ const p = await page('heirloom.html', 360, 740, '#en'); await sh(p, 'heir-1'); await q(p, 'input').fill('9999'); await q(p, 'button[type=submit]').click(); await p.waitForTimeout(1500);
  console.log('wrong pin msg:', await q(p, '.pin-msg').textContent());
  await q(p, 'input').fill('1234'); await q(p, 'button[type=submit]').click(); await p.waitForTimeout(5000); await sh(p, 'heir-2');
  await q(p, '.st').nth(3).click(); await p.waitForTimeout(600); await sh(p, 'heir-3'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await q(p,'.app').evaluate(a => a.scrollTop = 900); await p.waitForTimeout(400); await sh(p, 'heir-4'); await q(p, '.ow button').first().click(); await p.waitForTimeout(500); await sh(p, 'heir-5'); }
{ const p = await page('heirloom.html', 1280, 800, '#mn'); await q(p, 'input').fill('1234'); await q(p, 'button[type=submit]').click(); await p.waitForTimeout(5200); await sh(p, 'heir-desk'); }
{ const p = await page('letter.html', 1280, 800, '#mn'); await q(p, '.env').click(); await p.waitForTimeout(2600); await sh(p, 'letter-desk'); }
await b.close();
