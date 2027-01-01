'use strict';
// 「はじめての卓」の七「はじめての一局」：今のザンの卓を、そのまま1局だけ打つ。zan/?hajimete=7 で開いた時だけ動く
//   十四「半荘を打つ」（?hajimete=14）も、ここで受け持つ。釦は普段どおり全部出し、手伝いは「ミオに聞く」だけ。点と精算は、画面が出す前に自分で言う（下の半分）
//   半荘の控えは、このページの中だけに持つ。端末に書けるのは「はじめての卓」の印（tsuki.hajimete.で始まる物。十四の打ちかけもここ）だけで、ほかの書き込みは全部ここで止める。
//   だから、打ちかけの半荘・記録・成績・ミオや常連の覚えには触らない。閉じれば、この局は残らない
//   言うのは決まりだけ（今できる事、釦の意味）。どの牌を切ると得かは言わない
const HAJI_ON = ZANMODE && /[?&]hajimete=(7|14)(&|$)/.test(location.search), HAJI14 = HAJI_ON && /[?&]hajimete=14/.test(location.search);
const HAJI_KEY = 'tsuki.hajimete.v1';
const soMoto = { next: zanNext };   // ここから3行は十四の控え（使うのは下）
const SOTSU_KEY = 'tsuki.hajimete.sotsu.v1', soZero = () => ({ a: 0, b: 0, c: 0, d: 0, f: 0, q: '', g: 0, h: 0 });
let SOTSU = soZero(), soKiku = '';
const soYomu = () => { try { const o = JSON.parse(localStorage.getItem(SOTSU_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
if (HAJI_ON) {
  window.PSET_ONLY = true;   // 開く間だけ：書き込みの順番を取らない・つながない。打てるようになったら外す（hajiBoot）
  document.documentElement.classList.add('hajitaku');
  const P = Storage.prototype, set = P.setItem, del = P.removeItem, ok = (o, k) => o === window.localStorage && (k === HAJI_KEY || (HAJI14 && String(k).startsWith('tsuki.hajimete.')));
  P.setItem = function (k, v) { if (ok(this, k)) set.call(this, k, v); }; P.removeItem = function (k) { if (ok(this, k)) del.call(this, k); }; P.clear = () => {};
  const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'zan_hajimete.css?' + (document.currentScript.src.split('?')[1] || ''); document.head.appendChild(c);
  zanBoot = hajiBoot; zanMenu = hajiYameru; zanNext = hajiKaeru; zanShowResult = hajiKekka;
  if (HAJI14) soJunbi();
  const st = zanState; if (!HAJI14) zanState = (s) => { st(s); if (s.opts) s.opts.tiles.forEach((v) => { v.hfuri = v.oonly; v.oonly = false; }); return s; };   // オープンでしかリーチできない牌（フリテン）は、選ばせない
  if (!HAJI14) zanSave = () => { const l = ZH && ZH.live(); return !!(l && l.cur) && ZH.sync(G.decs, G.sugs, null); };
}
function hajiMemo() { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; }
function hajiBoot() {
  REC_OFF = true;
  Object.assign(G, { speed: 700, hint: false, oadv: false, decl: false, pol: [150, 150, 150], polv: 150, human: 0, sid: 'hajimete', swk: false });
  ZH = window.HALVES.create({ ex: new Proxy({}, { get: (_, k) => ex[k] }), store: HAJI14 ? soOku() : hajiMemo(), ver: ENGINE_VER, now: () => new Date().toISOString(), rand: () => crypto.getRandomValues(new Uint32Array(1))[0], canWrite: () => true, db: () => null, owner: () => '' });
  LOADED = true; swIn = true;
  const act = drawActions, hand = drawHand; if (HAJI14) { G.sw = Object.assign(swBase(), { n: 1, a: 0 }); G.swk = true; soKazoe(); drawActions = () => { act(); soInfo(); }; } else { drawActions = () => { act(); hajiInfo(); }; drawHand = () => { hand(); hajiJi(); }; }
  openProfile = () => {}; setText($('menubtn'), 'やめる');
  $('menubtn').addEventListener('click', (e) => { e.stopImmediatePropagation(); hajiYameru(); }, true);   // ほかの人の番の間も、やめられる
  window.PSET_ONLY = false;
  let n = 0; const go = () => { if (PAI.st !== 'ok' && n++ < 40) { setTimeout(go, 100); return; } GAME_READY = true; if (HAJI14 && ZH.load()) zanLoad(true); else hajiHajime(); }; go();   // 牌の絵がそろってから配る（最大4秒）
}
function hajiHajime() {
  zanEnd = null; HAJI = {}; hajiYonda = new Set(); if (HAJI14) { SOTSU = soZero(); soKaku({ ima: SOTSU }); }
  if (ZH.live()) ZH.abandon();
  ZH.begin({ rule: 'zan', hs: 0, kiya: crypto.getRandomValues(new Uint32Array(1))[0] % 3, pol: [150, 150, 150], mn: 2 });
  zanLoad(false); if (HAJI14) return; G.sw.n = 0; G.sw.a = 0;   // ポンは聞かない。アガりは、自分で押す
}
// 牌の上に、番号と読みを添える（一〜六と同じ）
function hajiJi() {
  if (!window.HAJIMETE) return;
  document.querySelectorAll('#hand .tilebtn').forEach((b) => { const m = b.querySelector('.t'); if (!m || b.querySelector('.hji')) return; const t = +b.dataset.ht; if (!Number.isInteger(t)) return; const i = el('i', 'hji', HAJIMETE.kensa.soe(zanKind(t))); i.setAttribute('aria-hidden', 'true'); b.append(i); });
}
// 今できる事。[鍵, 言葉]。どの牌が得かは言わない。1行11字まで、2行（小さい画面で、リーチした人の顔に重ならない）
function hajiKoto() {
  if (!S || S.status === 0) return null;
  const me = S.players[G.human], o = S.opts;
  if (playing && !G.decs.length) return ['hajime', 'アガるには役が要ります。\nリーチも役の一つです。'];   // 打つ前に、これだけは先に言う
  if (playing || S.status === 9) return me.riichi ? ['machi', 'あとは待つだけです。\n当たれば、釦が出ます。'] : ['hoka', 'ほかの人の番なので、\n順番まで待ちましょう。'];
  if (S.status === 3) return S.pfrom < 0 ? ['tsumo', '当たりを引いたから、\n「ツモ」でアガリです。'] : ['ron', '当たりが出たから、\n「ロン」でアガリです。'];
  if (S.status === 2 && HAJI14) return soYakuhai(tileKind(S.ptile)) ? ['ponyaku', '鳴いて良い牌です。\n役牌が三枚になります。'] : ['ponnashi', '役牌ではないので、\nスルーで大丈夫です。'];
  if (S.status === 2) return ['pon', 'ポンができます。\n見送るなら、スルー。'];
  if (S.status === 4) return ['kan', 'カンができる牌です。\n今は、見送りましょう。'];
  if (S.status !== 1) return null;
  if (HAJI14 && !mode && o && !o.tiles.some(riKa) && o.ankan.length + o.kakan.length) return ['kan1', 'カンは見送って、\n一枚捨てましょう。'];
  if (mode) return ['sengen', '明るい牌を捨てると、\nあと一枚の形です。'];
  if (sel >= 0 && o && o.tiles.some((v) => v.t === sel && riKa(v))) return ['saki', 'リーチが役になるから、\n先に釦を押しましょう。'];
  if (sel >= 0) return ['mouichido', 'もう一度で捨てます。\n別の牌も選べます。'];
  if (o && o.tiles.some(riKa)) return ['riichi', HAJI14 ? 'リーチができます。\nオープンは見送ります。' : 'リーチができるので、\n釦を押してください。'];
  if (o && o.tiles.some((v) => v.hfuri)) return ['furiten', '当たりを捨てた形です。\nリーチはできません。'];
  const hito = [1, 2].map((d) => (G.human + d) % 3).filter((i) => S.players[i].riichi);
  if (hito.length) return ['hitori', `${hito.length > 1 ? '二人とも' : seatName(hito[0]) + 'が'}リーチです。\n打つ手順は同じです。`];
  const r = me.river.length; HAJI[r] = me.pulled.length;   // 番ごとの、抜いた華牌の数
  if (HAJI[r] > (HAJI[r - 1] || 0)) return ['hana', '華牌は卓が抜いたので、\n一枚捨ててください。'];
  return ['suteru', '一枚捨てる番です。\n二度さわると捨てます。'];
}
let HAJI = {};
// ミオの声：1局の間、同じ言葉は1回だけ。「ミオに聞く」を押した時（kiita）は、毎回読む。前の言葉を読み終わってから、まだその言葉が出ていれば読む
let hajiYonda = new Set(), hajiKoeMiru = 0;
function hajiKoe(p, k, kiita) {
  clearInterval(hajiKoeMiru); if (!window.OTO_ON || !OTO.mioIma || (!kiita && hajiYonda.has(k[1]))) return;
  const at = performance.now(), ima = () => p.isConnected && p.dataset.k === k[0] + k[1] && !document.querySelector('.kse'), nagai = /^(hajime|hoka|machi)$/.test(k[0]);   // nagai＝ほかの人の番の間に言う言葉。すぐに番が回って来ても、言い終える
  hajiKoeMiru = setInterval(() => {
    if (!ima()) { clearInterval(hajiKoeMiru); return; } if (performance.now() - at < (kiita ? 0 : 500) || (!kiita && OTO.mioIma())) return;
    clearInterval(hajiKoeMiru); if (OTO.mio(k[1], p, () => (nagai ? !!document.getElementById('hajimio') : ima()))) hajiYonda.add(k[1]);
  }, 60);
}
function hajiInfo() {
  // まだ習っていない釦は出さない（オープンとカンは後の段。見逃しも出さない）
  document.querySelectorAll('#actr .act').forEach((b) => { if (/^(オープン|カン |見逃す)/.test(b.textContent)) b.remove(); });
  const k = hajiKoto(); let p = document.getElementById('hajimio');
  if (!k || rv) { if (p) p.remove(); return; }
  if (S.status !== 3) $('info').replaceChildren();
  if (!p) { p = el('div'); p.id = 'hajimio'; p.setAttribute('aria-live', 'polite'); p.append(el('b', '', 'ミオ'), el('p')); }
  if (p.parentNode !== $('table')) $('table').append(p);
  if (p.dataset.k !== k[0] + k[1]) { p.dataset.k = k[0] + k[1]; setText(p.querySelector('p'), k[1]); hajiKoe(p, k); }
}
// 打ち切った印
function hajiShirushi(id = 'ikkyoku', v = 1) { try { const o = JSON.parse(localStorage.getItem(HAJI_KEY) || '{}'), s = o && o.s && typeof o.s === 'object' && !Array.isArray(o.s) ? o.s : {}; if (s[id] !== 1) s[id] = v; localStorage.setItem(HAJI_KEY, JSON.stringify({ s, k: Array.isArray(o.k) ? o.k : [] })); } catch (e) { /* 残せなくても戻れる */ } }
function hajiKaeru() { location.href = '?mondai=1&hajimete=modoru' + (/[?&]keiko=1(&|$)/.test(location.search) ? '&keiko=1' : ''); }
// 局の結果は、いつもの画面のまま。釦だけ替える
function hajiKekka() {
  hajiShirushi(); const v = zanKyoku(S, zanX(), zanCond, zanNames(), ZH.live().half.kiya), box = zanSheet('zkyoku');
  const act = [{ id: 'tsugi', text: '目次へ', go: hajiKaeru }, { id: 'mou', text: 'もう一局', go: () => { closeSheet(); hajiHajime(); } }, { id: 'taku', text: '卓を見る', go: () => { closeSheet(); draw(); } }];
  window.zanResult(box, v, act);
}
let hajiYameAt = -1e9;
function hajiYameru() {
  if (S && S.status === 0) { hajiKaeru(); return; }
  const n = performance.now(), m = hajiYameAt; hajiYameAt = n; if (n - m < 3000 && n - m > 400) { hajiKaeru(); return; } flash(HAJI14 ? 'もう一度押すと、目次へ戻ります。続きは、また十四から打てます' : 'もう一度押すと、やめて目次へ戻ります。この局は残りません', 3000);
}

// ---- 十四「半荘を打つ」
// 数えるのは4つだけ：a ミオに聞いた、b 切れない牌をさわった（オープンの当たり牌は数えない）、c アガれる牌を見送った、d 点や精算で迷った。f は、当たらない牌の問で迷ったか（卒業には数えない）
function soKaku(o) { try { localStorage.setItem(SOTSU_KEY, JSON.stringify(Object.assign(soYomu(), o))); } catch (e) { /* 残せなくても打てる */ } }
// 打ちかけの半荘だけを端末に置く。終わった半荘の控えは、この頁の中だけ
function soOku() { const m = hajiMemo(), L = window.HALVES.KEY_LIVE, t = (k) => 'tsuki.hajimete.' + k; return { getItem: (k) => (k === L ? localStorage.getItem(t(k)) : m.getItem(k)), setItem: (k, v) => (k === L ? localStorage.setItem(t(k), v) : m.setItem(k, v)), removeItem: (k) => (k === L ? localStorage.removeItem(t(k)) : m.removeItem(k)) }; }
function soJunbi() {
  zanNext = soMoto.next; zanShowResult = soKekka; zanShowEnd = soOwari;
  zanDeguchi = () => { if (ZH.live()) ZH.abandon(); hajiHajime(); flash('続きを開けなかったので、新しい半荘を配りました', 5000); };
  const o = soYomu(); if (o.ima) SOTSU = Object.assign(soZero(), o.ima);
}
// 数える所を挟む（flash と decide は後から読む app.js にあるので、開く時に）
function soKazoe() {
  const kazoe = (k) => { SOTSU[k]++; soKaku({ ima: SOTSU }); }, fl = flash, dc = decide;
  flash = (t, ...x) => { if (/切れません/.test(t) && !/オープン/.test(t)) kazoe('b'); return fl(t, ...x); };
  decide = (code, auto) => { if (S && S.status === 3 && !auto && code === 0) kazoe('c'); return dc(code, auto); };
}
// 鳴けば、それだけで役になる字か（白發中と北、場の風、自分の風）
function soYakuhai(k) { const kaze = (G.human - S.dealer + 3) % 3; return k > 22 && k < 27 || k === 20 + kaze || k === (zanCond && zanCond.ky > 2 ? 21 : 20); }
function soInfo() {
  let b = document.getElementById('hajikiku'), p = document.getElementById('hajimio'); const k = S && [G.handNo, S.status, S.ev, playing ? 1 : 0].join(), dasu = S && !rv && S.status > 0 && S.status !== 9 && !playing;
  if (dasu && S.status === 2 && soKiku !== k && !(soYomu().ren > 0)) { soKiku = k; if (p) p.remove(); p = el('div'); p.id = 'hajimio'; p.setAttribute('aria-live', 'polite'); p.append(el('b', '', 'ミオ'), el('p')); $('table').append(p); }
  if (p && soKiku !== k) { p.remove(); p = null; } if (!dasu || p) { if (b) b.remove(); if (p) soMio(p); if (dasu) soGen(); return; }
  if (!b) { b = btn('ミオに聞く', '', () => { SOTSU.a++; soKaku({ ima: SOTSU }); soKiku = [G.handNo, S.status, S.ev, playing ? 1 : 0].join(); b.remove(); const q = el('div'); q.id = 'hajimio'; q.setAttribute('aria-live', 'polite'); q.append(el('b', '', 'ミオ'), el('p')); $('table').append(q); soMio(q, true); }); b.id = 'hajikiku'; }
  if (b.parentNode !== $('table')) $('table').append(b);
  soGen();
}
function soMio(q, kiita) { const k = hajiKoto(); if (!k) return; setText(q.querySelector('p'), k[1]); if (q.dataset.k !== k[0] + k[1]) { q.dataset.k = k[0] + k[1]; hajiKoe(q, k, kiita); } }
// 1半荘に1回だけ、一人だけがリーチしている自分の番に、「絶対に当たらない牌」を聞く。鳴きのある局では聞かない（河から牌が動くため）
function soGen() {
  if (SOTSU.g || !S || S.status !== 1 || !window.HAJIMETE || S.players[G.human].riichi || S.players.some((p) => p.melds.length)) return;
  const r = [1, 2].map((d) => (G.human + d) % 3).filter((i) => S.players[i].riichi && !S.players[i].open), han = S.players.filter((p) => p.riichi).length; if (r.length !== 1 || han !== 1) return;
  const x = soKawa(r[0]); if (!x) return; SOTSU.g = 1; soKaku({ ima: SOTSU });
  setTimeout(() => HAJIMETE.hitotsu('十四　半荘を打つ', { t: 'gen', dai: `${(r[0] - G.human + 3) % 3 === 1 ? '右' : '左'}の人（${seatName(r[0])}）に、当たらない牌を全部さわる`, se: 'リーチが来たので、1回だけ聞きますね。絶対に当たらない牌はどれでしょう。', x }, (m) => { if (m) { SOTSU.f++; soKaku({ ima: SOTSU }); } }), 0);
}
// 捨てた順を、出来事をなぞって作る。席は、0 自分、1 右、2 左
function soKawa(r) {
  const J = [], n = [0, 0, 0], K = HAJIMETE.kensa, me = S.players[G.human].hand.map(tileKind);
  try { for (let e = 1; e <= S.ev; e++) { ex.api_view(e); const q = readState(); q.players.forEach((p, i) => { if (p.river.length > n[i]) { J.push({ i, k: tileKind(p.river[n[i]]), r: i === r && !!(p.rflag[n[i]] & 2) }); n[i] = p.river.length; } }); } } finally { ex.api_refresh(); S = readState(); }
  if (!J.some((y) => y.r) || J.some((y) => y.k > 26) || Math.max(...n) > 14 || me.some((k) => k > 26)) return '';
  const h = (i) => (i - G.human + 3) % 3, x = `${h(r)} ${J.map((y) => h(y.i) + K.kaki([y.k]) + (y.r ? '*' : '')).join(' ')}/${K.kaki(me)}`, g = K.genYomu(x);
  return me.some((k) => g.anzen.has(k)) ? x : '';
}
// アガリの書き方（hajimete.js の agariYomu が読む形）。役満と11ハンから上は聞かない
function soAgari(v) {
  const w = v.wins[0]; if (!w || w.yakuman || w.han > 10 || v.shurui === '手詰まり') return ''; const d = w.dora, Y = w.yaku.filter((y) => y.han !== 0); if (Y.some((y) => !y.han)) return '';
  const x = `${+(v.oya === w.seki)}${+w.tsumo}${d.omote}${d.aka}${d.hana}${d.ura} ${Y.map((y) => y.name.replace(' ', '') + (y.han > 1 ? y.han : '')).join(' ')}`; return [d.omote, d.aka, d.hana, d.ura].some((n) => n > 9) || HAJIMETE.kensa.agariYomu(x).han !== w.han ? '' : x;
}
// チップの出どころ。一発・裏ドラ・白ぽっちだけなら、申告に入れて聞く。華牌四枚などが混ざる時と、飛びの分がある時は、点だけを聞く
const soUchi = (v, name) => v.chipUchi[v.wins[0].seki].reduce((a, q) => a + (q.name === name ? q.n : 0), 0) / (v.wins[0].tsumo ? 2 : 1), soPocchi = (v) => soUchi(v, '白ぽっち');
function soChip(v, x) { const L = v.chipUchi[v.wins[0].seki], A = HAJIMETE.kensa.agariYomu(x), p = soPocchi(v); return L.every((q) => ['一発', '裏ドラ', '白ぽっち'].includes(q.name)) && soUchi(v, '一発') + soUchi(v, '裏ドラ') === A.chip && (p === 0 || p === 1); }
function soKekka() {
  const v = zanKyoku(S, zanX(), zanCond, zanNames(), ZH.live().half.kiya), ask = ZH.askYame(), kg = zanKagi(), jibun = v.wins.length && v.wins[0].seki === G.human, x = SOTSU.q !== kg && window.HAJIMETE && (jibun || SOTSU.h < 2) ? soAgari(v) : '';
  const miseru = () => {
    const act = ask ? [{ id: 'yameru', text: v.wins.length || v.nagashi >= 0 ? '和了やめで終わる' : 'テンパイやめで終わる', go: () => zanNext(1) }, { id: 'tsuzuku', text: '続ける', go: () => zanNext(0) }] : [{ id: 'tsugi', text: '次へ', go: () => zanNext(0) }];
    act.push({ id: 'taku', text: '卓を見る', go: () => { closeSheet(); draw(); } }); window.zanResult(zanSheet('zkyoku'), v, act);
  };
  SOTSU.q = kg; if (x && !jibun) SOTSU.h++; soKaku({ ima: SOTSU }); if (!x) { miseru(); return; }   // 相手のアガリを聞くのは、1半荘に2回まで
  const w = v.wins[0], hito = w.seki === G.human ? 'あなた' : seatName(w.seki);
  if (!HAJIMETE.hitotsu('十四　半荘を打つ', { t: 'ten', dai: `${hito}のアガリ`, se: jibun ? 'アガりましたね。画面が数える前に、申告してみましょう。' : SOTSU.h > 1 ? `今度は${hito}のアガリです。これも、代わりに申告してみましょう。` : `${hito}がアガりました。練習なので、代わりに申告してみましょう。`, x, hoka: soPocchi(v), hon: soChip(v, x) && w.saki !== false ? v.honba : 0, s: [soChip(v, x) ? 'sin' : 'ten'], mi: v.oya !== w.seki && !w.tsumo ? 0 : 2 }, (m) => { if (m) { SOTSU.d++; soKaku({ ima: SOTSU }); } miseru(); })) miseru();
}
function soOwari() {
  hajiShirushi('han', 2);   // 精算の問の途中で閉じても、打ち切った事は残す
  const v = zanHan(zanEnd, zanNames()), t = v.tenMae, j = (i) => (G.human + i) % 3, x = [0, 1, 2].map((i) => t[j(i)] / 1000).concat([0, 1, 2].map((i) => v.chip[j(i)])).join(), A = window.HAJIMETE && HAJIMETE.kensa.owaYomu(x), ok = A && new Set(t).size === 3 && [0, 1, 2].every((i) => A.mai[i] === v.score[j(i)]);
  const miseru = () => window.zanOwari(zanSheet('zowari'), v, [{ id: 'tsugi', text: '次へ', go: soShime }]);
  if (!ok || !HAJIMETE.hitotsu('十四　半荘を打つ', { t: 'owa', dai: '半荘の精算', se: '半荘が終わったので、最後の精算も、自分で言ってみましょう。', x }, (m) => { if (m) { SOTSU.d++; soKaku({ ima: SOTSU }); } miseru(); })) miseru();
}
// 4つとも0の半荘が2回続いたら、卒業
function soShime() {
  closeSheet(); const L = [], o = soYomu(), h = SOTSU, kirei = !(h.a || h.b || h.c || h.d), ren = kirei ? (o.ren || 0) + 1 : 0;
  if (h.a) L.push('ミオに聞いた所は、五・七・八で、もう一度見られますよ。');
  if (h.b) L.push('切れない牌をさわった所があったので、八と十三を、もう一度どうぞ。');
  if (h.c) L.push('当たりの牌を見送った所があったので、三と八で確かめましょう。');
  if (h.d) L.push('点か精算で迷った所は、九から十一で、もう一度どうぞ。');
  if (h.f) L.push('当たらない牌で迷ったので、十二で河の見方を確かめましょう。');
  if (kirei) L.unshift(ren > 1 ? '二回続けて、聞かずに、迷わずに打ち切りました。' : '聞かずに、迷わずに打ち切れたので、次も同じように打てたら卒業です。');
  hajiShirushi('han', ren > 1 ? 1 : 2); soKaku({ ren, ima: null }); SOTSU = soZero();
  HAJIMETE.shimekukuri('十四　半荘を打つ', ren > 1 ? '卒業です。これからは、いつもの卓で待っています。' : '一半荘、最後まで打ち切りましたね。', L, [['目次へ', hajiKaeru], ['もう一半荘', () => { zanEnd = null; hajiHajime(); }]]);
}
// ---- 十二「当たらない牌」を、本物の卓で聞く（zan/?mondai=1 の中。点差の問題集と同じ器）
//   問も言葉も合否も「はじめての卓」（hajimete.js）の物のまま。ここでは卓を敷き、牌をさわった事を渡し、付いた印を写すだけ
const HAJI_JITSU = MON_ON && {
  on: false, L: null, moto: null,
  // 場面を、画面が読む形にする。kawa[席]＝[種類, 宣言牌, 通った牌]。ドラは、手にも河にも無い牌を選ぶ
  ba({ te, kawa, oya, r }) {
    let haku = 0; const na = (k) => k === 24 && ++haku > 3 ? 'pocchi' : (k < 9 ? k + 1 + 'p' : k < 18 ? k - 8 + 's' : k < 20 ? (k === 18 ? '1m' : '9m') : Object.keys(MON_HAI)[k - 20]), n = (k) => te.filter((x) => x === k).length + kawa.flat().filter((x) => x.k === k).length;
    const D = Array.from({ length: 27 }, (_, i) => (i + te[0] * 5 + te[4]) % 27).filter((k) => !n(k) && !n(HAJIMETE.kensa.tsugiDora(k))), d = D.length ? D[0] : [...Array(27).keys()].find((k) => n(k) < 4), seki = {}, mochiten = {};
    MON_SEKI.forEach((s, i) => { const ri = i === r; seki[s] = { oya: i === oya, riichi: ri, naki: [], nuki: [], kawa: kawa[i].map((x) => ({ hai: na(x.k), riichi: x.ri })) }; mochiten[s] = ri ? 49000 : 50000; });
    const s = monState({ tehai: te.slice(0, -1).map(na), tsumo: na(te[te.length - 1]), dora_hyouji: [na(d)], seki, honba: 0, kyotaku: 1000, nokori: Math.max(8, 61 - kawa.flat().length), kyoku: '東1局' }, { mochiten }); s.ten.kiya = oya; return s;
  },
  // hako＝「はじめての卓」の枠、btn(k)＝その牌の釦（隠した手牌の側）
  miseru(hako, x) {
    let s0; try { s0 = this.ba(x); } catch (e) { return; }   // 卓にできない場面なら、前の板のまま聞く
    this.shiku(hako, x, s0);
  },
  // 本物の卓を敷く。同じ問の中では、2回目からは中身だけ替える
  shiku(hako, x, s0, onaji) {
    const h = document.documentElement;
    if (!$('hajicss')) { const c = el('link'); c.id = 'hajicss'; c.rel = 'stylesheet'; c.href = 'zan_hajimete.css?' + this.v; c.onload = () => this.on && this.oku(); document.head.append(c); }
    if (!this.on) { this.on = true; this.moto = { page: Mon.page, menu: $('menubtn').textContent, inert: document.querySelector('.app').inert }; if (!this.ki) { this.ki = 1; this.hiku(); } }
    const q = (n) => hako.querySelector(n); this.hako = hako; this.x = x; Mon.page = 'haji'; h.classList.add('hajijitsu'); hako.classList.add('jitsu'); setText($('menubtn'), 'やめる'); document.querySelector('.app').inert = false; $('mio').classList.remove('on'); $('monp').classList.remove('on'); const a = $('monans'); if (a) a.remove();
    sel = -1; mode = null; myDrawn = -1; handSig = ''; if (!onaji) G.handNo++; const ugoki = onaji && window.HAKOBU ? HAKOBU.mae(S, s0) : null; S = s0; doraSig = G.handNo + ':' + S.dora.length; if (!onaji) relayout(); draw(); if (ugoki) HAKOBU.ugoku(ugoki, 400); this.utsusu(); this.oku(); if (onaji) return;
    if (this.mi) this.mi.disconnect(); this.mi = new MutationObserver(() => { if (this.on) { this.utsusu(); this.oku(); } }); [q('.kdai'), q('.kbtn')].forEach((e) => e && this.mi.observe(e, { childList: true })); this.mi.observe(hako.querySelector('.khand'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  },
  // 手牌をさわったら、隠した側の同じ牌を押す
  hiku() {
    if (window.HAKOBU) { const f = HAKOBU.hajimari; HAKOBU.hajimari = () => { if (!this.on) f(); }; }   // 場面を敷くたびに、供託の棒を置く動きは出さない
    $('hand').addEventListener('click', (e) => { const b = this.on && e.target.closest('.tilebtn'); if (!b || b.dataset.ht === undefined) return; e.stopImmediatePropagation(); const t = this.x.Z ? this.hako.querySelectorAll('.khand > button')[[...document.querySelectorAll('#hand .tilebtn[data-ht]')].indexOf(b)] : this.kage(zanKind(+b.dataset.ht)); if (t) t.click(); }, true);
    $('menubtn').addEventListener('click', (e) => { if (!this.on) return; e.stopImmediatePropagation(); const b = this.hako.querySelector('.kobi .kshizu'); if (b) b.click(); }, true);
    const d = drawHand; drawHand = () => { d(); if (this.on) { this.utsusu(); this.oku(); } }; const a = drawActions; drawActions = () => { a(); if (this.on) { $('info').replaceChildren(); $('actr').replaceChildren(); $('actl').replaceChildren(); } };
  },
  kage(k) { return [...this.hako.querySelectorAll('.khand > button')].find((b) => b.k === k); },
  // 印・揺れ・読み・通った牌の線を、卓の牌へ写す
  utsusu() {
    if (!this.on) return; if (this.x.Z) { this.narabe(); return; }
    document.querySelectorAll('#hand .tilebtn[data-ht]').forEach((b) => { const k = zanKind(+b.dataset.ht), o = this.kage(k); if (!o) return; b.classList.toggle('hajiok', o.classList.contains('on')); const f = o.classList.contains('furu'); if (f !== b.classList.contains('hajifuru')) b.classList.toggle('hajifuru', f); });
    this.yomi();
    ['riverM', 'riverR', 'riverL'].forEach((id, i) => { const c = document.querySelectorAll(`#${id} .cell`); this.x.kawa[i].forEach((x, j) => { if (c[j]) c[j].classList.toggle('hajitoota', !!x.ato); }); });
  },
  yomi() {
    hajiJi(); let mk = -1; document.querySelectorAll('#hand .tilebtn[data-ht]').forEach((b) => { const k = zanKind(+b.dataset.ht), i = b.querySelector('.hji'); if (i && k > 19 && k === mk) i.textContent = ''; mk = k; });   // 同じ字は、初めの1枚だけ読みを添える
  },
  // ---- 引いて捨てる場面（四・五・六・八・十三）。進み方は hajimete.js の taku のまま。Z（手牌・引いた牌・3人の河・鳴いた組・抜いた華牌）を、そのつど卓へ写す
  // 牌の番号は、場所が動いても同じ牌なら同じにする（卓は番号で1枚ずつ見分ける）
  // 卓に写せない時は、前の小さな卓に戻して、そのまま進む
  taku(hako, Z, b) { if (this.dame === Z || !hako || !hako.isConnected) return; try { this.utsu(hako, Z, b); } catch (e) { this.dame = Z; this.tojiru(); console.error(e); } },
  utsu(hako, Z, b) {
    const onaji = this.on && this.x && this.x.Z === Z, mae = onaji ? this.x.hai : [], hai = [], A = Z.agari;
    const oku = (p, k) => { const o = { p, k, t: -1 }; hai.push(o); return o; }, te = Z.te.map((k) => oku('h', k)), ts = A ? oku('t', A.poc ? 28 : A.k) : Z.t >= 0 ? oku('t', Z.t) : null;
    const kw = Z.kawa.map((L, j) => L.map((y) => oku('k' + j, y.k))), nk = Z.naki.map((M) => M.map((k) => oku('n', k))), hn = Z.nuki.map((k) => oku('n', k));
    const nokori = mae.slice(), toru = (o, f) => { const i = nokori.findIndex((y) => y.k === o.k && f(y)); if (i >= 0) o.t = nokori.splice(i, 1)[0].t; }; hai.forEach((o) => toru(o, (y) => y.p === o.p)); hai.forEach((o) => { if (o.t < 0) toru(o, () => true); });
    const dora = onaji ? this.x.dora : this.erabu(Z, b), used = new Set([dora, ...hai.map((o) => o.t)]), ban = (k) => (k === 28 ? [99] : k === 27 ? [108, 109, 110, 111] : [0, 1, 2, 3].map((i) => k * 4 + i)); hai.forEach((o) => { if (o.t < 0) { const L = ban(o.k); o.t = L.find((t) => !used.has(t)) ?? L[0]; used.add(o.t); } });
    const ri = Z.ri === 2 && !A, seki = {}, ten = {}; MON_SEKI.forEach((s, i) => { seki[s] = { oya: !i, riichi: !i && ri, naki: [], nuki: [], kawa: [] }; ten[s] = !i && ri ? 49000 : 50000; });
    const s = monState({ tehai: ['1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '1s', '2s', '3s', '4s'], tsumo: '6s', dora_hyouji: ['9s'], seki, honba: 0, kyotaku: ri ? 1000 : 0, nokori: 61 - Z.kawa.flat().length - Z.nuki.length - Z.naki.length - (A && A.ron ? 1 : 0), kyoku: '東1局' }, { mochiten: ten }), id = (o) => o.t;
    s.dora = [dora]; s.ten.kiya = 0; s.monHai = {}; s.pdrawn = ts ? ts.t : -1; s.lastWho = Z.mae === undefined ? -1 : Z.mae;
    s.players.forEach((p, i) => { p.river = kw[i].map(id); p.rflag = Z.kawa[i].map((y) => (y.yoko ? 2 : 0)); if (i) { p.nHand = Z.te_ban === i && Z.mae !== i && !A ? 14 : 13; p.hand = Array(p.nHand).fill(-1); return; }
      p.hand = te.concat(ts || []).map(id); p.nHand = p.hand.length; p.melds = nk.map((M) => ({ type: 0, from: Z.nakiJ || 1, tiles: M.map(id) })); p.menzen = !nk.length; p.pulled = hn.map(id); p.nFlower = hn.length; });
    s.opts.tiles = s.players[0].hand.map((t) => ({ ...s.opts.tiles[0], t }));
    // 並べ方。アガった時は、組ごとに分け、来た牌（組の中の最後の同じ牌）に枠を付ける
    let jun = te.concat(ts || []).map((o, n) => ({ t: o.t, kugi: Z.kugi.has(n) })); if (A) { const L = te.slice(); jun = []; let i0 = -1; const F = A.G.flat(); F.forEach((k, n) => { if (k === A.k) i0 = n; }); let n = 0; A.G.forEach((M) => M.forEach((k, m) => { const o = n === i0 ? ts : L.splice(L.findIndex((y) => y.k === k), 1)[0]; jun.push({ t: o.t, kugi: !m && n > 0, atari: n === i0 }); n++; })); }
    const kagi = JSON.stringify([s.players, s.pdrawn, s.lastWho, jun]); if (onaji && kagi === this.x.kagi) { this.utsusu(); this.oku(); return; }   // 卓が替わっていなければ、描き直さない（牌が飛ぶ動きを止めない）
    this.shiku(hako, { Z, kagi, hai, dora, jun, kawa: Z.kawa }, s, onaji); if (!onaji) { const k = hako.querySelector('.hkoe'); if (k) hako.querySelector('.knaka').append(k); }
  },
  // ドラの表示牌は、この場面に出ない牌で、ドラも出ない物（まだ習っていない所で、点の話が混ざらないように）
  erabu(Z, b) { const K = (x) => HAJIMETE.kensa.K(x || ''), n = new Set([Z.te, K(b.hiku), K(b.hoka), K(b.sute), ...Z.kawa.map((L) => L.map((y) => y.k)), K(b.pon), K(b.poc), b.poc ? [24] : []].flat()), D = [...Array(27).keys()]; const te = new Set([...Z.te, ...K(b.hiku)]); return (D.find((k) => !n.has(k) && !n.has(HAJIMETE.kensa.tsugiDora(k))) ?? D.find((k) => !n.has(k) && !te.has(HAJIMETE.kensa.tsugiDora(k))) ?? D.find((k) => k !== 24 && !te.has(k) && !te.has(HAJIMETE.kensa.tsugiDora(k))) ?? 0) * 4; },
  narabe() {
    const box = $('hand'), M = new Map([...box.querySelectorAll('.tilebtn[data-ht]')].map((b) => [+b.dataset.ht, b])), L = this.x.jun.map((o) => M.get(o.t)); if (L.some((b) => !b)) return; const kage = this.hako.querySelectorAll('.khand > button'), at = [...box.children].filter((e) => M.get(+e.dataset.ht) !== e), ima = [...box.querySelectorAll('.tilebtn[data-ht]')];
    if (L.some((b, i) => b !== ima[i])) box.replaceChildren(...L, ...at);
    L.forEach((b, i) => { const o = this.x.jun[i], g = kage.length === L.length ? kage[i].classList : null, f = !!g && g.contains('furu'); b.classList.toggle('hajikugi', o.kugi); b.classList.toggle('hajiok', !!o.atari); b.classList.toggle('sel', !!g && g.contains('on')); b.classList.toggle('drawn', i === L.length - 1 && L.length % 3 === 2 && !this.x.Z.agari); if (f !== b.classList.contains('hajifuru')) b.classList.toggle('hajifuru', f); });
    box.classList.toggle('hajisasu', this.hako.querySelector('.khand').classList.contains('sasu')); this.yomi();
  },
  // ミオの言葉は左下、題と「次へ」は右下の空いた所へ。縦に固定した時は、言葉を真ん中の上、題と釦を手牌の下へ
  oku() {
    const q = (n) => this.hako.querySelector(n), H = vRect(this.hako), r = (e) => { const x = vRect(e); return { l: x.left - H.left, t: x.top - H.top, r: x.right - H.left, b: x.bottom - H.top, w: x.width, h: x.height }; }, set = (e, o) => { if (e) Object.assign(e.style, { left: '', right: '', top: '', bottom: '', width: '' }, o); }, px = (n) => `${Math.round(n)}px`;
    const L = r($('bandL')), R = r($('bandR')), te = r($('hand')), k = q('.kse'), i = q('.kita'), b = q('.kbtn'), W = H.width, h = H.height; if (!k || !te.w) return;
    const dd = q('.kdai'); if (dd && !dd.children.length) dd.replaceChildren(...dd.textContent.split(/(?<=[　、])|(?=牌を)/).map((t) => el('span', '', t)));   // 言葉の途中で折れないように
    const me = [...document.querySelectorAll('#center .ficon, .ficon')].map(r).filter((x) => x.w), hd = me.find((x) => x.l < W / 2), mg = me.find((x) => x.l > W / 2);
    if (isLand()) { const y = r($('hand').querySelector('.t')), kabe = (hd ? Math.min(hd.l, L.l) : L.l) - 22, ue = y.t - y.h * .17 - 17; set(k, { left: px(Math.max(20, kabe)), width: px(L.r - Math.max(20, kabe) - 8), bottom: px(h - ue) }); set(b, { left: px(R.l + 6), width: px(Math.max(96, Math.min(W < 640 ? 104 : 150, R.w))), bottom: px(h - ue) }); set(i, { left: px(Math.max(20, kabe)), width: px(Math.min(W / 2 - 90, ...[...document.querySelectorAll('#riverL .t')].map((e) => r(e).l)) - Math.max(20, kabe) - 8), top: px(r($('table')).t + 8) }); }
    else { set(k, { left: '78px', right: '78px', top: px(48), width: 'auto' }); set(i, { left: '16px', right: '16px', top: px(te.b + 14) }); set(b, { left: '16px', right: '16px', top: px(te.b + 48), width: 'auto' }); }
  },
  tojiru() {
    if (!this.on) return; this.on = false; if (this.mi) this.mi.disconnect(); document.documentElement.classList.remove('hajijitsu'); $('hand').classList.remove('hajisasu'); this.hako.classList.remove('jitsu'); ['.kse', '.kita', '.kbtn'].forEach((n) => { const e = this.hako.querySelector(n); if (e) e.removeAttribute('style'); }); Mon.page = this.moto.page; setText($('menubtn'), this.moto.menu); document.querySelector('.app').inert = true; $('mio').classList.add('on');
  },
  v: document.currentScript ? document.currentScript.src.split('?')[1] || '' : '',
};
if (HAJI_JITSU) window.HAJI_JITSU = HAJI_JITSU;
