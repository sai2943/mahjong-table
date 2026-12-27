
'use strict';
const ZAN_OSU_KEY = 'tsuki.duo.osu';
function zanRobi() {
  const r = { live: '', n: 0, rank: null }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const l = get('tsuki.duo.half.live.v1'), a = get('tsuki.duo.halves.v1');
  try { if (l && l.half.rule === 'zan' && l.half.st !== 'done' && l.half.st !== 'void') { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null, ky = x ? x.ky : 0; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][ky] || ''; } } catch (e) {   }
  try { const d = a.halves.filter((x) => x.rule === 'zan' && x.st === 'done'); if (d.length) { r.rank = d.reduce((s, x) => s + x.end.rank[x.hs] + 1, 0) / d.length; r.n = d.length; } } catch (e) { r.n = 0; r.rank = null; }
  return r;
}
function zanOsu(e) { try { if (e && (e.clientX || e.clientY)) sessionStorage.setItem(ZAN_OSU_KEY, JSON.stringify([e.clientX, e.clientY, Date.now()])); else sessionStorage.removeItem(ZAN_OSU_KEY); } catch (x) {   } }
function zanIku(e, url) { zanOsu(e); location.href = url || 'zan/'; }
