/* Hairt core: shared by every message page and the storefront previews.
   Gates (countdown, PIN), decryption, voice player, sheets, text helpers. */
(() => {
const H = window.HAIRT = window.HAIRT || { T: {} };
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
H.RM = RM;

H.I = {
  en: { tap: 'Tap to open', opensIn: 'Opens in', d: 'days', h: 'hours', m: 'minutes', s: 'seconds',
    opensOn: 'Opens on', skip: 'Skip the wait (example only)', pinTitle: 'This page is locked',
    pinHelp: 'Enter the PIN printed on your card.', pinLabel: 'PIN', open: 'Open',
    wrong: "That PIN doesn't match. Check the card it came with.", checking: 'Opening…',
    close: 'Close', play: 'Play voice note', pause: 'Pause voice note', example: 'Example page with sample content',
    demoPin: 'Example PIN: ', from: 'from', tapStar: 'Tap a star to open a memory', openWhen: 'Open when…',
    view: 'View photo', photo: 'Photo' },
  mn: { tap: 'Нээхийн тулд дарна уу', opensIn: 'Нээгдэх хүртэл', d: 'өдөр', h: 'цаг', m: 'минут', s: 'секунд',
    opensOn: 'Нээгдэх өдөр', skip: 'Хүлээлгүй үзэх (зөвхөн жишээнд)', pinTitle: 'Энэ хуудас түгжээтэй',
    pinHelp: 'Картан дээрх ПИН кодыг оруулна уу.', pinLabel: 'ПИН код', open: 'Нээх',
    wrong: 'ПИН код таарахгүй байна. Хамт ирсэн картаа шалгана уу.', checking: 'Нээж байна…',
    close: 'Хаах', play: 'Дуут зурвас сонсох', pause: 'Түр зогсоох', example: 'Жишээ агуулгатай хуудас',
    demoPin: 'Жишээ ПИН: ', from: '', tapStar: 'Дурсамжаа нээхийн тулд одыг дарна уу', openWhen: 'Нээх үе…',
    view: 'Зургийг томоор харах', photo: 'Зураг' }
};

/* Escape any text before it joins markup. Prefer textContent where possible. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
H.esc = esc;
/* Paragraphs: blank line = new paragraph, single newline = line break. */
H.paras = (text, cls = '') => String(text || '').trim().split(/\n\s*\n/).map(p =>
  `<p${cls ? ` class="${cls}"` : ''}>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
H.initial = name => (String(name || '').trim()[0] || '♥').toUpperCase();

/* Opening date: midnight local time on the given YYYY-MM-DD. */
H.openTime = iso => { if (!iso) return 0; const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
H.fmtDate = (iso, lang) => { const [y, m, d] = String(iso).split('-').map(Number); if (!y) return iso;
  return lang === 'mn' ? `${y} оны ${m}-р сарын ${d}` : `${d} ${['January','February','March','April','May','June','July','August','September','October','November','December'][m - 1]} ${y}`; };

const b64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };

/* Decrypt a sealed bundle: PBKDF2(SHA-256, 200k) -> AES-GCM-256.
   Plaintext = [4-byte JSON length][JSON][binary blobs]; "blob:N" strings become object URLs. */
H.unseal = async (pin, s) => {
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(s.salt), iterations: s.iter, hash: 'SHA-256' },
    km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(s.iv) }, key, b64(s.ct)));
  const n = new DataView(pt.buffer).getUint32(0);
  const j = JSON.parse(new TextDecoder().decode(pt.subarray(4, 4 + n)));
  const base = 4 + n, urls = j.blobs.map(b => URL.createObjectURL(new Blob([pt.subarray(base + b.o, base + b.o + b.l)], { type: b.t })));
  const fix = v => typeof v === 'string' && /^blob:\d+$/.test(v) ? urls[+v.slice(5)] : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)])) : v;
  return fix(j.content);
};

/* Sheet: modal panel inside the shadow root; Escape or Close returns focus. */
H.sheet = (app, html, cls = '', t) => {
  const root = app.getRootNode(), opener = root.activeElement;
  const w = document.createElement('div');
  w.className = 'sheet ' + cls;
  w.innerHTML = `<div class="sheet-back"></div><div class="sheet-panel" role="dialog" aria-modal="true"><button class="sheet-x" type="button">${esc(t.close)}</button><div class="sheet-body">${html}</div></div>`;
  app.after(w);
  const panel = w.querySelector('.sheet-panel');
  const close = () => { w.classList.remove('on'); setTimeout(() => w.remove(), RM() ? 0 : 260); document.removeEventListener('keydown', key, true); opener && opener.focus && opener.focus(); };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...panel.querySelectorAll('button,[href],audio,[tabindex]')]; if (!f.length) return; const a = root.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } } };
  document.addEventListener('keydown', key, true);
  w.querySelector('.sheet-x').onclick = close; w.querySelector('.sheet-back').onclick = close;
  requestAnimationFrame(() => { w.classList.add('on'); w.querySelector('.sheet-x').focus(); });
  return { el: w, close };
};
H.photoSheet = (app, p, t) => H.sheet(app, `<figure class="big"><img src="${esc(p.src)}" alt="${esc(p.caption || t.photo)}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`, 'photo', t);

/* Voice note: one button; audio starts only from a tap. */
H.voice = (src, label, t) => {
  const w = document.createElement('div');
  w.className = 'voice';
  w.innerHTML = `<button type="button" class="voice-b" aria-label="${esc(t.play)}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="vr" cx="24" cy="24" r="21"/><circle class="vp" cx="24" cy="24" r="21" pathLength="100"/><path class="vi-play" d="M19 15 L34 24 L19 33 Z"/><g class="vi-pause"><rect x="17" y="15" width="5" height="18" rx="1.5"/><rect x="26" y="15" width="5" height="18" rx="1.5"/></g></svg></button><span class="voice-l">${esc(label)}</span>`;
  const b = w.querySelector('button'), a = new Audio(); a.preload = 'none'; a.src = src;
  const set = on => { w.classList.toggle('playing', on); b.setAttribute('aria-label', on ? t.pause : t.play); };
  b.onclick = () => { if (a.paused) a.play().then(() => set(true)).catch(() => set(false)); else { a.pause(); set(false); } };
  a.onended = () => { set(false); a.currentTime = 0; w.style.setProperty('--vp', 0); };
  a.ontimeupdate = () => w.style.setProperty('--vp', a.duration ? a.currentTime / a.duration : 0);
  return w;
};

/* Countdown gate: resolves at the opening time, or on Skip in example pages. */
function countdown(app, order, t, T) {
  return new Promise(done => {
    const at = H.openTime(order.openOn);
    app.innerHTML = `<section class="gate gate-wait">${T.gateArt ? T.gateArt(order, t) : ''}<p class="gate-k">${esc(t.opensIn)}</p>
      <div class="cd" aria-hidden="true">${['d', 'h', 'm', 's'].map(k => `<div><b data-k="${k}">0</b><span>${esc(t[k])}</span></div>`).join('')}</div>
      <p class="gate-sub">${esc(t.opensOn)} ${esc(H.fmtDate(order.openOn, order.lang))}</p><p class="sr" aria-live="polite"></p>
      ${order.demo ? `<button type="button" class="gate-btn skip">${esc(t.skip)}</button>` : ''}</section>`;
    const live = app.querySelector('.sr');
    let iv;
    const tick = () => {
      const ms = at - Date.now();
      if (ms <= 0) { clearInterval(iv); done(); return; }
      const v = { d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 };
      app.querySelectorAll('[data-k]').forEach(b => b.textContent = v[b.dataset.k]);
      const msg = `${t.opensIn} ${v.d} ${t.d} ${v.h} ${t.h}`; if (live.textContent !== msg) live.textContent = msg;
    };
    tick(); iv = setInterval(tick, 1000);
    const sk = app.querySelector('.skip'); if (sk) sk.onclick = () => { clearInterval(iv); done(); };
  });
}

/* PIN gate. */
function pinGate(app, order, t, T) {
  return new Promise(done => {
    app.innerHTML = `<section class="gate gate-pin">${T.gateArt ? T.gateArt(order, t) : ''}<h1 class="gate-t">${esc(t.pinTitle)}</h1>
      <form class="pin" autocomplete="off"><label for="pin">${esc(t.pinHelp)}</label>
      <input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="one-time-code" aria-describedby="pin-msg" required>
      <button class="gate-btn" type="submit">${esc(t.open)}</button><p id="pin-msg" class="pin-msg" role="alert"></p>
      ${order.demo && order.demoPin ? `<p class="gate-sub">${esc(t.demoPin + order.demoPin)}</p>` : ''}</form></section>`;
    const f = app.querySelector('form'), inp = f.pin, msg = f.querySelector('.pin-msg'), btn = f.querySelector('button');
    setTimeout(() => inp.focus(), 50);
    f.onsubmit = async e => {
      e.preventDefault(); btn.disabled = true; btn.textContent = t.checking; msg.textContent = '';
      try { const c = await H.unseal(inp.value.trim(), order.sealed); done(c); }
      catch { msg.textContent = t.wrong; inp.value = ''; inp.focus(); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
      btn.disabled = false; btn.textContent = t.open;
    };
  });
}

/* Mount a template into a host element through a shadow root. */
H.mount = (host, order, opts = {}) => {
  const T = H.T[order.template];
  const sh = host.shadowRoot || host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>${H.baseCss}${T.css}</style><div class="app tpl-${order.template}" lang="${order.lang === 'mn' ? 'mn' : 'en'}"></div>`;
  const app = sh.querySelector('.app');
  const t = H.I[order.lang] || H.I.en;
  const ctx = { t, lang: order.lang, order, intro: opts.intro !== false && !RM(), preview: !!opts.preview };
  return { app, t, ctx, T, show: data => { app.innerHTML = ''; app.scrollTop = 0; T.mount(app, data, ctx); } };
};

/* Standalone page boot: countdown, then PIN, then the message. */
H.boot = async (host, order) => {
  const m = H.mount(host, order);
  if (order.openOn && H.openTime(order.openOn) > Date.now()) await countdown(m.app, order, m.t, m.T);
  const data = order.sealed ? await pinGate(m.app, order, m.t, m.T) : order.content;
  m.show(data);
};

H.baseCss = `
:host{all:initial;display:block;height:100%;-webkit-text-size-adjust:100%}
*,*::before,*::after{box-sizing:border-box;min-width:0}
.app{height:100%;overflow-y:auto;overflow-x:hidden;container-type:inline-size;-webkit-overflow-scrolling:touch;scroll-behavior:smooth}
button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
button,input,[tabindex]{outline-offset:3px}
:focus-visible{outline:3px solid var(--focus,#1F3FA8);outline-offset:3px}
img{display:block;max-width:100%}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.gate{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 22px;gap:14px}
.cd{display:flex;gap:10px;justify-content:center}
.cd div{display:flex;flex-direction:column;align-items:center;min-width:62px}
.cd b{font-size:clamp(30px,10cqw,44px);line-height:1.05;font-variant-numeric:tabular-nums}
.cd span{font-size:13px;opacity:.8}
.gate-btn{min-height:48px;padding:0 24px;border-radius:999px;border:0;font-size:16px}
.skip{background:transparent!important;color:inherit!important;text-decoration:underline;text-underline-offset:3px;min-height:44px}
.pin{display:flex;flex-direction:column;align-items:center;gap:12px;width:min(100%,320px)}
.pin label{font-size:16px}
.pin input{width:100%;height:56px;font:600 26px/1 ui-monospace,Menlo,monospace;letter-spacing:.45em;text-align:center;border-radius:12px;padding:0 0 0 .45em}
.pin .gate-btn{width:100%}
.pin-msg{min-height:1.4em;margin:0;font-size:15px;max-width:30ch}
.shake{animation:shake .4s}
@keyframes shake{25%{transform:translateX(-8px)}50%{transform:translateX(7px)}75%{transform:translateX(-4px)}}
.sheet{position:fixed;inset:0;z-index:20;display:flex;align-items:flex-end;justify-content:center}
.sheet-back{position:absolute;inset:0;background:rgba(10,8,20,.55);opacity:0;transition:opacity .25s}
.sheet-panel{position:relative;width:min(100%,640px);max-height:92%;overflow:auto;border-radius:18px 18px 0 0;padding:16px 20px 28px;transform:translateY(100%);transition:transform .26s cubic-bezier(.2,.8,.2,1)}
.sheet.on .sheet-back{opacity:1}.sheet.on .sheet-panel{transform:none}
.sheet-x{display:block;margin:0 0 8px auto;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid currentColor;background:transparent;font-size:15px}
.big{margin:0}.big img{width:100%;border-radius:4px}.big figcaption{margin-top:12px;font-size:17px;line-height:1.5}
.voice{display:flex;align-items:center;gap:14px}
.voice-b{width:60px;height:60px;padding:0;border:0;border-radius:50%;background:transparent;flex:none}
.voice-b svg{width:100%;height:100%;display:block}
.vr{fill:var(--vbg,currentColor)}
.vp{fill:none;stroke:var(--vring,#fff);stroke-width:3;stroke-dasharray:calc(var(--vp,0)*100) 100;transform:rotate(-90deg);transform-origin:center;transition:stroke-dasharray .25s linear}
.vi-play,.vi-pause{fill:var(--vicon,#fff)}.vi-pause{display:none}.playing .vi-play{display:none}.playing .vi-pause{display:inline}
.voice-l{font-size:16px;line-height:1.35}
.demo-tag{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);margin:0;z-index:15;font:500 12px/1 system-ui,sans-serif;padding:7px 12px;border-radius:999px;background:rgba(0,0,0,.62);color:#fff;white-space:nowrap;pointer-events:none}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;transition-duration:1ms!important;scroll-behavior:auto!important}}
`;
})();
