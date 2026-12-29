
'use strict';
const ZAN_OSU_KEY = 'tsuki.zan.osu';
function zanRobi() {
  const r = { live: '', n: 0, rank: null, sue: '' }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const l = get('tsuki.half.live.v1'), a = get('tsuki.halves.v1');
  try { if (l && l.half.rule === 'zan' && l.half.st !== 'done' && l.half.st !== 'void') { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null, ky = x ? x.ky : 0; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][ky] || ''; } } catch (e) {   }
  try { const d = a.halves.filter((x) => x.rule === 'zan' && x.st === 'done'); if (d.length) { r.rank = d.reduce((s, x) => s + x.end.rank[x.hs] + 1, 0) / d.length; r.n = d.length; r.sue = d.map((x) => x.id).sort().pop() || ''; } } catch (e) { r.n = 0; r.rank = null; r.sue = ''; }
  return r;
}
function zanOsu(e) { try { if (e && (e.clientX || e.clientY)) sessionStorage.setItem(ZAN_OSU_KEY, JSON.stringify([e.clientX, e.clientY, Date.now()])); else sessionStorage.removeItem(ZAN_OSU_KEY); } catch (x) {   } }
function zanIku(e, url) { zanOsu(e); location.href = url || 'zan/'; }
// DUO の卓（duo/）：打ちかけの局と、これまでの平均着順（どちらの日も足す）。記録の名前は duo/half.js と同じ
function duoRobi() {
  const r = { live: '', n: 0, rank: null, sue: '' }, get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const l = get('tsuki.duo.half.live.v1'), a = get('tsuki.duo.halves.v1');
  try { if (l && l.half.st === 'open') { const h = l.half.hands, x = h.length ? h[h.length - 1].next : null; r.live = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'][x ? x.ky : 0] || ''; } } catch (e) { /* 読めない時は、新しく打つ */ }
  try { const d = a.halves.filter((x) => x.st === 'done'); if (d.length) { r.rank = d.reduce((s, x) => s + x.end.rank[x.hs] + 1, 0) / d.length; r.n = d.length; r.sue = d.map((x) => x.id).sort().pop() || ''; } } catch (e) { r.n = 0; r.rank = null; r.sue = ''; }
  return r;
}
function duoIku(e) { try { if (e && (e.clientX || e.clientY)) sessionStorage.setItem('tsuki.duo.osu', JSON.stringify([e.clientX, e.clientY, Date.now()])); else sessionStorage.removeItem('tsuki.duo.osu'); } catch (x) { /* 覚えられなくても開ける */ } location.href = 'duo/'; }
