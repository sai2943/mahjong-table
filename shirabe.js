// ==== 詳しく調べる ====
// 迷った場面の2つの手を、2万回ずつ打ち比べる。急がず、差がはっきりしてから答えを言う。
//   対局中は「印」を付けるだけで、答えも計算の様子も出さない。計算は、局の後・ロビー・成績や解析の画面を開いている間だけ、別スレッドで進める。
//   途中の合計は端末に控えるので、閉じても続きから。結果も控えも、この端末の中だけに置く（局の記録には足さない）。ログインしていれば、控え（hikae.js）に入る
// 答えを見るのは SB_LOOK の回数だけ（途中で何度も見て止めると、偶然を「差」と言う割合が増えるため）。線は evKind と同じ
const SB_KEY = 'tsuki.shirabe', SB_LOOK = [20000, 40000, 80000], SB_BLK = 500, SB_MAX = 60;
const SB = (() => { try { const o = JSON.parse(localStorage.getItem(SB_KEY) || 'null'); if (o && Array.isArray(o.L) && Array.isArray(o.M)) return o; } catch (e) { /* 読めない時は空から */ } return { L: [], M: [] }; })();   // L＝調べる物と答え、M＝印
let sbRaw = null; try { sbRaw = localStorage.getItem(SB_KEY); } catch (e) { /* 読めない時は空から */ }   // 前に読んだ・書いた控え
let sbObi = '';   // いま出している「詳しく調べました」の帯
let sbRun = false, sbLock = null, sbKakenai = false;
const SBH = { L: [], M: [] };   // ほかのログインの人の分。見せずに、書く時に一緒に残す（app.js の nushiWake）
// 書く前に、端末の物を読み直して合わせる（別のタブの分を消さない）。前に読んだ・書いた時から、こちらで触っていない物は端末の方を正とし、別のタブで足した物は足し、消した物は消す
function sbAwase() {
  const raw = localStorage.getItem(SB_KEY); if (!raw || raw === sbRaw) return;
  const u = JSON.parse(raw), p = JSON.parse(sbRaw || 'null') || { L: [], M: [] }; if (!Array.isArray(u.L) || !Array.isArray(u.M)) return;
  [['L', sbId], ['M', (m) => `${sbHk(m)}|${m.K}`]].forEach(([k, id]) => {
    const mae = new Map(p[k].map((x) => [id(x), JSON.stringify(x)])), ima = new Map(u[k].map((x) => [id(x), x])), aru = new Set();
    [SBH, SB].forEach((o) => { o[k] = o[k].filter((x) => {
      const i = id(x), m = mae.get(i), y = ima.get(i); aru.add(i); if (m === undefined || JSON.stringify(x) !== m) return true;
      if (y && JSON.stringify(y) !== m) { Object.keys(x).forEach((q) => { delete x[q]; }); Object.assign(x, y); }
      return !!y;
    }); });
    ima.forEach((y, i) => { if (!aru.has(i) && !mae.has(i)) (typeof jibunNo !== 'function' || jibunNo(y.sid) ? SB : SBH)[k].push(y); });
  });
  sbRaw = raw;
}
function sbSave() {
  sbKakenai = false;
  try { sbAwase(); } catch (e) { /* 読めない控えとは合わせない */ }
  try { const s = JSON.stringify({ L: SBH.L.concat(SB.L), M: SBH.M.concat(SB.M) }); localStorage.setItem(SB_KEY, s); sbRaw = s; } catch (e) { sbKakenai = true; }   // 書けなくても、開いている間は続ける
}
const sbIm = (h) => (typeof naIma === 'function' ? naIma(h) : h);   // 今のミオの答えを重ねた局（naoshi.js）
const sbHk = (h) => `${h.sid}|${h.n}|${h.seed.join()}`;
const sbLive = () => ({ sid: G.sid, n: G.handNo, seed: G.seed });
const sbRec = (h) => { const k = sbHk(h); return ARCH.hands.find((x) => x.sid === h.sid && x.n === h.n && Array.isArray(x.seed) && Array.isArray(x.delta) && sbHk(x) === k); };
const sbMarks = (h) => { const k = sbHk(h); return SB.M.filter((m) => sbHk(m) === k).map((m) => m.K); };
const sbJobs = (h, K) => { const k = sbHk(h); return SB.L.filter((j) => sbHk(j) === k && (K === undefined || j.K === K)); };
// ---- 印 ----
// 印を付ける手：自分の番なら今の場面、相手の番なら、いま自分で決めた手
function sbTarget() {
  if (!S || rv || ending || S.status === 0) return -1;
  if (!playing) return S.status <= 4 ? G.decs.length : -1;
  let i = G.decs.length - 1; while (i >= 0 && swAutoAt(i)) i--;
  return i;
}
let sbAt = -1e9;
function sbTap() {
  if (performance.now() - sbAt < 350) return;
  sbAt = performance.now();
  const K = sbTarget(); if (K < 0) return;
  const k = sbHk(sbLive()), i = SB.M.findIndex((m) => m.K === K && sbHk(m) === k);
  if (i >= 0) SB.M.splice(i, 1); else SB.M.push({ ...sbLive(), seed: G.seed.slice(), K, t: new Date().toISOString() });
  sbSave(); sbBtn();   // 知らせの帯は出さない（リーチ・ポンのボタンに重なる）。札の色が替わるのが返事
}
// 切り替えの札の隣に置く。札を開いている間と、局の後は出さない
function sbBtn() {
  const h = $('tsw'); if (!h) return;
  if (sbObi && S && S.status !== 0 && !sbOpen()) { if ($('flash').textContent === sbObi) $('flash').classList.remove('on'); sbObi = ''; }   // 帯が出ている間に次の局へ進んだら、すぐ消す
  let b = h.querySelector('.tsm');
  if (!b) {
    b = el('button', 'tsm'); b.type = 'button'; b.append(el('i', ''), el('em', '', '迷った'));
    b.addEventListener('click', (e) => { e.stopPropagation(); sbTap(); });
    h.querySelector('.tsk').after(b);
  }
  const K = sbTarget(), on = K >= 0 && sbMarks(sbLive()).includes(K);
  b.hidden = !S || S.status === 0;
  b.classList.toggle('mada', K < 0);   // まだ自分で何も決めていない間は、薄くする
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', 'この場面に印を付けて、局の後で詳しく調べる');
}
// 1手戻した時：もう無い場面の印を外す
function sbUndo() { const k = sbHk(sbLive()), n = SB.M.length; SB.M = SB.M.filter((m) => m.K <= G.decs.length || sbHk(m) !== k); if (SB.M.length !== n) sbSave(); }
// ---- 場面と手 ----
// 記録の局の、K 番目の場面を表のエンジンに出して f を呼び、元へ戻す（画面は描き直さない）。打ち直せない局は null
function sbScene(rec, K, f) {
  const S0 = S, sel0 = sel, mode0 = mode;
  try {
    if (!replayOk(rec) || K >= rec.decs.length) return null;
    ex.api_set_ndecs(K); S = readState();
    return f();
  } finally {
    if (rv && rv.src === 'past') { loadPast(rv.rec); putDecs(rv.decs); ex.api_set_ndecs(rv.list[rv.pos]); }
    else {
      ex.api_set_open3_compat(0);
      for (let i = 0; i < 3; i++) ex.api_set_policy(i, curStart.pol[i]);
      heroPolNow = curStart.pol[G.human];
      ex.api_set_manual_north(curStart.mn);
      ex.api_hand_start(G.seed[0], G.seed[1], curStart.d, curStart.h, curStart.k, G.human);
      putDecs(G.decs); ex.api_set_ndecs(rv ? rv.list[rv.pos] : G.decs.length);
    }
    S = S0; sel = sel0; mode = mode0;
  }
}
// 手の番号：0〜999 その牌を切る（リーチできる時は「この巡だけダマ」）、1000＋ リーチ、2000＋ オープン、EV_DAMA＋ ずっとダマ、EV_ORI オリきる
const sbHai = (c) => (c >= EV_DAMA ? c - EV_DAMA : c >= 0 && c < 3000 ? c % 1000 : -1);
const sbTile = (t) => (S.status === 1 && S.opts ? S.opts.tiles.find((v) => v.t === t && v.can) : null);
function sbName(c, kind) {   // 場面が S に出ている間に呼ぶ
  if (kind !== 1) return kind === 2 && c === 0 ? '鳴かない' : describe(c, kind);
  if (c === EV_ORI) return 'オリきる';
  if (c >= EV_DAMA) return `${tileLabel(c - EV_DAMA)}切り・ずっとダマ`;
  const x = c < 1000 && sbTile(c);
  return x && x.riichi ? `${tileLabel(c)}切り・この巡だけダマ` : kaiName(c, kind);
}
// 2つの手が同じ牌を切る時は、違う所だけで呼ぶ
function sbPair(j) {
  const p = [j.na, j.nb].map((n) => n.match(/^(.+?切り)・?(.*)$/));
  return p[0] && p[1] && p[0][1] === p[1][1] && p[0][2] && p[1][2] ? { h: p[0][1], a: p[0][2], b: p[1][2] } : { h: '', a: j.na, b: j.nb };
}
// 比べられる組か（場面が S に出ている間に呼ぶ）。比べられなければ理由
function sbNg(a, b, kind) {
  const t = [a, b].map((c) => (c === EV_ORI ? (a === EV_ORI ? b : a) : c)).map((c) => (c >= EV_DAMA ? c - EV_DAMA : c)), f = riFacts(t, kind);
  return riKeep() ? '鳴いた人の手牌を、まだ正しく作り直せない場面です。' : f.kok || f.x.some((x) => x.nocount) ? '北を手に残す手と国士狙いは、まだ比べられません。' : '';
}
// 理由の文。打ち比べの中身と向きが合う事実だけを言う（解説の画面と同じ作り）。言えない時は空
function sbWhy(j) {
  if (j.a === EV_ORI || j.b === EV_ORI || j.kd > 2) return '';
  const sum = sbSum(j); if (sum.kind !== 'say') return '';
  const f = riFacts([j.a, j.b].map((c) => (c >= EV_DAMA ? c - EV_DAMA : c)), j.kd), w = riTalk(riWhy(f, sum, sbRows(j), riSplit(j.d48, j.n0)), 0, false), p = sbPair(j);
  const s = (w.text || '') + (w.more || '') + (w.but ? w.but.text : '');
  if ((j.a >= EV_DAMA || j.b >= EV_DAMA) && s.includes('この巡だけ')) return '';
  return s.replace(/あなたの選択/g, `「${p.a}」`).replace(/私の選択/g, `「${p.b}」`);
}
// 印の場面で、はじめに比べる相手の手：ミオと違えばミオの手、同じなら、鳴くか・曲げるか・和了るかの逆。牌だけの場面は、本人が選ぶまで待つ
function sbAite(rec, K) {
  const a = rec.decs[K], m = sbIm(rec).sugs[K], kd = (rec.kd || [])[K] || 1;
  if (a === undefined || tezCode(a)) return -1;
  if (m >= 0 && !sameChoice(a, m, kd)) return m;
  if (kd !== 1) return a ? 0 : 1;
  const x = a < 3000 && sbTile(a % 1000);
  return x && x.riichi ? (a >= 1000 ? a % 1000 : 1000 + a) : -1;
}
// 調べる物を1つ足す（場面が S に出ている間に呼ぶ）。前に同じ組があれば、それを返す
function sbAdd(rec, K, a, b, q) {
  const kd = (rec.kd || [])[K] || 1, old = sbJobs(rec, K).find((j) => (j.a === a && j.b === b) || (j.a === b && j.b === a));
  if (old) return old;
  const j = sbTsukuru(rec, K, a, b, q);
  SB.L.push(j);
  while (SB.L.filter((x) => !x.he).length > SB_MAX) { const i = SB.L.findIndex((x) => x.st !== 'go' && !x.he); if (i < 0) break; SB.L.splice(i, 1); }   // he＝解析の返事を確かめ直した物。本人が頼んだ物を押し出さない
  return j;
}
function sbTsukuru(rec, K, a, b, q) {   // 調べる物を作るだけ（場面が S に出ている間に呼ぶ）
  const kd = (rec.kd || [])[K] || 1;
  const me = S.players[S.human], d = S.status === 1 && !S.pafter ? S.pdrawn : -1;
  const j = { sid: rec.sid, n: rec.n, seed: rec.seed.slice(), K, t: rec.t, kd, a, b, na: sbName(a, kd), nb: sbName(b, kd), q: q || '', st: 'go', e: ENGINE_VER, kei: typeof KOTAE === 'undefined' ? undefined : KOTAE.kei, c: 0, ms: 0, n0: 0, sd: 0, sq: 0, ch: [], cnt: new Array(16).fill(0), d48: new Array(48).fill(0),
    turn: me.river.length + (S.status === 1 || S.status === 4 || (S.status === 3 && S.pfrom < 0) ? 1 : 0), hai: me.hand.slice().sort((x, y) => x - y).filter((t) => t !== d).concat(d >= 0 ? [d] : []), tm: d >= 0, dora: S.dora.slice(), pt: S.status > 1 ? S.ptile : -1, pf: S.pfrom,
    rk: S.players.filter((p, i) => i !== S.human && p.riichi && !p.open).length,
    ri: S.players.map((p, i) => (i !== S.human && p.riichi ? seatName(i) : '')).filter(Boolean),
    rec: { sid: rec.sid, n: rec.n, t: rec.t, seed: rec.seed, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, pol: rec.pol, mn: rec.mn, e: rec.e, fp: rec.fp, decs: rec.decs, sugs: rec.sugs, kd: rec.kd, adv: rec.adv, delta: rec.delta, tv: rec.tv } };
  const ng = sbNg(a, b, kd);
  if (ng) { j.st = 'ng'; j.say = ng; }
  return j;
}
// 終わった局の印を、調べる物へ移す
const sbTori = (m) => !(Date.now() - Date.parse(m.t) < 864e5);   // 記録の無い局の印を、捨ててよいか（別のタブで、いま打っている局かもしれない）
function sbUtsusu() {
  try { sbAwase(); } catch (e) { /* 読めない控えとは合わせない */ }   // 印に触る前に合わせる（別のタブで外した印を、済みにして戻さない）
  let ch = false;
  for (const m of SB.M.filter((x) => !x.done)) {
    const rec = sbRec(m);
    if (!rec) { if (sbHk(m) !== sbHk(sbLive()) && sbTori(m)) { SB.M.splice(SB.M.indexOf(m), 1); ch = true; } continue; }   // やめて配り直した局の印は捨てる
    m.done = 1; ch = true;
    const r = sbScene(rec, m.K, () => { const b = sbAite(rec, m.K); if (b >= 0) sbAdd(rec, m.K, rec.decs[m.K], b); return b; });
    m.te = r === null ? -2 : r;   // -1＝比べる手を選んでもらう　-2＝打ち直せない
  }
  if (SB.M.length > 200) SB.M = SB.M.slice(-200);
  if (ch) sbSave();
  return ch;
}
// ---- 計算 ----
const sbSum = (j) => evJudge({ n: j.n0, sd: j.sd, sq: j.sq, ch: { length: j.c } });
const sbRows = (j) => whyRows({ ch: j.ch, cnt: j.cnt });
function sbTasu(j, o, ms) {
  j.c++; j.ms += ms; j.n0 += o[0]; j.sd += o[3]; j.sq += o[4];
  const t = { ch: [], cnt: j.cnt, d48: j.d48 }; whyAdd(t, o);
  const q = t.ch[0], z = j.ch[j.ch.length - 1];   // 内わけは500回ずつにまとめて控える（端末の置き場を取らない）
  if (q) { if (z && z[0] + q[0] <= SB_BLK) q.forEach((x, i) => { z[i] += x; }); else j.ch.push(q); }
  const at = j.c * EV_CHUNK;
  return at >= SB_LOOK[SB_LOOK.length - 1] || (SB_LOOK.includes(at) && sbSum(j).kind !== 'unk');
}
const sbGoal = (j) => SB_LOOK.find((x) => j.c * EV_CHUNK < x) || SB_LOOK[SB_LOOK.length - 1];
const sbNokori = (j) => (j.c < 20 ? 0 : (sbGoal(j) - j.c * EV_CHUNK) / EV_CHUNK * j.ms / j.c);   // あと何ミリ秒
const sbKai = (n) => (n >= 10000 ? `${Math.floor(n / 10000)}万回` : `${n}回`);
// 打っている間と、ほかの計算の間は動かない
const sbOpen = () => ['menu', 'lobby', 'sheet', 'ask'].some((id) => $(id).classList.contains('on'));
const sbMay = () => typeof S !== 'undefined' && document.visibilityState !== 'hidden' && !!S && !!engBytes && !evwOff && !playing && !ending && !AUTO.running && !kkRun && evwWant === 0 && !(rv && rv.quiz) && (!!rv || sbOpen()) && !!curStart.pol;
// 「詳しく調べる」の進み具合を開いて待っている間は、見直しの方の計算（evSession）に場所を空けてもらう。閉じれば、見直しの方が続きから始める
const sbSaki = () => !!rv && !rv.quiz && !!sbMite && (sbMite.st === 'go' || (typeof naIma === 'function' && sbMite.st === 'done' && naFuruiJ(sbMite) && !naDameJ(sbMite))) && SB.L.includes(sbMite) && $('ask').classList.contains('on') && !evwOff && !AUTO.running && !kkRun && document.visibilityState !== 'hidden';
function sbKick() {
  if (sbRun || !sbMay() || evwLive > 0) return;
  if (SB.M.some((m) => !m.done) && sbUtsusu()) sbEgaku();
  if (sbTsugi()) sbLoop().catch((e) => console.error('shirabe', e));
}
// 次に調べる物：頼まれた物、無ければ、前の答えの調べ直し（naoshi.js。moto の付いた物）
const sbTsugi = () => (typeof naIma === 'function' ? naTsugi() : SB.L.find((x) => x.st === 'go'));
let sbIma = null;
const sbKaku = (j) => (j.moto ? naSave() : sbSave());
async function sbLoop() {
  sbRun = true;
  let w = null, cur = '', at = Date.now(), j = null;
  try {
    while (sbMay() && (j = sbIma = sbTsugi())) {
      const r = j.rec, kei = typeof KOTAE === 'undefined' ? j.kei : KOTAE.kei;
      if (j.e !== ENGINE_VER || j.kei !== kei) Object.assign(j, { e: ENGINE_VER, kei, c: 0, ms: 0, n0: 0, sd: 0, sq: 0, ch: [], cnt: new Array(16).fill(0), d48: new Array(48).fill(0) });   // 途中で版が替わったら、初めから
      if (!w || cur !== sbHk(j)) {
        if (w) { w.close(); w = null; }
        if (evwLive > 0) break;
        if (!sbScene(r, j.K, () => 1)) { j.st = 'ng'; j.say = 'いまの版では、この局を記録と同じに打ち直せません。'; if (j.moto) naYameru(j); sbSave(); sbEgaku(); continue; }
        w = await evwOpen(r.decs, { seed: [r.seed[0] >>> 0, r.seed[1] >>> 0], pol: evSeatPol(r.pol.slice(0, 3), r.hs | 0, r.decs), mn: (r.mn | 0) & 3, d: r.d, h: r.h, k: r.k, human: r.hs | 0, ep: evPolRec(r), c3: !r.e || r.e <= 'c11e' ? 1 : 0, open: 1 });
        if (!w) break;
        cur = sbHk(j); sbTick(j); continue;
      }
      const t0 = performance.now(), c = j.c, seed = ((evSeed(r.seed) ^ 0x2d5a11b7) + j.K * 7919 + c * 104729) >>> 0;   // 速報や解説とは別の配り直し
      let q;
      try { q = await w.ask({ t: 'ev', a: [j.K, j.a, j.b, EV_CHUNK, seed], c: j.a >= EV_ORI || j.b >= EV_ORI ? 1 : 0 }); }
      catch (e) { w.close(); w = null; j.ng = (j.ng | 0) + 1; if (j.ng >= 3) { j.st = 'ng'; j.say = '計算が途中で止まりました。'; if (j.moto) naYameru(j); } sbKaku(j); sbEgaku(); continue; }
      j.ng = 0;   // あきらめるのは、続けて3回止まった時だけ
      const ms = performance.now() - t0;
      if (!sbMay() || !(j.moto ? naAru(j) : SB.L.includes(j)) || j.c !== c) continue;   // 待つ間に次の局へ進んだ・消した：この分は捨てる（種は回数から決まるので、後で同じ物を数え直す）。対局中は、表の局にも画面にも触らない
      if (!q.o[0] && !j.n0) { j.st = 'ng'; j.say = q.er === 6 ? 'リーチしている人がいないので、オリきる手とは比べられません。' : q.er === 8 ? 'この場面では、ずっとダマを選べません。' : 'この場面は、比べられませんでした。'; if (j.moto) naYameru(j); sbSave(); sbEgaku(); continue; }
      if (sbTasu(j, q.o, ms)) {
        j.st = 'done'; j.mi = 1; j.dt = new Date().toISOString();
        j.say = sbScene(r, j.K, () => sbWhy(j)) || '';
        j.rows = sbRows(j).map((x) => ({ name: x.name, m: Math.round(x.m * 100) / 100, kind: x.kind })); delete j.ch;
        if (j.moto) { naOwari(j); EVW.row = 0; evwSave(); sbSave(); sbEgaku(); continue; }   // 調べ直しは、黙って入れ替える
        EVW.row = 0; evwSave(); sbSave(); sbEgaku(); if (!rv && sbMay() && !$('ask').classList.contains('on') && !($('menu').classList.contains('on') && $('menu').dataset.tab === 'ask')) flash(`詳しく調べました：${sbKotae(j)}`, 4200), sbObi = $('flash').textContent;   // 答えが見えている画面と、場面を見ている間は重ねない
      } else { sbTick(j); if (Date.now() - at > 2000) { at = Date.now(); sbKaku(j); } }
      if (j.moto) await naYasumu(j, ms);
      sbNemuru();
      await sleep(0);
    }
  } finally { if (w) w.close(); sbRun = false; sbIma = null; if (j) { sbKaku(j); if (j.st === 'go') sbTick(j); } sbNemuru(); }
}
// 解析の画面を見て待っている間だけ、画面が勝手に消えないようにする（使えない端末では何もしない）
function sbNemuru() {
  const want = sbRun && document.visibilityState !== 'hidden' && (($('menu').classList.contains('on') && $('menu').dataset.tab === 'ask') || $('ask').classList.contains('on')) && (SB.L.some((j) => j.st === 'go') || (!!sbIma && typeof naIma === 'function' && sbIma.moto === naHiraita));
  if (want && !sbLock && navigator.wakeLock) { const k = sbLock = {}; navigator.wakeLock.request('screen').then((l) => { if (sbLock !== k) l.release(); else { sbLock = l; l.addEventListener('release', () => { if (sbLock === l) sbLock = null; }); } }).catch(() => { if (sbLock === k) sbLock = { no: 1 }; }); }
  else if (!want && sbLock) { const l = sbLock; sbLock = null; if (l.release) l.release().catch(() => {}); }
}
setInterval(sbKick, 700);
addEventListener('pagehide', () => { if (sbRun) sbSave(); });
// ---- 言い方 ----
// 伏せたリーチがある場面の断り：リーチした人の手の作り直しは、切った順を見ていない（待ちが現物でない事は見ている）。前に調べた物は rk が無いので、リーチの有無で決める
const sbKiri = (j) => (j.rk === undefined ? j.ri.length : j.rk) > 0;
// 差を言い切れない時も、選ぶ手は1つに絞る：打ち比べの平均が上の方（放銃の損は平均に入っているので、別に安全な方へは寄せない）
//   表示で差が 0.0 の時は自分の手。比べた2つに自分の手が無ければ、放銃の少ない方
function sbNara(j) {
  const v = sbSum(j), p = sbPair(j); if (v.kind === 'say') return null;
  const zero = Math.abs(v.m) < .05, me = j.rec.decs[j.K], x = !zero ? v.m > 0 : j.a === me ? true : j.b === me ? false : j.cnt[1] <= j.cnt[9];
  return { te: x ? p.a : p.b, why: !zero ? (v.kind === 'none' ? '平均ではわずかに上ですが、差は1枚もありません。' : '平均では上ですが、数え直すと入れ替わるかもしれません。') : j.a === me || j.b === me ? '計算では差が無いので、自分の手のままで大丈夫です。' : '計算では差が無いので、放銃の少ない方です。' };
}
function sbKotae(j) {   // 答えを1行で
  const v = sbSum(j), p = sbPair(j), n = sbNara(j);
  return v.kind === 'say' ? `「${v.m > 0 ? p.a : p.b}」が優位` : `${v.kind === 'none' ? 'ほとんど同じ' : '言い切れない'}・選ぶなら「${n.te}」`;
}
const sbHaba = (j) => { const v = sbSum(j); return v.m < 0 ? numRange(-v.hi, -v.lo) : numRange(v.lo, v.hi); };   // 優位な方から見た幅
function sbSusumi(j) {   // 進み具合を1行で
  const g = sbGoal(j), r = sbNokori(j), n = j.c * EV_CHUNK;
  if (evwOff) return 'この端末では、裏の計算を使えないので進みません';
  const nx = j.moto ? sbIma : SB.L.find((x) => x.st === 'go');
  return `${nx === j && sbRun ? '調べています' : '順番待ち'} ${Math.floor(n / g * 100)}%（${n.toLocaleString()}／${g.toLocaleString()}回）${nx === j && r ? `　あと${r <= 50e3 ? `約${Math.max(10, Math.ceil(r / 10e3) * 10)}秒` : `約${Math.round(r / 60e3) || 1}分`}` : ''}${g > SB_LOOK[0] ? '　差が小さいので、回数を増やしています' : ''}`;
}
// 進み具合の部品：見出し・割合・回数・棒。読む順は sbSusumi の1行と同じ
function sbKeiki(j, e) {
  e.dataset.sb = sbId(j); e.classList.add('sbs');
  if (evwOff) { e.textContent = sbSusumi(j); return e; }
  const g = sbGoal(j), n = j.c * EV_CHUNK, m = sbSusumi(j).match(/^(\S+) (\d+)%（[^）]*）(?:　(あと[^　]+))?(?:　(.+))?$/), s = el('span', 'kbo'), i = el('i', '');
  i.style.width = `${Math.min(100, n / g * 100)}%`; s.appendChild(i);
  e.classList.toggle('matsu', m[1] === '順番待ち');
  const k = el('span', 'kai'); k.append(el('b', '', n.toLocaleString()), `／${g.toLocaleString()}回`); if (m[3]) k.append(el('small', '', m[3]));
  const p = el('span', 'kan', m[1]); p.appendChild(suji(`${m[2]}%`));
  e.replaceChildren(p, k, s); if (m[4]) e.appendChild(el('small', 'kfu', m[4]));
  return e;
}
// 一覧の1行：上に進み具合か答え、下に場面と、比べた2つの手
function sbGyo(j, ue) {
  const b = el('button', 'sxr sbg2'), g = el('span', 'g'), s = el('span', 'sbf'), p = sbPair(j), q = el('b', 'kumi'); b.type = 'button'; b.addEventListener('click', () => sbMiru(j));
  q.append(p.h ? `${p.h}：${p.a}` : p.a, el('em', '', ' と '), p.b);
  s.append(el('small', '', sbBasho(j)), q); g.append(ue, s); b.appendChild(g); return b;
}
const sbBasho = (j) => `${whenOf(j.t)}　${j.n}局目・${j.turn}巡目`;
function sbKumi(j) { const p = sbPair(j); return `${p.h ? `${p.h}：` : ''}${p.a} と ${p.b}`; }
const sbId = (j) => `${sbHk(j)}|${j.K}|${j.a}|${j.b}`;
// ---- 解析の画面の一覧 ----
let sbShow = 8;
function sbList(box) {
  const L = SB.L.slice().reverse(), go = SB.L.filter((j) => j.st === 'go'), fin = L.filter((j) => j.st !== 'go'), erabu = SB.M.filter((m) => m.done && m.te === -1 && !sbJobs(m, m.K).length && sbRec(m)).reverse();
  box.replaceChildren();
  if (sbKakenai) box.appendChild(el('p', 'sxn', '端末の置き場がいっぱいで、控えを残せていません。画面を閉じると、調べた物が消えます。'));
  go.forEach((j) => { box.appendChild(sbGyo(j, sbKeiki(j, el('span', '')))); });
  if (go.length) box.appendChild(el('p', 'small', 'この画面や受付、局の結果を開いている間に進みます。対局中は止まり、後で続きから始めます。'));
  erabu.slice(0, 6).forEach((m) => { const b = sxRow(`${whenOf(m.t)}　${m.n}局目`, '印を付けた場面。比べる手を選ぶと、調べ始めます', () => sbHiraku(m, true)); b.appendChild(el('span', 'fuda', '手を選ぶ')); box.appendChild(b); });
  if (fin.length || !(go.length || erabu.length)) box.appendChild(sxHead('確かめた手', fin.length ? '時間をかけて比べた物だけ' : ''));
  fin.slice(0, sbShow).forEach((j) => {
    const r = el('span', 'sbk'), b = sbGyo(j, r);
    if (j.st === 'done') { const n = sbNara(j); r.append(el('b', '', n ? `選ぶなら「${n.te}」` : sbKotae(j)), typeof naIma === 'function' && naFuruiJ(j) ? naFuda() : el('span', 'fuda sbz', `確かめた・${sbKai(j.c * EV_CHUNK)}`)); r.appendChild(n ? el('small', '', sbSum(j).kind === 'none' ? 'ほとんど同じ' : '差は言い切れない') : suji(sbHaba(j))); } else { r.append(el('span', 'dame', '比べられません')); }
    if (j.mi) b.classList.add('mi');
    if (j.mi && j.mae) r.appendChild(el('span', 'fuda namae', '替わりました'));
    b.appendChild(el('span', 'ar', '›')); box.appendChild(b);
  });
  if (fin.length > sbShow) box.appendChild(sxMore(fin.length - sbShow, '手', () => { sbShow += 10; sbList(box); }));
  if (!(fin.length || go.length || erabu.length)) box.appendChild(el('p', 'sxn', 'まだありません。対局中に「迷った」を押した場面と、見直しで「詳しく調べる」を押した場面が、ここに並びます。'));
}
function sbEgaku() {   // 開いている所だけ描き直す
  const t = $('tashika'); if (t && $('menu').classList.contains('on')) sbList(t);
  if (sbMite && $('ask').classList.contains('on')) sbMiru(sbMite);
  if (rv && !rv.quiz) drawActions();
}
function sbTick(j) {
  document.querySelectorAll('#tashika .sbs, #ask .sbs').forEach((b) => { if (b.dataset.sb === sbId(j)) sbKeiki(j, b); });
}
// ---- 1つの答えの画面 ----
let sbMite = null;
function sbTojiru() { sbMite = null; closeAsk(); if (rv) drawActions(); }
function sbBamen(j, body) {   // 場面：手牌・ドラ・リーチ・出た牌
  const d = el('div', 'sbb'), r = el('div', 'sbh'), m = el('p', 'small');
  j.hai.forEach((t, i) => { const e = tileEl(t, 'sm'); if (j.tm && i === j.hai.length - 1) e.classList.add('sbt'); r.appendChild(e); });
  m.append('ドラ表示 ', ...j.dora.map((t) => tileEl(t, 'xs')));
  if (j.pt >= 0) m.append(`　${j.pf >= 0 ? `${seatName(j.pf)}の ` : 'ツモ '}`, tileEl(j.pt, 'xs'));
  m.append(j.ri.length ? `　リーチ：${j.ri.join('・')}` : '　リーチなし');
  d.append(r, m); body.appendChild(d);
}
function sbMiru(j) {
  if (typeof naIma === 'function') naHiraku(j);
  sbMite = j; if (j.mi) { delete j.mi; sbSave(); const t = $('tashika'); if (t && $('menu').classList.contains('on')) sbList(t); }
  const p = sbPair(j);
  askPanel('', (body) => {
    const h = el('h2', 'sbt3', `${j.n}局目・${j.turn}巡目 `); if (j.st === 'done') h.appendChild(typeof naIma === 'function' && naFuruiJ(j) ? naFuda() : el('span', 'fuda sbz', `確かめた・${sbKai(j.c * EV_CHUNK)}`)); body.appendChild(h);
    if (typeof naIma === 'function' && j.st === 'done') naMaeE(j, body);
    sbBamen(j, body);
    if (j.q) body.appendChild(el('p', 'sbq', j.q));
    if (j.st === 'go') { body.appendChild(el('p', 'sbo', sbKumi(j))); body.append(sbKeiki(j, el('p', 'sbp')), el('p', 'small', 'はっきりするまで、途中の数字は出しません。閉じても続きから進みます。')); return; }
    if (j.st === 'ng') { body.append(el('p', 'sbo', sbKumi(j)), el('p', '', j.say)); return; }
    const v = sbSum(j), sp = riSplit(j.d48, j.n0), o = el('p', `sbo${v.kind === 'say' ? '' : ' sbchi'}`, v.kind === 'say' ? `${p.h ? `${p.h}なら、` : ''}「${v.m > 0 ? p.a : p.b}」のほうが優位です` : v.kind === 'none' ? 'どちらを選んでも、ほとんど同じです' : `${sbKai(j.c * EV_CHUNK)}比べても、差は言い切れません`);
    o.appendChild(shuB(v.kind === 'say' ? `1局あたり ${sbHaba(j)}` : `差は ${sbHaba(j)}（「${v.m < 0 ? p.b : p.a}」から見て）`)); body.appendChild(o);
    const n = sbNara(j); if (n) { const e = el('p', 'sbn'); e.append(el('b', '', `選ぶなら「${n.te}」`), el('span', '', n.why)); body.appendChild(e); }
    if (j.say) body.appendChild(el('p', 'sbw', j.say));
    if (sbKiri(j)) body.appendChild(el('p', 'sbw', 'リーチした人が牌を切った順番は、計算に入れていません。7をツモ切りした人の8（3なら2）だけは、この答えより当たりにくいと見てください。'));
    const T = el('table', 'sbt2'), tr = (c, x) => { const r = el('tr', c); x.forEach((z, i) => r.appendChild(el(i && c !== 'h' ? 'td' : 'th', '', z))); T.appendChild(r); }, pc = (x) => `${(100 * x / j.n0).toFixed(1)}%`;
    tr('h', ['', 'アガリ', 'アガリの平均', '放銃', 'ツモられ']);
    [[p.a, 0, sp.va], [p.b, 8, sp.vb]].forEach(([n, z, a], i) => tr((v.kind === 'say' && (v.m > 0) === !i) ? 'k' : '', [n, pc(j.cnt[z]), j.cnt[z] >= 30 ? `${Math.round(a)}枚` : '—', pc(j.cnt[z + 1]), pc(j.cnt[z + 2])]));
    body.appendChild(T);
    const g = v.m < 0 ? -1 : 1, nm = { 自分が和了: 'アガリ', 自分が放銃: '放銃', ツモられた: 'ツモられ', ほか: 'ほか' }, u = j.rows.filter((x) => x.kind === 'say').map((x) => `${nm[x.name] || x.name} ${x.m * g > 0 ? '+' : '−'}${Math.abs(x.m).toFixed(1)}枚`);
    if (v.kind === 'say' && u.length) body.appendChild(el('p', 'small', `優位な方から見た差の中身：${u.join('、')}`));
    body.appendChild(el('p', 'small', `見えない牌を作り直し、同じ山で${(j.c * EV_CHUNK).toLocaleString()}回ずつ打った平均です（祝儀込み）。その後の打牌は、3人とも試し打ちの打ち手が選びます（人の卓では未確認）。この局の結果とは別の物です。幅は、打った回数による誤差だけです。鳴くかどうかの差は、実際の手牌で打ち切った差と、平均ではほぼ合っていました。どの牌を切るかの差は、実際にはもっと小さい事があります。放銃は、実際より1〜2ポイント高めに出ます。${/この巡だけ/.test(j.na + j.nb) ? '「この巡だけダマ」は、次の巡から、手が替わった時などにリーチする事があります。' : ''}${/ずっとダマ/.test(j.na + j.nb) ? '「ずっとダマ」は、局の終わりまでリーチしません。' : ''}${typeof naIma !== 'function' && j.e !== ENGINE_VER ? '前の版で調べた答えです。' : ''}`));
  }, (ft) => {
    ft.appendChild(btn('閉じる', 'primary big', sbTojiru));
    if (!(rv && rv.list[rv.pos] === j.K && sbHk(sbRvRec() || { seed: [] }) === sbHk(j))) ft.appendChild(btn('場面を見る', 'big', () => sbHiraku(j, false)));
    else ft.appendChild(btn('ほかの手と比べる', 'big', () => { sbMite = null; sbErabu(); }));
    let mada = 0;   // 続けて押している間は、「本当に」を受けない
    const x = btn(j.st === 'go' ? 'やめる' : '消す', 'pass big kesu', () => { const n = performance.now(); if (x.dataset.k && n < mada) { mada = n + 400; return; } if (!x.dataset.k) { mada = n + 400; x.dataset.k = 1; x.textContent = j.st === 'go' ? '本当にやめる' : '本当に消す'; return; } if (j.he && typeof naIma === 'function') naKesu(j); SB.L = SB.L.filter((z) => z !== j); sbSave(); sbTojiru(); sbEgaku(); }); ft.appendChild(x);
  });
  $('ask').classList.add('cho');
}
// 場面を、振り返りの画面で開く。erabu＝続けて、比べる手を選ぶ
function sbHiraku(m, erabu) {
  const rec = sbRec(m) || m.rec; if (!rec) { flash('この局の記録がありません'); return; }
  sbMite = null; closeAsk();
  if (rv) { rv.stop = true; kaiClose(); rv = null; document.body.classList.remove('review', 'drill'); restoreLive(); }
  openReview('past', rec, true, () => sbHiraku(m, erabu));
  if (!rv) return;
  const i = rv.list.indexOf(m.K); if (i >= 0) reviewShow(i);
  if (erabu && i >= 0) sbErabu();
}
// ---- 比べる手を選ぶ画面 ----
const sbRvRec = () => (!rv ? null : rv.src === 'past' ? rv.rec : sbRec(sbLive()));
function sbErabu() {
  if (!rv || rv.quiz || rv.back) return;
  const rec = sbRvRec(), K = rv.list[rv.pos], kd = rv.kinds[K] || 1;
  if (!rec || rv.decs[K] === undefined) { flash('この場面は、まだ調べられません'); return; }
  const e = [rec.decs[K], sbAite(rec, K)], fl = (c) => (c >= EV_DAMA ? 3 : c < 3000 ? Math.floor(c / 1000) : -1);
  if (tezCode(e[0])) e[0] = -1;
  const T = kd === 1 && S.opts ? S.opts.tiles.filter((v) => v.can) : [], uni = []; T.slice().sort((x, y) => x.t - y.t).forEach((v) => { if (!uni.some((u) => tileName(u.t) === tileName(v.t))) uni.push(v); });
  const same = (a, b) => a >= 0 && b >= 0 && tileName(a) === tileName(b), menzen = !S.players[S.human].melds.some((m) => m.type !== 2), rich = S.players.some((p, i) => i !== S.human && p.riichi && !p.open);
  const hoka = kd !== 1 ? (kd === 2 ? [1, ...(S.pkan ? [2] : []), 0] : [1, 0]) : S.opts ? [...S.opts.ankan.map((k) => 5000 + k), ...S.opts.kakan.map((k) => 6000 + k), ...(S.manual && !S.pafter ? S.players[S.human].hand.filter((t) => tileKind(t) === 23).slice(0, 1).map((t) => 7000 + t) : []), ...(rich && !S.players[S.human].riichi ? [EV_ORI] : [])] : [];
  sbMite = null;
  let memo = '';
  const egaku = () => { askPanel('', (body) => {
    body.appendChild(el('h2', 'sbt3', '比べる手を2つ選ぶ')).appendChild(el('small', '', `　${rv.label}・${rv.turn}巡目${S.status > 1 ? `・${S.pfrom >= 0 ? `${seatName(S.pfrom)}の` : 'ツモ '}${tileLabel(S.ptile)}` : ''}`));
    [0, 1].forEach((i) => {
      const c = e[i], box = el('div', 'sbe'), hai = c >= 0 ? sbHai(c) : -1, cur = kd === 1 && hai >= 0 ? T.find((v) => same(v.t, hai)) : null;
      box.appendChild(el('b', '', `${i ? '2' : '1'}つ目${c === rec.decs[K] ? '（あなたの手）' : c >= 0 && sbIm(rec).sugs[K] >= 0 && sameChoice(c, sbIm(rec).sugs[K], kd) ? '（ミオの手）' : ''}`));
      if (uni.length) {
        const r = el('div', 'askpick'); uni.forEach((v) => { const b = el('button', 'pickt' + (cur && same(v.t, cur.t) ? ' on' : '')); b.type = 'button'; b.appendChild(tileEl(v.t, 'sm')); b.addEventListener('click', () => { const f = fl(c), x = T.find((y) => same(y.t, v.t) && y.riichi) || v; e[i] = x.riichi && f > 0 && hai >= 0 ? (f === 3 ? EV_DAMA : f * 1000) + x.t : x.t; egaku(); }); r.appendChild(b); });
        box.appendChild(r);
      }
      const s = el('div', 'sbc'), chip = (n, v) => { const b = el('button', 'sbi' + (c === v ? ' on' : ''), n); b.type = 'button'; b.setAttribute('aria-pressed', String(c === v)); b.addEventListener('click', () => { e[i] = v; egaku(); }); s.appendChild(b); };
      if (cur && cur.riichi) { chip('リーチ', 1000 + hai); if (S.opts.openOk) chip('オープン', 2000 + hai); chip('この巡だけダマ', hai); if (menzen) chip('ずっとダマ', EV_DAMA + hai); }
      hoka.forEach((v) => chip(sbName(v, kd), v));
      if (s.children.length) box.appendChild(s);
      body.appendChild(box);
    });
    const ta = el('textarea', 'askq sbm'); ta.maxLength = 200; ta.rows = 1; ta.placeholder = '迷った所のメモ（なくてもよい）'; ta.setAttribute('aria-label', '迷った所のメモ'); ta.value = memo; ta.addEventListener('input', () => { memo = ta.value; }); body.appendChild(ta);
  }, (ft) => {
    const ok = e[0] >= 0 && e[1] >= 0 && e[0] !== e[1] && !(kd === 1 && e.every((c) => c < 3000 || (c >= EV_DAMA)) && same(sbHai(e[0]), sbHai(e[1])) && fl(e[0]) === fl(e[1]));
    ft.appendChild(btn(ok ? '詳しく調べる' : '違う手を2つ選ぶ', 'primary big', () => {
      const ng = sbNg(e[0], e[1], kd); if (ng) { flash(ng, 4000); return; }
      const j = sbAdd(rec, K, e[0], e[1], memo.trim()), i = SB.L.indexOf(j);
      if (j.st === 'go') { SB.L.splice(i, 1); SB.L.unshift(j); }   // いま頼まれた物を先に
      sbSave(); sbMiru(j); drawActions();
    }, !ok));
    ft.appendChild(btn('やめる', 'big', sbTojiru));
  }); $('ask').classList.add('cho'); };
  egaku();
}
// ---- 振り返りと、局の結果からの入口 ----
function sbRvBtn(right) {
  const K = rv.list[rv.pos], rec = sbRvRec(); if (!rec || rv.decs[K] === undefined || tezCode(rv.decs[K]) || (rv.kinds[K] || 1) > 4) return;
  const L = sbJobs(rec, K), j = L.find((x) => x.st === 'done') || L.find((x) => x.st === 'go');
  right.appendChild(btn(j ? (j.st === 'done' ? '結果' : '調べ中') : '調べる', 'ghost sbg', () => (j ? sbMiru(j) : sbErabu())));
}
const sbRvMark = () => { const r = sbRvRec(); return !!r && sbMarks(r).includes(rv.list[rv.pos]); };
// 局の結果のボタン：印の場面（無ければ、ミオと違った場面）から、全部の手を見直せる
function sbResBtn(cls) {
  const ks = sbMarks(sbLive());
  return btn(ks.length ? `迷った場面 ${ks.length}` : '詳しく調べる', cls, () => { const go = () => { openReview('live', null, true, go); if (rv && ks.length) { const i = rv.list.indexOf(ks[0]); if (i >= 0) reviewShow(i); } }; go(); });
}
