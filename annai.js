// 南場に入る時とオーラスに入る時の案内（ザンと DUO）：局名に、短い金の光を1回だけ通し、ココかツバメが声で知らせる（1.06.371、ツバメは 1.06.479）
//   守る事：対局を待たせない（待ち時間は足さない、押すのも妨げない）／「次へ」で局が進んだ、その時だけ。開き直し・戻す・見直し・連荘では出さない
//   声は oto.js の annai。声が無くても、局名と光で分かる
window.ANNAI = (() => {
  'use strict';
  const NAGASA = 720;   // 光の長さ（ミリ秒）。annai.css と同じ
  let t0 = 0, yotei = 0;
  const ugoku = matchMedia('(prefers-reduced-motion: reduce)');
  const kesu = () => { if (!t0) return; t0 = 0; clearTimeout(yotei); document.querySelectorAll('.hitofude').forEach((b) => { b.classList.remove('hitofude'); b.style.removeProperty('--hito'); }); };
  // 局名を描き直すたびに呼ぶ。光っている途中なら、続きから光らせる
  function nuru(b) {
    if (!t0 || !b) return;
    const t = performance.now() - t0; if (t >= NAGASA) { kesu(); return; }
    b.style.setProperty('--hito', -Math.round(t) + 'ms'); b.classList.add('hitofude');
  }
  function hikaru() {
    if (ugoku.matches || document.hidden || (window.EN && !EN.mode())) return;   // 動きを減らす設定と、演出「なし」では光らせない
    const b = document.querySelector(document.querySelector('#tmid > .cmid') ? '#tmid > .cmid > b' : '#center .cmid > b'); if (!b) return;
    const r = b.getBoundingClientRect(); if (!r.width || r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) return;   // 画面からはみ出す時は光らせない
    t0 = performance.now(); nuru(b); yotei = setTimeout(kesu, NAGASA + 30);
  }
  // 南入・オーラスの合図は、ここ1か所。後の版で、起家の印を東から南へ替える時なども、下の hikaru() の隣に足せば、光・声と同時に動く
  // mae・ato＝進む前と後の局（0＝東1局 … 3＝南1局、5＝南3局）。連荘なら同じ数なので、何もしない
  function susumu(mae, ato) {
    kesu();
    const w = mae === 2 && ato === 3 ? 'nannyu' : mae === 4 && ato === 5 ? 'orasu' : ''; if (!w) return;
    hikaru();
    const hito = ['koko', 'tsubame'].find((id) => [1, 2].some((r) => CHARS[r].id === id));   // 2人ともいる時はココ。どちらもいない時は、店の奥から
    if (window.OTO_ON) OTO.annai(w, [1, 2].find((r) => CHARS[r].id === hito) || 0, hito);
  }
  ['pointerdown', 'keydown', 'resize', 'orientationchange', 'pagehide'].forEach((e) => addEventListener(e, kesu, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', kesu); ugoku.addEventListener('change', kesu);
  return { susumu, nuru };
})();
