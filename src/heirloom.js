/* HEIRLOOM — "our night sky". A constellation where each star is a memory (up to 20),
   "Open when…" letters (up to 5), voice note, chapters, a final long letter, countdown, PIN. */
(() => {
const H = window.HAIRT;
const seeded = n => { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
/* Stars lie along a widening spiral: first memory near the centre, newest at the edge. */
H.starPos = (n) => { const r = seeded(97 + n); return Array.from({ length: n }, (_, i) => {
  const f = n > 1 ? i / (n - 1) : 0, a = 1.1 + i * (n > 12 ? .78 : .95), rad = 6 + f * 37;
  return [50 + Math.cos(a) * rad + (r() - .5) * 5, 50 + Math.sin(a) * rad * .92 + (r() - .5) * 5]; }); };
H.T.heirloom = {
  limit: 12000, photos: 20, letters: 5,
  css: `
/* VOICE quiet, ceremonial. IDEA a star chart of a shared life. PICTURE the drawn constellation, each star a memory.
   COLOUR indigo #14123A, star white #F5F3FF, rose-gold #E8A39B. TYPE Spectral throughout. */
.app{background:#14123A;color:#F5F3FF;font-family:'Spectral',Georgia,serif;font-weight:300;--focus:#E8A39B;color-scheme:dark}
.wrap{max-width:680px;margin:0 auto;padding:34px 20px 90px}
.top{text-align:center}
.top p{margin:0;font-size:16px;color:#E8A39B}
.top h1{margin:6px 0 0;font-weight:400;font-size:clamp(36px,11cqw,54px);line-height:1.05;text-wrap:balance}
.sky{position:relative;margin:8px -10px 0}
.sky svg{display:block;width:100%;height:auto;overflow:visible}
.bg circle{fill:#F5F3FF}
.line{fill:none;stroke:#E8A39B;stroke-width:.35;stroke-opacity:.7;stroke-linejoin:round}
.st{cursor:pointer;outline:none}
.st .hit{fill:transparent}
.st .glow{fill:#F5F3FF;opacity:.16;transition:opacity .2s}
.st .core{fill:#F5F3FF}
.st:hover .glow,.st:focus-visible .glow{opacity:.45}
.st:focus-visible .ring{stroke:#E8A39B;stroke-width:.5;fill:none;opacity:1}
.st .ring{opacity:0}
.st.seen .core{fill:#E8A39B}
.hint{text-align:center;margin:4px 0 0;font-size:16px;color:#cfcbe9}
.drawn .line{stroke-dasharray:1;stroke-dashoffset:1;animation:draw 3.2s .5s cubic-bezier(.4,0,.2,1) forwards}
.drawn .st{opacity:0;animation:twinkle .7s ease-out forwards;animation-delay:calc(.35s + var(--i) * .16s)}
.drawn .hint{opacity:0;animation:fade .8s 3.4s forwards}
@keyframes draw{to{stroke-dashoffset:0}}@keyframes twinkle{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.25)}100%{opacity:1;transform:none}}
@keyframes fade{to{opacity:1}}
.st{transform-box:fill-box;transform-origin:center}
section{padding:40px 0 4px}
h2{margin:0 0 16px;font-weight:400;font-size:clamp(28px,8cqw,36px);line-height:1.1;color:#F5F3FF}
p{font-size:17.5px;line-height:1.7;margin:0 0 1em}
.voice{--vbg:#E8A39B;--vring:#14123A;--vicon:#14123A;color:#F5F3FF}
.ow{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:14px}
.ow button{position:relative;min-height:110px;padding:18px 16px 16px;text-align:left;border:1px solid rgba(232,163,155,.6);border-radius:6px;background:linear-gradient(160deg,rgba(232,163,155,.12),rgba(232,163,155,0) 60%);font-size:18px;line-height:1.3;color:#F5F3FF}
.ow button::before{content:"";display:block;width:34px;height:22px;margin-bottom:12px;border:1px solid #E8A39B;border-radius:2px;background:linear-gradient(to bottom right,transparent 49%,#E8A39B 50%,transparent 52%),linear-gradient(to bottom left,transparent 49%,#E8A39B 50%,transparent 52%);background-size:100% 70%;background-repeat:no-repeat}
.ow button.read{border-style:dashed}
.ch h3{margin:28px 0 10px;font-weight:400;font-size:24px;color:#E8A39B}
.final{margin-top:20px;padding:34px 24px;border-radius:6px;background:#F5F3FF;color:#24203f}
.final h2{color:#24203f}
.final .sig{font-style:italic;font-size:26px;text-align:right;margin-top:24px;color:#9b5a52}
@container (min-width:560px){.final{padding:52px 56px}}
.gate{background:#14123A;color:#F5F3FF}.gate .gate-btn{background:#E8A39B;color:#14123A}
.gate .pin input{border:1px solid #E8A39B;background:#1d1a4d;color:#F5F3FF}.gate-t{margin:0;font-weight:400;font-size:30px}.gate-k{margin:0;color:#E8A39B}.gate-sub{margin:0}
.gate .cd b{font-weight:400}.pin-msg{color:#ffd0c8}
.sheet-panel{background:#1d1a4d;color:#F5F3FF;border:1px solid rgba(232,163,155,.4);border-bottom:0}
.sheet-panel h2{margin-top:4px}.big figcaption{font-size:19px}.big .when{color:#E8A39B;font-size:15px;margin:4px 0 0}
`,
  mount(app, d, c) {
    const P = d.photos || [], M = (d.stars || []).slice(0, 20), pos = H.starPos(M.length);
    const rnd = seeded(5);
    const bg = Array.from({ length: 90 }, () => `<circle cx="${(rnd() * 110 - 5).toFixed(1)}" cy="${(rnd() * 100).toFixed(1)}" r="${(rnd() * .28 + .08).toFixed(2)}" opacity="${(.25 + rnd() * .6).toFixed(2)}"/>`).join('');
    const line = pos.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const stars = M.map((m, i) => { const [x, y] = pos[i], big = 1 + (i % 3 === 0 ? .5 : 0);
      return `<g class="st" style="--i:${i}" tabindex="0" role="button" data-i="${i}" aria-label="${H.esc(m.caption || c.t.photo + ' ' + (i + 1))}">
        <circle class="hit" cx="${x}" cy="${y}" r="6"/><circle class="glow" cx="${x}" cy="${y}" r="${2.6 * big}"/><circle class="ring" cx="${x}" cy="${y}" r="3.4"/><circle class="core" cx="${x}" cy="${y}" r="${.9 * big}"/></g>`; }).join('');
    const ow = (d.openWhen || []).slice(0, 5);
    app.innerHTML = `<div class="wrap ${c.intro ? 'drawn' : ''}">
      <header class="top"><p>${H.esc(d.to)}</p><h1>${H.esc(d.title || '')}</h1></header>
      <div class="sky"><svg viewBox="0 0 100 100" role="group" aria-label="${H.esc(c.t.tapStar)}"><g class="bg">${bg}</g><path class="line" pathLength="1" d="${line}"/>${stars}</svg><p class="hint">${H.esc(c.t.tapStar)}</p></div>
      ${d.voice ? `<section class="vs"><div class="vslot"></div></section>` : ''}
      ${(d.chapters || []).length ? `<section class="ch"><h2>${H.esc(d.chaptersTitle || '')}</h2>${d.chapters.map(ch => `<h3>${H.esc(ch.title)}</h3>${H.paras(ch.text)}`).join('')}</section>` : ''}
      ${ow.length ? `<section><h2>${H.esc(c.t.openWhen)}</h2><div class="ow">${ow.map((l, i) => `<button type="button" data-i="${i}">${H.esc(l.title)}</button>`).join('')}</div></section>` : ''}
      ${d.letter ? `<section><article class="final">${d.letterTitle ? `<h2>${H.esc(d.letterTitle)}</h2>` : ''}${H.paras(d.letter)}<p class="sig">${H.esc(d.from)}</p></article></section>` : ''}
    </div>`;
    if (d.voice) app.querySelector('.vslot').append(H.voice(d.voice, d.voiceLabel || c.t.play, c.t));
    const openStar = g => { const m = M[+g.dataset.i], p = P[m.photo] || {}; g.classList.add('seen');
      H.sheet(app, `<figure class="big">${p.src ? `<img src="${H.esc(p.src)}" alt="">` : ''}<figcaption>${H.esc(m.caption || '')}${m.when ? `<p class="when">${H.esc(m.when)}</p>` : ''}</figcaption></figure>`, 'photo', c.t); };
    app.querySelectorAll('.st').forEach(g => { g.onclick = () => openStar(g); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openStar(g); } }; });
    app.querySelectorAll('.ow button').forEach(b => b.onclick = () => { const l = ow[+b.dataset.i]; b.classList.add('read');
      H.sheet(app, `<h2>${H.esc(l.title)}</h2>${H.paras(l.text)}<p style="font-style:italic;text-align:right">${H.esc(d.from)}</p>`, 'ow-sheet', c.t); });
  },
  gateArt: () => { const p = H.starPos(7); return `<svg viewBox="10 10 80 80" width="120" height="120" aria-hidden="true"><path d="${p.map((q, i) => (i ? 'L' : 'M') + q.join(' ')).join(' ')}" fill="none" stroke="#E8A39B" stroke-width=".6"/>${p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="1.6" fill="#F5F3FF"/>`).join('')}</svg>`; }
};
})();
