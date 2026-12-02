/* KEEPSAKE — "a pressed-flower album". Cover opens on tap; named chapters, up to 10 mounted photos,
   one voice note, opens-on countdown, optional PIN. */
(() => {
const H = window.HAIRT;
/* A pressed sprig: stem, paired leaves, a few five-petal flowers. Deterministic from seed. */
H.sprig = (seed = 1, flowers = 3) => {
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  let o = `<svg viewBox="0 0 120 200" aria-hidden="true" class="sprig"><path d="M60 196 C ${52 + r() * 10} 150, ${44 + r() * 30} 90, ${54 + r() * 12} 22" fill="none" stroke="#5E7D4F" stroke-width="2.2" stroke-linecap="round"/>`;
  for (let i = 0; i < 6; i++) { const y = 170 - i * 24, x = 57 + (r() - .5) * 6, a = 30 + r() * 25;
    o += `<ellipse cx="${x - 13}" cy="${y}" rx="15" ry="5.5" fill="#5E7D4F" opacity="${.75 + r() * .25}" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${x + 13}" cy="${y - 6}" rx="14" ry="5" fill="#6f8f5f" opacity="${.7 + r() * .3}" transform="rotate(${-a} ${x} ${y - 6})"/>`; }
  for (let k = 0; k < flowers; k++) { const cx = 38 + r() * 44, cy = 16 + k * 28 + r() * 10, col = ['#E7B7C1', '#FFF6F2', '#D98A9E'][k % 3];
    for (let p = 0; p < 5; p++) o += `<ellipse cx="${cx}" cy="${cy - 7}" rx="5" ry="8" fill="${col}" stroke="#8E3B52" stroke-opacity=".25" transform="rotate(${p * 72 + r() * 10} ${cx} ${cy})"/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#8E3B52"/>`; }
  return o + '</svg>';
};
H.T.keepsake = {
  limit: 4000, photos: 10,
  css: `
/* VOICE tender, unhurried. IDEA a cloth-bound album with pressed flowers between the pages.
   PICTURE the rose cover with a pressed sprig; inside, photos in corner mounts. COLOUR blush #F3E1E4, rose #8E3B52, leaf #5E7D4F.
   TYPE Cormorant Garamond italic titles, Alegreya Sans text. */
.app{background:#F3E1E4;color:#3d2630;font-family:'Alegreya Sans',system-ui,sans-serif;--focus:#8E3B52}
.cover-wrap{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:36px 20px 60px;gap:18px;perspective:1400px}
.cover{position:relative;width:min(100%,360px);aspect-ratio:.78;border:0;border-radius:4px 12px 12px 4px;padding:0;color:#F3E1E4;
  background:#8E3B52 repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 5px);box-shadow:inset 10px 0 0 rgba(0,0,0,.14),0 22px 36px -16px rgba(80,20,40,.6);
  transform-origin:left center;transition:transform 1.1s cubic-bezier(.45,.05,.2,1),opacity .4s .8s}
.cover .label{position:absolute;left:14%;right:12%;bottom:12%;background:#F6E9EC;color:#8E3B52;padding:16px 12px;border-radius:2px;text-align:center}
.cover .label b{display:block;font:italic 500 clamp(28px,9cqw,40px)/1.05 'Cormorant Garamond',serif}
.cover .label span{display:block;margin-top:6px;font-size:15px}
.cover .sprig{position:absolute;left:30%;top:7%;width:40%;height:52%}
.cover.open{transform:rotateY(-104deg);opacity:0}
.hint{margin:0;font-size:16px;color:#8E3B52}
.album{max-width:680px;margin:0 auto;padding:40px 22px 80px}
.album.in{animation:pageIn .9s .2s ease-out both}@keyframes pageIn{from{opacity:0}to{opacity:1}}
.head{text-align:center;padding:10px 0 26px}
.head .sprig{width:72px;height:120px}
.head h1{margin:6px 0 6px;font:italic 500 clamp(38px,12cqw,56px)/1.05 'Cormorant Garamond',serif;color:#8E3B52;text-wrap:balance}
.head p{margin:0;font-size:17px}
.voice{justify-content:center;margin:22px auto 0;--vbg:#8E3B52;--vring:#F3E1E4;--vicon:#fff;color:#8E3B52}
.ch{padding:34px 0 8px;border-top:1px solid rgba(142,59,82,.25)}
.ch h2{margin:0 0 14px;font:italic 500 clamp(30px,8.5cqw,40px)/1.1 'Cormorant Garamond',serif;color:#8E3B52}
.ch p{margin:0 0 1em;font-size:17.5px;line-height:1.65;max-width:62ch}
.mounts{display:grid;grid-template-columns:minmax(0,1fr);gap:26px;margin:22px 0 26px}
@container (min-width:520px){.mounts{grid-template-columns:repeat(2,minmax(0,1fr))}.mounts .m:only-child{grid-column:1/-1;width:76%;justify-self:center}}
.m{position:relative;margin:0;padding:12px;background:#FBF4F5;border:0;text-align:left;box-shadow:0 1px 0 rgba(142,59,82,.12),0 10px 16px -12px rgba(80,20,40,.4)}
.m img{width:100%;aspect-ratio:4/3;object-fit:cover}
.m::before,.m::after,.m i::before,.m i::after{content:"";position:absolute;width:26px;height:26px;background:#8E3B52;z-index:1}
.m::before{left:6px;top:6px;clip-path:polygon(0 0,100% 0,0 100%)}.m::after{right:6px;top:6px;clip-path:polygon(0 0,100% 0,100% 100%)}
.m i::before{left:6px;bottom:44px;clip-path:polygon(0 0,0 100%,100% 100%)}.m i::after{right:6px;bottom:44px;clip-path:polygon(100% 0,100% 100%,0 100%)}
.m span{display:block;min-height:32px;padding-top:10px;font:italic 500 19px/1.2 'Cormorant Garamond',serif;color:#5b2b3b}
.end{text-align:center;padding:30px 0 0;border-top:1px solid rgba(142,59,82,.25)}
.end p{font-size:17.5px;line-height:1.65;margin:0 auto 12px;max-width:52ch}
.end .sig{font:italic 500 34px/1.1 'Cormorant Garamond',serif;color:#8E3B52;margin-top:16px}
.gate{background:#F3E1E4;color:#8E3B52}.gate .gate-k{margin:0;font:italic 500 26px/1 'Cormorant Garamond',serif}
.gate .cd b{font-family:'Cormorant Garamond',serif;font-weight:600}
.gate .gate-btn{background:#8E3B52;color:#fff}.gate .pin input{border:2px solid #8E3B52;background:#fff;color:#3d2630}
.gate .gate-t{margin:0;font:italic 500 32px/1.1 'Cormorant Garamond',serif}.gate-sub{margin:0}
.gate-art{width:120px;height:150px;border-radius:3px 8px 8px 3px;background:#8E3B52;display:flex;align-items:center;justify-content:center;box-shadow:inset 6px 0 0 rgba(0,0,0,.15)}
.gate-art .sprig{width:60%;height:80%}
.sheet-panel{background:#FBF4F5;color:#3d2630}.big figcaption{font:italic 500 22px/1.3 'Cormorant Garamond',serif;color:#8E3B52}
`,
  mount(app, d, c) {
    const P = d.photos || [];
    const chapters = (d.chapters || []).map((ch, i) => `<section class="ch"><h2>${H.esc(ch.title)}</h2>${H.paras(ch.text)}
      ${(ch.photos || []).length ? `<div class="mounts">${ch.photos.map(n => P[n] ? `<button type="button" class="m" data-i="${n}" aria-label="${H.esc(c.t.view)}${P[n].caption ? ': ' + H.esc(P[n].caption) : ''}"><i></i><img src="${H.esc(P[n].src)}" alt=""><span>${H.esc(P[n].caption || '')}</span></button>` : '').join('')}</div>` : ''}</section>`).join('');
    const album = `<div class="album ${c.intro ? 'in' : ''}"><header class="head">${H.sprig(3, 2)}<h1>${H.esc(d.title || d.to)}</h1><p>${c.lang === 'mn' ? H.esc(d.from) : 'from ' + H.esc(d.from)}</p><div class="vslot"></div></header>
      ${chapters}<footer class="end">${H.paras(d.closing)}<p class="sig">${H.esc(d.from)}</p></footer></div>`;
    const show = () => {
      app.innerHTML = album;
      if (d.voice) app.querySelector('.vslot').append(H.voice(d.voice, d.voiceLabel || c.t.play, c.t));
      app.querySelectorAll('.m').forEach(b => b.onclick = () => H.photoSheet(app, P[+b.dataset.i], c.t));
    };
    if (!c.intro) return show();
    app.innerHTML = `<div class="cover-wrap"><button type="button" class="cover" aria-label="${H.esc(c.t.tap)}">${H.sprig(7, 3)}<span class="label"><b>${H.esc(d.title || d.to)}</b><span>${H.esc(d.to)}</span></span></button><p class="hint">${H.esc(c.t.tap)}</p></div>`;
    const cov = app.querySelector('.cover');
    cov.onclick = () => { cov.classList.add('open'); app.querySelector('.hint').style.visibility = 'hidden'; setTimeout(() => { show(); app.querySelector('h1').setAttribute('tabindex', '-1'); app.querySelector('h1').focus({ preventScroll: true }); }, 1050); };
  },
  gateArt: () => `<div class="gate-art" aria-hidden="true">${H.sprig(7, 2)}</div>`
};
})();
