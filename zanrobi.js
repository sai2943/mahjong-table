
'use strict';
const ZAN_OSU_KEY = 'tsuki.zan.osu';
// 打ちかけの半荘を、なし・続けられる・読めない に分ける。ato＝その印（受付に出した後で替わったかを見る）。読めるかどうかの見方は、zan/half.js と duo/half.js の load と同じにする
function robiUti(key, rules) {
  const ints = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(Number.isInteger), nai = { fumei: false, ato: 'nai', l: null }, dame = { fumei: true, ato: 'fumei', l: null };
  const te = (h) => !!h && ints(h.pts, 3) && ints(h.seed, 2) && ints(h.pol, 3) && ints(h.decs) && ints(h.delta, 3) && ints(h.chip, 3) && [h.ky, h.d, h.h, h.k, h.ky2].every(Number.isInteger);
  let l; try { const s = localStorage.getItem(key); l = s ? JSON.parse(s) : null; } catch (e) { return dame; }
  if (l === null) return nai;
  const r = l.half, c = l.cur;
  if (!r || r.v !== 1 || typeof r.id !== 'string' || !r.id || !rules.includes(r.rule) || !ints([r.hs, r.kiya]) || !['open', 'done', 'void'].includes(r.st) || !Array.isArray(r.hands) || !r.hands.every(te) || !c || !ints(c.decs) || !ints(c.seed, 2) || !ints(c.pol, 3)) return dame;
  return r.st === 'open' ? { fumei: false, ato: `${r.id} ${r.hands.length}`, l } : nai;
}
// 読めない打ちかけを、元の字のまま別の名前へ写す（名前と順は half.js の yokeru と同じ）。写せたと読み戻して確かめた時だけ true
function robiYokeru(id) {
  const key = id === 'duo' ? 'tsuki.duo.half.live.v1' : 'tsuki.half.live.v1';
  try { const raw = localStorage.getItem(key); if (!raw) return false; const ks = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `${key}.yomenai.${i}`); if (ks.some((k) => localStorage.getItem(k) === raw)) return true; for (const k of ks) if (localStorage.getItem(k) === null) { localStorage.setItem(k, raw); if (localStorage.getItem(k) === raw) return true; } } catch (e) { /* 空きが無い */ }
  return false;
}
function zanRobi() {
  const r = { live: '', n: 0, kei: 0, sue: '' }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const u = robiUti('tsuki.half.live.v1', ['duo', 'duo-bbbg', 'zan']), l = u.l, a = get('tsuki.halves.v1'); r.fumei = u.fumei; r.ato = u.ato;
  try { if (l && l.half.rule === 'zan') { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null, ky = x ? x.ky : 0; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][ky] || ''; } } catch (e) {   }
  try { const m = (get('tsuki.halves.mae.v1') || {}).halves, nk = new Set(a.halves.map((x) => x.id)), d = (Array.isArray(m) ? m.filter((x) => x && typeof x.id === 'string' && x.id && !nk.has(x.id) && x.end && [x.end.pts, x.end.rank, x.end.score, x.end.chip, x.k].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isInteger)) && [0, 1, 2].includes(x.hs)) : []).concat(a.halves).filter((x) => x.rule === 'zan' && x.st === 'done'); if (d.length) { r.kei = d.reduce((s, x) => s + x.end.score[x.hs] + x.end.chip[x.hs], 0); r.n = d.length; r.sue = d.map((x) => x.id).sort().pop() || ''; } } catch (e) { r.n = 0; r.kei = 0; r.sue = ''; }
  return r;
}
// ザンの席に座る人の、呼び名・色・顔の場所（683×1024 の絵の中の、左・上・幅）。受付と「今夜の顔ぶれ」（zan/kaobure.js）で使う
const ZAN_SEKI_KEY = 'tsuki.zan.seki.v1', ZAN_NIN = { rei: ['レイ', '#8a63d2', [189, 60, 350]], koko: ['ココ', '#d9473f', [155, 93, 350]], tsubame: ['ツバメ', '#8fae3a', [170, 10, 330]], toru: ['透', '#5877a8', [160, 35, 340]], aoi: ['あおい', '#a578b5', [165, 50, 335]], go: ['剛', '#a5463a', [165, 45, 340]] };
// 受付に出す二人 { s：[下家, 上家], live：打ちかけの半荘の人か }。まだ一度も選んでいない時は null
function zanSeki() {
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, ok = (s) => Array.isArray(s) && s.length === 2 && s[0] !== s[1] && s.every((x) => Object.hasOwn(ZAN_NIN, x));
  const s = get(ZAN_SEKI_KEY), l = get('tsuki.half.live.v1'), h = l && l.half && l.half.rule === 'zan' && l.half.st === 'open' ? l.half : null; if (!ok(s)) return null;
  if (!h) return { s, live: false }; const t = Array.isArray(h.hito) ? [1, 2].map((d) => h.hito[(h.hs + d) % 3]) : ['rei', 'koko']; return { s: ok(t) ? t : ['rei', 'koko'], live: true };
}
function zanOsu(e) { try { if (e && (e.clientX || e.clientY)) sessionStorage.setItem(ZAN_OSU_KEY, JSON.stringify([e.clientX, e.clientY, Date.now()])); else sessionStorage.removeItem(ZAN_OSU_KEY); } catch (x) {   } }
function zanIku(e, url) { zanOsu(e); try { sessionStorage.removeItem('tsuki.zan.owari'); } catch (x) { /* 残っても、受付に戻るだけ */ } location.href = url || 'zan/'; }
// DUO の卓（duo/）：打ちかけの局と、これまでの収支（どの日も足す。1,000点を1、祝儀1枚を2と数える）。記録の名前は duo/half.js と同じ
function duoRobi() {
  const r = { live: '', n: 0, kei: 0, sue: '' }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const u = robiUti('tsuki.duo.half.live.v1', ['duo', 'duo-bbbg', 'zan', 'duo-g', 'duo-25']), l = u.l, a = get('tsuki.duo.halves.v1'); r.fumei = u.fumei; r.ato = u.ato;
  try { if (l) { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][x ? x.ky : 0] || ''; } } catch (e) { /* 読めない時は、新しく打つ */ }
  try { const m = (get('tsuki.duo.halves.mae.v1') || {}).halves, nk = new Set(a.halves.map((x) => x.id)), d = (Array.isArray(m) ? m.filter((x) => x && typeof x.id === 'string' && x.id && !nk.has(x.id) && x.end && [x.end.pts, x.end.rank, x.end.score, x.end.chip, x.k].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isInteger)) && [0, 1, 2].includes(x.hs)) : []).concat(a.halves).filter((x) => x.st === 'done'); if (d.length) { r.kei = d.reduce((s, x) => s + x.end.score[x.hs] + 2 * x.end.chip[x.hs], 0); r.n = d.length; r.sue = d.map((x) => x.id).sort().pop() || ''; } } catch (e) { r.n = 0; r.kei = 0; r.sue = ''; }
  return r;
}
function duoIku(e) { try { if (e && (e.clientX || e.clientY)) sessionStorage.setItem('tsuki.duo.osu', JSON.stringify([e.clientX, e.clientY, Date.now()])); else sessionStorage.removeItem('tsuki.duo.osu'); } catch (x) { /* 覚えられなくても開ける */ } location.href = 'duo/'; }
