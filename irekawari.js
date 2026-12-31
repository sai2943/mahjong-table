// ザンの卓の、相手の入れ替わり。受付（web/app.js）と卓（zan/kaobure.js）の両方で使う
//   座る人はくじ。来た時に「今日は何半荘打つか」が決まり、打ち終えたら立つ。立つのは半荘の切れ目だけで、一度に一人
//   その日の合計が線より沈んだ人は、その日はもう来ない。店の人（レイ・ココ）は、負けでは帰らない。だから席は空かない
//   日の替わり目は朝5時（半荘の日付は、打ち始めた時）。合計は、終わった半荘の記録から毎回数え直す
//   覚えるのは、座っている二人と残りの半荘だけ。消えても、顔ぶれを引き直すだけ
window.IREKA = (() => {
  'use strict';
  const KEY = 'tsuki.zan.yoru.v1', AIDA = 3, KAETTA = 10, MA = 3 * 3600e3, SAITEI = 3;   // AIDA＝席を立った人が戻るまでの半荘（店の番に戻った人と、配達に出た人）、KAETTA＝帰った人の場合、MA＝これだけ空いたら顔ぶれを引き直す、SAITEI＝負けで帰るまでに、少なくとも打つ半荘
  // n＝居る半荘（何回から何回）、mise＝店の人（席の穴を埋める。立つ時は、お客に席を譲る）、sen＝帰る線（その日の合計。店の人は、負けでは帰らない）、hai＝仕事の合間に寄った晩の長さ（来た時に、ふだんの晩とどちらかが決まる。x.h＝合間）
  const HITO = { rei: { n: [2, 4], mise: 1 }, koko: { n: [2, 4], mise: 1 }, tsubame: { n: [5, 7], sen: 70, hai: [2, 3] }, aoi: { n: [4, 7], sen: 60 }, toru: { n: [6, 8], sen: 80 }, go: { n: [6, 10], sen: 100 } };
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* この画面の間だけ覚える */ } };
  const kuji = (n) => Math.floor(Math.random() * n), ima = () => Date.now();
  const hi = (t) => { const d = new Date(t); d.setHours(d.getHours() - 5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  let st = null;
  const ok = (s) => s && s.v === 1 && Array.isArray(s.s) && s.s.length === 2 && s.s.every((x) => x && HITO[x.id] && Number.isInteger(x.n) && x.n > 0) && s.s[0].id !== s.s[1].id && s.deta && Array.isArray(s.mou) && Number.isInteger(s.kazu);
  const yomu = () => { const s = get(KEY); return ok(s) ? (st = s) : st; };
  function kaku(s) { st = s; put(KEY, s); put(ZAN_SEKI_KEY, s.s.map((x) => x.id)); }

  // 終わった半荘（古い順）。渡されなければ、端末の記録から読む。形の合わない物は飛ばす
  const san = (v, f) => Array.isArray(v) && v.length === 3 && v.every(f), narabi = (k) => { const a = (get(k) || {}).halves; return Array.isArray(a) ? a.filter(Boolean) : []; };
  const yoi = (h) => !!h && h.rule === 'zan' && h.st === 'done' && typeof h.id === 'string' && !isNaN(new Date(h.t)) && !!h.end && san(h.hito, (x) => typeof x === 'string') && san(h.end.score, Number.isFinite) && san(h.end.chip, Number.isFinite);
  function zenbu(L) {
    if (!Array.isArray(L)) { const a = narabi('tsuki.halves.v1'), n = new Set(a.map((x) => x.id)); L = narabi('tsuki.halves.mae.v1').filter((x) => !n.has(x.id)).concat(a); }
    return L.filter(yoi).sort((a, b) => (a.id < b.id ? -1 : 1));
  }
  const nohi = (L, d) => L.filter((h) => hi(h.t) === d);
  function goukei(L) { const g = {}; L.forEach((h) => h.hito.forEach((id, i) => { if (id) { const x = g[id] || (g[id] = { n: 0, k: 0 }); x.n++; x.k += h.end.score[i] + h.end.chip[i]; } })); return g; }

  // 新しく座る人。tonari＝残る人の残り（同じ半荘で二人が立たないように、ずらす）
  //   kyaku＝店の人が立つ時。来られるお客が居れば、お客から選ぶ
  function kuru(s, no, iru, tonari, hajime, kyaku) {
    const c = iru.filter((id) => !no.includes(id) && !s.mou.includes(id)), d = c.filter((id) => !(id in s.deta) || s.kazu >= s.deta[id]), o = kyaku ? d.filter((id) => !HITO[id].mise) : [], q = o.length ? o : d.length ? d : c;
    return q.length ? suwaru(q[kuji(q.length)], tonari, hajime) : null;
  }
  function suwaru(id, tonari, hajime) { const h = HITO[id].hai && kuji(2), [a, b] = h ? HITO[id].hai : HITO[id].n, l = hajime ? 2 : a; let n = l + kuji(b - l + 1); if (n === tonari) n++; return h ? { id, n, h: 1 } : { id, n }; }
  function hiku(s, iru) { const a = kuru(s, [], iru, 0, 1), b = a && kuru(s, [a.id], iru, a.n, 0); if (!b) return false; s.s = kuji(2) ? [a, b] : [b, a]; delete s.kae; return true; }

  // 半荘が1つ終わった：残りを減らし、立つ人が居れば入れ替える
  function owari(s, g, iru) {
    s.kazu++; s.s.forEach((x) => { x.n--; });
    const T = (x) => g[x.id] || { n: 0, k: 0 }, make = (x) => HITO[x.id].sen && T(x).n >= SAITEI && T(x).k <= -HITO[x.id].sen; let t = -1;
    s.s.forEach((x, i) => { if (x.n <= 0) t = i; });
    const M = [0, 1].filter((i) => make(s.s[i])); if (t < 0 && M.length) t = M[0];
    if (t < 0) return;
    const x = s.s[t], n = s.s[1 - t]; if (M.includes(1 - t)) n.n = 1;   // 二人が一度に立つ時は、負けた人が、もう一回だけ打つ
    if (M.includes(t)) s.mou.push(x.id);
    const k = kuru(s, [x.id, n.id], iru, n.n, 0, HITO[x.id].mise); if (!k) { x.n = 2; s.mou = s.mou.filter((id) => id !== x.id); return; }
    s.deta[x.id] = s.kazu + (HITO[x.id].mise || x.h ? AIDA : KAETTA); s.s[t] = k; s.kae = { deta: x.id, h: x.h ? 1 : 0, make: M.includes(t) ? 1 : 0, kita: k.id, seki: t };
  }

  // 朝5時を過ぎた：帰った人の一覧と数だけを新しい日に改める。座っている二人と、知らせる事は、そのまま
  function kawaru(s, d) { s.d = d; s.mou = []; Object.keys(s.deta).forEach((id) => { s.deta[id] -= s.kazu; if (!(s.deta[id] > 0)) delete s.deta[id]; }); s.kazu = 0; }

  // いまの二人を決める。打ちかけの半荘がある間は、何も替えない。L＝半荘の記録（卓から渡す）。無い時は、日と間だけを見る（受付。終わった半荘は、卓が数えてある）
  //   iru＝呼べる人（エンジンが受け取れる人）。決められない時は、前の二人のまま（null）
  function awase(L, iru) { try { return awaseru(L, iru); } catch (e) { return null; } }
  function awaseru(L, iru) {
    const l = get('tsuki.half.live.v1'); if (l && l.half && l.half.rule === 'zan' && l.half.st === 'open') return yomu();
    iru = iru || Object.keys(HITO); const t = ima(), d = hi(t); let s = yomu(), kaeta = false, owatta = false;
    const D = L || !s ? zenbu(L) : null, saigo = (D && D.length && D[D.length - 1].id) || '';
    if (s) s = JSON.parse(JSON.stringify(s));   // 途中で止まっても、半端な形を残さない
    if (s && D) D.filter((h) => h.id > s.saigo).forEach((h) => {
      const dh = hi(h.t), a = h.hito.filter(Boolean).sort().join(), b = s.s.map((x) => x.id).sort().join(); if (dh !== s.d && dh === d) kawaru(s, d);
      s.saigo = h.id; s.at = t; kaeta = owatta = true; if (a !== b) return;
      const m = s.mou.slice(); delete s.kae; owari(s, goukei(nohi(D, dh).filter((x) => x.id <= h.id)), iru); if (dh !== s.d) s.mou = m;   // 前の日の負けで、新しい日を休まない
    });
    if (!s || t - s.at >= MA) {   // 初めてか、間が空いた：引き直す
      const n = s && s.d === d ? s : { v: 1, d, s: [], deta: {}, mou: [], kazu: 0, saigo: D ? saigo : s.saigo, at: t };
      if (D && n !== s) { const g = goukei(nohi(D, d)); n.mou = Object.keys(g).filter((id) => HITO[id] && HITO[id].sen && g[id].n >= SAITEI && g[id].k <= -HITO[id].sen); }
      if (!hiku(n, iru)) return null; n.at = t; kaku(n); return n;
    }
    if (s.d !== d) { kawaru(s, d); kaeta = true; }
    const z = get(ZAN_SEKI_KEY);
    if (!owatta && Array.isArray(z) && z.length === 2 && z[0] !== z[1] && z.every((id) => HITO[id] && !s.mou.includes(id)) && z.join() !== s.s.map((x) => x.id).join()) {   // 自分で選んだ：座っていた人は続き、新しく呼んだ人は、その人の長さで座る
      const n = z.map((id) => s.s.find((x) => x.id === id) || null), nk = n.find(Boolean); n.forEach((x, i) => { if (!x) n[i] = suwaru(z[i], (n[1 - i] || nk || { n: 0 }).n, 0); }); if (n[0].n === n[1].n) n[1].n++;
      s.s = n; delete s.kae; s.at = t; kaeta = true;
    }
    if (kaeta) kaku(s);
    return s;
  }
  // 入れ替わりの知らせ（1回だけ渡す）
  function shirase() { const s = yomu(), k = s && s.kae; if (!k) return null; delete s.kae; s.at = ima(); kaku(s); return HITO[k.deta] && HITO[k.kita] ? k : null; }
  // この半荘で立つ人：{ id, seki, h }。居なければ null
  function rasu() { const s = yomu(), i = s ? s.s.findIndex((x) => x.n === 1) : -1; return i < 0 ? null : { id: s.s[i].id, seki: i, h: s.s[i].h ? 1 : 0 }; }
  const mou = (id) => { const s = yomu(); return !!s && s.d === hi(ima()) && s.mou.includes(id); };
  return { awase, shirase, rasu, mou, HITO, KEY, hi, goukei };
})();
