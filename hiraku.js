'use strict';
// 自分がアガった時に、手をひらく（五等・ザン・DUO の3つのページが読む）。立っている手を倒し、和了牌の縁に一度だけ灯りを映す。約0.76秒
//   呼ぶのは2か所：局が終わって声を出した時の hajime と、手牌を描き直した時の nao。待ち時間・受け付け・点の出し方には触らない
//   出すのは、終わった局で、自分1人がアガった時だけ（手詰まり・流し役満・二人のロン・相手のアガりでは何もしない）。点の大きさでは変えない
//   灯りを映すのは、ツモは別に置いた1枚、ロンは河のその1枚。河に無い時（カンした牌など）は、手だけ倒す
window.HIRAKU = (() => {
  const TAOSU = [48, 400], AKARI = [200, 560], OWARI = 760;
  let ima = null, raf = 0;   // ima＝{ k:どの局か, t0:始まり, sumi:動き終えた }
  // 絵の場所はページごとに違うので、外の css でなく、ここからページに入れる
  const CSS = `
html.pai #hand .tilebtn.hk > .t { position: relative; --zk: calc(1.404 - .16025 * var(--hs)); --zv: calc(1.404 - .2415 * var(--hs)); --zy: calc(.26267 - .42267 * var(--hs)); --tai: url("pai_men.png"); height: calc(var(--w) * (1.56 - .226666667 * var(--hs))); margin-bottom: calc(var(--w) * .226666667 * var(--hs)); transform: translateY(var(--hy)); }
html.pai #hand .tilebtn.hk.hkn > .t { --tai: url("pai_ne.png"); }
.hkf { position: absolute; left: 0; z-index: 1; width: 100%; overflow: hidden; pointer-events: none; }
.hkf.oku { top: 0; height: calc(17% * max(0, 1 - var(--hs) * 1.95)); border-radius: 4px 4px 0 0; background: url("pai_te.png") top center / 100% 588.235% no-repeat; }
.hkf.mae { bottom: 0; height: calc(24% * max(0, var(--hs) * 1.86 - .86)); border-radius: 0 0 3px 3px; background: url("pai_ne.png") bottom center / 100% 416.6667% no-repeat; }
#hand .t.hkt { position: relative; }
.hkg { position: absolute; inset: 0; z-index: 2; box-sizing: border-box; overflow: hidden; border-radius: 3px; pointer-events: none; box-shadow: inset 0 0 0 2px #edac50, inset 0 0 0 3px #fff9d4; }
.hkg::after { content: ''; position: absolute; top: 0; left: 3%; right: 3%; height: 3px; background: linear-gradient(100deg, transparent 3%, #fffde3 45%, #fff 53%, transparent 85%) var(--hw) 50% / 90% 100% no-repeat; }
.hkg:not(.ron):not(.shizu)::before { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 16%; background: linear-gradient(107deg, #f9c16d55, #ffe9ad 38%, #fffbd7 50%, #ffdd92 62%, #e49a3850) var(--hw) 0 / 90% 100% no-repeat; }
.hkg.ron { box-shadow: inset 0 0 0 1.35px #f5b660, inset 0 0 0 2px #fff7d1; }
.hkg.shizu { box-shadow: inset 0 0 0 1.5px #eeb463, inset 0 0 0 2.3px #fffde5; } .hkg.shizu::after { display: none; }`;
  const shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;   // 端末の「動きを減らす」：手は倒さず、縁だけ静かに示す
  const kyoku = () => G.sid + ':' + G.handNo;
  const jibun = () => !!S && S.status === 0 && !rv && !S.tezumari && !S.nagashi && S.wins.length === 1 && S.wins[0].who === G.human;
  const hai = () => document.querySelectorAll('#hand .tilebtn:not(.ghostslot) > .t');
  function ate() {
    const w = S.wins[0]; if (!(w.tile >= 0)) return null;
    const a = w.tsumo ? [...document.querySelectorAll('#hand .drawn:not(.ghostslot) > .t')] : [...document.querySelectorAll('#riverL .t, #riverR .t')], x = a.filter((e) => e.hai === w.tile);
    return x.length === 1 ? x[0] : null;
  }
  // 倒す時に少しだけ上げる高さ。卓の下の端に重ねない。縦に持って画面ごと回している時は、上げない
  function takasa(e) {
    if (document.documentElement.classList.contains('rot')) return 0;
    const tb = document.getElementById('table'); return tb ? Math.max(0, Math.min(e.getBoundingClientRect().top - tb.getBoundingClientRect().bottom - 1.2, e.offsetWidth * .09, 4)) : 0;
  }
  const kesu = () => document.querySelectorAll('.hkg').forEach((e) => { e.parentElement.classList.remove('hkt'); e.remove(); });
  function kaku(ms) {
    const shizu = shizuka(), box = document.getElementById('hand'), L = hai(); if (!L.length) return;
    if (!shizu && document.documentElement.classList.contains('pai')) {
      const t = Math.max(0, Math.min(1, (ms - TAOSU[0]) / TAOSU[1])), s = t * t * (3 - 2 * t);
      if (!L[0].parentElement.classList.contains('hk')) ima.y = takasa(L[0]);
      box.style.setProperty('--hs', s); box.style.setProperty('--hy', `${-s * ima.y}px`);
      L.forEach((e) => {
        const b = e.parentElement; b.classList.add('hk'); b.classList.toggle('hkn', s >= 1);
        if (s >= 1) e.querySelectorAll('.hkf').forEach((x) => x.remove());
        else if (!e.querySelector('.hkf')) ['oku', 'mae'].forEach((c) => { const i = document.createElement('i'); i.className = `hkf ${c}`; i.setAttribute('aria-hidden', 'true'); e.append(i); });
      });
    }
    const p = Math.max(0, Math.min(1, (ms - AKARI[0]) / AKARI[1])); if (p >= 1) { kesu(); return; }
    let g = document.querySelector('.hkg');
    if (!g) { const e = ate(); if (!e) return; g = document.createElement('i'); g.className = 'hkg' + (S.wins[0].tsumo ? '' : ' ron') + (shizu ? ' shizu' : ''); g.setAttribute('aria-hidden', 'true'); e.classList.add('hkt'); e.append(g); }
    g.style.opacity = shizu ? 1 : Math.sin(p * Math.PI) ** 1.35; g.style.setProperty('--hw', `${p * 780 - 340}%`);
  }
  function koma() {
    raf = 0; if (!ima || ima.sumi) return;
    if (!jibun() || ima.k !== kyoku()) { owaru(); return; }
    const ms = ending ? performance.now() - ima.t0 : OWARI; if (ms >= OWARI) ima.sumi = true;   // 押して先へ進んだ時は、そこで倒し切る
    kaku(ms); if (!ima.sumi) raf = requestAnimationFrame(koma);
  }
  function owaru() { ima = null; cancelAnimationFrame(raf); raf = 0; kesu(); }
  // 設定の「なし」では、ほかの見せ方と同じく何もしない
  function hajime() {
    owaru(); if (!jibun() || (window.EN && !EN.mode())) return;
    if (!document.getElementById('hkcss')) { const s = document.createElement('style'); s.id = 'hkcss'; s.textContent = CSS; document.head.append(s); }
    ima = { k: kyoku(), t0: performance.now(), sumi: false, y: 0 }; koma();
  }
  // 手牌を描き直した後：同じ局の間は、倒した手のまま（動きは繰り返さない）
  function nao() { if (ima && jibun() && ima.k === kyoku()) kaku(ima.sumi ? OWARI : performance.now() - ima.t0); }
  return { hajime, nao };
})();
