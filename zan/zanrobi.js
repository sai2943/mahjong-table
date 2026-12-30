
'use strict';
const ZAN_OSU_KEY = 'tsuki.zan.osu';
function zanRobi() {
  const r = { live: '', n: 0, rank: null }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const l = get('tsuki.half.live.v1'), a = get('tsuki.halves.v1');
  try { if (l && l.half.rule === 'zan' && l.half.st !== 'done' && l.half.st !== 'void') { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null, ky = x ? x.ky : 0; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][ky] || ''; } } catch (e) {   }
  try { const m = (get('tsuki.halves.mae.v1') || {}).halves, nk = new Set(a.halves.map((x) => x.id)), d = (Array.isArray(m) ? m.filter((x) => x && typeof x.id === 'string' && x.id && !nk.has(x.id) && x.end && [x.end.pts, x.end.rank, x.end.score, x.end.chip, x.k].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isInteger)) && [0, 1, 2].includes(x.hs)) : []).concat(a.halves).filter((x) => x.rule === 'zan' && x.st === 'done'); if (d.length) { r.rank = d.reduce((s, x) => s + x.end.rank[x.hs] + 1, 0) / d.length; r.n = d.length; } } catch (e) { r.n = 0; r.rank = null; }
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
function zanIku(e, url) { zanOsu(e); location.href = url || 'zan/'; }
