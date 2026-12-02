import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
for (const [w, h, n] of [[1366, 820, 'desk'], [390, 844, 'mob'], [820, 1000, 'tab']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('pageerror', n, e.message));
  p.on('console', m => m.type() === 'error' && !/ERR_/.test(m.text()) && console.log('console', n, m.text()));
  await p.route(/fonts\./, r => r.abort());
  await p.goto('file:///home/claude/hairt/site/index.html'); await p.waitForTimeout(2500);
  await p.screenshot({ path: `shots/s-${n}-1.png` });
  console.log(n, 'scrollWidth', await p.evaluate(() => document.documentElement.scrollWidth));
  if (n === 'desk') {
    await p.locator('#tabs button').nth(3).click(); await p.waitForTimeout(4500); await p.screenshot({ path: `shots/s-${n}-2.png` });
    await p.locator('#cards').scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.screenshot({ path: `shots/s-${n}-3.png` });
    await p.locator('[name=tpl][value=letter]').check(); await p.fill('#to', 'Anu'); await p.fill('#from', 'Bat'); await p.fill('#msg', 'Hello there.\n\nSee you soon.');
    await p.locator('#copyBtn').scrollIntoViewIfNeeded(); await p.waitForTimeout(800); await p.screenshot({ path: `shots/s-${n}-4.png` });
    await p.locator('#copyBtn').click(); await p.waitForTimeout(300);
    console.log('status:', await p.textContent('#status')); console.log(await p.evaluate(() => navigator.clipboard.readText()));
    await p.locator('[data-lang=mn]').click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: `shots/s-${n}-5.png` });
  }
  if (n === 'mob') { await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(400); await p.screenshot({ path: `shots/s-${n}-2.png` });
    await p.locator('#order').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, 500)); await p.waitForTimeout(400); await p.screenshot({ path: `shots/s-${n}-3.png` }); }
}
await b.close();
