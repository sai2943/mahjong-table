// ==== 解析（いつ止めて、どう言うか） ====
// 振り返りの解析：終わるまで枚数は出さず、進み具合だけを出す。
//   終わりかどうかを見るのは EV_LOOK の3回だけ（途中で何度も見て止めると、偶然を「差」と言う割合が増えるため）。
//   差の合計が「言い切れる」か「ほぼ無い」になったら終わり。最後の回数でも決まらなければ「どちらとも言えない」。
//   いま見ている場面を先に計算する。閉じて開き直した時は、続きから（EV_KEEP。この画面を開いている間だけの控え）
const EV_LOOK = [800, 2000, 4000], EV_KEEP = new Map();
// 種は局から決める：同じ局の同じ場面は、いつ開いても、どの端末でも、同じ答えになる（時計から作ると、線のそばの場面で、開くたびに結論が替わる）
function evSeed(sd) {
  let h = 2166136261;
  for (const v of [sd[0], sd[1], 94950001]) for (let i = 0; i < 32; i += 8) h = Math.imul(h ^ ((v >>> i) & 255), 16777619);
  return (h ^ (h >>> 13)) >>> 0;
}
function evKeep(r) {   // 途中の計算と、その種
  const key = `${(r.src === 'past' && r.rec.sid) || G.sid}-${r.src === 'past' ? r.rec.n : G.handNo}`, sig = `${r.decs.join()}|${r.sugs.join()}`;
  let k = EV_KEEP.get(key);
  if (!k || k.sig !== sig) k = { sig, seed: evSeed(r.src === 'past' ? r.rec.seed : G.seed), ev: {} };
  EV_KEEP.delete(key);
  EV_KEEP.set(key, k);
  if (EV_KEEP.size > 12) EV_KEEP.delete(EV_KEEP.keys().next().value);
  return k;
}
// 計算する場面：相談した場面（まだ打っていない）と、bot と同じ手（切り順だけの違いも）は測らない
const evList = (r) => r.list.filter((K) => rvMeasures(r, K) && !(r.ng && r.ng.has(K)));
const evNew = () => ({ n: 0, sd: 0, sq: 0, c: 0, done: false, ch: [], cnt: new Array(16).fill(0) });
// 1かたまりを足す。終わったら true
function evAdd(acc, o) {
  acc.c++;
  acc.n += o[0]; acc.sd += o[3]; acc.sq += o[4];
  whyAdd(acc, o);
  if (o.win && o[0]) acc.win = acc.win ? acc.win.map((z, i) => z + o.win[i]) : o.win;   // アガり方（出アガリ・ツモ）と打点。差を数えた時の物をそのまま使い、数え直さない
  const at = acc.c * EV_CHUNK;
  acc.done = at >= EV_LOOK[EV_LOOK.length - 1] || (EV_LOOK.includes(at) && evJudge(acc).kind !== 'unk');
  return acc.done;
}
// その場面の決め手を、まだ数え終わっていないか。調べる事は、差が決まった後に1回だけ決める
function cfLeft(r, K) {
  const e = r.ev[K];
  if (!e || !e.done || !e.n || !cfOn()) return false;
  if (!e.cf) {
    const at = r.pos, i = r.list.indexOf(K), S0 = S;
    r.pos = i; if (i !== at) { ex.api_set_ndecs(K); S = readState(); }
    const f = kaiFact(), sum = evJudge(e);
    e.cf = riNg(f) ? { q: [], out: {}, done: true } : cfPlan(f, riWhy(f, sum, whyRows(e), e.d48 ? riSplit(e.d48, e.n) : null), r.decs[K], r.sugs[K], sum, e.win ? e : null);
    r.pos = at; if (i !== at) { ex.api_set_ndecs(r.list[at]); S = S0; }
  }
  return !e.cf.done;
}
// 画面がまた見えるまで待つ
const evShown = () => new Promise((ok) => { const f = () => { if (document.visibilityState !== 'hidden') { document.removeEventListener('visibilitychange', f); ok(); } }; document.addEventListener('visibilitychange', f); });
async function evRunAll(r, one) {
  const ks = evList(r), left = (K) => !(r.ev[K] && r.ev[K].done);
  for (;;) {
    if (document.visibilityState === 'hidden') { await evShown(); if (r.stop || rv !== r) return; }   // 裏へ回している間は、計算しない
    if (one.yuzuru) { await one.yuzuru(); if (r.stop || rv !== r) return; }
    // 順：見ている場面（差→決め手）、その次の場面（同じ）、残りの場面の差、残りの場面の決め手。読んでいる間に、次の場面が先にできている
    const at = r.list[r.pos], nx = ks.find((q) => r.list.indexOf(q) > r.pos), todo = (q) => (!ks.includes(q) ? 0 : left(q) ? 1 : cfLeft(r, q) ? 2 : 0);
    const T = [at, nx].map((q) => [q, todo(q)]).find((z) => z[1]) || (ks.some(left) ? [ks.find(left), 1] : [ks.find((q) => cfLeft(r, q)), 2]), K = T[0];
    if (T[1] === 2) {
      if (K === undefined) return;
      const cf = r.ev[K].cf, t0 = performance.now(); cfStep(cf, K, r.seed);
      await sleep(0);
      if (r.stop || rv !== r) return;
      if (KAI.on && K === at && r.list[r.pos] === at) { const d = performance.now() - t0; cf.ms += d; cf.mx = Math.max(cf.mx || 0, d); if (!cf.done && cf.ms + cf.mx > CF_WAIT) cfCut(cf); }   // 待たせた時間だけを足す
      if (cf.done) { drawActions(); if (KAI.on) kaiDraw(); } else evTick();
      continue;
    }
    const acc = r.ev[K] = r.ev[K] || evNew(), c = acc.c;
    const o = await one(K, r.decs[K], r.sugs[K], (r.seed + K * 7919 + c * 104729) >>> 0);
    if (!o) return;
    if (acc.c !== c) continue;
    if (evAdd(acc, o)) { klPut(klId(r.src === 'past' ? r.rec : { sid: G.sid, n: G.handNo, seed: G.seed, pol: curStart.pol, hs: G.human }, K), evJudge(acc)); drawActions(); if (KAI.on) kaiDraw(); } else evTick();
  }
}
// 進み具合の字だけを書き替える（計算のたびに画面を作り直すと、押しかけたボタンが消えて押せない時がある）
const cfPct = (cf) => Math.floor(100 * cf.c * CF_CHUNK / (cf.c * CF_CHUNK + cf.q.length * CF_N - (cf.acc ? cf.acc.c * CF_CHUNK : 0)));
const evPct = (e) => (e && e.done && e.cf && !e.cf.done ? Math.min(99, Math.max(cfPct(e.cf), Math.floor(100 * e.cf.ms / CF_WAIT))) : Math.floor(100 * (e && e.c ? e.c * EV_CHUNK : 0) / EV_LOOK[EV_LOOK.length - 1]));
function evTick() {
  if (!rv) return;
  const p = evPct(rv.ev[rv.list[rv.pos]]);
  document.querySelectorAll('#info .evpct, #kai .evpct').forEach((n) => { n.textContent = `${p}%`; });
  const b = document.querySelector('#kai .kpro i');
  if (b) b.style.width = `${p}%`;
}
// 幅の線：誤差の 3.5倍（言い切る時）と 2.6倍（ほぼ無いと言う時）。かたまりが少ない間は、その分だけ広げる
const EV_Z = 3.5, EV_Z0 = 2.6;   // 画面に出す幅（lo・hi）は標準誤差の2倍（約95%）。言い切るかどうかの線とは別
const evT = (z, b) => (b > 1 ? z + (z * z * z + z) / (4 * (b - 1)) : Infinity);
// kind：none＝差はほぼ無い（幅がまるごと1枚未満）　say＝言い切れる（幅が 0 をまたがない）　unk＝どちらとも言えない
function evKind(m, se, b) {
  const w = se * evT(EV_Z, b), w0 = se * evT(EV_Z0, b);
  return { m, se, lo: m - 2 * se, hi: m + 2 * se, kind: m - w0 > -1 && m + w0 < 1 ? 'none' : Math.abs(m) - w >= .05 ? 'say' : 'unk' };
}
function evJudge(e) {
  const m = e.n ? e.sd / e.n : 0;
  return evKind(m, e.n > 1 ? Math.sqrt(Math.max(0, e.sq / e.n - m * m) / (e.n - 1)) : Infinity, e.ch.length);
}
// ダマの2つの答えが揃うか（evCmpDama の kono と zutto を、かたまりごとに足した物。どちらも リーチ − ダマ）
//   この巡だけ＝次の巡からは bot が打つので、後からリーチする事がある。ずっと＝手が良くなってもリーチしない。人が打つダマは、この2つの間にある事が多い
//   kind：riichi・dama・none＝2つとも同じ答え（言い切ってよいのはこれだけ）、ware＝優位な方が逆、kata＝片方だけ言える、unk＝2つとも言えない
function evDamaJudge(kono, zutto) {
  const a = evJudge(kono), b = evJudge(zutto), w = (v) => (v.kind === 'say' ? (v.m > 0 ? 'riichi' : 'dama') : v.kind);
  const x = w(a), y = w(b), say = (q) => q === 'riichi' || q === 'dama';
  return { kind: x === y ? x : say(x) && say(y) ? 'ware' : 'kata', kono: a, zutto: b };
}
const evSay = (v) => (v.kind === 'none' ? '差はほぼ無い' : v.kind === 'say' ? numRange(v.lo, v.hi) : 'どちらとも言えない');
// 文の中に書く時（質問の画面など）
const evSayE = (e) => (e && e.done ? (e.n ? evSay(evJudge(e)) : '計算できませんでした') : '解析中');
// ---- 差の内わけ：この後を3人とも bot が打ち切った時の終わり方で、差を4つに分ける（エンジン c12f の api_evdet）----
// 計算は増やさない（損得を出す打ち比べが返す48個を、かたまりごとに足すだけ）。線は差の合計と同じ（evKind）。
// 平均の数字なので、この局の結果の理由としては書かない（「だから負けた」「原因」と書かない。回数も割合にしない）
const WHY_ROWS = ['自分が和了', '自分が放銃', 'ツモられた', 'ほか'];
function whyAdd(acc, o) {
  if (!o[0]) return;   // エンジンが止まったかたまりは数えない
  const A = o.slice(6, 30), B = o.slice(30, 54), d = (k) => A[k] - B[k];
  acc.ch.push([o[0], d(8), d(9), d(10), [11, 12, 13, 14, 15, 16, 17, 18].reduce((q, k) => q + d(k), 0)]);
  acc.d48 = acc.d48 || new Array(48).fill(0);
  for (let i = 0; i < 24; i++) { acc.d48[i] += A[i]; acc.d48[24 + i] += B[i]; }
  for (let i = 0; i < 8; i++) { acc.cnt[i] += A[i]; acc.cnt[8 + i] += B[i]; }
}
// 4行の平均・幅・言い方
function whyRows(e) {
  const b = e.ch.length, n = e.ch.reduce((q, c) => q + c[0], 0);
  return WHY_ROWS.map((name, i) => {
    const m = n ? e.ch.reduce((q, c) => q + c[i + 1], 0) / n : 0;
    const se = b > 1 ? Math.sqrt(e.ch.reduce((q, c) => q + (c[i + 1] - m * c[0]) ** 2, 0) * b / (b - 1)) / n : Infinity;
    const cnt = (z) => (i < 3 ? e.cnt[z + i] : e.cnt.slice(z + 3, z + 8).reduce((q, x) => q + x, 0));
    return Object.assign({ name, a: cnt(0), b: cnt(8) }, evKind(m, se, b));
  });
}
function numRange(lo, hi) {
  const f = (x) => `${x > 0.04 ? '+' : x < -0.04 ? '−' : ''}${Math.abs(x).toFixed(1)}`;
  return `${f(lo)}〜${f(hi)}枚`;
}
function handFact() {
  if (!S || S.status !== 0) return '';
  if (S.tezumari) return `${seatName(S.loser)}の手詰まり` + S.wins.filter((w) => w.who !== S.tezWho).map((w) => `と、${seatName(w.who)}のロン和了`).join('');
  if (S.nagashi) return `${seatName(S.winner[0])}の流し役満`;
  if (!S.wins.length) return '流局';
  return S.wins.map((w) => (w.tsumo ? `${seatName(w.who)}のツモ和了` : `${seatName(w.who)}が${seatName(S.loser)}からロン和了`)).join('、');
}
// ==== 一覧の解析（「bot と分かれた場面」） ====
// 一覧の場面を、画面を開いている間に別スレッドで解析し、終わった場面から結論を出す。線も種も、振り返りの解析と同じ（同じ場面なら、どちらで計算しても同じ答え）。
//   結論（向きと幅）は、この端末の中だけに覚える。エンジンの版が替わったら使わない
const KL_KEY = 'rocket5_kai', KL_KEEP = 300, KL = { loop: false, fail: 0 };
const KL_DONE = 'ミオ：解析が終わりました。場面を押すと、理由をお話しします。';
const klId = (h, K) => `${hk3(h)}#${K}${evPolRec(h) < 0 ? '' : '@' + evPolRec(h)}`;   // 相手を替えて数えた結論は、鍵を分ける（替えずに数えた前の結論を使わない）
function klLoad() { try { const o = JSON.parse(localStorage.getItem(KL_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function klPut(id, v) {   // v：evJudge の結果か、{ kind: 'ng' }（比べられない）か { kind: 'old' }（いまの版で打ち直せない）
  const o = klLoad(), n2 = (x) => (Number.isFinite(x) ? Math.round(x * 100) / 100 : 0);
  delete o[id];
  o[id] = { e: ENGINE_VER, k: v.kind, m: n2(v.m), lo: n2(v.lo), hi: n2(v.hi) };
  Object.keys(o).slice(0, -KL_KEEP).forEach((x) => { delete o[x]; });
  try { localStorage.setItem(KL_KEY, JSON.stringify(o)); } catch (e) { /* 覚えられなくても、次に開いた時にまた計算する */ }
}
function klState(h, K) { const v = klLoad()[klId(h, K)]; return v && v.e === ENGINE_VER && ['say', 'none', 'unk', 'ng', 'old'].includes(v.k) && [v.m, v.lo, v.hi].every(Number.isFinite) ? v : null; }
function klSay(v, h, K) {
  const w = v.m > 0 ? h.decs : h.sugs;
  return v.k === 'say' ? `${v.m > 0 ? 'あなたの' : 'ミオの'}${kaiAct(w[K], (h.kd || [])[K])}の期待値が高い　${numRange(v.lo, v.hi)}` : v.k === 'none' ? '差はほぼ無い' : v.k === 'unk' ? 'どちらとも言えない' : v.k === 'ng' ? 'まだ比べられません' : '前の版の局なので、比べられません';
}
const klNg = (r) => { if (r.ng) r.ng.forEach((K) => klPut(klId(r.src === 'past' ? r.rec : { sid: G.sid, n: G.handNo, seed: G.seed, pol: curStart.pol, hs: G.human }, K), { kind: 'ng' })); };
// 一覧（メニュー）を開いている間と、局の結果の画面の間だけ動く。打っている間・振り返りの間・ほかの計算の間は動かない
const klMay = () => document.visibilityState !== 'hidden' && ($('menu').classList.contains('on') || ($('sheet').classList.contains('on') && !!S && S.status === 0)) && !rv && !playing && !ending && !engDown && !BG.loop && !AUTO.running && !!engBytes && KL.fail < 3;
function klKick() { if (!KL.loop && klMay()) klLoop().catch((e) => { KL.fail++; engLog({ k: 'kl', msg: String((e && e.message) || e).slice(0, 120) }); }); }
function klDraw(id, text) { document.querySelectorAll('#pastlist .lookitem').forEach((b) => { if (b.dataset.id === id) b.querySelector('.lookval').textContent = text; }); }
// 表のエンジンで、その場面が比べられるかだけを見る（すぐ戻す）
function klCheck(h, K) {
  const sel0 = sel, mode0 = mode;   // 打ちかけの局で選んでいた牌・宣言の途中は、そのまま残す
  try {
    if (!replayOk(h)) return 'old';
    ex.api_set_ndecs(K); S = readState();
    const f = riFacts([h.decs[K], h.sugs[K]], (h.kd || [])[K]); f.keep = riKeep();
    return riNg(f) ? 'ng' : '';
  } finally { restoreLiveEngine(); sel = sel0; mode = mode0; }
}
async function klLoop() {
  KL.loop = true;
  let w = null, url = '', cur = '';
  const ask = (m) => new Promise((res, rej) => {
    const tm = setTimeout(() => rej(new Error('timeout')), EVW_WAIT);
    w.onmessage = (e) => { clearTimeout(tm); if (e.data && e.data.ok) res(e.data); else rej(new Error((e.data && e.data.err) || 'bad reply')); };
    w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); clearTimeout(tm); rej(new Error((e && e.message) || 'worker error')); };
    w.postMessage(m);
  });
  let some = false;
  try {
    while (klMay()) {
      const hs = viewHands().slice(-40), job = lookScenes(hs, 1).concat(lookScenes(hs, -1)).sort((x, y) => Date.parse(y.h.t) - Date.parse(x.h.t) || y.K - x.K).find((x) => !klState(x.h, x.K));
      if (!job) { const p = document.querySelector('#pastlist .looksay'); if (p && some) p.textContent = KL_DONE; break; }
      some = true;
      const { h, K } = job, id = klId(h, K), ng = klCheck(h, K);
      if (ng) { klPut(id, { kind: ng }); klDraw(id, klSay(klState(h, K) || { k: ng }, h, K)); continue; }
      if (!w) { url = URL.createObjectURL(new Blob([BGW_SRC], { type: 'text/javascript' })); w = new Worker(url); await ask({ t: 'boot', bytes: engBytes }); }
      if (cur !== hk3(h)) {
        const a = await ask({ t: 'hand', st: { seed: [h.seed[0] >>> 0, h.seed[1] >>> 0], pol: evSeatPol(h.pol, h.hs | 0, h.decs), ep: evPolRec(h), mn: (h.mn | 0) & 3, d: h.d, h: h.h, k: h.k, hs: h.hs, decs: h.decs, delta: h.delta } });
        if (a.bad) { klPut(id, { kind: 'old' }); klDraw(id, klSay({ k: 'old' }, h, K)); continue; }
        cur = hk3(h);
      }
      const r = { src: 'past', rec: h, decs: h.decs, sugs: h.sugs }, kept = evKeep(r), acc = kept.ev[K] = kept.ev[K] || evNew();
      while (!acc.done && klMay()) {
        const c = acc.c, o = (await ask({ t: 'ev', d: 1, a: [K, h.decs[K], h.sugs[K], EV_CHUNK, (kept.seed + K * 7919 + c * 104729) >>> 0] })).o;
        if (acc.c !== c) break;   // 待つ間に振り返りの方が進めた：続きから
        evAdd(acc, o);
        klDraw(id, `解析中 ${evPct(acc)}%`);
        await sleep(10);
      }
      if (acc.done) { klPut(id, evJudge(acc)); klDraw(id, klSay(klState(h, K) || Object.assign(evJudge(acc), { k: evJudge(acc).kind }), h, K)); }
    }
    KL.fail = 0;
  } finally { KL.loop = false; if (w) w.terminate(); if (url) URL.revokeObjectURL(url); }
}
document.addEventListener('visibilitychange', () => klKick());
const klSoon = () => setTimeout(klKick, 300);   // 画面を開き終えてから
// ==== 理由 ====
// 理由：2つの選び方の「機械で数えられる事実」を並べ（riFacts）、打ち比べの内わけと向きが合う事実だけを理由の文にする（riWhy）。
//   合う事実が無い時は、作り話をしない（「手の形だけでは説明しきれない差です」）。シャンテン数・受け入れ・待ち・放銃率は、エンジンの値（S.opts）をそのまま使う。
//   エンジンに無い物（鳴いた後の形、次の形の広さ、国士のシャンテン数）だけ、ここで数える
const RI_MEMO = new Map();
// いまのルールで替わる所（riFacts が場面ごとに入れる）。
//   north：北を面子・雀頭・受け入れ・役牌に数えるか（五等は抜く牌なので数えない）　round：場風　han：翻が違う役 [門前, 鳴き]
//   quadYm：七対子の4枚使い2組以上が役満か　multi：役満が重なるか
const RI_ROCKET = { north: false, round: 20, han: {}, quadYm: false, multi: true };
let RI = RI_ROCKET;
function riRule() {
  if (!northPlain()) return RI_ROCKET;
  const e = new Int32Array(ex.memory.buffer, ex.api_extra(), 9), zan = e[0] === 3;
  return { north: true, round: e[8] * 2 < e[3] ? 20 : 21, han: { チャンタ: [2, 1], 純チャン: [3, 2], '4枚使い': zan ? [0, 0] : [1, 1] }, quadYm: !zan, multi: !zan };
}
// 1色ぶん（9種）の取り方：[面子, 搭子・対子の数, 雀頭あり] の全部
function riSuit(c, run) {
  const key = (run ? 'r' : 'h') + c.join('');
  let r = RI_MEMO.get(key);
  if (r) return r;
  const best = new Map(), a = c.slice();
  const go = (i, m, t, p) => {
    while (i < 9 && !a[i]) i++;
    if (i >= 9) { const k = m * 2 + p, q = best.get(k); if (q === undefined || q < t) best.set(k, t); return; }
    const use = (d, f) => { d.forEach((j) => a[j]--); f(); d.forEach((j) => a[j]++); };
    if (a[i] >= 3) use([i, i, i], () => go(i, m + 1, t, p));
    if (a[i] >= 2) { if (!p) use([i, i], () => go(i, m, t, 1)); use([i, i], () => go(i, m, t + 1, p)); }
    if (run) {
      if (i < 7 && a[i + 1] && a[i + 2]) use([i, i + 1, i + 2], () => go(i, m + 1, t, p));
      if (i < 8 && a[i + 1]) use([i, i + 1], () => go(i, m, t + 1, p));
      if (i < 7 && a[i + 2]) use([i, i + 2], () => go(i, m, t + 1, p));
    }
    use([i], () => go(i, m, t, p));
  };
  go(0, 0, 0, 0);
  r = [...best].map(([k, t]) => [k >> 1, t, k & 1]);
  if (RI_MEMO.size > 20000) RI_MEMO.clear();
  RI_MEMO.set(key, r);
  return r;
}
// 種類ごとの枚数 c（27）と鳴いた数から、シャンテン数。五等では、北（23）は面子に数えない（抜く牌）
function riShN(c, called) {
  const h = c.slice(18, 27); if (!RI.north) h[5] = 0;
  const parts = [riSuit(c.slice(0, 9), true), riSuit(c.slice(9, 18), true), riSuit(h, false)];
  let best = 8;
  for (const x of parts[0]) for (const y of parts[1]) { const p = x[2] + y[2]; if (p > 1) continue; for (const z of parts[2]) {
    const q = p + z[2]; if (q > 1) continue;
    const m = Math.min(4, x[0] + y[0] + z[0] + called), t = Math.min(4 - m, x[1] + y[1] + z[1]);
    best = Math.min(best, 8 - 2 * m - t - q);
  } }
  return best;
}
function riShC(c) { let p = 0; c.forEach((n, i) => { if (i !== 23 || RI.north) p += n >> 1; }); return 6 - Math.min(p, 7); }   // 同じ牌4枚は、対子2組に使える（4枚使い七対子。エンジンと同じ）
const RI_KOK = [0, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26];
function riShK(c) { let k = 0, p = 0; RI_KOK.forEach((i) => { if (c[i]) k++; if (c[i] >= 2) p = 1; }); return 13 - k - p; }
const riSh = (c, called) => (called ? riShN(c, called) : Math.min(riShN(c, 0), riShC(c)));
const riCnt = (ts) => { const c = new Array(27).fill(0); ts.forEach((t) => { const k = tileKind(t); if (k < 27) c[k]++; }); return c; };
// 待ち牌を、手 c と鳴いた牌で4枚とも自分で使っている形（ノーテン）か。k・g＝いま鳴くか槓をする牌と、その枚数
function riTsukai(c, called, sh, melds, k, g) {
  if (sh !== 0) return false;
  const n = c.slice(); melds.forEach((m) => m.tiles.forEach((t) => { n[tileKind(t)]++; })); if (k >= 0) n[k] += g;
  let any = false;
  for (let w = 0; w < 27; w++) { if (w === 23 && !RI.north) continue; c[w]++; const hit = riSh(c, called) < 0; c[w]--; if (hit) { any = true; if (n[w] < 4) return false; } }
  return any;
}
// 受け入れ（種類のビットと、見えていない枚数）
function riUke(c, called, sh, rem) {
  let mask = 0, n = 0;
  for (let w = 0; w < 27; w++) { if ((w === 23 && !RI.north) || rem[w] <= 0) continue; c[w]++; if (riSh(c, called) < sh) { mask |= 1 << w; n += rem[w]; } c[w]--; }
  return { mask, n };
}
// 有効牌を1枚引いた後、いちばん広く取った時の受け入れ（1シャンテンなら、テンパイした時の待ち）の平均
function riNext(c, called, sh, rem) {
  const u = riUke(c, called, sh, rem);
  if (sh < 1 || !u.n) return null;
  let s = 0;
  for (let w = 0; w < 27; w++) {
    if (!((u.mask >>> w) & 1)) continue;
    const r2 = rem.slice(); r2[w]--; c[w]++;
    let best = 0;
    for (let d = 0; d < 27; d++) { if (!c[d]) continue; c[d]--; if (riSh(c, called) === sh - 1) best = Math.max(best, riUke(c, called, sh - 1, r2).n); c[d]++; }
    c[w]--; s += best * rem[w];
  }
  return s / u.n;
}
// 手替わり：引いてもシャンテン数は進まないが、1枚入れ替えると受け入れ（テンパイなら待ち）が増える牌の、見えていない枚数。3枚以上増える分だけを n3 に
function riTega(c, called, sh, uke, mask, rem) {
  let n = 0, n3 = 0;
  for (let w = 0; w < 27; w++) {
    if ((w === 23 && !RI.north) || rem[w] <= 0 || ((mask >>> w) & 1)) continue;
    const r2 = rem.slice(); r2[w]--; c[w]++;
    let best = 0;
    for (let d = 0; d < 27; d++) { if (!c[d] || d === w) continue; c[d]--; if (riSh(c, called) === sh) best = Math.max(best, riUke(c, called, sh, r2).n); c[d]++; }
    c[w]--;
    if (best > uke) n += rem[w];
    if (best >= uke + 3) n3 += rem[w];
  }
  return { n, n3 };
}
// 門前の手 c（14枚ぶん、和了牌 k を入れた後）の役と翻（リーチ・ツモ・ドラは入れない）。いちばん高い取り方。wind＝役牌の種類（重なれば2つ）
//   エンジンの役の翻（oyh）と、待ちごとの最小が合う時だけ使う（riYakuOf）。暗槓のある手は数えない
const RI_YN = [['平和', 1], ['一盃口', 1], ['タンヤオ', 1], ['役牌', 1], ['七対子', 2], ['4枚使い', 4], ['対々和', 2], ['三暗刻', 2], ['三色同刻', 2], ['小三元', 2], ['混老頭', 2], ['一気通貫', 2], ['三連刻', 2], ['三風刻', 2], ['二盃口', 3], ['混一色', 3], ['チャンタ', 4], ['清一色', 6], ['純チャン', 6], ['小車輪', 6]];
const RI_YH = new Map(RI_YN), riHan0 = (n) => (RI.han[n] ? RI.han[n][0] : RI_YH.get(n));   // riHan0：門前の翻（いまのルール）
//   fix：鳴いた刻子・槓 [{ k, an：暗槓か }]。鳴いた手では、門前だけの役を付けず、下がる翻で数える
const RI_YO = new Map([['混一色', 2], ['チャンタ', 2], ['純チャン', 4], ['清一色', 5], ['一気通貫', 1]]);
function riWin(c, k, wind, fix = []) {
  const opened = fix.some((x) => !x.an), YH = (n) => (RI.han[n] ? RI.han[n][opened ? 1 : 0] : opened && RI_YO.has(n) ? RI_YO.get(n) : RI_YH.get(n)), has = (f) => c.some((n, i) => n && f(i)) || fix.some((x) => f(x.k)), end = (i) => i >= 18 || i % 9 === 0 || i % 9 === 8, z = has((i) => i >= 20), suits = has((i) => i < 9) + has((i) => i >= 9 && i < 18) + has((i) => i === 18 || i === 19);
  let best = null, suanko = false, san = false;
  const ym = new Set();   // ロンでも付く役満
  if (suits === 0) ym.add('字一色'); if (!has((i) => ![10, 11, 12, 14, 16, 25].includes(i))) ym.add('緑一色'); if (!z && !has((i) => !end(i))) ym.add('清老頭');
  if (z && has((i) => i === 18 || i === 19) && suits === 1) ym.add('萬子の混一色');
  let form = false;
  const put = (y) => { const h = y.reduce((p, n) => p + YH(n), 0); if (!best || h > best.han) best = { han: h, y }; };
  const flush = (y) => { if (suits === 1) y.push(z ? '混一色' : '清一色'); };
  if (!fix.length && riShC(c) === -1) {
    const y = ['七対子']; c.forEach((n) => { if (n === 4 && YH('4枚使い')) y.push('4枚使い'); });
    if (RI.quadYm && y.length > 2) ym.add('4枚使い2組の七対子');
    if (!has(end)) y.push('タンヤオ'); if (!has((i) => !end(i))) y.push('混老頭');
    form = true; if (suits === 1 && !z) ym.add('大車輪');
    if (suits === 1 && z) put(['小車輪', ...(RI.north ? y.slice(1) : [])]); else { flush(y); put(y); }
  }
  const a = c.slice(), sets = fix.map((x) => [0, x.k]), nOpen = fix.filter((x) => !x.an).length;
  const done = (pr) => {
    const runs = sets.filter((x) => x[0]), tri = sets.filter((x) => !x[0]).map((x) => x[1]), y0 = [];
    if (!has(end)) y0.push('タンヤオ');
    if (pr >= 20 && [24, 25, 26].filter((i) => tri.includes(i)).length === 2 && pr >= 24) y0.push('小三元');
    wind.forEach((w) => { if (tri.includes(w)) y0.push('役牌'); });
    const rs = runs.map((x) => x[1]).sort((p, r) => p - r), dup = rs.length === 4 && rs[0] === rs[1] && rs[2] === rs[3] ? 2 : rs.some((x, i) => i && x === rs[i - 1]) ? 1 : 0;
    if (dup && !opened) y0.push(dup === 2 ? '二盃口' : '一盃口');
    if ([0, 9].some((o) => [0, 3, 6].every((d) => rs.includes(o + d)))) y0.push('一気通貫');
    if (!runs.length) y0.push('対々和');
    if ((tri.includes(0) && tri.includes(9) && tri.includes(18)) || (tri.includes(8) && tri.includes(17) && tri.includes(19))) y0.push('三色同刻');
    if (tri.some((t) => t < 18 && t % 9 < 7 && tri.includes(t + 1) && tri.includes(t + 2))) y0.push('三連刻');
    if ([20, 21, 22, 23].filter((t) => tri.includes(t) && (t !== 23 || RI.north)).length === 3) y0.push('三風刻');
    if (!has((i) => !end(i))) y0.push('混老頭');
    else if (end(pr) && tri.every(end) && rs.every((x) => x % 9 === 0 || x % 9 === 6)) y0.push(z ? 'チャンタ' : '純チャン');
    flush(y0);
    form = true;
    if ([24, 25, 26].every((t) => tri.includes(t))) ym.add('大三元');
    const w4 = [20, 21, 22, 23].filter((t) => tri.includes(t)).length; if (w4 === 4) ym.add('大四喜'); else if (w4 === 3 && pr >= 20 && pr <= 23) ym.add('小四喜');
    if (tri.some((t) => t < 18 && t % 9 < 6 && [1, 2, 3].every((e) => tri.includes(t + e)))) ym.add('四連刻');
    if (!fix.length && suits === 1 && !z && pr < 18) { const o = pr < 9 ? 0 : 9; if (c[o] >= 3 && c[o + 8] >= 3 && [1, 2, 3, 4, 5, 6, 7].every((e) => c[o + e])) ym.add('九蓮宝燈'); }
    // 和了牌がどの面子に入るか
    const opts = []; if (pr === k) opts.push('p'); if (tri.includes(k) && !fix.some((x) => x.k === k)) opts.push('t'); rs.forEach((x) => { if (x <= k && k <= x + 2) opts.push(x); });
    for (const o of new Set(opts)) {
      const y = y0.slice(), ct = tri.length - nOpen, anko = ct - (o === 't' ? 1 : 0);
      if (ct === 4) { suanko = true; if (o === 'p') ym.add('四暗刻'); }   // ツモなら四暗刻（単騎なら、ロンでも）
      if (ct === 3 && anko < 3) san = true;   // ツモなら三暗刻
      if (anko === 3) y.push('三暗刻');
      if (!opened && rs.length === 4 && typeof o === 'number' && !wind.includes(pr) && ((k === o && k % 9 !== 6) || (k === o + 2 && k % 9 !== 2))) y.push('平和');
      put(y);
    }
  };
  const go = (i, pr) => {
    while (i < 27 && !a[i]) i++;
    if (i >= 27) { if (pr >= 0 && sets.length === 4) done(pr); return; }
    if (a[i] >= 3) { a[i] -= 3; sets.push([0, i]); go(i, pr); sets.pop(); a[i] += 3; }
    if (a[i] >= 2 && pr < 0) { a[i] -= 2; go(i, i); a[i] += 2; }
    if (i < 18 && i % 9 < 7 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; sets.push([1, i]); go(i, pr); sets.pop(); a[i]++; a[i + 1]++; a[i + 2]++; }
  };
  go(0, -1);
  if (form && ym.size) best = { han: 13 * (RI.multi ? ym.size : 1), y: best ? best.y : [] };
  return best && { ...best, ym: form ? [...ym] : [], suanko, san: san && !best.y.includes('三暗刻') };
}
// テンパイの手 c（13枚）の役：どの待ちでも付く役 all、待ちごとの翻の最小 min・最大 max、ツモなら四暗刻になる待ちがあるか su
function riYakuOf(c, waits, wind, rem, fix) {
  const r = { min: 99, max: 0, all: null, su: false, avg: 0, n: 0, sh: new Map(), no: 0, sm: 0, ok: 0, ts: false, ym: 0, yn: new Set() };   // sm：ツモなら四暗刻になる待ち
  for (let k = 0; k < 27; k++) {
    if (!((waits >>> k) & 1)) continue;
    c[k]++; const w = c[k] <= 4 ? riWin(c, k, wind, fix) : null; c[k]--;
    if (!w) continue;
    const m = Math.max(0, rem[k]);
    r.min = Math.min(r.min, w.han); if (!w.han) r.no |= 1 << k;
    if (!m) continue;
    if (w.ym.length) { r.ym |= 1 << k; w.ym.forEach((y) => r.yn.add(y)); }
    r.max = Math.max(r.max, w.han); if (w.suanko) { r.su = true; r.sm |= 1 << k; } else if (w.san) r.s3 = true; if (w.han) r.ok |= 1 << k; else if (w.san) r.ts = true;
    r.all = r.all ? r.all.filter((y) => w.y.includes(y)) : w.y.slice();
    r.n += m; r.avg += m * w.han; new Set(w.y).forEach((y) => r.sh.set(y, (r.sh.get(y) || 0) + m));
  }
  if (r.n) { r.avg /= r.n; r.sh.forEach((v, y) => r.sh.set(y, v / r.n)); }
  return r;
}
// 1・2シャンテンの門前の手 c（13枚）：いちばん広く取り続けてテンパイした時（同じ広さなら高い方）の役の翻の平均と、役ごとの付く割合
function riPro(c, waits, wind, rem, sh) {
  const p = { avg: 0, sh: new Map() }; let N = 0;
  for (let w = 0; w < 27; w++) {
    if (!((waits >>> w) & 1) || rem[w] <= 0) continue;
    const r2 = rem.slice(); r2[w]--; c[w]++; let b = null;
    for (let d = 0; d < 27; d++) { if (!c[d]) continue; c[d]--; if (riSh(c, 0) === sh - 1) { const u = riUke(c, 0, sh - 1, r2); if (u.n && (!b || u.n >= b.n)) { const y = sh > 1 ? riPro(c, u.mask, wind, r2, sh - 1) : riYakuOf(c, u.mask, wind, r2); if (y && (!b || u.n > b.n || y.avg > b.y.avg)) b = { n: u.n, y }; } } c[d]++; }
    c[w]--;
    if (b) { N += rem[w]; p.avg += rem[w] * b.y.avg; b.y.sh.forEach((v, y) => p.sh.set(y, (p.sh.get(y) || 0) + v * rem[w])); }
  }
  if (!N) return null;
  p.avg /= N; p.sh.forEach((v, y) => p.sh.set(y, v / N));
  return p;
}
// 種類の並び：3・6筒、4索、一・九萬、東
function riKinds(mask) {
  const out = [], g = (from, n, f, suf) => { const a = []; for (let i = 0; i < n; i++) if ((mask >>> (from + i)) & 1) a.push(f(i)); if (a.length) out.push(a.join('・') + suf); };
  g(0, 9, (i) => i + 1, '筒'); g(9, 9, (i) => i + 1, '索'); g(18, 2, (i) => '一九'[i], '萬');
  for (let k = 20; k < 27; k++) if ((mask >>> k) & 1) out.push(KIND_JA[k]);
  return out.join('・');
}
const riCount = (m, rem) => { let n = 0; for (let k = 0; k < 27; k++) if ((m >>> k) & 1) n += Math.max(0, rem[k]); return n; };
function riRemain(me) {   // 自分から見えていない枚数（27種）。盤に見えている物だけで数える
  const r = new Array(27).fill(4), sub = (t) => { const k = t >= 0 ? tileKind(t) : 99; if (k < 27) r[k]--; };
  me.hand.forEach(sub); S.dora.forEach(sub);
  S.players.forEach((p) => { p.river.forEach(sub); p.pulled.forEach(sub); p.melds.forEach((m) => m.tiles.forEach((t, j) => { if (m.from < 0 || m.type === 2 || t !== m.got) sub(t); })); });
  return r;
}
function riTile(t) {   // 1枚の値打ち：ドラの数・色の祝儀
  const n = tileName(t), k = tileKind(t);
  return { t, k, dora: S.dora.filter((d) => d < 108 && doraNext(tileKind(d)) === k).length, gold: /5g$/.test(n), pur: /5r$/.test(n) };
}
// 自分から見えていない待ちの牌のうち、ドラか色の5（金・紫）の枚数
function riHot(waits, me) {
  const seen = new Set(), sub = (t) => { if (t >= 0) seen.add(t); };
  me.hand.forEach(sub); S.dora.forEach(sub); S.players.forEach((p) => { p.river.forEach(sub); p.pulled.forEach(sub); p.melds.forEach((m) => m.tiles.forEach(sub)); });
  const h = { n: 0, dora: false, col: false };
  for (let k = 0; k < 27; k++) if ((waits >>> k) & 1) for (let c = 0; c < 4; c++) if (!seen.has(k * 4 + c)) { const t = riTile(k * 4 + c), col = t.gold || t.pur; if (t.dora || col) { h.n++; if (t.dora) h.dora = true; if (col) h.col = true; } }
  return h;
}
// 場面の事実。codes＝[あなた, bot]、kind＝1 打牌／2 鳴きへの返事。S はその場面の状態
function riFacts(codes, kind) {
  RI = riRule();
  const me = S.players[S.human], called = me.melds.length, others = S.players.filter((p, i) => i !== S.human), rem = ex.api_remain ? Array.from(new Int32Array(ex.memory.buffer, ex.api_remain(), 27)) : riRemain(me);
  const seat = 20 + (S.human - S.dealer + 3) % 3, wind = RI.north ? [RI.round, seat, 23, 24, 25, 26] : [20, seat, 24, 25, 26], yaku = new Set(wind);
  const f = { ri: others.filter((p) => p.riichi).length, call: others.some((p) => p.melds.length >= 2), menzen: !me.melds.some((m) => m.type !== 2), kok: false, x: [], ask: kind >= 3 ? kind : 0, ron: S.pfrom >= 0, rii: !!me.riichi };
  const all = riCnt(me.hand), koku = RI.north ? RI_KOK.filter((k) => all[k]).length >= KOKUSHI_FROM : S.manual, openHit = (k, o) => !(o && o.can) && others.some((p) => p.riichi && p.open && ((p.tenpai >>> k) & 1));   // o.can＝エンジンが切れると言う牌（オープンした人がフリテンの間は、当たり牌でもロンされない）   // オープンリーチの見えている待ち（エンジンの放銃率は、この分を数えない）
  f.te = all; f.wind = wind;
  for (const [i, code] of codes.entries()) {
    const x = { code, name: describe(code, kind).replace('を切って', '切り').replace('リーチ', 'リーチ') };
    if (kind >= 3) x.odd = true;   // 和了するか・リーチの後にカンするか：手の形は比べない
    else if (kind === 2) {
      const c = all.slice(), k = tileKind(S.ptile);
      x.tile = null; x.call = code;
      if (code === 0) { x.sh = riSh(c, called); const u = riUke(c, called, x.sh, rem); x.uke = u.n; x.waits = u.mask; x.used = riTsukai(c, called, x.sh, me.melds, -1, 0); x.men = f.menzen; x.next = riNext(c, called, x.sh, rem); Object.assign(x, riOpen(!f.menzen && x.sh === 0, c, me.melds, -1, wind, u.mask, rem)); }
      else if (code === 1) {
        c[k] -= 2; let best = null; x.men = false;
        for (let d = 0; d < 27; d++) { if (!c[d]) continue; c[d]--; const sh = riSh(c, called + 1), u = riUke(c, called + 1, sh, rem); if (!best || sh <= best.sh) { const o = riOpen(sh === 0, c, me.melds, k, wind, u.mask, rem), w = sh || o.noyk ? u.n : o.none ? 0 : riCount(o.part || u.mask, rem); if (!best || sh < best.sh || w > best.w || (w === best.w && u.n > best.uke)) best = { sh, w, uke: u.n, waits: u.mask, used: riTsukai(c, called + 1, sh, me.melds, k, 3), next: riNext(c, called + 1, sh, rem), ...o }; } c[d]++; }
        Object.assign(x, best); x.yk = yaku.has(k) ? k : -1;
      } else if (code === 2) { c[k] -= 3; Object.assign(x, riKan(c, me.melds, k, called + 1, false, yaku, rem)); x.yk = yaku.has(k) ? k : -1; }
      else x.odd = true;
      if (code) { x.got = k; if (x.yk < 0) x.hope = riHope(c, me.melds, k, yaku, rem); }
      if (f.menzen && koku && riShK(all) <= (x.sh ?? 9)) f.kok = true;
    } else if (code < 3000) {
      const t = code % 1000, o = S.opts.tiles.find((v) => v.t === t) || S.opts.tiles.find((v) => tileKind(v.t) === tileKind(t)), c = all.slice(), k = tileKind(t);
      c[k]--;
      Object.assign(x, { tile: riTile(t), fl: Math.floor(code / 1000), sh: o.shanten, uke: o.uke, waits: o.waits, pm: openHit(k, o) ? 1000 : o.pt, ohan: o.ohan, oyh: o.oyh, men: f.menzen, dead: northDead(o), nocount: noCountAfter(o), used: usedUp(o) });
      x.next = riNext(c, called, x.sh, rem);
      x.tega = x.sh <= 2 && !x.fl ? riTega(c, called, x.sh, x.uke, x.waits, rem) : null;   // リーチの後は手を替えられない
      Object.assign(x, riOpen(!f.menzen && x.sh === 0, c, me.melds, -1, wind, x.waits, rem));
      x.furi = x.sh === 0 && furiAfter(t, x.waits);   // 切った後の待ちがフリテン：リーチでもダマでも、ロンできない
      x.str = x.sh === 0 && x.waits ? waitStrength(o, rem).v : null;
      x.pair = yaku.has(k) && all[k] === 2 ? k : -1;            // 役牌の対子を崩す
      // その牌の働き：対子・暗刻の1枚か、同じ牌も隣（2つ以内）も無い浮き牌か
      x.n = all[k];
      x.lone = all[k] === 1 && (k >= 18 || ![-2, -1, 1, 2].some((d) => { const j = k + d; return j >= 0 && j < 18 && (j < 9) === (k < 9) && all[j]; }));
      x.safe = f.ri ? me.hand.filter((u) => { const q = S.opts.tiles.find((v) => v.t === u) || { pt: 999 }; return u !== t && q.pt <= 10 && !openHit(tileKind(u), q); }).length : null;
      if (f.menzen && koku && riShK(c) <= x.sh) f.kok = true;
      if (c[23] && !RI.north) x.nocount = true;                   // 五等：北を手に残す手（小四喜・大四喜・国士）は、受け入れを数えられない
      Object.assign(x, riYaku(c, me.melds, x.sh === 0 ? x.waits : 0));
      if (!called && x.sh === 0 && (RI.north || !c[23])) { const y = riYakuOf(c, x.waits, wind, rem); if (y.min < 99) { x.yo = y; x.yok = !o.oyh || (y.min >= 13 ? o.oyh >= 13 : y.min === o.oyh - 1); } }   // yok：エンジンの役の翻と合う（リーチできない牌は 0 で、照らせない）
      if (!called && (RI.north || !c[23]) && (x.sh === 1 || (x.sh === 2 && S.opts.shanten <= 1))) x.pro = riPro(c, x.waits, wind, rem, x.sh);   // 2シャンテンは、相手の手が1シャンテンの時だけ（数えるのに時間がかかる）
    } else if (code >= 5000 && code < 7000) {   // 暗槓（5000＋種類）・加槓（6000＋種類）
      const c = all.slice(), k = code % 1000, an = code < 6000;
      c[k] -= an ? 4 : 1; Object.assign(x, riKan(c, me.melds, an ? k : -1, called + (an ? 1 : 0), an && f.menzen, yaku, rem)); x.tile = null;
    } else x.odd = true;
    f.x.push(x);
  }
  // 和了れる枚数：待ちの残り。鳴いて役が付かない待ちは数えない。0 なら、テンパイでも和了れない
  f.x.forEach((x) => { if (x.sh === 0 && x.noyk && !x.uke) x.noyk = false;   // 待ちが1枚も残っていなければ、役を確かめなくても和了れない
    if (x.sh === 0 && !x.noyk) { x.win = x.none ? 0 : riCount(x.part || x.waits, rem); x.hot = riHot(x.part || x.waits, me); } });
  // 片方にだけ残る受け入れ
  if (f.x.every((x) => x.waits !== undefined)) f.x.forEach((x, i) => { x.only = x.waits & ~f.x[1 - i].waits; x.onlyN = 0; for (let k = 0; k < 27; k++) if (rem[k] <= 0) x.only &= ~(1 << k); for (let k = 0; k < 27; k++) if ((x.only >>> k) & 1) x.onlyN += Math.max(0, rem[k]); });
  f.rem = rem;
  f.seat = seat; f.wind = wind; f.left = S.left;   // 自風と、山の残り
  // 迷いを見立てる材料（12/26）：リーチしている人（親か、オープンか）、自分が親か、残りの自分のツモ（この後に鳴き・抜き・和了が無い時の回数）。今の文にはまだ使わない
  f.riP = S.players.map((p, i) => ({ i, oya: i === S.dealer, open: !!p.open, on: i !== S.human && !!p.riichi })).filter((p) => p.on);
  f.oya = S.human === S.dealer;
  const gap = kind === 2 ? (S.human - S.pfrom + 3) % 3 : 3;   // 次の自分のツモまでに引く枚数（自分の番に切った後は3枚め、鳴かない時は切った人からの順）
  //   槓は山が2枚減るので、先に引く。すぐ引く嶺上の1枚は、この回数に入れない
  f.tsumo = [0, 1].map((i) => { const c = codes[i], g = kind === 2 && c ? 3 : gap, kan = kind === 2 ? c === 2 : c >= 5000 && c < 7000; return Math.max(0, Math.floor((S.left - (kan ? 2 : 0) - g) / 3) + 1); });   // [あなた, bot]。鳴くと、その後に切るので3枚め
  f.koto = kind < 3 ? riKoto(f, kind) : [null, null];
  return f;
}
// 手の全部の牌がそろっている役の形：タンヤオ・混一色・清一色（テンパイなら、待ちも含めて）
// 鳴いたテンパイに、はっきり分かる役があるか（役牌・タンヤオ・染め・対々）。無い時は、テンパイを理由に使わない（役なしで和了れないかもしれない）
// 鳴いた手のテンパイの役。part＝和了れる待ち（一部だけの時）、none＝どの待ちにも役が無い、noyk＝数えられない（ツモの三暗刻だけが頼りの待ちがある）
function riOpen(on, c, melds, pon, wind, waits, rem) {
  if (!on) return { noyk: false, none: false, part: 0 };
  const fix = melds.map((m) => ({ k: tileKind(m.tiles[0]), an: m.type === 2 })).concat(pon >= 0 ? [{ k: pon, an: false }] : []), r4 = rem.map(() => 1), all = riYakuOf(c, waits, wind, r4, fix), yo = riYakuOf(c, waits, wind, rem, fix);
  if (all.ts) return { noyk: true, none: false, part: 0 };
  return { noyk: false, none: !all.ok, part: all.ok && all.ok !== waits ? all.ok : 0, cy: yo };
}
// 槓をした後の形（嶺上牌を引く前）
function riKan(c, melds, k, called, men, yaku, rem) {
  const sh = riSh(c, called), u = riUke(c, called, sh, rem);
  return { kan: true, men, sh, uke: u.n, waits: u.mask, used: riTsukai(c, called, sh, melds, k, 4), next: riNext(c, called, sh, rem), ...riOpen(!men && sh === 0, c, melds, k, [...yaku], u.mask, rem) };
}
// 鳴いた後、まだ役が決まっていない時に、見えている役の道：これから鳴ける役牌の対子、手の全部がそろっている役
function riHope(c, melds, k, yaku, rem) {
  if (melds.some((m) => yaku.has(tileKind(m.tiles[0]))) || [...yaku].some((y) => c[y] >= 3)) return null;
  const y = riYaku(c, melds.concat([{ tiles: [k * 4] }]), 0), pr = [...yaku].filter((w) => c[w] === 2 && rem[w] > 0);
  return { pr: pr.reduce((p, w) => p | (1 << w), 0), full: y.chin ? '清一色' : y.one ? '混一色' : y.tan ? 'タンヤオ' : '' };
}
function riYaku(c, melds, waits) {
  const n = c.slice(); melds.forEach((m) => m.tiles.forEach((t) => { const k = tileKind(t); if (k < 27) n[k]++; }));
  for (let k = 0; k < 27; k++) if ((waits >>> k) & 1) n[k]++;
  const has = (f) => n.some((x, k) => x && f(k)), sp = has((k) => k < 9), ss = has((k) => k >= 9 && k < 18), sm = has((k) => k === 18 || k === 19), z = has((k) => k >= 20);
  return { tan: !has((k) => k >= 18 || k % 9 === 0 || k % 9 === 8), one: sp + ss + sm === 1, chin: sp + ss + sm === 1 && !z };
}
// 解説の放銃率（x.pm）は、ヒントと同じ、実際に合わせた値（readState の pt）
const riPct = (pm) => (pm <= 0 ? '0%' : pm < 5 ? '1%未満' : `${Math.round(pm / 10)}%`);
const riShape = (x) => (x.none ? `${riKinds(x.waits)}待ちで役の無いテンパイ` : x.sh === 0 ? `${riKinds(x.waits)}待ち${x.part ? '' : `${x.uke}枚`}のテンパイ${x.part ? `（和了れるのは${riKinds(x.part)}だけで、${x.win}枚）` : ''}` : `${x.sh}シャンテン`);
// 事実を「どちらに良いか」つきの文の部品にする。g：spd＝早さ、val＝打点、safe＝放銃。big＝大きな差も説明できる強さ
const riAct = (x) => (x.kan ? describe(x.code, 1).replace('を', 'の') : describe(x.code, 2));   // 「一萬の暗槓」「ポン」「スルー」
function riList(f) {
  const [a, b] = f.x, out = [], add = (g, key, w, big, text, short, adv, weak) => out.push({ g, key, w, big, weak: !!weak, text, short, adv: adv || RI_ADV[key === 'uke' && a.sh === 0 ? 'ukeT' : key] });
  if (a.odd || b.odd || a.nocount || b.nocount) return out;
  const N = (x) => (x.tile ? (a.tile && b.tile && a.tile.k === b.tile.k && a.fl !== b.fl ? ['ダマ', 'リーチ', 'オープンリーチ'][x.fl] : `${tileLabel(x.tile.t)}切り`) : riAct(x)), V = (x) => (x.tile ? `${tileLabel(x.tile.t)}を切ると` : x.call ? `${KIND_JA[x.got]}を${x.call === 2 ? '大明槓すると' : '鳴くと'}` : x.kan ? `${describe(x.code, 1)}すると` : 'スルーすると');
  const W = (x) => (x.n === 2 || x.n === 3 ? `${tileLabel(x.tile.t)}の${x.n === 2 ? '対子' : '暗刻'}を崩すと` : V(x));   // 対子・暗刻を崩す時は、そう言う
  const pair = (v) => [f.x[v], f.x[1 - v]];
  if (a.noyk || b.noyk) { /* 役が確かめられないテンパイ：早さの事実は使わない */ } else if (a.sh !== b.sh && (a.win === 0 || b.win === 0)) {
    const v = a.win === 0 ? 1 : 0, [x, y] = pair(v);   // 待ちが1枚も残っていないテンパイは、進んでいると数えない
    add('spd', 'dead', v, true, `${V(y)}${y.used ? '、待ち牌を4枚とも自分で使っているため、ノーテンです' : `テンパイですが、${y.none ? '役が無いので和了れません' : `${y.part ? '和了れる' : '待ち' + (y.waits ? 'の' : '牌')}${riKinds(y.part || y.waits)}は1枚も残っていません`}`}。${V(x)}${x.sh}シャンテンで、受け入れは${x.uke}枚です。`, '和了れる形');
  } else if (a.sh !== b.sh) {
    const v = a.sh < b.sh ? 0 : 1, [x, y] = pair(v);
    add('spd', 'sh', v, true, x.tile ? `${x.lone ? `${tileLabel(x.tile.t)}は浮き牌で、切っても${x.sh ? `${x.sh}シャンテンのまま` : riShape(x)}です。` : `${V(x)}${riShape(x)}です。`}${y.tile ? W(y) : V(y)}${riShape(y)}${y.kan ? 'です' : 'に戻ります'}。` : `${V(x)}${riShape(x)}です。${y.tile ? W(y) : V(y)}${riShape(y)}${y.call === 0 ? 'のまま' : ''}です。`, 'シャンテン数');
  } else {
    const T0 = a.sh === 0, ua = T0 ? a.win : a.uke, ub = T0 ? b.win : b.uke, d = ua - ub, v = d > 0 ? 0 : 1, [x, y] = pair(v), hi = Math.max(ua, ub), D = Math.abs(d), pt = (z) => (z.part ? `（和了れるのは${riKinds(z.part)}だけ）` : '');
    if (T0) {
      // 枚数は、そのまま書く（少ない待ちでは、1枚の差が大きい）
      if (!!x.none !== !!y.none && x.win) add('spd', 'dead', v, true, `${V(y)}${riKinds(y.waits)}待ちのテンパイですが、役が無いので和了れません。${V(x)}${riKinds(x.part || x.waits)}の${x.win}枚で和了れます。`, '役の有無', '役がある');
      else if (D && D >= hi * .1) add('spd', 'uke', v, D >= hi * .25, `待ちが、${N(x)}は${riKinds(x.part || x.waits)}の${x.win}枚${pt(x)}、${N(y)}は${riKinds(y.part || y.waits)}の${y.win}枚${pt(y)}です。`, '待ちの枚数', y.win ? '' : '和了れる形が残る');
      // 切られやすさ：1枚あたりの重みが1割以上高く、枚数もかけた値も高い方。枚数が違う時は、違う枚数を書く
      if (a.str && b.str && ua && ub && !a.part && !b.part && a.tile && b.tile) {
        const qa = a.str / ua, qb = b.str / ub, u = qa > qb ? 0 : 1, [p, r] = pair(u), Q = Math.max(qa, qb) / Math.min(qa, qb), R = p.str / r.str;
        if (!p.furi && Q >= 1.1 && (R >= 1.1 || (R >= .95 && Q >= 1.2))) add('spd', 'str', u, R >= 1.25, `${p.win === r.win ? `待ちは、${N(p)}が${riKinds(p.waits)}、${N(r)}が${riKinds(r.waits)}で、どちらも${p.win}枚です。` : `待ちは、${N(p)}が${riKinds(p.waits)}の${p.win}枚、${N(r)}が${riKinds(r.waits)}の${r.win}枚です。`}${riKinds(p.waits)}の方が、切られやすい牌です。`, '待ちの出やすさ', '', R < 1.1);
      }
    } else if (D >= 2 && D >= hi * .1) {
      const lost = x.only, got = y.only && y.onlyN, few = popN(lost) <= 5 && popN(y.only) <= 5;
      add('spd', 'uke', v, D >= hi * .25, `どちらも${a.sh}シャンテンですが、${y.tile ? W(y) : V(y)}${lost && few ? `${riKinds(lost)}の受け入れが消えて、${got ? `${riKinds(y.only)}が増えても、合計は` : ''}` : '受け入れが'}${x.uke}枚から${y.uke}枚に減ります。`, '受け入れの枚数');
    }
    if (a.next !== null && b.next !== null && a.next !== undefined && b.next !== undefined) {
      const e = a.next - b.next, u = e > 0 ? 0 : 1, [p, q] = pair(u), E = Math.abs(e), H = Math.max(a.next, b.next);
      if (E >= (a.sh === 1 ? .5 : .8) && E >= H * .12) add('spd', 'next', u, E >= H * .25, a.sh === 1 ? `テンパイした時の待ちが違います。${N(p)}は平均${p.next.toFixed(1)}枚、${N(q)}は平均${q.next.toFixed(1)}枚です。` : `次の形の広さが違います。1つ進んだ後の受け入れは、${N(p)}が平均${Math.round(p.next)}枚、${N(q)}が平均${Math.round(q.next)}枚です。`, a.sh === 1 ? 'テンパイした時の待ち' : '次の形の広さ');
    }
    if (a.tega && b.tega) { const e = a.tega.n3 - b.tega.n3, u = e > 0 ? 0 : 1, [p, q] = pair(u), T = a.sh ? '受け入れ' : '待ち'; if (Math.abs(e) >= 6 && Math.abs(e) >= .25 * Math.max(a.tega.n3, b.tega.n3)) add('spd', 'tega', u, Math.abs(e) >= 12, `引くと${T}が3枚以上増える牌が、${N(p)}は${p.tega.n3}枚、${N(q)}は${q.tega.n3 || '0'}枚あります。`, '手替わり'); }
  }
  // ロンでも役満になる待ち（四暗刻の単騎・大三元・四連刻など）
  const yOf = (z) => (z.yo && z.yok ? z.yo : z.cy && !z.noyk ? z.cy : null), ymAll = (z) => { const y = yOf(z); return !!y && y.ym !== 0 && riCount(y.ym, f.rem) === riCount(z.waits, f.rem); };
  const ymFact = () => {
    const p = yOf(a), r = yOf(b); if (a.sh || b.sh || !p || !r) return;
    const na = riCount(p.ym, f.rem), nb = riCount(r.ym, f.rem); if (na === nb) return;
    const v = na > nb ? 0 : 1, [x, y] = pair(v), X = yOf(x), Y = yOf(y), nm = [...X.yn].join('と');
    const t = !ymAll(x) ? `${V(x)}、${riKinds(X.ym)}で和了れば${nm}です。` : nm === '四暗刻' ? `${V(x)}四暗刻の単騎待ちで、${x.furi ? 'ツモれば' : 'ロンでも'}役満です。` : `${V(x)}${nm}のテンパイで、どの待ちで和了っても役満です。`;
    add('val', 'ym', v, true, `${t}${Y.ym ? `${V(y)}、${riKinds(Y.ym)}で和了った時だけです。` : Y.sm ? `${V(y)}、${riKinds(Y.sm)}をツモった時だけです。` : `${N(y)}では、${nm}になりません。`}`, '役満');
  };
  if (a.tile && b.tile) {
    const worth = (x) => { const t = x.tile; return t.dora + (t.gold ? 1.5 : 0) + (t.pur ? 2.5 : 0); };
    const wa = worth(a), wb = worth(b);
    if (wa !== wb) { const v = wa < wb ? 0 : 1, y = f.x[1 - v], t = y.tile, w = []; if (t.pur) w.push('紫の5で、1翻と祝儀4枚が消えます'); else if (t.gold) w.push('金の5で、1翻と祝儀2枚が消えます'); if (t.dora) w.push(`ドラ${t.dora > 1 ? t.dora : ''}です`); add('val', 'dora', v, true, `${tileLabel(t.t)}は${w.join('。')}。`, t.pur ? '紫の5' : t.gold ? '金の5' : 'ドラ', `${t.pur ? '紫の5' : t.gold ? '金の5' : 'ドラ'}が${t.pur || t.gold ? '手に' : '1枚多く'}残る`); }
    if (a.sh === b.sh && a.sh <= 1) for (const [q, nm] of [['chin', '清一色'], ['one', '混一色'], ['tan', 'タンヤオ']]) if (a[q] !== b[q]) { const v = a[q] ? 0 : 1; add('val', q, v, q !== 'tan', `${nm}が残るのは、${N(f.x[v])}の方だけです。`, nm); break; }
    ymFact();
    if (a.sh === 0 && b.sh === 0 && a.tile.k !== b.tile.k && a.ohan && b.ohan && !out.some((x) => x.g === 'val' && x.key !== 'hot')) {
      const ok = a.yok && b.yok, dh = a.ohan - b.ohan, su = ok && a.yo.su !== b.yo.su ? (a.yo.su ? 1 : -1) : 0;
      if (dh * su >= 0 && (dh || su)) {
        const v = dh + su > 0 ? 0 : 1, [x, y] = pair(v), nm = (z) => [...new Set(z.yo.all || [])].join('と');
        // 役の名前で差を言えるのは、役の翻の差が、翻数の差の全部の時だけ（ドラの差が混じる時は、翻数で言う）
        if (ok && a.oyh - b.oyh === dh && (nm(x) || x.yo.su)) {
          const X = nm(x), Y = nm(y), Z = (z, t) => (t ? `${t}が付き${z.yo.su ? '、ツモなら四暗刻です' : 'ます'}` : z.yo.su ? 'ツモなら四暗刻です' : !z.yo.max ? 'リーチのほかに役はありません' : z.yo.no ? '役の無い待ちがあります' : '同じ役が付くとは限りません');
          add('val', 'yaku', v, true, `${V(x)}${Z(x, X)}。${V(y)}${Y && Y !== X ? `${Y}だけです` : Z(y, Y)}。`, '役');
        } else if (dh) add('val', 'han', v, true, `リーチをかけた時の翻数が違います。${N(x)}は${x.ohan}翻から、${N(y)}は${y.ohan}翻からです。${x.ohan >= 13 && y.ohan < 13 ? '13翻以上は数え役満です。' : ''}`, '翻数');
      }
    }
    if (a.yok && b.yok && a.sh === 0 && b.sh === 0 && a.tile.k !== b.tile.k && !!a.yo.s3 !== !!b.yo.s3 && !a.yo.su && !b.yo.su) { const v = a.yo.s3 ? 0 : 1; add('val', 'san', v, false, `${V(f.x[v])}、ツモで和了った時に三暗刻が付く待ちがあります。`, '三暗刻'); }
    if (a.pro && b.pro && !out.some((x) => x.g === 'val') && Math.abs(a.pro.avg - b.pro.avg) >= .6) {
      const v = a.pro.avg > b.pro.avg ? 0 : 1, [x, y] = pair(v), D = [...x.pro.sh].map(([n, p]) => [n, p - (y.pro.sh.get(n) || 0), p]).sort((p, r) => r[1] * riHan0(r[0]) - p[1] * riHan0(p[0]))[0];
      if (D && D[1] >= .25 && D[2] >= .35) add('val', 'pro', v, Math.abs(a.pro.avg - b.pro.avg) >= 1, `${N(x)}の方が、テンパイした時に${D[0]}が付きやすい形です。`, `${D[0]}の付きやすさ`);
    }
    if (a.pair !== b.pair) { const v = a.pair < 0 ? 0 : 1, y = f.x[1 - v]; add('spd', 'pair', v, false, `${V(y)}役牌の${KIND_JA[y.pair]}の対子が崩れて、鳴いて役を付ける道が消えます。`, '役牌の対子'); }
    if (a.tile.k !== b.tile.k && a.fl !== b.fl && a.sh === 0 && b.sh === 0 && !(a.fl && b.fl)) {
      const v = a.fl ? 0 : 1, [x, y] = pair(v), no = y.yok && y.yo && f.menzen && !x.furi ? (!y.yo.max ? 'ダマでは役が無く、ロンで和了れません。' : y.yo.no ? `ダマでは、${riKinds(y.yo.no)}ではロンで和了れません。` : '') : '';
      add('val', 'ri2', v, true, `${N(x)}はリーチをかけるので、1翻と、一発・裏ドラの分が付きます。${no ? `${N(y)}は、${no}` : ''}`, 'リーチの打点');
      if (no) add('spd', 'noron2', v, !y.yo.max, `${N(y)}は、${no}`, 'ロンで和了れる事');
    }
    if (a.tile.k === b.tile.k && a.fl !== b.fl) {
      const v = a.fl > b.fl ? 0 : 1, [x, y] = pair(v);
      if (x.fl === 2 && y.fl === 1) { add('val', 'open', v, true, `オープンは1翻高く、リーチしていない人は当たり牌を切れないので、ツモの和了が増えます。待ちは${riKinds(x.waits)}の${x.uke}枚です。`, 'オープンの打点'); if (!x.furi) add('spd', 'hide', 1 - v, false, `ふつうのリーチなら、待ちが見えないので、ロンでも和了れます。`, 'ロンの出やすさ'); }
      else { add('val', 'ri', v, true, `リーチをかけると、1翻と、一発・裏ドラの分が付きます。待ちは${riKinds(x.waits)}の${x.uke}枚です。`, 'リーチの打点'); if (x.furi) { /* フリテン：リーチでもダマでもロンできないので、出アガリの話はしない */ } else if (x.oyh === 1) add('spd', 'noron', v, true, x.yok && !x.yo.max ? `ダマでは役が無く、ロンで和了れません。` : `ダマでは、ロンで和了れない待ちがあります${x.yok && x.yo.no ? `（${riKinds(x.yo.no)}は役なし）` : ''}。`, 'ロンで和了れる事'); else add('spd', 'dama', 1 - v, false, `${x.yok && x.yo.all && x.yo.all.length ? [...new Set(x.yo.all)].join('と') : '役'}があるので、ダマでもロンで和了れます。相手にも警戒されません。`, 'ダマの出やすさ');
        if (y.tega && y.tega.n3 >= 8) add('spd', 'tega', 1 - v, y.tega.n3 >= 12, `今の待ちは${x.uke}枚ですが、引くと待ちが3枚以上増える牌が${y.tega.n3}枚あります。リーチをかけると、手を替えられません。`, '手替わり'); add('safe', 'bound', 1 - v, true, `リーチをかけると、後から危ない牌を引いても止められません。`, '降りられる事'); }
    }
    if (f.ri || f.call) {
      const d = a.pm - b.pm, v = d < 0 ? 0 : 1, [x, y] = pair(v);
      if (Math.abs(d) >= 10) add('safe', 'pm', v, Math.abs(d) >= 30, `放銃率が違います。${N(y)}は${riPct(y.pm)}、${N(x)}は${riPct(x.pm)}です。`, '切る牌の放銃率');
      if (a.safe !== null && a.safe !== b.safe && !a.fl && !b.fl) { const u = a.safe > b.safe ? 0 : 1, [p, q] = pair(u); add('safe', 'safe', u, Math.abs(a.safe - b.safe) >= 3, `次に切れる安全な牌が、${N(p)}なら${p.safe}枚、${N(q)}なら${q.safe || '0'}枚残ります。`, '次の安全な牌', '', Math.abs(a.safe - b.safe) < 2); }
    }
  }
  // 槓：槓ドラの表示牌が1枚増え、嶺上牌を1枚引ける
  if (!!a.kan !== !!b.kan) {
    const v = a.kan ? 0 : 1, [x, y] = pair(v), keep = !x.noyk && x.sh === y.sh ? (x.sh === 0 ? `${riShape(x)}のままで、` : `${x.sh}シャンテンのままで、`) : '';
    add('val', 'kdora', v, true, `${keep ? V(x).replace(/すると$/, 'しても') : V(x)}、${keep}槓ドラの表示牌が1枚増えます。`, '槓ドラ');
    add('spd', 'rin', v, false, `${V(x)}、嶺上牌を1枚引けます。`, '嶺上牌');
    if (f.ri) add('safe', 'kopp', 1 - v, false, `槓をすると、リーチしている人のドラも増えます。`, '相手のドラ');
  }
  if (!a.tile && !b.tile && a.call !== undefined && b.call !== undefined && (!a.call || !b.call)) {
    const v = a.call ? 1 : 0, y = f.x[1 - v];   // v＝鳴かない方
    if (y.hope) add('spd', 'yet', v, false, `${KIND_JA[y.got]}を鳴いただけでは、まだ役がありません。${y.hope.pr ? `${riKinds(y.hope.pr)}も鳴ければ、役が付きます。` : y.hope.full ? `このまま${y.hope.full}でそろえば、役が付きます。` : ''}`, '役の無さ');
    if (f.menzen) add('val', 'men', v, true, 'スルーなら門前のままなので、リーチをかけられて、一発・裏ドラも付きます。', '門前の打点');
    if (y.yk >= 0) add('spd', 'yk', 1 - v, false, `${KIND_JA[y.yk]}を鳴けば、役が確定します。`, '役の確定');
  }
  if (a.sh === 0 && b.sh === 0 && a.hot && b.hot && a.win && b.win && (a.part || a.waits) !== (b.part || b.waits)) {
    const ha = a.hot.n / a.win, hb = b.hot.n / b.win, v = ha > hb ? 0 : 1, [x, y] = pair(v), D = Math.abs(ha - hb), W = (z) => riKinds(z.part || z.waits);
    if (D >= .25) add('val', 'hot', v, D >= .4, `待ちの${W(x)}は、残り${x.win}枚のうち${x.hot.n}枚が${[x.hot.dora ? 'ドラ' : '', x.hot.col ? '金・紫の5' : ''].filter(Boolean).join('か')}です。${W(y)}は、${y.hot.n ? `${y.win}枚のうち${y.hot.n}枚です` : '1枚もありません'}。`, '当たり牌の打点');
  }
  // 鳴いた手どうし：待ちごとの役の翻の平均が1翻以上違い、いつも付く役の名前で言える時
  if (a.sh === 0 && b.sh === 0 && a.cy && b.cy && a.cy.ok && b.cy.ok && (ymFact(), true) && a.tile && b.tile && a.tile.k !== b.tile.k && Math.abs(a.cy.avg - b.cy.avg) >= 1) {
    const v = a.cy.avg > b.cy.avg ? 0 : 1, [x, y] = pair(v), nm = (z) => [...new Set(z.cy.all || [])], X = nm(x), Y = nm(y);
    if (!out.some((x) => x.key === 'ym') && X.some((n) => !Y.includes(n))) add('val', 'cyk', v, true, `${V(x)}${X.join('と')}が付きます。${V(y)}${Y.length ? `${Y.join('と')}だけです` : '同じ役が付くとは限りません'}。`, '役');
  }
  // 一部の待ちだけで四暗刻になる時も、待ちを名指しして言う
  if (a.yo && b.yo && a.yok && b.yok && a.yo.sm !== b.yo.sm && !out.some((x) => x.key === 'ym' || (x.key === 'yaku' && /四暗刻/.test(x.text)))) {
    const pw = (z) => { let n = 0; for (let k = 0; k < 27; k++) if ((z.yo.sm >>> k) & 1) n += Math.max(0, f.rem[k]); return n; }, na = pw(a), nb = pw(b), v = na > nb ? 0 : 1, [x, y] = pair(v);
    if (na !== nb) add('val', 'ykm', v, true, `${V(x)}、${riKinds(x.yo.sm)}をツモれば四暗刻です。${y.yo.sm ? `${V(y)}、${riKinds(y.yo.sm)}のツモだけです。` : `${N(y)}では、付きません。`}`, '四暗刻');
  }
  if (!a.tile && !b.tile && (a.call === 1 || b.call === 1) && (a.call === 0 || b.call === 0)) { const v = a.call ? 0 : 1, k = f.x[v].got, d = S.dora.filter((t) => t < 108 && doraNext(tileKind(t)) === k).length; if (d) add('val', 'pdora', v, false, `鳴く${KIND_JA[k]}はドラなので、手の中のドラが${d}枚増えます。`, 'ドラ'); }
  // 切る牌も、オープンかどうかも違う時
  if (a.tile && b.tile && a.tile.k !== b.tile.k && Math.max(a.fl, b.fl) === 2 && Math.min(a.fl, b.fl) === 1) { const v = a.fl === 2 ? 0 : 1; add('val', 'open2', v, true, `${N(f.x[v])}はオープンなので、1翻高くなります。`, 'オープンの打点', 'オープンの1翻が付く'); }
  // 待ちが1枚も残っていないテンパイに、打点の良さは言わない（手に残る紫・金・ドラは別）
  const nil = (i) => f.x[i].sh === 0 && f.x[i].win === 0 && !(f.x[1 - i].sh === 0 && f.x[1 - i].win === 0);
  const full = a.sh === 0 && b.sh === 0 && ymAll(a) && ymAll(b);   // どちらもロンで役満なら、1翻の差は打点に出ない
  const ykm = f.x.some(riYkm);   // どちらかの手に、ロンでも役満の待ちがあるなら、ドラ・赤・翻数の話はしない
  return out.filter((x) => !(ykm && ['dora', 'hot', 'han', 'pdora', 'san', 'pro', 'tan'].includes(x.key))).filter((x) => !(full && ['ri', 'ri2', 'open', 'open2', 'han', 'yaku'].includes(x.key))).filter((x) => !(x.g === 'val' && x.key !== 'dora' && x.key !== 'kdora' && nil(x.w)));
}
// ロンでも役満になる待ちのあるテンパイか
const riYkmOf = (x) => (x.sh === 0 && x.yo && x.yok ? x.yo : x.sh === 0 && x.cy && !x.noyk ? x.cy : null);
const riYkm = (x) => !!(riYkmOf(x) || {}).ym && !!x.win, riYkmT = (x) => !!(riYkmOf(x) || {}).sm && !!x.win;   // riYkmT：ツモれば四暗刻
const riYkmName = (x, o) => { const y = riYkmOf(x), n = y && y.ym ? [...y.yn].join('と') : ''; return !n ? 'ツモり四暗刻のテンパイ' : n === '四暗刻' && o && o.machi && /単騎$/.test(o.machi.name || '') ? '四暗刻単騎' : `${n}のテンパイ`; };
// 誰も迷わない場面。差の大きさでなく、型で決める。計算でもその型の側が良いと言い切れた時だけ当てる。
//   比べる話をせず、違う方を選んでいた時に、短く触れるだけにする
//   ym＝どの待ちでも役満のテンパイに取る　ri＝先制の即リーチ（良形で4枚以上、リーチして4翻以下）　ten＝良形のテンパイに取る（もう一方は崩す）
//   lone＝浮き牌を切る（もう一方は面子かリャンメンを崩して、シャンテンが落ちる）　dead＝アガれる形に取る（もう一方は、鳴いて役が無いか、待ちが残っていない）
//   nopon＝役が付く道の無いポンをしない　wide＝受け入れが丸ごと広い
//   迷う物は、ここで外す
const RI_RYOKEI = ['リャンメン', '三面張', '多面張'];
// 染め手が見える手：1つの色と字牌で9枚以上
const riSome = () => { const c = riCnt(S.players[S.human].hand), n = (a, b) => c.slice(a, b).reduce((p, q) => p + q, 0), z = n(20, 27); return Math.max(n(0, 9), n(9, 18)) + z >= 9; };
// v の側を選ぶのが、どの型に当たるか。L＝riList の答え
function riKata(f, v, L) {
  const x = f.x[v], y = f.x[1 - v], K = f.koto || [], o = K[v], q = K[1 - v]; if (!o || !q) return null;
  const opp = (g) => L.some((z) => z.w !== v && g(z)), furi = (z) => S.players[S.human].river.some((t) => (z.waits >>> tileKind(t)) & 1), good = x.sh === 0 && x.win >= 4 && o.machi && RI_RYOKEI.includes(o.machi.name) && !furi(x);
  if (riYkm(x) && !(x.waits & ~riYkmOf(x).ym) && !riYkm(y) && !riYkmT(y)) return 'ym';
  if (f.ri || f.call) return null;
  if (x.call === 0 && y.call === 1) return f.menzen && y.hope && !y.hope.pr && !y.hope.full && !riSome() ? 'nopon' : null;
  if (!x.tile || !y.tile) return null;
  if (x.tile.k === y.tile.k) return x.fl === 1 && y.fl === 0 && good && x.ohan <= 4 && f.left > 9 && !(y.tega && y.tega.n3 >= 12) ? 'ri' : null;
  if (opp((z) => z.g === 'val')) return null;
  if (x.sh === 0 && y.sh === 0) return x.win && f.left > 3 && !furi(x) && (y.none || (!y.noyk && !y.win)) ? 'dead' : null;
  if (good && y.sh > 0) return 'ten';
  if (x.sh === y.sh) return x.sh > 0 && x.sh <= 2 && x.uke > y.uke && !(y.waits & ~x.waits) && !opp(() => true) && ![x, y].some((z) => z.tile.dora || z.tile.gold || z.tile.pur) ? 'wide' : null;
  const c = riCnt(S.players[S.human].hand), k = y.tile.k, at = (d) => { const j = k + d; return k < 18 && j >= 0 && j < 18 && (j < 9) === (k < 9) ? c[j] : 0; }, n = k % 9;
  const kuzu = c[k] >= 3 || (at(1) && at(2)) || (at(-1) && at(1)) || (at(-2) && at(-1)) || (at(1) && n >= 1 && n <= 6) || (at(-1) && n >= 2 && n <= 7);
  return x.sh > 0 && x.sh <= 2 && x.lone && y.sh > x.sh && kuzu && !(x.tile.k >= 24 || x.tile.k === 20 || x.tile.k === f.seat) && c.filter((z) => z >= 2).length < 4 && !x.tile.dora && !x.tile.gold && !x.tile.pur ? 'lone' : null;
}
const riPlain = (f, w) => (w.kt && ['why', 'part'].includes(w.kind) ? riKata(f, w.kt.v, w.facts) : null);
// 良い所の言い方（「…のは○○切りです」の前に置く）
const RI_ADV = { ym: '役満がある', cyk: '役が高い', san: 'ツモなら三暗刻が付く', ri2: 'リーチの1翻が付く', noron2: 'ロンで和了れる', kdora: '槓ドラが増える', rin: '嶺上牌を引ける', kopp: '相手のドラを増やさない', hot: '当たり牌の打点が高い', ykm: '四暗刻がある', pdora: 'ドラが増える', yet: '役の心配が無い', dead: '和了れる形が残る', yaku: '役が高い', pro: '高い役を狙える', sh: 'シャンテン数が進んでいる', uke: '受け入れが多い', ukeT: '待ちが多い', next: '次の形が広い', tega: '手替わりが多い', noron: 'ロンで和了れる', str: '待ちが切られやすい', pair: '役牌の対子が残る', dora: '打点が高い', han: '翻数が高い', ri: 'リーチの1翻が付く', dama: '警戒されにくい', bound: '後から降りられる', open: 'オープンの1翻が付く', hide: 'ロンでも和了れる', pm: '切る牌の放銃率が低い', safe: '安全な牌が多く残る', chin: '清一色が残る', one: '混一色が残る', tan: 'タンヤオが残る', men: '門前で進められる', yk: '役が確定する' };
const popN = (m) => { let n = 0; for (let k = 0; k < 27; k++) n += (m >>> k) & 1; return n; };
const RI_NOKOK = '国士を狙う手は、まだ比べられません。', RI_NONE = '手の形だけでは説明しきれない差です。';
// 釣り合い（12/26）：書いた理由だけで差の半分も説明できない時は、「一因」までしか言わない。
//   CAP＝その理由で、和了1回の収入（val）や和了の回数（spd）が何倍まで変わりうるかの目安（手元の約400場面の上の方の値）
const RI_CAP = { ym: 10, ri: 1.2, ri2: 1.2, gold: 1.25, pur: 1.35, kdora: 1.3, rin: 1.3, open: 1.8, open2: 1.8, men: 2.1, san: 1.35, tan: 1.3, one: 2, chin: 4, pdora: 1.3, ykm: 4, yk: 1.5, yet: 1.5, pair: 1.3, tega: 1.3, noron: 2, noron2: 2, dama: 1.4, hide: 1.4 };
function riCap(x, f) {
  const [a, b] = f.x, p = f.x[x.w], q = f.x[1 - x.w], over = (m, n) => (n > 0 ? m / n : Infinity);
  if (x.key === 'sh' || x.key === 'dead') return Infinity;
  if (x.key === 'uke') return a.sh === 0 ? over(p.win, q.win) : over(p.uke, q.uke);
  if (x.key === 'next') return over(p.next, q.next);
  if (x.key === 'str') return Math.max(over(p.str, q.str), over(p.str / p.win, q.str / q.win));
  if (x.key === 'dora') { const t = q.tile, u = p.tile; return 1.3 ** Math.max(0, t.dora - u.dora) * (t.pur ? 1.35 : t.gold ? 1.25 : 1); }
  if (x.key === 'han') return 1.3 ** Math.abs(a.ohan - b.ohan) * ((a.ohan >= 13) !== (b.ohan >= 13) ? 1.5 : 1);
  if (x.key === 'yaku') return a.yo.su !== b.yo.su ? 4 : 1.3 ** Math.abs(a.oyh - b.oyh);
  if (x.key === 'cyk') return 1.3 ** Math.abs(a.cy.avg - b.cy.avg);
  if (x.key === 'pro') return 1.3 ** Math.max(1, Math.abs(a.pro.avg - b.pro.avg));
  if (x.key === 'hot') return 1 + .5 * (p.hot.n / p.win - q.hot.n / q.win);
  return RI_CAP[x.key] || 1.3;
}
// もう1つの理由の言い方。待ちの枚数は、数も書く
function riAlso(y, f) {
  const p = f.x[y.w], q = f.x[1 - y.w], nm = riName(f, y.w);
  return y.key === 'uke' && p.sh === 0 && q.win ? `待ちも${p.win}枚と${q.win}枚で、${nm}の方が多くなります。` : `${y.adv}のも、${nm}です。`;
}
// 理由を選ぶ。sum・rows＝evJudge・whyRows、sp＝和了の内わけ（回数と、1回の大きさ。riSplit）
function riWhy(f, sum, rows, sp) { const w = riWhy0(f, sum, rows, sp); if (!w.kt && sum.kind === 'say' && !f.kok && !f.ask) w.kt = { f, v: sum.m > 0 ? 0 : 1, sp, m: sum.m }; if (w.kt) w.kt.se = sum.se; w.plain = riPlain(f, w); if (w.kt) [w.kt.r0, w.kt.r1] = [0, 1].map((j) => (rows[j].kind === 'say' ? rows[j].m : 0)); if (w.kt) w.kt.rows = rows; return w; }
function riWhy0(f, sum, rows, sp) {
  if (f.kok) return { kind: 'kok', text: RI_NOKOK };
  if (f.ask) {   // 和了と見逃し・リーチの後のカン
    if (sum.kind !== 'say') return { kind: sum.kind, text: sum.kind === 'none' ? '枚数にすると、差はほとんど出ません。' : '枚数の差は、まだどちらとも言えません。', facts: [] };
    if (f.ask === 3 && f.x[sum.m > 0 ? 0 : 1].code === 1) return { kind: 'why', text: `和了れば、収入がその場で決まります。${f.rii ? '見逃すと、この局はツモでしか和了れません。' : f.ron ? '見逃すと、次のツモまでロンできません。' : '見逃すと、もう一度和了れるとは限りません。'}`, facts: [] };
    if (f.ask === 4 && f.x[sum.m > 0 ? 0 : 1].code === 1) return { kind: 'part', text: 'カンをすると、嶺上牌を1枚引けて、槓ドラの表示牌が1枚増えます。これが一因ですが、これだけでは説明しきれない差です。', facts: [], left: ['リーチの後の暗槓'] };
    return { kind: 'dunno', text: RI_NONE, facts: [], left: [f.ask === 3 ? '見逃した後の打点' : 'リーチの後の暗槓'] };
  }
  const L = riList(f), say = rows.map((r, i) => ({ i, r })).filter((q) => q.r.kind === 'say');
  if (sum.kind !== 'say') {
    const p = say.filter((q) => q.r.m > 0 && q.i < 3), m = say.filter((q) => q.r.m < 0 && q.i < 3), nm = (q) => ['和了の分', '放銃の分', 'ツモられた分'][q.i];
    const end = sum.kind === 'none' ? '足すと、ほぼ同じになります。' : '足した差は、まだどちらとも言えません。';
    // 良い所が両方にある時は、それを並べる。内わけで差が出た行（放銃など）に合う事実を先に
    const gOf = (qs) => qs.map((q) => (q.i === 1 ? 'safe' : 'spd')), top = (w, gs) => { const c = L.filter((x) => x.w === w && (x.big || gs.includes(x.g))).sort((x, y) => (gs.includes(y.g) - gs.includes(x.g)) || y.big - x.big); return c[0]; };
    const A = top(0, gOf(p)), B = top(1, gOf(m)), nn = (i) => riName(f, i);
    if (A && B && A.g !== B.g) return { kind: 'trade', text: `${A.adv}のは${nn(0)}、${B.adv}のは${nn(1)}です。${end}`, facts: L };
    if (p.length && m.length) return { kind: 'trade', text: `${p.map(nm).join('と')}はあなたの選択、${m.map(nm).join('と')}は私の選択の期待値が高いです。${end}`, facts: L };
    const C = A || B || L.find((y) => !y.weak && (y.g !== 'safe' || f.ri));
    if (C) return { kind: sum.kind, text: `${C.adv}のは${nn(C.w)}ですが、${sum.kind === 'none' ? '枚数にすると、差はほとんど出ません。' : '枚数の差は、まだどちらとも言えません。'}`, facts: L };
    return { kind: sum.kind, text: sum.kind === 'none' ? '手の形も、枚数も、ほとんど変わりません。' : '手の形の差も、枚数の差も、はっきりしません。', facts: L };
  }
  const v = sum.m > 0 ? 0 : 1, sg = v ? -1 : 1, big = Math.abs(sum.m) >= 3;
  const order = say.filter((q) => q.i < 3 && q.r.m * sg > 0).sort((x, y) => Math.abs(y.r.m) - Math.abs(x.r.m)), nm3 = ['和了', '放銃', 'ツモられた分'];
  // 行に合う事実の組：和了の行は、回数の分と1回の大きさの分の、35%以上ある方（効いた方を先に）
  const gOf = (i, m) => (i === 1 ? ['safe'] : i === 2 ? ['spd'] : sp ? ['freq', 'val'].filter((k) => sp[k] * sg >= .35 * Math.abs(m)).sort((x, y) => (sp[y] - sp[x]) * sg).map((k) => (k === 'freq' ? 'spd' : 'val')) : ['spd', 'val']);
  const yk4 = (x) => ['ym', 'ykm'].includes(x.key) || (x.key === 'yaku' && /四暗刻/.test(x.text));
  const fit = (i, m) => {
    const gs = gOf(i, m); const all = L.filter((x) => x.w === v && (x.key === 'kopp' ? i > 0 && sp && sp.pay[i - 1] * sg >= .5 * Math.abs(m) : gs.includes(x.g) || (i === 0 && yk4(x) && sp && sp.val * sg >= .15 * Math.abs(m))));   // 役満・四暗刻は、大きさの分が小さめでも必ず言う。相手のドラは、ツモられた分にも効く
    let c = all.filter((x) => !x.weak), low = all.filter((x) => x.weak);
    // 放銃率の差 × 放銃1回の失点 が、放銃の行の半分に届かない時は、一因とだけ言う（15%に届かなければ言わない）
    if (i === 1 && sp && sp.loss) { const w = (x) => Math.abs(f.x[0].pm - f.x[1].pm) / 1000 * sp.loss / Math.abs(m); low = low.concat(c.filter((x) => x.key === 'pm' && w(x) < .5 && w(x) >= .15)); c = c.filter((x) => x.key !== 'pm' || w(x) >= .5); }
    // 和了の行：理由の大きさが、その向きの差（回数か、1回の大きさ）の半分に届くか。1つで足りなければ、同じ組のもう1つと合わせて見る（その時は両方を書く）。
    //   行の差の半分に届かない組は、もう一方の組にも足りる理由がある時だけ（両方を書く）
    if (i === 0 && sp && sp.pa && sp.pb) {
      const need = (g) => { const [h, l] = g === 'val' ? (v ? [sp.vb, sp.va] : [sp.va, sp.vb]) : v ? [sp.pb, sp.pa] : [sp.pa, sp.pb]; return l > 0 ? .5 * (h / l - 1) : Infinity; };
      const solo = c.slice(), ok = [], add2 = new Map();
      for (const x of solo) {
        if (riCap(x, f) - 1 >= need(x.g)) { ok.push(x); continue; }
        const y = all.filter((z) => z !== x && z.g === x.g && riCap(x, f) * riCap(z, f) - 1 >= need(x.g)).sort((p, r) => r.big - p.big || riCap(r, f) - riCap(p, f))[0];
        if (y) { ok.push(x); add2.set(x, y); }
      }
      const part = (g) => (g === 'val' ? sp.val : sp.freq) * sg / Math.abs(m), half = (x) => part(x.g) >= .5 || (() => { const y = ok.find((z) => z.g !== x.g) || (part(x.g === 'val' ? 'spd' : 'val') >= .35 && all.find((z) => z.g !== x.g && riCap(z, f) - 1 >= need(z.g))); if (y && !add2.has(x)) add2.set(x, y); return !!y; })();
      const good = ok.filter(half);
      low = solo.filter((x) => !good.includes(x)).concat(low); c = good; c.forEach((x) => { if (add2.has(x)) x.with = add2.get(x); });
    }
    // 外しても答えが変わらない物は、いちばんの理由にしない
    if (i === 0 && sp) {
      const no = (x) => ['dora', 'kdora', 'hot'].includes(x.key) && sp.val * sg < .5 * Math.abs(sum.m);   // ドラ・色の5：打点の分が、差の半分に届かない
      low = c.filter(no).concat(low); c = c.filter((x) => !no(x));
      const st = c.find((x) => x.key === 'str'); if (st && Math.abs(f.x[0].win - f.x[1].win) <= 1) c = c.filter((x) => x.key !== 'uke');   // 待ちの1枚差より、出やすさ
    }
    // 向聴が進んでいて、アガリの回数も増えている時は、放銃率より先にそれを言う（相手のリーチを外しても、答えが変わらない）
    if (i === 1 && sp && sp.freq * sg > 0) { const s1 = L.find((x) => x.key === 'sh' && x.w === v), p1 = c.find((x) => x.key === 'pm'); if (s1 && p1) { s1.with = p1; s1.row0 = true; c = [s1].concat(c.filter((x) => x !== p1)); } }
    if (big && !c.some((x) => x.big)) { low = c.concat(low); c = []; }
    const by = (x, y) => (i === 0 ? yk4(y) - yk4(x) : 0) || (big ? y.big - x.big : 0) || gs.indexOf(x.g) - gs.indexOf(y.g) || y.big - x.big || (x.g === 'val' ? riCap(y, f) - riCap(x, f) : 0);   // 打点の理由は、効きうる大きさの順に
    return { c: c.sort(by), low: low.sort(by) };
  };
  const dd = L.find((x) => x.key === 'dead' && x.w === v);   // 和了れないテンパイの話は、どの行が主でも先に言う
  const lead = (c) => (dd && dd !== c ? dd.text.replace(/。.*$/, '。') : '');
  // 反対向きの事実：内わけでも反対向きに出ている物を先に（放銃の行が反対なら、放銃率の話）
  const butOf = (c) => {
    const opp = say.filter((y) => y.i < 3 && y.r.m * sg < 0).map((y) => (y.i === 1 ? 'safe' : y.i === 0 ? 'val' : 'spd')), A = L.filter((x) => x.w !== v && !x.weak && (x.big || opp.includes(x.g) || (x.g === 'val' && sp && -sp.val * sg >= 1)) && x.key !== c.key);
    // 差の大きい順：和了1回の大きさ・和了の回数・放銃の行が、反対向きにどれだけ出ているか
    const by = (g) => (g === 'safe' ? -(say.find((y) => y.i === 1) || { r: { m: 0 } }).r.m : sp ? -sp[g === 'val' ? 'val' : 'freq'] : 0) * sg, w = (x) => Math.max(0, by(x.g)), B = A.filter((x) => opp.includes(x.g) || w(x) >= 1);
    return B.sort((x, y) => w(y) - w(x) || y.big - x.big)[0] || A[0];
  };
  const F = order.map((q) => ({ q, ...fit(q.i, q.r.m) }));
  for (const pass of ['c', 'low']) for (const x of F) {
    const c = x[pass][0]; if (!c) continue;
    const top = x === F[0] || !!c.row0, end = riEnd(c.row0 ? 0 : x.q.i, c, f, v), sub = c.with || L.find((y) => y !== c && y !== dd && y.w === v && y.big && (y.g !== c.g || (x.q.i === 0 && (['open2', 'ri2'].includes(y.key) ? ['dora', 'yaku', 'han', 'ykm', 'ym', 'hot'] : y.key === 'dora' ? ['yaku', 'cyk', 'ykm', 'ym'] : []).includes(c.key))) && (x.q.i || !sp || y.g === 'safe' || (y.g === 'val' ? sp.val : sp.freq) * sg > .3 * Math.abs(sum.m)));
    const also = !top && F[0].low[0] && F[0].low[0] !== c ? F[0].low[0] : null, ag = butOf(c);
    const text = (top ? '' : `いちばん大きい${nm3[order[0].i]}の差は、手の形だけでは説明しきれません。${nm3[x.q.i]}の差は、こう見ます。`) + lead(c) + (pass === 'c' ? riJoin(c.text, end) : `${c.text}これが一因ですが、これだけでは説明しきれない差です。`);
    // 和了の行で、もう一方の組（回数か1回の大きさ）も35%以上ある時は、その組の理由も必ず書く
    const oth = top && x.q.i === 0 && c.g !== 'safe' && sp && !c.with ? gOf(0, x.q.r.m).filter((g) => g !== c.g).map((g) => L.filter((y) => y.w === v && y.big && !y.weak && y.g === g && y !== dd).sort((y, z) => riCap(z, f) - riCap(y, f))[0])[0] : null;
    const m2 = also || oth || sub || (c.key === 'kdora' && x.q.i === 0 && sp && sp.freq * sg >= .25 * Math.abs(sum.m) ? L.find((y) => y.key === 'rin' && y.w === v) : null);
    // 放銃の行も差の2割以上ある時は、放銃率も必ず書く
    const sf = m2 && m2.g !== 'safe' && c.g !== 'safe' && order.some((y) => y.i === 1 && Math.abs(y.r.m) >= .2 * Math.abs(sum.m)) ? L.find((y) => y.w === v && y.g === 'safe' && y.big && !y.weak) : null;
    const keep = !!c.with || order.some((y) => y.i === 1 && Math.abs(y.r.m) >= .2 * Math.abs(sum.m));   // 同じ理由の2回目でも、もう1つの理由を落とさない場面
    const kt = { f, v, sp, m: sum.m, row: c.row0 ? 0 : x.q.i, pre: top ? '' : text.slice(0, text.indexOf('こう見ます。') + 6), lead: lead(c), core: c.text, end: pass === 'c' ? end : '', part: pass !== 'c' };
    return { kind: pass === 'c' && top ? 'why' : 'part', row: x.q.i, main: c, sub: m2, kt, keep, text, more: m2 ? `${riAlso(m2, f)}${sf ? `${sf.adv}のも、${riName(f, v)}です。` : ''}` : '', but: ag ? { x: ag, text: pass === 'c' ? `${ag.adv}のは${riName(f, 1 - v)}ですが、${c.short}の方が効きました。` : `${ag.adv}のは${riName(f, 1 - v)}です。` } : null, facts: L, left: pass === 'c' && top ? [] : riLeft(f) };
  }
  // 合計は言い切れたが、内わけのどの行もまだ言い切れない時：いちばん大きい行に合う事実だけを並べ、どこに効いたかは言わない
  if (!order.length) {
    const q = rows.map((r, i) => ({ i, m: r.m })).filter((y) => y.i < 3 && y.m * sg > 0).sort((y, z) => Math.abs(z.m) - Math.abs(y.m))[0], gs = q ? gOf(q.i, q.m) : [], c = L.filter((y) => y.w === v && !y.weak && gs.includes(y.g)).sort((y, z) => z.big - y.big)[0], o = c && butOf(c);
    if (c) return { kind: c.big ? 'why' : 'part', row: -1, main: c, kt: { f, v, sp, m: sum.m, row: -1, pre: '', lead: lead(c), core: c.text, end: '', part: !c.big, tail: '和了・放銃のどちらで差が付いたかは、まだ言い切れません。' }, text: lead(c) + c.text + (c.big ? '' : 'これが一因ですが、これだけでは説明しきれない差です。'), more: '', but: { x: o || null, text: `${o ? `${o.adv}のは${riName(f, 1 - v)}ですが、合わせると${riName(f, v)}の期待値が高くなります。` : ''}和了・放銃のどちらで差が付いたかは、まだ言い切れません。` }, facts: L, left: c.big ? [] : riLeft(f) };
  }
  // 内わけの行とは合わないが、合計と向きの合う手替わり（ダマ）：一因とだけ言う
  const tg = L.find((x) => x.key === 'tega' && x.w === v && f.x[0].fl !== f.x[1].fl);
  if (tg) return { kind: 'part', row: -1, main: tg, kt: { f, v, sp, m: sum.m, row: -1, pre: '', lead: '', core: tg.text, end: '', part: true }, text: `${tg.text}これが一因ですが、これだけでは説明しきれない差です。`, more: '', but: null, facts: L, left: riLeft(f) };
  return { kind: 'dunno', text: RI_NONE, facts: L, left: riLeft(f) };
}
// まだ数えていない項目（説明しきれない時に、端末の中の記録に残す。画面には出さない）
function riLeft(f) {
  const [a, b] = f.x, out = [];
  if (a.odd || b.odd) out.push('抜き');
  if (!f.menzen && !(a.sh === 0 && b.sh === 0)) out.push('鳴いた手の打点の見込み');
  if (f.menzen && Math.max(a.sh ?? 9, b.sh ?? 9) >= 2) out.push('2シャンテンより先の役と打点');
  if (f.call) out.push('鳴いた相手への放銃'); if (f.ri) out.push('後で切る牌の危険度', '相手の待ちに持たれている枚数');
  if (a.kan || b.kan) out.push('嶺上の抜き牌・相手の裏ドラ');
  out.push('祝儀の付きやすさ', '残りの巡目');
  return out;
}
const riName = (f, i) => { const x = f.x[i]; return x.tile ? (f.x.every((y) => y.tile && y.tile.k === x.tile.k) ? ['ダマ', 'リーチ', 'オープンリーチ'][x.fl] : `${tileLabel(x.tile.t)}切り`) : riAct(x); };
// 理由の後ろに付ける、どこに効いたか
function riEnd(i, c, f, v) {
  const n = riName(f, 1 - v), w = riName(f, v), late = c.key === 'sh' || c.key === 'uke' || c.key === 'next' || c.key === 'dead';
  if (c.key === 'kopp') return `${n}は、その分だけ${i === 1 ? '放銃した時' : 'ツモられた時'}の支払いが増えます。`;
  if (i === 1) return `${n}は、その分だけ放銃が増えます。`;
  if (c.key === 'open') return '';
  if (c.key === 'kdora') return 'その分だけ、和了った時の収入が大きくなります。';
  if (c.key === 'dora') return `手に残す${w}の方が、和了った時の収入が大きくなります。`;
  if (c.g === 'val') return c.text.startsWith(`${w}の方が`) ? 'その分だけ、和了った時の収入が大きくなります。' : `${w}の方が、和了った時の収入が大きくなります。`;
  if (i === 0) return late ? `${n}は、その分だけ和了が減ります。` : `${w}の方が、和了が増えます。`;
  return late ? `${n}は、その分だけ遅れて、先にツモられます。` : `${n}は和了が遅れて、その間にツモられます。`;
}
// 「…に戻ります。○○切りは、その分だけ…」を1つの文につなぐ
const riJoin = (t, e) => (/(戻り|減り)ます。$/.test(t) && /は、その分だけ/.test(e) ? t.replace(/ます。$/, '、') + e.replace(/^.*?は、/, '') : t + e);
// 和了の行を、回数の差の分と、1回の大きさの差の分に分ける
function riSplit(d48, n) {
  const pa = d48[0] / n, pb = d48[24] / n, va = d48[0] ? d48[8] / d48[0] : 0, vb = d48[24] ? d48[32] / d48[24] : 0;
  const ln = d48[1] + d48[25], loss = ln ? Math.abs(d48[9] + d48[33]) / ln : 0;
  // 払う側（1 放銃、2 ツモられた）：1回の支払いの大きさの違いが、差のどれだけを作ったか
  const pay = [1, 2].map((i) => (d48[i] && d48[24 + i] ? (d48[8 + i] / d48[i] - d48[32 + i] / d48[24 + i]) * (d48[i] + d48[24 + i]) / 2 / n : 0));
  return { n, loss, pay, freq: (pa - pb) * (va + vb) / 2, val: (va - vb) * (pa + pb) / 2, pa, pb, va, vb };
}
// ---- 麻雀打ちの言葉（12/26）：現物・スジ・待ちの形・ドラの枚数・ポンテン・シャンテンの呼び方 ----
// 言葉ごとに、真になる条件を1つに決める。当てはまる言葉が無い時は null（名前を付けずに、牌の名前だけで話す）
// 待ちの形：手（13枚の側）の全部の読み方で、待ちごとに、その牌がどの形に入るかを集める
//   r リャンメン　k カンチャン　p ペンチャン　s シャンポン　t 単騎（雀頭）　7 チートイツの単騎
function riForms(c, called) {
  const need = 4 - called, out = new Map();
  for (let w = 0; w < 27; w++) {
    if ((w === 23 && !RI.north) || c[w] >= 4) continue;
    const h = c.slice(), roles = new Set(); h[w]++;
    const rec = (i, left, pr) => {   // pr＝雀頭の種類。使った面子は m に積む
      while (i < 27 && !h[i]) i++;
      if (i === 27) { if (!left && pr >= 0) put(pr); return; }
      if (h[i] >= 2 && pr < 0) { h[i] -= 2; rec(i, left, i); h[i] += 2; }
      if (left && h[i] >= 3) { h[i] -= 3; m.push([i, 0]); rec(i, left - 1, pr); m.pop(); h[i] += 3; }
      if (left && i < 18 && i % 9 < 7 && h[i + 1] && h[i + 2]) { h[i]--; h[i + 1]--; h[i + 2]--; m.push([i, 1]); rec(i, left - 1, pr); m.pop(); h[i]++; h[i + 1]++; h[i + 2]++; }
    }, m = [], put = (pr) => {
      if (pr === w) roles.add('t');
      for (const [a, run] of m) {
        if (!run) { if (a === w) roles.add('s'); continue; }
        if (w === a + 1) roles.add('k'); else if (w === a) roles.add(a % 9 === 6 ? 'p' : 'r'); else if (w === a + 2) roles.add(a % 9 === 0 ? 'p' : 'r');
      }
    };
    rec(0, need, -1);
    if (!called && !roles.size && h.filter((n) => n === 2 || n === 4).length && h.every((n) => n % 2 === 0)) roles.add('7');
    if (roles.size) out.set(w, [...roles].sort().join(''));
  }
  return out;
}
// 待ちの形の名前。1通りの読み方しか無い時だけ名前を付ける
function riMachi(c, called) {
  const f = riForms(c, called), w = [...f.keys()], r = [...f.values()];
  if (!w.length) return null;
  const one = r.every((x) => x === r[0]) ? r[0] : '';
  let name = null;
  if (w.length >= 3) name = w.length === 3 && one === 'r' && w[1] === w[0] + 3 && w[2] === w[0] + 6 ? '三面張' : '多面張';
  else if (w.length === 2) name = one === 'r' && w[1] === w[0] + 3 ? 'リャンメン' : one === 's' ? 'シャンポン' : one === 't' && w[1] === w[0] + 3 ? 'ノベタン' : null;
  else name = { k: 'カンチャン', p: 'ペンチャン', t: '単騎', 7: 'チートイツの単騎' }[one] || null;
  return { name, w };
}
// 一向聴の形（切った後の、13枚の側）。2面子と、雀頭と、塔子2つ。完全一向聴は、両面2つで、片方に縦の1枚が付いた形
//   name＝読み方が1つに決まる時だけの名前、kan＝完全一向聴
function riIsh(c, called) {
  const need = 2 - called, all = [], h = c.slice(); if (need < 0) return null;
  const T = (a, d) => (d === 2 ? '嵌張' : a % 9 === 0 || a % 9 === 7 ? '辺張' : '両面');
  const rest = () => {   // 面子を抜いた残り7枚を、雀頭・塔子2つ・余りの1枚に分ける
    const g = []; h.forEach((n, k) => { for (let j = 0; j < n; j++) g.push(k); });
    for (const p of new Set(g)) {
      if (h[p] < 2) continue;
      const r = g.slice(); r.splice(r.indexOf(p), 2);
      for (let e = 0; e < 5; e++) {
        if (r[e] === r[e - 1]) continue;
        const q = r.filter((x, j) => j !== e);
        for (const [i, j, k] of [[1, 2, 3], [2, 1, 3], [3, 1, 2]]) {
          const A = [q[0], q[i]], B = [q[j], q[k]];
          if (![A, B].every(([a, b]) => b < 18 && (a < 9) === (b < 9) && (b - a === 1 || b - a === 2))) continue;
          const t = [A, B].map(([a, b]) => T(a, b - a)), kan = t.every((z) => z === '両面') && q.includes(r[e]);
          all.push({ kan, t: t.sort().join(), a: [A[0], B[0]].sort((x, y) => x - y) });
        }
      }
    }
  };
  const rec = (i, left) => {
    if (!left) { rest(); return; }
    for (let k = i; k < 27; k++) {
      if (h[k] >= 3) { h[k] -= 3; rec(k, left - 1); h[k] += 3; }
      if (k < 18 && k % 9 < 7 && h[k] && h[k + 1] && h[k + 2]) { h[k]--; h[k + 1]--; h[k + 2]--; rec(k, left - 1); h[k]++; h[k + 1]++; h[k + 2]++; }
    }
  };
  rec(0, need);
  if (!all.length) return { name: null, kan: false };
  const K = all.filter((z) => z.kan), P = K.length ? K : all;
  // 両面の位置が3つずれた読み方が両方ある所は、三面張（23456 など）
  const san = P.every((z) => !/[嵌辺]/.test(z.t)) && P.some((p) => P.some((q) => [0, 1].some((i) => [0, 1].some((j) => p.a[i] + 3 === q.a[j] && p.a[1 - i] === q.a[1 - j]))));
  if (san) return { name: `三面張と両面の${K.length ? '完全' : ''}一向聴`, kan: !!K.length };
  if (K.length) return { name: '両面2つの完全一向聴', kan: true };
  const u = new Set(P.map((z) => z.t)); if (u.size > 1) return { name: null, kan: false };
  const [a, b] = P[0].t.split(',').sort((x, y) => (y === '両面') - (x === '両面'));
  return { name: a === b ? `${a}2つの一向聴` : `${a}と${b}の一向聴`, kan: false };
}
// ポンテンの口：一向聴の手で、鳴けば役のある聴牌になる牌の種類
function riPonten(c, called, melds, wind, rem) {
  const o = [];
  for (let k = 0; k < 27; k++) {
    if (c[k] < 2 || rem[k] <= 0 || (k === 23 && !RI.north)) continue;
    c[k] -= 2; let ok = false;
    for (let d = 0; d < 27 && !ok; d++) {
      if (!c[d]) continue; c[d]--;
      if (riSh(c, called + 1) === 0) { const u = riUke(c, called + 1, 0, rem), q = riOpen(true, c, melds, k, wind, u.mask, rem); ok = u.n > 0 && !q.none && !q.noyk && (!q.part || riCount(q.part, rem) > 0); }
      c[d]++;
    }
    c[k] += 2; if (ok) o.push(k);
  }
  return o;
}
// リーチの後に通った牌の種類（27ビット）を、席ごとに出す。河の並びと鳴きから、切った順を1打ずつたどる
//   切った人の次は右の人。ただし、その牌を誰かが鳴いていれば、鳴いた人が次に切る。たどれない時は null（その時は河だけで見る）
function riPass(s) {
  const n = s.players.map((p) => p.river.length), at = [0, 0, 0], pass = [0, 0, 0], ri = [false, false, false], by = new Map();
  s.players.forEach((p, i) => p.melds.forEach((m) => m.tiles.forEach((t) => by.set(t, i))));
  let cur = s.dealer, left = n[0] + n[1] + n[2];
  while (left--) {
    if (at[cur] >= n[cur]) return null;
    const p = s.players[cur], j = at[cur]++, t = p.river[j], k = tileKind(t);
    if (k < 27) for (let o = 0; o < 3; o++) if (ri[o]) pass[o] |= 1 << k;
    if (p.rflag[j] & 2) ri[cur] = true;
    const c = by.get(t);
    cur = c !== undefined && c !== cur ? c : (cur + 1) % 3;
  }
  return pass;
}
// 切る牌が、リーチした人の全員に対して現物か、スジか。現物＝その人の河に同じ種類があるか、リーチの後に誰かが切って通った。スジ＝現物でなく、両側（片側しか無い牌は片側）の3つ離れた牌が現物
function riGen(k) {
  const R = S.players.map((p, i) => [p, i]).filter(([p, i]) => i !== S.human && p.riichi), q = R.length ? riPass(S) : null;
  if (!R.length || k > 26) return null;
  const v = R.map(([p, i]) => {
    const g = new Set(p.river.map(tileKind));
    if (q) for (let j = 0; j < 27; j++) if ((q[i] >>> j) & 1) g.add(j);
    if (g.has(k)) return 2;
    if (k >= 18) return 0;
    const n = k % 9, side = [n >= 3 ? k - 3 : -1, n <= 5 ? k + 3 : -1].filter((x) => x >= 0);
    return side.every((x) => g.has(x)) ? 1 : 0;
  });
  return v.every((x) => x === 2) ? '現物' : v.every((x) => x === 1) ? 'スジ' : null;
}
// 手に残るドラの枚数（表示牌で決まるドラだけ。色の5・抜き牌は入れない）。drop＝切る牌、add＝鳴く牌
function riDoras(me, drop, add) {
  const d = (t) => S.dora.filter((x) => x < 108 && doraNext(tileKind(x)) === tileKind(t)).length;
  return me.hand.filter((t) => t !== drop).concat(add === undefined ? [] : [add], me.melds.flatMap((m) => m.tiles)).reduce((q, t) => q + d(t), 0);
}
const riShName = (n) => ['テンパイ', 'イーシャンテン', 'リャンシャンテン', 'サンシャンテン'][n] || `${n}シャンテン`;
// 1つの場面の言葉。riFacts が f.koto に添える。answer は [あなた, bot]
function riKoto(f, kind) {
  const me = S.players[S.human], all = riCnt(me.hand), called = me.melds.length;
  return f.x.map((x, i) => {
    if (x.odd || x.sh === undefined) return null;
    const o = { sh: riShName(x.sh), gen: null, dora: 0, machi: null, ponten: false }, c = all.slice(); let cl = called;
    if (kind === 1 && x.tile) { const k = tileKind(x.tile.t); c[k]--; o.gen = riGen(k); o.dora = riDoras(me, x.tile.t); }
    else if (kind === 1) { const k = x.code % 1000, an = x.code < 6000; c[k] -= an ? 4 : 1; if (an) cl++; o.dora = riDoras(me); }
    else if (x.code) {   // 鳴いた後に切る牌は、いちばん良い打牌（riFacts と同じ）。その牌がドラかもしれないので、ドラの枚数は言わない
      o.dora = null; o.ponten = x.code === 1 && x.sh === 0 && !x.none && !x.noyk && f.x[1 - i].sh === 1; return o;
    } else o.dora = riDoras(me);
    if (x.sh === 0) o.machi = riMachi(c, cl);
    if (x.sh === 1 && x.tile) { o.ish = x.uke > 24 ? null : riIsh(c, cl);   // 25枚以上は、くっつきも混じる形なので、名前を付けない
      o.pon = riPonten(c, cl, me.melds, f.wind, f.rem); }
    return o;
  });
}
// ---- 天秤と締め方：アガリ率と打点は、差が線を超えた時だけ言う ----
const KT_Z = 3.5, KT_SD = 1.1;   // 和了1回の枚数の振れは、平均の1.1倍と見る（bot の74通りで、平均の0.43〜1.02倍だった）
// sp＝riSplit の答え、n＝打った回数、v＝得な方（0 あなた、1 bot）。言える時だけ { up（損な方から得な方へ替えると上がるか）, big（0 少し、1 ふつう、2 大きく） }
//   アガリ率は5ポイント以上（表の差が8か、元の2割5分で「ふつう」、20で「大きく」）、打点は1割以上（2割、5割）の違いがある時だけ言う。それより小さい違いは、確かでも言わない
function ktTen(sp, n, v, low) {   // low＝低いアガリ率どうしでも、1.5倍以上違えば言う（放銃率が主な理由の場面。4%と7%など）
  const P = [sp.pa, sp.pb], V = [sp.va, sp.vb], l = 1 - v, o = { rate: null, val: null }, step = (x, a, b) => (x >= b ? 2 : x >= a ? 1 : 0);
  const se = Math.sqrt((P[0] * (1 - P[0]) + P[1] * (1 - P[1])) / n), d = Math.abs(P[0] - P[1]);
  if (d > Math.max(KT_Z * se, low && Math.max(...P) >= 1.5 * Math.min(...P) ? 0 : .05)) o.rate = { up: P[v] > P[l], big: d >= .2 ? 2 : Math.abs(Math.round(P[0] * 100) - Math.round(P[1] * 100)) >= 8 || Math.max(...P) >= 1.25 * Math.min(...P) ? 1 : 0 };   // 「少し」は、表の数字の差が7ポイントまでで、元の2割5分より小さい違いの時だけ
  const c = P.map((p) => p * n);
  if (c[0] >= 100 && c[1] >= 100) {
    const sv = KT_SD * Math.sqrt(V[0] ** 2 / c[0] + V[1] ** 2 / c[1]), q = Math.max(...V) / Math.min(...V) - 1;
    if (Math.abs(V[0] - V[1]) > KT_Z * sv && q >= .1) o.val = { up: V[v] > V[l], big: step(q, .2, .5) };
  }
  return o;
}
// ==== 言葉の表（12/26）====
// 事実と判定は上の riWhy が決めた物（w.text・more・but・kt）のまま。ここから riHead までは、それをミオの話し方で言うだけ。
//   言葉を直す時は、ここだけを直す：KW＝よく使う言葉、riMayoi＝迷いと答えの文、mayoPlain＝迷わない場面の一言、TK＝言い切れない時の文の言い換え。
//   数と牌は元の事実から写す（新しい事実を足さない）。同じ言い方が続かないように、場面の番目 i で2〜3通りから替える。
const KW = { aga: 'アガ', rate: 'アガリ率', val: '打点', safe: '放銃率1%以下の牌' };
// 待ちの呼び方：「カン8索」「9索と白のシャンポン」。名前の付かない形は「3・6筒待ち」
function ktMachi(x, o) {
  const m = o && o.machi, k = riKinds(x.waits), n = m && m.w.length === popN(x.waits) ? m.name : null;
  return n === 'カンチャン' ? `カン${k}` : n === 'ペンチャン' ? `ペン${k}` : n && n.endsWith('単騎') ? `${k}単騎` : n === 'シャンポン' ? `${m.w.map((w) => KIND_JA[w]).join('と')}のシャンポン` : ['リャンメン', 'ノベタン', '三面張'].includes(n) ? `${k}の${n}` : `${k}待ち`;
}
// ---- 残りの文の言い換え----
const TK_T = '(?:[1-9一九](?:・[1-9一九])*(?:索|萬|筒)(?:（[金紫]）)?|東|南|西|北|白ぽっち|白|發|中)', TK_K = `${TK_T}(?:・${TK_T})*`, TK_N = `(?:${TK_T}切り|${TK_T}の(?:暗槓|加槓)|オープンリーチ|リーチ|ダマ|スルー|ポン|大明槓)`, TK_S = '(?:\\dシャンテン|[^。]+?のテンパイ(?:（[^）]+）)?)';
const TK_DO = `(${TK_T}(?:を切る|の対子を崩す|の暗刻を崩す|を鳴く|を大明槓する|を暗槓する|を加槓する)|スルーする)`;
const tkT = (n) => n.replace(/^.+の(暗槓|加槓)$/, '$1').replace(/切り$/, ''), tkIf = (n) => `${tkSu(n)}なら`, tkBut = (n) => `${tkSu(n)}だと`;
const tkDo = (d) => (/を切る$/.test(d) ? d.replace(/を切る$/, '切りだと') : d === 'スルーする' ? 'スルーだと' : `${d}と`), tkDoIf = (d) => (/を切る$/.test(d) ? d.replace(/を切る$/, '切りなら') : d === 'スルーする' ? 'スルーなら' : d.replace(/る$/, 'れば').replace(/鳴く$/, '鳴けば').replace(/するれば$/, 'すれば').replace(/崩れば$/, '崩せば').replace(/崩す$/, '崩せば'));
// その分だけ、どうなるか（遅い方・危ない方）
const TK_EFF = '(和了が減ります|放銃が増えます|遅れて、先にツモられます|(?:放銃した|ツモられた)時の支払いが増えます)';
const tkEff = (e, i) => (e === '和了が減ります' ? [`${KW.rate}が下がります`, `その分${KW.rate}が下がります`][i % 2] : e === '放銃が増えます' ? ['放銃が増えます', '放銃も増えます'][i % 2] : e.startsWith('遅れて') ? ['先にツモられやすくなります', 'その間にツモられやすくなります'][i % 2] : e.replace('支払いが増えます', '支払いも大きくなります'));
// 良い所の言い方：「…んです」「…のが良い所」に続く形
const TK_ADV = { 切る牌の放銃率が低い: '放銃しにくい', 受け入れが多い: '受け入れが広い', シャンテン数が進んでいる: 'テンパイに近い', ドラが1枚多く残る: 'ドラを1枚多く残せる', 金の5が手に残る: '金の5を残せる', 紫の5が手に残る: '紫の5を残せる', 門前で進められる: 'リーチが打てる', 当たり牌の打点が高い: '当たり牌にドラや色の5が多い', 後から降りられる: '後からオリられる', 待ちが切られやすい: '待ちが出やすい', 四暗刻がある: '四暗刻を狙える', ロンでも和了れる: '出アガリもできる', ロンで和了れる: '出アガリできる' };
const tkAdv = (a) => TK_ADV[a] || a, tkSu = (n) => n.replace(/^.+の(暗槓|加槓)$/, '$1');
// 比べられる良い所は「○○の方が」、付く・付かないの良い所は「○○なら」
const tkGrade = (a) => /(やすい|にくい|広い|多い|高い|近い|残せる)$/.test(a), tkHas = (n, a0) => { const a = tkAdv(a0).replace(n === 'リーチ' ? /^リーチの/ : /^$/, ''), m = tkSu(n); return tkGrade(a) ? `${m}の方が${a}` : `${m}${/^ツモなら/.test(a) ? 'だと、' : 'なら'}${a}`; };
const tkMasu = (p) => p.replace(/(やすい|にくい|広い|多い|高い|近い|無い)$/, '$1です').replace(/残せる$/, '残せます').replace(/られる$/, 'られます').replace(/打てる$/, '打てます').replace(/できる$/, 'できます').replace(/れる$/, 'れます').replace(/える$/, 'えます').replace(/(付|引|続)く$/, '$1きます').replace(/引ける$/, '引けます').replace(/狙える$/, '狙えます').replace(/やさない$/, 'やしません').replace(/がある$/, 'があります').replace(/残る$/, '残ります').replace(/しない$/, 'しません');
// 効いた方を取る言い方：「○○ですが、ここは〜を取りたいです」
const tkEnd = (i) => [`その分、${KW.val}が高くなります。`, `${KW.val}も高くなります。`][i % 2];
// [元の文の形, 言い換え…]。先に当たった物を使う。長い形（2文・3文をまとめる物）を先に
const TK = [
  [`(${TK_T})は浮き牌で、切っても(${TK_S})(のまま)?です。${TK_DO}と(${TK_S})に戻り、その分だけ${TK_EFF}。`, (i, x, s, k, d, t, e) => [`${x}は浮き牌なので、切っても${s}${k ? 'のまま' : ''}です。${tkDo(d)}${t}に落ちて、${tkEff(e, i)}。`, `${tkDo(d)}${t}に落ちて、${tkEff(e, i)}。${x}は浮き牌なので、切っても${s}${k ? 'のまま' : ''}です。`, `切っても${s}${k ? 'から下がらない' : 'になる'}のが、浮き牌の${x}です。${tkDo(d)}${t}に落ちて、${tkEff(e, i)}。`], (i, x, s, k, d, t) => [`ここも、${x}切りなら${s}${k ? 'のまま' : ''}で、${tkDo(d)}${t}に落ちます。`]],
  [`${TK_DO}と(${TK_S})です。${TK_DO}と(${TK_S})に戻り、その分だけ${TK_EFF}。`, (i, a, s, d, t, e) => [`${tkDoIf(a)}${s}です。${tkDo(d)}${t}に落ちて、${tkEff(e, i)}。`, `${tkDo(d)}${t}に落ちて、${tkEff(e, i)}。${tkDoIf(a)}${s}です。`], (i, a, s, d, t) => [`ここも、${tkDoIf(a)}${s}で、${tkDo(d)}${t}に落ちます。`]],
  [`${TK_DO}と(${TK_S})です。スルーすると(${TK_S})のままです。スルーは、その分だけ${TK_EFF}。`, (i, a, s, t, e) => [`${tkDoIf(a)}${s}です。スルーだと${t}のままで、${tkEff(e, i)}。`, `スルーだと${t}のままで、${tkEff(e, i)}。${tkDoIf(a)}${s}です。`], (i, a, s, t) => [`ここも、${tkDoIf(a)}${s}で、スルーだと${t}のままです。`]],
  [`どちらも(${TK_S})ですが、${TK_DO}と(?:(${TK_K})の受け入れが消えて、(?:(${TK_K})が増えても、合計は)?|受け入れが)(\\d+)枚から(\\d+)枚に減り(?:ます|、その分だけ${TK_EFF})。`, (i, s, d, k, g, a, b, e) => { const z = e ? `減って、${tkEff(e, i)}。` : '減ります。', m = k ? `${k}を引いても進まなくなります。${g ? `${g}は増えますが、合わせると` : '受け入れは'}` : '受け入れが'; return [`どちらも${s}ですが、${tkDo(d)}${m}${a}枚から${b}枚に${z}`, `${tkDo(d)}${m}${a}枚から${b}枚に${z}どちらも${s}です。`]; }, (i, s, d, k, g, a, b) => [`ここも${s}どうしで、${tkDo(d)}受け入れが${a}枚から${b}枚に減ります。${k ? `消えるのは${k}${g ? `、増えるのは${g}` : ''}です。` : ''}`]],
  [`待ちは、(${TK_N})が(${TK_K})、(${TK_N})が(${TK_K})で、どちらも(\\d+)枚です。(${TK_K})の方が、切られやすい牌です。(?:(${TK_N})の方が、和了が増えます。)?`, (i, n, k, m, l, a, w, g) => [`${tkSu(n)}なら${k}待ち、${tkSu(m)}なら${l}待ちです。どちらも${a}枚ですが、${w}の方が出やす${g ? `いので、${tkSu(g)}の${KW.rate}が高くなります` : `い牌です`}。`, `待ちはどちらも${a}枚です。ただ、出やすいのは${tkSu(w === k ? n : m)}で待てる${w}の方です。${g ? `${KW.rate}も、こちらの方が高くなります。` : ''}`]],
  [`待ちは、(${TK_N})が(${TK_K})の(\\d+)枚、(${TK_N})が(${TK_K})の(\\d+)枚です。(${TK_K})の方が、切られやすい牌です。(?:${TK_N}の方が、和了が増えます。)?`, (i, n, k, a, m, l, b, w) => [`待ちは${tkSu(n)}なら${k}の${a}枚、${tkSu(m)}だと${l}の${b}枚です。${w}の方が出やすい牌です。`]],
  [`待ちが、(${TK_N})は(${TK_K})の(\\d+)枚(（[^）]+）)?、(${TK_N})は(${TK_K})の(\\d+)枚(（[^）]+）)?です。(?:${TK_N}は、その分だけ${TK_EFF}。)?`, (i, n, k, a, p, m, l, b, q, e) => { const z0 = +b === 0, z = z0 ? '待ちですが、もう1枚も残っていません。' : e ? `の${b}枚${q || ''}で、${tkEff(e, i)}。` : `の${b}枚${q || ''}です。`; return [`待ちは${tkSu(n)}なら${k}の${a}枚${p || ''}です。${tkSu(m)}だと${l}${z}`, `${tkSu(n)}なら${k}の${a}枚${p || ''}で待てます。${tkSu(m)}だと${l}${z}`]; }],
  [`放銃率が違います。(${TK_N})は([\\d%未満]+)、(${TK_N})は([\\d%未満]+)です。(?:${TK_N}は、その分だけ放銃が増えます。)?`, (i, n, p, m) => [`${tkT(m)}の方が放銃しにくい牌です。${tkT(n)}を切ると、放銃率が上がります。`]],
  [`(${TK_T})は(金|紫)の5で、1翻と祝儀(\\d)枚が消えます。(ドラ\\d?です。)?(?:(?:手に残す)?${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, x, c, g, d) => [`${x}を切ると、1翻と祝儀が消えます。${d ? 'しかもドラです。' : ''}手に残しておきたい牌です。`, `${x}は、切ると1翻と祝儀を失います。${d ? 'しかもドラです。' : ''}残した方が、${KW.val}が高くなります。`]],
  [`(${TK_T})はドラ(\\d?)です。(?:手に残す)?${TK_N}の方が、和了った時の収入が大きくなります。`, (i, x, d) => [`${x}はドラ${d}なので、手に残したい牌です。残した方が、${KW.val}が高くなります。`, `ドラ${d}の${x}は残しておきたい牌です。その分、${KW.val}が高くなります。`]],
  [`待ちの(${TK_K})は、残り(\\d+)枚のうち(\\d+)枚が(ドラか金・紫の5|ドラ|金・紫の5)です。(${TK_K})は、(?:1枚もありません|(\\d+)枚のうち(\\d+)枚です)。(?:(${TK_N})の方が、和了った時の収入が大きくなります。)?`, (i, k, a, b, h, l, c, d, n) => [`${n ? tkIf(n) + '、' : ''}待ちの${k}は残り${a}枚のうち${b}枚が${h}です。${l}の方は${c ? `${c}枚のうち${d}枚` : '1枚もありません'}${c ? 'です' : ''}。${tkEnd(i)}`, `${n ? tkIf(n) + '、' : ''}待ちの${k}は残り${a}枚のうち${b}枚が${h}です。${l}は${c ? `${c}枚のうち${d}枚です` : '1枚もありません'}。${tkEnd(i)}`]],
  [`リーチをかけると、1翻と、一発・裏ドラの分が付きます。待ちは(${TK_K})の(\\d+)枚です。リーチの方が、和了った時の収入が大きくなります。`, (i, k, a) => [`リーチをかければ1翻付いて、一発や裏ドラも狙えます。待ちは${k}の${a}枚です。`, `待ちは${k}の${a}枚です。リーチの1翻に、一発や裏ドラも狙える分、${KW.val}が高くなります。`], (i, k, a) => [`ここも、リーチの1翻と、一発や裏ドラを狙いたい所です。待ちは${k}の${a}枚です。`]],
  ['リーチをかけると、1翻と、一発・裏ドラの分が付きます。', () => ['リーチをかければ1翻付いて、一発や裏ドラも狙えます。', 'リーチの1翻に、一発や裏ドラも狙えるのが大きい所です。']],
  [`待ちは(${TK_K})の(\\d+)枚です。リーチの方が、和了った時の収入が大きくなります。`, (i, k, a) => [`待ちは${k}の${a}枚です。${tkEnd(i)}`]],
  ['ダマでは役が無く、ロンで和了れません。(?:リーチの方が、和了が増えます。)?', () => ['ダマだと役が無いので、出アガリできません。リーチをかければ、出アガリもできます。', 'リーチをかければ、出アガリできます。ダマだと役が無く、ツモでしかあがれません。'], () => ['ここも、ダマだと役が無く、出アガリできません。']],
  ['オープンは1翻高く、リーチしていない人は当たり牌を切れないので、ツモの和了が増えます。', () => ['オープンなら1翻高くなります。リーチしていない人は当たり牌を切れないので、ツモであがる回数も増えます。']],
  [`${TK_DO}と四暗刻の単騎待ちで、ロンでも役満です。(${TK_N})では、四暗刻になりません。(?:${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, d, m) => [`${tkDoIf(d)}四暗刻の単騎待ち。出アガリでも役満です。${tkBut(m)}、四暗刻が消えてしまいます。`, `四暗刻の単騎待ちに取れます。${tkDoIf(d)}、出アガリでも役満です。${tkBut(m)}、四暗刻が消えます。`]],
  [`(${TK_T})を切ると、(${TK_K})(をツモれば|で和了れば)四暗刻です。(${TK_N})では、(?:付きません|四暗刻になりません)。(?:${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, x, k, h, m) => [`${x}切りなら、${k}${h}四暗刻です。${tkBut(m)}四暗刻はありません。`, `四暗刻が見える手です。${x}を切れば、${k}${h}四暗刻です。${tkBut(m)}それが消えます。`]],
  [`(${TK_T})を切ると([^。]+?)が付き、ツモなら四暗刻です。(${TK_T})を切ると([^。]+?)だけです。(?:${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, x, y, z, q) => [`${x}切りなら${y}が付いて、ツモれば四暗刻です。${z}切りだと${q}だけになります。`, `ツモれば四暗刻、出アガリでも${y}が付くのが${x}切りです。${z}切りだと、${q}だけです。`]],
  [`(${TK_T})を切ると([^。]+?)が付きます。(${TK_T})を切ると([^。]+?)だけです。(?:${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, x, y, z, q) => [`${x}切りなら、${y}が付きます。${z}切りだと${q}だけです。`, `${z}切りだと${q}だけですが、${x}切りなら${y}が付きます。`]],
  [`${TK_DO}と(${TK_K})待ちのテンパイですが、役が無いので和了れません。${TK_DO}と(${TK_K})の(\\d+)枚で和了れます。(?:${TK_N}は、その分だけ${TK_EFF}。)?`, (i, d, k, e, l, a) => [`${tkDo(d)}${k}待ちのテンパイですが、役がありません。${tkDoIf(e)}${l}の${a}枚であがれます。`, `テンパイでも、役が無いと和了れません。${tkDo(d)}${k}待ちで、役がありません。${tkDoIf(e)}${l}の${a}枚で和了れます。`]],
  [`スルーなら門前のままなので、リーチをかけられて、一発・裏ドラも付きます。(?:スルーの方が、和了った時の収入が大きくなります。)?`, (i) => [`スルーすればリーチが打てて、一発や裏ドラも狙えます。${tkEnd(i)}`, `リーチが打てるように、鳴かずに進めたい手です。一発や裏ドラも狙えます。${tkEnd(i)}`], () => ['ここもスルーして、リーチと、一発や裏ドラを狙いたいです。']],
  [`テンパイした時の待ちが違います。(${TK_N})は平均([\\d.]+)枚、(${TK_N})は平均([\\d.]+)枚です。(?:(${TK_N})(?:は、その分だけ|は)${TK_EFF}。)?`, (i, n, a, m, b, z, e) => [`テンパイした時の待ちは、${tkIf(n)}平均${a}枚、${tkBut(m)}${b}枚です。${e ? `${tkBut(z)}${tkEff(e, i)}。` : ''}`, `${tkIf(n)}、テンパイした時の待ちが平均${a}枚です。${tkBut(m)}${b}枚${e ? `で、${tkEff(e, i)}` : 'です'}。`]],
  [`次の形の広さが違います。1つ進んだ後の受け入れは、(${TK_N})が平均(\\d+)枚、(${TK_N})が平均(\\d+)枚です。(?:(${TK_N})は、その分だけ${TK_EFF}。)?`, (i, n, a, m, b, z, e) => [`1つ進んだ後の受け入れは、${tkIf(n)}平均${a}枚、${tkBut(m)}${b}枚です。${e ? `${tkBut(z)}${tkEff(e, i)}。` : ''}`, `${tkIf(n)}、1つ進んだ後の受け入れが平均${a}枚です。${tkBut(m)}${b}枚${e ? `で、${tkEff(e, i)}` : 'です'}。`]],
  [`(${TK_N})の方が、テンパイした時に([^。]+?)が付きやすい形です。(?:その分だけ、和了った時の収入が大きくなります。)?`, (i, n, y) => [`${tkIf(n)}、テンパイした時に${y}が付きやすい形です。${tkEnd(i)}`, `${y}を見たい手です。${tkIf(n)}、テンパイした時に付きやすくなります。`]],
  [`(${TK_T})を(暗槓|加槓|大明槓)しても、(${TK_S})のままで、槓ドラの表示牌が1枚増えます。`, (i, x, k, s) => [`${x}を${k}しても${s}のままです。槓ドラの表示牌も1枚増えます。`]],
  ['カンをすると、嶺上牌を1枚引けて、槓ドラの表示牌が1枚増えます。', () => ['カンをすれば、嶺上牌を1枚引けます。槓ドラの表示牌も1枚増えます。']],
  [`いちばん大きい(和了|放銃|ツモられた分)の差は、手の形だけでは説明しきれません。(和了|放銃|ツモられた分)の差は、こう見ます。`, (i, a, b) => { const z = (t) => (t === 'ツモられた分' ? 'ツモられた時の支払い' : t); return [`いちばん差が付いたのは${z(a)}ですが、手の形からは説明しきれません。${z(b)}の差なら、理由が言えます。`, `${z(a)}の差がいちばん大きいのですが、手の形からは説明しきれません。${z(b)}の方を見ます。`]; }],
  ['これが一因ですが、これだけでは説明しきれない差です。', () => ['理由は、これだけではありません。']],
  ['手の形だけでは説明しきれない差です。', () => ['差は出ていますが、手の形からは理由を言い切れません。', '差ははっきり出ています。ただ、手の形だけでは説明しきれません。']],
  [`待ちも(\\d+)枚と(\\d+)枚で、(${TK_N})の方が多くなります。`, (i, a, b, n) => [`待ちも${a}枚と${b}枚で、${tkSu(n)}の方が多いです。`, `待ちの数も、${a}枚と${b}枚で${tkSu(n)}の方が多いです。`]],
  [`([^。、]+)のも、(${TK_N})です。`, (i, a, n) => [`それに、${tkMasu(tkHas(n, a))}。`, `${tkSu(n)}は${tkAdv(a)}のも良い所です。`]],
  [`([^。、]+)のは(${TK_N})、([^。、]+)のは(${TK_N})です。`, (i, a, n, b, m) => [`${tkMasu(tkHas(n, a))}。でも、${tkMasu(tkHas(m, b))}。`, `${tkAdv(a)}のは${tkSu(n)}、${tkAdv(b)}のは${tkSu(m)}。どちらにも良い所があります。`, `${tkMasu(tkHas(n, a))}が、${tkMasu(tkHas(m, b))}。`]],
  [`([^。、]+)のは(${TK_N})ですが、枚数の差は、まだどちらとも言えません。`, (i, a, n) => [`${tkMasu(tkHas(n, a))}。ただ、それでプラスかどうかは、まだ言い切れません。`, `${tkAdv(a)}のは${tkSu(n)}ですが、どちらがプラスかは、まだ言えません。`, `${tkHas(n, a)}んですが、プラスになるかは、まだ言い切れません。`]],
  [`([^。、]+)のは(${TK_N})ですが、枚数にすると、差はほとんど出ません。`, (i, a, n) => [`${tkMasu(tkHas(n, a))}が、全部合わせると、ほとんど変わりません。`, `${tkAdv(a)}のは${tkSu(n)}の方です。でも、全部合わせると差はほとんどありません。`]],
  [`([^。、]+)のは(${TK_N})です。`, (i, a, n) => [`${tkAdv(a)}のは、${tkSu(n)}の方です。`]],
  ['和了・放銃のどちらで差が付いたかは、まだ言い切れません。', () => ['あがりと放銃のどちらで差が付いたかは、まだ言い切れません。']],
  ['槓をすると、リーチしている人のドラも増えます。', () => ['槓をすると、リーチしている人のドラも増えます。']],
  [`(${TK_N})は、その分だけツモられた時の支払いが増えます。`, (i, n) => [`${tkBut(n)}ツモられた時の支払いも大きくなります。`]],
  [`${TK_DO}と([^。]+?)が付きます。${TK_DO}とリーチのほかに役はありません。(?:${TK_N}の方が、和了った時の収入が大きくなります。)?`, (i, d, y, e) => [`${tkDo(e)}リーチのほかに役がありませんが、${tkDoIf(d)}${y}が付きます。`, `${tkDoIf(d)}${y}が付きます。${tkDo(e)}、リーチのほかに役がありません。`]],
  [`${TK_DO}とリーチのほかに役はありません。`, (i, d) => [`${tkDo(d)}、リーチのほかに役はありません。`]],
  [`${TK_DO}と([^。]+?)が付きます。`, (i, d, y) => [`${tkDoIf(d)}、${y}が付きます。`]],
  [`(${TK_N})はオープンなので、1翻高くなります。`, (i, n) => [`${tkSu(n)}はオープンなので、1翻高くなります。`]],
  [`${TK_DO}とテンパイですが、(待ちの|和了れる)(${TK_K})は1枚も残っていません。`, (i, d, w, k) => [`${tkDo(d)}テンパイですが、${w}${k}はもう1枚も残っていません。`]],
  [`${TK_DO}と、待ち牌を4枚とも自分で使っているため、ノーテンです。`, (i, d) => [`${tkDo(d)}、待ち牌を4枚とも自分で使うので、ノーテンです。`]],
  [`${TK_DO}とテンパイですが、役が無いので和了れません。`, (i, d) => [`${tkDo(d)}テンパイでも、役が無いのでアガれません。`]],
  [`${TK_DO}と(\\dシャンテン)で、受け入れは(\\d+)枚です。`, (i, d, s, a) => [`${tkDoIf(d)}${s}で、受け入れは${a}枚あります。`]],
  [`待ちは(${TK_K})の(\\d+)枚です。`, (i, k, a) => [`待ちは${k}の${a}枚です。`]],
  [`(${TK_T})はドラ(\\d?)です。`, (i, x, d) => [`${x}はドラ${d}なので、手に残したい牌です。`]],
  [`今の待ちは(\\d+)枚ですが、引くと待ちが3枚以上増える牌が(\\d+)枚あります。リーチをかけると、手を替えられません。`, (i, a, b) => [`今の待ちは${a}枚ですが、引けば待ちが3枚以上増える牌が${b}枚あります。リーチをかけると、もう手を替えられません。`]],
  [`引くと(受け入れ|待ち)が3枚以上増える牌が、(${TK_N})は(\\d+)枚、(${TK_N})は(\\d+)枚あります。`, (i, u, n, a, m, b) => [`引けば${u}が3枚以上増える牌が、${tkSu(n)}なら${a}枚。${tkSu(m)}だと${b}枚です。`]],
  [`${TK_DO}と(${TK_S})に戻ります。`, (i, d, s) => [`${tkDo(d)}${s}に落ちます。`]],
  [`(${TK_T})は浮き牌で、切っても(${TK_S})(のまま)?です。`, (i, x, s, k) => [`${x}は浮き牌なので、切っても${s}${k ? 'のまま' : ''}です。`]],
  [`次に切れる安全な牌が、(${TK_N})なら(\\d+)枚、(${TK_N})なら(\\d+)枚残ります。`, (i, n, a, m, b) => [`${tkIf(n)}、次の巡目からも${KW.safe}が${a}枚残ります。${tkBut(m)}${b}枚です。`, `次の巡目からの${KW.safe}は、${tkIf(n)}${a}枚、${tkBut(m)}${b}枚です。`]],
  [`${TK_DO}と役牌の(${TK_T})の対子が崩れて、鳴いて役を付ける道が消えます。`, (i, d, k) => [`${tkDo(d)}役牌の${k}の対子が崩れて、鳴いて役を付けられなくなります。`]],
  [`${TK_DO}と、ツモで和了った時に三暗刻が付く待ちがあります。`, (i, d) => [`${tkDoIf(d)}、ツモれば三暗刻が付く待ちがあります。`]],
  [`${TK_DO}と、嶺上牌を1枚引けます。`, (i, d) => [`${tkDoIf(d)}、嶺上牌を1枚引けます。`]],
  [`(${TK_T})を鳴いただけでは、まだ役がありません。(?:(${TK_K})も鳴ければ、役が付きます。|このまま([^。]+?)でそろえば、役が付きます。)?`, (i, k, p, y) => [`${k}を鳴いただけでは、まだ役がありません。${p ? `${p}も鳴ければ、役が付きます。` : y ? `役が付くのは、${y}でそろった時です。` : ''}`]],
  [`(${TK_T})を鳴けば、役が確定します。`, (i, k) => [`${k}を鳴けば、役が付きます。`]],
  [`鳴く(${TK_T})はドラなので、手の中のドラが(\\d+)枚増えます。`, (i, k, d) => [`鳴く${k}はドラなので、ドラが${d}枚増えます。`]],
  [`ダマでは、ロンで和了れない待ちがあります(（[^）]+）)?。`, (i, p) => [`ダマだと、出アガリできない待ちがあります${p || ''}。`]],
  [`([^。、]+?)があるので、ダマでもロンで和了れます。相手にも警戒されません。`, (i, y) => [`${y}があるので、ダマでも出アガリできます。相手にも警戒されません。`]],
  [`リーチをかけると、後から危ない牌を引いても止められません。`, () => ['リーチをかけると、後から危ない牌を引いてもオリられません。']],
  [`ふつうのリーチなら、待ちが見えないので、ロンでも和了れます。`, () => ['ふつうのリーチなら、待ちが見えないので、出アガリもできます。']],
  [`([^。、]+?)が残るのは、(${TK_N})の方だけです。`, (i, y, n) => [`${y}が残るのは、${tkSu(n)}の方だけです。`]],
  [`${TK_DO}と(${TK_S})です。`, (i, d, s) => [`${tkDoIf(d)}${s}です。`]],
  [`スルーすると(${TK_S})のままです。`, (i, s) => [`スルーだと${s}のままです。`]],
  ['足すと、ほぼ同じになります。', () => ['合わせると、ほとんど同じです。', '合わせると、差はほとんどありません。']],
  ['足した差は、まだどちらとも言えません。', () => ['合わせてどちらが優位かは、まだ言えません。', '合わせてどちらがプラスかは、まだ分かりません。']],
  ['([^。]+?)はあなたの選択、([^。]+?)は私の選択の期待値が高いです。', (i, a, b) => { const z = (t) => t.replace(/の分/g, '').replace('ツモられた分', 'ツモられた時の支払い'); return [`${z(a)}ではあなたの選択、${z(b)}では私の選択の方が良いです。`, `${z(a)}だけ見ればあなたの選択、${z(b)}だけ見れば私の選択です。`]; }],
  ['手の形も、枚数も、ほとんど変わりません。', () => ['どちらを選んでも、ほとんど変わりません。好きな方で大丈夫ですよ。']],
  ['枚数にすると、差はほとんど出ません。', () => ['全部合わせると、差はほとんどありません。']],
  ['枚数の差は、まだどちらとも言えません。', () => ['どちらがプラスかは、まだ言えません。']],
  ['手の形の差も、枚数の差も、はっきりしません。', () => ['手の形にも、その先の結果にも、はっきりした差は出ませんでした。']],
  [`(${TK_N})の方が、和了った時の収入が大きくなります。`, (i) => [tkEnd(i)]],
  [`その分だけ、和了った時の収入が大きくなります。`, (i) => [tkEnd(i)]],
  [`(${TK_N})の方が、和了が増えます。`, (i, n) => [`${tkIf(n)}${KW.rate}が高くなります。`]],
  [`(${TK_N})は(?:、その分だけ${TK_EFF}|和了が遅れて、その間にツモられます)。`, (i, n, e) => [`${tkBut(n)}${tkEff(e || '遅れて', i)}。`]],
].map(([r, f, g]) => [new RegExp(`^${r}`), f, g]);
// 語気の強い言い方は、1つの説明に1つまで（b.k で数える）。b.s＝その局で同じ理由を前に話した（短い言い方があれば、そちらを使う）
const TK_GOKI = /んです|ですよ|ですね|ますね/g, tkGoki = (t) => (t.match(TK_GOKI) || []).length;
const tkKana = (t) => t.replace(/(?:和了|あが)(?=[らりるれっ])/g, KW.aga).replace(/和了/g, `${KW.aga}リ`).replace(new RegExp(`${KW.aga}り(?!ま)`, 'g'), `${KW.aga}リ`).replace(/(\d)シャンテン/g, (q, n) => riShName(+n));
// 用語は漢字で書く。照らす元の文は変えず、画面に出す時に替える
const TK_JI = [['受け入れ', '受け'], ['イーシャンテン', '一向聴'], ['リャンシャンテン', '二向聴'], ['サンシャンテン', '三向聴'], [/(\d)シャンテン/g, (q, n) => `${'零一二三四五六七八'[n]}向聴`], ['シャンテン', '向聴'], ['テンパイ', '聴牌'], ['リャンメン', '両面'], ['カンチャン', '嵌張'], ['ペンチャン', '辺張'], ['シャンポン', '双碰'], ['ノベタン', '延べ単'], ['チートイツ', '七対子'], ['フリテン', '振聴'], ['タンヤオ', '断么九']];
const tkJi = (t) => TK_JI.reduce((p, [a, b]) => (typeof a === 'string' ? p.split(a).join(b) : p.replace(a, b)), t || '');
function tkSay(text, i, b = { k: 0 }) {
  let t = text, o = '', n = i;
  while (t) {
    const hit = TK.map(([r, f, g]) => [t.match(r), f, g]).find((x) => x[0]);
    if (hit) {
      const v = (b.s && hit[2] ? hit[2] : hit[1])(n, ...hit[0].slice(1)), m = v.map((_, q) => v[(n + q) % v.length]), say = m.find((x) => b.k + tkGoki(x) <= 1) || m[0];
      o += say; b.k += tkGoki(say); t = t.slice(hit[0][0].length); n++;
    } else { const j = t.indexOf('。') < 0 ? t.length : t.indexOf('。') + 1; o += t.slice(0, j); t = t.slice(j); }
  }
  return tkKana(o);
}
// ==== 迷い====
// 文は、二択か気がかりを短く置く → 答え → 決め手。言葉は下の表
//   ・打つ人が分かっている事（聴牌している、向聴が落ちる、現物である）は、説明として言わない。例外は、役が無い・待ちが残っていないの見落とし
//   ・「怖いと思いますが」は、親のリーチに悪い待ちで向かう時だけ。迷いの元が見えない時は、答えだけにする
//   ・打点は、アガった時に取れる枚数で言う（ドラの枚数で言わない）
//   ・答えから入る。比べる相手は「〜より、」で添える。「アガリ率が上がります」「放銃率の高い牌です」のように、下の表を読めば分かる事だけの文は言わず、答えで終える
//   ・決め手は、下の表の数字（アガリ率・打点・放銃率）の向きと、内わけの行が合う時だけ。条件を替えた打ち比べができるまで、答えが替わる境目は言わない
//   ・計算は、1枚切った後を bot が打つ比べなので、「オリるより」とは言わない
const KT_UNIT = 1;   // 線の1つ分（枚）。ザン・DUO の解説を画面に出す時に、ルールごとに替える
const MAYO_OPEN = 10;   // 「見た目枚数で待ちが○枚あるので、強気に」と言う線：先制で10枚以上
const MAYO_GAP = 30;   // 放銃率の差で迷うと見る線：3ポイント
const MAYO_PUSH = 50;   // 「押す」と言う線：放銃率5%以上の牌
// 待ちが良くない：両面・多面張でないか、残り3枚以下
const mayoBad = (x, o) => x.sh === 0 && !!x.win && (x.win <= 3 || !(o && o.machi && RI_RYOKEI.includes(o.machi.name)));
const mayoDama = (x) => !!(x.yo && x.yok && x.yo.max && !x.yo.no && !x.furi);   // ダマでも、どの待ちでも出アガリできる
const mayoDeru = (x) => (x.furi && x.win ? 'フリテンなので、ツモでしかアガれません。' : mayoDama(x) ? 'ダマでも出アガリできます。' : '');
// 切る牌の比べの答え。u＝差が線の何倍か
const mayoYu = (a, u) => `${a}が${u < 3 ? 'わずかに' : u >= 7 ? 'はっきり' : ''}優位です。`;
const mayoHo = (a, u) => mayoYu(`${a}ほう`, u);   // a＝勧める動作（「7索から押す」「曲げる」）。比べる文は、必ずこの形で動作まで言う
// する・しないの答え：[差が小さい時, ふつうの時]
const mayoDo = (u, small, say) => (u < 3 ? mayoHo(small, u) : say);
// 回す手：放銃率の低い牌を切って、向聴を落とす手（z が回す手、x が比べる手）。オリも、ここに入る
const mayoMawasu = (f, x, z) => !!(f.ri && x.tile && z.tile && z.sh > x.sh && x.pm - z.pm >= MAYO_GAP);
// 打ち手が選んだ手が、回す手か。オリきる打ち方との比べを言うのは、この時だけ（ダマを選んだ時は、ダマとリーチの比べで答える）
const mayoOri = (f, v) => v === 1 && mayoMawasu(f, f.x[1], f.x[0]) && f.x[1].pm >= MAYO_PUSH;
// 安全な牌で、アガリを残せる場面か（リーチを受けていて、勧める牌の放銃率が5%未満、向聴は落ちない、その手のアガリ率が10%以上で、打ち手の手より下がらない）
//   'oshi'＝打ち手は危ない牌を切った、'kuzu'＝打ち手は手を崩して安全な牌を切った、''＝言わない
const MAYO_NOKOSU = .1;   // 「アガリを残す」と言う線：10回に1回はアガれる事
function mayoNokosu(f, v, sp) {
  const x = f.x[1], y = f.x[0];
  if (v !== 1 || !f.ri || f.rii || !sp || !x.tile || !y.tile || x.fl || y.fl || x.odd || y.odd || x.pm >= MAYO_PUSH || y.sh < x.sh || sp.pb < MAYO_NOKOSU || sp.pb < sp.pa) return '';
  return y.pm >= MAYO_PUSH && y.pm - x.pm >= MAYO_GAP ? 'oshi' : y.pm < MAYO_PUSH && y.sh > x.sh && x.sh > 0 ? 'kuzu' : '';
}
// ずっとダマとの比べだけが言えた時。見出しで、この巡だけのダマとは言い切れない事を、本文で、ずっとダマよりは優位な事を言う
//   「何を引いたら曲げるか」は、引いた牌ごとに数える口がエンジンにできるまで言わない
const mayoSoku = (z) => (z.open ? 'オープンリーチ' : '即リー');
const mayoZuttoHead = (z, kono) => (z.kind === 'none' ? kono ? 'この巡だけダマにしても、ほとんど同じです' : `${mayoSoku(z)}とダマは、ほとんど同じです` : `${mayoSoku(z)}とダマは、優劣がはっきりしません`);
const mayoZutto = (z) => `ただ、ずっとダマで構えるよりは、${z.cut ? `${z.cut}を切っての` : ''}${mayoSoku(z)}が優位です。`;
// 10秒に間に合わず、ずっとダマとの比べが終わらなかった時の一言。差を数え終わった、この巡だけのダマとの比べだけを、比べた相手を入れて言う
function mayoKono(z) {
  const m = `${z.cut ? `${z.cut}を切って` : ''}${z.open ? '開ける' : '曲げる'}`;
  if (z.kind !== 'say') return 'ずっとダマで構える手とは、まだ比べ終えていません。';
  return z.m > 0 ? `この巡だけダマにするよりも、${m}ほうが優位です。` : `すぐに${m}よりも、この巡はダマで構えるほうが優位です。`;
}
// 迷いの種類（type）、二択か気がかり（q）、答え（a）、決め手（d・e）。w＝riWhy の答え。own＝答えの文に、見出しに無い事が入っている
function riMayoi(w, i) {
  const k = w.kt, { f, v, sp } = k, x = f.x[v], y = f.x[1 - v], K = f.koto || [], ox = K[v] || {}, oy = K[1 - v] || {}, A = tkSu(riName(f, v)), B = tkSu(riName(f, 1 - v)), At = tkT(riName(f, v)), Bt = tkT(riName(f, 1 - v));
  const t = sp ? ktTen(sp, sp.n, v, true) : { rate: null, val: null }; if (f.x.some(riYkm)) t.val = null;   // 役満のある手では、打点の話をしない
  const dir = (q) => (q ? (q.up ? 1 : -1) : 0), r = dir(t.rate), g = dir(t.val), sg = v ? -1 : 1, u = Math.abs(k.m) / KT_UNIT, r0 = k.r0 * sg, r1 = k.r1 * sg, yu = (a) => mayoYu(a, u), kiru = x.tile ? `${At}を切${x.fl ? `って${x.fl === 2 ? '開ける' : '曲げる'}` : 'る'}` : `${A}の`, bai = sp ? Math.max(sp.va, sp.vb) / Math.min(sp.va, sp.vb) : 1;
  const yaru = (small, say) => (v ? mayoDo(u, small, say) : mayoHo(small, u));   // 「〜しましょう」は、bot の手を勧める時だけ。打ち手がもう選んでいる時は「〜ほうが優位です」
  const cut = !!(x.tile && y.tile), same = cut && x.tile.k === y.tile.k, danger = cut && !!f.ri, gen = (o) => (o.gen === '現物' ? '現物の' : '放銃率の低い');
  // 決め手：片方が下がり、もう片方の伸びがそれを上回る時（アガリの行が合わせてプラスの時だけ）と、打点が大きく違う時だけ
  const val = t.val && t.val.big && bai >= 1.7 ? `${A}のほうが、アガった時の${KW.val}が${bai < 2.3 ? '倍近く' : 'ずっと'}大きいです。` : '';
  const dt = r0 <= 0 ? (g > 0 && !r ? val : '') : r > 0 && g < 0 ? `${A}なら、${t.val.big ? `${KW.val}は落ちますが、それ以上に${KW.rate}が上がります。` : `${KW.val}はそこまで落ちず、${KW.rate}が上がります。`}` : g > 0 && r < 0 ? `${A}なら、${KW.rate}は下がりますが、それ以上に${KW.val}が上がります。` : g > 0 && !r ? val : '';
  // 見落とし：損な方が、役が無いか、待ちが残っていなくてアガれない聴牌。迷いより先に言う
  const miss = y.sh !== 0 || same ? '' : y.none ? `${B}だと役が無く、アガれません。` : !y.noyk && !y.win ? `${B}だと、待ちがもう残っていません。` : '';
  // 条件を替えた打ち比べで確かめた事：オリきる打ち方との比べ、決め手の受け、答えが替わる境目
  const cs = cfSay(w.cf), ce = (type) => {
    if (!w.cf || !w.cf.done) return '';
    const c = w.cf.cut, nm = c ? tkT(riKinds(c.ks.reduce((z, j) => z | (1 << j), 0))) : '';
    const o = !mayoOri(f, v) ? '' : cs.ori > 0 ? (type === 'osu' ? '' : `オリきるよりも、${x.fl ? '追いかける' : '押す'}ほうが優位です。`) : cs.ori < 0 ? `ただ、${x.fl ? '追いかける' : '押す'}よりも、オリきるほうが優位です。` : '';
    const lo = c && c.wait ? 'ダマ' : B, e = cs.edge ? `${cs.edge.left ? `見た目枚数で${c.wait ? '待ち' : nm}が${cs.edge.left}枚なら` : `${c.wait ? '待ち' : nm}がもう無ければ`}、${cs.edge.rev ? `${lo === 'ダマ' ? 'この巡だけダマにする' : y.tile ? `${Bt}を切る` : `${B}の`}ほうが優位です。` : lo === 'ダマ' ? 'この巡だけダマにしても、差はほぼありません。' : '差はほぼありません。'}` : '';
    if (miss) return o;
    const no = same && x.fl && !y.fl && y.yo ? y.yo.no & x.waits : 0, g1 = cs.ron && no ? `${y.yo.max || cfList(x.waits).some((j) => f.rem[j] > 0 && !((no >>> j) & 1)) ? `ダマだと、${riKinds(no)}で` : '役が無いダマだと、'}出アガリできないのが痛いです。` : cs.up && !/打点/.test(dt) && !f.x.some(riYkm) ? `${KW.val}の伸びが決め手です。` : '';
    return o + g1 + (!e && cs.key && x.uke > y.uke && (x.sh || w.cf.out.cut[0].left) ? (x.sh === 0 && y.sh === 0 ? '待ちの広さが決め手です。' : c.ks.length <= 2 ? `${nm}の受けが決め手です。` : '受けの広さが決め手です。') : '') + e;
  };
  const out = (type, q, a, d, own) => ({ type, q, a, d: d === undefined ? dt : d, e: ce(type), own: !!own });
  if (miss) return out('', '', miss, '', true);
  const oya = (f.riP || []).some((p) => p.oya), two = f.ri > 1;
  // 追いかけるか（ダマ・回す手との比べ）
  if (danger && !!x.fl !== !!y.fl) {
    if (x.fl) {
      const bad = mayoBad(x, ox), dama = y.sh === 0, cheap = !two && cs.cheap && !riYkm(x);   // cheap：アガった時の1人あたりの枚数が、リーチした人の半分以下
      const kowai = two ? '2人からリーチが入っていて、' : oya && bad ? `相手は親で、こちらは待ちも${cheap ? `悪く、アガっても${KW.val}で見合わなそうな形` : '悪い形'}。` : oya ? '親のリーチが怖く、' : bad ? '待ちが悪く、' : 'リーチを受けていて、';
      if (dama) return out('oi', `${kowai}${oya && bad && !two ? '怖いので' : ''}ダマにしたくなり${v ? 'ますが' : 'そうですが'}、`, yaru(`${same ? '' : `${At}を切って`}曲げる`, mayoHo(`${same ? '' : `${At}を切って`}曲げる`, u)));   // 打ち手がダマを選んだ：ダマとリーチの比べで答える
      return out('oi', two ? '2人からリーチが入っていますが、' : oya && bad ? `${kowai}怖いと思いますが、` : oya ? '親のリーチですが、' : bad ? '待ちは良くないですが、' : '', yaru('追いかける', oya && bad && !two ? mayoHo('追いかける', u) : '追いかけましょう。'));
    }
    return out('oi', '追いかけるよりも、', mayoHo(same ? 'ダマの' : x.sh > y.sh ? `${At}で回る` : `${At}を切る`, u));
  }
  // 開けるか
  if (same && (x.fl === 2 || y.fl === 2) && x.fl && y.fl) {
    const q = dt ? '' : `開けて${KW.val}を上げるか、開けずに出アガリを狙うか。`, many = x.win >= MAYO_OPEN && !f.ri && u >= 3;
    return x.fl === 2 ? out('open', many ? '' : q, many && !v ? `見た目枚数で待ちが${x.win}枚あるので、${mayoHo('開ける', u)}` : yaru('開ける', many ? `見た目枚数で待ちが${x.win}枚あるので、強気に開けていきましょう。` : '開けましょう。'), (w.cf && w.cf.tumo ? '期待は当然ツモる事で、2人からチップを取りに行きます。' : dt) + (many ? `相手の打ち方の傾向が分からない時は、${MAYO_OPEN}枚以上からです。` : ''), many) : out('open', q, yaru('開けない', '開けずにリーチを打ちましょう。'));
  }
  // リーチか、ダマか
  if (same && !!x.fl !== !!y.fl) {
    const bad = mayoBad(x, ox), m = ktMachi(x, ox);
    if (x.fl) { const q = bad ? `${m}ですが、` : mayoDama(y) && u < 7 ? 'ダマでも出アガリできますが、' : ''; return out('ri', q, yaru(x.fl === 2 ? '開けてリーチする' : 'リーチの', x.fl === 2 ? '開けてリーチを打ちましょう。' : '即リーです。'), q ? dt : ''); }
    return bad && u >= 3 ? out('ri', '', `先制でも、この${m}はまだダマです。`, dt || mayoDeru(x), true) : out('ri', '', yaru('ダマの', 'ダマです。'), dt || mayoDeru(x));
  }
  // 鳴くか、門前か
  if (!cut && !x.kan && !y.kan && !x.odd && !y.odd) {
    const q = f.menzen ? '鳴いて早くアガるか、門前でリーチを見るか。' : '';
    if (x.call && y.call === 0) return out('naki', q, yaru('鳴く', '鳴いていきましょう。'), f.menzen && r > 0 ? '門前だと間に合いにくいです。' : dt);
    if (y.call && x.call === 0) return out('naki', q, yaru('スルーの', 'スルーしましょう。'), f.menzen && g > 0 && r <= 0 && r0 > 0 && (r < 0 || !val) ? `リーチの${KW.val}が効いています。` : dt);
  }
  // 槓するか
  if (!!x.kan !== !!y.kan) return x.kan ? out('kan', oya ? '親リーチでも、' : f.ri ? 'リーチを受けていても、' : '', yaru('槓する', '槓しましょう。'), f.ri && g > 0 && r0 > 0 ? `槓ドラは${oya && !two ? '親' : '相手'}にも乗りますが、こちらに乗った時の得のほうが大きいです。` : dt) : out('kan', '', yaru('槓しない', mayoHo('槓しない', u)));
  if (!cut) return out('', '', yu(A));
  // 四暗刻を見るか
  const s4 = (z) => riYkm(z) || riYkmT(z);
  const ymNa = (z) => (riYkm(z) ? [...riYkmOf(z).yn].join('と') : '四暗刻');   // 見ている役満の名前（ロンでも役満なら、その役。ほかは、ツモれば四暗刻）
  if (s4(x) !== s4(y)) return out('ykm', s4(x) ? '' : `${ymNa(y)}は惜しいですが、`, mayoHo(s4(x) ? `${ymNa(x)}を見る` : kiru, u), undefined, s4(x));
  // 聴牌に取るか、外すか
  if (y.sh === 0 && x.sh > 0) return out('hazu', '聴牌は取れますが、', u < 3 || !v ? mayoHo(`${At}を切って外す`, u) : `${At}を切って、いったん外しましょう。`);
  // 役を取るか、待ちの広さを取るか
  if (x.sh === 0 && y.sh === 0 && x.yok && y.yok && x.yo && y.yo && x.win !== y.win) {
    const [n, m] = x.win < y.win ? [x, y] : [y, x], z = (n.yo.all || []).filter((q) => !(m.yo.all || []).includes(q)), e = (m.yo.all || []).filter((q) => !(n.yo.all || []).includes(q));   // n＝待ちが狭い方
    if (z.length === 1 && !e.some((q) => q !== '平和') && z[0] !== '平和') { const nm = z[0] === '一気通貫' ? '一通' : z[0]; return out('yaku', n === y ? `${nm}を残すなら${B}ですが、` : `${nm}を取るか、待ちの広さを取るか。`, mayoHo(n === y ? `待ちの広い${At}を切る` : `${At}を切って${nm}を取る`, u)); }
  }
  // リーチを受けて、放銃率の低い牌で回るか、押すか
  if (danger && x.pm - y.pm >= MAYO_GAP) {
    return out('osu', `${Bt}${y.sh > x.sh ? 'で回る' : 'を切る'}よりも、`, mayoHo(x.pm >= MAYO_PUSH && !x.fl ? `${At}から押す` : kiru, u));   // 回る＝向聴を落として待つ。比べる相手は1つだけ（オリきる場合の話は足さない）
  }
  if (danger && y.pm - x.pm >= MAYO_GAP && (y.sh < x.sh || (y.sh === x.sh && y.uke > x.uke))) return out('osu', `${y.sh < x.sh ? `${Bt}で手を進める` : `${y.sh ? '受けの広い' : '待ちの多い'}${Bt}を切る`}よりも、`, mayoHo(gen(ox) + kiru, u));
  // 打点か、アガリ率か
  if (r * g < 0) return out('ten', dt ? '' : r > 0 ? `${KW.val}は落ちますが、` : `${KW.rate}は下がりますが、`, mayoHo(kiru, u));
  // 手に残したい牌を切る・受けの広い方を捨てる
  const nd = (z) => (z.tile.dora ? 'ドラの' : z.tile.gold || z.tile.pur ? '色の' : '');
  if (nd(x) && !nd(y)) return out('dora', `${nd(x)}${At}は惜しいですが、`, mayoHo(kiru.slice(At.length + 1), u));
  if (y.sh < x.sh || (y.sh === x.sh && y.sh > 0 && y.uke > x.uke)) return out('uke', `${y.sh < x.sh ? `手が進むのは${B}` : `受けは${B}のほうが広い`}ですが、`, mayoHo(kiru, u));
  // 安全な牌で、アガリを残せるか：打ち手の手より優位で、オリきるよりも優位と確かめた時だけ
  const nk = cs.ori > 0 ? mayoNokosu(f, v, sp) : '';
  if (nk) return out('noko', '', nk === 'oshi' ? `そこまで押さなくても、${gen(ox)}${At}でアガリは残せます。` : `まだオリきらず、${gen(ox)}${At}でアガリを残しましょう。`, '', true);
  return out('', '', yu(A), '');   // 迷いの元が見えない
}
// 決め手が無い時の理由：内わけ（アガリ・放銃・ツモられ）で、差を一番大きく作った1つ
//   一番大きい物が、確かに得で、ほかのどれよりも MAYO_ICHI 倍以上大きい時だけ「一番」と言う（ほかが「不明」でも、真ん中の値で比べる）。2つが並ぶ時は、両方が確かに得なら2つとも言う。無ければ、絞れないと言う
//   アガリは、アガリ率の分と打点の分に、同じ線で分ける。手の広さは、打ち比べで外して確かめてはいないので「決め手」とは言わない
const MAYO_ICHI = 1.25, MAYO_NOICHI = '理由は1つに絞れません。';
// 手の中の、切る牌の形。つながっている牌（同じ色で2つ以内）の組が、ちょうど1つの形になっている時だけ名前を言う（{ mask, name }。uki＝1枚だけで、つながる牌が無い）
function mayoKata(c, k) {
  const same = (a, b) => (a === b || (a < 18 && b >= 0 && b < 18 && (a < 9) === (b < 9) && Math.abs(a - b) < 3)), g = [k];
  for (let i = 0; i < g.length; i++) for (let j = 0; j < 27; j++) if (c[j] > 0 && !g.includes(j) && same(g[i], j)) g.push(j);
  g.sort((a, b) => a - b);
  const n = g.map((j) => c[j]), one = n.every((z) => z === 1), d = g[g.length - 1] - g[0], hasi = g[0] % 9 === 0 || g[g.length - 1] % 9 === 8;
  const name = g.length === 1 ? ['', '', '対子', '暗刻'][n[0]] || '' : one && g.length === 3 && d === 2 ? '順子' : one && g.length === 2 ? (d === 2 ? '嵌張' : hasi ? '辺張' : '両面') : '';
  return { name, mask: g.reduce((m, j) => m | (1 << j), 0), uki: g.length === 1 && n[0] === 1 };
}
// 手の中の形で言う理由。x＝勧める手、y＝比べる手（どちらも牌を切る）。x の牌は、y の手には残っている
//   気がかりは、残した牌が役牌（1枚）か、リーチの現物の時だけ。受けの牌は、まだ残っている物だけを数える
//   向聴が同じ：残しても受けが増えない事と、無くなる受けを言う。向聴が違う：残す物か、崩す形を入れて、手を進めるほうがアガれる事を言う。形を言えない時は '' を返す
function mayoTe(f, x, y, o, ans, hiro) {
  const a = x.tile.k, A = tkT(riKinds(1 << a)), aru = (m) => cfList(m).filter((j) => f.rem[j] > 0), ks = (l) => riKinds(l.reduce((m, j) => m | (1 << j), 0)), nd = (z) => z.tile.dora || z.tile.gold || z.tile.pur;
  const u = mayoKata(f.te, y.tile.k), kuzu = u.name ? `${riKinds(u.mask)}の${u.name}を崩して` : '';
  const ki = f.te[a] === 1 && a >= 20 && f.wind.includes(a) ? '役牌' : f.ri && o.gen === '現物' ? '安全牌' : '';
  if (x.sh === y.sh) {
    const nai = aru(x.waits & ~y.waits), fue = aru(y.waits & ~x.waits);
    if (!x.sh || !hiro(x, y) || !nai.length) return '';
    const no = nai.length > 3 ? `${nai.length}種類の` : `${ks(nai)}の`;
    return `${ki ? `${A}は${ki}ですが、` : ''}${kuzu}${ki ? '' : `${A}を`}残しても${fue.length ? `、増える受けは${fue.length > 3 ? `${fue.length}種類` : ks(fue)}だけで` : '受けは増えず'}、${no}受けが無くなります。`;
  }
  if (ans || x.sh > y.sh) return '';
  const saki = x.sh ? '手を進める' : 'テンパイに取る';
  if (ki && !nd(x)) return `${A}は${ki}ですが、${ki === '役牌' ? '重なるのを待つ' : '抱える'}よりも、${saki}ほうが、アガリ率は上です。`;
  if (kuzu && (x.sh ? hiro(y, x) : true)) return x.sh ? `${kuzu}受けを広げるよりも、手を進めるほうが、アガリ率は上です。` : `${kuzu}${y.uke >= 20 ? '受けの広い' : ''}${riShName(y.sh)}に構えるよりも、テンパイに取るほうが、アガリ率は上です。`;
  return '';
}
function mayoIchi(k, ans) {   // ans＝前に、比べた答えの文がある（「〜よりも、」を重ねない）
  const { f, v, sp } = k, x = f.x[v], y = f.x[1 - v], sg = v ? -1 : 1, q = k.rows.map((z) => z.m * sg), [i, j] = [0, 1, 2, 3].sort((p, o) => q[o] - q[p]);   // i＝一番大きい行、j＝2番め
  if (!sp) return MAYO_NOICHI;
  const t = ktTen(sp, sp.n, v, true), a = sp.freq * sg, b = sp.val * sg, ym = f.x.some(riYkm), ri = t.rate && t.rate.up, da = !ym && t.val && t.val.up;
  const ue = q[i] >= MAYO_ICHI * q[j], ya = ri && a >= b && q[0] > 0, nm = (z) => (z === 1 ? '放銃で' : 'ツモられて');   // ue＝一番がはっきりしている、ya＝アガリ率が確かに上がって、アガリの行も損ではない（行の差が言い切れるかは問わない。言うのはアガリ率だけ）
  // 開けずにリーチ：供託は、ふつうのリーチが1枚、オープンが3枚。その差は「ほか」の行に入る
  if (x.fl === 1 && y.fl === 2 && x.tile && y.tile && x.tile.k === y.tile.k && !RI.north && ri && k.rows[3].kind === 'say' && q[3] > 0) return `開けると${!ym && t.val && !t.val.up ? `${KW.val}は上がりますが、` : ''}アガリ率が下がり、供託も2枚多く出します。`;
  if (i > 2 || k.rows[i].kind !== 'say' || q[i] <= 0) return MAYO_NOICHI;
  // アガリ率が上がる手は、相手にアガられる事も減る。払う方が一番大きくても、アガリ率を先に言う
  if (i && ya) return `アガリ率が上がるうえに、${nm(i)}失う分も減ります。`;
  if (!ue) return k.rows[j].kind !== 'say' ? MAYO_NOICHI : !i && j < 3 && ya ? `アガリ率が上がるうえに、${nm(j)}失う分も減ります。` : i && (j === 1 || j === 2) ? '放銃で失う分も、ツモられて失う分も減ります。' : MAYO_NOICHI;
  if (i) return `${nm(i)}失う分が減るのが、一番大きいです。`;
  if (ri && a >= MAYO_ICHI * b) {
    const cut = x.tile && y.tile, hiro = (p, q) => q.uke > 0 && p.uke >= q.uke + 2 && p.uke >= 1.2 * q.uke;   // 牌を切る手どうしの時だけ、広さを比べる
    const te = cut && f.te ? mayoTe(f, x, y, (f.koto || [])[v] || {}, ans, hiro) : ''; if (te) return te;
    if (cut && x.sh === y.sh && hiro(x, y)) return `${x.sh ? '受け' : '待ち'}が広く、アガリ率が上がります。`;
    if (cut && !ans && x.sh < y.sh && !x.sh) return `${y.uke >= 20 ? '受けの広い' : ''}${riShName(y.sh)}に構えるよりも、テンパイに取るほうが、アガリ率は上です。`;
    if (cut && !ans && x.sh < y.sh && hiro(y, x)) return '受けの広さを残すよりも、手を進めるほうが、アガリ率は上です。';
    return 'アガリ率が上がるのが、一番大きいです。';
  }
  if (da && b >= MAYO_ICHI * a) return 'アガった時の打点が上がるのが、一番大きいです。';
  return ri && da ? 'アガリ率も打点も上がります。' : 'アガリで取れる分が増えるのが、一番大きいです。';
}
// 迷わない場面の一言
function mayoPlain(w) {
  const { f, v } = w.kt, x = f.x[v], y = f.x[1 - v], A = riName(f, v), B = riName(f, 1 - v), mine = !v, o = (f.koto || [])[v];
  if (w.plain === 'ym') return mine ? `${riYkmName(x, o)}に取れています。` : `${riYkmName(x, o)}に取りましょう。`;
  if (w.plain === 'ri') return mine ? '即リーで大丈夫です。' : '即リーです。';
  if (w.plain === 'nopon') return mine ? '' : '鳴くと役が無くなります。';   // 見落とし
  if (w.plain === 'dead' && !mine) return `${y.none ? `${B}だと役がありません` : `${B}だと、待ちがもう残っていません`}。`;   // 見落とし
  return '';   // 見出しと同じ事しか言えない
}
// 画面に出す文。w＝riWhy の答え、i＝場面の番目（1局の中で言い方を替えるため）、again＝同じ迷いの2回目（迷いの1文を抜いて、答えから始める）
//   枚数・アガリ率・打点の数字は言わない（kaiFacts の表が出す）
function riTalk(w, i, again) { const o = riTalk0(w, i, again); return { ...o, text: tkJi(o.text), more: tkJi(o.more), but: o.but ? { ...o.but, text: tkJi(o.but.text) } : o.but }; }
function riTalk0(w, i, again) {
  const b = { k: 0, s: !!again }, moto = w.text + (w.more || '') + (w.but ? w.but.text : ''), { kt: k, keep, ...o } = w, say = (t) => tkSay(t || '', i, b);
  const dz = cfDama(w.cf);
  if (dz) return { ...o, moto, mayo: dz === 'zutto' ? 'zutto' : '', text: dz === 'zutto' ? mayoZutto(w.cf.dz) : dz === 'kono' ? mayoKono(w.cf.dz) : '', more: '', but: null };
  if (!k) { const text = say(w.text), more = again ? '' : say(w.more); return { ...o, moto, text, more, but: w.but ? { ...w.but, text: say(w.but.text) } : null }; }
  const ichi = (ans) => { const z = mayoIchi(k, ans); return z === MAYO_NOICHI && !ans ? `差はありますが、${z}` : z; };
  if (w.plain) return { ...o, moto, text: tkKana(mayoPlain(w) || ichi(false)), more: '', but: null };
  const m = riMayoi(w, i);   // 見出しと同じ事しか言わない答えは、出さない。同じ迷いの2回目は、決め手があれば決め手だけ
  const said = !(again && m.type === 'noko') && (m.own || (m.q && !(again && (m.d || m.e))));
  if (!m.d && !m.e && !m.own) m.d = ichi(said);   // 決め手が無ければ、内わけで一番大きい1つ
  return { ...o, moto, mayo: m.type, text: tkKana((said ? m.q + m.a : '') + (said ? m.d.replace(/^[^、。]+?(?:なら|のほうが)、/, '') : m.d) + m.e), more: '', but: null };
}
// 見出し。act＝選択の名前（kaiAct）
function riHead(kind, mine, act, i, other) {
  if (other === `${act}リーチ` || other === `${act}オープンリーチ`) act += 'ダマ';   // 同じ牌を切ってリーチするかどうかの場面
  if (kind === 'none') return ['どちらを選んでも、ほとんど同じです', 'どちらでも大丈夫です'][i % 2];
  if (kind === 'unk') return ['どちらが良いかは、まだ分かりません', 'まだ言い切れません'][i % 2];
  const m = act.match(/^(.+?)切り(オープンリーチ|リーチ|ダマ)?$/);
  if (mine) return tkKana(`${/を抜く$/.test(act) ? act.replace('を抜く', '抜き') : act === 'カンせず切る' ? 'カンせずに切る形' : act}で正解です`);
  const wish = m ? (m[2] ? `${m[1]}を切って、${m[2]}${m[2] === 'ダマ' ? 'で待ち' : 'を打ち'}たい` : `${m[1]}を切りたい`) : /リーチ$/.test(act) ? `${act}を打ちたい` : /ダマ/.test(act) ? `${act}で待ちたい` : act === 'スルー' ? '鳴かずに進めたい' : act === 'ポン' ? 'ポンしたい' : /を抜く$/.test(act) ? act.replace(/抜く$/, '抜きたい') : /槓$|^カン$/.test(act) ? `${act.replace('の', 'を')}したい` : act === '和了' ? '和了りたい' : act === '見逃し' ? '見逃したい' : /^カンせず/.test(act) ? 'カンせずに切りたい' : `${act}を選びたい`;
  return tkKana(`${wish}です`);
}

// ==== 決め手と境目：条件を替えた打ち比べ（エンジン c12x の evCmpIf。五等だけ） ====
// 差が言い切れた場面だけ、続けて数える。決まりは、差の合計と同じ evKind（言い切れるか、ほぼ無いか）。終わるまで文は出さない。
//   ori＝その手と、局の終わりまでオリきる打ち方を比べる（打ち手が回した時か、安全な牌でアガリを残せる時だけ）
//   リーチかダマかの場面の、アガり方（出アガリかツモか）と打点は、差を数えた時の物を使う（数え直さない）
//   cut＝得な手にだけある受け・待ちを、場に見えた事にして減らす。答えが替われば境目、差が半分より小さくなれば決め手
//   wait＝同じ待ちの、リーチかダマかの場面で、待ちの残りを減らす
const CF_WAIT = 10000;   // 決め手のために待たせるのは10秒まで（実際の時間。画面を開いて見ている間だけ数える）
const CF_LOOK = [800, 1200, 1600, 2000], CF_CUT = 1200;   // 答えが出たかを見る回数。差の合計（EV_LOOK）と同じで、800回までは何も言い切らない。受けの調べは1200回まで（それより増やしても、言える場面はほとんど増えない）
const CF_N = 2000, CF_CHUNK = 5, CF_PIN = 4;   // 1かたまりは5回まで（途中では止められないので、画面を長く止めない）。1回に場へ見せられるのは4枚まで
const cfOn = () => typeof evCmpIf === 'function' && !!ex.api_evcmp2 && (typeof RI === 'undefined' || !RI || !RI.north);
const cfList = (m) => [...Array(27).keys()].filter((k) => (m >>> k) & 1);
// いまの S の場面で、調べる事を決める
function cfPlan(f, w, a, b, sum, win) {   // win＝差を数えた時の { win, n }（打ち手・bot の順）。cf.win は 得な側・損な側 の順
  const k = sum.kind === 'say' ? w.kt : null, cf = { q: [], out: {}, done: true, c: 0, acc: null, win: null, ms: 0 };
  if (!cfOn() || f.kok || f.ask) return cf;
  const h = cfDamaAt(f);   // リーチかダマかの場面は、ずっとダマとも比べる。全部の文がこれで決まるので、いちばん先に数える
  if (h >= 0) { cf.dz = { h, rich: h ? b : a, dama: EV_DAMA + f.x[1 - h].tile.t, m: h ? -sum.m : sum.m, kind: sum.kind, open: f.x[h].fl === 2, cut: f.x[0].tile.k === f.x[1].tile.k ? '' : tkT(riName(f, h)) }; cf.q.push({ key: 'zutto' }); cf.done = false; }
  if (!k || w.plain) return cf;
  const x = f.x[k.v], y = f.x[1 - k.v], seen = new Set([...S.players[S.human].hand, ...S.dora, ...S.players.flatMap((p) => [...p.river, ...p.pulled, ...p.melds.flatMap((m) => m.tiles)])]);
  const free = (j) => [0, 1, 2, 3].map((i) => j * 4 + i).filter((t) => !seen.has(t));
  Object.assign(cf, { v: k.v, hi: k.v ? b : a, lo: k.v ? a : b, m: Math.abs(k.m), se: k.se || 0 });
  if (win && x.fl === 2 && y.fl === 1 && x.tile.k === y.tile.k) { const z = win.win, q = z.length / 2; cf.tumo = cfTumo(k.v ? [...z.slice(q), ...z.slice(0, q)] : z); }
  if (x.odd || y.odd) return cf;
  const ori = !f.rii && mayoOri(f, k.v), osu = ori && riMayoi({ ...w, cf: null }, 0).type === 'osu';   // osu：文は回す手との比べで足りる。オリきる方が優位な時だけ言うので、最後に調べる
  if (!f.rii && ((ori && !osu) || (!ori && mayoNokosu(f, k.v, k.sp) && ((z) => !z.type && !z.own)(riMayoi({ ...w, cf: null }, 0))))) cf.q.push({ key: 'ori' });
  const bend = !!(x.tile && y.tile && x.tile.k === y.tile.k && x.sh === 0 && x.fl && !y.fl); if (bend) { if (win) { const z = win.win, q = z.length / 2; cf.win = k.v ? [...z.slice(q), ...z.slice(0, q)] : z; cf.wn = win.n; } if (k.sp) cf.row = k.r0 * (k.v ? -1 : 1), cf.freq = k.sp.freq * (k.v ? -1 : 1); if (cf.row > 0 && cf.freq >= .75 * cf.row && !cfRon(cf)) cf.q.push({ key: 'win' }); }   // 出アガリが増えたかがまだ言い切れない時だけ、続きを数える
  const only = cfList(x.waits & ~y.waits & 0x7ffffff).filter((j) => f.rem[j] > 0 && free(j).length), n = only.reduce((s, j) => s + f.rem[j], 0);
  if (only.length === 1) { const j = only[0]; cf.cut = { ks: only, n, all: true }; cf.free = free(j).slice(0, n); cf.q.push({ key: 'cut', left: 0 }); }
  else if (only.length && x.uke > y.uke) { cf.free = only.sort((p, q) => f.rem[p] - f.rem[q]).flatMap((j) => free(j).slice(0, f.rem[j])); cf.cut = { ks: only, n, all: n <= CF_PIN }; cf.q.push({ key: 'cut', left: Math.max(0, n - CF_PIN) }); }
  else if (x.sh === 0 && y.sh === 0 && x.waits === y.waits && x.fl === 1 && !y.fl && x.win > 1) {   // 同じ待ちで、リーチが得な時：待ちが減っても得か
    const ks = cfList(x.waits).filter((j) => f.rem[j] > 0); let r = ks.map((j) => free(j).slice(0, f.rem[j])); const l = [];
    while (r.some((q) => q.length)) { r.sort((p, q) => q.length - p.length); l.push(r[0].shift()); }
    cf.free = l; cf.cut = { ks, n: l.length, wait: true }; if (l.length > 1) cf.q.push({ key: 'cut', left: Math.max(1, l.length - CF_PIN) });
  }
  if (osu) cf.q.push({ key: 'ori' });
  cf.done = !cf.q.length;
  return cf;
}
const cfV = (o) => (o.err || o.n < 2 ? null : evKind(o.sd / o.n, Math.sqrt(Math.max(0, o.sq / o.n - (o.sd / o.n) ** 2) / (o.n - 1)), o.c));
// 1かたまり数える。全部終わったら cf.done
// リーチ（オープンも）とダマの組で、どちらも聴牌なら、リーチする側の番号（0＝打ち手 1＝bot）。違えば -1
function cfDamaAt(f) {
  const [x, y] = f.x; if (f.x.some((z) => z.odd || !z.tile || z.sh !== 0) || !!x.fl === !!y.fl || typeof EV_DAMA === 'undefined') return -1;
  return x.fl ? 0 : 1;
}
// ダマの2つの答えから、言ってよい事を決める。''＝今までどおり言う　'zutto'＝ずっとダマとの比べだけを言う　'mute'＝黙る
//   両方で同じ答えなら言い切る。ずっとダマよりリーチが優位で、この巡だけのダマとは言えない時は、比べた相手を言う。残りは全部黙る
//   'kono'＝時間切れで、ずっとダマとの比べが終わっていない。数え終わった、この巡だけのダマとの比べを言う
function cfDama(cf) {
  const z = cf && cf.dz; if (!z) return '';
  if (cf.short && !cf.out.zutto) return 'kono';
  const v = cf.out.zutto, w = (q) => (!q ? 'unk' : q.kind === 'say' ? (q.m > 0 ? 'riichi' : 'dama') : q.kind), a = w(z), b = w(v);
  return a === b && a !== 'unk' ? '' : b === 'riichi' && a !== 'dama' ? 'zutto' : 'mute';
}
// 待たせた時間が上限に届いたら、そこで終わる。最後まで数えた物だけを使い、途中の物は捨てる（境目は、探し終わった時だけ言う）
function cfCut(cf) {
  cf.half = cf.q.some((z) => z.key === 'cut'); cf.q = []; cf.acc = null; cf.short = true; cf.done = true;
}
// その調べ物を、ここで終えてよいか。答えが言い切れたら、残りは数えない（言い切る線は、差の合計と同じ evKind。何度か見る分も入れた 3.5倍）
function cfEnd(cf, q, a) {
  const n = a.c * CF_CHUNK, cut = q.key === 'cut'; if (n >= (cut ? CF_CUT : CF_N)) return true;
  if (!CF_LOOK.includes(n)) return false;
  if (q.key === 'win') return cfRon(cf);
  const v = cfV(a); if (!v || v.kind === 'unk') return false;
  return !cut || v.kind === 'none' || v.m < 0 || (cf.out.cut || []).length > 0 || cf.cut.wait || cfKey(cf, v) !== 0;
}
// 得な側の方が、出アガリの割合が増えているか
function cfRon(cf) {
  if (!cf.win || !cf.wn) return false;
  const [p, q] = [0, 1].map((c) => { const z = evWinOf(cf.win, c, 0); return z ? z.n / cf.wn : 0; });
  return p - q > EV_Z * Math.sqrt((p * (1 - p) + q * (1 - q)) / cf.wn);
}
// オープンの打点の伸びが、ツモの割合が増えた分（2人から取れる）で半分を超えるか。残りの全部（1翻、祝儀、形の違い）を合わせた分より大きい時だけ true
//   win は オープン・リーチ の順。1回のアガリの打点 ＝ ツモの割合×2人分 ＋ 出アガリの割合×1人分
function cfTumo(win) {
  const [p, q] = [0, 1].map((c) => { const r = evWinOf(win, c, 0), t = evWinOf(win, c, 1), n = (r ? r.n : 0) + (t ? t.n : 0); return r && t && r.n >= 10 && t.n >= 10 ? { n, s: t.n / n, t: 2 * t.avg, r: r.avg } : null; });
  if (!p || !q) return false;
  const v = (z) => z.s * z.t + (1 - z.s) * z.r, up = v(p) - v(q), d = p.s - q.s, tumo = d * ((p.t + q.t) / 2 - (p.r + q.r) / 2);
  return up > 0 && d > EV_Z * Math.sqrt(p.s * (1 - p.s) / p.n + q.s * (1 - q.s) / q.n) && tumo > up / 2;
}
// 得が半分より小さくなったか（1）、半分より大きいままか（-1）、まだ分からないか（0）
const cfKey = (cf, v) => { const d = cf.m / 2 - v.m, w = EV_Z * Math.hypot(cf.se / 2, v.se); return d > w ? 1 : d < -w ? -1 : 0; };
function cfStep(cf, K, seed) {
  const q = cf.q[0], a = cf.acc = cf.acc || { n: 0, sd: 0, sq: 0, c: 0, err: 0 };
  const conds = q.key === 'cut' ? cf.free.slice(0, cf.cut.n - q.left).map((t) => [3, t]) : [];
  const p = evCmpIf(K, q.key === 'zutto' ? cf.dz.rich : cf.hi, q.key === 'zutto' ? cf.dz.dama : q.key === 'ori' ? EV_ORI : cf.lo, CF_CHUNK, (seed + K * 7919 + a.c * 104729 + 13) >>> 0, conds);
  if (p.err) a.err = p.err; else { a.c++; a.n += p.o[0]; a.sd += p.o[3]; a.sq += p.o[4]; if (q.key === 'zutto') a.d = a.d ? a.d.map((z, i) => z + p.det[i]) : p.det; }
  if (!p.err && q.key === 'win') cf.win = cf.win ? cf.win.map((z, i) => z + p.win[i]) : p.win, cf.wn = (cf.wn || 0) + p.o[0];
  cf.c++;
  if (!p.err && !cfEnd(cf, q, a)) return;
  cf.acc = null; cf.q.shift();
  const v = cfV(a);
  if (q.key === 'win') { /* 数は cf.win に入っている */ } else if (q.key === 'zutto') { cf.out.zutto = v; if (v && a.d[24]) cf.dz.row = [a.d[24] / a.n, a.d[32] / a.d[24], a.d[24]]; } else if (q.key === 'ori') cf.out.ori = v;
  else {
    const L = cf.out.cut = cf.out.cut || []; L.push({ left: q.left, v });
    const flip = v && ((v.kind === 'say' && v.m < 0) || v.kind === 'none');
    if (flip && L.length < 4 && (cf.cut.ks.length === 1 || cf.cut.wait) && q.left + 1 < cf.cut.n) cf.q.unshift({ key: 'cut', left: q.left + 1 });   // 1枚ずつ戻して、答えが替わる境目をさがす
  }
  cf.done = !cf.q.length;
}
// 分かった事を、文にする材料へ
function cfSay(cf) {
  const o = { ori: 0, cheap: false, ron: false, up: false, edge: null, key: false };
  if (!cf || !cf.done) return o;
  if (cf.out.ori && cf.out.ori.kind === 'say') o.ori = cf.out.ori.m > 0 ? 1 : -1;
  if (cf.win && cf.wn && cf.row > 0) {   // アガリの行が得な時だけ。出アガリが増えたか、増えたのは打点だけか
    o.ron = cf.freq >= .75 * cf.row && cfRon(cf);
    o.up = cf.freq <= .25 * cf.row;
  }
  if (cf.win) { const g = (c, ks) => { const z = ks.map((k) => evWinOf(cf.win, c, k)).filter(Boolean), n = z.reduce((s, t) => s + t.n, 0); return n >= 30 ? z.reduce((s, t) => s + t.avg * t.n, 0) / n : 0; }, me = g(0, [0, 1]), op = g(0, [2, 3]); o.me = me; o.op = op; o.cheap = me > 0 && op > 0 && me <= .5 * op; }   // 1人あたりの枚数どうしで比べる
  const L = (cf.out.cut || []).filter((z) => z.v), rev = L.filter((z) => z.v.kind === 'say' && z.v.m < 0), nil = L.filter((z) => z.v.kind === 'none');
  if (cf.cut && !cf.half && (cf.cut.ks.length === 1 || cf.cut.wait)) { if (rev.length) o.edge = { left: Math.max(...rev.map((z) => z.left)), rev: true }; else if (nil.length) o.edge = { left: Math.max(...nil.map((z) => z.left)), rev: false }; }
  const z0 = L[0];   // 差が半分より小さくなったか
  if (cf.cut && !cf.cut.wait && z0 && cfKey(cf, z0.v) > 0) o.key = true;
  return o;
}
// ==== 画面 ====
// 解説の画面：振り返りの1場面を、ミオと見る。主役は理由（riyuu.js）。枚数は evJudge・whyRows（解析し終わった物だけ）。ここでは計算しない
const KAI = { on: false, help: false, said: {}, f: new Map() };
const KAI_FACE = { wait: 'mio_think2.webp', minus: 'mio_calm.webp', plus: 'mio_aha.webp', none: 'mio_calm.webp', unk: 'mio_ask.webp' };
const KAI_WAIT = ['この場面を、最後まで打って比べています。分かったら、理由をお話しします。', '考えています。はっきりしてから、お話しします。', 'もう少し時間をください。分かったところから、お話しします。'];
function kaiPick(key, list, id) {   // 同じ場面では同じ文。新しい場面では、前に使った文の次
  const s = KAI.said[key] = KAI.said[key] || { i: -1, at: {} };
  if (!(id in s.at)) s.at[id] = s.i = (s.i + 1) % list.length;
  return list[s.at[id]];
}
const kaiAct = (code, kind) => (code >= 5000 && code < 7000 && kind === 1 ? kaiName(code, kind).replace('を', 'の') : kaiName(code, kind));   // 「發の加槓」
const kaiName = (code, kind) => describe(code, kind).replace('を切ってオープンリーチ', '切りオープンリーチ').replace('を切ってリーチ', '切りリーチ');
// 鳴いた人の手を配り直せない場面（開発版は c12j、公開版は c12f3 で直る。それまでは、見えている鳴きだけで分けて、比べない）
const EV_KEEP_BUG = !/^c(12(f[3-9]|[j-z])|1[3-9])/.test(ENGINE_VER);
const riKeep = () => EV_KEEP_BUG && S.players.some((p, i) => i !== S.human && !p.riichi && p.melds.length && !p.melds.some((m) => [20, 20 + (i - S.dealer + 3) % 3, 24, 25, 26].includes(tileKind(m.tiles[0]))));
const riNg = (f) => f.keep || f.kok || f.x.some((x) => x.nocount);
function kaiFact() {   // いまの場面の事実。S がその場面の間だけ呼ぶ（振り返りの描画の中）。1場面1回だけ数える
  const K = rv.list[rv.pos], key = `${rv.src === 'past' ? rv.rec.seed : G.seed}/${rv.label}/${K}/${rv.decs[K]}/${rv.sugs[K]}`;   // 局の種も入れる（同じ分に打った同じ番号の局と、取り違えないように）
  if (!KAI.f.has(key)) { if (KAI.f.size > 60) KAI.f.clear(); KAI.f.set(key, Object.assign(riFacts([rv.decs[K], rv.sugs[K]], rv.kinds[K]), { keep: riKeep() })); }
  return KAI.f.get(key);
}
// 比べない場面（国士・北を残す手・鳴いた人の手を配り直せない場面）を先に分ける。計算もせず、局の合計にも入れない
function kaiSort(r) {
  const at = r.pos;
  r.ng = new Set();
  r.list.forEach((K, i) => { if (rvMeasures(r, K)) { r.pos = i; ex.api_set_ndecs(K); S = readState(); if (riNg(kaiFact())) r.ng.add(K); } });
  r.pos = at; ex.api_set_ndecs(r.list[at]); S = readState();
}
// この局で、同じ迷いをもう別の場面で話したか（2回目からは、迷いの1文を抜く）。最初に話した場面を覚えるので、同じ順に開く間は、文は替わらない
function kaiAgain(K, w) {
  const dz = cfDama(w.cf);
  if (dz === 'mute' || dz === 'kono' || (!dz && (!w.kt || w.plain))) return false;
  const s = rv.said = rv.said || {}, k = dz || riMayoi(w, 0).type; if (!k) return false;
  if (s[k] === undefined) s[k] = K;
  return s[k] !== K;
}
function kaiNow() {
  const K = rv.list[rv.pos], e = rv.ev[K], id = `${rv.label}/${K}`, kind = rv.kinds[K], f = kaiFact();
  if (riNg(f)) return { mood: 'unk', f, bad: true, head: 'この場面は、まだ比べられません', w: { text: f.keep ? '鳴いた人の手牌を、まだ正しく作り直せません。この場面は、直るまで比べません。' : f.kok ? RI_NOKOK : '北を手に残す手は、まだ比べられません。' } };
  if (!e || !e.done) return { mood: 'wait', f, head: '解析中', w: { text: kaiPick('wait', KAI_WAIT, id) }, pct: evPct(e) };
  if (!e.n) return { mood: 'unk', f, bad: true, head: 'この場面は、比べられませんでした', w: { text: '記録から、この場面を作り直せませんでした。' } };
  const sum = evJudge(e), rows = whyRows(e), mood = sum.kind === 'say' ? (sum.m > 0 ? 'plus' : 'minus') : sum.kind, sp = e.d48 ? riSplit(e.d48, e.n) : null;
  const mine = sum.m > 0; let head = riHead(sum.kind, mine, kaiAct(mine ? rv.decs[K] : rv.sugs[K], kind), rv.pos, kaiAct(mine ? rv.sugs[K] : rv.decs[K], kind));
  const w = riWhy(f, sum, rows, sp), wait = cfLeft(rv, K);
  if (e.cf) w.cf = e.cf;
  if (!wait && sum.kind !== 'say' && ['zutto', 'kono'].includes(cfDama(e.cf))) head = tkKana(mayoZuttoHead(e.cf.dz, cfDama(e.cf) === 'kono'));
  if (wait) return { mood, f, head, w: { text: '' }, sp, sum, rows, n: e.n, e, pct: evPct(e) };   // 答えと表だけ先に出す。文は、決め手を確かめてから
  return { mood, f, head, w: f, head, w: riTalk(w, rv.pos, kaiAgain(K, w)), sp, sum, rows, n: e.n, e };
}
function kaiHandRow() {   // 手牌。ツモ牌は右に離し、切った牌の上に「あなた」「bot」
  const K = rv.list[rv.pos], kind = rv.kinds[K], me = S.players[S.human], box = el('div', 'kh'), { rest, drawn } = handOrder(), fl = (c) => (kind === 1 && c < 3000 ? c % 1000 : -1), m = fl(rv.decs[K]), b0 = fl(rv.sugs[K]);
  const all = [...rest, ...(drawn ? [drawn] : [])], same = (t, u) => t >= 0 && u >= 0 && tileName(t) === tileName(u), b = same(m, b0) ? m : b0;
  all.forEach((x) => {
    const d = el('span', 'kt' + (drawn && x === drawn ? ' kd' : ''));
    const y = x.t === m, z = x.t === b;
    if (y || z) { d.classList.add(y ? 'ky' : 'kb1'); d.appendChild(el('em', '', y && z ? '2人とも' : y ? 'あなた' : 'ミオ')); }
    d.appendChild(tileEl(x.t, ''));
    if (S.dora.some((t) => t < 108 && doraNext(tileKind(t)) === tileKind(x.t))) d.classList.add('kdora');
    box.appendChild(d);
  });
  return box;
}
function kaiMeta() {   // ドラ・鳴いた牌・抜いた牌・他家のリーチ
  const K = rv.list[rv.pos], me = S.players[S.human], d = el('div', 'kmeta'), g = (n, ts) => { const s = el('span', 'kg'); s.appendChild(el('span', '', n)); ts.forEach((t) => s.appendChild(typeof t === 'number' ? tileEl(t, '') : t)); d.appendChild(s); };
  g('ドラ表示牌', S.dora);
  if (rv.kinds[K] === 2 || (rv.kinds[K] === 3 && S.pfrom >= 0)) g('出た牌', [S.ptile]);
  if (me.melds.length) g('鳴き', me.melds.map((m) => meldEl(m, 'xs', S.human)));
  if (me.pulled.length) g('抜き', me.pulled);
  const r = S.players.map((p, i) => (i !== S.human && p.riichi ? seatName(i) : '')).filter(Boolean);
  if (r.length) g(`リーチ：${r.join('・')}`, []);
  return d;
}
function kaiFacts(f, sp) {   // 2つの選び方の事実（理由の元）と、最後まで打った時のアガリ率・打点（sp。解析が終わってから）。テンパイなら、待ちの牌を絵で出す
  const K = rv.list[rv.pos], kind = rv.kinds[K], t = el('div', 'kf'), row = (c, a) => { const r = el('div', c); a.forEach((x) => r.appendChild(typeof x === 'string' ? el('span', '', x) : x)); t.style.setProperty('--n', a.length); t.appendChild(r); };
  const win = sp ? [[sp.pa, sp.va], [sp.pb, sp.vb]].map(([p, m]) => [`${Math.round(p * 100)}%`, p * sp.n >= 30 ? `${Math.round(m)}枚` : '—']) : null, H = win ? ['アガリ率', '打点'] : [];   // アガリが30回に届かない時は、打点を出さない
  if (f.x.some((x) => x.odd)) { if (win) { row('kfh', ['', ...H]); f.x.forEach((x, i) => row(i ? 'kfb' : 'kfy', [kaiName(x.code, kind), ...win[i]])); } return t; }
  const any = f.x.some((x) => x.sh === 0), ten = f.x.every((x) => x.sh === 0), nx = !win && f.x.some((x) => x.sh === 1 && x.next !== null), dg = f.ri > 0 && kind === 1;
  const wait = (x) => { const s = el('span', 'kw'), ks = [...Array(27).keys()].filter((k) => (x.waits >>> k) & 1); if (ks.length > 7) s.classList.add('kmany'); ks.forEach((k) => s.appendChild(tileEl(k * 4, ''))); s.appendChild(el('b', '', `${x.uke}枚`)); return s; };
  row('kfh', ['', '形', ten ? '待ち' : any ? '受け・待ち' : '受け', ...(nx ? ['聴牌時の待ち'] : []), ...(dg ? ['放銃率'] : []), ...H]);
  // ダマは2通りある。この巡だけ＝次の巡からは bot が打つ、ずっと＝局の終わりまでリーチしない。どちらの数字かを、行の名前に必ず書く
  const h = cfDamaAt(f), e = rv.ev[K], dz = h >= 0 && e && e.cf && e.cf.dz, zu = dz && e.cf.out.zutto, eq = h >= 0 && f.x[0].tile.k === f.x[1].tile.k;
  const name = (x, i) => (i !== 1 - h || h < 0 ? kaiName(x.code, kind) : eq ? 'この巡だけダマ' : `${kaiName(x.code, kind)}・この巡だけダマ`);
  f.x.forEach((x, i) => row(i ? 'kfb' : 'kfy', [name(x, i), tkJi(riShName(x.sh)), x.sh === 0 ? wait(x) : `${x.uke}枚`, ...(nx ? [x.sh === 1 && x.next !== null ? `平均${x.next.toFixed(1)}枚` : '—'] : []), ...(dg ? [x.pm === undefined ? '—' : riPct(x.pm)] : []), ...(win ? win[i] : [])]));
  if (win && zu && dz.row) {   // 3行め：ずっとダマ。形と待ちは上と同じなので、その場所にリーチとの差を書く
    const d = el('span', 'kzs', `${f.x[h].fl === 2 ? 'オープン' : 'リーチ'}との差 `); d.appendChild(el('b', zu.kind === 'say' ? '' : 'w', evSay({ ...zu, m: -zu.m, lo: -zu.hi, hi: -zu.lo })));
    row('kfz', [eq ? 'ずっとダマ' : `${kaiName(f.x[1 - h].code, kind)}・ずっとダマ`, d, `${Math.round(dz.row[0] * 100)}%`, dz.row[2] >= 30 ? `${Math.round(dz.row[1])}枚` : '—']); t.style.setProperty('--n', t.firstChild.children.length); d.style.gridColumn = `span ${t.firstChild.children.length - 3}`;
  }
  return t;
}
// 吹き出しの下が空く時は、その分だけ、下の表と数字を大きくする（はみ出さない所まで）
// 文が枠に入り切らない時は、入るまで字を0.5px ずつ小さくする（本文は11.5px、小さい字は11px まで。下の表と重ねない）
function kaiShrink(r) {
  const why = r.querySelector('.kwhy'); if (!why) return;
  const ps = [...why.querySelectorAll('p')].map((p) => [p, parseFloat(getComputedStyle(p).fontSize), p.classList.contains('kbut') ? 11 : 11.5]);
  for (let k = 1; k <= 10 && !kaiRoom(why); k++) ps.forEach(([p, z, min]) => { p.style.fontSize = `${Math.max(Math.min(z, min), z - k * .5)}px`; p.style.lineHeight = '1.35'; p.style.marginTop = '0'; });
  const b = why.querySelector('p.kbut');   // それでも入らない時だけ、小さい字の初めの1文から外す（最後の文は、どちらが優位かなので残す）
  while (b && /。[^。]+。$/.test(b.textContent) && why.scrollHeight > why.clientHeight) b.textContent = b.textContent.replace(/^[^。]*。/, '');
}
// 吹き出しの本文の下に、余白が8px 残っているか
const kaiRoom = (why) => why.classList.contains('kmute') || why.scrollHeight <= why.clientHeight && (!why.lastElementChild || why.lastElementChild.getBoundingClientRect().bottom + 8 <= why.getBoundingClientRect().bottom);
function kaiGrow(r) {
  const why = r.querySelector('.kwhy'), rows = [...r.querySelectorAll('.kf, .kf > div, .ksum')];
  if (!why || !rows.length) return;
  for (let z = 1.5; z >= 1; z -= .05) {
    r.style.setProperty('--ks', z.toFixed(2));
    const over = (x) => x.scrollWidth > x.clientWidth || [...x.children].some((c) => c.scrollWidth > c.clientWidth + 1 && c.clientWidth > 0);
    if (kaiRoom(why) && r.lastElementChild.getBoundingClientRect().bottom <= r.getBoundingClientRect().bottom + 1 && !rows.some(over)) return;
  }
  r.style.setProperty('--ks', '1');
}
// 字体が後から届くと、字の幅が替わる。開いている解説を、もう一度合わせ直す
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (rv && $('kai')) kaiDraw(); });
function kaiHelp() {
  const e = rv.ev[rv.list[rv.pos]], d = e && e.done && e.n, x = kaiFact().x, dama = x.some((z) => z.sh === 0 && !z.fl) && x.some((z) => z.fl);
  return `【枚数】この場面から、相手の手牌と山を作り直して、3人とも試し打ちの打ち手が最後まで打った時の平均です${d ? `（それぞれ${e.n}回。2つの選択は、同じ手牌と山で比べます）` : ''}。人の卓では未確認で、この局の結果とは別の物です。枚数の幅は、打った回数による誤差だけです。「速報」は、打った回数が2万回より少ない時の印で、数え直すと、枚数が動く事があります。${d ? `和了は、あなたの選択で${e.cnt[0]}回、ミオの選択で${e.cnt[8]}回でした。` : ''}【アガリ率・打点】同じ計算で、あなたがアガった割合と、アガった時の平均の枚数（祝儀込み）です。【理由】手牌と見えている牌から数えた事実のうち、枚数の内訳と向きが合う物と、条件を1つだけ替えてもう一度打ち、確かめた物だけを書いています。${S.players.some((p, i) => i !== S.human && p.riichi && !p.open) ? '【切り順】リーチした人が牌を切った順番は、計算に入れていません。7をツモ切りした人の8（3なら2）だけは、この答えより当たりにくいと見てください。' : ''}${dama ? '【ダマ】この巡目だけリーチしない場合です。次の巡からは試し打ちの打ち手が打つので、後からリーチする事もあります。' : ''}${rv.fact ? `【この局】${rv.fact}。` : ''}`;
}
const KAI_TASHIKA = 20000;   // 「速報」を外す回数
function kaiDraw() {
  const o = $('kai');
  if (!o || !rv) return;
  const K = rv.list[rv.pos], v = kaiNow(), r = el('div', 'kr'), h = el('div', 'khead'), t = el('b', '', `${rv.turn}巡目`);
  t.appendChild(el('small', '', `ミオと違う選択 ${rv.list.filter((k) => rv.diff.has(k)).indexOf(K) + 1}／${rv.diff.size}`));
  const b = (s, c, f, off) => { const q = el('button', 'kb ' + c, s); q.type = 'button'; q.disabled = !!off; q.addEventListener('click', (e) => { e.stopPropagation(); f(); }); return q; };
  h.append(t, b('？', '', () => { KAI.help = !KAI.help; kaiDraw(); }), b('◀', '', () => kaiMove(-1), rv.pos === 0), b('▶', '', () => kaiMove(1), rv.pos >= rv.list.length - 1), b('卓を見る', 'main', kaiClose));
  const say = el('div', `kwhy${v.mood !== 'wait' && v.pct === undefined && !v.w.text && !v.w.more && !v.w.but ? ' kmute' : ''}`);   // 言える事が無い場面は、見出しだけの高さ
  say.appendChild(el('b', '', v.head));
  if (v.pct !== undefined && v.mood !== 'wait') { const q = say.appendChild(el('p', 'kbut', '決め手を確かめています')); q.appendChild(el('span', 'evpct', `${v.pct}%`)); say.appendChild(el('div', 'kpro')).appendChild(el('i', '')).style.width = `${v.pct}%`; }
  if (v.mood === 'wait') { say.firstChild.appendChild(el('span', 'evpct', `${v.pct}%`)); say.appendChild(el('div', 'kpro')).appendChild(el('i', '')).style.width = `${v.pct}%`; }
  if (v.w.text) say.appendChild(el('p', v.w.text.length > 90 || v.w.text.length + (v.w.more || '').length + (v.w.but ? v.w.but.text.length : 0) > 130 ? 'klong' : v.w.text.length + (v.w.more || '').length + (v.w.but ? v.w.but.text.length : 0) > 100 ? 'kmid' : '', v.w.text));   // 長い文は、字を1段小さく（kmid は、いちばん低い画面だけ）
  if (v.w.more || v.w.but) say.appendChild(el('p', 'kbut', (v.w.more || '') + (v.w.but ? v.w.but.text : '')));
  const kn = kyohonNote(rv.sugs[K], rv.kinds[K] || 1);
  if (kn && v.pct === undefined) say.appendChild(el('p', 'kbut', kyohonSay(kn, v, rv.decs[K])));
  if (v.mood === 'wait') say.appendChild(el('p', 'kbut', '待たずに次の局へ進めます。続きは、後から見られます。'));
  r.append(h, kaiHandRow(), kaiMeta(), say, kaiFacts(v.f, v.sp));
  if (v.sum) {
    const s = el('div', 'ksum'), q = el('span', 'k0', 'ミオとの差');
    q.appendChild(el('b', v.sum.kind === 'say' ? '' : 'w', evSay(v.sum)));
    (r.querySelector('.kfh > span') || q).appendChild(el('i', v.n >= KAI_TASHIKA ? 'ksok on' : 'ksok', v.n >= KAI_TASHIKA ? `確かめた・${Math.floor(v.n / 10000)}万回` : `速報・${v.n}回`));   // 打った回数は、表の左上（下の「ミオとの差」にも、同じ回数が当てはまる）
    s.appendChild(q);
    v.rows.slice(0, 3).forEach((x) => { const c = el('span', 'k1', x.name.replace('自分が', '').replace('和了', 'アガリ')); c.appendChild(el('b', x.kind === 'say' ? '' : 'w', x.kind === 'say' ? `${x.m < 0 ? '−' : '+'}${Math.abs(x.m).toFixed(1)}` : x.kind === 'none' ? 'ほぼ無い' : '不明')); s.appendChild(c); });
    r.appendChild(s);
  }
  if (KAI.help) {
    r.appendChild(el('p', 'khelp', kaiHelp()));
  }
  const m = el('div', 'kmio'); m.style.backgroundImage = `url("${KAI_FACE[v.mood]}")`;
  o.replaceChildren(el('div', 'kbg'), m, r);
  kaiGrow(r);
  kaiShrink(r);
}
function kaiMove(d) { KAI.help = false; reviewShow(rv.pos + d); if (kaiCan()) kaiDraw(); else kaiClose(); }
const kaiCan = () => !!rv && !rv.quiz && !rv.set && !rv.back && isLand() && rvMeasures(rv, rv.list[rv.pos]);   // 縦の画面・何切る・返事から来た時は、今までの箱
function kaiOpen() { if (!kaiCan() || $('kai')) return; const o = el('div', ''); o.id = 'kai'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '解説'); document.body.appendChild(o); KAI.on = true; kaiDraw(); }
function kaiClose() { const o = $('kai'); if (o) o.remove(); KAI.on = KAI.help = false; }
// 振り返りの説明の箱（卓の横）：結論と、理由の1行だけ。押すと解説の画面
function kaiBox(info, h) {
  const v = kaiNow();
  h.appendChild(rvWords(v.head));
  if (v.mood === 'wait') h.appendChild(el('span', 'evpct', `${v.pct}%`));
  info.appendChild(h);
  if (v.sum && v.sum.kind === 'say') info.appendChild(el('p', 'kaisum')).appendChild(rvWords(`ミオとの差 ${evSay(v.sum)}`));
  const kn = kyohonNote(rv.sugs[rv.list[rv.pos]], rv.kinds[rv.list[rv.pos]] || 1);
  if (kn && v.mood !== 'wait') info.appendChild(el('p', 'kaiwhy')).appendChild(rvWords(kyohonSay(kn, v, rv.decs[rv.list[rv.pos]], kaiCan())));
  if (kaiCan()) info.appendChild(el('p', 'kaigo', '押すと、ミオの解説'));
  if (!kaiCan() && v.mood !== 'wait') info.appendChild(el('p', 'kaiwhy')).appendChild(rvWords(v.w.text + (v.w.more || '') + (v.w.but ? v.w.but.text : '')));   // 解説の画面が開かない所では、理由もここに
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && KAI.on) { e.stopPropagation(); kaiClose(); } }, true);
