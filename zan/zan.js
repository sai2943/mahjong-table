
'use strict';
const ZAN_MODE_KEY = 'tsuki.mode', ZAN_TRY_KEY = 'tsuki.zan.try';
const ZAN_HOME = window.ZAN_SITE || '';
const ZANMODE = (() => { try { return (!!ZAN_HOME || sessionStorage.getItem(ZAN_MODE_KEY) === 'zan') && !window.PSET_ONLY && !!window.HALVES; } catch (e) { return false; } })();
if (ZAN_HOME && !ZANMODE) { location.replace(ZAN_HOME); throw new Error('ザンを始められない'); }
const ZAN_KYOKU = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'];
const ZAN_VER = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
// 相手の打ち方。0番の席は人なので、助言に使う150番のまま。前の相手に戻す時は、ここを [150, 150, 150] にする（エンジンと表は残す。打ちかけの半荘は、控えにある相手のまま続く）
const ZAN_AITE = [150, 152, 153];
// 152・153番の表（zan_goal.js）。エンジンを作り直した時は、渡し直す。渡せない時は、エンジンが152・153番を断る
let zanGoalB = null;
function zanGoalPut(e) {
  if (!zanGoalB && window.ZAN_GOAL) { try { zanGoalB = Uint8Array.from(atob(window.ZAN_GOAL), (c) => c.charCodeAt(0)); } catch (x) { zanGoalB = null; } window.ZAN_GOAL = ''; }
  if (!zanGoalB || !e.api_gp_open) return false;
  new Uint8Array(e.memory.buffer, e.api_gp_buf(), zanGoalB.length).set(zanGoalB); return e.api_gp_open(zanGoalB.length) === 1;
}
const zanUteru = (pol) => pol.every((p, i) => ex.api_set_policy(i, p) === 1);
const zanAite = () => (zanUteru(ZAN_AITE) ? ZAN_AITE.slice() : [150, 150, 150]);   // 表を読めない時は、前の相手で打つ
let zanNdBytes = null, zanNdWait = null;
function zanNedanPut(e) { if (!zanNdBytes || !e.api_nedan_open) return false; new Uint8Array(e.memory.buffer, e.api_nedan_buf(), zanNdBytes.length).set(zanNdBytes); return e.api_nedan_open(zanNdBytes.length) === 1; }
// 表を読むだけ（卓のエンジンには渡さない）。渡すのは zanNedan
function zanNedanYomu() {
  if (zanNdBytes) return Promise.resolve(true);
  return zanNdWait || (zanNdWait = new Promise((res) => { const s = document.createElement('script'); s.src = 'zan_nedan.js' + (ZAN_VER ? '?' + ZAN_VER : '');
    s.onload = () => { try { zanNdBytes = Uint8Array.from(atob(window.ZAN_NEDAN), (c) => c.charCodeAt(0)); window.ZAN_NEDAN = ''; } catch (e) { zanNdBytes = null; } zanNdWait = null; s.remove(); res(!!zanNdBytes); };
    s.onerror = () => { zanNdWait = null; s.remove(); res(false); }; document.head.appendChild(s); }));
}
const zanNedan = async () => (await zanNedanYomu()) && zanNedanPut(ex);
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
function zanName(t) {
  if (t >= 108) return ['spring', 'summer', 'autumn', 'winter'][t - 108];
  const k = t >> 2;
  return k === 4 ? 'p5r' : k === 13 ? 's5r' : k === 23 ? 'north_gold' : null;
}
const zanLabel = (t) => (t >= 108 ? `華牌（${'春夏秋冬'[t - 108]}）` : (t >> 2) === 4 ? '赤5筒' : (t >> 2) === 13 ? '赤5索' : (t >> 2) === 23 ? '北' : null);
const zanYobi = () => '華';   // 抜いた時の呼び名
const ZAN_DOUKOU = false;   // 三色同刻は、ザンの役の一覧に無い
const ZAN_ZENKAI = true;   // オープンリーチは、手牌を全部見せる
const ZAN_CCAT = ['一発', '色の牌', '白ぽっち', '裏ドラ', '役満', '飛び賞'];
const ZAN_HAN = { 'リーチ': 1, 'ダブルリーチ': 2, 'オープンリーチ': 1, '一発': 1, 'ツモ': 1, '平和': 1, '一盃口': 1, 'タンヤオ': 1, '海底・河底': 1, '嶺上開花': 1, '槍槓': 1, '七対子': 2, '対々和': 2, '三暗刻': 2,
  '三色同刻': 2, '三槓子': 2, '小三元': 2, '混老頭': 2, '一気通貫': [1, 2], '三連刻': 2, '三風': 2, '二盃口': 3, '混一色': [2, 3], 'チャンタ': [1, 2], '清一色': [5, 6], '純チャン': [2, 3], '小車輪': 6 };
