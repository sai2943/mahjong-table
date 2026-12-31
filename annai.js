// 局の始まりの案内（ザンと DUO）。毎局：自分の河の所に「東一局」などの筆の字を1秒ほど出す（1.06.597）。南場に入る時とオーラスに入る時は、字を大きくし、局名に短い金の光を1回だけ通し、ココかツバメが声で知らせる（1.06.371、ツバメは 1.06.479）
//   守る事：対局を待たせない（待ち時間は足さない、押すのも妨げない）／「次へ」で局が進んだ、その時だけ。開き直し・戻す・見直しでは出さない。連荘では、光と声は出さず、字だけ（本場つき）
//   声は oto.js の annai。声が無くても、字と局名で分かる
//   字（.annaiji）：まだ何も置かれていない自分の河に出す。押しても消えず、押すのも妨げない。自分の1打目が河に出た時と、釦が出て字に掛かる時は、すぐ引く。動きを減らす設定では、動かさず出して消すだけ
window.ANNAI = (() => {
  'use strict';
  const NAGASA = 720;   // 光の長さ（ミリ秒）。annai.css と同じ
  const KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], JI = 1000, JI_OO = 1250;   // 字の長さ（ミリ秒）。ふだんの局と、南入・オーラス。annai.css と同じ
  let t0 = 0, yotei = 0, ji = null, jiYotei = 0;
  const ugoku = matchMedia('(prefers-reduced-motion: reduce)');
  const kesu = () => { if (!t0) return; t0 = 0; clearTimeout(yotei); document.querySelectorAll('.hitofude').forEach((b) => { b.classList.remove('hitofude'); b.style.removeProperty('--hito'); }); };
  // 局名を描き直すたびに呼ぶ。光っている途中なら、続きから光らせる
  function nuru(b) {
    if (ji && S && S.players && (S.status === 0 || S.players[G.human].river.length)) jiHiku();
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
  const jiKesu = () => { clearTimeout(jiYotei); if (ji) { ji.remove(); ji = null; } };
  function jiHiku() { const e = ji; ji = null; clearTimeout(jiYotei); e.classList.add('hiku'); setTimeout(() => e.remove(), ugoku.matches ? 0 : 130); }
  // 鳴き・リーチ・カンなどの釦に、字が掛かっているか
  const jiKakaru = () => { const q = vRect(ji); return [...document.querySelectorAll('#actr button, #actl button, #info > *')].some((b) => { const p = vRect(b); return p.right > p.left && p.right > q.left - 4 && p.left < q.right + 4 && p.bottom > q.top && p.top < q.bottom; }); };
  let jiMiru = null;
  // hairu＝その場・その局に初めて入った。oso＝出すのを遅らせるミリ秒
  function jiDasu(ky, h, hairu, oso) {
    jiKesu(); if (document.hidden || (window.EN && !EN.mode())) return;   // 演出「なし」では出さない
    if (typeof HAJI_ON !== 'undefined' && HAJI_ON && !HAJI14) return;   // はじめての卓の七（1局だけ）では、ミオの一言を先に読ませる。十四（半荘）では出す
    const tb = document.getElementById('table'), te = document.getElementById('hand'), mid = document.getElementById('center'), na = ky === 5 ? 'オーラス' : ky === 3 && hairu ? '南入' : '東南'[ky / 3 | 0] + KAN[ky % 3 + 1] + '局'; if (!tb || !te || !mid ) return;
    const T = vRect(tb), H = vRect(te), C = vRect(mid), W = C.right - C.left, aki = H.top - C.bottom, oo = ky === 5 || (ky === 3 && hairu); if (!W || aki < 24) return;
    const e = document.createElement('div'); e.className = 'annaiji' + (oo ? ' oo' : ''); e.setAttribute('aria-hidden', 'true'); e.textContent = na;
    if (h > 0) { const s = document.createElement('small'); s.textContent = (h < 10 ? KAN[h] : h < 20 ? '十' + KAN[h - 10] : h) + '本場'; e.append(s); }
    e.style.cssText = `font-size:${Math.min(oo ? 76 : 52, aki * (oo ? .68 : .46)).toFixed(1)}px;animation-delay:${oso || 0}ms`; tb.append(e); ji = e;
    const haba = Math.min(W * 2.3, (T.right - T.left) * .8); if (e.offsetWidth > haba) e.style.fontSize = parseFloat(e.style.fontSize) * haba / e.offsetWidth + 'px';
    let x = (C.left + C.right) / 2; if (S.dealer === G.human && h > 0) x = Math.min(x, x + W * .62 - 34 - e.offsetWidth / 2);   // 自分の親の本場の棒が、右に置かれる（hakobu.js）
    e.style.left = x - T.left + 'px'; e.style.top = C.bottom + aki / 2 - T.top + 'px';
    if (jiKakaru()) { jiKesu(); return; }
    if (!jiMiru) { jiMiru = new MutationObserver(() => { if (ji && jiKakaru()) jiHiku(); }); jiMiru.observe(document.getElementById('actr'), { childList: true }); }   // 出ている間に釦が出て、字に掛かる時は、すぐ引く
    jiYotei = setTimeout(jiKesu, (oo ? JI_OO : JI) + (oso || 0));
  }
  // 半荘の1局目（zanLoad が呼ぶ）。oso＝卓が暗がりから出るまで待つ
  const hajime = (oso) => { kesu(); jiDasu(zanCond.ky, zanCond.h, false, oso); };
  // 南入・オーラスの合図は、ここ1か所。後の版で、起家の印を東から南へ替える時なども、下の hikaru() の隣に足せば、光・声と同時に動く
  // mae・ato＝進む前と後の局（0＝東1局 … 3＝南1局、5＝南3局）。連荘なら同じ数なので、字だけ出す
  function susumu(mae, ato) {
    kesu(); jiDasu(ato, zanCond.h, mae !== ato, 0);
    const w = mae === 2 && ato === 3 ? 'nannyu' : mae === 4 && ato === 5 ? 'orasu' : ''; if (!w) return;
    hikaru();
    const hito = ['koko', 'tsubame'].find((id) => [1, 2].some((r) => CHARS[r].id === id));   // 2人ともいる時はココ。どちらもいない時は、店の奥から
    if (window.OTO_ON) OTO.annai(w, [1, 2].find((r) => CHARS[r].id === hito) || 0, hito);
  }
  ['pointerdown', 'keydown', 'resize', 'orientationchange', 'pagehide'].forEach((e) => addEventListener(e, kesu, { capture: true, passive: true }));
  ['resize', 'orientationchange', 'pagehide'].forEach((e) => addEventListener(e, jiKesu)); document.addEventListener('visibilitychange', jiKesu);
  if (document.fonts && document.fonts.load) document.fonts.load('40px "Tsuki Annai"', '東').catch(() => {});   // 出す時に字が遅れないように、先に読んでおく
  document.addEventListener('visibilitychange', kesu); ugoku.addEventListener('change', kesu);
  return { susumu, nuru, hajime };
})();
