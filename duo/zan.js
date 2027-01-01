
'use strict';
const ZAN_MODE_KEY = 'tsuki.mode', ZAN_TRY_KEY = 'tsuki.zan.try';
const ZAN_HOME = window.ZAN_SITE || '';
const ZANMODE = (() => { try { return (!!ZAN_HOME || sessionStorage.getItem(ZAN_MODE_KEY) === 'zan') && !window.PSET_ONLY && !!window.HALVES; } catch (e) { return false; } })();
if (ZAN_HOME && !ZANMODE) { location.replace(ZAN_HOME); throw new Error('DUO を始められない'); }
const ZAN_KYOKU = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'];
const ZAN_VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
let zanNdBytes = null, zanNdWait = null;
function zanNedanPut(e) { if (!zanNdBytes || !e.api_nedan_open) return false; new Uint8Array(e.memory.buffer, e.api_nedan_buf(), zanNdBytes.length).set(zanNdBytes); return e.api_nedan_open(zanNdBytes.length) === 1; }
function zanNedan() {
  if (zanNdBytes) return Promise.resolve(zanNedanPut(ex));
  return zanNdWait || (zanNdWait = new Promise((res) => { const s = document.createElement('script'); s.src = 'zan_nedan.js' + (ZAN_VER ? '?' + ZAN_VER : '');
    s.onload = () => { try { zanNdBytes = Uint8Array.from(atob(window.ZAN_NEDAN), (c) => c.charCodeAt(0)); window.ZAN_NEDAN = ''; } catch (e) { zanNdBytes = null; } zanNdWait = null; s.remove(); res(!!zanNdBytes && zanNedanPut(ex)); };
    s.onerror = () => { zanNdWait = null; s.remove(); res(false); }; document.head.appendChild(s); }));
}
let ZH = null;
let zanCond = null;
let zanEnd = null;
let zanYes = false;
let zanLast = false, zanLastAt = 0;
if (ZANMODE) document.documentElement.classList.add('zan');
if (ZANMODE) {
  const P = Storage.prototype, set = P.setItem, del = P.removeItem, ok = (o, k) => o !== window.localStorage || /^tsuki\./.test(k) || k === 'rocket5.orient.v1';
  P.setItem = function (k, v) { if (ok(this, k)) set.call(this, k, v); };
  P.removeItem = function (k) { if (ok(this, k)) del.call(this, k); };
}
function zanTry() { try { return localStorage.getItem(ZAN_TRY_KEY) === '1'; } catch (e) { return false; } }
function zanGo(on, e) { zanOsu(on ? e : null); if (ZAN_HOME) { if (on) location.reload(); else location.href = ZAN_HOME; return; } try { if (on) sessionStorage.setItem(ZAN_MODE_KEY, 'zan'); else sessionStorage.removeItem(ZAN_MODE_KEY); } catch (e) { return; } location.reload(); }
function zanArt() {
  const walk = (rs) => { for (const r of rs) { if (r.style && r.style.backgroundImage.includes('pai_zu.webp')) r.style.backgroundImage = r.style.backgroundImage.replace('pai_zu.webp', 'pai_zu_zan.webp'); if (r.cssRules && r.cssRules.length) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) {   } }
}
if (ZANMODE) zanArt();
const zanKind = (t) => (t < 108 ? t >> 2 : 27);
// 並べる順。通常の日だけは「duo-bbbg」（half.js のルールの名前）。kaku＝暖簾の絵、kake＝暖簾に書く短い説明、yomi＝下の説明の頁に足す文
const DUO_HI = {
  'duo-bbbg': { na: '通常', usagi: ['black', 'black', 'black', 'gold'], midori: false, ym: 'ロン10枚・ツモ5枚ずつ', bun: '白ぽっち1枚、緑ぽっちと虹のウサギは無し。ウサギは黒3枚と金1枚。役満の祝儀はロン10枚、ツモ5枚ずつ。', kaku: 'n', kake: ['緑ぽっちなし', '黒ウサギ3枚', '金ウサギ1枚', '白ぽっち1枚'] },
  'duo-g': { na: '緑ぽっちの日', usagi: ['black', 'black', 'black', 'gold'], midori: true, ym: 'ロン10枚・ツモ5枚ずつ', bun: '白ぽっち1枚と緑ぽっち1枚。ウサギは黒3枚と金1枚。役満の祝儀はロン10枚、ツモ5枚ずつ。', kaku: 'g', kake: ['緑ぽっち1枚', '祝儀2枚', 'リーチ後ツモは', 'オールマイティ'], yomi: '緑ぽっちは、普通の白として使っても祝儀2枚。リーチの後にツモれば、どの待ちでもアガれて、祝儀は同じ2枚です。' },
  duo: { na: '虹の日', usagi: ['black', 'black', 'gold', 'rainbow'], midori: false, ym: 'ロン10枚・ツモ5枚ずつ', bun: '白ぽっち1枚、緑ぽっちは無し。ウサギは黒2枚・金1枚・虹1枚。役満の祝儀はロン10枚、ツモ5枚ずつ。', kaku: 'r', kake: ['虹のウサギを', '抜くとドラ2', '祝儀3枚'], yomi: '虹のウサギは、抜くとドラ2で、祝儀3枚。' },
  'duo-25': { na: 'お正月', usagi: ['black', 'black', 'gold', 'rainbow'], midori: false, ym: 'ロン25枚・ツモ25枚ずつ', bun: '牌は虹の日と同じ。役満の祝儀だけ、ロンもツモも25枚ずつ。お正月（1月3日）の決まり。', kaku: 's', kake: ['虹の日が基本', '役満祝儀だけ', 'ロン25枚', 'ツモ25枚ずつ'] } };
