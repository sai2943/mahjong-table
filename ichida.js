'use strict';
// 一打の控え：ザンの半荘が終わった時に、ミオが見つけた一手。受付の「見直し」（zanfuri.js）と、ザンの卓（zan/zan_hitouchi.js）の両方が読む
// 場面そのものは持たず、半荘の記録（tsuki.halves.v1）のどこかだけを指す。本人が付けた印（shirushi.js）や「ミオのノート」とは混ぜない
//   m の1行＝{ h: 半荘の印, i: 何局目（0から）, K: 何手目, kd: 番の種類, jun: 巡目, n: 半荘の中で何番目の違う手か（数える時の種）, d: 題, ky・hb: 局と本場, t: 半荘の日付, u: 最後に直した時,
//     j: 0＝まだ数えていない・1＝数えた・2＝数えたが、はっきりした差は出なかった, e: 数えた時の版, k: 数えた結果, ka: どの局面かの印（下の kagi）, f: 場面を開けなかったら1, x: 外したら1 }。1半荘に1行。外した行は h・i・K・t・u・x だけにする
//   s＝初めて残した時の一言を、もう言った。外しても行は消さない（ほかの端末の控えと合わせた時に、外した行が戻らないように）。足し合わせは awase.js の ichida
const ICHIDA = (() => {
  const KEY = 'tsuki.ichida.v1', KAZU = 30, HAZU = 300;   // HAZU＝外した印は、これだけ覚える
  // 局面の印：配牌・局の条件・そこまでの手順・本人とミオの選択から作る。同じ半荘の印（id）で中身の違う半荘が、端末を移した後などに有りえるので、番号だけで前の枚数を当てない。作り方は awase.js の kagi と同じ
  const yubi = (s) => [2166136261, 3335557163].map((v) => { let h = v; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); }).join('.');
  const kagi = (h, i, K) => { const x = h && Array.isArray(h.hands) && h.hands[i]; return x && Array.isArray(x.decs) && K < x.decs.length ? yubi(JSON.stringify([h.hs, x.pol, x.mn | 0, x.ky, x.d, x.h, x.k, x.pts, x.seed, x.decs.slice(0, K + 1), (x.sugs || [])[K]])) : ''; };
  // 印（ka）の無い前の控えは、どの半荘の物か確かめられない。読むだけにして、数え直しも書き戻しもしない。名前は中身から作る（awase.js と同じ）
  const maeNa = (r) => `0.${yubi(JSON.stringify([r.i, r.K, r.kd, r.jun, r.n, r.d, r.ky, r.hb, r.t, r.j || 0, r.k || null]))}`;
  const betsu = (r) => Object.assign({}, r, { h: `${r.h}-w${r.ka || maeNa(r)}` });   // 同じ名前の別の半荘の控え。消さずに、別の名前で残す
  const kara = (r, y) => !r.ka && !r.j && ['i', 'K', 'kd', 'jun', 'd', 'ky', 'hb', 't'].every((v) => r[v] === y[v]);   // 印が無く、まだ数えてもいない、同じ一手の控え。残す中身が無い
  // 端末に残っている半荘の、その局面の印。書く直前に照らす（開いている間に、記録が別の半荘に替わる事がある）
  const ima = (h, i, K) => { try { return kagi(JSON.parse(localStorage.getItem('tsuki.halves.v1')).halves.find((z) => z && z.id === h), i, K); } catch (e) { return ''; } };
  const yoi = (r) => !!r && typeof r === 'object' && typeof r.h === 'string' && !!r.h && [r.i, r.K, r.kd, r.jun, r.n, r.ky, r.hb].every((v) => Number.isInteger(v) && v >= 0) && typeof r.t === 'string' && typeof r.d === 'string';
  // 読めない控えは null（上書きしない）
  function yomu() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{"v":1,"m":[]}'); return o && typeof o === 'object' && Array.isArray(o.m) ? o : null; } catch (e) { return null; } }
  const furui = (a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  const kiru = (m) => { const L = m.slice().sort(furui), S = new Set(L.filter((r) => !r.x).slice(-KAZU).concat(L.filter((r) => r.x).slice(-HAZU))); return L.filter((r) => S.has(r)); };
  // 書いて、読み戻せた時だけ true
  function kaku(o) { try { o.m = kiru(o.m); const s = JSON.stringify(o); localStorage.setItem(KEY, s); return localStorage.getItem(KEY) === s; } catch (e) { return false; } }
  const zenbu = () => { const o = yomu(); return o ? o.m.filter((r) => yoi(r) && !r.x).sort((a, b) => furui(b, a)) : []; };
  const toru = (h) => { const o = yomu(); return (o && o.m.find((r) => yoi(r) && r.h === h)) || null; };
  const ato = (r) => Math.max(Date.now(), (+r.u || 0) + 1);
  // 見つけた一手を残す。0＝残っていない（書けない、前に外した）、1＝残っている、2＝いま初めて残した
  function oku(r, h) {
    const o = yomu(); if (!o || !yoi(r)) return 0; const q = o.m.find((x) => x && x.h === r.h);
    if (q && q.i === r.i && q.K === r.K && (q.x || (r.ka && q.ka === r.ka))) return q.x ? 0 : 1;
    const hajime = !o.s, y = Object.assign({}, r, { j: 0, u: ato(q || {}) }); o.v = 1; o.s = 1; o.m = o.m.filter((x) => x !== q).concat(q && !q.x && (q.ka ? q.ka !== kagi(h, q.i, q.K) : !kara(q, y)) ? betsu(q) : [], y);
    return !kaku(o) || !o.m.includes(y) ? 0 : hajime ? 2 : 1;
  }
  // 書く前に毎回読み直す（別のタブの分を消さない）
  function naosu(h, f) { const o = yomu(), r = o && o.m.find((x) => yoi(x) && x.h === h); if (!r || f(r) === false) return false; r.u = ato(r); return kaku(o); }
  // ka＝いま開いている局面の印。控えの印、端末に残っている半荘の印と、3つとも同じ時だけ書く
  const kekka = (h, i, K, v, ka) => naosu(h, (r) => { if (r.i !== i || r.K !== K || !ka || r.ka !== ka || ima(h, i, K) !== ka) return false; Object.assign(r, v); Object.keys(v).forEach((k) => { if (v[k] === undefined) delete r[k]; }); });
  const kaeru = (h, f) => { const o = yomu(), q = o && o.m.find((x) => x && x.h === h), y = q && f(q); if (!y) return false; y.u = ato(q); o.m = o.m.map((x) => (x === q ? y : x)); return kaku(o); };
  const hazusu = (h) => kaeru(h, (q) => ({ h, i: q.i, K: q.K, t: q.t, x: 1 })), modosu = (r) => kaeru(r.h, () => (yoi(r) && !r.x ? Object.assign({}, r) : null));
  return { KEY, KAZU, kagi, yubi, zenbu, toru, oku, kekka, hazusu, modosu };
})();
window.ICHIDA = ICHIDA;