const ZAN_YAKUMAN = new Set(['国士無双', '四暗刻', '九蓮宝燈', '大三元', '字一色', '緑一色', '清老頭', '小四喜', '大四喜', '四槓子', '天和', '地和', '人和', '大車輪', '四連刻', '萬子の混一色']);
const zanIsYm = (w) => w.rank >= 5 && w.yaku.some((n) => ZAN_YAKUMAN.has(n));
function zanYakuhai(w, h, c) {
  const n = new Array(28).fill(0); h.hand.forEach((t) => n[zanKind(t)]++); h.melds.forEach((m) => m.tiles.forEach((t) => n[zanKind(t)]++)); n[w.almighty ? w.det.almKind : zanKind(w.tile)]++;
  const ba = c.ky >= 3 ? 21 : 20, ji = 20 + (w.who - c.d + 3) % 3;
  return ['東', '南', '西', '北', '白', '發', '中'].map((name, i) => ({ name, han: n[20 + i] < 3 ? 0 : i >= 3 ? 1 : (20 + i === ba) + (20 + i === ji) })).filter((y) => y.han);
}
function zanYaku(w, h, c) {
  if (zanIsYm(w)) return w.yaku.filter((n) => ZAN_YAKUMAN.has(n)).map((name) => ({ name, han: null }));
  const v = w.yaku.map((name) => ({ name, han: name === '4枚使いの七対子' ? 0 : Array.isArray(ZAN_HAN[name]) ? ZAN_HAN[name][w.menzen ? 1 : 0] : ZAN_HAN[name] || 0 }));
  const rest = w.yakuHan - v.reduce((a, y) => a + y.han, 0), p = v.find((y) => y.name === '役牌');
  if (p && rest > 0) p.han = rest;
  const ys = p && h ? zanYakuhai(w, h, c) : [];
  if (p && ys.reduce((a, y) => a + y.han, 0) === p.han) v.splice(v.indexOf(p), 1, ...ys.map((y) => ({ name: '役牌 ' + y.name, han: y.han })));
  const ok = v.reduce((a, y) => a + y.han, 0) === w.yakuHan && v.every((y) => y.han > 0 || y.name === '4枚使いの七対子');
  return ok ? v : v.map((y) => ({ name: y.name, han: null }));
}
const three9 = Array.from({ length: 27 }, (_, k) => k);
// 祝儀の内訳の1行。和了した人の「役満」の枚数には、華牌4枚の祝儀（ロン10枚・ツモ5枚ずつで、どちらも合わせて10枚）も入っているので、分ける。前の決まりの局は、役満と重なっても10枚のまま
function zanUchi(name, n, w) {
  if (name !== '役満' || !w || w.dora.hana !== 4) return [{ name, n }];
  const h = n === (w.yakuman + 1) * 10 ? 10 : 0;
  return [{ name, n: n - h }, { name: '華牌4枚', n: h }];
}
function zanKyoku(s, x, c, names, kiya) {
  const three = [0, 1, 2], wins = (s.nagashi ? [] : s.wins.filter((w) => !s.tezumari || w.who !== s.tezWho)).map((w) => {
    const aka = w.det.red, hana = w.det.nFl, ura = w.ura, poc = w.almighty && (w.det.almKind === 4 || w.det.almKind === 13) ? 1 : 0;
    const p = s.players[w.who], hand = p.hand.filter((t) => t !== w.tile), h = { hand, melds: p.melds };
    return { hand: hand.slice(), melds: p.melds.map((m) => ({ type: m.type, from: m.from, tiles: m.tiles.slice() })), hana: p.pulled.slice(), seki: w.who, tsumo: !!w.tsumo, from: w.tsumo ? -1 : w.det.from, hai: w.tile, han: w.han, fu: null, rank: RANK_JA[w.rank] || '', ten: w.chips, yakuman: zanIsYm(w) ? Math.max(1, w.det.mult) : 0, yaku: zanYaku(w, h, c),
      dora: { omote: w.dora - aka - hana - ura - poc, aka: aka + poc, hana, ura, kei: w.dora }, riichi: !!w.riichi, open: !!w.open, ippatsu: !!w.ippatsu, menzen: !!w.menzen, pocchi: !!w.almighty, pocchiKind: w.almighty ? w.det.almKind : -1, kyotaku: w.det.kyotaku, saki: s.wins[0] === w };
  });
  return { v: 1, name: ZAN_KYOKU[c.ky], ky: c.ky, honba: c.h, kyotaku: c.k, oya: c.d, kiya: kiya | 0, seki: names || null, jibun: s.human,
    tez: s.tezumari ? s.tezWho : -1, shurui: s.tezumari ? '手詰まり' : s.nagashi ? '流し役満' : !wins.length ? '流局' : wins.length > 1 ? 'ダブロン' : wins[0].tsumo ? 'ツモ' : 'ロン',
    wins, nagashi: s.nagashi ? s.winner[0] : -1, nagare: s.nagashi ? { ten: s.cat[s.winner[0]][0], kyotaku: s.wins[0].det.kyotaku, riichi: s.players[s.winner[0]].riichi } : null, houju: s.loser, tenpai: s.tenpai.map((q) => !!q), machi: s.players.map((p, i) => (s.tenpai[i] ? three9.filter((k) => (p.tenpai >>> k) & 1) : [])),
    te: !s.nagashi && !s.tezumari && !wins.length ? s.players.map((p, i) => (s.tenpai[i] ? { hand: p.hand.slice(), melds: p.melds.map((m) => ({ type: m.type, from: m.from, tiles: m.tiles.slice() })) } : null)) : null,   // 流局：聴牌の人だけ、手を開く
    dora: s.dora.slice(), ura: s.ura.slice(),
    mae: c.pts.slice(), ugoki: s.delta.slice(), ato: three.map((i) => c.pts[i] + s.delta[i]), kyotakuAto: s.kyAfter,
    chip: three.map((i) => x[12 + i]), chipUchi: three.map((i) => ZAN_CCAT.flatMap((name, k) => zanUchi(name, x[21 + i * 6 + k], wins.find((w) => w.seki === i))).filter((q) => q.n)), tobi: three.map((i) => !!x[15 + i]), renchan: !!x[18] };
}
function zanHan(half, names) {
  const e = half.end, three = [0, 1, 2], juni = three.map((i) => e.rank.indexOf(i)), z = half.hands[half.hands.length - 1];
  const mae = three.map((i) => z.pts[i] + z.delta[i]);
  return { v: 1, seki: names || null, jibun: half.hs, kiya: half.kiya, riyu: e.why, juni, chakujun: e.rank.map((r) => r + 1), ten: e.pts.slice(), tenMae: mae, score: e.score.slice(), chip: e.chip.slice(), shushi: three.map((i) => e.score[i] + e.chip[i]),
    kyoku: half.hands.map((h) => ({ name: ZAN_KYOKU[h.ky], honba: h.h, oya: h.d, ugoki: h.delta.slice(), chip: h.chip.slice(), mae: h.pts.slice() })) };
}
const zanNames = () => [0, 1, 2].map((i) => seatName(i));
function zanBoot() {
  REC_OFF = true;
  let set = null;
  try { set = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) {   }
  Object.assign(G, { speed: set && Number.isFinite(set.speed) ? set.speed : 400, hint: false, oadv: false, decl: false, pol: zanAite(), polv: 150, human: 0, sid: 'zan', swk: false });
  ZH = window.HALVES.create({ ex: new Proxy({}, { get: (_, k) => ex[k] }), store: localStorage, ver: ENGINE_VER, now: () => new Date().toISOString(), rand: () => crypto.getRandomValues(new Uint32Array(1))[0],
    canWrite: () => WRITER, db: () => null, owner: () => '', furui: zanFurui });
  LOADED = true; swIn = true;
  const aru = ZH.load(), hajime = () => { if (window.KAOB && KAOB.kiku()) KAOB.erabu(zanBegin); else zanBegin(); };
  if (!aru && zanOwa(false) && ZAN_HOME) { location.replace(ZAN_HOME); return; }   // 空きの話より先に見る（待ち席へ戻る人には、聞かない）
  if ((!aru || !ZH.readOk()) && zanTomeru(hajime)) { /* 打っても残らない：止めた */ } else if (aru) zanLoad(true); else hajime();
  zanMamori();
  if (!ZH.readOk() && !document.getElementById('zanfail')) flash('この端末のザンの記録を読めませんでした。いまから打つ半荘は、記録に残りません', 8000);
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
// いまの二人と打った半荘と、ほかの半荘で、成績を分ける。どの相手と打ったかは、半荘の記録の pol に残っている
let zanPol = null;   // いまの卓（終わった後は、終わったばかりの半荘）の打ち方
const zanKumi = (pol, hs) => (pol || []).filter((x, i) => i !== (hs | 0)).sort().join();   // 席が入れ替わっても、同じ二人
const zanSei = (ima) => { const k = zanKumi(zanPol || ZAN_AITE); return ZH.stats('zan', ZH.zenbu().filter((r) => (zanKumi(r.pol, r.hs) === k) === ima)); };
const zanMiru = (pol) => zanKumi(pol) === '152,153';   // 点差と残りの局を見て打つ二人か
// 打っても残らない時は、黙って始めない。止めたら true。空きが少ないだけの時は、記録に残せる事もあるので、「このまま打つ」を押せば始める（1半荘ごとに聞く）。go＝その続き
let zanSono = false, zanYkSumi = false;
// 読めない記録をよけた知らせ。1回だけ。ok＝いまの半荘を本当に保存できた
function zanYoketa(ok) {
  const yk = ZH.yoketa(); if (!yk || zanYkSumi) return false; zanYkSumi = true;
  flash(`ザンの${yk.includes('A') ? 'これまでの記録' : '打ちかけの半荘'}を読めませんでした。いまから打つ半荘は、記録に${ok ? '残ります' : '残らない事があります'}`, 8000); return true;
}
const zanKakenai = (go) => zanDeguchi('このまま打つと、この端末に対局の記録が残らないことがあります。', '記録を残せない場合があります', go);
function zanTomeru(go) {
  const r = ZH.nokoranai(); if (!r || (r !== 'yomenai' && zanSono)) return false; closeSheet();
  if (r === 'aki') zanDeguchi('この端末の空きが少なく、打った半荘が残らない事があります。', '空きが少なくなっています', () => { zanSono = true; go(); });
  else if (r === 'kakenai') zanKakenai(() => { zanSono = true; go(); });
  else zanDeguchi('この端末の記録を読めず、打った半荘を残せません。記録は消していません。', 'ザンは、いま始められません'); return true;
}
function zanBegin() {
  if (zanTomeru(zanBegin)) return; const sono = zanSono; zanSono = false;
  if (window.KAOB && KAOB.irekae(() => { zanSono = sono; zanBegin(); })) return;   // 前の半荘で席を立った人がいれば、先に見せる
  zanEnd = null; if (window.HITO1) HITO1.suteru();
  const a = window.KAOB && KAOB.aite(), pol = a ? a.pol : zanAite();   // 選んだ二人（kaobure.js）
  const hatsu = zanMiru(pol) && ZH.zenbu().some((r) => zanKumi(r.pol, r.hs) === '150,150') && !ZH.zenbu().some((r) => zanMiru(r.pol));   // 点差を見る二人と打つ、初めの半荘
  ZH.begin({ rule: 'zan', hs: 0, kiya: crypto.getRandomValues(new Uint32Array(1))[0] % 3, pol, mn: 2, hito: a ? a.hito : undefined });
  if (ZH.furui()) return;
  const go = () => { zanLoad(false); return zanYoketa(ZH.kaketa() && !sono); };
  if (!ZH.kaketa() && !sono) { zanKakenai(go); return; }   // 試し書きは通ったのに、本当の保存ができなかった：打つ前に知らせる
  if (!go() && hatsu) flash(`今夜から、${seatName(1)}と${seatName(2)}は点差を見て打ちます。前より手強い卓です`, 5000);
}
// 配牌の場面（haipai.js）に渡す物。卓・親の席・ドラ表示牌を、いまの局から出す（席の側：手前＝自分、右＝下家、奥＝空いた席、左＝上家）
//   山の分け方・表示牌と取る牌の場所は、haipai.js の KATACHI
function haipaiO(na, taku) { const oya = [0, 1, 3][(S.dealer - G.human + 3) % 3]; return { na, taku, oya, te: 12, dora: S.dora.slice(0, 2), zu: () => (PAI.img ? PAI.img[0] : null), masu: (t) => SPRITE.pos[tileName(t)] }; }
function zanLoad(resume) {
  document.getElementById('infobig')?.remove();
  closeSheet(); endSeq++; ending = false; miseYame(); skip = false; zanYes = false;
  const { half, cur } = ZH.live(), last = half.hands[half.hands.length - 1], ui = cur.ui || {};
  if (window.KAOB) KAOB.suwaru(half);
  zanPol = half.pol;
  if (resume || !half.hands.length) zanLast = ZH.live().last === 1;
  if (!zanUteru(cur.pol)) { zanDeguchi('相手の支度が整いませんでした。もう一度ためすと、続きから打てる事があります。'); return; }   // 打ちかけは消さない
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
  if (!resume && !half.hands.length && window.KUBARU && G.speed > 0) { KUBARU.taku(zanCond.pts, () => { settle(0, null); if (window.KAOB) KAOB.rasu(half); }); if (window.ANNAI) ANNAI.hajime(200); return; }   // 半荘の1局目だけ、打つ画面のまま配ってから、最初の打牌へ
  settle(resume ? S.ev : 0, resume ? S : null);
  if (!resume && !half.hands.length && window.ANNAI) ANNAI.hajime(0);
  if (!resume && !half.hands.length && window.KAOB) KAOB.rasu(half);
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
  try { f = JSON.parse(sessionStorage.getItem('tsuki.zan.fail') || '[]').filter((t) => now - t < 60000); f.push(now); sessionStorage.setItem('tsuki.zan.fail', JSON.stringify(f)); } catch (e) { f = [now, now]; }
  if (f.length < 2) { flash('続けられない所があったので、卓を整え直します', 3000); setTimeout(() => location.reload(), 1200); return; }
  zanDeguchi('整え直しても、続けられませんでした。');
}
// 打ちかけの半荘をやめる。前に終わった半荘をまだ記録に書けていない時は、やめない（false）。打ちかけの控えに、その半荘も入っているため
const ZAN_YAMENAI = 'この端末の空きが足りず、前に終わった半荘を記録に書けていないので、やめられません。空きを作ってから、もう一度押してください';
const zanYame = () => ZH.abandon() || !ZH.live() || ZH.furui();
function zanDeguchi(why, tome, sono) {   // tome＝新しい半荘を始める前に止めた時の見出し（やめる半荘は無い）。sono＝「このまま打つ」の続き
  if (document.getElementById('zanfail')) return;
  const box = el('div', 'zanfail'), row = el('div', 'zfb'); box.id = 'zanfail'; box.setAttribute('role', 'alertdialog');
  box.append(el('b', '', tome || 'ザンの局を戻せませんでした'), el('p', '', why + (tome ? '' : '五等の記録には関係ありません。')), row);
  const add = (t, go) => { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => go(b)); row.appendChild(b); };
  add('待ち席へ', () => zanGo(false));
  add('もう一度ためす', () => { try { sessionStorage.removeItem('tsuki.zan.fail'); } catch (e) {   } location.reload(); });
  if (sono) { let at = performance.now(); const b = el('button', '', 'このまま打つ'); b.type = 'button'; b.addEventListener('click', (e) => { const n = performance.now(), m = at; at = n; if (n - m < 700) return; renStart(e); box.remove(); sono(); }); row.appendChild(b); }   // 続けて押している指では、始めない（前の押しから0.7秒空くまで）
  if (!tome) add('この半荘をやめて始め直す', (b) => { if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.osita = performance.now(); setText(b, 'もう一度押すと、やめます'); return; }
    const n = performance.now(), m = b.osita; b.osita = n; if (n - m < 700) return;
    if (ZH && ZH.live() && !zanYame()) { setText(box.querySelector('p'), ZAN_YAMENAI); b.dataset.armed = ''; setText(b, 'この半荘をやめて始め直す'); return; }
    if (ZH && ZH.furui()) { zanGo(false); return; }
    try { localStorage.removeItem(window.HALVES.KEY_LIVE); } catch (e) {   }
    try { sessionStorage.removeItem('tsuki.zan.fail'); } catch (e) {   } location.reload(); });
  document.body.appendChild(box);
}
function zanNext(yame) {
  if (zanEnd) { zanShowEnd(); return; }
  if (!S || S.status !== 0) return;
  if (ZH.askYame() && yame === undefined) { showResult(); return; }
  const maeKy = zanCond.ky, chigai = window.HITO1 ? zanDiff().slice() : [], r = ZH.next(yame ? 1 : 0);
  if (!r) return;
  if (window.HITO1) HITO1.kyoku(r.half, chigai, G);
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
  if (zanCond) s.ten = { pts: zanTenOf(s), kyoku: ZAN_KYOKU[zanCond.ky], kiya: ZH.live() ? ZH.live().half.kiya : zanEnd ? zanEnd.kiya : 0 };
  return s;
}
const zanX = () => Array.from(new Int32Array(ex.memory.buffer, ex.api_extra(), 21 + 18));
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
  act.push({ id: 'last', text: 'ラストゲーム', get on() { return zanLast; }, go: zanLastTap });
  if (typeof SRT !== 'undefined' && SRT) { const l = ZH.live().half; act.push(SRT.act(l.id, l.hands.length, SRT.kyokuNa(zanCond))); }
  act.push({ id: 'taku', text: '卓を見る', go: () => { closeSheet(); draw(); } });
  const nd = zanKaiOk() ? zanDiff().length : 0; if (nd) act.push({ id: 'furikaeri', text: `振り返り ${nd}手`, go: () => zanFurikaeri() });
  window.__zanKyoku = v;
  const box = zanSheet('zkyoku');
  if (typeof window.zanResult === 'function') { window.zanResult(box, v, act); return; }
  zanMise(); zanTable(box, `${v.name}${v.honba ? ' ' + v.honba + '本場' : ''}　${v.shurui}`, v.wins.map((w) => `${v.seki[w.seki]}：${w.yakuman ? w.rank : w.han + '翻 ' + w.rank} ${w.ten.toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2')}点　${w.yaku.map((y) => y.name + (y.han ? y.han : '')).join('・')}　ドラ${w.dora.kei}（表${w.dora.omote} 赤${w.dora.aka} 華${w.dora.hana} 裏${w.dora.ura}）`),
    ['', '点', '持ち点', 'チップ'], [0, 1, 2].map((i) => [v.seki[i], zanTen(v.ugoki[i]), v.ato[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), zanTen(v.chip[i])]), act);
}
// 半荘が終わった画面を開いている印（この窓の間だけ）。この印のまま開き直した時は、次の半荘を始めずに、来た所へ戻す
const ZAN_OWA_KEY = 'tsuki.zan.owari';
function zanOwa(v) { try { const m = sessionStorage.getItem(ZAN_OWA_KEY); if (v) sessionStorage.setItem(ZAN_OWA_KEY, '1'); else sessionStorage.removeItem(ZAN_OWA_KEY); return !!m; } catch (e) { return false; } }
function zanShowEnd() {
  if (window.KAOB) KAOB.awase();   // ここで、次の半荘の二人が決まる
  const v = zanHan(zanEnd, zanNames()), act = [{ id: 'tsugi', text: '次の半荘', go: () => zanBegin() }, { id: 'lobby', text: '待ち席へ', go: () => zanGo(false) }];
  if (window.KAOB && KAOB.ari()) act.splice(1, 0, { id: 'kao', text: '顔ぶれを選ぶ', go: () => { if (typeof MIRU !== 'undefined' && MIRU) { location.href = `${location.pathname}?seki=1`; return; } closeSheet(); KAOB.erabu(zanBegin); } });   // 見直しの頁の記録は写しなので、本当の卓で選ぶ
  if (zanLast) act[act.length - 1] = { id: 'owaru', text: '待ち席へ', go: () => zanGo(false) };
  if (typeof SRT !== 'undefined' && SRT) act.push(SRT.act(zanEnd.id, -1, 'この半荘'));
  // ミオの見直しへ。その「戻る」で、この画面に戻る（owa、2＝ラストゲーム）
  if (ZAN_HOME) act.push({ id: 'mio', text: 'ミオに見直してもらう', go: () => { location.href = `${location.pathname}?miru=${encodeURIComponent(zanEnd.id)}.mio&owa=${zanLast ? 2 : 1}`; } });
  zanOwa(true); act.filter((a) => a.id !== 'shirushi').forEach((a) => { const g = a.go; a.go = () => { zanOwa(false); g(); }; });
  if (window.HITO1) HITO1.hanareru(act);
  window.__zanHan = v;
  const box = zanSheet('zowari');
  if (typeof window.zanOwari === 'function') { const z = window.zanOwari(box, v, act); if (window.HITO1) HITO1.dasu(z, zanEnd); return; }
  zanTable(box, `半荘の終わり（${v.riyu}）`, [], ['', '持ち点', '終わりの枚数', 'チップ', '合計'], v.juni.map((i) => [`${v.chakujun[i]}着 ${v.seki[i]}`, v.ten[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), zanTen(v.score[i]), zanTen(v.chip[i]), zanTen(v.shushi[i])]), act);
}
function zanTable(box, title, lines, head, rows, act) {
  box.appendChild(el('h2', '', title)); lines.forEach((t) => box.appendChild(el('p', '', t)));
  const tb = document.createElement('table'), tr = (r, g) => { const e = document.createElement('tr'); r.forEach((c) => { const d = document.createElement(g); d.textContent = c; e.appendChild(d); }); tb.appendChild(e); };
  tb.className = 'zantb'; tr(head, 'th'); rows.forEach((r) => tr(r, 'td')); box.appendChild(tb);
  const row = el('div', 'rbtns'); act.forEach((a) => row.appendChild(btn(a.text, (zanLast && a.id === 'tsugi' ? false : ['tsugi', 'tsuzuku', 'owaru'].includes(a.id)) ? 'primary big' : 'pass big', () => { if (Date.now() >= sheetAt) a.go(); }))); $('sheetfoot').replaceChildren(row);
}
const zanSu = (v) => (v.score + v.chip ? zanTen(v.score + v.chip) : '±0');
const zanHei = (v) => { const x = (v.score + v.chip) / v.n, t = Math.abs(x).toFixed(1); return (+t === 0 ? '±' : x > 0 ? '+' : '−') + t; };
function zanMenu() {
  const box = zanSheet('zmenu'), v = ZH.stats('zan');
  const act = [{ id: 'tsugi', text: '卓に戻る', go: () => { closeSheet(); draw(); if (zanEnd) zanShowEnd(); } }, { id: 'lobby', text: zanEnd ? '待ち席へ' : '中断する（続きは残る）', go: () => zanGo(false) }];
  const a = zanSei(true), b = zanSei(false), wake = b.n > 0, gyo = (t, x) => [t, `${x.n}`, x.n ? zanSu(x) + '枚' : '－', x.n ? zanHei(x) + '枚' : '－', ...x.ranks.map(String)];
  zanTable(box, 'ザン', [wake ? `途中でやめた半荘 ${v.quit}。成績は、ミオの席の「振り返る」で。` : v.n ? `終わった半荘 ${v.n}、収支 ${zanSu(v)}枚（1半荘あたり ${zanHei(v)}枚）、途中でやめた半荘 ${v.quit}` : 'まだ終わった半荘はありません', (zanMiru(zanPol || ZAN_AITE) ? `${seatName(1)}と${seatName(2)}は、点差と残りの局を見て打ちます。` : zanKumi(zanPol) === '150,150' ? '相手は、点差と着順を見ずに打ちます。' : '') + (wake ? '' : '成績は、ミオの席の「振り返る」で。')].filter(Boolean),
    wake ? ['', '半荘', '収支', '1半荘あたり', '1着', '2着', '3着'] : [], wake ? [gyo('いまの二人', a), gyo('ほかの半荘', b)] : [], act);
  if (wake) { const t = box.querySelector('.zantb'); t.style.display = 'table'; box.insertBefore(t, box.querySelector('p')); }   // komado.css は空の表を隠している。小さい画面でも見えるように、文より先に置く
  const q = btn('この半荘をやめる', 'pass big yameb', () => { if (q.dataset.armed !== '1') { q.dataset.armed = '1'; q.osita = performance.now(); setText(q, 'もう一度押すと、やめます'); return; } const n = performance.now(), m = q.osita; q.osita = n; if (n - m < 700) return; if (!zanYame()) { q.dataset.armed = ''; setText(q, 'この半荘をやめる'); flash(ZAN_YAMENAI, 8000); return; } zanGo(false); });
  if (!zanEnd) $('sheetfoot').firstChild.appendChild(q);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { zanKyoku, zanHan, zanYaku };
