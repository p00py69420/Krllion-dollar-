// End-to-end checks through the same APIs the pages call.
// Usage: E2E_BASE=https://<deployment> [E2E_BYPASS=<vercel protection bypass>] node tests/e2e.mjs
// Creates test drafts and one test order (name "TEST e2e"); reject or ignore them in /admin.
// E2E_CONFIRM=1: after "I've transferred", waits up to 5 min for someone to confirm the order in /admin/payments,
// then checks the order page shows the QR (the full payment flow).
const B = (process.env.E2E_BASE || 'http://localhost:3000').replace(/\/$/, '');
const BYPASS = process.env.E2E_BYPASS ? { 'x-vercel-protection-bypass': process.env.E2E_BYPASS } : {};
const _fetch = globalThis.fetch;
globalThis.fetch = (u, o = {}) => _fetch(u, String(u).startsWith(B) ? { ...o, headers: { ...BYPASS, ...(o.headers || {}) } } : o);
const out = [];
const ok = (name, cond, extra = '') => out.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const j = async (path, { method = 'GET', body, key } = {}) => {
  const r = await fetch(B + path, { method, redirect: 'manual', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { 'x-edit-key': key } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data = {}; try { data = JSON.parse(text); } catch {}
  return { s: r.status, data, text, h: r.headers };
};
try {
  // 1. pages
  const pages = [['/', 'Дурсгал + захидал'], ['/stories', 'Үнэ'], ['/s/saraa-temuulen', 'Сараа'], ['/s/anu-bold', 'Ану'], ['/s/emma-leo', 'Emma'], ['/find', 'Захиалгаа олох'], ['/credits', 'Credits'], ['/admin', 'Admin'], ['/admin/setup', 'Admin password'], ['/admin/production', ''], ['/admin/keepsakes', ''], ['/admin/settings', ''], ['/admin/payments', ''], ['/create/00000000-0000-0000-0000-000000000000', '']];
  for (const [p, t] of pages) { const r = await j(p); ok(`page ${p}`, (r.s === 200 && (!t || r.text.includes(t))) || (p.startsWith('/admin/') && [200, 307].includes(r.s)), `status ${r.s}`); }
  const home = await j('/');
  ok('no tier names or "price not set" on the shop', !/Тэмдэглэл|Цэцэрлэг|Heirloom|Garden|Үнэ тохируулагдаагүй/.test(home.text));
  const old = await j('/templates/garden'); ok('old template link redirects to the shop', [307, 308].includes(old.s) && (old.h.get('location') || '').endsWith('/'), `status ${old.s}`);
  const ns = await j('/s/nope-nope'); ok('unknown story is 404', ns.s === 404, `status ${ns.s}`);
  for (const a of ['/assets/table-oak.webp', '/assets/table-walnut.webp', '/assets/flowers/rose-1.webp', '/assets/flowers/peony-1.webp', '/assets/flowers/lily-1.webp', '/assets/flowers/lavender-1.webp', '/assets/flowers/tulip-drawn.webp', '/fonts/keepsake-names.typeface.json', '/robots.txt', '/stories/saraa-temuulen/p01-steppe.webp']) {
    const r = await fetch(B + a); ok(`file ${a}`, r.ok, `status ${r.status}, ${r.headers.get('content-length') ?? '?'} bytes`);
  }
  const bad = await j('/l/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'); ok('invalid letter link message', bad.s === 200 && bad.text.includes("doesn't open a letter") || bad.text.includes('doesn&#x27;t open a letter'), `status ${bad.s}`);
  ok('letter pages: no-referrer + noindex headers', bad.h.get('referrer-policy') === 'no-referrer' && /noindex/.test(bad.h.get('x-robots-tag') || ''), `${bad.h.get('referrer-policy')} / ${bad.h.get('x-robots-tag')}`);

  // 2. draft
  const d = await j('/api/drafts', { method: 'POST', body: { mode: 'example', lang: 'mn' } });
  ok('start draft from example', d.s === 200 && d.data.id && d.data.key, `status ${d.s}`);
  ok('old "template" field still accepted', (await j('/api/drafts', { method: 'POST', body: { template: 'note', mode: 'blank', lang: 'en' } })).s === 200);
  const { id, key } = d.data;
  ok('draft needs its key', (await j(`/api/drafts/${id}`)).s === 404 && (await j(`/api/drafts/${id}`, { key: 'x'.repeat(43) })).s === 404);
  const g = await j(`/api/drafts/${id}`, { key });
  ok('load draft', g.s === 200 && g.data.draft?.content?.recipient, `recipient "${g.data.draft?.content?.recipient}", moments ${g.data.draft?.content?.moments?.length}`);
  const content = { ...g.data.draft.content, recipient: 'Номин', signature: 'Сансар', light: 'candle', table: 'walnut', moments: [...g.data.draft.content.moments, { id: 'evil', title: 'x', text: 'y', date: '', photo: { path: 'drafts/someone-else/x.jpg', x: 50, y: 50, zoom: 1 }, place: null, song: 'https://evil.example/x' }] };
  const put = await j(`/api/drafts/${id}`, { method: 'PUT', key, body: { content } });
  const g2 = await j(`/api/drafts/${id}`, { key });
  const last = g2.data.draft.content.moments.at(-1);
  ok('autosave', put.s === 200 && g2.data.draft.content.recipient === 'Номин' && g2.data.draft.content.light === 'candle');
  ok('rejects another draft\'s photo path and non-Spotify/YouTube song', !last.photo && !last.song);

  // 3. photo upload
  const u = await j(`/api/drafts/${id}/upload`, { method: 'POST', key, body: { kind: 'photo', ext: 'jpg' } });
  const jpeg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
  const fd = new FormData(); fd.append('cacheControl', '3600'); fd.append('', new Blob([jpeg], { type: 'image/jpeg' }));
  const up = u.data.signedUrl ? await fetch(u.data.signedUrl, { method: 'PUT', body: fd, headers: { 'x-upsert': 'true' } }) : { status: 0 };
  ok('photo upload to private storage', u.s === 200 && up.status === 200, `url ${u.s}, upload ${up.status}`);
  ok('refuses .exe upload', (await j(`/api/drafts/${id}/upload`, { method: 'POST', key, body: { kind: 'photo', ext: 'exe' } })).s === 400);
  ok('short letter password refused (min 6)', (await j(`/api/drafts/${id}/password`, { method: 'POST', key, body: { password: '12345' } })).s === 400);
  ok('set letter password', (await j(`/api/drafts/${id}/password`, { method: 'POST', key, body: { password: 'test1234' } })).s === 200);
  ok('malformed JSON refused', (await fetch(B + `/api/drafts/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json', 'x-edit-key': key }, body: '{not json' })).status === 400);
  ok('unknown fields refused', (await j(`/api/drafts/${id}`, { method: 'PUT', key, body: { content: {}, status: 'paid' } })).s === 400);

  // 4. keepsake design (step 1) and shop offer
  const prod = g2.data.products?.[0];
  const offer = g2.data.offer || {};
  ok('editor data: shapes, QR link, price from settings', prod && /\/q\/[0-9A-Za-z]{10}$/.test(g2.data.qrUrl) && offer.keepsakePrice > 0, `${g2.data.products?.length} shape(s), price ${offer.keepsakePrice}₮, delivery ${offer.deliveryPrice}₮, ready ${offer.readyOn}, model ${prod?.model_url ?? 'placeholder'}`);
  const long = await j(`/api/drafts/${id}`, { method: 'PUT', key, body: { content: { ...g2.data.draft.content, keepsake: { productId: prod.id, colorId: prod.colors[0]?.id ?? '', names: 'Ө'.repeat(30) } } } });
  const g3 = await j(`/api/drafts/${id}`, { key });
  ok('names line is cut to 24 characters', long.s === 200 && [...(g3.data.draft.content.keepsake?.names ?? '')].length === 24);
  await j(`/api/drafts/${id}`, { method: 'PUT', key, body: { content: { ...g3.data.draft.content, keepsake: { productId: prod.id, colorId: prod.colors.at(-1)?.id ?? '', names: '' } } } });

  // 5. order
  const base = { name: 'TEST e2e (Claude)', email: '', lang: 'mn' };
  ok('order: 7-digit phone refused', (await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '9900000' } })).data.error === 'phone');
  const noNames = await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '99000000', delivery: { method: 'pickup' } } });
  ok('order: empty names refused', noNames.data.error === 'content', (noNames.data.problems || []).join(' | '));
  await j(`/api/drafts/${id}`, { method: 'PUT', key, body: { content: { ...g3.data.draft.content, keepsake: { productId: prod.id, colorId: prod.colors.at(-1)?.id ?? '', names: 'Сансар ♥ Номин ӨҮ' } } } });
  const noAddr = await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '99000000', delivery: { method: 'delivery', address: '', district: 'Хан-Уул', khoroo: 3, phone: '99000000' } } });
  ok('order: delivery without address refused', noAddr.data.error === 'keepsake_delivery', noAddr.data.error);
  if (offer.digitalPrice == null) ok('order: digital-only refused while it is switched off', (await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '99000000', kind: 'digital' } })).data.error === 'not_for_sale');
  const o = await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '99000000', delivery: { method: 'delivery', address: 'TEST address', district: 'Хан-Уул', khoroo: 3, phone: '99000000' } } });
  ok('order keepsake + letter with delivery', o.s === 200 && /^HT-[2-9A-HJ-NP-Z]{5}$/.test(o.data.code), `${o.data.code}`);
  const { secret, code, paymentCode: pc } = o.data;
  ok('order has a 6-digit payment code', /^[1-9]\d{5}$/.test(pc || ''), pc);
  const st0 = await j(`/api/orders/${secret}/status`);
  ok('status endpoint: awaiting_payment', st0.data.status === 'awaiting_payment', JSON.stringify(st0.data));
  const pay = await j(`/o/${secret}?pay=1`);
  ok('payment popup: code + instruction + save warning', pay.text.includes(pc) && pay.text.includes(`Гүйлгээний утга дээр ${pc} гэж бичнэ үү`) && pay.text.includes('Энэ хуудсыг хадгалаарай'));
  ok('status endpoint: bad secret → 404', (await j('/api/orders/nope/status')).s === 404);
  ok('second order for same letter blocked', (await j(`/api/drafts/${id}/order`, { method: 'POST', key, body: { ...base, phone: '99000000' } })).data.error === 'open');
  const op = await j(`/o/${secret}`);
  ok('order page', op.s === 200 && op.text.includes(code), `bank details shown: ${!op.text.includes('Дансны мэдээлэл хараахан') }`);
  ok('order page shows keepsake and ready date', op.text.includes('Сансар ♥ Номин ӨҮ') && op.text.includes('Хан-Уул') && op.text.includes('Бэлэн болох'));
  const baseMnt = offer.keepsakePrice + offer.deliveryPrice;
  const amounts = [...op.text.matchAll(/(\d{1,3}(?:,\d{3})+)₮/g)].map(m => Number(m[1].replace(/,/g, '')));
  ok('amount = settings price + delivery + unique 1–999₮', amounts.some(a => a > baseMnt && a < baseMnt + 1000), `base ${baseMnt}, seen ${[...new Set(amounts)].join(', ')}`);
  const cl = await j(`/api/orders/${secret}/claim`, { method: 'POST', body: { status: 'paid' } });
  const hdr = (await fetch(B + '/')).headers;
  ok('security headers (CSP, Permissions-Policy, HSTS)', /default-src 'self'/.test(hdr.get('content-security-policy') || '') && /camera=\(\)/.test(hdr.get('permissions-policy') || '') && /max-age/.test(hdr.get('strict-transport-security') || ''));
  ok('"I\'ve transferred" → checking (client cannot set paid)', cl.data.status === 'payment_claimed', JSON.stringify(cl.data));
  ok('status endpoint: payment_claimed after claim', (await j(`/api/orders/${secret}/status`)).data.status === 'payment_claimed');
  const sid = k.data.qrUrl.split('/q/')[1];
  const q = await j(`/q/${sid}`);
  ok('printed QR link before payment says "not open yet"', q.s === 200 && q.text.includes('удахгүй нээгдэнэ'), `status ${q.s}`);

  // 6. find
  ok('find: wrong phone → not found', (await j('/api/find', { method: 'POST', body: { phone: '99000001', code } })).s === 404);
  const f = await j('/api/find', { method: 'POST', body: { phone: '99000000', code: code.toLowerCase() } });
  ok('find: right phone + code → new order link', f.s === 200 && f.data.secret);
  ok('find: old order link stops working', !(await j(`/o/${secret}`)).text.includes(code));
  const f2 = await j('/api/find', { method: 'POST', body: { phone: '99000000', code: pc.slice(0, 3) + ' ' + pc.slice(3) } });
  ok('find: phone + 6-digit payment code (with a space) works', f2.s === 200 && f2.data.code === code);
  const latest = f2.data.secret;
  let limited = false; for (let i = 0; i < 5; i++) if ((await j('/api/find', { method: 'POST', body: { phone: '99000002', code } })).s === 429) { limited = true; break; }
  ok('find: rate limit (5 tries / 15 min)', limited);

  // 7. letter endpoints with bad tokens
  ok('unlock with bad link refused', (await j('/api/l/unlock', { method: 'POST', body: { token: 'A'.repeat(43), password: 'x' } })).s === 401);
  ok('reply with bad link refused', (await j('/api/l/reply', { method: 'POST', body: { token: 'A'.repeat(43), body: 'hi' } })).s === 404);

  // 8. blank draft + upgrade
  const b2 = await j('/api/drafts', { method: 'POST', body: { mode: 'blank', lang: 'en' } });
  const up2 = await j(`/api/drafts/${b2.data.id}/template`, { method: 'POST', key: b2.data.key, body: { slug: 'letter' } });
  ok('blank draft; tier switching is gone', b2.s === 200 && up2.s === 410);
  const empty = await j(`/api/drafts/${b2.data.id}/order`, { method: 'POST', key: b2.data.key, body: { ...base, phone: '99000000', lang: 'en' } });
  ok('empty letter cannot be ordered', empty.data.error === 'content', (empty.data.problems || []).join(' | '));
  out.push(`INFO  test order ${code} / payment code ${pc}, drafts ${id}, ${b2.data.id}`);

  // 9. full flow: owner confirms in admin → the customer's page turns into the QR screen
  if (process.env.E2E_CONFIRM === '1' && latest) {
    console.log(`Waiting for ${pc} (${code}) to be confirmed in /admin/payments …`);
    let st = '';
    for (let i = 0; i < 60 && st !== 'paid'; i++) { st = (await j(`/api/orders/${latest}/status`)).data.status; if (st !== 'paid') await new Promise(r => setTimeout(r, 5000)); }
    ok('owner confirmed → status paid', st === 'paid', st);
    const done = await j(`/o/${latest}`);
    ok('customer page shows "Бэлэн боллоо! 🎉" + QR', done.text.includes('Бэлэн боллоо') && done.text.includes('data:image/png;base64'));
  }
} catch (e) { out.push('CRASH ' + (e.stack || e)); }
console.log(out.join('\n'));
process.exitCode = out.some(l => l.startsWith('FAIL') || l.startsWith('CRASH')) ? 1 : 0;
