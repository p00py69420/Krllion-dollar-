/* NOTE — "a note left on the fridge". One screen, up to 500 characters, no photos. */
(() => {
const H = window.HAIRT;
H.T.note = {
  limit: 500,
  css: `
/* VOICE quick and warm. IDEA a note held to a butter-yellow fridge by one red magnet.
   PICTURE the paper itself. COLOUR enamel #F1DE9C, paper #FFFFFF, ballpoint #1F3FA8, magnet #D2423A. TYPE Caveat only. */
.app{background:#F1DE9C linear-gradient(90deg,rgba(255,255,255,.28),rgba(255,255,255,0) 18%,rgba(0,0,0,0) 82%,rgba(120,90,20,.10));color:#1F3FA8;font-family:'Caveat',cursive;--focus:#1F3FA8}
.fridge{min-height:100%;display:flex;align-items:center;justify-content:center;padding:44px 18px 56px}
.note{position:relative;width:min(100%,460px);background:#fff;padding:46px 28px 30px;transform:rotate(-1.2deg);
  box-shadow:0 1px 0 rgba(0,0,0,.05),0 14px 22px -12px rgba(90,60,0,.35),0 2px 6px rgba(90,60,0,.12);
  border-radius:2px 2px 6px 3px}
.note::after{content:"";position:absolute;left:10%;right:10%;bottom:-6px;height:14px;background:radial-gradient(ellipse at center,rgba(90,60,0,.18),transparent 70%);z-index:-1}
.magnet{position:absolute;top:-16px;left:50%;width:40px;height:40px;margin-left:-20px;border-radius:50%;
  background:radial-gradient(circle at 36% 32%,#ff8a7d 0 18%,#D2423A 45%,#9d2a24 100%);box-shadow:0 6px 8px -3px rgba(80,20,10,.45)}
.to{margin:0 0 10px;font-size:clamp(38px,11cqw,54px);font-weight:700;line-height:1.05}
.msg p{margin:0 0 .5em;font-size:var(--fs,clamp(19px,8.2cqw,30px));line-height:1.22;font-weight:500;overflow-wrap:anywhere}
.note.m .msg p{--fs:clamp(17px,7.2cqw,26px)}.note.s .msg p{--fs:clamp(15px,6.3cqw,23px)}
.sig{margin:18px 0 0;text-align:right;font-size:34px;font-weight:700;line-height:1}
.sig::before{content:"— "}
.note.in{animation:noteIn 1.1s cubic-bezier(.2,.7,.2,1) both}
.note.in .msg,.note.in .sig{animation:inkIn 1.2s .45s ease-out both}
@keyframes noteIn{from{opacity:0;transform:translateY(14px) rotate(-1.2deg)}to{opacity:1;transform:rotate(-1.2deg)}}
@keyframes inkIn{from{opacity:0}to{opacity:1}}
.gate{background:#F1DE9C;color:#1F3FA8}
`,
  mount(app, d, c) {
    const len = (d.message || '').length;
    const size = len > 330 ? 's' : len > 170 ? 'm' : '';
    app.innerHTML = `<div class="fridge"><article class="note ${size} ${c.intro ? 'in' : ''}">
      <span class="magnet" aria-hidden="true"></span>
      <h1 class="to">${H.esc(d.to)},</h1><div class="msg">${H.paras(d.message)}</div>
      <p class="sig">${H.esc(d.from)}</p></article></div>`;
  }
};
})();