const DUO_HI_KEY = 'tsuki.duo.hi', DUO_AITE = 151, DUO_MAI = 2;
let duoHi = 'duo-g', duoMae = '';   // duoMae＝前に選んだ日（まだ無ければ空）
try { const v = localStorage.getItem(DUO_HI_KEY); if (DUO_HI[v]) duoHi = duoMae = v; } catch (e) {   }
const duoNow = () => DUO_HI[duoHi];
function duoModelPut(e) {
  if (!window.DUO_MODEL || !e.api_ld_open) return false;
  const b = Uint8Array.from(atob(window.DUO_MODEL), (c) => c.charCodeAt(0));
  new Uint8Array(e.memory.buffer, e.api_ld_buf(), b.length).set(b);
  return e.api_ld_open(b.length) === 1;
}
const DUO_AO = { 2: 'p3b', 6: 'p7b', 11: 's3b', 15: 's7b' };
function zanName(t) {
  if (t >= 108) return 'rabbit_' + duoNow().usagi[t - 108];
  const k = t >> 2, c = t & 3;
  if (k === 4 || k === 13) return c < 2 ? null : (k === 4 ? 'p5' : 's5') + (c === 2 ? 'r' : 'g');
  if (k === 24) return c === 3 ? 'pocchi' : c === 2 && duoNow().midori ? 'midori' : 'haku';
  return k === 23 ? 'north_gold' : c === 3 && DUO_AO[k] ? DUO_AO[k] : null;
}
const DUO_LABEL = { p5r: '赤5筒', p5g: '金5筒', s5r: '赤5索', s5g: '金5索', p3b: '青3筒', p7b: '青7筒', s3b: '青3索', s7b: '青7索', midori: '緑ぽっち', north_gold: '北', rabbit_black: '黒のウサギ', rabbit_gold: '金のウサギ', rabbit_rainbow: '虹のウサギ' };
const zanLabel = (t) => DUO_LABEL[zanName(t)] || null;
const zanYobi = (t) => ({ black: '黒', gold: '金', rainbow: '虹' })[duoNow().usagi[t - 108]] + 'ウサギ';   // 抜いた時の呼び名
const ZAN_DOUKOU = true;
const ZAN_ZENKAI = true;   // オープンリーチは、ザンと同じに手牌を全部見せる
const ZAN_CCAT = ['一発', '色の牌', '白ぽっち', '裏ドラ', '役満', '飛び賞'];
const ZAN_HAN = { 'リーチ': 1, 'ダブルリーチ': 2, 'オープンリーチ': 1, '一発': 1, 'ツモ': 1, '平和': 1, '一盃口': 1, 'タンヤオ': 1, '海底・河底': 1, '嶺上開花': 1, '槍槓': 1, '七対子': 2, '4枚使いの七対子': 1, '対々和': 2, '三暗刻': 2,
  '三色同刻': 2, '三槓子': 2, '小三元': 2, '混老頭': 2, '一気通貫': [1, 2], '三連刻': 2, '三風': 2, '二盃口': 3, '混一色': [2, 3], 'チャンタ': [1, 2], '清一色': [5, 6], '純チャン': [2, 3], '小車輪': 6 };
