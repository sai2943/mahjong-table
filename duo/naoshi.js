
// ==== 前の答えを、今のミオの答えに作り直す（五等の naoshi.js と同じ考え。DUO に残る答えは「迷った場面」だけ） ====
//   ・ミオの手：迷った場面が持つ局の写しの sugs → 今のミオに聞き直す（1局 0.1秒ほど）。写しは書き替えず、NA_KEY に重ねて置く
//   ・打ち比べの答え：1つずつ調べ直し、終わったら入れ替える。それまでは前の答えに印を付けて出す。前の答えの要点は j.mae に残す
// 番号が今と違う答えだけを作り直す。見た目だけの版では、番号に触らない。
//   te＝ミオの手（相手の型の番号 DUO_AITE は自動で入る。同じ番号のまま中身や決まりを替えたら上げる）
//   kei＝打ち比べ（配り直し・続きの型・値段の表・枚数の決まりを替えたら上げる。間違いが見つかった時も、ここを1つ上げれば、前の答えが全部作り直される）
// NA_KEI＝番号を付ける前の答えのための表。[エンジンの版, その版から後の番号]。新しい順（版は字の順で比べる）
const KOTAE = { get te() { return `${DUO_AITE}.2`; }, kei: 1 };   // te の .2＝ポンした直後に同じ種類の牌を勧めなくなった（c14s）。打ち比べへの響きは誤差よりずっと小さいので、kei は上げない
const NA_KEI = [['c14m', 1]];   // c14m＝オープンは手牌を全部見せる、使い切りはノーテン、流し役満の後の親
const naKeiOf = (e) => (typeof e === 'string' ? (NA_KEI.find((x) => e >= x[0]) || [0, 0])[1] : 0);
const naKei = (j) => (j.kei === undefined ? naKeiOf(j.e) : j.kei);
// ---- 控え ----
// o＝聞き直した局 { 局: 番号 }（'x'＋番号＝打ち直せない）、c＝替わった手 { 局: { 場面: [今の手, 前の手] } }、q＝途中の調べ直し（新しい4つまで）、d・ms＝今日使った時間
const NA_KEY = 'tsuki.duo.naoshi.v1', NA_KYOU = 10 * 60e3;
const NA = (() => { const z = { o: {}, c: {}, q: [], d: '', ms: 0 }; try { const o = JSON.parse(localStorage.getItem(NA_KEY) || 'null'); if (o && typeof o === 'object') Object.keys(z).forEach((k) => { if (o[k] && typeof o[k] === typeof z[k] && Array.isArray(o[k]) === Array.isArray(z[k])) z[k] = o[k]; }); } catch (e) {   } return z; })();
const naHoka = (() => { try { const o = JSON.parse(localStorage.getItem('tsuki.naoshi.v1') || 'null'); return o && Number.isFinite(o.ms) ? { d: o.d, ms: o.ms } : { d: '', ms: 0 }; } catch (e) { return { d: '', ms: 0 }; } })();   // 五等で今日使った時間（10分は、五等と DUO を合わせて）
let naJima = null, naIma1 = false, naHiraita = '';   // いま調べ直している物、「今すぐ」を押した、開いて見ている答え
function naSave() {
  const aru = new Set(SB.L.map((j) => sbHk(j)).concat(SB.M.map((m) => sbHk(m))));
  [NA.o, NA.c].forEach((t) => Object.keys(t).forEach((k) => { if (!aru.has(k)) delete t[k]; }));
  try { localStorage.setItem(NA_KEY, JSON.stringify(NA)); } catch (e) {   }   // 書けなくても、開いている間は使う
}
const naTeOf = (r) => NA.o[sbHk(r)];
// 局の写しに、今のミオの手を重ねた物（読むだけ）
function naIma(r) { const c = r && NA.c[sbHk(r)]; if (!c) return r; const sugs = r.sugs.slice(); Object.keys(c).forEach((K) => { sugs[K] = c[K][0]; }); return Object.assign({}, r, { sugs }); }
const naMae = (r, K) => { const c = r && NA.c[sbHk(r)], x = c && c[K]; return x && !sameChoice(x[0], x[1], (r.kd || [])[K] || 1) ? x[1] : undefined; };   // 替わる前のミオの手
// 1局ぶんを、表のエンジンで聞き直す。打ち直せれば true
function naKyoku(r) {
  const id = sbHk(r); if (NA.o[id] === KOTAE.te) return true;
  if (NA.o[id] === `x${KOTAE.te}`) return false;
  const pol = r.pol.slice(); pol[r.hs | 0] = DUO_AITE;
  const ok = sbScene(Object.assign({}, r, { pol }), 0, () => {
    const c = NA.c[id] || {};
    r.decs.forEach((d, K) => {
      ex.api_set_ndecs(K); S = readState(); if (!(S.status >= 1 && S.status <= 4)) return;
      const ima = botCode(), raw = r.sugs[K], kd = (r.kd || [])[K] || 1, mae = c[K] ? c[K][0] : raw;
      if (raw === undefined || raw < 0 || ima < 0 || tezCode(d) || sameChoice(ima, mae, kd)) return;
      c[K] = [ima, mae];
    });
    if (Object.keys(c).length) NA.c[id] = c;
    return true;
  });
  NA.o[id] = ok ? KOTAE.te : `x${KOTAE.te}`; naSave(); return !!ok;
}
const naTeMachi = () => SB.L.map((j) => j.rec).concat(SB.M.map((m) => m.rec)).find((r) => r && naTeOf(r) !== KOTAE.te && naTeOf(r) !== `x${KOTAE.te}`);
// ---- 打ち比べの答え ----
// 今の組：前のミオの手と比べた物は、ミオの手が替わっていれば、今の手と比べ直す（今のミオが同じ手なら、組はそのまま）
function naKumi(j) {
  const r = j.rec, kd = j.kd, m = naMae(r, j.K); if (m === undefined) return [j.a, j.b];
  const ima = naIma(r).sugs[j.K], f = (x, y) => (sameChoice(x, m, kd) && !sameChoice(x, r.decs[j.K], kd) && !sameChoice(ima, y, kd) ? ima : x);
  return [f(j.a, j.b), f(j.b, j.a)];
}
const naFuruiJ = (j) => j.st === 'done' && (naKei(j) !== KOTAE.kei || naKumi(j).some((x, i) => x !== [j.a, j.b][i]));   // 前の答え
const naBan = () => `${KOTAE.te}/${KOTAE.kei}`;
const naDameJ = (j) => j.dame === naBan();   // 作り直せなかった（番号が上がれば、もう一度試す）
// 調べ直す物の列：開いている物、新しい順
const naJMachi = () => { const L = SB.L.filter((j) => naFuruiJ(j) && !naDameJ(j)).reverse(), i = L.findIndex((j) => sbId(j) === naHiraita); return i > 0 ? [L[i], ...L.slice(0, i), ...L.slice(i + 1)] : L; };
function naTsukuru(x) {   // 調べる物を作る（計算は sbLoop）。作れなければ null
  const id = sbId(x), r = x.rec, K = x.K, dame = (t) => { x.dame = naBan(); x.damet = t; sbSave(); sbEgaku(); return null; };
  if (naJima && naJima.moto === id && NA.q.includes(naJima) && naJima.st === 'go' && naJima.kei === KOTAE.kei) return naJima;
  if (!naKyoku(r)) return dame('今の決まりでは、この局は同じ進み方になりません。前の決まりで比べた答えを残しています。');
  const te = naKumi(x), q = NA.q.find((y) => y.moto === id && y.st === 'go' && y.kei === KOTAE.kei && y.e === ENGINE_VER && y.a === te[0] && y.b === te[1]); if (q) return (naJima = q);
  const j = sbScene(r, K, () => sbTsukuru(r, K, te[0], te[1]));
  if (!j || j.st === 'ng') return dame(`${j ? j.say : 'この局を、今のミオで打ち直せません。'}前の答えを残しています。`);
  j.moto = id; NA.q = NA.q.filter((y) => y.moto !== id).slice(-3).concat(j); naJima = j; naSave();
  if (sbMite === x && $('ask').classList.contains('on')) sbMiru(x);   // 開いて待っている画面に、進み具合を出す
  return j;
}
const naAru = (j) => naJima === j && NA.q.includes(j) && SB.L.some((x) => sbId(x) === j.moto);   // まだ要るか（待つ間に消された物は捨てる）
const naNuku = (j) => { NA.q = NA.q.filter((y) => y !== j); if (naJima === j) naJima = null; };
const naKotae = (j) => { const n = sbNara(j); return n ? `選ぶなら「${n.te}」・${sbSum(j).kind === 'none' ? 'ほとんど同じ' : '差は言い切れない'}` : sbKotae(j); };   // 一覧と同じ言い方で1行
const naOnaji = (j) => !!j.mae && j.mae.k === naKotae(j) && j.mae.kumi === sbKumi(j);
// 調べ直しが終わった：前の答えと入れ替えて、前の答えは要点だけ残す
function naOwari(j) {
  const id = j.moto, o = SB.L.findIndex((x) => sbId(x) === id), x = SB.L[o]; delete j.moto; naNuku(j);
  if (x) {
    j.mae = { t: x.dt || x.t, k: naKotae(x), kumi: sbKumi(x), h: x.mu ? '' : sbHaba(x), n: x.c * EV_CHUNK }; if (x.mae) j.mae.mae = Object.assign({}, x.mae, { mae: undefined });
    if (naOnaji(j)) delete j.mi;   // 答えが同じなら、新しい印は付けない
    SB.L[o] = j; if (sbMite === x) sbMite = j;
    if (naHiraita === id) naHiraita = sbId(j);
  }
  naSave();
}
function naYameru(j) { const x = SB.L.find((y) => sbId(y) === j.moto); if (x) { x.dame = naBan(); x.damet = `${j.say || 'この場面は、比べられませんでした。'}前の答えを残しています。`; } naNuku(j); naSave(); }
// ---- いつ動くか ----
// 局の結果・迷った場面の画面・日を選ぶ画面を開いている間だけ（sbMay）。1日に10分まで、計算した時間と同じだけ休みながら。開いて待っている物と「今すぐ」は別
let naDen = null; if (navigator.getBattery) navigator.getBattery().then((b) => { naDen = b; }).catch(() => {   });
const naHi = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function naTsukau(ms) { const d = naHi(); if (NA.d !== d) { NA.d = d; NA.ms = 0; } NA.ms += ms; }
const naAri = () => (naDen && naDen.charging ? true : naDen && naDen.level < .3 ? false : (NA.d === naHi() ? NA.ms : 0) + (naHoka.d === naHi() ? naHoka.ms : 0) < NA_KYOU);
const naYasumu = (j, ms) => { if (j.moto === naHiraita || naIma1) return null; naTsukau(ms); return sleep(Math.min(1500, ms)); };
const naMatsu = () => Date.now() < sheetAt + 1500;   // 結果の画面が出てすぐは、数字の動きに重ねない
// 次に調べる物（sbLoop が聞く）：本人が頼んだ物、開いて待っている物、残り
function naTsugi() {
  const u = SB.L.find((x) => x.st === 'go'); if (u) return u;
  for (let i = 0; i < 4; i++) {
    const x = naJMachi()[0]; if (!x) { naIma1 = false; return null; }
    if (sbId(x) !== naHiraita && (rv || (!sbRun && naMatsu()) || !(naAri() || naIma1))) return null;
    const j = naTsukuru(x); if (j) return j;
  }
  return null;
}
function naKick() {
  if (typeof S === 'undefined' || typeof G === 'undefined' || !ZANMODE) return;
  if (!$('ask').classList.contains('on')) naHiraita = '';
  if (rv || !sbMay() || naMatsu()) return;
  const r = naTeMachi(); if (r) { const n = naJMachi().length; naKyoku(r); if (naJMachi().length !== n) sbList(); }
}
setInterval(naKick, 300);
addEventListener('pagehide', naSave);
// ---- 見せ方 ----
const naFuda = () => el('span', 'fuda namae', '前の答え');
// 「迷った場面」の頭：まだ前の答えのままの物
function naHead(box) {
  const n = naJMachi().length; if (!n || sbOff) return;
  const b = el('div', 'nahead'); b.appendChild(el('span', '', naIma1 ? `前の答えを、今のミオで確かめ直しています。あと${n}手` : `前の答えが${n}手。今のミオで、少しずつ確かめ直しています`));
  if (!naIma1) { const k = btn('今すぐ', '', () => { naIma1 = true; sbList(); }); k.setAttribute('aria-label', '前の答えを、今すぐ確かめ直す'); b.appendChild(k); }
  box.appendChild(b);
}
// 答えの画面：前の答えの断りと、替わる前の答え
function naMaeE(j, body) {
  if (naFuruiJ(j)) {
    const u = NA.q.find((y) => y.moto === sbId(j)), p = el('div', 'namaed');
    p.append(naFuda(), el('span', '', naDameJ(j) ? j.damet : sbOff ? '今は計算できないので、確かめ直せません。' : '今のミオで確かめ直しています。終わると、ここが新しい答えに替わります。'));
    if (u && !naDameJ(j)) { const s = el('p', 'sbp', sbSusumi(u)); s.dataset.sb = sbId(u); p.appendChild(s); }
    body.appendChild(p); return;
  }
  const m = j.mae; if (!m) return;
  const d = el('details', 'namaed'); d.appendChild(el('summary', '', naOnaji(j) ? '前の答えと同じでした' : `前の答え：${m.k}${m.h ? `（${m.h}）` : ''}`));
  [m, m.mae].filter(Boolean).forEach((x) => d.appendChild(el('p', 'small', `${whenOf(x.t)}に、${x.kumi}を${sbKai(x.n)}比べた答え：${x.k}${x.h ? `（${x.h}）` : ''}`)));
  body.appendChild(d);
}
function naHiraku(j) { naKyoku(j.rec); naHiraita = sbId(j); }
