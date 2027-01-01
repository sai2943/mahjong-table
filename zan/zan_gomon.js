'use strict';
// ザンの「今日の五問」：答えが替わる境目の場面だけを、1回5問。対局の画面をそのまま使い、2つの釦で答える（zan_mondai.js の器の上で動く）。
// 場面は牌の番号のまま zan_gomon_data.js に入れてある。端末に書くのは GON_KEY の1つだけ。外へは送らない
const GON_KEY = 'tsuki.gomon.zan.v1', GON_ASA = 5, GON_AIDA = [1, 3, 7, 21];
const Gon = { D: window.ZAN_GOMON, v: null, ba: null };
const GON_IU = { P: 'ポン', S: 'スルー', R: 'リーチ', W: '1巡待つ', F: '崩す', T: '聴牌を取る', O: '押す', M: '守る' };
const GON_GO = { 1: '1着が要る日', 3: '3着は避けたい日' };
const KAN = ['', '一', '二', '三', '四', '五'];
const gonSakai = (s) => Gon.D.sakai.find((x) => x.s === s);
const gonBa = (id) => Gon.D.ba.find((x) => x.id === id);
// 1日の区切りは朝の5時。夜中に打って、数分後にまた同じ境目が出ないように
function gonHi() { const d = new Date(); d.setHours(d.getHours() - GON_ASA); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
function gonLoad() {
  let v = null; try { v = JSON.parse(localStorage.getItem(GON_KEY) || 'null'); } catch (e) { /* 読めない時は始めから */ }
  if (!v || typeof v !== 'object' || !v.s || typeof v.s !== 'object') v = { s: {}, now: null };
  // 境目ごとの控えは、形を確かめてから使う（欠けた所や知らない場面の番号は、無かった事にする）
  const s = {}; Object.keys(v.s).forEach((k) => { const r = v.s[k], su = (x) => (Number.isFinite(x) ? x : 0); if (r && typeof r === 'object') s[k] = { n: Math.min(Math.max(su(r.n), 0), GON_AIDA.length - 1), d: su(r.d), t: su(r.t), u: Array.isArray(r.u) ? r.u.filter((x) => typeof x === 'string') : [] }; }); v.s = s;
  if (v.now && !(Array.isArray(v.now.q) && Array.isArray(v.now.a) && v.now.q.length && v.now.a.length <= v.now.q.length && v.now.q.every(gonBa))) v.now = null;
  return v;
}
function gonSave(v) { try { localStorage.setItem(GON_KEY, JSON.stringify(v)); } catch (e) { /* 残せなくても解ける */ } }
const gonSei = (b, a) => b.k === a, gonMae = (k) => (k === 'P' || k === 'R' || k === 'T' || k === 'O' ? 1 : 0);
// 五つを選ぶ：もう一度の日が来た境目 → まだの境目 → 長く出ていない境目。境目ごとに、出した数の少ない側から、まだ出していない場面を1つ
// 間違えが続いて日が来た境目だけで五つ埋まる時も、まだ1度も出ていない境目があれば、1つは入れる
function gonErabu(v) {
  const hi = gonHi(), zen = Gon.D.sakai.map((x, i) => { const r = v.s[x.s]; return { s: x.s, i, o: !r ? 1 : r.d <= hi ? 0 : 2, d: !r ? 0 : r.d <= hi ? r.d : r.t || 0 }; }).sort((a, b) => a.o - b.o || a.d - b.d || a.i - b.i), z = zen.slice(0, 5), mada = zen.find((x) => x.o === 1);
  if (mada && !z.includes(mada)) z[4] = mada;
  const pick = (s, k) => {
    const u = (v.s[s] || { u: [] }).u, all = Gon.D.ba.filter((b) => b.s === s), n = (g) => u.filter((id) => (gonBa(id) || {}).k === g).length, gs = [...new Set(all.map((b) => b.k))];
    const g = k === undefined ? gs.map((x) => ({ x, n: n(x), z: Math.random() })).sort((a, b) => a.n - b.n || a.z - b.z)[0].x : gs.find((x) => gonMae(x) === k), last = u[u.length - 1];
    return all.filter((b) => b.k === g).map((b) => ({ id: b.id, n: u.filter((x) => x === b.id).length + (b.id === last ? .5 : 0), z: Math.random() })).sort((a, b) => a.n - b.n || a.z - b.z)[0].id;
  };
  const q = z.map((x) => pick(x.s)), m = q.map((id) => gonMae(gonBa(id).k));
  if (q.length > 1 && m.every((x) => x === m[0])) q[q.length - 1] = pick(z[z.length - 1].s, 1 - m[0]);      // 同じ向きの答えばかりにしない
  for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  return q;
}
// 答えを控える（1問ごと）：間違えたら次の日。日が来た所で当たれば 3日・7日・21日と空ける。日の前に当てても延ばさない
// 別のタブで進んだ分を消さないように、書く直前に読み直して、この境目の控えだけを替える
function gonTsukeru(b, a) {
  const me = Gon.v.now, i = me.a.length, v = gonLoad(), hi = gonHi(), onaji = v.now && v.now.q.join() === me.q.join() && v.now.t === me.t, sumi = onaji && v.now.a.length > i;
  me.a.push(a);
  if (!sumi) {   // 同じ五つの同じ問を、別のタブで先に答えていたら、控えは替えない
    const r = v.s[b.s] || (v.s[b.s] = { n: 0, d: 0, u: [] });
    if (!gonSei(b, a)) { r.n = 0; r.d = hi + 1; } else if (r.d <= hi) { r.n = Math.min(r.n + 1, GON_AIDA.length - 1); r.d = hi + GON_AIDA[r.n]; }
    r.t = Date.now(); r.u.push(b.id); if (r.u.length > 60) r.u.splice(0, r.u.length - 60);
    if (onaji || !v.now) v.now = { q: me.q, a: me.a.slice(), t: me.t };
    if (me.a.length === me.q.length) v.sumi = hi;
    gonSave(v);
  }
  Gon.v = Object.assign({}, v, { now: me });
}

// ---- 画面 ----
function gonCard() {
  const v = gonLoad(), tochu = v.now && v.now.a.length < v.now.q.length, b = monBtn('', 'gon', gonStart);
  b.append(el('b', '', '今日の五問'), el('span', 'gons', tochu ? `${KAN[v.now.a.length + 1]}問目から` : v.sumi === gonHi() ? '今日の分は済み。もう五つ解けます' : '鳴く、リーチ、追いかける。答えが替わる所だけ'), el('span', 'gong', tochu ? '続きから' : v.sumi === gonHi() ? 'もう五つ' : 'はじめる'));
  return b;
}
function gonStart() {
  Gon.v = gonLoad();
  if (!Gon.v.now || Gon.v.now.a.length >= Gon.v.now.q.length) { Gon.v.now = { q: gonErabu(Gon.v), a: [], t: Date.now() }; gonSave(Gon.v); }
  gonAsk();
}
function gonState(b) {
  const players = b.p.map((z, i) => { const n = 13 - 3 * z.m.length, h = i ? Array(n).fill(-1) : b.hd; return { riichi: !!z.r, dbl: false, open: false, menzen: z.m.every((m) => m[0] === 2), furiten: false, visible: !i, nHand: h.length, hand: h.slice(),
    melds: z.m.map((m) => ({ type: m[0], from: m[1], tiles: m[2].slice() })), pulled: z.n.slice(), river: z.k.slice(), rflag: z.f.slice(), tenpai: 0, nNorth: 0, nFlower: z.n.filter((t) => t >= 108).length }; });
  return { status: b.pt >= 0 ? 2 : 1, dealer: b.dl, honba: b.ho, kyotaku: b.ky, human: 0, left: b.le, dora: b.dr.slice(), ura: [], pkind: 0, ptile: b.pt, pfrom: b.pf, pdrawn: b.ts, pafter: 0, sugTile: -1, sugFlags: 0, sugKan: -1, sugPon: 0, rtype: 0, nwin: 0,
    winner: [-1, -1], loser: -1, nextDealer: 0, nextHonba: 0, kyAfter: 0, nagashi: 0, tezumari: 0, delta: [0, 0, 0], tenpai: [0, 0, 0], ev: 0, lastWho: b.lw !== undefined ? b.lw : b.pt >= 0 ? b.pf : 2, sugPull: -1, manual: false, pkan: false, decpos: 0, players, wins: [], cat: [],
    opts: b.pt >= 0 ? null : { shanten: 9, any: 1, openOk: false, dora: 0, ankan: [], kakan: [], tiles: b.hd.map((t) => ({ t, can: true, riichi: false, open: false, orule: 0, ohan: 0, oyh: 0, shanten: 9, uke: 0, pm: 0, pt: 0, waits: 0, oonly: false })) },
    ten: { pts: b.po.slice(), kyoku: `${b.kyo < 3 ? '東' : '南'}${b.kyo % 3 + 1}局`, kiya: b.ki } };
}
// 縦の画面の河：卓は19枚目から3列目に詰める。五問の間だけは6枚で折り、4列目を足す（横の画面は、卓の作りのままで6枚で折れている）
let gonKawa = null;
function gonKawa6(id, i, side) {
  gonKawa(id, i, side);
  const box = $(id), t = (Mon.page === 'gask' || Mon.page === 'gans') && !isLand() && side !== 'me' ? box.querySelector('.rcol.tight') : null;
  box.classList.toggle('yon', !!t);
  if (!t) return;
  const n = t.cloneNode(false), c = [...t.children].slice(6);
  [t, n].forEach((x) => { x.classList.remove('tight', 'rdecl'); x.style.removeProperty('--n'); });
  n.append(...c); box.append(n);
}
function gonAsk() {
  if (!gonKawa) { gonKawa = drawRiver; drawRiver = gonKawa6; }   // 五問を開いた時に1度だけ（zan_mondai.js の drawHand と同じ替え方）
  $('mio').classList.remove('on');
  const i = Gon.v.now.a.length, b = Gon.ba = gonBa(Gon.v.now.q[i]);
  Mon.page = 'gask'; $('monp').classList.remove('on'); document.querySelector('.app').inert = false;
  const a = $('monans'); if (a) a.remove();
  sel = -1; mode = null; myDrawn = b.ts; handSig = ''; G.handNo = 100 + i; S = gonState(b);
  relayout(); draw(); monMatsu();
}
// 2つの釦の並びはいつも同じ
function gonInfo() {
  if (Mon.page !== 'gask' && Mon.page !== 'gans') return;
  const box = $('info'), b = Gon.ba, R = $('actr'); box.replaceChildren(); R.replaceChildren(); $('actl').replaceChildren();
  if (Mon.page === 'gans') return;
  const x = gonSakai(b.s);
  // 狙いのある問は、何問目かの所に、その日の狙いを出す
  box.append(b.go ? el('p', 'monq gonnerai', GON_GO[b.go]) : el('p', 'monq', `${KAN[Gon.v.now.a.length + 1]}問目`), el('p', 'mont', x.toi.replace('◯', tileLabel(b.pt >= 0 ? b.pt : b.cut)).replace('△', b.pf === 1 ? '下家' : '上家')));
  x.k.forEach((k, i) => R.append(btn(k === 'T' ? '取る' : GON_IU[k], (i ? 'pass' : 'call') + ' gonb', () => gonKotae(k))));
  // 文字を大きくしている時は「1巡」と「待つ」の間で折る。釦が2段になって河に重ならないように
  R.querySelectorAll('.gonb').forEach((n) => { if (n.textContent === GON_IU.W) n.replaceChildren(el('span', '', '1巡'), el('span', '', '待つ')); });
}
// 手牌は押せない。問の間は、聴牌に取る時に切る牌を枠で示す。答えの後は、実際に切る牌
function gonHand() {
  if (Mon.page !== 'gask' && Mon.page !== 'gans') return;
  const b = Gon.ba, ato = Mon.page === 'gans', t = ato && b.an >= 0 ? b.an : b.cut;
  document.querySelectorAll('#hand .tilebtn').forEach((x) => { x.disabled = true; if (t >= 0 && +x.querySelector('.t').hai === t) x.classList.add(ato ? 'monok' : 'gontoi'); });
}
function gonKotae(k) {
  if (Mon.page !== 'gask') return;
  Mon.page = 'gans'; gonTsukeru(Gon.ba, k); monMatsu();
  const b = Gon.ba, x = gonSakai(b.s), ok = gonSei(b, k), n = Gon.v.now;
  draw();
  const a = el('div'); a.id = 'monans'; a.className = (ok ? 'ok' : 'ng') + (b.go ? ' gonn' : ''); a.setAttribute('role', 'status');
  const top = el('div', 'mona1'), tx = el('div', 'mona2');
  top.append(el('b', 'monr', ok ? '正解' : `選んだのは ${GON_IU[k]}`), el('strong', '', `${ok ? '' : '答えは '}${b.an < 0 ? GON_IU[b.k] : `${tileLabel(b.an)}を切って${b.k === 'F' ? '崩す' : '守る'}`}`));
  const m = el('p', 'gonm'); m.append(el('i', '', '見る所'), x.mi); if (b.go) top.firstChild.after(el('span', 'gonnerai', GON_GO[b.go])); tx.append(top, m, el('p', '', b.wa));
  const ba = monBtn('場を見る', 'sub', () => { const on = a.classList.toggle('tatamu'); setText(ba, on ? '答えに戻る' : '場を見る'); ba.setAttribute('aria-expanded', String(!on)); monFit(); monMatsu(); });
  ba.setAttribute('aria-expanded', 'true');
  const bs = el('div', 'monbs'), last = n.a.length >= n.q.length;
  bs.append(monBtn(last ? '五つを見る' : '次へ', 'main', () => { if (Mon.page !== 'gans') return; if (last) gonEnd(); else gonAsk(); }), ba);
  a.append(tx, bs); $('table').appendChild(a); monFit();
}
const gonSho = (b) => (typeof kyoDoko === 'function' && b.se ? kyoDoko(b.se) : -1);   // 場面ごとの節の名前（'7-3' など）から、章の位置。無い時は釦を出さない
function gonEnd() {
  Mon.page = 'gend'; const n = Gon.v.now, p = monPage('gone', '今日の五問の終わり'), h = el('div', 'monh'), g = el('div', 'gonl');
  const miss = n.q.filter((id, i) => !gonSei(gonBa(id), n.a[i])).length;
  h.append(el('h2', '', miss ? '迷った境目' : '五つとも正解'), monBtn('ザンの教本へ', 'main', monList));
  n.q.forEach((id, i) => {
    const b = gonBa(id), x = gonSakai(b.s), ok = gonSei(b, n.a[i]), r = el('div', 'gonr ' + (ok ? 'ok' : 'ng')), w = el('div'), s = gonSho(b);
    w.append(el('b', '', x.na), el('p', '', x.mi)); r.append(el('i', '', ok ? '正解' : '迷い'), w);
    if (!ok && s >= 0) r.append(monBtn('教本で読む', 'sub', () => kyoOpen(s, b.se))); g.append(r);
  });
  p.append(h, g, el('p', 'monnote', `${miss ? '迷った境目は、明日また別の場面で出ます。' : ''}${Gon.D.kotowari}`));
}
if (MON_ON) { const mi = monInfo, mh = monHand; monInfo = () => { mi(); gonInfo(); }; monHand = () => { mh(); gonHand(); }; }
