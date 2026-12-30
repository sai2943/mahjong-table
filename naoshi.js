// ==== 前の答えを、今のミオの答えに作り直す ====
// 残っている答えは4つ。局の記録（ミオの手・怪しい手）と、頼んだ解析の返事は書き替えない。作り直した答えは、この端末の中（NA_KEY）に重ねて置き、画面だけがそれを見る。
//   ・ミオの手：打った時の型の答え → 今の型に聞き直す（1局 0.05秒ほど）
//   ・怪しい手の印：局の後の400回の打ち比べ → 新しい100局の、前に数えた手と、ミオの手が替わった手だけ数え直す
//   ・「詳しく調べる」の答え：2万回から → 1つずつ調べ直し、終わったら入れ替える。前の答えは j.mae に残す
//   ・解析の返事：文は残し、同じ場面を調べ直した答えを上に出す
// ---- 作り直す決まり ----
// 答えには、作った時の番号を付ける。番号が今と違う答えだけを作り直す。見た目だけの版では、番号に触らない。
//   te＝ミオの手（型か、手を選ぶ計算を替えたら上げる。型の番号 HERO_POL は自動で入る）
//   kei＝打ち比べ（配り直し・相手の型・続きの型・枚数の決まりを替えたら上げる。間違いが見つかった時も、ここを1つ上げれば、前の答えが全部作り直される）
// NA_KEI＝番号を付ける前の答えのための表（版は字の順で比べるので、c13b10 のような2けたは使わない）。[エンジンの版, その版から後の番号]。新しい順。エンジンは同じままで kei を上げた時は、触らなくてよい（新しい答えには番号を直に付ける）
const KOTAE = { get te() { return `${HERO_POL}.2`; }, kei: 2 };   // te の .2＝ポンした直後に同じ種類の牌を勧めなくなった（c13b7）。打ち比べで替わるのは1,500回に1回ほどで、誤差よりずっと小さいので、kei は上げない
const NA_KEI = [['c13b6', 2], ['c12z1', 1]];   // c12z1＝伏せた手の配り直しを直した版、c13b6＝表示牌の紫の夏に祝儀が付く版
const naKeiOf = (e) => (typeof e === 'string' ? (NA_KEI.find((x) => e >= x[0]) || [0, 0])[1] : 0);
// ---- 控え ----
// o＝調べた局 { 局: ミオの手の番号 }（'x'＋番号＝打ち直せない）、c＝替わった局 { 局: { s: { 場面: [今の手, 前の手] }, tv: 切り順だけの違い, t: 替わったと分かった時 } }
// a＝怪しい手の数え直し { 局: { 場面: [差, 誤差, 回数, kei, 比べたミオの手] } }、q＝途中の調べ直し（新しい4つまで）、k＝消した「解析の返事」の調べ直し { 返事: 1 }、d・ms＝今日使った時間
const NA_KEY = 'tsuki.naoshi.v1', NA_KYOU = 10 * 60e3, NA_KAI = 400;
const NA = (() => { const z = { o: {}, c: {}, a: {}, k: {}, q: [], d: '', ms: 0 }; try { const o = JSON.parse(localStorage.getItem(NA_KEY) || 'null'); if (o && typeof o === 'object') Object.keys(z).forEach((k) => { if (o[k] && typeof o[k] === typeof z[k] && Array.isArray(o[k]) === Array.isArray(z[k])) z[k] = o[k]; }); } catch (e) { /* 読めない時は、初めから */ } return z; })();
const naHoka = (() => { try { const o = JSON.parse(localStorage.getItem('tsuki.duo.naoshi.v1') || 'null'); return o && Number.isFinite(o.ms) ? { d: o.d, ms: o.ms } : { d: '', ms: 0 }; } catch (e) { return { d: '', ms: 0 }; } })();   // DUO で今日使った時間（10分は、五等と DUO を合わせて）
let naAt = 0, naRun = false, naUp = 0, naJima = null, naIma1 = false, naOchi = 0;   // naOchi＝別スレッドの返事が続けて無かった数、naUp＝控えが替わった数、naJima＝いま調べ直している物、naIma1＝「今すぐ」を押した
function naSave() {
  try {
    const n = Object.keys(NA.o);
    if (n.length > 4400) { const aru = new Set(ARCH.hands.map(kkId)); n.forEach((k) => { if (!aru.has(k)) { delete NA.o[k]; delete NA.c[k]; delete NA.a[k]; } }); }
    localStorage.setItem(NA_KEY, JSON.stringify(NA));
  } catch (e) { /* 書けなくても、開いている間は使う。次に開いた時に、また作り直す */ }
}
const naOk = (h) => !!h && Array.isArray(h.decs) && Array.isArray(h.sugs) && Array.isArray(h.pol) && Array.isArray(h.seed) && Array.isArray(h.delta) && h.decs.length > 0 && h.decs.length <= 600;
const naTeOf = (h) => NA.o[kkId(h)];
const naDame = (h) => naTeOf(h) === `x${KOTAE.te}`;   // 今の版で打ち直せない局：前の答えのまま、印を付ける
// 局の記録に、作り直した答えを重ねた物（読むだけ。記録そのものは替えない）
const naMemo = new Map();
function naIma(h) {
  const c = h && NA.c[kkId(h)]; if (!c || !c.s) return h;
  const m = naMemo.get(h); if (m && m.up === naUp) return m.v;
  const sugs = h.sugs.slice(); Object.keys(c.s).forEach((K) => { sugs[K] = c.s[K][0]; });
  const v = Object.assign({}, h, { sugs, tv: c.tv || [] });
  if (naMemo.size > 400) naMemo.clear();
  naMemo.set(h, { up: naUp, v }); return v;
}
const naMae = (h, K) => { const c = h && NA.c[kkId(h)], x = c && c.s && c.s[K]; return x && !sameChoice(x[0], x[1], (h.kd || [])[K] || 1) ? x[1] : undefined; };   // 替わる前のミオの手
const naKawari = (h) => { const c = NA.c[kkId(h)]; return c && c.s ? Object.keys(c.s).map(Number).filter((K) => naMae(h, K) !== undefined) : []; };
// ---- ミオの手 ----
// 聞き直した答え v を重ねる。替わった場面があれば true（表のエンジンに局が入っている間に呼ぶ。別スレッドで調べた時は、形 sh とドラ表示 dora を渡す）
function naKasaneru(h, v, sh, dora) {
  const id = kkId(h), c = NA.c[id] || { s: {} }; let ch = false;
  h.decs.forEach((d, K) => {
    const raw = h.sugs[K], kd = (h.kd || [])[K] || 1, ima = v[K], mae = c.s[K] ? c.s[K][0] : raw;
    if (raw === undefined || raw < 0 || ima === null || ima === undefined || ima < 0 || tezCode(d) || sameChoice(ima, mae, kd)) return;
    c.s[K] = [ima, mae]; ch = true;
  });
  if (ch) {
    const s = h.sugs.slice(); Object.keys(c.s).forEach((K) => { s[K] = c.s[K][0]; });
    const kae = Object.keys(c.s).map(Number), chi = diffIdx(h.decs, s, h.kd).filter((K) => kae.includes(K));
    if (!sh) { ex.api_set_ndecs(h.decs.length); dora = readState().dora; }
    c.tv = (h.tv || []).filter((K) => !kae.includes(K)).concat(trivialOf(chi, h.decs, s, h.kd, dora, sh));
    c.t = new Date().toISOString(); NA.c[id] = c; naUp++;
  }
  NA.o[id] = KOTAE.te; return ch;
}
// 1局ぶんを、表のエンジンで聞き直す（局を開いた時。前の答えのまま見せない）。打ち直せれば true
function naKyoku(h) {
  if (!naOk(h) || !ex || naTeOf(h) === KOTAE.te) return naOk(h);
  const pol = h.pol.slice(); pol[h.hs | 0] = HERO_POL;
  const r = sbScene(Object.assign({}, h, { pol }), 0, () => {
    const v = h.decs.map((d, K) => { ex.api_set_ndecs(K); S = readState(); return S.status >= 1 && S.status <= 4 ? botCode() : null; });
    naKasaneru(h, v); return true;
  });
  if (!r) NA.o[kkId(h)] = `x${KOTAE.te}`;
  naSave(); return !!r;
}
const naTeMachi = () => ruleHands(ARCH.hands).filter((h) => naOk(h) && naTeOf(h) !== KOTAE.te && !naDame(h));
// 打ち終えたばかりの局は、今の答えで記録される
function naShirushi(h) { NA.o[kkId(h)] = KOTAE.te; naSave(); }
// ---- 怪しい手 ----
// 使ってよい数字：数え直した物か、記録の中の、今の番号で、ミオの手も替わっていない物
function naAe(h) {
  const a = NA.a[kkId(h)] || {}, z = naIma(h), out = [];
  (h.ae || []).forEach((x) => { if (!a[x[0]] && naKeiOf(x[4]) === KOTAE.kei && z.sugs[x[0]] === h.sugs[x[0]]) out.push([x[0], x[1], x[2]]); });
  Object.keys(a).forEach((K) => { const x = a[K]; if (x[3] === KOTAE.kei && x[4] === z.sugs[K]) out.push([+K, x[0], x[1]]); });
  return out;
}
function naAeOku(h, K, m, se, n) { const id = kkId(h), r1 = (x) => Math.round(x * 10) / 10; (NA.a[id] = NA.a[id] || {})[K] = [r1(m), r1(se), n, KOTAE.kei, naIma(h).sugs[K]]; }
// 数え直す手：新しい100局の、前に数えてあった手と、ミオの手が替わった手。前に印の付いていた手から先に
function naAeMachi() {
  const out = [];
  ruleHands(ARCH.hands).slice(-AYA_HANDS).reverse().forEach((h) => {
    if (!naOk(h) || naTeOf(h) !== KOTAE.te) return;
    const ok = new Set(naAe(h).map((x) => x[0])), mae = new Map((h.ae || []).map((x) => [x[0], evAyashii({ m: x[1], se: x[2] })])), kae = naKawari(h);
    realDiffRec(h).forEach((K) => { const a = (NA.a[kkId(h)] || {})[K]; if (!ok.has(K) && (mae.has(K) || kae.includes(K)) && !(a && a[3] === `x${KOTAE.kei}`)) out.push({ h, K, saki: mae.get(K) ? 1 : 0 }); });
  });
  return out.sort((p, q) => q.saki - p.saki);
}
// ---- 「詳しく調べる」の答えと、解析の返事 ----
const naKei = (j) => (j.kei === undefined ? naKeiOf(j.e) : j.kei);
const naRecOf = (j) => sbRec(j) || j.rec;
// 今の組：前のミオの手と比べた物は、ミオの手が替わっていれば、今の手と比べ直す（今のミオが同じ手なら、組はそのまま）
function naKumi(j) {
  const r = naRecOf(j), K = j.K, kd = j.kd, m = r && naMae(r, K); if (m === undefined) return [j.a, j.b];
  const ima = naIma(r).sugs[K], f = (x, y) => (sameChoice(x, m, kd) && !sameChoice(x, r.decs[K], kd) && !sameChoice(ima, y, kd) ? ima : x);
  return [f(j.a, j.b), f(j.b, j.a)];
}
const naFuruiJ = (j) => j.st === 'done' && (naKei(j) !== KOTAE.kei || (naTeOf(naRecOf(j)) === KOTAE.te && naKumi(j).some((x, i) => x !== [j.a, j.b][i])));   // 前の答え
const naBan = () => `${KOTAE.te}/${KOTAE.kei}`;
const naDameJ = (j) => j.dame === naBan();   // 作り直せなかった（番号が上がれば、もう一度試す）
// 返事の局。控えに無ければ、返事に付いている写し
const naAskRec = (a) => { const r = ARCH.hands.find((h) => h.sid === a.sid && h.n === a.n && Array.isArray(h.delta)) || (a.rec && Array.isArray(a.rec.decs) ? Object.assign({ sid: a.sid }, a.rec) : null); return naOk(r) && r.delta.length === 3 && Number.isInteger(a.k) && a.k < r.decs.length ? r : null; };
// その返事の場面を調べた物：調べ直した物か、本人が同じ2つの手（自分の手と、今のミオの手）で頼んだ物
const naAskJ = (a) => {
  const r = naAskRec(a); if (!r) return null;
  const kd = (r.kd || [])[a.k] || 1, L = sbJobs(r, a.k).filter((j) => j.st !== 'ng'), z = naIma(r).sugs[a.k];
  return L.find((j) => j.he === a.id) || L.find((j) => [r.decs[a.k], z].every((c) => sameChoice(j.a, c, kd) || sameChoice(j.b, c, kd)) && !sameChoice(r.decs[a.k], z, kd)) || null;
};
const NA_ASKNG = new Map();   // 返事 → 調べ直せない理由
let naHiraita = '';   // いま開いて見ている答え（いちばん先に、今日の時間の外で調べ直す）
const naId = (x) => (x.st ? sbId(x) : `ask|${x.id}`);
// 調べ直す物の列：開いている物、迷った印の場面、新しい順、返事
function naJMachi() {
  const mk = new Set(SB.M.map((m) => `${sbHk(m)}|${m.K}`)), J = SB.L.filter((j) => naFuruiJ(j) && !naDameJ(j)).reverse();
  const A = (typeof ASK === 'undefined' ? [] : ASK).filter((a) => a.status === 'answered' && !a.follow && (!NA.k[a.id] || naId(a) === naHiraita) && !NA_ASKNG.has(a.id) && naAskRec(a) && !naAskJ(a)).sort((x, y) => String(y.t || '').localeCompare(String(x.t || '')));
  const p = (x) => (naId(x) === naHiraita ? 0 : x.st ? (mk.has(`${sbHk(x)}|${x.K}`) ? 1 : 2) : 3);
  return J.concat(A).map((x, i) => ({ x, i })).sort((s, t) => p(s.x) - p(t.x) || s.i - t.i).map((s) => s.x);
}
// 列の1つから、調べる物を作る（計算は sbLoop）。作れなければ null
function naTsukuru(x) {
  const he = !x.st, r = he ? naAskRec(x) : naRecOf(x), K = he ? x.k : x.K, id = naId(x);
  if (naJima && naJima.moto === id && NA.q.includes(naJima) && naJima.st === 'go' && naJima.kei === KOTAE.kei) return naJima;
  const dame = (t) => { if (he) NA_ASKNG.set(x.id, t); else { x.dame = naBan(); x.damet = t; sbSave(); } return null; };
  if (!naKyoku(r)) return dame('今の版では、この局を記録と同じに打ち直せません。');
  const z = naIma(r), kd = (r.kd || [])[K] || 1, a = r.decs[K];
  const te = he ? [a, sameChoice(a, z.sugs[K], kd) || z.sugs[K] < 0 ? x.bot : z.sugs[K]] : naKumi(x);
  if (te.some((c) => !Number.isInteger(c) || c < 0) || (he && (tezCode(a) || kd > 4)) || te[0] === te[1] || (he && sameChoice(te[0], te[1], kd))) return dame('比べる手が2つ無い場面です。');
  const q = NA.q.find((y) => y.moto === id && y.st === 'go' && y.kei === KOTAE.kei && y.e === ENGINE_VER && y.a === te[0] && y.b === te[1]); if (q) return (naJima = q);
  const j = sbScene(r, K, () => sbTsukuru(r, K, te[0], te[1], he ? '' : x.q));
  if (!j) return dame('今の版では、この局を記録と同じに打ち直せません。');
  if (j.st === 'ng') return dame(j.say);
  j.moto = id; if (he) j.he = x.id; NA.q = NA.q.filter((y) => y.moto !== id).slice(-3).concat(j); naJima = j; naSave();
  if (he) naAnsKaku(); else if (sbMite === x && $('ask').classList.contains('on')) sbMiru(x);   // 開いて待っている画面に、進み具合を出す
  return j;
}
const naAru = (j) => naJima === j && NA.q.includes(j) && (!!j.he || SB.L.some((x) => sbId(x) === j.moto));   // まだ要るか（待つ間に消された物は捨てる）
const naNuku = (j) => { NA.q = NA.q.filter((y) => y !== j); if (naJima === j) naJima = null; };
// 調べ直しが終わった：前の答えと入れ替えて、前の答えは要点だけ残す
function naOwari(j) {
  const o = SB.L.findIndex((x) => sbId(x) === j.moto), x = SB.L[o], id = j.moto; delete j.moto; naNuku(j);
  if (x) {
    j.mae = { t: x.dt || x.t, k: sbKotae(x), kumi: sbKumi(x), h: sbHaba(x), n: x.c * EV_CHUNK, say: x.say || '' }; if (x.mae) j.mae.mae = Object.assign({}, x.mae, { mae: undefined });
    if (x.he) j.he = x.he;
    if (naOnaji(j)) delete j.mi;   // 答えが同じなら、新しい印は付けない
    SB.L[o] = j; if (sbMite === x) sbMite = j;
  } else if (j.he) { delete j.mi; delete NA.k[j.he]; SB.L.push(j); } else return naSave();
  if (naHiraita === id) naHiraita = sbId(j);
  naSave();
  naAnsKaku();
}
const naOnaji = (j) => !!j.mae && j.mae.k === sbKotae(j) && j.mae.kumi === sbKumi(j);
function naYameru(j) { const x = SB.L.find((y) => sbId(y) === j.moto), t = j.say || 'この場面は、比べられませんでした。'; if (x) { x.dame = naBan(); x.damet = t; } else if (j.he) NA_ASKNG.set(j.he, t); naNuku(j); naSave(); naAnsKaku(); }
function naKesu(j) { NA.k[j.he] = 1; naSave(); }   // 本人が消した物は、開かれるまで作り直さない
// ---- いつ動くか ----
// 重い計算（怪しい手と、調べ直し）は、1日に10分まで。計算した時間と同じだけ休みながら進める。開いて待っている物と「今すぐ」を押した物は別。
// iPhone の Safari は電池の残りを教えないので、時間で決める。教えてくれる端末では、充電中は続け、残り3割を切ったら休む
let naDen = null; if (navigator.getBattery) navigator.getBattery().then((b) => { naDen = b; }).catch(() => { /* 分からない端末と同じに扱う */ });
const naHi = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function naTsukau(ms) { const d = naHi(); if (NA.d !== d) { NA.d = d; NA.ms = 0; } NA.ms += ms; }
const naAri = () => (naDen && naDen.charging ? true : naDen && naDen.level < .3 ? false : (NA.d === naHi() ? NA.ms : 0) + (naHoka.d === naHi() ? naHoka.ms : 0) < NA_KYOU);
const naYasumu = (j, ms) => { if (j.moto === naHiraita || naIma1) return null; naTsukau(ms); return sleep(Math.min(1500, ms)); };   // 計算した分だけ休む
// 「詳しく調べる」の次の物（sbLoop が聞く）。本人が頼んだ物、開いて待っている物、残り（ミオの手と怪しい手が済んでから）の順
function naTsugi() {
  const u = SB.L.find((x) => x.st === 'go'); if (u) return u;
  if (naRun) return null;
  for (let i = 0; i < 4; i++) {
    const x = naJMachi()[0]; if (!x) return null;
    if (naId(x) !== naHiraita && (rv || !(naAri() || naIma1) || naTeMachi().length || naAeMachi().length)) return null;
    const j = naTsukuru(x); if (j) return j;
  }
  return null;
}
// 開いた答え：ミオの手をその場で聞き直し、前の答えなら調べ直しを先にする
function naHiraku(x) { const r = x.st ? naRecOf(x) : naAskRec(x); if (r) naKyoku(r); naHiraita = naId(x); }
function naIsogu() { naIma1 = true; drawAyaList(); }
const naUgoku = () => sbMay() && !rv && !sbRun && evwWant === 0 && !SB.L.some((x) => x.st === 'go') && !(naHiraita !== '' && naJMachi().some((x) => naId(x) === naHiraita));
function naKick() {
  if (typeof S === 'undefined' || !S) return;
  if (!$('ask').classList.contains('on')) naHiraita = '';
  if (naRun || evwLive > 0 || Date.now() - naAt < 1500 || !naUgoku()) return;
  naAt = Date.now();
  if (naTeMachi().length || ((naAri() || naIma1) && naAeMachi().length)) naLoop().catch((e) => console.error('naoshi', e));
  else if (naIma1 && !naJMachi().length) naIma1 = false;
}
const naSt = (h, te) => { const pol = evSeatPol(h.pol.slice(0, 3), h.hs | 0, h.decs); if (te) for (let i = 0; i < 3; i++) pol[i] = i === (h.hs | 0) ? HERO_POL : h.pol[i]; return { seed: [h.seed[0] >>> 0, h.seed[1] >>> 0], pol, mn: (h.mn | 0) & 3, d: h.d, h: h.h, k: h.k, human: h.hs | 0, ep: evPolRec(h), c3: !h.e || h.e <= 'c11e' ? 1 : 0, open: 1 }; };
// ミオの手を全部の局で聞き直し、次に怪しい手を数え直す。対局が始まる・見直しを開く・ほかの計算が待つ、のどれかなら、その場でやめて次に続きから
async function naLoop() {
  naRun = true; let w = null, t = Date.now(), ch = 0;
  const kaku = () => { naSave(); if (ch) { ch = 0; const m = $('menu'); if (m.classList.contains('on')) { if (m.dataset.tab === 'past') drawPastList(); else if (m.dataset.tab === 'st') drawMenuStats(); else if (m.dataset.tab === 'ask') drawAyaList(); } } };
  // 別スレッドに頼む。時間切れや故障は、続けて3回までは今回の更新をやめて次の回で試し直し、3回目であきらめて null（印を付けて次へ進む）
  const tanomu = async (m) => {
    try { const q = await w.ask(m); if (m.t === 'ev' || m.T) naOchi = 0; return q; }   // 怪しい手の前の打ち直しが通っただけでは、数を戻さない
    catch (e) { w.close(); w = null; if (++naOchi < 3 && /timeout|closed|worker error/.test(String(e && e.message))) throw e; naOchi = 0; return null; }
  };
  // 局 h を別スレッドで打ち直す。打ち直せない局で別スレッドごと落とさないよう、起こす1局目だけは表のエンジンで先に確かめる
  const uchi = async (h, te) => {
    const st = naSt(h, te), T = te ? ST : null;
    if (!w) { if (!sbScene(h, 0, () => 1)) return null; w = await evwOpen(h.decs, naSt(h, 0)); if (!w) throw new Error(evwOff || '起こせない'); }
    return tanomu({ t: 'kyoku', st, decs: h.decs, T });
  };
  try {
    for (const h of naTeMachi().reverse()) {
      if (!naUgoku()) return;
      if (naTeOf(h) === KOTAE.te) continue;
      const q = await uchi(h, 1);
      if (!naUgoku()) return;
      const dl = q && q.r === 0 ? maeDelta(q.a, h.e, MAE_T) : null;
      if (!dl || q.a[ST.STATUS] !== 0 || dl.some((x, i) => x !== h.delta[i]) || (Number.isInteger(h.fp) && h.fp !== handFp(q.a))) NA.o[kkId(h)] = `x${KOTAE.te}`;
      else if (naKasaneru(h, q.v, q.sh, q.a.slice(ST.DORA, ST.DORA + q.a[ST.NIND]))) ch++;
      if (Date.now() - t > 1500) { t = Date.now(); ch++; kaku(); }
      await sleep(0);
    }
    ch++; kaku();
    for (const { h, K } of naAeMachi()) {
      if (!naUgoku() || !(naAri() || naIma1)) return;
      const x = { n: 0, sd: 0, sq: 0 }, z = naIma(h), q = await uchi(h, 0);
      if (!naUgoku()) return;   // 待つ間に対局が始まっていれば、表のエンジンに触らない
      const ng = !q || q.r < 0 || sbScene(h, K, () => riNg(Object.assign(riFacts([h.decs[K], z.sugs[K]], (h.kd || [])[K]), { keep: riKeep() }))) !== false;
      for (let c = 0; !ng && c < NA_KAI / EV_CHUNK; c++) {
        if (!naUgoku() || !(naAri() || naIma1)) return;
        const t0 = performance.now(), r = await tanomu({ t: 'ev', a: [K, h.decs[K], z.sugs[K], EV_CHUNK, (evSeed(h.seed) + K * 7919 + c * 104729) >>> 0] }), ms = performance.now() - t0;
        if (!naIma1) naTsukau(ms);
        if (!r) { x.n = 0; break; }
        const o = r.o; x.n += o[0]; x.sd += o[3]; x.sq += o[4]; if (!o[0]) break;
        if (!naIma1) await sleep(Math.min(1500, ms));
      }
      if (x.n) { const v = evStat(x); naAeOku(h, K, v.m, v.se, x.n); } else (NA.a[kkId(h)] = NA.a[kkId(h)] || {})[K] = [0, 99, 0, `x${KOTAE.kei}`, z.sugs[K]];
      ch++; naUp++; kaku();
    }
  } finally { if (w) w.close(); naRun = false; kaku(); }
}
setInterval(naKick, 900);
addEventListener('pagehide', naSave);
// ---- 見せ方 ----
const naFuda = () => el('span', 'fuda namae', '前の答え');
const naTeE = (nm, c, kd) => { const e = el('span', 'te', nm); if (kd === 1 && c >= 0 && c < 1000) e.appendChild(tileEl(c, 'sm')); else e.appendChild(el('b', '', describe(c, kd).replace('を切って', ' '))); return e; };
// 見直しの説明に足す：前の手と今の手
function naKawariE(rec, K) {
  const m = rec && naMae(rec, K); if (m === undefined) return null;
  const kd = (rec.kd || [])[K] || 1, z = naIma(rec).sugs[K], p = el('p', 'nakawari');
  p.append(naTeE('前のミオは', m, kd), el('small', '', '今の答えは、上の札です'));   // 今の手は、すぐ上の「ミオ」の札
  p.setAttribute('aria-label', `ミオの答えが替わりました。前は ${describe(m, kd)}、今は ${describe(z, kd)}`); return p;
}
let naShow = 3;
// 「局を見直す」の頭：この7日に答えが替わった場面と、残りの局の数（7日を過ぎた物は、その局を開くと分かる）
function naPastHead(box) {
  const L = [], kon = Date.now() - 7 * 864e5; ruleHands(ARCH.hands).slice().reverse().filter((h) => { const c = NA.c[kkId(h)]; return c && Date.parse(c.t) > kon; }).forEach((h) => naKawari(h).filter((K) => !(naIma(h).tv || []).includes(K) || !sameChoice(naMae(h, K), h.decs[K], (h.kd || [])[K] || 1)).forEach((K) => L.push({ h, K })));
  const n = naTeMachi().length;
  if (!L.length && !n) return;
  box.appendChild(sxHead('ミオの答えが替わった場面', n ? `前の局を見直しています。あと${n}局` : L.length ? `${L.length}手` : ''));
  L.slice(0, naShow).forEach(({ h, K }) => {
    const kd = (h.kd || [])[K] || 1, z = naIma(h).sugs[K], b = sxRow(`${whenOf(h.t)}　${h.n}局目`, sameChoice(z, h.decs[K], kd) ? '今は、あなたと同じ手です' : sameChoice(naMae(h, K), h.decs[K], kd) ? '前は、あなたと同じ手でした' : '', () => { openReview('past', h, true); if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); } });
    b.classList.add('nagyo'); b.append(naTeE('前は', naMae(h, K), kd), naTeE('今は', z, kd), el('span', 'ar', '›')); box.appendChild(b);
  });
  if (L.length > naShow) box.appendChild(sxMore(L.length - naShow, '手', () => { naShow += 10; drawPastList(); }));
  box.appendChild(sxHead('打った局', ''));
}
// 「一打の解析」の頭：まだ前の答えのままの物
function naAskHead(box) {
  const n = naTeMachi().length ? 0 : naJMachi().length + naAeMachi().length; if (!n || evwOff) return;
  const isogi = naIma1, b = el('div', 'nahead'); b.appendChild(el('span', '', isogi ? `前の答えを、今のミオで確かめ直しています。あと${n}手` : `前の答えが${n}手。今のミオで、少しずつ確かめ直しています`));
  if (!isogi) { const k = el('button', 'plain', '今すぐ'); k.type = 'button'; k.setAttribute('aria-label', '前の答えを、今すぐ確かめ直す'); k.addEventListener('click', naIsogu); b.appendChild(k); }
  box.appendChild(b);
}
// 答えの画面：前の答えの断りと、替わる前の答え
function naMaeE(j, body) {
  if (naFuruiJ(j)) {
    const u = NA.q.find((y) => y.moto === sbId(j)), p = el('div', 'namaed');
    p.append(el('span', '', naDameJ(j) ? `${j.damet || ''}前の答えのまま残しています。` : evwOff ? 'この端末では、裏の計算を使えないので、確かめ直せません。' : '今のミオで確かめ直しています。終わると、ここが新しい答えに替わります。'));
    if (u && !naDameJ(j)) p.appendChild(sbKeiki(u, el('span', 'sbp')));
    body.appendChild(p); return;
  }
  const m = j.mae; if (!m) return;
  const onaji = naOnaji(j), d = el('details', 'namaed'), s = el('summary', '', onaji ? '前の答えと同じでした' : `前の答え：${m.k}${m.h ? `（${m.h}）` : ''}`); d.appendChild(s);
  [m, m.mae].filter(Boolean).forEach((x) => { d.appendChild(el('p', 'small', `${whenOf(x.t)}に、${x.kumi}を${sbKai(x.n)}比べた答え：${x.k}${x.h ? `（1局あたり ${x.h}）` : ''}`)); if (x.say) d.appendChild(el('p', 'small', x.say)); });
  body.appendChild(d);
}
// 解析の返事のページの頭：今のミオの答え。文は前のまま下に残す
let naAns = null;
// 頭の結論：確かめ直した答え。まだなら、前の答えと分かる印を付けて、元の結論
function naAnsAtama(a, v) {
  const s = el('span', 'naat'), j = naAskJ(a), ok = j && j.st === 'done' && !naFuruiJ(j), n = ok && sbNara(j);
  if (ok) s.append(el('span', 'ans-chip', '今のミオの答え'), el('span', 'ans-verdict', n ? `選ぶなら「${n.te}」` : sbKotae(j)), el('span', 'ans-sub', `${n ? (sbSum(j).kind === 'none' ? 'ほとんど同じ・' : '差は言い切れない・') : ''}${sbKai(j.c * EV_CHUNK)}`));
  else { s.appendChild(el('span', 'ans-chip', '前の答え')); if (v) { s.appendChild(rich('span', 'ans-verdict', v.main)); if (v.sub) s.appendChild(rich('span', 'ans-sub', v.sub)); } }
  naAtama = { e: s, v }; return s;
}
let naAtama = null, naHito = null;   // naHito＝開いている返事の、ミオのひとこと { m：気分, f：替える }
// あなたの手を、今のミオの答えで評価する。まだ確かめ直していない時と、差を言い切れない時は normal
function naHyoka(a) {
  const j = naAskJ(a); if (!j || j.st !== 'done' || naFuruiJ(j)) return 'normal';
  const v = sbSum(j), r = naAskRec(a), me = r.decs[a.k], kd = (r.kd || [])[a.k] || 1;
  if (v.kind === 'none') return 'think';
  if (v.kind !== 'say') return 'normal';
  const [x, y] = v.m > 0 ? [j.a, j.b] : [j.b, j.a];
  return sameChoice(x, me, kd) ? 'good' : sameChoice(y, me, kd) ? 'sad' : 'normal';
}
const naAskFuda = (a) => { const j = naAskJ(a); return j && j.st === 'done' && !naFuruiJ(j) ? el('span', 'fuda sbz', '確かめ直した') : naFuda(); };
function naAnsKaku() { if (naAns && naAns.e.isConnected && $('ask').classList.contains('on')) { naAns.e.replaceWith(naAnsE(naAns.a)); if (naAtama && naAtama.e.isConnected) naAtama.e.replaceWith(naAnsAtama(naAns.a, naAtama.v)); const m = naHyoka(naAns.a); if (naHito && naHito.m !== m) naHito.f(m); } }   // 開いて待っている返事の画面を、その場で替える
function naAnsE(a) {
  const j0 = naAskJ(a); naHiraku(j0 && naFuruiJ(j0) ? j0 : a);
  const r = naAskRec(a), box = el('section', 'ans-sec naima'); naAns = { a, e: box }; box.appendChild(el('h3', '', '今のミオの答え'));
  if (!r || !naKyoku(r)) { box.appendChild(el('p', 'ans-line', 'この局は、今の版では打ち直せません。下は、前の答えです。')); return box; }
  const K = a.k, kd = (r.kd || [])[K] || 1, z = naIma(r).sugs[K], j = naAskJ(a), t = el('p', 'nakawari');
  if (z >= 0 && !tezCode(r.decs[K])) { t.append(naTeE('あなた', r.decs[K], kd), naTeE('今のミオ', z, kd)); if (Number.isInteger(a.bot) && a.bot >= 0 && !sameChoice(a.bot, z, kd)) t.appendChild(naTeE('前のミオ', a.bot, kd)); box.appendChild(t); }
  if (j && j.st === 'done' && !naFuruiJ(j)) { const b = el('button', 'plain nakoto', ''); b.type = 'button'; b.append(el('b', '', sbKotae(j)), el('small', '', `${sbKumi(j)}・${sbKai(j.c * EV_CHUNK)}`)); b.addEventListener('click', () => sbMiru(j)); box.appendChild(b); if (j.say) box.appendChild(rich('p', 'ans-line', j.say)); }
  else if (NA_ASKNG.has(a.id)) box.appendChild(el('p', 'ans-line', `${NA_ASKNG.get(a.id)}打ち比べでは確かめ直せないので、下の文は前の答えです。`));
  else if (!evwOff) { const u = j && j.st === 'go' ? j : NA.q.find((y) => y.he === a.id || (j && y.moto === sbId(j))); box.appendChild(el('p', 'ans-line', '2つの手を、今のミオで確かめ直しています。')); const e = el('p', 'sbp'); if (u) box.appendChild(sbKeiki(u, e)); }
  return box;
}
