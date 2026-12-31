'use strict';
// 印とメモ：打っている時に付けた印と、短いメモ。受付の「見直し」（zanfuri.js）と、ザンの卓（zan/zan_shirushi.js）の両方が読む。形は shirushi.css
// この端末の中だけに残す（KEY）。半荘の記録（tsuki.halves.v1）には足さない。ログインしていれば、本人だけが読める控え（hikae.js）に入る
//   m の1行＝{ h: 半荘の印, i: 何局目（0から。半荘全体は -1）, k: [印を付けた手の番号], t: 付けた時, u: 最後に直した時, s: メモ, x: 外したら1 }。h と i の組で1つ
//   y＝途中でやめた局の印だけに付く：{ t, hs, kiya, pol, hito, x: { ky, d, h, k, pts, seed, pol, mn, decs, sugs, e, bm } }。やめた局は半荘の記録に残らないので、場面を開くのに要る物をここに持つ
//   外しても行は消さない（ほかの端末の控えと合わせた時に、外した印が戻らないように）。iPhone アプリの引っ越しも、この形をそのまま読む
const SRS = (() => {
  const KEY = 'tsuki.shirushi.v1', NAGASA = 100;
  const yoi = (r) => !!r && typeof r === 'object' && typeof r.h === 'string' && !!r.h && Number.isInteger(r.i) && r.i >= -1 && Array.isArray(r.k) && r.k.every((K) => Number.isInteger(K) && K >= 0) && typeof r.s === 'string';
  // 読めない控えは null（上書きしない）。形の合わない1行は、使わずにそのまま持つ
  function yomu() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{"v":1,"m":[]}'); return o && typeof o === 'object' && Array.isArray(o.m) ? o : null; } catch (e) { return null; } }
  const aru = (r) => !r.x && (r.k.length > 0 || !!r.s || r.i === -1);
  const zenbu = () => { const o = yomu(); return o ? o.m.filter((r) => yoi(r) && aru(r)) : []; };
  const hon = (h) => zenbu().filter((r) => r.h === h).sort((a, b) => a.i - b.i);
  const toru = (h, i) => zenbu().find((r) => r.h === h && r.i === i) || null;
  // 書く前に毎回読み直す（別のタブで付けた分を消さない）。f(行) で直す。書けなければ false
  function naosu(h, i, f) {
    const o = yomu(); if (!o || typeof h !== 'string' || !h) return false;
    const now = Date.now(); let r = o.m.find((q) => yoi(q) && q.h === h && q.i === i);
    if (!r) { r = { h, i, k: [], t: now, u: 0, s: '', x: 1 }; o.m.push(r); }
    if (r.x) { r.k = []; r.s = ''; r.t = now; delete r.x; }
    f(r); r.k = [...new Set(r.k)].sort((a, b) => a - b); r.u = Math.max(now, (+r.u || 0) + 1);
    if (r.i !== -1 && !r.k.length && !r.s) r.x = 1;
    if (r.x) { r.k = []; r.s = ''; }
    try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
  }
  const oku = (h, i, K) => naosu(h, i, (r) => { r.k = r.k.includes(K) ? r.k.filter((q) => q !== K) : r.k.concat(K); });
  const hazusu = (h, i) => !toru(h, i) || naosu(h, i, (r) => { r.x = 1; });
  const yoiY = (y) => { const I = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(Number.isInteger), x = y && y.x; return !!x && typeof y.t === 'string' && [0, 1, 2].includes(y.hs) && [0, 1, 2].includes(y.kiya) && I(y.pol, 3) && I(x.pts, 3) && I(x.seed, 2) && I(x.pol, 3) && I(x.decs) && I(x.sugs, x.decs.length) && I([x.ky, x.d, x.h, x.k, x.mn]) && x.ky >= 0 && x.ky <= 5; };
  // 途中でやめた局の場面を、印に添える（印の無い局には付けない）
  const yameta = (h, i, y) => !!toru(h, i) && yoiY(y) && naosu(h, i, (r) => { r.y = y; });
  // メモを残す。印が無ければ、局の頭に印を付けた事にする
  const kaku = (h, i, s) => naosu(h, i, (r) => { r.s = s; if (!s && i !== -1 && !r.k.length) r.k = [0]; });
  // 打ちかけの局だけ：もう無い手の印を外す（1手戻した時）。n＝今の手の数、-1 なら局を配り直したので手の印は全部
  function soroeru(h, i, n) { const r = toru(h, i); if (r && r.k.some((K) => K > n)) naosu(h, i, (q) => { q.k = q.k.filter((K) => K <= n); }); }

  const E = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };
  const DAME = 'この端末に印を残せませんでした。空きが足りないか、前の印を読めなくなっています。';
  // メモの紙。画面を横に回して見せている時も、文字は上を向いたまま（body の外に置く）
  function kami(h, i, na, sunda) {
    if (document.getElementById('srk')) return;
    const r = toru(h, i), m = E('div'), p = E('form', 'srp'), t = E('textarea'), b = E('div', 'srn'), er = E('p', 'sre'), hi = [...document.body.children].filter((e) => !e.inert);
    m.id = 'srk'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', `${na}の印とメモ`);
    t.maxLength = NAGASA; t.rows = 2; t.placeholder = '気になった事（書かなくても、印は残ります）'; t.setAttribute('aria-label', 'メモ'); t.value = r ? r.s : ''; er.setAttribute('role', 'alert');
    const at = performance.now(), owari = () => { m.remove(); hi.forEach((e) => { e.inert = false; }); if (typeof sheetMamoru === 'function') sheetMamoru(); if (typeof pageMa === 'function') pageMa(); if (sunda) sunda(); };
    const go = (ok) => { if (ok) owari(); else er.textContent = DAME; };
    const botan = (cls, x, f) => { const e = E('button', cls, x); e.type = 'button'; e.addEventListener('click', () => { if (performance.now() - at > 350) f(e); }); b.append(e); };
    if (r) botan('srh', '印を外す', (e) => { if (t.value.trim() && e.dataset.osu !== '1') { e.dataset.osu = '1'; e.at = performance.now(); e.textContent = 'メモも消す'; return; } if (e.dataset.osu === '1' && performance.now() - e.at < 500) return; go(hazusu(h, i)); });
    botan('', 'やめる', owari); botan('srok', '残す', () => go(kaku(h, i, t.value.replace(/\s+/g, ' ').trim())));
    p.addEventListener('submit', (e) => e.preventDefault());
    ['keydown', 'keyup', 'pointerdown', 'click', 'touchstart'].forEach((n) => m.addEventListener(n, (e) => e.stopPropagation()));
    p.append(E('h2', '', na), t, er, b); m.append(p); hi.forEach((e) => { e.inert = true; }); document.documentElement.append(m); t.focus({ preventScroll: true });
  }
  return { KEY, NAGASA, DAME, zenbu, hon, toru, oku, kaku, hazusu, soroeru, yoiY, yameta, kami };
})();
window.SRS = SRS;