const ZAN_YAKUMAN = new Set(['国士無双', '四暗刻', '九蓮宝燈', '大三元', '字一色', '緑一色', '清老頭', '小四喜', '大四喜', '四槓子', '天和', '地和', '人和', '大車輪', '萬子の混一色', '四連刻', 'ウサギ4枚', '七対子（4枚使い2組）']);
const zanIsYm = (w) => w.rank >= 5 && w.yaku.some((n) => ZAN_YAKUMAN.has(n));
function zanYakuhai(w, h, c) {
  const n = new Array(28).fill(0); h.hand.forEach((t) => n[zanKind(t)]++); h.melds.forEach((m) => m.tiles.forEach((t) => n[zanKind(t)]++)); n[w.almighty ? w.det.almKind : zanKind(w.tile)]++;
  const ba = c.ky >= 3 ? 21 : 20, ji = 20 + (w.who - c.d + 3) % 3;
  return ['東', '南', '西', '北', '白', '發', '中'].map((name, i) => ({ name, han: n[20 + i] < 3 ? 0 : i >= 3 ? 1 : (20 + i === ba) + (20 + i === ji) })).filter((y) => y.han);
}
function zanYaku(w, h, c) {
  if (zanIsYm(w)) return w.yaku.filter((n) => ZAN_YAKUMAN.has(n)).map((name) => ({ name, han: null }));
  const v = w.yaku.map((name) => ({ name, han: Array.isArray(ZAN_HAN[name]) ? ZAN_HAN[name][w.menzen ? 1 : 0] : ZAN_HAN[name] || 0 }));
  const rest = w.yakuHan - v.reduce((a, y) => a + y.han, 0), p = v.find((y) => y.name === '役牌');
  if (p && rest > 0) p.han = rest;
  const ys = p && h ? zanYakuhai(w, h, c) : [];
  if (p && ys.reduce((a, y) => a + y.han, 0) === p.han) v.splice(v.indexOf(p), 1, ...ys.map((y) => ({ name: '役牌 ' + y.name, han: y.han })));
  const ok = v.reduce((a, y) => a + y.han, 0) === w.yakuHan && v.every((y) => y.han > 0 || y.name === '4枚使いの七対子');
  return ok ? v : v.map((y) => ({ name: y.name, han: null }));
}
const three9 = Array.from({ length: 27 }, (_, k) => k);
// ドラの内訳と祝儀の色：赤5・金5・青3・青7は1翻ずつ、抜いたウサギは黒1・金1・虹2。祝儀は赤1・金2・虹3・緑2
function duoIro(w, h) {
  const n = {}, up = (k) => { n[k] = (n[k] || 0) + 1; };
  h.hand.concat(h.melds.flatMap((m) => m.tiles), [w.tile]).forEach((t) => { const a = zanName(t); if (/^[ps]5r$/.test(a)) up('aka'); else if (/^[ps]5g$/.test(a)) up('kin'); else if (/^[ps][37]b$/.test(a)) up('ao'); else if (a === 'midori') up('midori'); });
  h.pulled.forEach((t) => { if (t >= 108) up(duoNow().usagi[t - 108]); });
  const g = (k) => n[k] || 0;
  return { aka: g('aka'), kin: g('kin'), ao: g('ao'), usagi: g('black') + g('gold') + 2 * g('rainbow'), mai: g('aka') + 2 * (g('kin') + g('gold') + g('midori')) + 3 * g('rainbow'),
    iro: [['赤', g('aka')], ['金', g('kin') + g('gold')], ['虹', g('rainbow')], ['緑', g('midori')]].filter((x) => x[1]) };
}
function zanKyoku(s, x, c, names, kiya) {
  const three = [0, 1, 2], wins = (s.nagashi ? [] : s.wins.filter((w) => !s.tezumari || w.who !== s.tezWho)).map((w) => {
    const p = s.players[w.who], hand = p.hand.filter((t) => t !== w.tile), h = { hand, melds: p.melds, pulled: p.pulled }, q = duoIro(w, h), ura = w.ura, wi = s.wins.indexOf(w), kan = x[40 + 2 * wi], pao = [x[19 + wi], x[39 + 2 * wi]].filter((i) => i >= 0 && i !== kan);   // kan＝大明槓をさせた人（そのまま嶺上開花の時だけ）、pao＝役満を確定させた人（kan と同じ人は除く）
    return { hand: hand.slice(), melds: p.melds.map((m) => ({ type: m.type, from: m.from, tiles: m.tiles.slice() })), hana: p.pulled.slice(), seki: w.who, tsumo: !!w.tsumo, from: w.tsumo ? -1 : w.det.from, hai: w.tile, han: w.han, fu: null, rank: RANK_JA[w.rank] || '', ten: w.chips, yakuman: zanIsYm(w) ? Math.max(1, w.det.mult) : 0, yaku: zanYaku(w, h, c),
      sekinin: pao.length ? pao[0] : kan, sekinin2: pao.length > 1 ? pao[1] : -1, kan, zengaku: kan >= 0 && !pao.length, harau: three.map((i) => w.det.paid[i][0]),   // 責任払い。zengaku＝大明槓をさせた人が1人で全部。harau＝席ごとに払う点（本場も）
      iro: q.iro, iroMai: q.mai, dora: { omote: w.dora - q.aka - q.kin - q.ao - q.usagi - ura, aka: q.aka, kin: q.kin, ao: q.ao, hana: q.usagi, ura, kei: w.dora }, riichi: !!w.riichi, open: !!w.open, ippatsu: !!w.ippatsu, menzen: !!w.menzen, pocchi: !!w.almighty, pocchiKind: w.almighty ? w.det.almKind : -1, kyotaku: w.det.kyotaku, saki: s.wins[0] === w };
  });
  return { v: 1, name: ZAN_KYOKU[c.ky], ky: c.ky, honba: c.h, kyotaku: c.k, oya: c.d, kiya: kiya | 0, seki: names || null, jibun: s.human,
    tez: s.tezumari ? s.tezWho : -1, shurui: s.tezumari ? '手詰まり' : s.nagashi ? '流し役満' : !wins.length ? '流局' : wins.length > 1 ? 'ダブロン' : wins[0].tsumo ? 'ツモ' : 'ロン',
    wins, nagashi: s.nagashi ? s.winner[0] : -1, nagare: s.nagashi ? { ten: s.cat[s.winner[0]][0], kyotaku: s.wins[0].det.kyotaku, riichi: s.players[s.winner[0]].riichi } : null, houju: s.loser, tenpai: s.tenpai.map((q) => !!q), machi: s.players.map((p, i) => (s.tenpai[i] ? three9.filter((k) => (p.tenpai >>> k) & 1) : [])),
    te: !s.nagashi && !s.tezumari && !wins.length ? s.players.map((p, i) => (s.tenpai[i] ? { hand: p.hand.slice(), melds: p.melds.map((m) => ({ type: m.type, from: m.from, tiles: m.tiles.slice() })) } : null)) : null,   // 流局：聴牌の人だけ、手を開く
    dora: s.dora.slice(), ura: s.ura.slice(),
    mae: c.pts.slice(), ugoki: s.delta.slice(), ato: three.map((i) => c.pts[i] + s.delta[i]), kyotakuAto: s.kyAfter,
    chip: three.map((i) => x[12 + i]), chipUchi: three.map((i) => ZAN_CCAT.map((name, k) => ({ name, n: x[21 + i * 6 + k] })).filter((q) => q.n)), tobi: three.map((i) => !!x[15 + i]), renchan: !!x[18] };
}
function zanHan(half, names) {
  const e = half.end, three = [0, 1, 2], juni = three.map((i) => e.rank.indexOf(i)), z = half.hands[half.hands.length - 1];
  const mae = three.map((i) => z.pts[i] + z.delta[i]);
  return { v: 1, hi: DUO_HI[half.rule] ? DUO_HI[half.rule].na : '', mai: DUO_MAI, seki: names || null, jibun: half.hs, kiya: half.kiya, riyu: e.why, juni, chakujun: e.rank.map((r) => r + 1), ten: e.pts.slice(), tenMae: mae, score: e.score.slice(), chip: e.chip.slice(), shushi: three.map((i) => e.score[i] + DUO_MAI * e.chip[i]),
    kyoku: half.hands.map((h) => ({ name: ZAN_KYOKU[h.ky], honba: h.h, oya: h.d, ugoki: h.delta.slice(), chip: h.chip.slice(), mae: h.pts.slice() })) };
}
const zanNames = () => [0, 1, 2].map((i) => seatName(i));
function zanBoot() {
  REC_OFF = true;
  let set = null;
  try { set = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) {   }
  Object.assign(G, { speed: set && Number.isFinite(set.speed) ? set.speed : 400, hint: false, oadv: false, decl: false, pol: [DUO_AITE, DUO_AITE, DUO_AITE], polv: DUO_AITE, human: 0, sid: 'duo', swk: false });
  ZH = window.HALVES.create({ ex: new Proxy({}, { get: (_, k) => ex[k] }), store: localStorage, ver: ENGINE_VER, now: () => new Date().toISOString(), rand: () => crypto.getRandomValues(new Uint32Array(1))[0],
    canWrite: () => WRITER, db: () => null, owner: () => '', furui: zanFurui });
  LOADED = true; swIn = true;
  const aru = ZH.load(); if ((!aru || !ZH.readOk()) && zanTomeru(duoErabu)) { /* 打っても残らない：止めた */ } else if (!aru) duoErabu(); else zanLoad(true);
  zanMamori();
  if (!ZH.readOk() && !document.getElementById('zanfail')) flash('この端末の DUO の記録を読めませんでした。いまから打つ半荘は、記録に残りません', 8000);
  else if (ZH.live() && !document.getElementById('zanfail')) zanYoketa(!ZH.nokoranai() && ZH.kaketa());   // これから始める時は、始めて保存できたかを見てから（zanBegin）
  GAME_READY = true;
  const koe = (n) => { if (n && (playing || !S || document.getElementById('kubaru'))) setTimeout(koe, 300, n - 1); else if (window.EN) EN.yomu(); }; setTimeout(koe, 1200, 30);   // 掛け声の絵を先に読む（最初の一声から1枚の絵で出す）。卓の支度と配る動きの邪魔をしないように、最初の番が来てから。長くても約10秒まで
}
// この卓を開いている間に、ほかの画面で、同じ半荘が先まで進んでいた：この卓からは何も書かず、待ち席へ戻る
function zanFurui() { flash('ほかの画面で記録が替わりました。いまの記録はそのまま残して、待ち席へ戻ります', 6000); setTimeout(() => zanGo(false), 3000); }
if (ZANMODE) window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });   // 「戻る」で前の画面のまま出た時は、記録を読み直す
function zanMamori() {
  let o = null;
  try { o = JSON.parse(sessionStorage.getItem(ZAN_OSU_KEY) || 'null'); sessionStorage.removeItem(ZAN_OSU_KEY); } catch (e) {   }
  if (!Array.isArray(o) || !(Date.now() - o[2] < 30000)) return;
  const start = () => { renStart({ clientX: o[0], clientY: o[1] }); tableAt += 500; renLast = tableAt; };
  let last = performance.now(), oshi = -1e9, end = false, saigo = last + REN_MAX;
  const kagiru = () => { tableAt = Math.min(tableAt, saigo); renEnd = Math.min(renEnd, saigo); };
  const susumu = () => { const now = performance.now(), g = now - last; if (g > 300 && last < tableAt) { tableAt += g; renEnd += renEnd ? g : 0; renLast += g; } last = now; kagiru(); };
  const osu = (e) => {
    susumu(); if (e.timeStamp - oshi <= REN_MA) renLast = Math.max(renLast, last - 600); oshi = e.timeStamp;
    if (e.timeStamp < tableAt && last >= tableAt && last < renEnd) tableAt = last + 50;
    renda(e); kagiru();
  };
  const koma = () => { susumu(); if (last < tableAt + 600) requestAnimationFrame(koma); else if (!end) { end = true; window.removeEventListener('pointerdown', osu, true); } };
  start(); window.addEventListener('pointerdown', osu, true);
  requestAnimationFrame(() => requestAnimationFrame(() => { last = performance.now(); saigo = last + REN_MAX; start(); koma(); }));
}
// ラストゲーム：この半荘が終わったら、次の半荘へ進まずに終える。印は打ちかけの控えにだけ持つ（終わった半荘の記録には入れない）
function zanLastSet(on) { const l = ZH && ZH.live(); if (!l) return; zanLast = !!on; if (on) l.last = 1; else delete l.last; zanSave(); }
function zanLastTap() {
  const z = document.querySelector('.zg'), b = z && z.querySelector('[data-id="last"]'); if (z) delete z.dataset.osu;
  const mae = zanLastAt; zanLastAt = performance.now();
  if (!b || zanLastAt - mae < 700) return;   // 続けて押しても、1回だけ替わる
  zanLastSet(!zanLast);
  b.classList.toggle('on', zanLast);
  flash(zanLast ? 'この半荘が終わったら、対局を終わります' : 'ラストゲームを取り消しました', 1800);
}
function duoSet(r) { if (!DUO_HI[r]) return; duoHi = r; }
// 日を選ぶ画面。形は hierabi.css、大きさは hierabi.js の HIE.awase
function duoErabu() {
  const mukashi = document.getElementById('duohi'); if (mukashi) { HIE.yame(); mukashi.remove(); }
  const box = el('div'), hako = el('div', 'hi-e'), at = performance.now(); let mae = at, ok = false, osu = null; box.id = 'duohi';
  try { osu = JSON.parse(sessionStorage.getItem(ZAN_OSU_KEY) || 'null'); } catch (e) { /* 押した所が分からない時は、場所を見ない */ } if (!Array.isArray(osu) || Date.now() - osu[2] > 30000) osu = null;
  box.addEventListener('pointerdown', (e) => { const onaji = osu && Math.hypot(e.clientX - osu[0], e.clientY - osu[1]) <= 48; ok = e.timeStamp - mae > (onaji ? 900 : 500) || e.timeStamp - at > 4000; mae = e.timeStamp; }, true);      // ロビーの「打つ」の連打で、日が決まらないように
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'DUO の日を選ぶ');
  const kami = el('header'), nagare = el('div', 'hi-flow'), row = el('section', 'hi-view'), op = (cls, t, go) => { const b = el('button', `dhl hi-op ${cls}`, t); b.type = 'button'; b.addEventListener('click', (e) => { if (e.detail && !ok) return; go(); }); return b; };
  kami.append(el('h1', 'dht', 'どの DUO で打ちますか'), el('i'));
  if (sbKazu()) kami.append(op('hi-review', `迷った場面 ${sbKazu()}`, () => sbIchiran()));
  kami.append(op('hi-home', '‹ 待ち席', () => zanGo(false)));
  Object.keys(DUO_HI).forEach((r, i) => {
    const d = DUO_HI[r], b = el('button', `dhb hi-day n${i}${r === duoMae ? ' mae saved' : ''}`), art = el('span', 'hi-art'), nu = el('span', 'hi-tknu'), u = el('span', 'dhu'), na = el('strong', 'hi-name'), info = el('span', 'hi-info'); b.type = 'button'; b.dataset.hi = r;
    b.setAttribute('aria-label', `${d.na}。${d.bun}${d.yomi || ''}`); b.setAttribute('aria-pressed', String(r === duoMae));
    const e = el('img', 'hi-curtain'); e.alt = ''; e.draggable = false; e.src = `noren_${d.kaku}.svg`; art.append(e, el('span', 'hi-past', '前回'));
    const tail = d.na.match(/^(緑ぽっち)(の日)$/); if (tail) na.append(el('span', '', tail[1]), el('span', '', tail[2])); else na.textContent = d.na;
    const moto = duoHi; duoHi = r; [108, 109, 110, 111].concat(d.midori ? [98, 99] : [99]).forEach((t) => u.appendChild(tileEl(t, ''))); duoHi = moto;
    d.kake.forEach((t, k) => info.append(el('span', `hi-word w${k}`, t)));
    nu.append(na, u, info); b.append(art, nu);
    b.addEventListener('click', (e) => { if ((e.detail && !ok) || box.dataset.osu) return; box.dataset.osu = '1'; duoSet(r); duoMae = r; try { localStorage.setItem(DUO_HI_KEY, r); } catch (x) {   } renStart(e); zanBegin(); HIE.yame(); box.remove(); if (S) { relayout(); draw(); } });
    row.append(b);
  });
  const kyo = el('div', 'hi-common'), shita = el('section', 'hi-rest'); kyo.append(el('span', '', 'お正月以外の役満祝儀'), el('strong', '', 'ロン10枚・ツモ5枚ずつ'));
  shita.append(el('h2', '', 'それぞれの決まり'));
  Object.values(DUO_HI).forEach((d) => { const a = el('article'); a.append(el('h3', '', d.na), el('p', '', d.bun + (d.yomi || ''))); shita.append(a); });
  shita.append(el('h2', '', 'どの日も同じ決まり'),
    el('p', '', '35000点持ちの東南戦。1着から順に +20・0・−20 と、1着に +15。祝儀1枚は2000点として足します。'),
    el('p', '', '虹の日とお正月の違いは、役満の祝儀だけ。'),
    el('p', '', '三元牌や風牌の最後の1つを鳴かせて大三元や大四喜にした人、4つめのカンをさせた人は、その役満の点と祝儀を払います。ほかの役満が重なっても、払うのは自分が決めさせた分だけです。ロンなら、放銃した人と半分ずつです。ほかの祝儀は、ふつうに払います。'),
    el('p', '', '半分にした祝儀の余りの1枚は、放銃した人が払います。お正月の25枚なら、放銃した人が13枚、責任者が12枚です。'),
    el('p', '', '大明槓をさせた人は、そのまま嶺上開花でアガられたら、1人で全部払います。ただし、大三元などを決めさせた人が別にいる時は、その役満の分だけ2人で半分ずつです。'));
  nagare.append(row, kyo, shita); hako.append(kami, nagare, el('span', 'hi-hint')); box.append(hako); document.body.appendChild(box); HIE.awase(box);
}
// 打っても残らない時は、黙って始めない。止めたら true。空きが少ないだけの時は、記録に残せる事もあるので、「このまま打つ」を押せば始める（1半荘ごとに聞く）。go＝その続き
let zanSono = false, zanYkSumi = false;
// 読めない記録をよけた知らせ。1回だけ。ok＝いまの半荘を本当に保存できた
function zanYoketa(ok) {
  const yk = ZH.yoketa(); if (!yk || zanYkSumi) return false; zanYkSumi = true;
  flash(`DUOの${yk.includes('A') ? 'これまでの記録' : '打ちかけの半荘'}を読めませんでした。いまから打つ半荘は、記録に${ok ? '残ります' : '残らない事があります'}`, 8000); return true;
}
const zanKakenai = (go) => zanDeguchi('このまま打つと、この端末に対局の記録が残らないことがあります。', '記録を残せない場合があります', go);
function zanTomeru(go) {
  const r = ZH.nokoranai(); if (!r || (r !== 'yomenai' && zanSono)) return false; closeSheet();
  if (r === 'aki') zanDeguchi('この端末の空きが少なく、打った半荘が残らない事があります。', '空きが少なくなっています', () => { zanSono = true; go(); });
  else if (r === 'kakenai') zanKakenai(() => { zanSono = true; go(); });
  else zanDeguchi('この端末の記録を読めず、打った半荘を残せません。記録は消していません。', 'DUO は、いま始められません'); return true;
}
function zanBegin() {
  if (zanTomeru(zanBegin)) return; const sono = zanSono; zanSono = false;
  zanEnd = null;
  ZH.begin({ rule: duoHi, hs: 0, kiya: crypto.getRandomValues(new Uint32Array(1))[0] % 3, pol: [DUO_AITE, DUO_AITE, DUO_AITE], mn: 2 });
  if (ZH.furui()) return;
  const go = () => { zanLoad(false); zanYoketa(ZH.kaketa() && !sono); };
  if (!ZH.kaketa() && !sono) { zanKakenai(() => { go(); if (S) { relayout(); draw(); } }); return; }   // 試し書きは通ったのに、本当の保存ができなかった：打つ前に知らせる
  go();
}
// 配牌の場面（haipai.js）に渡す物。卓・親の席・ドラ表示牌を、いまの局から出す（席の側：手前＝自分、右＝下家、奥＝空いた席、左＝上家）
//   山の分け方・表示牌と取る牌の場所は、haipai.js の KATACHI
function haipaiO(na, taku) { const oya = [0, 1, 3][(S.dealer - G.human + 3) % 3]; return { na, taku, oya, te: 12, dora: S.dora.slice(0, 2), zu: () => (PAI.img ? PAI.img[0] : null), masu: (t) => SPRITE.pos[tileName(t)] }; }
function zanLoad(resume) {
  document.getElementById('infobig')?.remove();
  closeSheet(); endSeq++; ending = false; miseYame(); skip = false; zanYes = false;
  const { half, cur } = ZH.live(), last = half.hands[half.hands.length - 1], ui = cur.ui || {};
  duoSet(half.rule);
  if (resume || !half.hands.length) zanLast = ZH.live().last === 1;
  if (!ZH.enter()) {
    if (resume && cur.decs.length && ui.e !== ENGINE_VER && ZH.haiRe()) {      // 新しい決まりでは出来ない手（食い替えなど）が入っていた：半荘は残し、この局だけ配り直す
      zanLoad(false); flash('月待が新しくなったので、打ちかけの局を続けられなくなりました。この局は取り消して、同じ局を配り直しました', 8000); return;
    }
    zanDeguchi('月待が新しくなったので、打ちかけの局の続きが合わなくなったようです。終わった局の記録は残ります。'); return;
  }
  if (resume && cur.decs.length && ui.bm !== undefined && ui.e !== ENGINE_VER && ui.bm !== zanBamen(readState()) && ZH.haiRe()) {
    zanLoad(false); flash('月待が新しくなったので、打ちかけの局の続きが前と変わりました。この局は取り消して、同じ局を配り直しました', 8000); return;
  }
  const n = cur.decs.length, fill = (a, v) => (Array.isArray(a) && a.length === n ? a.slice() : cur.decs.map(() => v));
  const x = new Int32Array(ex.memory.buffer, ex.api_extra(), 12);
  zanCond = last ? JSON.parse(JSON.stringify(last.next)) : { ky: 0, d: half.kiya, h: 0, k: 0, pts: Array.from(x.slice(9, 12)) };
  Object.assign(G, { human: half.hs, handNo: half.hands.length + 1, dealer: zanCond.d, honba: zanCond.h, kyotaku: zanCond.k, seed: cur.seed.slice(), decs: cur.decs.slice(), sugs: cur.sugs.slice(), turns: fill(ui.turns, 1), kinds: fill(ui.kinds, 1), adv: fill(ui.adv, 0),
    handMn: cur.mn, handPol: cur.pol.slice(), undo: 0, hinted: 0, oa: 0, hseen: false, inHand: true, hown: 'n', sid: half.id, hold: resume ? n : -1 });
  curStart = { d: G.dealer, h: G.honba, k: G.kyotaku, pol: cur.pol.slice(), mn: cur.mn };
  heroPolNow = cur.pol[G.human]; pastLoaded = false; PAST_REC = null;
  if (!resume && !G.swk) G.sw = swBase();   // 「和」「鳴」の切り替えは、局ごとに初めの形へ戻す（五等の startHand と同じ）
  sel = -1; mode = null; myDrawn = -1;
  document.querySelectorAll('.callout, .bubble').forEach((e) => e.remove());
  S = readState();
  if (!resume && !half.hands.length && window.KUBARU && G.speed > 0) { KUBARU.taku(zanCond.pts, () => settle(0, null)); if (window.ANNAI) ANNAI.hajime(200); return; }   // 半荘の1局目だけ、打つ画面のまま配ってから、最初の打牌へ
  settle(resume ? S.ev : 0, resume ? S : null);
  if (!resume && !half.hands.length && window.ANNAI) ANNAI.hajime(0);
}
// 盤面の印（五等の bamen と同じ）：エンジンの版が替わった時に、打ち直した先が同じ盤面かを確かめる
let zanBm, zanKake = false;   // zanKake＝打ちかけを残せていない事を、もう知らせた
function zanBamen(s) {
  let h = 2166136261;
  const t = JSON.stringify([s.status, s.decpos, s.dora, s.players.map((p) => [p.hand, p.melds, p.pulled, p.river, p.riichi, p.open])]);
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}
function zanSave() {
  const l = ZH && ZH.live();
  if (!l || !l.cur || String(l.cur.seed) !== String(G.seed)) return false;
  if (S && !rv && !playing) zanBm = zanBamen(S);
  const ok = ZH.sync(G.decs, G.sugs, { turns: G.turns, kinds: G.kinds, adv: G.adv, e: ENGINE_VER, bm: zanBm });
  if (!ok && WRITER && ZH.readOk() && !ZH.furui() && !zanKake) flash('この端末の空きが足りず、打ちかけの局を残せていません。閉じると、前に残せた所まで戻ります', 6000);
  zanKake = !ok;
  return ok;
}
function zanFail() {
  const now = Date.now(); let f = [];
  try { f = JSON.parse(sessionStorage.getItem('tsuki.duo.fail') || '[]').filter((t) => now - t < 60000); f.push(now); sessionStorage.setItem('tsuki.duo.fail', JSON.stringify(f)); } catch (e) { f = [now, now]; }
  if (f.length < 2) { flash('続けられない所があったので、卓を整え直します', 3000); setTimeout(() => location.reload(), 1200); return; }
  zanDeguchi('整え直しても、続けられませんでした。');
}
// 打ちかけの半荘をやめる。前に終わった半荘をまだ記録に書けていない時は、やめない（false）。打ちかけの控えに、その半荘も入っているため
const ZAN_YAMENAI = 'この端末の空きが足りず、前に終わった半荘を記録に書けていないので、やめられません。空きを作ってから、もう一度押してください';
const zanYame = () => ZH.abandon() || !ZH.live() || ZH.furui();
function zanDeguchi(why, tome, sono) {   // tome＝新しい半荘を始める前に止めた時の見出し（やめる半荘は無い）。sono＝「このまま打つ」の続き
  if (document.getElementById('zanfail')) return;
  const box = el('div', 'zanfail'), row = el('div', 'zfb'); box.id = 'zanfail'; box.setAttribute('role', 'alertdialog');
  box.append(el('b', '', tome || 'DUO の局を戻せませんでした'), el('p', '', why + (tome ? '' : '五等とザンの記録には関係ありません。')), row);
  const add = (t, go) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => go(b)); row.appendChild(b); };
  add('待ち席へ', () => zanGo(false));
  add('もう一度ためす', () => { try { sessionStorage.removeItem('tsuki.duo.fail'); } catch (e) {   } location.reload(); });
  if (sono) { let at = performance.now(); const b = el('button', '', 'このまま打つ'); b.type = 'button'; b.addEventListener('click', (e) => { const n = performance.now(), m = at; at = n; if (n - m < 700) return; renStart(e); box.remove(); sono(); }); row.appendChild(b); }   // 続けて押している指では、始めない（前の押しから0.7秒空くまで）
  if (!tome) add('この半荘をやめて始め直す', (b) => { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.osita = performance.now(); setText(b, 'もう一度押すと、やめます'); return; }
    const n = performance.now(), m = b.osita; b.osita = n; if (n - m < 700) return;
    if (ZH && ZH.live() && !zanYame()) { setText(box.querySelector('p'), ZAN_YAMENAI); b.dataset.armed = ''; setText(b, 'この半荘をやめて始め直す'); return; }
    if (ZH && ZH.furui()) { zanGo(false); return; }
    try { localStorage.removeItem(window.HALVES.KEY_LIVE); } catch (e) {   }
    try { sessionStorage.removeItem('tsuki.duo.fail'); } catch (e) {   } location.reload(); });
  document.body.appendChild(box);
}
function zanNext(yame) {
  if (zanEnd) { zanShowEnd(); return; }
  if (!S || S.status !== 0) return;
  if (ZH.askYame() && yame === undefined) { showResult(); return; }
  sbOsame();
  const maeKy = zanCond.ky, r = ZH.next(yame ? 1 : 0);
  if (!r) return;
  if (!r.saved) flash('この端末に記録を書けませんでした', 5000);
  if (r.over) { zanEnd = r.half; zanShowEnd(); } else { if (zanLast && r.saved) $('flash').classList.remove('on'); zanLoad(false); if (zanLast) zanLastSet(true); if (window.ANNAI && !document.getElementById('zanfail')) ANNAI.susumu(maeKy, zanCond.ky); }
}
// 卓の持ち点と着順。局が終わっても、点を動かして見せるまでは、終わる前の点のまま（アガリの声と同時に、先の点が分からないように）
let zanMita = '', zanMae = null;   // zanMita＝点を見せた局、zanMae＝{ k, d }：その局が終わる前の増減（リーチの供託だけ）
const zanKagi = () => [G.sid, G.handNo, G.seed.join('.')].join(':');
function zanMaeD(s) {
  const k = zanKagi(); if (zanMae && zanMae.k === k && zanMae.n === s.ev) return zanMae.d; let d = [0, 0, 0];
  try { for (let e = s.ev - 1; e > 0 && ex.api_view(e) === 9; e--) { const a = new Int32Array(ex.memory.buffer, ex.api_state(), ST.SIZE); if (a[ST.STATUS] !== 0) { d = [0, 1, 2].map((i) => a[ST.DELTA + i]); break; } } } finally { ex.api_refresh(); }
  zanMae = { k, n: s.ev, d }; return d;
}
const zanTenOf = (s) => { const d = s.status === 0 && !rv && zanMita !== zanKagi() ? zanMaeD(s) : s.delta; return [0, 1, 2].map((i) => zanCond.pts[i] + d[i]); };
function zanMise() { if (rv || !S || S.status !== 0) return; zanMita = zanKagi(); if (S.ten) S.ten.pts = zanTenOf(S); }   // 点を動かす画面を出した時に呼ぶ（zan_gamen.js）
function zanState(s) {
  s.manual = false; s.sugPull = -1;
  if (s.opts) { const a = new Int32Array(ex.memory.buffer, ex.api_state(), ST.SIZE); s.opts.tiles.forEach((v, j) => { v.oonly = a[ST.OPT + ST.O_TILE + j * ST.O_TSIZE + 1] === 16; }); }
  if (zanCond) s.ten = { pts: zanTenOf(s), kyoku: ZAN_KYOKU[zanCond.ky], kiya: sbKiya() >= 0 ? sbKiya() : ZH.live() ? ZH.live().half.kiya : zanEnd ? zanEnd.kiya : 0 };
  return s;
}
const zanX = () => Array.from(new Int32Array(ex.memory.buffer, ex.api_extra(), 21 + 18 + 4));
let zanDf = { key: '', list: [] };
function zanDiff() {
  if (!S || (S.status !== 0 && !rv) || !ZH || !ZH.live()) return [];
  const key = [G.sid, G.handNo, G.seed.join('.'), G.decs.join(',')].join('|');
  if (zanDf.key !== key) { const all = diffIdx(G.decs, G.sugs, G.kinds); let tv = []; try { tv = trivialOf(all, G.decs, G.sugs, G.kinds, S.dora); } catch (e) { engGuard(e); } zanDf = { key, list: all.filter((K) => !tv.includes(K)) }; }
  return zanDf.list;
}
function zanEvUnit(o) {
  for (const i of [1, 2, 3]) o[i] /= 50;
  o[4] /= 2500;
  for (const c of [6, 30]) for (const i of [8, 9, 10, 11, 12, 13, 14, 15, 23]) o[c + i] /= 50;
  o.push(...new Int32Array(ex.memory.buffer, ex.api_evjun(), 12));
}
function zanMark(e) {
  const c = new Int32Array(ex.memory.buffer, ex.api_evscene(), 7);
  e.zan = true; e.zanTasu = c[1] === 5 ? 0.2 : 0.15; e.zanMuki = !c[0];
}
function zanOsuTe() {
  const c = new Int32Array(ex.memory.buffer, ex.api_evscene(), 7);
  if (!c[0] || c[3] < 0 || c[4] < 0) return '';
  const pm = c[3] - c[4] >= 50 ? 1 : c[4] - c[3] >= 50 ? -1 : 0, sh = Math.sign(c[6] - c[5]);
  return pm && sh && pm !== sh ? '' : pm + sh > 0 ? 'a' : pm + sh < 0 ? 'b' : '';
}
const EV_OSU = 30000;
function zanOsihiki(K, t, n, seed) {
  const one = (a) => { const r = evCmpIf(K, a, EV_ORI, n, seed, []); return { n: r.o[0], sd: r.o[3] / 50, sq: r.o[4] / 2500, dr: r.o[0] ? (r.det[22] - r.det[46]) / r.o[0] : 0, err: r.err }; };
  const osu = one(EV_OSU + t), bot = one(t);
  return { osu, bot, err: osu.err || bot.err };
}
function zanOsihikiJudge(list, tasu) {
  const muki = (k) => {
    let n = 0, sd = 0, sq = 0, dr = 0; for (const x of list) { const e = x[k]; n += e.n; sd += e.sd; sq += e.sq; dr += e.dr * e.n; }
    if (n < 2) return 0;
    const m = sd / n, w = Math.sqrt(Math.max(0, sq / n - m * m) / (n - 1)) * evT(EV_Z, list.length);
    return Math.abs(m) - w >= 0.05 + 0.2 * Math.abs(dr / n) + tasu ? Math.sign(m) : 0;
  };
  const p = muki('osu'), b = muki('bot'); return p && p === b ? (p > 0 ? 'osu' : 'ori') : '';
}
const zanKaiOk = () => typeof KAI_ZAN !== 'undefined' && KAI_ZAN === true;
let zanFuri = false;
async function zanFurikaeri() {
  if (zanFuri || rv) return;
  zanFuri = true;
  const z = document.querySelector('.zg'); if (z) delete z.dataset.osu;
  const key = G.seed.join('.');
  try { if (!await zanNedan()) { flash('振り返りに使う表を読めませんでした。通信を確かめて、もう一度押してください', 6000); return; } } finally { zanFuri = false; }
  if (S && S.status === 0 && !rv && !zanEnd && G.seed.join('.') === key) openReview('live');
}
function zanSheet(cls) {
  const sh = $('sheet'), body = $('sheetbody');
  body.replaceChildren(); $('sheetfoot').replaceChildren();
  sh.classList.remove('res', 'one', 'two', 'w3', 'multi', 'pay', 'withart'); sh.classList.add('on'); sh.scrollTop = 0;
  sheetMamoru();
  const box = el('div', cls); body.appendChild(box); return box;
}
const zanTen = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2');
function zanShowResult() {
  const v = zanKyoku(S, zanX(), zanCond, zanNames(), ZH.live().half.kiya), ask = ZH.askYame();
  const act = ask ? [{ id: 'yameru', text: v.wins.length || v.nagashi >= 0 ? '和了やめで終わる' : 'テンパイやめで終わる', go: () => zanNext(1) }, { id: 'tsuzuku', text: '続ける', go: () => zanNext(0) }] : [{ id: 'tsugi', text: '次へ', go: () => zanNext(0) }];
  act.push({ id: 'last', text: 'ラストゲーム', on: zanLast, go: zanLastTap });
  act.push({ id: 'taku', text: '卓を見る', go: () => { closeSheet(); draw(); } });
  sbOsame(); const nd = sbMarks(sbLive()).length; if (G.decs.length) act.push({ id: 'furikaeri', text: nd ? `迷った場面 ${nd}` : SB_TOJI.includes(duoHi) ? '場面を見返す' : '場面を調べる', go: () => sbHirakuLive() });
  window.__zanKyoku = v;
  const box = zanSheet('zkyoku');
  if (typeof window.zanResult === 'function') { window.zanResult(box, v, act); return; }
  zanMise(); zanTable(box, `${v.name}${v.honba ? ' ' + v.honba + '本場' : ''}　${v.shurui}`, v.wins.map((w) => `${v.seki[w.seki]}：${w.yakuman ? w.rank : w.han + '翻 ' + w.rank} ${w.ten.toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2')}点　${w.yaku.map((y) => y.name + (y.han ? y.han : '')).join('・')}　ドラ${w.dora.kei}（表${w.dora.omote} 赤${w.dora.aka} 華${w.dora.hana} 裏${w.dora.ura}）`),
    ['', '点', '持ち点', 'チップ'], [0, 1, 2].map((i) => [v.seki[i], zanTen(v.ugoki[i]), v.ato[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), zanTen(v.chip[i])]), act);
}
function zanShowEnd() {
  const v = zanHan(zanEnd, zanNames()), act = [{ id: 'tsugi', text: '次の半荘', go: () => { closeSheet(); duoErabu(); } }, { id: 'lobby', text: '待ち席へ', go: () => zanGo(false) }];
  if (sbKazu()) act.push({ id: 'furikaeri', text: `迷った場面 ${sbKazu()}`, go: () => sbIchiran() });
  if (zanLast) act[1] = { id: 'owaru', text: '待ち席へ', go: () => zanGo(false) };
  window.__zanHan = v;
  const box = zanSheet('zowari');
  if (typeof window.zanOwari === 'function') { window.zanOwari(box, v, act); return; }
  zanTable(box, `半荘の終わり（${v.riyu}）`, [], ['', '持ち点', '終わりの枚数', 'チップ', '合計'], v.juni.map((i) => [`${v.chakujun[i]}着 ${v.seki[i]}`, v.ten[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), zanTen(v.score[i]), zanTen(v.chip[i]), zanTen(v.shushi[i])]), act);
}
function zanTable(box, title, lines, head, rows, act) {
  box.appendChild(el('h2', '', title)); lines.forEach((t) => box.appendChild(el('p', '', t)));
  const tb = document.createElement('table'), tr = (r, g) => { const e = document.createElement('tr'); r.forEach((c) => { const d = document.createElement(g); d.textContent = c; e.appendChild(d); }); tb.appendChild(e); };
  tb.className = 'zantb'; tr(head, 'th'); rows.forEach((r) => tr(r, 'td')); box.appendChild(tb);
  const row = el('div', 'rbtns'); act.forEach((a) => row.appendChild(btn(a.text, (zanLast && a.id === 'tsugi' ? false : ['tsugi', 'tsuzuku', 'owaru'].includes(a.id)) ? 'primary big' : 'pass big', () => { if (Date.now() >= sheetAt) a.go(); }))); $('sheetfoot').replaceChildren(row);
}
function zanMenu() {
  const box = zanSheet('zmenu duo'), v = ZH.stats(duoHi);
  const act = [{ id: 'tsugi', text: '卓に戻る', go: () => { closeSheet(); draw(); if (zanEnd) zanShowEnd(); } }, { id: 'lobby', text: zanEnd ? '待ち席へ' : '中断する（続きは残る）', go: () => zanGo(false) }];
  if (sbKazu()) act.push({ id: 'mayoi', text: `迷った場面 ${sbKazu()}`, go: () => sbIchiran() });
  zanTable(box, `DUO　${duoNow().na}`, [duoNow().bun, v.n ? `この日の終わった半荘 ${v.n}、収支 ${v.score + DUO_MAI * v.chip ? zanTen(v.score + DUO_MAI * v.chip) : '±0'}、途中でやめた半荘 ${v.quit}` : 'この日の終わった半荘は、まだありません', 'オープンリーチは、手牌を全部見せます。流し役満は和了と同じ扱いで、親なら連荘です。待ち牌を4枚とも自分で使っている形はノーテンです。', '相手は、点差と着順を見ずに打ちます。迷った時は「迷った」を押すと、局の後で2つの手を打ち比べられます。'], [], [], act);
  const q = btn('この半荘をやめる', 'pass big yameb', () => { if (q.dataset.armed !== '1') { q.dataset.armed = '1'; q.osita = performance.now(); setText(q, 'もう一度押すと、やめます'); return; } const n = performance.now(), m = q.osita; q.osita = n; if (n - m < 700) return; if (!zanYame()) { q.dataset.armed = ''; setText(q, 'この半荘をやめる'); flash(ZAN_YAMENAI, 8000); return; } zanGo(false); });
  if (!zanEnd) $('sheetfoot').firstChild.appendChild(q);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { zanKyoku, zanHan, zanYaku };
