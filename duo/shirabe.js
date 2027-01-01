
const SB_KEY = 'tsuki.duo.shirabe', SB_LOOK = [20000, 40000, 80000], SB_MAX = 40, SB_NO = { 'duo-bbbg': 2, 'duo-g': 4, 'duo-25': 5, duo: 1 };
const SB_TOJI = [];   // 打ち比べの答え合わせがまだ通っていない日。「迷った」の印と「調べる」を出さない（見返すのは今までどおり）。通ったら空にする
const SB_AITE = 26, SB_JIBUN = (hi) => (hi === 'duo-bbbg' ? 151 : 23);   // 続きの相手と、続きの自分。「通常」は、点差を見ない23番だと放銃が3ポイント多く出たので151番
const SB = (() => { try { const o = JSON.parse(localStorage.getItem(SB_KEY) || 'null'); if (o && Array.isArray(o.L) && Array.isArray(o.M)) return o; } catch (e) {   } return { L: [], M: [] }; })();
let sbRaw = null; try { sbRaw = localStorage.getItem(SB_KEY); } catch (e) { /* 読めない時は空から */ }   // 前に読んだ・書いた控え
let sbRun = false, sbKakenai = false, sbOff = '', sbMite = null, sbKara = '', sbAt = -1e9;
// 書く前に、端末の物を読み直して合わせる（別のタブの分を消さない）。前に読んだ・書いた時から、こちらで触っていない物は端末の方を正とし、別のタブで足した物は足し、消した物は消す
function sbAwase() {
  const raw = localStorage.getItem(SB_KEY); if (!raw || raw === sbRaw) return;
  const u = JSON.parse(raw), p = JSON.parse(sbRaw || 'null') || { L: [], M: [] }; if (!Array.isArray(u.L) || !Array.isArray(u.M)) return;
  [['L', sbId], ['M', (m) => `${sbHk(m)}|${m.K}`]].forEach(([k, id]) => {
    const mae = new Map(p[k].map((x) => [id(x), JSON.stringify(x)])), ima = new Map(u[k].map((x) => [id(x), x])), aru = new Set();
    [SB].forEach((o) => { o[k] = o[k].filter((x) => {
      const i = id(x), m = mae.get(i), y = ima.get(i); aru.add(i); if (m === undefined || JSON.stringify(x) !== m) return true;
      if (y && JSON.stringify(y) !== m) { Object.keys(x).forEach((q) => { delete x[q]; }); Object.assign(x, y); }
      return !!y;
    }); });
    ima.forEach((y, i) => { if (!aru.has(i) && !mae.has(i)) SB[k].push(y); });
  });
  sbRaw = raw;
}
function sbSave() {
  sbKakenai = false;
  try { sbAwase(); } catch (e) { /* 読めない控えとは合わせない */ }
  try { const s = JSON.stringify(SB); localStorage.setItem(SB_KEY, s); sbRaw = s; } catch (e) { sbKakenai = true; }   // 書けなくても、開いている間は続ける
}
const sbHk = (h) => `${h.sid}|${h.n}|${h.seed.join()}`;
const sbLive = () => ({ sid: G.sid, n: G.handNo, seed: G.seed });
const sbMarks = (h) => { const k = sbHk(h); return SB.M.filter((m) => sbHk(m) === k).map((m) => m.K); };
const sbJobs = (h, K) => { const k = sbHk(h); return SB.L.filter((j) => sbHk(j) === k && (K === undefined || j.K === K)); };
const sbIm = (r) => (typeof naIma === 'function' ? naIma(r) : r);   // 今のミオの手を重ねた局（naoshi.js）
const sbAru = () => !!(G.seed && zanCond);
const sbNow = () => ({ rule: duoHi, sid: G.sid, n: G.handNo, t: new Date().toISOString(), seed: G.seed.slice(), d: curStart.d, h: curStart.h, k: curStart.k, hs: G.human, pol: curStart.pol.slice(), mn: curStart.mn | 0, pts: zanCond.pts.slice(), ky: zanCond.ky, kiya: (ZH.live() ? ZH.live().half : zanEnd).kiya,
  e: ENGINE_VER, decs: G.decs.slice(), sugs: G.sugs.slice(), kd: G.kinds.slice(), adv: G.adv.slice(), delta: S.delta.slice() });
