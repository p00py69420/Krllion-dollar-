/* LETTER — "an airmail letter". Envelope opens on tap, letter unfolds. Up to 1,500 characters, 3 photos, 2 paper colours. */
(() => {
const H = window.HAIRT;
const STRIPE = 'repeating-linear-gradient(-45deg,#C8102E 0 12px,#fff 12px 18px,#1D4E9E 18px 30px,#fff 30px 36px)';
H.T.letter = {
  limit: 1500, photos: 3,
  papers: { ivory: '#FBF6EA', sky: '#E8F0FB' },
  css: `
/* VOICE tender, a little old-fashioned. IDEA an airmail envelope arriving on a blue desk blotter.
   PICTURE envelope, then the unfolded letter. COLOUR blotter #1D4E9E, stripe #C8102E/#1D4E9E, paper ivory or sky. TYPE Lora body, Caveat for handwriting. */
.app{background:#1D4E9E radial-gradient(120% 80% at 50% 0%,#2a5fb3,#1D4E9E 60%,#173f80);color:#1d2433;font-family:'Lora',Georgia,serif;--focus:#C8102E}
.desk{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:36px 16px 60px;gap:18px}
.env{position:relative;width:min(100%,420px);aspect-ratio:1.55;border:0;padding:0;background:transparent;perspective:900px;transition:transform .5s cubic-bezier(.4,0,.2,1),opacity .45s}
.env-body{position:absolute;inset:0;padding:9px;background:${STRIPE};border-radius:4px;box-shadow:0 18px 30px -14px rgba(0,0,0,.55)}
.env-in{position:absolute;inset:9px;background:#FBF6EA;border-radius:2px;display:flex;flex-direction:column;justify-content:flex-end;padding:0 0 12% 14%;text-align:left}
.env-to{font-family:'Caveat',cursive;font-size:clamp(34px,10cqw,46px);font-weight:700;color:#1F3FA8;line-height:1;transform:rotate(-2deg)}
.env-via{font:600 13px/1.2 'Lora',serif;color:#1D4E9E;margin-top:8px;letter-spacing:.02em}
.flap{position:absolute;left:9px;right:9px;top:9px;height:56%;background:#F3ECDB;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .55s cubic-bezier(.4,0,.2,1);z-index:2;filter:drop-shadow(0 2px 2px rgba(0,0,0,.12))}
.stamp{position:absolute;top:18px;right:18px;z-index:3;width:23%;aspect-ratio:.82;background:#fff;padding:5px;
  -webkit-mask:radial-gradient(circle 4px at 4px 4px,transparent 98%,#000) -4px -4px/9px 9px;mask:radial-gradient(circle 4px at 4px 4px,transparent 98%,#000) -4px -4px/9px 9px}
.stamp b{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:#C8102E;color:#fff;font:700 clamp(26px,8cqw,40px)/1 'Lora',serif}
.post{position:absolute;top:30px;right:24%;z-index:4;width:22%;aspect-ratio:1;border:2px solid rgba(29,78,158,.55);border-radius:50%;display:flex;align-items:center;justify-content:center;transform:rotate(-14deg);color:rgba(29,78,158,.7);font:600 10px/1.1 'Lora',serif;text-align:center}
.hint{color:#fff;font-size:16px;margin:0;display:flex;align-items:center;gap:8px}
.env.opening .flap{transform:rotateX(180deg)}
.env.gone{transform:translateY(60px) scale(.9);opacity:0}
.letter{width:min(100%,600px);padding:9px;background:${STRIPE};border-radius:3px;box-shadow:0 24px 40px -18px rgba(0,0,0,.6)}
.paper{position:relative;background:var(--paper);padding:34px 24px 36px}
@container (min-width:560px){.paper{padding:52px 56px 54px}}
.letter.unfold{animation:unfold 1s cubic-bezier(.2,.75,.25,1) both;transform-origin:50% 0}
.letter.unfold .paper::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(transparent 32.8%,rgba(0,0,0,.09) 33.3%,transparent 34%,transparent 65.8%,rgba(0,0,0,.09) 66.3%,transparent 67%);animation:crease 1.6s ease-out both}
@keyframes unfold{0%{opacity:0;transform:perspective(1100px) translateY(40px) rotateX(-70deg) scaleY(.34)}55%{opacity:1}100%{transform:none}}
@keyframes crease{0%,60%{opacity:1}100%{opacity:.35}}
.place{margin:0 0 26px;font-size:14px;color:#55607a;text-align:right;font-style:italic}
.dear{font-family:'Caveat',cursive;font-size:38px;font-weight:700;color:#1F3FA8;margin:0 0 14px;line-height:1}
.body p{margin:0 0 1.05em;font-size:17px;line-height:1.75;overflow-wrap:anywhere}
.print{display:block;width:78%;margin:8px auto 26px;padding:9px 9px 0;background:#fff;border:0;box-shadow:0 8px 16px -8px rgba(0,0,0,.45);transform:rotate(var(--r,-2deg));text-align:center}
.print:nth-of-type(even){--r:2.4deg}
.print img{width:100%;aspect-ratio:4/3;object-fit:cover}
.print span{display:block;font-family:'Caveat',cursive;font-size:22px;color:#1F3FA8;padding:6px 4px 8px;line-height:1.1}
@container (min-width:560px){.print{width:46%;float:right;margin:6px -18px 16px 22px}.print.l{float:left;margin:6px 22px 16px -18px}}
.sign{clear:both;margin:30px 0 0;text-align:right;font-family:'Caveat',cursive;font-size:40px;font-weight:700;color:#1F3FA8;line-height:1}
.gate{background:#1D4E9E;color:#fff}.gate .gate-btn{background:#fff;color:#1D4E9E}.gate .pin input{border:2px solid #fff;background:#173f80;color:#fff}
.sheet-panel{background:#FBF6EA;color:#1d2433}.big figcaption{font-family:'Caveat',cursive;font-size:24px;color:#1F3FA8}
`,
  mount(app, d, c) {
    const paper = H.T.letter.papers[d.paper] || H.T.letter.papers.ivory;
    const paras = String(d.message || '').trim().split(/\n\s*\n/);
    const ph = (d.photos || []).slice(0, 3);
    /* tuck photos between paragraphs, spread through the letter */
    const slots = ph.map((_, i) => Math.min(paras.length - 1, Math.round((i + .6) * paras.length / (ph.length + .4))));
    let body = '';
    paras.forEach((p, i) => {
      ph.forEach((x, k) => { if (slots[k] === i) body += `<button type="button" class="print ${k % 2 ? 'l' : ''}" data-i="${k}" aria-label="${H.esc(c.t.view)}${x.caption ? ': ' + H.esc(x.caption) : ''}"><img src="${H.esc(x.src)}" alt=""><span>${H.esc(x.caption || '')}</span></button>`; });
      body += H.paras(p);
    });
    const letter = `<article class="letter" style="--paper:${paper}"><div class="paper">
      ${d.place ? `<p class="place">${H.esc(d.place)}</p>` : ''}<p class="dear">${H.esc(d.to)},</p>
      <div class="body">${body}</div><p class="sign">${H.esc(d.from)}</p></div></article>`;
    app.innerHTML = `<div class="desk"></div>`;
    const desk = app.firstChild;
    const showLetter = anim => {
      desk.innerHTML = letter; desk.style.justifyContent = 'flex-start';
      const L = desk.firstChild; if (anim) L.classList.add('unfold');
      L.querySelectorAll('.print').forEach(b => b.onclick = () => H.photoSheet(app, ph[+b.dataset.i], c.t));
      if (anim) L.querySelector('.dear').setAttribute('tabindex', '-1'), L.querySelector('.dear').focus({ preventScroll: true });
    };
    if (!c.intro && c.preview !== 'closed') return showLetter(false);
    desk.innerHTML = `<button type="button" class="env" aria-label="${H.esc(c.t.tap)}">
      <span class="env-body"><span class="env-in"><span class="env-to">${H.esc(d.to)}</span><span class="env-via">Par avion · By air mail</span></span></span>
      <span class="flap"></span><span class="stamp" aria-hidden="true"><b>${H.esc(H.initial(d.to))}</b></span>
      <span class="post" aria-hidden="true">${H.esc(d.postmark || 'Ulaanbaatar')}</span></button><p class="hint">${H.esc(c.t.tap)}</p>`;
    const env = desk.querySelector('.env');
    env.onclick = () => {
      if (H.RM()) return showLetter(false);
      env.classList.add('opening'); desk.querySelector('.hint').style.visibility = 'hidden';
      setTimeout(() => env.classList.add('gone'), 520);
      setTimeout(() => showLetter(true), 950);
    };
  },
  gateArt: (o) => `<div aria-hidden="true" style="font:700 44px/1 'Caveat',cursive;color:#fff">${H.esc(o.to || '')}</div>`
};
})();