let sbMae = null;
const sbKiya = () => (sbMae ? sbMae.kiya : -1);
function sbRule(rec) {
  if (rec) { sbMae = { hi: sbMae ? sbMae.hi : duoHi, cond: sbMae ? sbMae.cond : zanCond, kiya: rec.kiya }; duoSet(rec.rule); zanCond = { ky: rec.ky, d: rec.d, h: rec.h, k: rec.k, pts: rec.pts }; ex.api_set_rule(SB_NO[rec.rule]); ex.api_set_table(rec.pts[0], rec.pts[1], rec.pts[2], rec.ky); return; }
  if (sbMae) { duoSet(sbMae.hi); zanCond = sbMae.cond; sbMae = null; }
  ex.api_set_rule(SB_NO[duoHi]);
}
function sbTarget() {
  if (!S || rv || ending || S.status === 0) return -1;
  if (!playing) return S.status <= 4 ? G.decs.length : -1;
  let i = G.decs.length - 1; while (i >= 0 && swAutoAt(i)) i--;
  return i;
}
function sbTap() {
  if (performance.now() - sbAt < 350) return;
  sbAt = performance.now();
  const K = sbTarget(); if (K < 0) return;
  const k = sbHk(sbLive()), i = SB.M.findIndex((m) => m.K === K && sbHk(m) === k);
  if (i >= 0) SB.M.splice(i, 1); else SB.M.push({ ...sbLive(), seed: G.seed.slice(), K, t: new Date().toISOString() });
  sbSave(); sbBtn();
}
function sbBtn() {
  const h = $('tsw'); if (!h) return;
  let b = h.querySelector('.tsm');
  if (!b) {
    b = el('button', 'tsm'); b.type = 'button'; b.append(el('i', ''), el('em', '', '迷った'));
    b.addEventListener('click', (e) => { e.stopPropagation(); if (!swFresh()) sbTap(); });
    h.querySelector('.tsk').after(b);
  }
  const K = sbTarget(), on = K >= 0 && sbMarks(sbLive()).includes(K);
  b.hidden = !S || S.status === 0 || SB_TOJI.includes(duoHi);
  b.classList.toggle('mada', K < 0);
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', 'この場面に印を付けて、局の後で詳しく調べる');
}
function sbUndo() { const k = sbHk(sbLive()), n = SB.M.length; SB.M = SB.M.filter((m) => m.K <= G.decs.length || sbHk(m) !== k); if (SB.M.length !== n) sbSave(); }
const sbTori = (m) => !(Date.now() - Date.parse(m.t) < 864e5);   // 記録の無い局の印を、捨ててよいか（別のタブで、いま打っている局かもしれない）
function sbOsame() {
  if (!S || S.status !== 0 || rv || !sbAru()) return;
  try { sbAwase(); } catch (e) { /* 読めない控えとは合わせない */ }   // 印に触る前に合わせる（別のタブで外した印を、済みにして戻さない）
  const k = sbHk(sbLive()), L = SB.M.filter((m) => !m.rec && sbHk(m) === k), n = SB.M.length;
  if (L.length) { const r = sbNow(); L.forEach((m) => { if (m.K < r.decs.length) m.rec = r; }); }
  SB.M = SB.M.filter((m) => m.rec || (sbHk(m) !== k && !sbTori(m)));
  if (SB.M.length > SB_MAX) SB.M = SB.M.slice(-SB_MAX);
  if (L.length || SB.M.length !== n) sbSave();
}
function sbScene(rec, K, f) {
  const S0 = S, sel0 = sel, mode0 = mode;
  try {
    if (!replayOk(rec) || K >= rec.decs.length) return null;
    putDecs(rec.decs); ex.api_set_ndecs(K); S = readState();
    return f();
  } finally {
    if (rv && rv.src === 'past') { loadPast(rv.rec); putDecs(rv.decs); ex.api_set_ndecs(rv.list[rv.pos]); }
    else { restoreLiveEngine(); if (rv) ex.api_set_ndecs(rv.list[rv.pos]); }
    S = S0; sel = sel0; mode = mode0;
  }
}
const sbHai = (c) => (c >= 0 && c < 3000 ? c % 1000 : -1);
const sbTile = (t) => (S.status === 1 && S.opts ? S.opts.tiles.find((v) => v.t === t && v.can) : null);
function sbName(c, kind) {
  if (kind !== 1) return kind === 2 && c === 0 ? '鳴かない' : describe(c, kind);
  const x = c < 1000 && sbTile(c);
  return x && x.riichi ? `${tileLabel(c)}切り・この巡だけダマ` : c < 1000 ? `${tileLabel(c)}切り` : c < 2000 ? `${tileLabel(c % 1000)}切り・リーチ` : c < 3000 ? `${tileLabel(c % 1000)}切り・オープン` : describe(c, kind);
}
function sbPair(j) {
  const p = [j.na, j.nb].map((n) => n.match(/^(.+?切り)・?(.*)$/));
  return p[0] && p[1] && p[0][1] === p[1][1] && p[0][2] && p[1][2] ? { h: p[0][1], a: p[0][2], b: p[1][2] } : { h: '', a: j.na, b: j.nb };
}
function sbNg(a, b, kind) {
  return riKeep() ? '鳴いた人の手牌を、まだ正しく作り直せない場面です。' : riFacts([a, b], kind).kok ? '国士狙いは、まだ比べられません。' : '';
}
function sbAite(rec, K) {
  const a = rec.decs[K], m = sbIm(rec).sugs[K], kd = (rec.kd || [])[K] || 1;
  if (a === undefined || a === 9999) return -1;
  if (m >= 0 && !sameChoice(a, m, kd)) return m;
  if (kd !== 1) return a ? 0 : 1;
  const x = a < 3000 && sbTile(a % 1000);
  return x && x.riichi ? (a >= 1000 ? a % 1000 : 1000 + a) : -1;
}
const sbZero = () => ({ e: ENGINE_VER, kei: typeof KOTAE === 'undefined' ? undefined : KOTAE.kei, c: 0, ms: 0, n0: 0, sd: 0, sq: 0, dr: 0, cnt: new Array(16).fill(0), jn: new Array(12).fill(0) });
function sbAdd(rec, K, a, b) {
  const kd = (rec.kd || [])[K] || 1, old = sbJobs(rec, K).find((j) => (j.a === a && j.b === b) || (j.a === b && j.b === a));
  if (old) return old;
  const j = sbTsukuru(rec, K, a, b);
  SB.L.push(j);
  while (SB.L.length > SB_MAX) { const i = SB.L.findIndex((x) => x.st !== 'go'); if (i < 0) break; SB.L.splice(i, 1); }
  return j;
}
function sbTsukuru(rec, K, a, b) {   // 調べる物を作るだけ（場面が S に出ている間に呼ぶ）
  const kd = (rec.kd || [])[K] || 1, me = S.players[S.human], d = S.status === 1 && !S.pafter ? S.pdrawn : -1;
  const j = { rule: rec.rule, sid: rec.sid, n: rec.n, seed: rec.seed.slice(), K, t: rec.t, kd, a, b, na: sbName(a, kd), nb: sbName(b, kd), st: 'go', ...sbZero(), kn: `${ZAN_KYOKU[rec.ky]}${rec.h ? ` ${rec.h}本場` : ''}`, pts: rec.pts.slice(), hs: rec.hs,
    turn: me.river.length + (S.status === 1 || S.status === 4 || (S.status === 3 && S.pfrom < 0) ? 1 : 0), hai: me.hand.slice().sort((x, y) => x - y).filter((t) => t !== d).concat(d >= 0 ? [d] : []), tm: d >= 0, dora: S.dora.slice(), pt: S.status > 1 ? S.ptile : -1, pf: S.pfrom,
    rk: S.players.filter((p, i) => i !== S.human && p.riichi && !p.open).length,
    ri: S.players.map((p, i) => (i !== S.human && p.riichi ? seatName(i) : '')).filter(Boolean), rec };
  const ng = sbNg(a, b, kd);
  if (ng) { j.st = 'ng'; j.say = ng; }
  return j;
}
function sbUtsusu() {
  try { sbAwase(); } catch (e) { /* 読めない控えとは合わせない */ }   // 印に触る前に合わせる（別のタブで外した印を、済みにして戻さない）
  let ch = false;
  for (const m of SB.M.filter((x) => x.rec && !x.done)) {
    m.done = 1; ch = true;
    const r = sbScene(m.rec, m.K, () => { const b = sbAite(m.rec, m.K); m.turn = S.players[S.human].river.length + 1; m.na = m.rec.decs[m.K] === 9999 ? '' : sbName(m.rec.decs[m.K], (m.rec.kd || [])[m.K] || 1); if (b >= 0) sbAdd(m.rec, m.K, m.rec.decs[m.K], b); return b; });
    m.te = r === null ? -2 : r;
  }
  if (ch) sbSave();
  return ch;
}
const SBW_SRC = `let ex=null;const b8=(s)=>Uint8Array.from(atob(s),(c)=>c.charCodeAt(0)),I=(p,n)=>new Int32Array(ex.memory.buffer,p,n);onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){const mod=await WebAssembly.compile(m.bytes);ex=(await WebAssembly.instantiate(mod,{})).exports;ex.__wasm_call_ctors();ex.api_init();const s=m.st;
let b=b8(m.model);new Uint8Array(ex.memory.buffer,ex.api_ld_buf(),b.length).set(b);if(ex.api_ld_open(b.length)!==1)throw new Error('model');
b=b8(m.nedan);new Uint8Array(ex.memory.buffer,ex.api_dnedan_buf(),b.length).set(b);if(ex.api_dnedan_open(b.length)!==s.rule)throw new Error('nedan');
ex.api_set_rule(s.rule);ex.api_set_open3_compat(0);for(let i=0;i<3;i++)if(!ex.api_set_policy(i,s.pol[i]))throw new Error('pol');if(ex.api_set_evpol(s.ep)!==1)throw new Error('evpol');ex.api_set_manual_north(s.mn);
if(!ex.api_set_table(s.pts[0],s.pts[1],s.pts[2],s.ky))throw new Error('table');ex.api_hand_start(s.seed[0],s.seed[1],s.d,s.h,s.k,s.hs);
I(ex.api_decs(),s.decs.length).set(s.decs);const r=ex.api_set_ndecs(s.decs.length);if(r!==0)throw new Error('replay '+r);postMessage({ok:1});}
else if(m.t==='ev'){const p=ex.api_evcmp(m.a[0],m.a[1],m.a[2],m.a[3],m.a[4]);postMessage({ok:1,o:Array.from(I(p,6)),d:Array.from(I(ex.api_evdet()+16,48)),j:Array.from(I(ex.api_evjun(),12)),s:ex.api_evscene?I(ex.api_evscene(),1)[0]:0});}
}catch(err){postMessage({ok:0,err:String(err&&err.message||err)});}};`;
const sbHyou = {}, SB_TOMARU = '計算の用意ができませんでした。開き直してください';
function sbNedan(no) {
  if ((window.DUO_NEDAN || {})[no]) return Promise.resolve(window.DUO_NEDAN[no]);
  return sbHyou[no] || (sbHyou[no] = new Promise((res) => { const s = document.createElement('script'); s.src = `duo_nedan${no}.js` + (ZAN_VER ? '?' + ZAN_VER : ''); s.onload = () => { s.remove(); res((window.DUO_NEDAN || {})[no] || null); }; s.onerror = () => { s.remove(); delete sbHyou[no]; res(null); }; document.head.appendChild(s); }));
}
async function sbWorker(r) {
  const no = SB_NO[r.rule], nedan = await sbNedan(no); if (!nedan) return null;
  const url = URL.createObjectURL(new Blob([SBW_SRC], { type: 'text/javascript' })), w = new Worker(url), h = { wait: null, dead: false };
  const settle = (ok, v) => { const q = h.wait; if (!q) return; h.wait = null; clearTimeout(q.tm); if (ok) q.res(v); else q.rej(v); };
  w.onmessage = (e) => { const d = e.data || {}; if (d.ok) settle(true, d); else settle(false, new Error(d.err || 'bad reply')); };
  w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); settle(false, new Error((e && e.message) || 'worker error')); };
  h.ask = (m, ms) => new Promise((res, rej) => { if (h.dead) { rej(new Error('closed')); return; } h.wait = { res, rej, tm: setTimeout(() => settle(false, new Error('timeout')), ms || 20000) }; w.postMessage(m); });
  h.close = () => { if (h.dead) return; h.dead = true; settle(false, new Error('closed')); w.terminate(); URL.revokeObjectURL(url); };
  const auto = r.decs.includes(9999);
  try { await h.ask({ t: 'boot', bytes: engBytes, model: window.DUO_MODEL, nedan, st: { ...r, rule: no, pol: r.pol.map((x, i) => (i === r.hs && !auto ? SB_JIBUN(r.rule) : x)), ep: SB_AITE } }); } catch (e) { h.close(); throw e; }
  return h;
}
function sbTasu(j, q, ms) {
  const o = q.o; j.c++; j.ms += ms; j.n0 += o[0]; j.sd += o[3] / 20; j.sq += o[4] / 400; j.dr += q.d[22] - q.d[46]; if (q.s) j.mu = 1;
  if (o[0]) { for (let i = 0; i < 8; i++) { j.cnt[i] += q.d[i]; j.cnt[8 + i] += q.d[24 + i]; } for (let i = 0; i < 12; i++) j.jn[i] += q.j[i]; }
  const at = j.c * EV_CHUNK;
  return at >= SB_LOOK[SB_LOOK.length - 1] || (SB_LOOK.includes(at) && sbSum(j).kind !== 'unk');
}
const SB_HAI = 2;
const sbHaiKumi = (j) => j.kd === 1 && sbHai(j.a) >= 0 && sbHai(j.b) >= 0 && tileName(sbHai(j.a)) !== tileName(sbHai(j.b));
const sbHaiOk = (j) => sbHaiKumi(j) && j.a < 1000 && j.b < 1000 && !j.ri.length && j.rec.ky !== 5;
const sbTashika = (j, m) => (j.kd === 2 ? j.a < 2 && j.b < 2 && j.rec.ky !== 5 : sbHaiOk(j) && Math.abs(m) >= SB_HAI);
function sbSum(j) {
  const m = j.n0 ? j.sd / j.n0 : 0, se = j.n0 > 1 ? Math.sqrt(Math.max(0, j.sq / j.n0 - m * m) / (j.n0 - 1)) : Infinity, w = se * evT(3.5, j.c), w0 = se * evT(2.6, j.c), line = 0.1 + (j.rec.ky === 5 ? 0.4 : 0.3) + 0.4 * Math.abs(j.n0 ? j.dr / j.n0 : 0);
  return { m, se, lo: m - 2 * se, hi: m + 2 * se, kind: j.mu ? 'unk' : Math.abs(m) - w >= line ? (sbTashika(j, m) ? 'say' : 'han') : m - w0 > -1 && m + w0 < 1 ? 'none' : 'unk' };
}
const sbGoal = (j) => SB_LOOK.find((x) => j.c * EV_CHUNK < x) || SB_LOOK[SB_LOOK.length - 1];
const sbNokori = (j) => (j.c < 20 ? 0 : (sbGoal(j) - j.c * EV_CHUNK) / EV_CHUNK * j.ms / j.c);
const sbOpen = () => ['sheet', 'ask'].some((id) => $(id).classList.contains('on')) || !!$('duohi');
const sbMay = () => document.visibilityState !== 'hidden' && !!engBytes && !engDown && !sbOff && !playing && !ending && (!!rv || sbOpen());
// 次に調べる物：頼まれた物、無ければ、前の答えの調べ直し（moto の付いた物）
const sbTsugi = () => (typeof naIma === 'function' ? naTsugi() : SB.L.find((x) => x.st === 'go'));
let sbIma = null;
const sbKaku = (j) => (j.moto ? naSave() : sbSave());
function sbKick() {
  if (sbRun || typeof G === 'undefined' || !ZANMODE || !sbMay()) return;
  if (SB.M.some((m) => m.rec && !m.done) && sbUtsusu()) sbEgaku();
  if (sbTsugi()) sbLoop().catch((e) => console.error('shirabe', e));
}
async function sbLoop() {
  sbRun = true;
  let w = null, cur = '', at = Date.now(), j = null, bad = 0;
  try {
    while (sbMay() && (j = sbIma = sbTsugi())) {
      const r = j.rec;
      if (j.e !== ENGINE_VER || (typeof naIma === 'function' && naKei(j) !== KOTAE.kei)) Object.assign(j, sbZero());
      if (!w || cur !== sbHk(j)) {
        if (w) { w.close(); w = null; }
        if (!sbScene(r, j.K, () => 1)) { j.st = 'ng'; j.say = 'いまの版では、この局を記録と同じに打ち直せません。'; if (j.moto) naYameru(j); sbSave(); sbEgaku(); continue; }
        try { w = await sbWorker(r); } catch (e) { w = null; if (++bad >= 2) { console.warn('shirabe', e); sbOff = SB_TOMARU; sbEgaku(); } continue; }
        if (!w) { sbOff = '計算に使う表を読めませんでした。通信を確かめて、開き直してください'; sbEgaku(); break; }
        cur = sbHk(j); continue;
      }
      const t0 = performance.now(), c = j.c, seed = ((evSeed(r.seed) ^ 0x2d5a11b7) + j.K * 7919 + c * 104729) >>> 0;
      let q;
      try { q = await w.ask({ t: 'ev', a: [j.K, j.a, j.b, EV_CHUNK, seed] }); }
      catch (e) { w.close(); w = null; j.ng = (j.ng | 0) + 1; if (j.ng >= 3) { j.st = 'ng'; j.say = '計算が途中で止まりました。'; if (j.moto) naYameru(j); } sbKaku(j); sbEgaku(); continue; }
      if (!sbMay() || !(j.moto ? naAru(j) : SB.L.includes(j)) || j.c !== c) continue;
      if (!q.o[0] && !j.n0) { j.st = 'ng'; j.say = 'この場面は、比べられませんでした。'; if (j.moto) naYameru(j); sbSave(); sbEgaku(); continue; }
      j.ng = 0;   // あきらめるのは、続けて3回止まった時だけ
      const ms = performance.now() - t0;
      if (sbTasu(j, q, ms)) { j.st = 'done'; j.mi = 1; j.dt = new Date().toISOString(); if (j.moto) naOwari(j); sbSave(); sbEgaku(); continue; }   // 調べ直しは、黙って入れ替える
      sbTick(j); if (Date.now() - at > 2000) { at = Date.now(); sbKaku(j); }
      if (j.moto) await naYasumu(j, ms);
      await sleep(0);
    }
  } finally { if (w) w.close(); sbRun = false; sbIma = null; if (j) sbKaku(j); }
}
setInterval(sbKick, 700);
addEventListener('pagehide', () => { if (sbRun) sbSave(); });
const sbKai = (n) => (n >= 10000 ? `${Math.floor(n / 10000)}万回` : `${n}回`);
const sbSen = (x) => `${x > 0.04 ? '+' : x < -0.04 ? '−' : ''}${Math.abs(x).toFixed(1)}`;
const sbHaba = (j) => { const v = sbSum(j), f = v.m < 0 ? -1 : 1, a = [v.lo * f, v.hi * f].sort((x, y) => x - y); return `${sbSen(a[0])}〜${sbSen(a[1])}千点`; };
function sbNara(j) {
  const v = sbSum(j), p = sbPair(j); if (v.kind === 'say' || j.mu) return null;
  const zero = Math.abs(v.m) < .05, me = j.rec.decs[j.K], x = !zero ? v.m > 0 : j.a === me ? true : j.b === me ? false : j.cnt[1] <= j.cnt[9];
  return { te: x ? p.a : p.b, why: !zero ? (v.kind === 'han' ? (sbHaiOk(j) ? '計算では上です。差が2千点より小さいので、参考までに。' : sbHaiKumi(j) && j.ri.length ? '計算では上です。リーチを受けた場面なので、参考までに。' : sbHaiKumi(j) && j.rec.ky === 5 ? '計算では上です。南3局は確かめが足りないので、参考までに。' : '計算では上です。実際の手牌での確かめが足りないので、参考までに。') : v.kind === 'none' ? '平均ではわずかに上ですが、差は1千点もありません。' : '平均では上ですが、数え直すと入れ替わるかもしれません。') : j.a === me || j.b === me ? '計算では差が無いので、自分の手のままで大丈夫です。' : '計算では差が無いので、放銃の少ない方です。' };
}
function sbKotae(j) { const v = sbSum(j), p = sbPair(j); return v.kind === 'say' ? `「${v.m > 0 ? p.a : p.b}」が優位` : v.kind === 'none' ? '差はほぼ無い' : 'どちらとも言えない'; }
function sbSusumi(j) {
  if (sbOff) return sbOff;
  const g = sbGoal(j), r = sbNokori(j), n = j.c * EV_CHUNK, nx = j.moto ? sbIma === j : SB.L.find((x) => x.st === 'go') === j;
  return `${nx ? '調べています' : '順番待ち'} ${Math.floor(n / g * 100)}%（${n.toLocaleString()}／${g.toLocaleString()}回）${nx && r ? `　あと${r <= 50e3 ? `約${Math.max(10, Math.ceil(r / 10e3) * 10)}秒` : `約${Math.round(r / 60e3) || 1}分`}` : ''}${g > SB_LOOK[0] ? '　差が小さいので、回数を増やしています' : ''}`;
}
const sbKumi = (j) => { const p = sbPair(j); return `${p.h ? `${p.h}：` : ''}${p.a} と ${p.b}`; };
const sbBasho = (j) => `${whenOf(j.t)}　${j.kn}・${j.turn}巡目`;
const sbId = (j) => `${sbHk(j)}|${j.K}|${j.a}|${j.b}`;
const sbErabuNo = () => SB.M.filter((m) => m.rec && m.done && m.te === -1 && !sbJobs(m, m.K).length).reverse();
const sbKazu = () => SB.L.length + sbErabuNo().length;
function sbRow(t, s, go) { const b = el('button', 'sxr'), g = el('span', 'g'); b.type = 'button'; b.addEventListener('click', () => { if (Date.now() >= sheetAt) go(); }); g.append(el('b', '', t), el('small', '', s)); b.appendChild(g); return b; }
function sbIchiran() {
  sbKara = 'list'; const d = $('duohi'); if (d) d.hidden = true;
  const box = zanSheet('zsb'); box.append(el('h2', '', '迷った場面'), el('div', 'sbl')); sbList();
  $('sheetfoot').replaceChildren(btn('戻る', 'primary big', () => { if (Date.now() < sheetAt) return; sbKara = ''; sbModoru(); }));
}
function sbList() {
  const box = document.querySelector('#sheetbody .sbl'); if (!box) return;
  box.replaceChildren();
  if (sbKakenai) box.appendChild(el('p', 'sxn', '端末の置き場がいっぱいで、控えを残せていません。画面を閉じると、調べた物が消えます。'));
  if (typeof naIma === 'function') naHead(box);
  const go = SB.L.filter((j) => j.st === 'go'), fin = SB.L.filter((j) => j.st !== 'go').reverse(), te = sbErabuNo();
  go.forEach((j) => { const b = sbRow(sbBasho(j), sbKumi(j), () => sbMiru(j)); b.dataset.sb = sbId(j); b.querySelector('.g').appendChild(el('small', 'sbs', sbSusumi(j))); box.appendChild(b); });
  if (go.length) box.appendChild(el('p', 'small', 'この画面や、局の結果を開いている間に進みます。対局中は止まり、後で続きから始めます。'));
  fin.forEach((j) => {
    const b = sbRow(sbBasho(j), sbKumi(j), () => sbMiru(j)), r = el('span', 'sbk');
    if (j.st === 'done') { const n = sbNara(j); r.append(el('b', '', n ? `選ぶなら「${n.te}」` : sbKotae(j)), el('span', '', n ? (sbSum(j).kind === 'none' ? 'ほとんど同じ' : '差は言い切れない') : sbSum(j).kind === 'say' ? (j.kd === 2 ? sbHaba(j) : '計算では2千点以上') : '')); const na = typeof naIma === 'function'; if (na && j.mae && !naFuruiJ(j) && !naOnaji(j)) r.appendChild(el('span', 'nakae', '答えが替わりました')); b.append(r, na && naFuruiJ(j) ? naFuda() : el('span', 'fuda sbz', sbKai(j.c * EV_CHUNK))); } else { r.append(el('span', '', '比べられません')); b.append(r); }
    if (j.mi) b.classList.add('mi');
    box.appendChild(b);
  });
  te.forEach((m) => { const b = sbRow(`${whenOf(m.t)}　${ZAN_KYOKU[m.rec.ky]}${m.rec.h ? ` ${m.rec.h}本場` : ''}・${m.turn}巡目`, `${m.na ? `${m.na}。` : ''}比べる手を選ぶと、調べ始めます`, () => sbHiraku(m, true)); b.appendChild(el('span', 'fuda', '手を選ぶ')); box.appendChild(b); });
  if (!box.children.length) box.appendChild(el('p', 'sxn', 'まだありません。対局中に「迷った」を押した場面と、局の後に「調べる」を押した場面が、ここに並びます。'));
}
function sbEgaku() { sbList(); if (sbMite && $('ask').classList.contains('on')) sbMiru(sbMite); if (rv) drawActions(); }
function sbTick(j) { const s = sbSusumi(j); document.querySelectorAll('.sbl .sxr, #ask .sbp').forEach((b) => { if (b.dataset.sb === sbId(j)) { const x = b.classList.contains('sbp') ? b : b.querySelector('.sbs'); if (x) x.textContent = s; } }); }
function sbModoru() {
  if (sbKara === 'list') { sbIchiran(); return; }
  const d = $('duohi'); if (d) { closeSheet(); d.hidden = false; return; }
  if (zanEnd) { zanShowEnd(); return; }
  if (S && S.status === 0) { showResult(); return; }
  closeSheet(); draw();
}
const sbKiri = (j) => (j.rk === undefined ? j.ri.length : j.rk) > 0;
function sbTojiru() { sbMite = null; closeAsk(); if (rv) drawActions(); else sbList(); }
function sbBamen(j, body) {
  const moto = duoHi, d = el('div', 'sbb'), r = el('div', 'sbh'), m = el('p', 'small'), z = [0, 1, 2].map((i) => `${seatName(i)} ${j.pts[i].toLocaleString().replace(/^(-?\d\d?),(\d{3})$/, '$1$2')}`).join('・');
  duoSet(j.rule);
  j.hai.forEach((t, i) => { const e = tileEl(t, 'sm'); if (j.tm && i === j.hai.length - 1) e.classList.add('sbt'); r.appendChild(e); });
  m.append('ドラ表示 ', ...j.dora.map((t) => tileEl(t, 'xs')));
  if (j.pt >= 0) m.append(`　${j.pf >= 0 ? `${seatName(j.pf)}の ` : 'ツモ '}`, tileEl(j.pt, 'xs'));
  duoSet(moto);
  m.append(j.ri.length ? `　リーチ：${j.ri.join('・')}` : '　リーチなし');
  d.append(r, m, el('p', 'small', `局の始めの持ち点：${z}`)); body.appendChild(d);
}
function sbKotowari(j, m) {
  const ho = j.rule === 'duo-bbbg' ? '放銃は、実際より2ポイントほど低めに出ます。' : '放銃は、実際より3ポイントほど高めに出ます。';
  if (j.kd === 2 && sbTashika(j, m)) return `ポンするかどうかの差は、実際の手牌で打ち切った差と、平均ではほぼ合っていました。${ho}`;
  if (!sbHaiKumi(j)) return 'この比べ方の差は、参考です。実際の手牌での確かめが足りません。';
  if (sbHaiOk(j)) return `牌選びを言い切るのは、リーチもオープンも入っていない場面（南3局を除く）で、差が2千点以上の時だけです。どちらが上かは、実際の手牌で打ち切っても、平均では同じでした。差の大きさは、大きめに出る事があります。${ho}`;
  return `${j.ri.length ? 'リーチを受けた場面の牌選びは、差が大きくても参考です。実際の手牌で打ち切った差と、合いませんでした。' : j.rec.ky === 5 ? '南3局の牌選びは、参考です。実際の手牌での確かめが足りません。' : 'リーチする手が入る牌選びは、参考です。実際の手牌での確かめが足りません。'}${ho}`;
}
function sbMiru(j) {
  sbMite = j; if (j.mi) { delete j.mi; sbSave(); }
  if (typeof naIma === 'function') naHiraku(j);
  const p = sbPair(j);
  askPanel('', (body) => {
    const h = el('h2', '', `${j.kn}・${j.turn}巡目 `); if (j.st === 'done') h.appendChild(el('span', 'fuda sbz', `${sbKai(j.c * EV_CHUNK)}ずつ`)); body.appendChild(h);
    sbBamen(j, body);
    if (j.st === 'go') { body.appendChild(el('p', 'sbo', sbKumi(j))); const s = el('p', 'sbp', sbSusumi(j)); s.dataset.sb = sbId(j); body.append(s, el('p', 'small', 'はっきりするまで、途中の数字は出しません。閉じても続きから進みます。')); return; }
    if (j.st === 'ng') { body.append(el('p', 'sbo', sbKumi(j)), el('p', '', j.say)); return; }
    if (typeof naIma === 'function') naMaeE(j, body);
    const v = sbSum(j), o = el('p', `sbo${v.kind === 'say' && j.kd === 2 ? '' : ' sbchi'}`, v.kind === 'say' ? `${p.h ? `${p.h}なら、` : ''}「${v.m > 0 ? p.a : p.b}」のほうが優位です` : v.kind === 'none' ? 'どちらを選んでも、ほとんど同じです' : v.kind === 'han' ? '計算では差が出ましたが、言い切れません' : `${sbKai(j.c * EV_CHUNK)}比べても、差は言い切れません`);
    if (j.mu) body.append(o, el('p', '', '南3局でリーチを受けた時の押し引きは、いまの計算では間違える事があるので、答えを出しません。'));
    else { o.appendChild(el('b', '', v.kind === 'say' ? (j.kd === 2 ? `終わりのスコアで ${sbHaba(j)}` : `計算では ${sbHaba(j)}の差（大きさは目安）`) : `差は ${sbHaba(j)}（「${v.m < 0 ? p.b : p.a}」から見て）`)); body.appendChild(o); const n = sbNara(j); if (n) { const e = el('p', 'sbn'); e.append(el('b', '', `選ぶなら「${n.te}」`), el('span', '', n.why)); body.appendChild(e); } }
    if (sbKiri(j)) body.appendChild(el('p', 'sbw', 'リーチした人が牌を切った順番は、計算に入れていません。'));
    const T = el('table', 'sbt2'), tr = (c, x) => { const r = el('tr', c); x.forEach((z, i) => r.appendChild(el(i && c !== 'h' ? 'td' : 'th', '', z))); T.appendChild(r); }, pc = (x) => `${(100 * x / j.n0).toFixed(1)}%`;
    tr('h', ['この局で', 'アガリ', '放銃', 'ツモられ', '局の後に1位', '局の後に3位']);
    [[p.a, 0, 0], [p.b, 8, 6]].forEach(([n, z, q], i) => tr(v.kind === 'say' && (v.m > 0) === !i ? 'k' : '', [n, pc(j.cnt[z]), pc(j.cnt[z + 1]), pc(j.cnt[z + 2]), pc(j.jn[q] + j.jn[q + 3]), pc(j.jn[q + 2] + j.jn[q + 5])]));
    body.append(T, el('p', 'small', `スコアは、着順点・素点・祝儀を合わせた、半荘の終わりの物です（千点。祝儀1枚は2千点）。見えない牌を作り直し、同じ山で${(j.c * EV_CHUNK).toLocaleString()}回ずつ、この局の終わりまで打ちました。その後の半荘は、持ち点と局から見込みで足しています。続きの打牌は、3人とも試し打ちの打ち手が選びます（人の卓では未確認）。幅は、打った回数による誤差だけです。${sbKotowari(j, v.m)}${/この巡だけ/.test(j.na + j.nb) ? '「この巡だけダマ」は、次の巡からはリーチする事もあります。' : ''}`));
  }, (ft) => {
    ft.appendChild(btn('閉じる', 'primary big', sbTojiru));
    if (!(rv && rv.list[rv.pos] === j.K && sbHk(sbRvRec() || { seed: [] }) === sbHk(j))) ft.appendChild(btn('場面を見る', 'big', () => sbHiraku(j, false)));
    else ft.appendChild(btn('ほかの手と比べる', 'big', () => { sbMite = null; sbErabu(); }));
    const x = btn(j.st === 'go' ? 'やめる' : '消す', 'pass big', () => { if (!x.dataset.k) { x.dataset.k = 1; x.textContent = j.st === 'go' ? '本当にやめる' : '本当に消す'; return; } SB.L = SB.L.filter((z) => z !== j); sbSave(); sbTojiru(); sbEgaku(); }); ft.appendChild(x);
  });
}
function sbHiraku(m, erabu) {
  const rec = m.rec; sbMite = null; closeAsk();
  if (rv) { rv.stop = true; rv = null; document.body.classList.remove('review'); restoreLiveEngine(); }
  openReview('past', rec, true, () => sbHiraku(m, erabu));
  if (!rv) return;
  const i = rv.list.indexOf(m.K); if (i >= 0) reviewShow(i);
  if (erabu && i >= 0) sbErabu();
}
function sbHirakuLive() {
  const ks = sbMarks(sbLive()); sbKara = '';
  openReview('live', null, true, sbHirakuLive);
  if (rv && ks.length) { const i = rv.list.indexOf(ks[0]); if (i >= 0) reviewShow(i); }
}
const sbRvRec = () => (!rv ? null : rv.src === 'past' ? rv.rec : rv.sbrec || (rv.sbrec = { ...sbNow(), delta: rv.sbdelta }));
function sbReview(left, right, info) {
  const K = rv.list[rv.pos], kd = rv.kinds[K] || 1, a = rv.decs[K], m = rv.sugs[K], rec = sbRvRec(), tez = tezBa(a, kd);   // 手詰まりの場面は、ミオと比べず、調べもしない
  const opt = (c) => (S.status === 1 && c < 3000 && S.opts ? S.opts.tiles.find((v) => v.t === c % 1000) : null), fuda = (who, t) => { const p = el('div', `sbr ${who === 'ミオ' ? 'bot' : 'me'}`), m = el('span', 'sbte'); String(t).replace('（', '・（').split('・').forEach((q) => { const z = el('span', q.length > 5 ? 'nagai' : ''); q.replace(/。(?=.)|だけ(?=ダマ)/g, '$&|').split('|').forEach((k) => z.appendChild(el('i', '', k))); m.appendChild(z); }); p.append(el('b', '', who), m); return p; }, line = (who, c) => { const x = opt(c), p = fuda(who, sbName(c, kd)); if (x) { const s = el('small'); const u = el('span'); ukeText(x, true).split(/(?=\d+枚)/).forEach((q) => u.appendChild(el('i', '', q))); s.append(el('span', '', shText(x)), u); p.appendChild(s); } return p; }, R = el('div', 'sbrow');
  info.appendChild(el('p', 'ask', `${rv.turn}巡目${S.status === 2 || (S.status === 3 && S.pfrom >= 0) ? `・${seatName(S.pfrom)}の ${tileLabel(S.ptile)}` : S.status >= 3 ? `・ツモ ${tileLabel(S.ptile)}` : ''}${sbMarks(rec).includes(K) ? '　「迷った」の印' : ''}`));
  if (a === 9999) R.appendChild(fuda('あなた', '進む'));
  else { R.appendChild(line('あなた', a)); const mae = rv.src === 'past' && typeof naIma === 'function' && !tez ? naMae(rec, K) : undefined, onaji = sameChoice(a, m, kd), e = m >= 0 && !tez && !onaji ? line('ミオ', m) : mae !== undefined ? fuda('ミオ', '今は、あなたと同じ手') : null;
    if (e && mae !== undefined) e.insertBefore(el('small', 'nakae', `前は ${sbName(mae, kd)}`), e.querySelector('small')); if (e) R.appendChild(e); }
  info.appendChild(R);
  if (tez) info.appendChild(el('p', 'sbz1', '手詰まりの場面です。ミオとは比べません'));
  else if (SB_TOJI.includes(rec.rule)) info.appendChild(el('p', 'sbz1', '「通常」の打ち比べは、まだ使えません'));
  left.append(btn('◀ 前', 'ghost', () => reviewShow(rv.pos - 1), rv.pos === 0), btn('次 ▶', 'ghost', () => reviewShow(rv.pos + 1), rv.pos >= rv.list.length - 1));
  if (a !== 9999 && !tez && !SB_TOJI.includes(rec.rule)) { const L = sbJobs(rec, K), j = L.find((x) => x.st === 'done') || L.find((x) => x.st === 'go') || L[0]; right.appendChild(btn(j ? (j.st === 'go' ? '調べ中' : '結果') : '調べる', 'call sbg', () => (j ? sbMiru(j) : sbErabu()))); }
  right.appendChild(btn('戻る', 'pass', () => reviewClose(true)));
}
function sbErabu() {
  if (!rv) return;
  const rec = sbRvRec(), K = rv.list[rv.pos], kd = rv.kinds[K] || 1, e = [rec.decs[K], sbAite(rec, K)], fl = (c) => (c < 3000 ? Math.floor(c / 1000) : -1);
  if (e[0] === 9999) e[0] = -1;
  const T = kd === 1 && S.opts ? S.opts.tiles.filter((v) => v.can) : [], uni = []; T.slice().sort((x, y) => x.t - y.t).forEach((v) => { if (!uni.some((u) => tileName(u.t) === tileName(v.t))) uni.push(v); });
  const same = (a, b) => a >= 0 && b >= 0 && tileName(a) === tileName(b), hoka = kd !== 1 ? (kd === 2 ? [1, ...(S.pkan ? [2] : []), 0] : [1, 0]) : S.opts ? [...S.opts.ankan.map((k) => 5000 + k), ...S.opts.kakan.map((k) => 6000 + k)] : [];
  sbMite = null;
  const egaku = () => askPanel('', (body) => {
    body.appendChild(el('h2', '', '比べる手を2つ選ぶ')).appendChild(el('small', '', `　${ZAN_KYOKU[rec.ky]}・${rv.turn}巡目${S.status > 1 ? `・${S.pfrom >= 0 ? `${seatName(S.pfrom)}の` : 'ツモ '}${tileLabel(S.ptile)}` : ''}`));
    [0, 1].forEach((i) => {
      const c = e[i], box = el('div', 'sbe'), hai = c >= 0 ? sbHai(c) : -1, cur = kd === 1 && hai >= 0 ? T.find((v) => same(v.t, hai)) : null;
      box.appendChild(el('b', '', `${i ? '2' : '1'}つ目${c === rec.decs[K] ? '（あなたの手）' : c >= 0 && sbIm(rec).sugs[K] >= 0 && sameChoice(c, sbIm(rec).sugs[K], kd) ? '（ミオの手）' : ''}`));
      if (uni.length) {
        const r = el('div', 'askpick'); uni.forEach((v) => { const b = el('button', 'pickt' + (cur && same(v.t, cur.t) ? ' on' : '')); b.type = 'button'; b.appendChild(tileEl(v.t, 'sm')); b.addEventListener('click', () => { const f = fl(c), x = T.find((y) => same(y.t, v.t) && y.riichi) || v; e[i] = x.riichi && f > 0 && hai >= 0 ? f * 1000 + x.t : x.t; egaku(); }); r.appendChild(b); });
        box.appendChild(r);
      }
      const s = el('div', 'sbc'), chip = (n, v) => { const b = el('button', 'sbi' + (c === v ? ' on' : ''), n); b.type = 'button'; b.setAttribute('aria-pressed', String(c === v)); b.addEventListener('click', () => { e[i] = v; egaku(); }); s.appendChild(b); };
      if (cur && cur.riichi) { chip('リーチ', 1000 + hai); if (S.opts.openOk) chip('オープン', 2000 + hai); chip('この巡だけダマ', hai); }
      hoka.forEach((v) => chip(sbName(v, kd), v));
      if (s.children.length) box.appendChild(s);
      body.appendChild(box);
    });
  }, (ft) => {
    const ok = e[0] >= 0 && e[1] >= 0 && e[0] !== e[1] && !(kd === 1 && e.every((c) => c < 3000) && same(sbHai(e[0]), sbHai(e[1])) && fl(e[0]) === fl(e[1]));
    ft.appendChild(btn(ok ? '調べる' : '違う手を2つ選ぶ', 'primary big', () => {
      const ng = sbNg(e[0], e[1], kd); if (ng) { flash(ng, 4000); return; }
      const j = sbAdd(rec, K, e[0], e[1]), i = SB.L.indexOf(j);
      if (j.st === 'go') { SB.L.splice(i, 1); SB.L.unshift(j); }
      sbSave(); sbMiru(j); drawActions();
    }, !ok));
    ft.appendChild(btn('やめる', 'big', sbTojiru));
  });
  egaku();
}
