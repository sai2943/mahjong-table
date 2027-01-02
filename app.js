'use strict';
// 月待（ロケット五等サンマ）。エンジン（engine.js の中の WebAssembly）は、研究用シミュレータと同じ C++ のコード。
// 画面は、エンジンが返す「状態」を描くだけで、ルールの判定は1つも持たない。

const APP_VER = '1.06.975';      // アプリの版。直して公開するたびに 0.01 上げる
// 公開の直後、端末に前の版の入口（index.html）が残っていると、アガった後の帯と「習う」が開かず、設定の「決まり」に釦が出ない。1つの版につき1度だけ、入口を取り直して開き直す
if (!window.OBI || !document.getElementById('miohon') || !document.getElementById('miofuda') || !document.getElementById('pol1sg')) {
  const IRINAOSHI = 'tsuki.irinaoshi';
  const yomu = () => {   // 帯と、帯が使う月とサイコロの部品を、自分で読む（局後の画面が出ないと、次の局へ進めないため）
    [...(typeof YAMA === 'undefined' ? ['yamaba'] : []), ...(window.OBI ? [] : ['obi'])].forEach((n) => { const c = document.createElement('link'), j = document.createElement('script'); c.rel = 'stylesheet'; c.href = `${n}.css?v=${APP_VER}`; j.src = `${n}.js?v=${APP_VER}`; j.async = false; document.head.append(c, j); });
  };
  let mada = false; try { mada = sessionStorage.getItem(IRINAOSHI) !== APP_VER; if (mada) sessionStorage.setItem(IRINAOSHI, APP_VER); } catch (e) { mada = false; }
  if (!window.OBI || typeof YAMA === 'undefined') yomu();   // 先に読む。入口の取り直しが遅い時や来ない時も、局後の画面は出る
  if (mada) fetch(location.href, { cache: 'reload' }).then((r) => (r.ok ? r.text() : '')).then((t) => { if (t.includes('id="miofuda"') && t.includes('id="pol1sg"')) location.reload(); }).catch(() => {});   // 新しい入口が手に入った時だけ開き直す
}
const ENGINE_VER = 'c13b8';
const RULE = 'rocket5';       // ルール（1.04 から記録・依頼に入れる。古い行に印が無ければ rocket5 と読む）  // エンジンの版（記録に入れて、打ち直しに使う。エンジンを変えたときだけ上げる）
const ST = { STATUS: 0, DEALER: 1, HONBA: 2, KYOTAKU: 3, HUMAN: 4, LEFT: 5, NIND: 6, DORA: 7, URA: 13, PKIND: 19, PTILE: 20, PFROM: 21, PDRAWN: 22, PAFTER: 23,
  SUG_TILE: 24, SUG_FLAGS: 25, SUG_KAN: 26, SUG_PON: 27, NDECS: 28, NKANS: 29, RTYPE: 30, NWIN: 31, WINNER: 32, LOSER: 34, NEXT_DEALER: 35, NEXT_HONBA: 36,
  KY_AFTER: 37, NAGASHI: 38, TEZUMARI: 39, DELTA: 40, TENPAI: 43, EVCOUNT: 46, LASTWHO: 47, SUG_PULL: 48, MANUAL: 49, PKAN: 50, DECPOS: 51, TEZSEL: 52, TEZWHO: 53, PLAYER: 64, PL_SIZE: 160, P_FLAGS: 0, P_NHAND: 1, P_HAND: 2, P_NMELD: 16, P_MELD: 17,
  P_NPULL: 41, P_PULL: 42, P_NRIVER: 54, P_RIVER: 55, P_RFLAG: 95, P_TENPAI: 135, P_NNORTH: 136, P_NFLOWER: 137, P_NHARU: 138, OPT: 544, O_N: 0, O_SHANTEN: 1,
  O_NANKAN: 2, O_ANKAN: 3, O_NKAKAN: 7, O_KAKAN: 8, O_ANY: 12, O_OPEN_OK: 13, O_DORA: 14, O_TILE: 16, O_TSIZE: 6, WIN: 660, W_SIZE: 20, CAT: 700, DECL: 800, D_SIZE: 140, SIZE: 1080 };
// 和了の申告の内わけ（エンジンの Decl と同じ並び）
const D = { NATSU: 0, AKI: 1, FUYU: 2, RANK0: 3, HAN0: 4, MULT: 5, G5P: 6, G5S: 7, B5: 8, NORTHS: 9, NORTH4: 10, AKI1: 11, AKI2: 12, NOMOTE: 13, OMOTE: 14, NURA: 26, URA: 27,
  RED: 39, GOLD: 40, PURPLE: 41, IRO: 42, BONUS: 43, RANKSHUGI: 44, SANBAI: 45, HARU: 46, FUYUCHIPS: 47, KMAIN: 48, KSIDE: 49, DICE: 50, RIGHTS: 51, NROLL: 52, ROLL: 53,
  NFLIP: 69, FLIP: 70, ALMKIND: 90, FROM: 91, HONBA: 92, KYOTAKU: 93, PAID: 94, NYAKU: 103, YAKU: 104, FUYUHITS: 128, NFL: 129, OK: 130 };

const KIND_JA = ['1筒', '2筒', '3筒', '4筒', '5筒', '6筒', '7筒', '8筒', '9筒', '1索', '2索', '3索', '4索', '5索', '6索', '7索', '8索', '9索', '一萬', '九萬',
  '東', '南', '西', '北', '白', '發', '中', '春', '夏', '秋', '冬'];
const kasaneYm = (n) => ({ 2: 'ダブル役満', 3: 'トリプル役満' }[n] || `${n}倍役満`);   // 役満が重なった時の名前
const YAKU_JA = ['リーチ', 'ダブルリーチ', 'オープンリーチ', '一発', 'ツモ', '平和', '一盃口', 'タンヤオ', '役牌', '海底・河底', '嶺上開花', '槍槓', '七対子', '4枚使いの七対子',
  '対々和', '三暗刻', '三色同刻', '三槓子', '小三元', '混老頭', '一気通貫', '三連刻', '三風', '二盃口', '混一色', 'チャンタ', '清一色', '純チャン', '小車輪', '国士無双',
  '四暗刻', '九蓮宝燈', '大三元', '字一色', '緑一色', '清老頭', '小四喜', '大四喜', '四槓子', '天和', '地和', '人和', '大車輪', '萬子の混一色', '四連刻'];
const RANK_JA = ['', '満貫', '跳満', '倍満', '三倍満', '役満', '5倍満', '6倍満'];
// 申告で読み上げる牌の呼び名（ルール表の書き方：4s、5p など）
const KIND_SHORT = ['1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s', '1m', '9m', '東', '南', '西', '北', '白', '發', '中', '春', '夏', '秋', '冬'];
const RIGHT_JA = [[1, '4華'], [2, '8華（2回）'], [4, '4北'], [8, '即ポ'], [16, '本役満'], [32, 'リーのみ'], [64, 'オールスター（面前金ロケ）'], [128, 'オールスター（面前全ロケ）'], [256, '役満払い']];
const CAT_JA = ['素点', '本場', '色牌の祝儀', '一発・裏・ぽっち', '三倍満・役満の祝儀', '春（抜いたとき）', '春（和了）', '冬', '懸賞', 'サイコロ', '供託', 'ノーテン'];
const SPRITE = { cols: 8, pos: {} };
['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 'm1', 'm9', 'east', 'south', 'west', 'north_red',
  'north_gold', 'north_rocket', 'haku', 'pocchi', 'hatsu', 'chun', 'p5g', 'p5r', 's5g', 's5r', 'spring', 'summer', 'summer_rocket', 'autumn', 'winter', 'back']
  .forEach((n, i) => { SPRITE.pos[n] = [i % 8, Math.floor(i / 8)]; });

// ---- 牌 ----
const LANDQ = '(orientation: landscape) and (min-aspect-ratio: 13/10)';
const isLand = () => matchMedia(LANDQ).matches;
// 1.06.3：横の組み方の時、html に land の印を付ける（index.html の「html.land …」の規則が使う。卓の作り直しの規則を、前からの横向きの規則より強くするため）。
//   下の行の「向きが変わったら並べ直す」より先に登録するので、並べ直す時には印が付いている
// 逃げ道：横長でない横向き（iPad など。幅÷高さ が 1.7 以下。1.06.271 までは 1.95 で、667×375 と 736×414 も入っていた）は、1.06.2 の卓の割り付けのまま
const OLDLAYQ = '(max-aspect-ratio: 17/10)';
const newLand = () => isLand() && !matchMedia(OLDLAYQ).matches;
const syncLand = () => document.documentElement.classList.toggle('land', newLand());
syncLand();
matchMedia(LANDQ).addEventListener('change', syncLand);
// iPhone を横にすると、カメラの無い側にも同じ幅の安全域が付く。カメラが左の時は印（caml）を付けて、ロビーの右の余白を詰める。screen.orientation.angle は iOS 16.4 でカメラが右でも 90 を返すので、window.orientation を先に見る
const syncCam = () => document.documentElement.classList.toggle('caml', /iPhone/.test(navigator.userAgent) && (Number.isFinite(window.orientation) ? window.orientation : screen.orientation && screen.orientation.angle) === 90);
syncCam();
window.addEventListener('orientationchange', syncCam); window.addEventListener('resize', syncCam);
matchMedia(OLDLAYQ).addEventListener('change', () => { syncLand(); relayout(); if (S) draw(); });
// 1.06.3：開発版（1.07）の卓の差分をそのまま載せるための、同じ名前の小さい部品。この版は画面を回さないので、枠はそのままの値、字はそのまま入れる
const vRect = (e) => e.getBoundingClientRect();
const setText = (e, t) => { e.textContent = t; };
// 横向き（1.03）：いくつかの部品の置き場所を入れ替える。判定の文とオープンの見せ牌 → 上の帯（#tinfo）、ボタン → 相手の河の下の帯（#bandL・#bandR）、
//   自分の抜き牌 → 手牌の列（#handrow）。縦向きでは元の場所に戻す。相手の顔は drawFaces が場の箱（#center）に置く
// 1.04：上の帯をやめた。ドラ表示・成績 → 左下の枠（#bandL の .bl1）、判定の文 → 右下の枠の説明の箱（.ibox）、自分の副露と抜き牌 → 手牌の列の右（.rgt）。
//   本場・供託・オープンの待ち・自分のリーチの札は drawCenter() が中央の枠に描く
// 卓の並び（1.06.15）：横向きで新しい牌の時は、3席とも同じ並び（手牌の線の右手の端に鳴いた牌、内側に抜き牌の8枠）。形は index.html の「卓の並び」
function newSeat() { return newLand() && document.documentElement.classList.contains('pai'); }
const enS = () => !!window.EN && newSeat();   // 顔・掛け声・セリフの新しい出し方（enshutsu.js）を使う画面
// 相手1席の線：鳴いた牌と手牌の間を牌の幅の半分以上空けて、線の長さに入れる。入らない時は、手牌を詰め（1枚 8px まで）、それでも足りない時だけ、この席の鳴いた牌を縮める（4組の中にカンがある時など）
function lineSeat(box, hand, melds, side) {
  const U = vRect($('center')).width / 6 + 1 / 6, L = vRect(box).height - (side === 'right' ? 5.5 : 0), up = [...hand.children].filter((c) => !c.classList.contains('bk')).length, bk = hand.children.length - up, men = .9, so = .28 * U, gap = melds.children.length ? U * .5 : 0;
  box.style.setProperty('--mk', '1');
  const mh = melds.children.length ? vRect(melds).height : 0, hb0 = Math.min(19, U * .7), hu0 = U, need = (hb, hu) => bk * hb + (up ? up * hu * men + .28 * hu : 0) + (hand.querySelector('.agp') ? .42 * (up ? hu : hb) : 0);
  let k = Math.min(1, (L - mh - gap) / need(hb0, hu0)); const kmin = up ? .72 : bk > 2 ? 8 / hb0 : 11 / hb0;
  if (k < kmin && mh) { k = kmin; box.style.setProperty('--mk', Math.min(1, (L - gap - need(hb0 * k, hu0 * k) - so) / (mh - so)).toFixed(4)); }
  box.style.setProperty('--hp', (hb0 * k).toFixed(2) + 'px'); box.style.setProperty('--hd', Math.min(24, hb0 * 1.35).toFixed(1) + 'px'); box.style.setProperty('--hu', (hu0 * k).toFixed(2) + 'px');
}
function relayout() {
  const land = isLand(), q = (id) => document.getElementById(id);
  document.body.classList.toggle('land', land);
  const top = document.querySelector('.app > .top'), dbox = document.querySelector('.dorabox:has(#dora)');
  if (land) {
    const bl = q('bandL'), br = q('bandR');
    let slot = bl.querySelector('.blslot'), l1 = bl.querySelector('.bl1'), ib = document.querySelector('.aband > .ibox'), rg = q('handrow').querySelector('.rgt');
    if (!slot) slot = bl.appendChild(el('div', 'blslot'));
    if (!l1) l1 = bl.appendChild(el('div', 'bl1'));
    if (!ib) { ib = br.appendChild(el('div', 'ibox')); ib.addEventListener('click', (e) => { if (e.target.closest('button')) return; if (kaiCan()) kaiOpen(); else infoBig(); }); q('info').addEventListener('scroll', markInfoMore); new MutationObserver(markInfoMore).observe(q('info'), { childList: true, subtree: true, characterData: true }); }   // 字が替わるたびに切り直す（牌を選ぶ・リーチを押す、は draw() を通らない）
    if (!rg) rg = q('handrow').appendChild(el('div', 'rgt'));
    if (newLand()) {
      let tm = q('tmid'); if (!tm) { tm = el('div', ''); tm.id = 'tmid'; }   // 1.06.7（上の帯）：局・残り・本場・供託は帯の真ん中に（drawCenter が描く。前は中央の箱の上の段）
      top.prepend(dbox); top.append(tm, q('menubtn'));   // 1.06.7：横長の横向きに上の帯。ドラ表示（6枚まで卓の牌と同じ大きさ）と「ロビー」を置く（前は中央の箱の上の段と左下の枠）
    } else { q('tmid')?.remove(); l1.append(dbox, q('menubtn')); }
    bl.append(slot, l1, q('actl'));
    ib.append(q('info'));
    br.append(ib, q('actr'));
    if (newSeat()) { q('table').append(q('mypull')); rg.append(q('mymeld')); } else rg.append(q('mymeld'), q('mypull'));
    placeBands();
  } else {
    q('tmid')?.remove();
    top.prepend(dbox);
    top.append(q('menubtn'));
    const bot = document.querySelector('main > .bottom');
    bot.prepend(q('openrow2'), q('info'));
    q('actions').append(q('actl'), q('actr'));
    q('handrow').append(q('mymeld'));
    document.querySelector('.zone.zb').append(q('mypull'));
  }
}
// 1.06.7（開発版 T6d の載せ直し）：横長の横向きの対局中は、説明の箱を左下の枠へ、「相談」を上の帯の左端へ（「おまかせ」は無くし、「戻す」は左の帯の「戻」＝swDraw）。右下の枠は宣言のボタンだけにする
//   （帯で卓が下がって右下の枠が低くなり、説明の箱とボタンが縦を取り合って助言の行が欠けた）。振り返り・何切るは今までどおり（左下に矢印、右下に説明）
function placeBands() {
  if (!newLand()) return;
  const q = (id) => document.getElementById(id), bl = q('bandL'), br = q('bandR'), top = document.querySelector('.app > .top'), ib = document.querySelector('.aband > .ibox'), al = q('actl'), tm = q('tmid');
  if (!bl || !br || !ib || !top || !tm) return;
  if (!document.body.classList.contains('review') || newSeat()) {
    if (document.body.classList.contains('review')) { if (al.parentNode !== br) br.insertBefore(al, q('actr')); } else if (al.parentNode !== top) top.insertBefore(al, tm);
    if (ib.parentNode !== bl) bl.append(ib);
  } else {
    if (al.parentNode !== bl) bl.append(al);
    if (ib.parentNode !== br) br.insertBefore(ib, q('actr'));
  }
}
// 説明の箱を押すと、全文を大きく出す（もう一度押すと閉じる）
function infoBig() {
  let o = document.getElementById('infobig');
  if (o) { o.remove(); return; }
  const info = $('info');
  if (!info.textContent.trim()) return;
  o = el('div', '');
  o.id = 'infobig';
  const box = el('div', 'ibig');
  box.innerHTML = info.innerHTML;
  box.querySelectorAll('button').forEach((b) => b.remove());
  o.appendChild(box);
  o.appendChild(el('p', 'ibclose', '押すと閉じます'));
  o.addEventListener('click', () => o.remove());
  document.body.appendChild(o);
}
// 説明の箱に続きがあるか（下の端をぼかす）
function markInfoMore() {
  const ib = document.querySelector('.ibox'), info = $('info');
  info.classList.toggle('tuzuku', !ib && info.scrollHeight > info.clientHeight + 6 && info.scrollTop + info.clientHeight < info.scrollHeight - 6);   // 縦の見直し
  if (!ib) return;
  const cut = fitInfoLines(ib, info);
  ib.classList.toggle('more', cut || (info.scrollHeight > info.clientHeight + 2 && info.scrollTop + info.clientHeight < info.scrollHeight - 2));
}
// 1.06.3：横向きの説明の箱は、行の途中で切らない。低い時は余白を詰め（.tight）、下の端をまたぐ行は、その行の上で切る（切ったら true）
function fitInfoLines(ib, info) {
  info.style.clipPath = info.style.webkitClipPath = '';
  if (!newLand()) { ib.classList.remove('tight'); return false; }
  ib.classList.toggle('tight', ib.clientHeight < 57);
  const ir = info.getBoundingClientRect(), top = ir.top, vb = ib.parentNode && ib.parentNode.id === 'bandL' ? ir.bottom : top + info.clientHeight, rg = document.createRange(), tw = document.createTreeWalker(info, NodeFilter.SHOW_TEXT);
  let y = Infinity;
  const all = [];
  for (let nd; (nd = tw.nextNode());) {
    if (!nd.nodeValue.trim()) continue;
    rg.selectNodeContents(nd);
    for (const r of rg.getClientRects()) { const t = r.top, bt = r.bottom; all.push([t, bt]); if (bt - t > 1 && t > top + 2 && t < vb - .5 && bt > vb + 1.5) y = Math.min(y, t); }
  }
  if (y === Infinity) return false;
  let cut = y - 2;
  // T6f：左下の枠（対局中）では、切る線を「すぐ上の行の下の端から 1.5px 上」より上げない（行の箱が 0.1px ほど重なる時に、上の行の下を 2px を超えて削っていた）
  if (ib.parentNode && ib.parentNode.id === 'bandL') { let pb = -Infinity; for (const [t, bt] of all) if (t < y - 1 && bt > pb) pb = bt; cut = Math.max(cut, Math.min(y, pb - 1.5)); }
  info.style.clipPath = info.style.webkitClipPath = `inset(0 0 ${(vb - cut).toFixed(1)}px 0)`;
  return true;
}
function tileKind(t) { return t < 108 ? t >> 2 : 27 + ((t - 108) >> 1); }
// 種類ごとの枚数 c（長さ27）が、面子だけ（needPair＝false）か、面子と雀頭1つ（true）に分けられるか。順子は筒子（0〜8）・索子（9〜17）だけ
function grpOk(c, needPair) {
  let i = 0;
  while (i < 27 && !c[i]) i++;
  if (i === 27) return !needPair;
  let ok = false;
  if (needPair && c[i] >= 2) { c[i] -= 2; ok = grpOk(c, false); c[i] += 2; if (ok) return true; }
  if (c[i] >= 3) { c[i] -= 3; ok = grpOk(c, needPair); c[i] += 3; if (ok) return true; }
  if ((i <= 6 || (i >= 9 && i <= 15)) && c[i + 1] && c[i + 2]) {
    c[i]--; c[i + 1]--; c[i + 2]--; ok = grpOk(c, needPair); c[i]++; c[i + 1]++; c[i + 2]++;
    if (ok) return true;
  }
  return false;
}
// オープンリーチで見せる牌（このルールは「待ちに関係する牌を全部見せ、ほかは伏せる」）。手（牌の番号）と待ち（種類のビット）から、見せる牌の番号を返す。
// 見せる牌 S＝残り（手−S）が面子（と雀頭）に分かれ、S に待ちの牌を足すと残りの形が全部そろう、いちばん少ない組。見つからなければ openShowAlt（七対子・国士無双・混ざった形。説明できなければ何も見せない。全部を見せて代わりにしない）
const OPEN_SHOW_CACHE = new Map();
function openShow(hand, mask) {
  const tiles = hand.filter((t) => t >= 0 && t < 108).sort((x, y) => x - y);
  const key = tiles.join(',') + '|' + mask;
  if (OPEN_SHOW_CACHE.has(key)) return OPEN_SHOW_CACHE.get(key);
  const h = new Array(27).fill(0);
  tiles.forEach((t) => { h[t >> 2]++; });
  const W = [];
  for (let k = 0; k < 27; k++) if ((mask >>> k) & 1) W.push(k);
  const ks = [];
  for (let k = 0; k < 27; k++) if (h[k]) ks.push(k);
  const sel = new Array(27).fill(0);
  let best = null, bestN = 99;
  const valid = () => {
    const H = h.map((x, k) => x - sel[k]);
    for (const hp of [false, true]) {
      if (!grpOk(H, hp)) continue;
      let ok = W.length > 0;
      for (const w of W) {
        sel[w]++;
        const good = sel[w] + H[w] <= 4 && grpOk(sel, !hp);
        sel[w]--;
        if (!good) { ok = false; break; }
      }
      if (ok) return true;
    }
    return false;
  };
  const rec = (i, n) => {
    if (n >= bestN) return;
    if (i === ks.length) { if (valid()) { bestN = n; best = sel.slice(); } return; }
    const k = ks[i];
    for (let m = 0; m <= h[k]; m++) { sel[k] = m; rec(i + 1, n + m); }
    sel[k] = 0;
  };
  if (W.length) rec(0, 0);
  let res;
  if (best) {
    res = new Set();
    const need = best.slice();
    tiles.forEach((t) => { if (need[t >> 2] > 0) { need[t >> 2]--; res.add(t); } });
  } else res = openShowAlt(h, W, tiles);
  OPEN_SHOW_CACHE.set(key, res);
  return res;
}
// 一般形だけでは全部の待ちを説明できない手で、表にする牌（牌 ID の Set）。待ちを1つずつ、一般形・七対子（同じ牌4枚は2対子）・国士無双で説明する。
// 説明できない待ちがある → 空（全部を伏せる。全部を表にして代わりにしない）。国士無双でしか説明できない待ちがある → 全部（構造上、全部の牌が要る）。
// それ以外 → 一般形で説明できる待ちを全部説明する最小の組と、七対子でしか説明できない待ちの牌1枚の和（同じ枚数の組が複数なら pickIds で1つ）
const YAOCHU = [0, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26];
function openShowAlt(h, W, tiles) {
  if (!W.length) return new Set();
  const n = h.reduce((a, x) => a + x, 0), Wg = [], Wc = [];
  let kokushi = false;
  for (const w of W) {
    if (h[w] >= 4) return new Set();
    h[w]++;
    const g = grpOk(h, true);
    const c = n === 13 && h.every((x) => x % 2 === 0);
    const k = n === 13 && YAOCHU.every((y) => h[y] >= 1) && YAOCHU.reduce((a, y) => a + h[y], 0) === 14;
    h[w]--;
    if (g) Wg.push(w); else if (c) Wc.push(w); else if (k) kokushi = true; else return new Set();
  }
  if (kokushi) return new Set(tiles);
  const ids = (cnt) => { const need = cnt.slice(), r = []; tiles.forEach((t) => { if (need[t >> 2] > 0) { need[t >> 2]--; r.push(t); } }); return r; };
  const one = new Array(27).fill(0);
  Wc.forEach((w) => { one[w] = 1; });
  let sets = [new Array(27).fill(0)];
  if (Wg.length) {   // 一般形で Wg を全部説明する最小の組を、全部集める（openShow の valid・rec と同じ考え。待ちの列だけ Wg）
    const ks = [], sel = new Array(27).fill(0);
    for (let k = 0; k < 27; k++) if (h[k]) ks.push(k);
    let bestN = 99;
    sets = [];
    const valid = () => {
      const H = h.map((x, k) => x - sel[k]);
      for (const hp of [false, true]) {
        if (!grpOk(H, hp)) continue;
        if (Wg.every((w) => { sel[w]++; const good = sel[w] + H[w] <= 4 && grpOk(sel, !hp); sel[w]--; return good; })) return true;
      }
      return false;
    };
    const rec = (i, m) => {
      if (m > bestN) return;
      if (i === ks.length) { if (valid()) { if (m < bestN) { bestN = m; sets = []; } sets.push(sel.slice()); } return; }
      const k = ks[i];
      for (let x = 0; x <= h[k]; x++) { sel[k] = x; rec(i + 1, m + x); }
      sel[k] = 0;
    };
    rec(0, 0);
  }
  return new Set(pickIds(sets.map((s) => [...new Set(ids(s).concat(ids(one)))])));
}
// 候補（牌 ID の列）から1つ：枚数の少ない物、同じ枚数なら昇順にした ID の列が辞書順で最初の物
function pickIds(cands) {
  let best = null;
  for (const c of cands) {
    const L = c.slice().sort((x, y) => x - y);
    let d = best ? L.length - best.length : -1;
    for (let i = 0; d === 0 && i < L.length; i++) d = L[i] - best[i];
    if (d < 0) best = L;
  }
  return best || [];
}
// オープンリーチの席で表にする牌。手が 13−3×面子 枚の時は openShow のまま。
// 抜き・暗槓の補充の直後（14−3×面子 枚）は、エンジンの並び（並べ替える前）の末尾が補充牌なので、それを外した残りで決める。ほかの枚数の時は何も表にしない
function openShowSeat(p) {
  const n = p.hand.length, m = p.melds.length;
  if (n === 13 - 3 * m) return openShow(p.hand, p.tenpai);
  if (n === 14 - 3 * m) return openShow(p.hand.slice(0, -1), p.tenpai);
  return new Set();
}
function tileName(t) {
  if (t < 0) return 'back';
  if (t >= 108) { const k = (t - 108) >> 1, c = (t - 108) & 1; return k === 0 ? 'spring' : k === 1 ? (c === 1 ? 'summer_rocket' : 'summer') : k === 2 ? 'autumn' : 'winter'; }
  const k = t >> 2, c = t & 3;
  if (k < 9) return k === 4 && c === 2 ? 'p5g' : k === 4 && c === 3 ? 'p5r' : 'p' + (k + 1);
  if (k < 18) return k === 13 && c === 2 ? 's5g' : k === 13 && c === 3 ? 's5r' : 's' + (k - 8);
  if (k === 18) return 'm1';
  if (k === 19) return 'm9';
  if (k === 20) return 'east';
  if (k === 21) return 'south';
  if (k === 22) return 'west';
  if (k === 23) return c < 2 ? 'north_red' : c === 2 ? 'north_gold' : 'north_rocket';
  if (k === 24) return c === 3 ? 'pocchi' : 'haku';
  return k === 25 ? 'hatsu' : 'chun';
}
function tileLabel(t) {
  const n = tileName(t), k = tileKind(t);
  const extra = { p5g: '（金）', p5r: '（紫）', s5g: '（金）', s5r: '（紫）', north_red: '（赤）', north_gold: '（金）', north_rocket: '（紫）', summer_rocket: '（紫）' }[n] || '';
  return n === 'pocchi' ? '白ぽっち' : KIND_JA[k] + extra;
}
function tileEl(t, cls) {
  const e = document.createElement('span');
  const [cx, cy] = SPRITE.pos[tileName(t)];
  const nm = tileName(t);
  e.className = 't ' + (cls || '') + (/5g$|_gold$/.test(nm) ? ' gold' : /5r$|_rocket$/.test(nm) ? ' purple' : '');
  e.style.backgroundPosition = `calc(var(--w) * (.5 - ${cx + .5} * var(--zk, 1) + var(--zx, 0))) calc(var(--w) * ((.5 - ${cy + .5} * var(--zv, var(--zk, 1))) * 4 / 3 + var(--zy, 0))), 0 0`;   // 2つめは牌の体の絵（html.pai の時だけ使う）。--zk・--zv・--zx・--zy＝図柄を体の面に合わせる倍率（横・縦）とずれ（前の牌では 1 と 0）
  e.setAttribute('role', 'img');
  e.setAttribute('aria-label', t < 0 ? '伏せた牌' : tileLabel(t));
  e.hai = t;   // どの牌か（冬の当たりで、手牌の中の牌を探す）
  return e;
}
// ---- 牌の絵。図柄（pai_zu.webp）を、牌の体の絵の上に重ねる。体は、手牌 pai_te.png・寝た牌 pai_ne.png（横に寝た牌は _r・_l）・左の相手 pai_hi.png・右の相手 pai_mi.png。
//   絵のファイルを置き換えるだけで替わる（作り方は tools/build_pai.py）。全部読めた時だけ html に pai を付ける（見た目は index.html の「牌の絵」）。1つでも読めなければ、簡単な図形（tiles.png）のまま
const PAI_FILES = ['pai_zu.webp', 'pai_te.png', 'pai_ne.png', 'pai_ne_r.png', 'pai_ne_l.png', 'pai_men.png', 'pai_sok.png', 'pai_hi.png', 'pai_mi.png', 'pai_hi_y.png', 'pai_ura.png'];
const BAN_FILES = ['ban_b.webp', 'tsuki_akarui.webp', 'tsuki_kurai.webp', 'chip_ten.webp'];   // 中央の盤と供託のチップ。先に読んでおくだけ（読めなくても、数字と親の灯りは出る）
const PAI = { st: '', img: null };
function paiShow() { if (PAI.st === 'ok' && !PAI.ban) PAI.ban = BAN_FILES.map((f) => { const x = new Image(); x.src = f; return x; }); const c0 = document.documentElement.classList, was = c0.contains('pai'); c0.toggle('pai', PAI.st === 'ok'); if (was !== c0.contains('pai') && newLand()) { relayout(); if (S && S.players) draw(); } const w = $('paist'); if (w) w.hidden = PAI.st !== 'ng'; }
async function paiYomu() {
  try { PAI.img = await Promise.all(PAI_FILES.map(async (f) => { const x = new Image(); x.src = f; await x.decode(); if (!x.naturalWidth) throw new Error(f); if (/png$/.test(f)) { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(x, -(x.naturalWidth >> 1), 3 - x.naturalHeight); if (!g.getImageData(0, 0, 1, 1).data[3]) throw new Error(f); } /* 途中で切れた絵は、下の方が透明のまま「読めた」事になる */ return x; })); PAI.st = 'ok'; } catch (e) { PAI.st = 'ng'; }
  paiShow();
}
paiYomu();
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// ---- エンジン ----
let ex = null, engMod = null, engBytes = null;   // engBytes＝同じエンジンを別スレッドでも起こすための元のバイト
function engBoot(instance) { ex = instance.exports; ex.__wasm_call_ctors(); ex.api_init(); }
async function loadEngine() {
  engBytes = Uint8Array.from(atob(window.ENGINE_B64), (c) => c.charCodeAt(0));
  engMod = await WebAssembly.compile(engBytes);
  engBoot(await WebAssembly.instantiate(engMod, {}));
}
// 1.06.12：エンジン c12 は、手牌に無い牌を切ろうとした時に、間違った牌を切って進む代わりに、その場で止まる（WebAssembly の例外）。
// 止まったら、エンジンの中身は信用できないので起こし直して undefined を返す。呼び手が、局を始め直すか、元の局を打ち直す
function engTry(fn) {
  try { return fn(); } catch (e) {
    if (!(e instanceof WebAssembly.RuntimeError)) throw e;
    console.error('engine', e);
    engBoot(new WebAssembly.Instance(engMod, {}));
    return undefined;
  }
}
// 画面に出す放銃率。bot どうしの対局で数えた目安なので、小数は出さない。pt＝山の残りなどで実際に合わせた値（千分率）。bot の見積もり pm は、記録と「切り順だけの違い」の判定に使うので、替えない
const pmText = (x) => (x.pt <= 0 ? '0%' : x.pt < 5 ? '1%未満' : `約${Math.round(x.pt / 10)}%`);
function readState() {
  const a = new Int32Array(ex.memory.buffer, ex.api_state(), ST.SIZE);
  const s = { status: a[ST.STATUS], dealer: a[ST.DEALER], honba: a[ST.HONBA], kyotaku: a[ST.KYOTAKU], human: a[ST.HUMAN], left: a[ST.LEFT], dora: [], ura: [],
    pkind: a[ST.PKIND], ptile: a[ST.PTILE], pfrom: a[ST.PFROM], pdrawn: a[ST.PDRAWN], pafter: a[ST.PAFTER], sugTile: a[ST.SUG_TILE], sugFlags: a[ST.SUG_FLAGS],
    sugKan: a[ST.SUG_KAN], sugPon: a[ST.SUG_PON], rtype: a[ST.RTYPE], nwin: a[ST.NWIN], winner: [a[ST.WINNER], a[ST.WINNER + 1]], loser: a[ST.LOSER],
    nextDealer: a[ST.NEXT_DEALER], nextHonba: a[ST.NEXT_HONBA], kyAfter: a[ST.KY_AFTER], nagashi: a[ST.NAGASHI], tezumari: a[ST.TEZUMARI], tezSel: a[ST.TEZSEL], tezWho: a[ST.TEZUMARI] ? a[ST.TEZWHO] : -1,
    delta: [a[ST.DELTA], a[ST.DELTA + 1], a[ST.DELTA + 2]], tenpai: [a[ST.TENPAI], a[ST.TENPAI + 1], a[ST.TENPAI + 2]], ev: a[ST.EVCOUNT], lastWho: a[ST.LASTWHO], sugPull: a[ST.SUG_PULL], manual: a[ST.MANUAL] === 1, pkan: a[ST.PKAN] === 1, decpos: a[ST.DECPOS],
    players: [], opts: null, wins: [], cat: [] };
  for (let i = 0; i < a[ST.NIND]; i++) { s.dora.push(a[ST.DORA + i]); if (a[ST.URA + i] >= 0) s.ura.push(a[ST.URA + i]); }
  for (let i = 0; i < 3; i++) {
    const b = ST.PLAYER + i * ST.PL_SIZE, f = a[b + ST.P_FLAGS];
    const p = { riichi: !!(f & 1), dbl: !!(f & 2), open: !!(f & 4), menzen: !!(f & 8), furiten: !!(f & 16), visible: !!(f & 128), nHand: a[b + ST.P_NHAND], hand: [],
      melds: [], pulled: [], river: [], rflag: [], tenpai: a[b + ST.P_TENPAI], nNorth: a[b + ST.P_NNORTH], nFlower: a[b + ST.P_NFLOWER] };
    for (let j = 0; j < p.nHand; j++) p.hand.push(a[b + ST.P_HAND + j]);
    for (let m = 0; m < a[b + ST.P_NMELD]; m++) {
      const q = b + ST.P_MELD + m * 6, ml = { type: a[q] & 15, from: (a[q] >> 4) - 1, tiles: [] };
      for (let j = 0; j < a[q + 1]; j++) ml.tiles.push(a[q + 2 + j]);
      p.melds.push(ml);
    }
    for (let j = 0; j < a[b + ST.P_NPULL]; j++) p.pulled.push(a[b + ST.P_PULL + j]);
    for (let j = 0; j < a[b + ST.P_NRIVER]; j++) { p.river.push(a[b + ST.P_RIVER + j]); p.rflag.push(a[b + ST.P_RFLAG + j]); }
    s.players.push(p);
  }
  if (s.status === 1) {
    const o = ST.OPT, me = s.players[s.human];
    s.opts = { shanten: a[o + ST.O_SHANTEN], any: a[o + ST.O_ANY], openOk: a[o + ST.O_OPEN_OK] === 1, dora: a[o + ST.O_DORA], ankan: [], kakan: [], tiles: [] };
    for (let i = 0; i < a[o + ST.O_NANKAN]; i++) s.opts.ankan.push(a[o + ST.O_ANKAN + i]);
    for (let i = 0; i < a[o + ST.O_NKAKAN]; i++) s.opts.kakan.push(a[o + ST.O_KAKAN + i]);
    const pt = ex.api_pmt ? new Int32Array(ex.memory.buffer, ex.api_pmt(), 14) : null;   // 画面に出す放銃率（c12f5 から。無いエンジンでは、bot の見積もり pm を出す）
    for (let j = 0; j < a[o + ST.O_N]; j++) {
      const q = o + ST.O_TILE + j * ST.O_TSIZE;
      s.opts.tiles.push({ t: me.hand[j], can: !!a[q], riichi: !!(a[q + 1] & 1), open: !!(a[q + 1] & 2), orule: (a[q + 1] >> 2) & 3, ohan: (a[q + 1] >> 8) & 255, oyh: (a[q + 1] >> 16) & 255, shanten: a[q + 2], uke: a[q + 3], pm: a[q + 4], pt: pt ? pt[j] : a[q + 4], waits: a[q + 5] });
    }
  }
  for (let w = 0; w < s.nwin; w++) {
    const q = ST.WIN + w * ST.W_SIZE, d = ST.DECL + w * ST.D_SIZE;
    const yaku = [];
    for (let y = 0; y < 45; y++) if (y < 32 ? (a[q + 4] >>> y) & 1 : (a[q + 5] >>> (y - 32)) & 1) yaku.push(YAKU_JA[y]);
    const det = { natsu: a[d + D.NATSU], aki: a[d + D.AKI], fuyu: a[d + D.FUYU], rank0: a[d + D.RANK0], han0: a[d + D.HAN0], mult: a[d + D.MULT], g5p: a[d + D.G5P], g5s: a[d + D.G5S],
      b5: a[d + D.B5], norths: a[d + D.NORTHS], north4: a[d + D.NORTH4], aki1: a[d + D.AKI1], aki2: a[d + D.AKI2], omote: [], ura: [], red: a[d + D.RED], gold: a[d + D.GOLD],
      purple: a[d + D.PURPLE], iro: a[d + D.IRO], bonus: a[d + D.BONUS], rankShugi: a[d + D.RANKSHUGI], sanbai: a[d + D.SANBAI], haru: a[d + D.HARU], fuyuChips: a[d + D.FUYUCHIPS],
      kMain: a[d + D.KMAIN], kSide: a[d + D.KSIDE], dice: a[d + D.DICE], rights: a[d + D.RIGHTS], rolls: [], flips: [], almKind: a[d + D.ALMKIND], from: a[d + D.FROM],
      honba: a[d + D.HONBA], kyotaku: a[d + D.KYOTAKU], paid: [], yakuHan: [], fuyuHits: a[d + D.FUYUHITS], nFl: a[d + D.NFL], ok: a[d + D.OK] === 1 };
    for (let j = 0; j < a[d + D.NOMOTE]; j++) det.omote.push({ k: a[d + D.OMOTE + 2 * j], n: a[d + D.OMOTE + 2 * j + 1] });
    for (let j = 0; j < a[d + D.NURA]; j++) det.ura.push({ k: a[d + D.URA + 2 * j], n: a[d + D.URA + 2 * j + 1] });
    for (let j = 0; j < a[d + D.NROLL]; j++) det.rolls.push([a[d + D.ROLL + 2 * j], a[d + D.ROLL + 2 * j + 1]]);
    for (let j = 0; j < a[d + D.NFLIP]; j++) det.flips.push({ t: a[d + D.FLIP + 2 * j], n: a[d + D.FLIP + 2 * j + 1] });
    if (det.fuyu > 0 && ex.api_fuyu) { const v = new Int32Array(ex.memory.buffer, ex.api_fuyu(w), 648); if (v[0] > det.flips.length) det.flips = Array.from({ length: v[0] }, (_, i) => ({ t: v[8 + v[5] * i + 2], n: v[8 + v[5] * i + 3] })); }   // 申告の表は10枚まで。その先は、めくりの列から
    for (let i = 0; i < 3; i++) det.paid.push([a[d + D.PAID + 3 * i], a[d + D.PAID + 3 * i + 1], a[d + D.PAID + 3 * i + 2]]);
    for (let j = 0; j < a[d + D.NYAKU]; j++) det.yakuHan.push({ y: a[d + D.YAKU + 2 * j], han: a[d + D.YAKU + 2 * j + 1] });
    s.wins.push({ who: a[q], rank: a[q + 1], han: a[q + 2], chips: a[q + 3], yaku, dora: a[q + 6], ura: a[q + 7], riichi: a[q + 8], open: a[q + 9], ippatsu: a[q + 10],
      almighty: a[q + 11], fuyu: a[q + 12], tile: a[q + 13], fu: a[q + 14], yakuHan: a[q + 15], tsumo: a[q + 16], riinomi: a[q + 17], dice: a[q + 18], menzen: a[q + 19], det });
  }
  for (let i = 0; i < 3; i++) { const row = []; for (let k = 0; k < 12; k++) row.push(a[ST.CAT + i * 12 + k]); s.cat.push(row); }
  return s;
}

// ---- 対局の記録（この端末の中と、ページのデータ置き場） ----
const LS_KEY = 'rocket5.table.v1';
const LS_NUSHI = 'tsuki.nushi.v1';         // どの対局が、どのログインの人の物か
const LS_ARCH = 'rocket5.table.archive.v1';   // 打った局の控え（この端末）。データ置き場に届かなかった分を、あとで送り直すため
const G = {            // いまの対局
  sid: '', handNo: 0, dealer: 0, honba: 0, kyotaku: 0, totals: [0, 0, 0], human: 0, pol: [147, 147, 147], polv: 147, handPol: null, hint: false, speed: 400, mn: false, handMn: 0, decl: true, oadv: true, oa: 0,
  seed: [0, 0], decs: [], sugs: [], turns: [], kinds: [], undo: 0, hinted: 0, chunk: [], chunkNo: 0, lifetime: null, note: '',
  adv: [],   // 判断ごとの印：8＝切り替えに従った自動の答え、-1＝自分で決めた（ヒントを見たかは記録していない）
  last: null,   // ラストゲーム：{ oya：この人の親が落ちたら終わる（-1＝今すぐ終わる） }。null は宣言なし
  sw: { a: 1, n: 1, p: 1 }, hold: -1, swk: false, swo: false,   // 対局中の切り替え（和・鳴・北。1＝入）、自動で答えない決定の番号、次の局へ持ち越すか、札を開いているか
};
let S = null;          // エンジンの、いまの状態
let sel = -1;          // 選んでいる手牌（牌番号）
let mode = null;       // 'riichi'／'open'：リーチを押して、切る牌を選んでいるところ
let playing = false, skip = false;   // 相手の手を1手ずつ見せている最中か、早送りが押されたか
let skipAt = 0, sheetAt = 0;   // 1.05：局の終わりの演出を押して飛ばせる時刻、結果の画面を押して効く時刻
// 結果の画面の守り：枚が出て 0.4 秒は受けず、押し続けている間は止むまで延ばす。ただし、枚が出て SHEET_MAX で必ず外す（上限が無いと、0.4 秒より短い間隔で押し続ける限り進めない）。
//   短くすると、押し続けたまま次の局へ入って牌を切る。3 秒だと 8 秒押し続けて切れ、4 秒なら切れない（次の局の守り REN_MAX と合わせて 8 秒あまり）
const SHEET_MAX = 4000;
let sheetEnd = 0;
function sheetMamoru() { const t = Date.now(); sheetAt = t + 400; sheetEnd = t + SHEET_MAX; }
let ending = false, endSeq = 0;      // 局が終わって、ロン・ツモの知らせを見せている最中か／何回目の「局の終わり」か（待っている間に次の局が始まったら、古いほうは何もしない）
let mise = 0;   // 何回目の「動きを見せる」か。見せている間に別の局を配ったら、前の分は、その後に何もしない（続けると、同じ局を二重に精算する）
function miseYame() { mise++; playing = false; }
let db = null, dbState = 'wait';
let ARCH = { hands: [], dirty: {} };       // hands＝[{sid, c, ...局の記録}]、dirty＝まだ届いていないかもしれない束（'対局ID-番号'）

// いまの局が、もう記録に入ったか（対局の途中の保存 v・いまの対局 G のどちらでも見られる）。
// 局が終わってから記録するまでの間（相手の最後の動きを見せている間）に閉じられても、開き直した時に続きから記録できるように、「局の途中」はこれで決める
function handSaved(v) {
  const c = Array.isArray(v.chunk) ? v.chunk[v.chunk.length - 1] : null;
  return !!c && c.n === v.handNo && Array.isArray(c.seed) && Array.isArray(v.seed) && c.seed[0] === v.seed[0] && c.seed[1] === v.seed[1];
}
let imaRaw = null, imaKu = '';   // このタブが最後に書いた打ちかけの保存と、その時の局の進み（null＝まだ書いていない、空＝ほかのタブの局を残した）
function saveLocal() {
  nushiTsuke([G.sid]);
  try {
    let o = { sid: G.sid, handNo: G.handNo, dealer: G.dealer, honba: G.honba, kyotaku: G.kyotaku, totals: G.totals, pol: G.pol,
      hint: G.hint, speed: G.speed, mn: G.mn, decl: G.decl, oadv: G.oadv, oa: G.oa, polv: G.polv, handPol: G.handPol, handMn: G.handMn, seed: G.seed, decs: G.decs, sugs: G.sugs, turns: G.turns, kinds: G.kinds, adv: G.adv, sw: G.sw, hold: G.hold, swk: G.swk, swo: G.swo, undo: G.undo, hinted: G.hinted, chunk: G.chunk, chunkNo: G.chunkNo, last: G.last, e: ENGINE_VER, bm: bamenIma(), nk: nokori(), inHand: S ? !handSaved(G) : false };
    // ほかのタブがこの保存を進めていて、このタブは局を進めていない（設定を替えただけ）なら、向こうの局を残し、設定だけを写す
    const kagi = nushiKagi(); if (localStorage.getItem(kagi) !== imaRaw) yokeru(kagi); if (yomenai5.has(kagi)) { kakeru('ima', false); return; }
    const raw = localStorage.getItem(kagi), ku = [G.sid, G.handNo, G.seed, G.decs, G.chunk.length, G.totals, JSON.stringify(G.last || null)].join('|');
    const v = raw && imaRaw !== null && raw !== imaRaw && ku === imaKu ? JSON.parse(raw) : null, yoso = !!(v && v.sid);
    if (yoso) { ['pol', 'polv', 'hint', 'speed', 'mn', 'decl', 'oadv', 'swk'].forEach((k) => { v[k] = o[k]; }); if (o.nk && o.nk.length) v.nk = (v.nk || []).concat(o.nk); o = v; }
    const t = JSON.stringify(o);
    localStorage.setItem(kagi, t);
    imaRaw = yoso ? '' : t; imaKu = ku;
    kakeru('ima', true);
  } catch (e) { kakeru('ima', false); /* 保存できなくても、対局は続ける */ }
}
// 読めない控え（壊れた物と、形の違う物）は、そのままの字で別の名前（元の名前.yomenai.1〜9）へよける。この後に新しい対局が同じ場所へ書いても、消えない
//   yoketa5＝よけた名前、yomenai5＝よけられなかった名前（空きが無い・9つとも埋まった）。よけられない所には、上から書かない
const yoketa5 = [], yomenai5 = new Set();
function yokeru(key) {
  const raw = localStorage.getItem(key); if (!raw) { yomenai5.delete(key); return; }
  try { const v = JSON.parse(raw); if (v === null || (key === LS_ARCH ? Array.isArray(v.hands) : v.sid)) { yomenai5.delete(key); return; } } catch (e) { /* 読めない */ }
  try { const ks = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `${key}.yomenai.${i}`), aru = () => ks.some((k) => localStorage.getItem(k) === raw); if (!aru()) for (const k of ks) if (localStorage.getItem(k) === null) { localStorage.setItem(k, raw); if (localStorage.getItem(k) === raw) break; } if (aru()) { localStorage.removeItem(key); yomenai5.delete(key); yoketa5.push(key); return; } } catch (e) { /* 空きが無い */ }
  yomenai5.add(key);
}
function loadLocal() {
  try { const v = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); return v && v.sid ? v : null; } catch (e) { return null; }
}
function loadArchive() {
  try {
    archRaw = localStorage.getItem(LS_ARCH);
    const v = JSON.parse(archRaw || 'null');
    if (v && Array.isArray(v.hands)) { ARCH = nushiWake(v); ARCH.hands.forEach((h) => archAru.add(h)); }
  } catch (e) { /* 控えが読めなくても、対局は続ける */ }
}
// 記録を減らさない守り：同じ保存先に書く所は1つとは限らない（同じ卓を開いた別のタブ、記録を写した別の端末、前に端末へ書けなかった自分）。
//   端末の控えも保存先の束も、上書きの前に最新を読み、局ごとに合わせてから書く。
//   同じ局＝局の番号・配牌の種・決定の列・収支が同じ（エンジンの版が違うと、同じ決定でも結果が違う事がある）。番号が同じでも中身が違えば別の局なので、両方残す
const recKey = (h) => [h.n, h.seed, h.decs, h.delta].join('|');
function recAwase(a, b) {   // 同じ局 a に、b にだけある欄と打ち比べの結果を足す（どちらにもある物は a を残す）
  for (const k of Object.keys(b)) if (!(k in a)) a[k] = b[k];
  if (Array.isArray(a.ae) && Array.isArray(b.ae)) { const K = new Set(a.ae.map((x) => x[0])), t = b.ae.filter((x) => !K.has(x[0])); if (t.length) a.ae = a.ae.concat(t).sort((x, y) => x[0] - y[0]); }
}
function handsAwase(mine, sto, key) {   // mine に、sto にだけある局を足す。足した数を返す
  const m = new Map(mine.map((h) => [key(h), h])), n = mine.length;
  sto.forEach((h) => { if (!h || typeof h !== 'object') return; const k = key(h), x = m.get(k); if (x) recAwase(x, h); else { m.set(k, h); mine.push(h); } });
  return mine.length - n;
}
let archRaw = null, archNg = false;   // このタブが最後に読み書きした控えの文字（違えば、ほかのタブが書いた）／最後の保存が、空きが無くて書けなかったか
let archAru = new Set();   // 端末の控えに書けている局
const kakenai = { arch: false, ima: false };
function kakeru(k, ok) {   // 控え（arch）と、いまの対局（ima）が端末に書けているか。変わった時だけ、画面の知らせを直す
  const a = archNg; kakenai[k] = !ok; archNg = kakenai.arch || kakenai.ima;
  if (a !== archNg) drawSync();
}
// 控えに書けなかった局は、いまの対局の保存に添える（卓を立って新しい対局を始めても、残る）。次に控えに書けたら、添えるのをやめる
function nokori() { return kakenai.arch ? HOKA.hands.concat(ARCH.hands).filter((h) => !archAru.has(h) && !(h.sid === G.sid && h.c === G.chunkNo)) : undefined; }
// ---- だれの記録か：同じ端末で別の人がログインしても、前の人の局を混ぜない ----
// 対局（sid）ごとに持ち主を覚える。持ち主の印が無い対局（ログインせずに打った物、前の版で打った物）は、次にログインした人の物にする。
//   ログアウトしている間は、最後にログインした人の記録を見せる。ほかの人の分は消さずに、見せない・送らない
const NUSHI = { me: '', own: {} };
let HOKA = { hands: [], dirty: {} };
function nushiYomu() {
  try { const v = JSON.parse(localStorage.getItem(LS_NUSHI) || 'null'); if (v && v.own && typeof v.own === 'object') { NUSHI.own = Object.assign({}, NUSHI.own, v.own); return String(v.me || ''); } } catch (e) { /* 読めなければ、覚えている分だけ */ }
  return '';
}
function nushiKaku(me) { try { localStorage.setItem(LS_NUSHI, JSON.stringify({ me, own: NUSHI.own })); return true; } catch (e) { return false; } }
// 打ちかけの置き場。ほかのタブで別の人に替わったのに、このタブがまだ前の人のままなら、前の人の分の置き場へ書く（替わった人の打ちかけを消さない）
//   ログインせずに開いたタブでも、対局に持ち主の印があれば、その人の分とする
function nushiKagi() { const m = nushiYomu(), o = NUSHI.own[G.sid] || NUSHI.me; return o && m && m !== o ? LS_KEY + '.' + o : LS_KEY; }
const jibunNo = (sid) => !NUSHI.own[sid] || NUSHI.own[sid] === NUSHI.me;
function nushiWake(v) {   // 控えを、自分の分とほかの人の分に分ける。返すのは自分の分
  const m = nushiYomu(); if (!NUSHI.me) NUSHI.me = m;   // ログインの前に開いたタブ：ほかのタブでログインした人と同じ人として扱う
  const a = { hands: [], dirty: {} }, b = { hands: [], dirty: {} };
  v.hands.forEach((h) => { if (h && typeof h === 'object') (jibunNo(h.sid) ? a : b).hands.push(h); });
  Object.keys(v.dirty || {}).forEach((k) => { (jibunNo(k.slice(0, k.lastIndexOf('-'))) ? a : b).dirty[k] = 1; });
  // まだ控えに書けていない、ほかの人の局は、持ち続ける
  const k = new Set(b.hands.map((h) => h.sid + '|' + recKey(h)));
  b.hands.forEach((h) => archAru.add(h));
  HOKA.hands.forEach((h) => { if (!archAru.has(h) && !k.has(h.sid + '|' + recKey(h))) { b.hands.push(h); b.dirty[chunkKey(h.sid, h.c)] = 1; } });
  HOKA = b;
  return a;
}
function nushiTsuke(sids) {   // 持ち主の無い対局に、いまログインしている人の印を付ける
  let uid = db && db.owner;   // つながらない間も、ログインしたままなら、その人の物
  if (!uid) try { const a = JSON.parse(localStorage.getItem('mj_auth') || 'null'); uid = a && a.user && a.user.id; } catch (e) { /* 分からない時は付けない */ }
  if (!uid || (NUSHI.me && uid !== NUSHI.me)) return;
  const n = [...new Set(sids)].filter((s) => s && !NUSHI.own[s]);
  if (!n.length) return;
  const me = nushiYomu() || NUSHI.me; n.forEach((s) => { if (!NUSHI.own[s]) NUSHI.own[s] = uid; }); nushiKaku(me);
}
// ログインした人が、いま見せている人と同じなら true。違えば、その人の記録に切り替えて開き直す
function nushiAu(uid) {
  const ima = nushiYomu(); if (!NUSHI.me) NUSHI.me = ima;   // このタブを開いた後に、ほかのタブでログインした人がいる
  if (!NUSHI.me) { if (nushiKaku(uid)) nushiYomu(); NUSHI.me = uid; return true; }
  if (NUSHI.me === uid) return true;
  saveLocal();   // 新しい持ち主の印を付ける前に書く（置き場は、いまの持ち主で決まる）
  const mae = Object.assign({}, NUSHI.own), o = G.sid && NUSHI.own[G.sid], koko = nushiKagi() === LS_KEY;
  ARCH.hands.forEach((h) => { if (!NUSHI.own[h.sid]) NUSHI.own[h.sid] = uid; });
  if (G.sid && !NUSHI.own[G.sid]) NUSHI.own[G.sid] = uid;
  // 先に、いまの人の打ちかけ（控えに書けていない局も添えてある）をしまえるかを確かめる。しまえなければ、切り替えない
  let ok = !kakenai.ima;
  if (ok && koko && o && o !== uid) try { localStorage.setItem(LS_KEY + '.' + o, localStorage.getItem(LS_KEY)); } catch (e) { ok = false; }
  if (ok && nushiKaku(uid)) { location.reload(); return false; }
  NUSHI.own = mae;
  flash('この端末の空きが足りないので、別のログインに切り替えられません', 8000); $('flash').style.zIndex = 31;   // 受付の上に出す
  return false;
}
// 打ちかけの対局が、ほかの人の物なら、その人の分としてしまい、自分の打ちかけを出す（無ければ、設定だけ引き継いで新しい対局から）
function nushiTaku() {
  const v = loadLocal(), o = v && NUSHI.own[v.sid], K = (x) => LS_KEY + '.' + x;
  if (!NUSHI.me || !o || o === NUSHI.me) return;
  try {
    const mae = localStorage.getItem(K(NUSHI.me));
    localStorage.setItem(K(o), JSON.stringify(v));
    localStorage.setItem(LS_KEY, mae || JSON.stringify(Object.assign({}, v, { sid: newSid(), handNo: 0, dealer: 0, honba: 0, kyotaku: 0, totals: [0, 0, 0], chunk: [], chunkNo: 0, last: null, decs: [], sugs: [], turns: [], kinds: [], adv: [], nk: [], inHand: false })));
    localStorage.removeItem(K(NUSHI.me)); yokeru(LS_KEY);
  } catch (e) { /* 空きが無い時は、下で新しい対局にする */ }
  const w = loadLocal();
  if (w && NUSHI.own[w.sid] && NUSHI.own[w.sid] !== NUSHI.me) nushiAki = true;
}
let nushiAki = false;   // 打ちかけをしまえなかった：ほかの人の対局は続けず、新しい対局から始める
function nushiSb() {   // 「迷った」の印と調べた答えも、自分の分だけにする
  ['L', 'M'].forEach((k) => { SBH[k] = SB[k].filter((x) => x && !jibunNo(x.sid)); SB[k] = SB[k].filter((x) => x && jibunNo(x.sid)); });
}
window.addEventListener('storage', (e) => {   // ほかのタブで、別の人に切り替わった
  if (e.key === LS_NUSHI) nushiMiru();
});
function nushiMiru() {   // 開き直すなら true
  const m = nushiYomu();
  if (!m || m === NUSHI.me) { if (m && !db && dbEnd) connectDb(); return false; }
  if (NUSHI.me) { location.reload(); return true; }
  NUSHI.me = m; if (dbEnd) connectDb();
  return false;
}
function archAwase() {
  const raw = localStorage.getItem(LS_ARCH);
  if (!raw || raw === archRaw) return;
  const u = JSON.parse(raw);
  if (!u || !Array.isArray(u.hands)) return;
  const v = nushiWake(u);
  if (handsAwase(ARCH.hands, v.hands, (h) => h.sid + '|' + recKey(h))) ARCH.hands.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
  ARCH.dirty = Object.assign({}, v.dirty, ARCH.dirty);
  archRaw = raw;
}
function saveArchive() {
  try { if (localStorage.getItem(LS_ARCH) !== archRaw) yokeru(LS_ARCH); } catch (e) { /* 読み出せない時は、下で見る */ }
  if (yomenai5.has(LS_ARCH)) { kakeru('arch', false); return; }
  try { archAwase(); } catch (e) { if (!(e instanceof SyntaxError)) { kakeru('arch', false); return; } /* 壊れた控えとは合わせない。読めないだけの時は、上書きしない */ }
  try {
    // 2000局を越えたら、もう送った局から古い順に外す。まだ送っていない局は4000局まで残す
    let n = ARCH.hands.length - 2000;
    if (n > 0) ARCH.hands = ARCH.hands.filter((h) => !(n > 0 && !ARCH.dirty[chunkKey(h.sid, h.c)] && n--)).slice(-4000);
    const aru = new Set(ARCH.hands.map((h) => h.sid + '|' + recKey(h)));   // 開いている間に持ち主が決まった局を、両方に書かない
    const s = JSON.stringify({ hands: HOKA.hands.filter((h) => !aru.has(h.sid + '|' + recKey(h))).concat(ARCH.hands), dirty: Object.assign({}, HOKA.dirty, ARCH.dirty) });
    localStorage.setItem(LS_ARCH, s);
    archRaw = s; archAru = new Set(HOKA.hands.concat(ARCH.hands)); kakeru('arch', true);
  } catch (e) { kakeru('arch', false); }
}
// いま終わった局と同じ番号の、違う局がもう記録にある（ほかのタブが先に進んだ、端末に書けないまま前に打った）：この先を別の対局として記録する。
//   点と通算はそのまま続ける。同じ番号のまま足すと、成績や振り返りで片方が隠れる
function sidWake() {
  try { archAwase(); } catch (e) { /* 同上 */ }
  const k = recKey({ n: G.handNo, seed: G.seed, decs: G.decs, delta: S.delta });
  if (!ARCH.hands.concat(DBHANDS).some((h) => h.sid === G.sid && h.n === G.handNo && recKey(h) !== k)) return;
  const sid = newSid(), kk = sbHk(sbLive());
  SB.M.forEach((m) => { if (sbHk(m) === kk) m.sid = sid; });   // 「迷った」の印も、一緒に移す
  sbSave();
  if (NUSHI.own[G.sid]) { const me = nushiYomu() || NUSHI.me; NUSHI.own[sid] = NUSHI.own[G.sid]; nushiKaku(me); }
  G.sid = sid; G.chunk = []; G.chunkNo = 0;
}
function chunkKey(sid, c) { return `${sid}-${String(c).padStart(3, '0')}`; }
function writeChunk(sid, c) {
  if (!db) return;
  const key = chunkKey(sid, c), d0 = db;
  nushiTsuke([sid]);
  if (db.owner && NUSHI.own[sid] && NUSHI.own[sid] !== db.owner) return;   // ほかの人の対局は送らない
  const mine = () => ARCH.hands.filter((h) => h.sid === sid && h.c === c).map((h) => { const r = Object.assign({}, h); delete r.sid; delete r.c; return r; });
  if (!mine().length) { delete ARCH.dirty[key]; return; }
  let sent = '';
  const send = async () => {
    const d = d0.doc('logs/' + key);
    for (let i = 0; i < 5; i++) {
      const r = await d.get(), v = r.exists ? r.data() : null;
      if (db !== d0) throw new Error('ログインが替わった');
      if (v && !Array.isArray(v.hands)) throw new Error('束の形が読めない');   // 上書きしない
      const hands = mine();
      sent = JSON.stringify(hands);
      if (v) handsAwase(hands, v.hands, recKey);
      hands.sort((a, b) => (a.n || 0) - (b.n || 0));
      const body = { sid, chunk: c, rule: RULE, engine: ENGINE_VER, updated: new Date().toISOString(), hands };
      if (!d.setIf) { await d.set(body); return; }
      if (await d.setIf(body, r.ver)) return;   // 間に、ほかの所が書いていたら、読み直して合わせ直す
    }
    throw new Error('合わせられなかった');
  };
  writeChain = writeChain.then(send).then(
    () => { if (JSON.stringify(mine()) === sent) delete ARCH.dirty[key]; saveArchive(); if (db === d0) { dbState = 'ok'; drawSync(); } },
    () => { if (db === d0) { dbState = 'err'; drawSync(); } });
}
function newSid() {
  const d = new Date(), z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${Math.random().toString(36).slice(2, 8)}`;
}
let writeChain = Promise.resolve();
let ASK = [];                // 解析の依頼（db の requests）。新しい順
let dbYomi = 0;              // 保存先につなぎに行っている数（ログインし直した時も数える）
let dbEnd = false;            // 保存先の記録を読み終えた（読めなかった時も true）
let DBHANDS = [];            // 保存先（db の logs）にある局。ほかの版へ移すときの「全部コピー」に、この端末にない局も入れる
function saveChunk() {
  if (G.chunk.length === 0) return;
  writeChunk(G.sid, G.chunkNo);
}
function resendDirty() {
  Object.keys(ARCH.dirty).forEach((key) => {
    const i = key.lastIndexOf('-');
    writeChunk(key.slice(0, i), Number(key.slice(i + 1)));
  });
}
// 記録の保存先：Claude の artifact の中なら artifact の保存機能、外（GitHub Pages など）なら Supabase（backend.js、ログインが要る）
let BACKEND = 'none';
async function connectDb() {
  let d0 = null;
  dbYomi++;
  try {
    if (window.claude && window.claude.use) {
      BACKEND = 'claude';
      db = await window.claude.use('db');
    } else if (window.mjBackend && window.mjBackend.configured()) {
      BACKEND = 'sb';
      try { d0 = await window.mjBackend.connect(); } catch (e) { d0 = null; }   // ネットにつながらないときは、この端末だけで続ける
      db = d0 && d0.owner && !nushiAu(d0.owner) ? null : d0;
      nushiTsuke(ARCH.hands.map((h) => h.sid).concat(G.sid));
      drawAcct();
    }
    d0 = db;
    if (!db) { dbState = 'none'; drawSync(); return; }
    dbState = 'ok';
    drawSync();
    if ($('menu').classList.contains('on')) drawMenuStats();
    resendDirty();
    if (window.HIKAE && BACKEND === 'sb') HIKAE.aou();   // 端末の中にしか無い記録（ザンと DUO の半荘など）の控え
    const timer = setTimeout(() => { if (!G.lifetime) drawMenuStats(); }, 10000);
    const snap = await db.collection('logs').get();
    clearTimeout(timer);
    if (db !== d0) return;   // 読んでいる間に、ログアウトした
    let hands = 0, sum = 0;
    DBHANDS = [];
    snap.docs.forEach((d) => {
      const v = d.data() || {};
      (Array.isArray(v.hands) ? v.hands : []).forEach((h) => { if (h && Number.isFinite(h.n)) DBHANDS.push(Object.assign({ sid: v.sid, c: v.chunk }, v.rule && v.rule !== RULE ? { rule: v.rule } : {}, h)); });
      (Array.isArray(v.hands) ? v.hands : []).forEach((h) => { if (h && Array.isArray(h.delta) && Number.isFinite(h.delta[h.hs | 0])) { hands++; sum += h.delta[h.hs | 0]; } });
    });
    G.lifetime = { hands, sum };
    const note = await db.doc('notes/latest').get();
    if (db !== d0) return;
    if (note.exists) { const v = note.data() || {}; G.note = typeof v.text === 'string' ? v.text : ''; }
    drawMenuStats();
    await loadAsks();
  } catch (e) { if (dbState !== 'ok') dbState = 'none'; drawSync(); }
  finally { dbEnd = true; dbYomi--; drawMenuStats(); }
}

// ---- 局の進行 ----
// あなたの席の型（ヒント・振り返りの「ミオの選択」）：相手の型によらず147番。前は 23、相手が2人とも人に近い型なら 127 だった。
//   相手6種の卓で 23 より +0.78±0.07 枚／局、人に近い型2人の卓で 127 より +0.82±0.10 枚／局（± は標準誤差）。次に始める局からで、打ちかけの局と前の記録は、その局の型のまま
const HERO_POL = 147;
// 相手の打ち方で、いま選べる物。147＝いちばん強い（標準）、126＝人に近い、8＝鳴きを警戒する、0＝押すだけ。
//   前の標準（7〜26）など、選べなくなった型を保存していた端末は、標準へ直す（人に近い型の前の番号 120〜127 は 126 へ）。打ちかけの局と記録の局は、その局の型（handPol・rec.pol）のまま
const POL_ERABI = [147, 126, 8, 0];
const polIma = (L) => [0, 1, 2].map((i) => { const x = Array.isArray(L) ? L[i] : 147; return POL_ERABI.includes(x) ? x : x >= 120 && x <= 127 ? 126 : 147; });
function syncHeroPol() { G.pol[G.human] = HERO_POL; }
let heroPolNow = 22;   // いまエンジンに入っている、あなたの席の型（振り返りでは、その局の型）
// 局の始まりの条件（curStart）をエンジンに入れて始め、打ちかけの局なら、打った所まで打ち直す。全部の決定が読めたら true
function beginHand(resume) {   // 打ち直した先が局の終わり（0）でもよい。その時は、開いてから記録する
  for (let i = 0; i < 3; i++) if (!ex.api_set_policy(i, curStart.pol[i])) return false;   // この版に無い打ち方の番号
  heroPolNow = curStart.pol[G.human];
  ex.api_set_manual_north(G.handMn);
  ex.api_set_open3_compat(0);
  ex.api_hand_start(G.seed[0], G.seed[1], G.dealer, G.honba, G.kyotaku, G.human);
  if (!resume || !G.decs.length) return true;
  if (G.decs.length > 600) return false;
  putDecs(G.decs);
  return ex.api_set_ndecs(G.decs.length) >= 0 && readState().decpos === G.decs.length;
}
// 盤面の印（手牌・河・鳴き・抜き牌）。打ちかけの保存に入れ、次に開いた時にエンジンの版が違えば、打ち直した先が同じ盤面かを確かめる。
//   違えば、相手の手が前と変わっている：黙って続けない。版が同じ時は見ない
let bmIma;
function bamen(s) {
  let h = 2166136261;
  const t = JSON.stringify([s.status, s.decpos, s.dora, s.players.map((p) => [p.hand, p.melds, p.pulled, p.river, p.riichi, p.open])]);
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}
function bamenIma() { if (S && !rv && !playing) bmIma = bamen(S); return bmIma; }   // 動きを見せている間と振り返りの間は、画面が途中の場面なので、前の印のまま
let hiraki = null;   // 開いた時の、保存の版と印
const KAWATTA = '月待が新しくなったので、打ちかけの局の続きが前と変わりました。この局は取り消して、新しい局を配りました（記録と通算には入れていません）';
const CANCELED = '打ちかけの局を続けられなかったので、取り消して新しい局を配りました（記録と通算には入れていません）';
// 卓の知らせ：受付や待ち席の裏で出すと見えないので、卓へ着くまで取っておく
let takuShirase = null;
function takuFlash(t, ms) { if ($('lobby').classList.contains('on')) takuShirase = [t, ms]; else flash(t, ms); }
function startHand(resume, tries) {
  endSeq++; ending = false; miseYame();
  if (!resume) {
    syncHeroPol();
    if (window.EN) EN.kyoku(false);   // 局の始めのセリフは、配牌の前に、牌の種とは別のくじで決める
    const r = new Uint32Array(2);
    crypto.getRandomValues(r);
    G.seed = [r[0], r[1]];
    G.decs = []; G.sugs = []; G.turns = []; G.kinds = []; G.undo = 0; G.hinted = 0; G.oa = 0; G.adv = [];
    G.handNo++;
    G.handMn = HAND_MN;
    if (!G.swk) G.sw = swBase();   // 切り替えは、局ごとに初めの形へ戻す（設定で持ち越せる）
    G.hold = -1; undoWant = false; skip = false;
  }
  G.swo = false;   // 切り替えの札は、畳んだ形から始める（開いた札は上家の顔に重なるため）
  // 打ちかけの局は、その局を始めた時の型で打ち直す（局の途中で「相手の打ち方」を替えてから開き直すと、打ちかけの局の相手の手まで替わっていた）
  const hp = resume && Array.isArray(G.handPol) && G.handPol.length === 3 ? G.handPol : G.pol;
  curStart = { d: G.dealer, h: G.honba, k: G.kyotaku, pol: hp.slice(), mn: G.handMn };
  G.handPol = curStart.pol.slice();
  if (!engTry(() => beginHand(resume))) {
    // 打ちかけの局を、いまの版で打った所まで戻せない（または、局の始まりでエンジンが止まった）：この局は取り消して、新しい局を配る。同じ配牌をもう一度は見せない
    if (resume || (tries | 0) < 5) { G.handNo--; startHand(false, resume ? 0 : (tries | 0) + 1); takuFlash(resume ? CANCELED : '局を配り直しました', 6000); return; }
  }
  sel = -1; mode = null; myDrawn = -1;
  document.querySelectorAll('.callout, .bubble').forEach((x) => x.remove());   // 前の局の知らせ・セリフを残さない
  S = readState();
  const hk = hiraki; hiraki = null;
  if (resume && hk && hk.e !== ENGINE_VER && G.decs.length) {
    if (hk.bm !== undefined && hk.bm !== bamen(S)) { G.handNo--; startHand(false); takuFlash(KAWATTA, 8000); return; }
    if (hk.bm === undefined && S.players[G.human].open) takuFlash('前の版で打ちかけた局です。相手の打牌が、前と変わっていることがあります', 8000);
  }
  saveLocal();
  closeSheet();
  if (resume && window.EN) EN.kyoku(true);
  settle(resume ? S.ev : 0, resume ? S : null);
  if (window.EN) EN.hajime();
}
// ---- 対局中の切り替え（和＝自動の和了、鳴＝鳴きの確認、北＝自動の北抜き）と、リーチの後の早送り ----
// 局は、エンジンの「聞く局」（mn＝3：北は自分で抜く・和了とリーチ後の暗槓は止まって聞く。c12h）で始め、切り替えが入の問いには、画面がすぐ答える。
//   答えも決定の列に入るので、打ち直し・解析・記録は前と同じ作りのまま。自動で答えた決定には adv に 8 の印を付ける（「戻す」はその前の、自分で決めた所まで戻る）。
//   3つとも入の局は、聞かない局（mn＝0）と同じ進行・同じ精算になる（app/src/ask_test.cpp の A）。違いは国士の北だけ
const YAOCHU_KINDS = new Set([0, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]);
const HAND_MN = 3;
const swBase = () => ({ a: 1, n: 1, p: G.mn ? 0 : 1 });
const swAutoAt = (i) => G.adv[i] > 0 && !!(G.adv[i] & 8);
const northsIn = () => S.players[G.human].hand.filter((t) => tileKind(t) === NORTH_KIND).sort((a, b) => b - a);   // 祝儀の高い順（紫 → 金 → 赤）
// 国士：門前で、手の么九牌（筒索の1・9、一萬・九萬、東南西北白發中の13種）が10種以上
function yaochuKinds() { const me = S.players[G.human]; return me.melds.length ? 0 : new Set(me.hand.map(tileKind).filter((k) => YAOCHU_KINDS.has(k))).size; }
const KOKUSHI_FROM = 10;
// いまの問いに、切り替えに従って自動で答えるなら、その決定。自分で決めるなら null
// この局で自分から北を抜いた＝国士は諦めた。その後に引いた北は残さない
function northGivenUp() { return G.decs.some((c, i) => c >= 7000 && c < 9999 && G.kinds[i] === 1 && G.adv[i] !== 8); }
function swAuto() {
  if (!S || S.status <= 0 || S.status === 9 || G.hold === G.decs.length) return null;
  if (S.status === 2) return G.sw.n ? null : 0;
  if (!(G.handMn & 2)) return null;   // 前の版で始めた局：エンジンが前のとおりに進める
  if (S.status === 3) return G.sw.a ? 1 : null;
  if (S.status === 1 && G.sw.p && !S.pafter) { const ns = northsIn(); if (ns.length > (!northGivenUp() && yaochuKinds() >= KOKUSHI_FROM ? 1 : 0)) return 7000 + ns[0]; }   // 残す1枚は、祝儀の低い北
  return null;
}
let swTimer = 0;
// ロビー（と受付）にいる間は、自動の答えを待たせる：まだ触っていない局で北が抜かれて、その後のログインで「ログインする前の局」にならないように。
//   ロビーから成績と設定などへ移っている間も待つ。卓が見えたら（どの画面も閉じたら）、待っていた問いに答えて始める
let swIn = null;   // 卓に入っているか（null＝起動の途中で、まだロビーも出していない。最初の局は、ロビーを出す前に配られる）
function swHeld() {
  if (swIn === null) return true;
  if (['lobby', 'uketsuke'].some((id) => $(id) && $(id).classList.contains('on'))) swIn = false;
  else if (!swIn && !rv && !document.querySelector('.panel.on')) swIn = true;
  return !swIn;
}
function swLater(ms) { clearTimeout(swTimer); swTimer = setTimeout(() => { if (rv) swLater(ms); else if (!playing && !ending) swStep(); }, ms); }   // 振り返り・問題集の間は、閉じるまで待つ
function swStep() {
  const c = swAuto();
  if (c === null) return false;
  if (swHeld()) { swLater(100); return false; }
  return decide(c, true) === true;
}
const SW_KEYS = [['a', '和', '自動で和了'], ['n', '鳴', '鳴きを聞く'], ['p', '北', '自動で抜く']];
let swAt = 0;
function swTap(k) {
  if (!S || rv || S.status === 0 || performance.now() - swAt < 280 || swFresh()) return;   // 続けて2度押して、元に戻してしまわないように
  if (k !== 'n' && !(G.handMn & 2)) { flash('この局は前の版で始めたので、次の局から切り替えられます'); return; }
  swAt = performance.now();
  G.sw[k] = G.sw[k] ? 0 : 1;
  // 見えている問いには、押しただけでは答えない（次の問いから効く）
  if (!playing) G.hold = G.decs.length;
  saveLocal(); swDraw();
  const on = !!G.sw[k];
  flash(k === 'a' ? (on ? '自動の和了：入' : '自動の和了：切。和了できる時に聞きます')
    : k === 'n' ? (on ? '鳴き：入' : '鳴き：切。ポンとカンを聞きません（ロンはできます）')
      : on ? '自動の北抜き：入（次のツモから）' : '自動の北抜き：切。「北を抜く」で抜けます', 0, true);
}
// 札は2つの形。畳んだ形＝「和 鳴 北 ▶」の1行（切ってある物は暗い字に線）、開いた形＝1行に「字・名前・スイッチ」
function swDraw() {
  let b = $('tsw');
  if (!b) {
    const part = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
    const btn = (cls, go, ...kids) => { const x = part('button', cls); x.type = 'button'; x.append(...kids); x.addEventListener('click', (e) => { e.stopPropagation(); go(); }); b.appendChild(x); return x; };
    b = part('div'); b.id = 'tsw'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', '対局中の切り替えと、1手戻す');
    btn('tsk', swFold, ...SW_KEYS.map(([k, ch]) => part('b', '', { a: '和了', n: '鳴き' }[k] || ch)), part('b', 'tsr', '戻す'), part('i', '', '▶'), part('em', '', '◀ たたむ'));
    btn('tsu', () => { if (!swFresh()) undoTap(); }, part('em', '', '1手戻す'));
    SW_KEYS.forEach(([k, ch, name]) => { const x = btn('tsb', () => swTap(k), part('b', '', ch), part('em', '', name), part('u')); x.dataset.k = k; x.setAttribute('role', 'switch'); x.setAttribute('aria-label', name); });
    b.addEventListener('click', (e) => e.stopPropagation());   // 卓を押した（早送り）と数えない
  }
  const host = newLand() ? $('table') : isLand() ? $('bandL') : document.querySelector('.app > main');   // 縦の画面では、手牌の下。横長でない横の画面（前の卓。iPad など）では、左下の枠の下の端
  if (b.parentNode !== host) host.appendChild(b);
  b.hidden = !S || !!rv;
  if (b.hidden) return;
  sbBtn();
  if (S.status === 0) G.swo = false;   // 局が終わったら畳む
  b.classList.toggle('rest', S.status === 0);
  b.classList.toggle('open', G.swo);
  const fold = b.querySelector('.tsk'), off = SW_KEYS.filter(([k]) => !G.sw[k]);
  SW_KEYS.forEach(([k], i) => { const x = b.querySelector(`.tsb[data-k="${k}"]`), on = !!G.sw[k]; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); fold.children[i].classList.toggle('off', !on); });
  b.querySelector('.tsu').setAttribute('aria-disabled', String(!canUndo())); fold.querySelector('.tsr').classList.toggle('mada', !canUndo());
  fold.setAttribute('aria-expanded', String(G.swo));
  fold.setAttribute('aria-label', G.swo ? '切り替えをたたむ' : `切り替えと「1手戻す」を開く${off.length ? `（切：${off.map((x) => x[2]).join('、')}）` : ''}`);
}
let swFoldAt = -1e9, swFoldEnd = 0;
// 開いた（畳んだ）直後の0.4秒は受けない。続けて押している間は、止むまで延ばす（長くても4秒）：続けて押した指で、1手戻したり切り替えたりしないように
function swFresh() { const now = performance.now(); if (now - swFoldAt >= 400) return false; if (now < swFoldEnd) swFoldAt = now; return true; }
function swFold() {
  if (swFresh()) return;
  swFoldAt = performance.now(); swFoldEnd = swFoldAt + 4000;
  G.swo = !G.swo;
  saveLocal(); swDraw();
}
// 自分の待ちのうち、まだ見えていない枚数（手牌・全員の河と鳴いた牌・ドラ表示・見せている手を除く）
// オープンした相手は、表にしている牌だけを数える（伏せている牌まで引くと、その牌を教えてしまう）
function myWaitLeft() {
  const seen = new Set(S.dora);
  S.players.forEach((p, i) => { (i !== G.human && p.open ? [...openShowSeat(p)] : p.hand).forEach((t) => { if (t >= 0) seen.add(t); }); p.river.forEach((t) => seen.add(t)); p.pulled.forEach((t) => seen.add(t)); p.melds.forEach((m) => m.tiles.forEach((t) => seen.add(t))); });
  const n = {}; seen.forEach((t) => { const k = tileKind(t); n[k] = (n[k] || 0) + 1; });
  let left = 0;
  for (let k = 0; k < 27; k++) if ((S.players[G.human].tenpai >>> k) & 1) left += Math.max(0, 4 - (n[k] || 0));
  return left;
}
let askKey = '', askAt = 0;
// 和了・リーチ後の暗槓の問い。出た直後の 0.35 秒は押しても効かない（牌を切った指・早送りの指が、そのまま答えにならないように）
// 聞かれている牌の絵。文の左に置く。hoso＝文の多い問い（低い画面では出さない）
function kikuHai(info, c) { const t = tileEl(S.ptile, 'sm kikuhai' + (c ? ' ' + c : '')); t.setAttribute('aria-hidden', 'true'); info.prepend(t); }
function drawAsk(info, right) {
  const me = S.players[G.human], key = `${G.sid}:${G.handNo}:${G.decs.length}`;
  if (key !== askKey) { askKey = key; askAt = performance.now(); }
  const go = (code) => (e) => { if (itsu(e) - askAt >= 350) decide(code); };
  if (!G.hint) kikuHai(info, 'hoso');
  if (S.status === 3) {
    const tsumo = S.pfrom < 0;
    info.appendChild(el('p', 'ask', tsumo ? `${tileLabel(S.ptile)} でツモ？` : `${seatName(S.pfrom)}${ankanRon() ? 'が暗槓した' : 'の'} ${tileLabel(S.ptile)} でロン？`));
    info.appendChild(el('p', 'ask', tsumo && !me.riichi ? '見逃すと、手番を続けます' : me.riichi ? '見逃すと、この局はツモだけになります' : '見逃すと、次のツモまでロンできません'));
    right.appendChild(btn(tsumo ? 'ツモ' : 'ロン', 'call', go(1)));
    right.appendChild(btn('見逃す', 'pass', go(0)));
  } else {
    const k = tileKind(S.ptile), left0 = myWaitLeft();
    const others = S.players.map((p, i) => ({ p, i })).filter((x) => x.i !== G.human && x.p.riichi);
    const hit = others.filter((x) => x.p.open && (x.p.tenpai >>> k) & 1), gen = others.filter((x) => !hit.includes(x) && x.p.river.some((t) => tileKind(t) === k));
    const ka = el('p', 'ask'); ka.append(...[`${tileLabel(S.ptile)}で`, 'カンできます。', left0 ? `待ちの残り ${left0}枚` : '待ちはもう残っていません'].map((x) => el('span', 'nw', x))); info.appendChild(ka);   // 折れる時は、文の切れ目で
    if (hit.length) info.appendChild(el('p', 'ask', `切ると、${hit.map((x) => seatName(x.i)).join('と')}に当たります`));
    else if (gen.length) info.appendChild(el('p', 'ask', `${gen.map((x) => seatName(x.i)).join('と')}には現物`));
    right.appendChild(btn(`カン ${KIND_JA[k]}`, 'call kan', go(1)));
    right.appendChild(btn('カンせず切る', 'pass nagai', go(0)));
  }
  if (G.hint) mioHint(info, describe(botCode(), S.status));
}
// 手詰まりの手：9999＝進む（エンジンに任せる）、3000＋牌＝下家へ、4000＋牌＝上家へ振る。ほかに切れる牌が無いので、ミオの選択とは比べない
const tezCode = (c) => c === 9999 || (c >= 3000 && c < 5000);
// 振り返りの場面が手詰まりか：振る相手を選んだか、切れる牌が無くて「進む」を押した
const tezBa = (c, kind) => kind === 1 && tezCode(c) && (c < 5000 || !(S.opts && S.opts.tiles.some((v) => v.can)));
// 手詰まりで席 i に振る牌：その人の当たり牌のうち、選んでいる牌。無ければ、放銃率のいちばん低い牌
function tezPai(i) {
  const L = S.opts.tiles.filter((v) => tileKind(v.t) < 27 && (S.players[i].tenpai >>> tileKind(v.t)) & 1);
  return (L.find((v) => v.t === sel) || L.sort((p, q) => p.pt - q.pt)[0] || { t: -1 }).t;
}
// ポンした後に、切れる牌が残るか（北・華牌と、ポンした牌と同じ牌は切れない）。残らないポンはできない
const ponNokoru = () => S.players[G.human].hand.some((t) => { const k = tileKind(t); return k < 27 && k !== tileKind(S.ptile) && (k !== 23); });
// いま聞かれている牌が、国士無双で当たる暗槓の牌か（捨て牌・抜いた北・加槓の牌ではない）
function ankanRon() {
  const q = S.players[S.pfrom], k = tileKind(S.ptile), yao = (x) => x > 17 || x % 9 === 0 || x % 9 === 8;
  return !!q && !S.players[G.human].melds.length && S.players[G.human].hand.every((t) => t === S.ptile || yao(tileKind(t))) && q.river[q.river.length - 1] !== S.ptile && q.pulled[q.pulled.length - 1] !== S.ptile && !q.melds.some((m) => m.type !== 2 && m.tiles.some((t) => tileKind(t) === k));
}
// 切れない牌を押した時の言葉
function kirenai(t) {
  const M = S.players[G.human].melds, m = S.pafter && M.length ? M[M.length - 1] : null, k = tileKind(t);
  if (k > 26) return m && m.type === 1 ? '華牌は切れません（カンの直後は、抜けません。次の番に抜きます）' : '華牌は切れません';
  return m && m.type === 0 && tileKind(m.tiles[0]) === k ? 'ポンした牌と同じ牌は、すぐには切れません' : 'その牌は切れません（オープンリーチの和了牌）';
}
function botCode() {
  if (S.status >= 2) return S.sugPon ? 1 : 0;
  if (S.sugPull >= 0) return 7000 + S.sugPull;
  if (S.sugKan >= 0) return S.sugKan;
  return S.sugTile + (S.sugFlags & 2 ? 2000 : S.sugFlags & 1 ? 1000 : 0);
}
function decide(code, auto) {   // auto＝切り替えに従って画面が答えた決定。進めたら true
  if (!S || S.status <= 0 || S.status === 9 || playing) return;
  // 北を手に残して切った手は、bot と比べない（bot は北をいつも抜き、国士や四喜和を狙わないので、差の数字が意味を持たない）：bot の選択を −1（無し）で記録する
  const kept = S.status === 1 && !S.pafter && S.sugPull >= 0 && !tezCode(code) && code < 7000;
  const bot = kept ? -1 : botCode(), turn = S.players[G.human].river.length + 1, kind = S.status, prevE = S.ev, before = S;
  const oaShown = !auto && G.oadv && kind === 1 && !!S.opts && S.opts.openOk && S.opts.tiles.some((v) => v.can && v.riichi);   // オープンの判定を見ながら決めた手か（記録に印をつける）
  const st = engTry(() => ex.api_decide(code));
  if (st === undefined) { G.handNo--; startHand(false); flash(CANCELED, 6000); return true; }
  if (st < 0) { flash('その手は選べません'); S = readState(); draw(); return; }
  G.decs.push(code); G.sugs.push(bot); G.turns.push(turn); G.kinds.push(kind);
  G.adv.push(auto ? 8 : -1);
  if (G.hint && !auto) G.hinted++;
  if (oaShown) G.oa++;
  if (!auto) G.swo = false;   // 自分の手を決めたら札を畳む（上家のリーチの印を隠したままにしない）
  sel = -1; mode = null;
  S = readState();
  saveLocal();
  if (!(G.speed > 0 && S.ev > prevE)) announce(before, S);
  settle(prevE, before, auto && skip);
  return true;
}
// 決めたあと：相手の打牌などを、1手ずつ見せてから、次の場面に入る（エンジンに「その出来事の直後」の場面を出させる）
// from＝出来事を見せ始める前の場面（決める前の S。局の初めは null＝まだ何もない卓）。
// 前の場面は、ここで持っておく（グローバルの S は、途中で最新の状態に読み直されることがあり、それと比べると、まだ起きていないカンを先に知らせてしまう＝カンの発声が2回になる）
const BLANK = { players: [0, 1, 2].map(() => ({ riichi: false, open: false, melds: [], pulled: [] })) };
async function settle(prevE, from, keepSkip) {   // keepSkip：早送りの途中で自動の答えをはさんだ時は、早送りのまま続ける
  const lastE = S.ev, seq = ++mise;
  if (G.speed > 0 && lastE > prevE) {
    nextDrawn = S.status === 1 && !S.pafter ? S.pdrawn : -1;   // この後の自分の番のツモ牌（局の初めは前の場面が無く、どれがツモ牌か分からないので、先に見ておく）
    playing = true; skip = !!keepSkip;
    const toi = S.status > 0 && swAuto() === null;   // この後、自分が決める番で止まる：最後の出来事の後は待たせない（自分の番が来れば、河はいくらでも見られる）
    let was = from || BLANK;
    try {   // 1.05：途中で何かが失敗しても playing を残さない（残ると、手牌を押しても何も起きなくなる）
      for (let e = prevE + 1; e <= lastE && !skip; e++) {
        const t0 = performance.now();
        if (ex.api_view(e) !== 9) break;
        S = readState();
        trackDrawn(was, S);
        const hk = window.HAKOBU ? HAKOBU.mae(was, S) : null, big = announce(was, S), fast = was.players[G.human].riichi;   // 自分のリーチの後は、自動で早送り（河に並ぶのは見える速さ。卓を押すと、すぐ次の問いか局の終わりまで）
        const ma = window.AIDA ? AIDA.made(was, S, G.human, G.speed) : 0, made = ma && !fast && !(toi && e === lastE) ? t0 + ma : 0;   // 次を見せ始める時刻（aida.js）
        was = S;
        draw();
        if (hk) HAKOBU.ugoku(hk, fast ? Math.min(G.speed, 130) : G.speed);
        await sleep(fast ? Math.min(G.speed, 130) + (big ? 350 : 0) : G.speed + (big ? 700 : 0));
        for (let n; !skip && seq === mise && (n = made - performance.now()) > 0;) await sleep(Math.min(40, n));   // ここは、卓を押せばすぐ抜ける
        if (seq !== mise) return;
      }
    } catch (err) { console.error('settle', err); }
    finally {
      if (seq === mise) {
        try { ex.api_refresh(); S = readState(); if (!skip) announce(was, S); } catch (err) { console.error('settle', err); }
        playing = false;
      }
    }
  }
  if (undoWant) {
    undoWant = false;
    if (S.status !== 0) { undo(); return; }
    flash('局が終わったので、戻せません');
  }
  if (swStep()) return;   // 切り替えに従って、すぐ答えて続ける
  draw();
  if (S.status === 0) endOfHand();
}
// 局の終わり：記録してから、和了った席の側に「ロン」「ツモ」を出して、卓を少し見せてから、結果の画面に移る（卓を押すと、すぐ移る）
async function endOfHand() {
  recordHand();
  autoEv();
  const seq = ++endSeq;
  let hold = 1800;
  ending = true; skip = false; skipAt = Date.now() + 600;   // 1.05：打牌を押した指がそのまま演出を飛ばさないように、出はじめの 0.6 秒は押しても飛ばさない
  try {   // 1.05：演出の途中で失敗しても、結果の画面までは必ず進む（ending を残さない）
  if (window.AGARI && await AGARI.hiku() && seq !== endSeq) return;
  if (window.EN) EN.owari();
  draw();
  if (S.wins.length && !S.tezumari && !S.nagashi) hold = 1200;   // 掛け声（0.6秒ほど）の後、開いた手を見てから結果へ
  if (S.tezumari) { callout(S.loser, '手詰まり', 'win'); S.wins.forEach((w) => { if (w.who !== S.tezWho) callout(w.who, 'ロン', 'win'); }); }   // 手詰まりで当てられた人は、言わない
  else if (S.nagashi) callout(S.winner[0], '流し役満', 'win');
  else if (S.wins.length) S.wins.forEach((w) => callout(w.who, w.tsumo ? 'ツモ' : 'ロン', 'win'));
  else callout(-1, '流局', 'call', hold);
  if (window.HIRAKU) HIRAKU.hajime();   // 自分1人のアガりだけ、手を倒す（待ちの長さは変えない）
  const t0 = Date.now();
  while (Date.now() - t0 < hold && !skip && seq === endSeq) await sleep(40);
  } catch (err) { console.error('endOfHand', err); }
  if (seq !== endSeq) return;   // 待っている間に、次の局が始まった
  ending = false;
  drawActions();   // 演出の間は出していない「次の局へ」を戻す（結果画面が出せない時にも、卓から次の局へ進めるように）
  if (S.status === 0) showResult();
}
let undoWant = false;   // 相手の動きを見せている間に「戻」を押した：次の問いまで進めてから戻す
let undoAt = 0;
// 「戻」のボタン。続けて2度押しても1つだけ戻る。相手の動きの途中でも受ける
//   自分のリーチの後の早送りの間は受けない（局の終わりまで一気に進む事が多く、戻せたり戻せなかったりするため）。カン・和了の問いで止まった所では戻せる
function undoTap() {
  if (!canUndo() || performance.now() - undoAt < 280) return;
  undoAt = performance.now();
  if (playing) { undoWant = true; skip = true; return; }
  undo();
}
const canUndo = () => !!S && S.status !== 0 && !rv && !ending && G.decs.length > 0 && !(playing && S.players[G.human].riichi);
function undo() {
  if (!S || G.decs.length === 0 || S.status === 0 || playing) return;
  // 自動の答えは飛ばして、最後に自分で決めた所まで戻す（自分で決めた所が無ければ、局の初め）
  let at = G.decs.length - 1;
  while (at > 0 && swAutoAt(at)) at--;
  const n = G.decs.length - at;
  if (engTry(() => { for (let i = 0; i < n; i++) ex.api_undo(); return true; }) === undefined) { restoreLive(); return; }
  [G.decs, G.sugs, G.turns, G.kinds, G.adv].forEach((x) => { x.length = at; });
  G.undo++;
  if (window.EN) EN.yame();
  sbUndo();
  skip = false;
  G.hold = G.decs.length;   // 戻した場面では、自動で答えない（北を手に戻した時に、すぐ抜き直さない）
  sel = -1; mode = null;
  S = readState();
  saveLocal();
  draw();
}
function recordHand() {
  if (handSaved(G)) return;   // もう記録した局は、二度は足さない
  sidWake();
  const rec = { n: G.handNo, t: new Date().toISOString(), seed: G.seed.slice(), d: G.dealer, h: G.honba, k: G.kyotaku, hs: G.human, pol: curStart.pol.slice(), decs: G.decs.slice(),   // 1.06.10：型は局の始まりの物（局の途中で設定を変えると、使っていない型が記録に残り、打ち直しが合わなかった）
    fp: handFp(), sugs: G.sugs.slice(), kd: G.kinds.slice(), adv: G.adv.slice(), delta: S.delta.slice(), type: S.rtype, undo: G.undo, hinted: G.hinted, oa: G.oa, mn: G.handMn, e: ENGINE_VER, tv: trivLive().slice() };
  for (let i = 0; i < 3; i++) G.totals[i] += S.delta[i];
  G.dealer = S.nextDealer; G.honba = S.nextHonba; G.kyotaku = S.kyAfter;
  if (G.chunk.length >= 20) { G.chunk = []; G.chunkNo++; }
  G.chunk.push(rec); utiOwa = 'go5';
  ARCH.hands = ARCH.hands.filter((h) => !(h.sid === G.sid && recKey(h) === recKey(rec)));   // 控えだけ書けた所で閉じられた局を、開き直して記録し直す時に、2つにしない
  ARCH.hands.push(Object.assign({ sid: G.sid, c: G.chunkNo }, rec));
  ARCH.dirty[chunkKey(G.sid, G.chunkNo)] = 1;
  saveArchive();
  if (typeof naIma === 'function' && G.modori !== G.handNo && rec.pol[rec.hs] === HERO_POL) naShirushi({ sid: G.sid, n: rec.n });   // 開き直した局（modori）は、前の版の答えが混じるので付けない
  if (G.lifetime) { G.lifetime.hands++; G.lifetime.sum += S.delta[G.human]; }
  kkPut(kkId({ sid: G.sid, n: rec.n }), kkOf(S.rtype, S.wins.map((w) => w.who), S.loser, G.human));
  saveLocal();
  saveChunk();
  drawTop();
}

// ---- 表示（卓の形は、ふつうの麻雀の画面にそろえる：中央に場の情報、河はそれぞれの席の前、横の席の牌は横向き） ----
const $ = (id) => document.getElementById(id);
function rel(i) { return (i - G.human + 3) % 3; }
function seatName(i) { const r = rel(i); return r === 0 ? 'あなた' : CHARS[r].short; }
function windOf(i) { return ['東', '南', '西'][(i - S.dealer + 3) % 3]; }
function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// リーチ・ポン・カンを、その席の側に大きく出す（前の場面と比べて、変わったところ）
function callout(i, text, cls, ms) {
  if (i >= 0 && window.OTO_ON) OTO.yobi(rel(i), text, cls);   // 音と声（oto.js）
  const pos = i < 0 ? 'mid' : ['bottom', 'right', 'left'][rel(i)];
  const koe = !!window.EN && i >= 0 && !/pull/.test(cls);   // 掛け声：その人の絵と文字の1組を、声の長さだけ出す（抜いた牌の字と「流局」は、今までの札）
  const seki = i >= 0 && rel(i) && (koe || enS());   // 横の席の置き場は、卓を描いた後に EN.oku が決める
  document.querySelectorAll('.callout.' + pos).forEach((x) => x.remove());   // 同じ席の前の知らせは、消してから出す
  const c = el('div', 'callout ' + pos + ' ' + cls + (seki ? ' seki' : ''), koe ? '' : text);
  if (koe) ms = EN.kakegoe(c, rel(i), text);
  if (window.AGARI && /win/.test(cls)) AGARI.iro(c, text);
  $('table').appendChild(c);
  if (pos === 'bottom') meOut(c); else if (pos !== 'mid' && !seki) sideOut(c, pos);
  outSoon();
  setTimeout(() => { c.remove(); if (seki) EN.oku(); }, ms || 1300);
}
function announce(a, b) {
  let big = false;
  const xs = [];   // この場面で起きた事（顔とセリフのため。全員に見えている物だけ）
  if (!a || !b || a.players.length !== 3) return false;
  if (window.OTO_ON) OTO.sa(a, b);   // 打牌の音
  // 1.05：横の席のオープンリーチは2行にして幅を詰める（河の宣言牌に重ねない）
  for (let i = 0; i < 3; i++) {
    const pa = a.players[i], pb = b.players[i];
    if (!pa.riichi && pb.riichi) { callout(i, pb.open ? (rel(i) && isLand() ? 'オープン\nリーチ' : 'オープンリーチ') : 'リーチ', 'riichi'); if (rel(i) && !enS()) { const k = CHARS[rel(i)].lines.riichi; if (k !== 'リーチ') bubble(i, k); }; big = true; xs.push({ i, k: pb.open ? 'open' : 'reach', oi: a.players.some((q, j) => j !== i && q.riichi) }); }
    else if (pb.melds.length > pa.melds.length) { const m = pb.melds[pb.melds.length - 1]; callout(i, m.type === 0 ? 'ポン' : 'カン', 'call', 900); xs.push({ i, k: m.type === 0 ? 'pon' : 'kan', n: pb.melds.length, t: tileKind(m.tiles[0]) }); }
    else if (pb.melds.some((m, j) => pa.melds[j] && m.type !== pa.melds[j].type)) { callout(i, 'カン', 'call', 900); xs.push({ i, k: 'kan', n: 'k' + pb.melds.filter((m) => m.type).length }); }
    else if (pb.pulled && pa.pulled && pb.pulled.length > pa.pulled.length) { const t = tileKind(pb.pulled[pb.pulled.length - 1]); callout(i, KIND_SHORT[t], 'call pull', 800); xs.push({ i, k: 'pull', n: pb.pulled.length, t, kita: pb.pulled.filter((q) => tileKind(q) === NORTH_KIND).length, fuyu: pb.pulled.filter((q) => tileKind(q) === 30).length }); }   // 北・華牌を抜いた（春夏秋冬・北）
  }
  if (window.EN) EN.dekigoto(xs, a.players[G.human].riichi);
  return big;
}
let flashTimer = 0, flashIma = false, flashUra = false;   // flashIma＝いま出したばかり、flashUra＝受付や待ち席の裏で出した（卓へ着いてから読む知らせ）
function flash(text, ms, aki) {   // aki＝卓の空きを探して置く（河・問い・ボタンを隠さない）
  const f = $('flash');
  f.textContent = text;
  f.removeAttribute('style'); f.classList.remove('aki');
  if (aki) flashAki(f);
  f.classList.add('on'); flashIma = true; setTimeout(() => { flashIma = false; }, 0); flashUra = $('lobby').classList.contains('on');
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => f.classList.remove('on'), ms || 1800);
  clearTimeout(flashBan); flashDame = ''; flashBan = setTimeout(flashYoke, 0, f);
}
// 知らせを、見えている釦（手牌も）に重ねない。重なった時だけ、いちばん近い空きへ移す。後から出た釦もあるので、出ている間は見続ける。空きが無ければ、そのまま
let flashBan = 0, flashDame = '';
// 8px おきに探す（spotFind は2px おきで、遅い端末では0.4秒ほど止まり、その間の押した間合いが狂う）。釦には重ねず、字や牌に掛かる分は遠さと比べる
function flashAnaba(W, H, o, xP, yP) {
  let p = null, sc = Infinity; const N = 8, s0 = (v, m) => m + ((v - m) % N + N) % N;
  for (let y = s0(yP, o.y0); y + H <= o.y1; y += N) for (let x = s0(xP, o.x0); x + W <= o.x1; x += N) {
    let v = Math.abs(y - yP) + Math.abs(x - xP) * .5; if (v >= sc) continue;
    if (o.hard.some((q) => q.left < x + W + 2 && q.right > x - 2 && q.top < y + H + 2 && q.bottom > y - 2)) continue;
    for (const q of o.soft) { v += .05 * q.w * Math.max(0, Math.min(q.right, x + W) - Math.max(q.left, x)) * Math.max(0, Math.min(q.bottom, y + H) - Math.max(q.top, y)); if (v >= sc) break; }
    if (v < sc) { sc = v; p = [x, y]; }
  }
  return p && { p, sc };
}
function flashYoke(f) {
  clearTimeout(flashBan);
  if (!f.classList.contains('on') || !document.elementFromPoint) return;
  flashBan = setTimeout(flashYoke, 250, f);
  const a = vRect(f), E = [...document.querySelectorAll('button, a[href], input, select, summary, [role="button"]')], kasa = (q) => q.width && q.left < a.right + 2 && q.right > a.left - 2 && q.top < a.bottom + 2 && q.bottom > a.top - 2;
  if (!a.width || !E.some((e) => kasa(vRect(e)))) return;
  const g = f.getBoundingClientRect(), mie = (e, w) => {   // いちばん上に見えているか。w＝その四角と重なる所で見る
    const q = e.getBoundingClientRect(), x0 = Math.max(q.left, w ? w.left : 0), x1 = Math.min(q.right, w ? w.right : window.innerWidth), y0 = Math.max(q.top, w ? w.top : 0), y1 = Math.min(q.bottom, w ? w.bottom : window.innerHeight);
    if (x1 - x0 < 1 || y1 - y0 < 1) return false; const t = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2); return !!t && e.contains(t); };
  f.style.pointerEvents = 'none';
  const M = E.filter((e) => mie(e) || mie(e, g)), hard = M.map(vRect), kagi = f.textContent + hard.map((q) => `${q.left | 0},${q.top | 0}`).join(), aru = hard.some(kasa) && kagi !== flashDame, soft = aru ? [...document.querySelectorAll('.t, p, h1, h2, h3, td, #center, #info > *')].filter((e) => mie(e)).map((e) => { const q = vRect(e); return { left: q.left, right: q.right, top: q.top, bottom: q.bottom, w: e.classList.contains('t') ? 1 : 3 }; }) : [];
  f.style.pointerEvents = '';
  if (!aru) return;
  const app = document.querySelector('.app'), cs = getComputedStyle(app), p = vRect(app), o = { x0: p.left + (parseFloat(cs.paddingLeft) || 0) + 2, x1: p.right - (parseFloat(cs.paddingRight) || 0) - 2, y0: 2, y1: vH() - 2, hard, soft }, mae = f.getAttribute('style') || '';
  f.style.transform = 'none'; f.style.bottom = 'auto'; f.style.left = '0'; f.style.width = 'max-content';
  let yoi = null;   // 字や盤にも、なるべく重ねない幅と所
  for (const w of [0, 340, 264, 200, 168]) {
    f.style.maxWidth = w ? w + 'px' : ''; const W = f.offsetWidth, H = f.offsetHeight, s = flashAnaba(W, H, o, (a.left + a.right - W) / 2, (a.top + a.bottom - H) / 2);
    if (s && (!yoi || s.sc < yoi.sc - 20)) yoi = { ...s, w: f.style.maxWidth };
  }
  if (!yoi) { f.setAttribute('style', mae); flashDame = kagi; return; }
  f.style.maxWidth = yoi.w; f.style.left = yoi.p[0] + 'px'; f.style.top = yoi.p[1] + 'px';
}
// 知らせを押した指は、後ろの釦（ポンなど）に渡さない。押すと知らせが消え、続けて押した分は0.4秒まで受ける
{ let t = 0; const f = typeof document !== 'undefined' && document.getElementById('flash'); if (f) f.addEventListener('click', (e) => { e.stopPropagation(); f.classList.remove('on'); f.classList.add('uke'); clearTimeout(t); t = setTimeout(() => f.classList.remove('uke'), 400); }); }
// 画面を移る時に、前の画面の知らせを終わらせる（待ち席で、レイの話を覆わないように）。残すのは2つ：移るのと同じ時に出した知らせと、受付の裏で出した卓の知らせ
function flashOwari() { const f = $('flash'); if (!flashIma && !(flashUra && !f.style.zIndex)) f.classList.remove('on'); }
// 知らせが出ている間に画面の大きさが替わったら、前の大きさで決めた場所を捨てて、置き直す
let flashOki = 0;
window.addEventListener('resize', () => { clearTimeout(flashOki); flashOki = setTimeout(() => {
  const f = $('flash'), z = f.style.zIndex, aki = f.classList.contains('aki'); if (!f.classList.contains('on')) return;
  f.removeAttribute('style'); f.classList.remove('aki'); f.style.zIndex = z; if (aki && $('tsw')) { flashAki(f); f.style.zIndex = z; } flashDame = ''; flashYoke(f);
}, 120); });
// 知らせを、牌・ボタン・説明の枠・盤・顔のどれにも重ならない空きに置く。無ければ、いつもの場所のまま
function flashAki(f) {
  const app = document.querySelector('.app'), cs = getComputedStyle(app), a = vRect(app), hard = [], soft = [];
  if (!document.documentElement.classList.contains('kon') || document.body.classList.contains('review') || a.width < a.height) return;   // 縦の画面は、いつもの場所で何も隠さない
  document.querySelectorAll('.app .t, .app button, .app .ibox, #center, #tsw, .app > .top, #info > *').forEach((e) => { const q = vRect(e); if (q.width && getComputedStyle(e).visibility !== 'hidden') (e.getAttribute('aria-label') === '伏せた牌' ? soft : hard).push(q); });
  const c = vRect($('tsw')), o = { x0: a.left + (parseFloat(cs.paddingLeft) || 0) + 2, x1: a.right - (parseFloat(cs.paddingRight) || 0) - 2, y0: a.top + 2, y1: Math.min(a.bottom, vH()) - 2, hard, soft };
  f.classList.add('aki');
  for (const w of [340, 264, 200, 168, 140, 126]) {
    f.style.padding = w < 140 ? '3px 6px' : ''; f.style.lineHeight = w < 140 ? '1.2' : '';
    f.style.width = 'max-content'; f.style.maxWidth = w + 'px';
    const W = f.offsetWidth, H = f.offsetHeight, g = spotFind(W, H, { ...o, xP: c.left, yP: c.bottom + 4 });
    if (g) { f.style.left = g.p[0] + 'px'; f.style.top = g.p[1] + 'px'; return; }
  }
  f.removeAttribute('style'); f.classList.remove('aki');
}
function syncText() {
  const n = Object.keys(ARCH.dirty).length;
  if (archNg) return dbState === 'ok' && !n ? '記録：この端末の空きが足りません。ネットには保存できています' : '記録：この端末の空きが足りず、残せていません。閉じると、まだ送っていない局が消えることがあります';
  if (dbState === 'ok') return n ? '記録：送っています' : '記録：保存できています（ミオも読めます）';
  if (dbState === 'err') return '記録：保存に失敗しました。この端末に残してあり、次に開いたときに送り直します';
  if (dbState === 'none') return BACKEND === 'sb' ? '記録：この端末だけに残っています（ログインすると保存され、ミオも読めます）' : '記録：この端末だけに残っています（ミオからは見えません）';
  return '記録：接続中';
}
const SYNC_FUDA = {   // 見出しと本文。* は太く
  ng: ['この端末の空きが足りません', 'この端末に記録を残せていません。', '*閉じると、まだ送っていない局が消えることがあります。'],
  netdake: ['この端末の空きが足りません', '*記録はネットに保存できています。'],
  err: ['ネットへの保存に失敗しました', '*記録はこの端末に残っています。', '次に開いたときに、もう一度送ります。'],
};
function drawSync() {
  const e = $('sync');
  if (e) {   // 残せていない・送れていない時は、紙の札にする（本文は同じ）
    const k = archNg ? (dbState === 'ok' && !Object.keys(ARCH.dirty).length ? 'netdake' : 'ng') : dbState === 'err' ? 'err' : '', f = SYNC_FUDA[k];
    e.dataset.st = k; e.setAttribute('role', k === 'ng' ? 'alert' : 'status');
    if (f) e.replaceChildren(el('b', '', f[0]), ...f.slice(1).map((x) => el(x[0] === '*' ? 'strong' : 'span', '', x.replace('*', '')))); else e.textContent = syncText();
  }
  drawRobiWarn();
}
// ログインの欄（Supabase のときだけ）
async function drawAcct() {
  const box = $('acct');
  if (!box) return;
  box.replaceChildren();
  if (BACKEND !== 'sb') return;
  let u = null;
  try { u = await window.mjBackend.user(); } catch (e) { u = null; }
  if (u) {
    box.appendChild(el('p', 'small', `ログイン中：${u.email || ''}`));
    const out = el('button', 'plain', 'ログアウト');
    out.type = 'button';
    out.addEventListener('click', async () => {
      try { await window.mjBackend.signOut(); } catch (e) { /* 消せなくても画面は戻す */ }
      db = null; dbState = 'none'; ASK = []; drawSync(); drawAcct(); drawAskDot(); if (window.HIKAE) HIKAE.gyo();
    });
    box.appendChild(out);
    drawImport(box);
    return;
  }
  box.appendChild(el('p', 'small', 'ログインすると、記録がネットに保存されて、ほかの端末でも続きを見られます。解析の依頼も送れます。'));
  const em = el('input', 'acin');
  em.type = 'email'; em.placeholder = 'メールアドレス'; em.autocomplete = 'email'; em.setAttribute('aria-label', 'メールアドレス');
  const pw = el('input', 'acin');
  pw.type = 'password'; pw.placeholder = 'パスワード（6文字以上）'; pw.autocomplete = 'current-password'; pw.setAttribute('aria-label', 'パスワード');
  const msg = el('p', 'small', '');
  const run = async (fn) => {
    msg.textContent = '送っています…';
    try { await fn(); } catch (e) { msg.textContent = 'うまくいきませんでした：' + ((e && e.message) || e); }
  };
  const bIn = el('button', 'plain', 'ログイン');
  bIn.type = 'button';
  bIn.addEventListener('click', () => run(async () => { await window.mjBackend.signIn(em.value.trim(), pw.value); await connectDb(); drawAcct(); if (window.OTO_ON) OTO.toru(); }));
  const bUp = el('button', 'plain', '新しく登録');
  bUp.type = 'button';
  bUp.addEventListener('click', () => run(async () => {
    const ok = await window.mjBackend.signUp(em.value.trim(), pw.value);
    if (ok) { await connectDb(); drawAcct(); } else msg.textContent = '確認のメールを送りました。メールのリンクを押してから、ここでログインしてください。';
  }));
  box.append(em, pw, bIn, bUp, msg);
  drawImport(box);
}
// artifact 版の記録を移す：artifact 版の「この端末にある記録を全部コピー」で写した文字を貼り付けて取り込む（同じ局は入れない）
function drawImport(soto) {
  const box = soto.appendChild(el('details', 'oku')); box.appendChild(el('summary', '', '前の月待から、記録を移す'));
  box.appendChild(el('p', 'small', '前に使っていた月待で「この端末にある記録を全部コピー」を押し、ここに貼り付けて「取り込む」。局の記録・解析の依頼とその答え・ミオの覚え書きが移ります（依頼と覚え書きは、ログインしてから）。'));
  const ta = el('textarea', 'acin');
  ta.rows = 3; ta.setAttribute('aria-label', '取り込む記録');
  const msg = el('p', 'small', '');
  const b = el('button', 'plain', '取り込む');
  b.type = 'button';
  b.addEventListener('click', async () => {
    let v = null;
    try { v = JSON.parse(ta.value); } catch (e) { msg.textContent = '読めませんでした。コピーした文字をそのまま貼り付けてください。'; return; }
    const hs = v && Array.isArray(v.hands) ? v.hands : [];
    let add = 0;
    hs.forEach((h) => {
      if (!h || typeof h.sid !== 'string' || !Number.isFinite(h.c) || !Number.isFinite(h.n)) return;
      if (ARCH.hands.some((x) => x.sid === h.sid && x.n === h.n)) return;
      ARCH.hands.push(h);
      ARCH.dirty[chunkKey(h.sid, h.c)] = 1;
      add++;
    });
    ARCH.hands.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
    saveArchive();
    if (db) resendDirty();
    let txt = `${hs.length}局のうち ${add}局を取り込みました（同じ局は飛ばしました）。`;
    const asks = v && Array.isArray(v.asks) ? v.asks.filter((a) => a && typeof a.id === 'string' && a.id) : [];
    if (asks.length || (v && typeof v.note === 'string' && v.note)) {
      if (!db) txt += ' 解析の依頼とメモは、ログインしてからもう一度取り込んでください。';
      else {
        let na = 0;
        for (const a of asks) {
          const body = Object.assign({}, a);
          delete body.id;
          try { await db.doc('requests/' + a.id).set(body); na++; } catch (e) { /* 1件失敗しても続ける */ }
        }
        if (typeof v.note === 'string' && v.note) {
          try { await db.doc('notes/latest').set({ text: v.note, t: new Date().toISOString() }); G.note = v.note; } catch (e) { /* 同上 */ }
        }
        txt += ` 解析の依頼 ${na}件${v.note ? '・ミオの覚え書き' : ''}も移しました。`;
        await loadAsks();
        drawMenuStats();
      }
    }
    msg.textContent = txt;
    ta.value = '';
    drawSync();
  });
  box.append(ta, b, msg);
}
let doraSig = '';   // 局の番号と表示牌の枚数。変わった時だけ、ドラ表示を短く強調する
function drawTop() {
  const d = $('dora');
  if (!S || !sameBox(d, JSON.stringify(S.dora))) { d.replaceChildren(); if (S) { S.dora.forEach((t) => d.appendChild(tileEl(t, 'sm'))); d.boxHtml = d.innerHTML; } }
  if (S) {   // 1.06.3（卓の2段め）：局の始まりと槓ドラが増えた時に、ドラ表示の回りに 1.5 秒だけ琥珀の枠と光を出す（大きさは変えない。広げると下の「局・残り」と横の捨て牌を隠した。index.html の .dflash）
    const sig = G.handNo + ':' + S.dora.length, bx = d.parentElement;
    if (sig !== doraSig && S.status !== 0 && newLand()) { bx.classList.remove('dflash'); void bx.offsetWidth; bx.classList.add('dflash'); bx.addEventListener('animationend', () => bx.classList.remove('dflash'), { once: true }); }
    doraSig = sig;
  }
  $('honba').textContent = S ? String(S.honba) : '0';
  $('kyotaku').textContent = S ? String(S.kyotaku) : '0';
  $('total').textContent = `通算 ${signed(tsuusan(G.human))}枚`;
  if (S) $('seatlbl').replaceChildren(el('small', '', 'あなた'), el('b', '', `${['東', '南', '西'][(G.human - S.dealer + 3) % 3]}家${S.dealer === G.human ? '（親）' : ''}`));
}
// 表示牌から決まるドラか（裏ドラは数えない）
function isDora(t) { return t >= 0 && !!S && S.dora.some((d) => d < 108 && doraNext(tileKind(d)) === tileKind(t)); }
// 1.07：鳴いた牌・抜いた牌のドラの印（新しい並びの時だけ。河・表示牌・相手の手牌には付けない。見た目は index.html の「ドラの印」）
function dm(e, t) { if (newSeat() && isDora(t)) e.classList.add('dm'); return e; }
// 並んだドラどうしの間は光らせない。es＝画面の左→右（横の席は上→下）の順
function dmLink(es) { let q = []; [...es].forEach((e) => { const now = e.matches('.dm, .dora') ? [e] : [...e.querySelectorAll('.dm')]; if (q.length && now.length) { q.forEach((x) => x.classList.add('dn')); now.forEach((x) => x.classList.add('dp')); } q = now; }); }
const dmKey = () => (newSeat() ? S.dora : 0);
let doraIn = { k: '', t0: 0 };   // ツモって来たドラの光（1枚に1度だけ）
// 抜き牌は、春・夏・秋・冬・北の順に並べる
function sortPulled(ts) {
  const key = (t) => (t >= 108 ? t - 108 : 100 + t);
  return ts.slice().sort((a, b) => key(a) - key(b));
}
function tilesRow(ts, size, label) {
  const g = el('span', 'grp');
  if (label && ts.length) g.appendChild(el('span', 'grplabel', label));
  ts.forEach((t) => g.appendChild(tileEl(t, size)));
  return g;
}
function meldEl(m, size, owner) {
  const sz = size || 'xs', g = el('span', 'grp meld ' + sz);
  g.setAttribute('aria-label', ['ポン', '明槓', '暗槓', '加槓'][m.type] || '');
  const side = (t) => { const c = el('span', 'mside'); c.appendChild(tileEl(t, sz)); return c; };
  meldSeq(m, owner).forEach((x) => {
    if (!x.side) { g.appendChild(tileEl(x.t, sz)); return; }
    if (x.stack === undefined) { g.appendChild(side(x.t)); return; }
    const st = el('span', 'mstack');      // 加槓：足した牌を、横向きの牌の上に重ねる
    st.appendChild(side(x.stack));
    st.appendChild(side(x.t));
    g.appendChild(st);
  });
  return g;
}
// 河：鳴かれた牌は消す。リーチ宣言牌が鳴かれたら、次の牌を横向きにする
function riverTiles(i) {
  const p = S.players[i], out = [];
  let carry = false;
  p.river.forEach((t, j) => {
    const f = p.rflag[j];
    if (f & 4) { if (f & 2) carry = true; return; }
    out.push({ t, tsumogiri: !!(f & 1), decl: !!(f & 2) || carry });
    carry = false;
  });
  if (out.length && S.lastWho === i && !pulledRon(S) && !(window.AGARI && AGARI.owari())) out[out.length - 1].last = true;   // 抜いた北でのロンの時は、前の打牌を和了の牌のように光らせない
  return out;
}
function riverCell(x, side) {
  const cls = side === 'me' ? (x.decl ? 'l90' : 'up me') : (x.decl ? 'up' : side === 'left' ? 'r90' : 'l90');
  const c = el('span', 'cell ' + cls);
  c.appendChild(tileEl(x.t, 'rv' + (x.tsumogiri ? ' tsumogiri' : '') + (x.last ? ' last' : '')));
  return c;
}
// 中身の変わらない河・抜き牌は作り直さない（牌の絵を敷いた分、作り直しが重い）。外から印を付けられた時（講座など）は作り直す
function sameBox(box, key) { if (box.boxKey === key && box.boxHtml === box.innerHTML) return true; box.boxKey = key; box.boxHtml = null; return false; }
function drawRiver(id, i, side) {
  const box = $(id), tiles = riverTiles(i);
  if (newLand() && sameBox(box, JSON.stringify([side, tiles]))) return;
  box.replaceChildren();
  if (newLand()) {   // 1.06.3（卓の作り直し）：横の配置では詰めない。相手は6枚ずつ4列（25枚めからは4列めに続ける）、自分は6枚・6枚・残り（3段めを右へ伸ばす）。宣言牌の列も詰めない
    const rows = side === 'me' ? [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12)] : [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12, 18), tiles.slice(18)];
    rows.forEach((row) => { if (!row.length) return; const line = el('div', side === 'me' ? 'rrow' : 'rcol'); if (side !== 'me' && row.length > 6) { line.classList.add('tight'); line.style.setProperty('--n', String(row.length + (row.some((x) => x.decl) ? 1 : 0))); }   // 25枚めから：4列めを詰めて重ねる（牌の大きさは同じ。画面の外へ出さない）
      row.forEach((x) => line.appendChild(riverCell(x, side))); box.appendChild(line); });
    if (side === 'me') { const r3 = rows[2], ex = Math.max(0, r3.length - 6) + (r3.length > 6 && r3.some((x) => x.decl) ? 1 / 3 : 0); $('bandR').style.setProperty('--rx', ex.toFixed(2)); $('table').classList.toggle('r3ex', ex > 0); }   // 3段めが右下の枠へ入る分だけ、枠の中身を右へ寄せる
    box.boxHtml = box.innerHTML;
    return;
  }
  // 6枚ずつ3列（3段）。19枚目からは、3列目に詰めて入れる
  [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12)].forEach((row) => {
    if (!row.length) return;
    const decl = row.some((x) => x.decl);   // 宣言牌のある列は、ほかの牌を詰めて枠の一辺に収める（index.html の .decl）
    const line = el('div', (side === 'me' ? 'rrow' : 'rcol') + (row.length > 6 ? ' tight' : '') + (decl ? ' rdecl' : ''));
    if (row.length > 6 || decl) line.style.setProperty('--n', String(row.length));
    row.forEach((x) => line.appendChild(riverCell(x, side)));
    box.appendChild(line);
  });
}
// 副露の並べ方（ふつうの麻雀と同じ）：鳴いた牌を横向きにして、出した席の側に置く。その席から見て、上家から＝左端、下家から＝右端。
// 加槓は、横向きの牌に重ねる（stack）。暗槓は、両端を伏せる。戻り値は、その席から見た左→右の並び
function meldSeq(m, owner) {
  if (m.type === 2) return m.tiles.map((t, j) => ({ t: j === 0 || j === 3 ? -1 : t }));
  const left = m.from === (owner + 2) % 3, known = m.from >= 0 && m.from !== owner;
  if (!known) return m.tiles.map((t) => ({ t }));
  let own, called;
  if (m.type === 0) { own = [m.tiles[0], m.tiles[1]]; called = { t: m.tiles[2], side: true }; }
  else if (m.type === 1) { own = [m.tiles[0], m.tiles[1], m.tiles[2]]; called = { t: m.tiles[3], side: true }; }
  else { own = [m.tiles[0], m.tiles[1]]; called = { t: m.tiles[2], side: true, stack: m.tiles[3] }; }
  const seq = own.map((t) => ({ t }));
  if (left) seq.unshift(called); else seq.push(called);
  return seq;
}
// 横の席の、晒した牌（副露・抜き牌）：河と同じ向きに倒して、その席の右手に並べる
// Y3d：鳴いた順番の番号（1＝最初に鳴いた組）。横倒しの牌と縦の牌の高さの差でできる空きに置く（牌の字に掛けない）。
//   暗槓は伏せた牌の上、加槓は重ねた下の牌の端に置く。全席とも「その席の右手の端が1組め」で、2列に折り返した時も番号で続きが分かる
function meldNo(g, n) { const b = el('span', 'mno'); b.textContent = String(n); b.setAttribute('aria-label', `${n}番めの鳴き`); const c = g.querySelector('.epair, .mstack') || g.querySelector('.cell.up') || (g.classList.contains('grp') ? g.querySelector('.cell.l90') : null), a = c || g.firstElementChild; b.classList.add(!c ? 'ank' : c.matches('.epair, .mstack') ? 'kak' : 'side'); (a.matches('.t') ? g : a).appendChild(b); g.classList.add('hasno'); }
function exCell(t, side) {
  const c = el('span', 'cell ' + (side === 'left' ? 'r90' : 'l90'));
  c.appendChild(tileEl(t, 'rv'));
  return c;
}
function drawEdge(id, i, side) {
  const p = S.players[i], box = $(id);
  box.replaceChildren();
  const melds = el('div', 'emelds');
  p.melds.forEach((m, mi) => {
    const g = el('div', 'emeld');
    const seq = meldSeq(m, i);
    if (side === 'right') seq.reverse();      // 下家は、その席の左→右が、画面の下→上
    seq.forEach((x) => {
      if (!x.side) { g.appendChild(dm(exCell(x.t, side), x.t)); return; }
      const up = (t, cls) => { const c = el('span', 'cell up' + (cls || '')); c.appendChild(tileEl(t, 'rv')); return dm(c, t); };   // 鳴いた牌は、向きを変えて置く（横の席では縦置き）
      if (x.stack === undefined) { g.appendChild(up(x.t)); return; }
      // 加槓：足した牌は、鳴いた牌の横（卓の内側）に並べる。縦に続けると、牌が5枚あるように見える
      const pair = el('span', 'epair');
      if (side === 'left') { pair.appendChild(up(x.t, ' me')); pair.appendChild(up(x.stack, ' me')); } else { pair.appendChild(up(x.stack, ' me')); pair.appendChild(up(x.t, ' me')); }
      g.appendChild(pair);
    });
    dmLink(g.children);
    meldNo(g, mi + 1);
    melds.appendChild(g);
  });
  // 手牌：ふだんは牌の裏。局が終わったあとの和了った人（流局ならテンパイの人）だけ、表にする（ほかの人の手は倒さない）
  // オープンリーチの手は、待ちに関係する牌だけを表にして、右に寄せる（このルール。ほかの牌は伏せたまま）
  const hand = el('div', 'ehand');
  const ended = S.status === 0;
  const shown = ended && (S.wins.some((w) => w.who === i) || (S.rtype === 0 && !S.nagashi && !S.tezumari && S.tenpai && S.tenpai[i]));
  let tiles;
  const agt = window.AGARI ? AGARI.tsumo(i) : -1, fus = agt >= 0 && AGARI.fuse();
  if (fus) tiles = p.hand.map(() => -1);
  else if (p.visible && shown) tiles = p.hand.slice().sort((x, y) => x - y);
  else if (p.visible && p.open) {
    const sh = openShowSeat(p);
    const up = p.hand.filter((t) => sh.has(t)).sort((x, y) => x - y);
    tiles = p.hand.filter((t) => !sh.has(t)).map(() => -1).concat(up);
  } else tiles = p.hand.map(() => -1);
  if (agt >= 0 && !fus) { const j = tiles.indexOf(agt); if (j >= 0) tiles.push(tiles.splice(j, 1)[0]); }
  if (side === 'right') tiles.reverse();
  tiles.slice(0, 14).forEach((t) => { const c = exCell(t, side); if (t < 0) c.classList.add('bk'); hand.appendChild(c); });
  if (agt >= 0 && hand.children.length) (side === 'right' ? hand.firstChild : hand.lastChild).classList.add('agp', ...(fus ? ['hiku'] : []));
  const sp = el('div', 'sp');
  if (p.riichi) sp.appendChild(el('span', 'rchip', p.open ? 'オープン' : 'リーチ'));
  if (side === 'right') { box.appendChild(melds); box.appendChild(hand); box.appendChild(sp); } else { box.appendChild(sp); box.appendChild(hand); box.appendChild(melds); }
  if (newSeat()) { box.classList.add('hout'); box.classList.remove('thin', 'two', 'nohand'); lineSeat(box, hand, melds, side); return 0; }
  if (newLand()) {   // 1.06.3（卓の作り直し）：鳴いた牌は捨て牌と同じ大きさで1列。列は下の段まで使う。3組以上は伏せた手牌の帯を出さない（オープンの手は残す）。
    //   それでも縦に入らない時だけ、この席の鳴いた牌を縮める（--mk＝入る倍率。index.html）
    const cells = (m) => meldSeq(m, i).reduce((a, x) => a + (x.side && (x.stack === undefined || kk3) ? 4 / 3 : 1), 0);   // 牌の幅 u を1とした縦の長さ
    // Y2：卓の外（安全域の線と卓の間）に 18px 以上の空きがある画面では、相手の手牌をその空きに立てて並べる（1枚 16px まで）。
    //   卓の中の列は鳴いた牌だけになる（その席の右手の端から）。空きの無い画面（667×375 など）は今までどおり
    const tb = vRect($('table')), hr0 = vRect($('handrow')), slack = side === 'left' ? tb.left - hr0.left : hr0.right - tb.right, hout = slack >= 12;   // Y3d：12px から（前は 18px で、iPhone Air〈912×420、安全域 68〉の空き 13px が外れていた）
    box.classList.toggle('hout', hout); box.classList.toggle('thin', hout && slack < 18);   // thin：外の空きが細い（加槓の2枚を重ねて、立てた手牌に掛けない）
    const kk3 = hout && slack < 18 && (p.melds.length === 4 && p.melds.filter((m) => m.type === 3).length >= 2 || side === 'left' && p.melds.length === 3 && p.melds.filter((m) => m.type === 3).length === 2 && p.melds.every((m) => m.type));   // 上家の3組は、加槓2つと大明槓か暗槓の時だけ（ポンのある3組は入るので縮めない）。   // Y3e：空きの細い画面で加槓を2つ以上含む4組の時は、加槓の横に並べた2枚の縦の長さも数える（いちばん上の牌が帯の下に入った）
    if (hout) { box.style.setProperty('--hx', slack.toFixed(1) + 'px');
      const pup0 = side === 'right' ? parseFloat(getComputedStyle(box).paddingBottom) || 0 : 0, len = tb.height - pup0 - 4, n = Math.min(14, tiles.length);
      let hp = Math.min(19, len / 14);
      if (p.visible && (shown || p.open)) {   // 表にした手：卓の外の空きに入る大きさか、鳴いた牌の残りの長さに入る大きさの、大きい方
        const u0 = (vRect($('center')).height + 1) / 6, ml = p.melds.reduce((a, m) => a + (cells(m) + (m.type === 3 && !kk3 ? 1 / 3 : 0)) * u0 + 3, 0);   // 加槓は横に並べた2枚の縦の長さも足す
        hp = Math.min(19, len / Math.max(1, n), Math.max((slack + (slack >= 18 && p.melds.some((m) => m.type === 3) ? 0 : 2.5)) * .75, (len - ml - 5) / Math.max(1, n)));
      }
      box.style.setProperty('--hd', Math.min(20, Math.floor(slack + 1)) + 'px'); box.style.setProperty('--hp', hp.toFixed(2) + 'px'); }
    const noHand = !hout && p.melds.length >= 3 && !(p.visible && (p.open || shown));
    hand.classList.toggle('gone', noHand);
    box.classList.toggle('nohand', noHand);
    // 鳴きに使える縦の長さ（中央の枠＋下の段）から、伏せた手牌の帯を引く。横倒しの牌は 幅−1px、立てた牌（鳴いた牌）は高さぶん、組の間は 3px
    const u = (vRect($('center')).height + 1) / 6, nh = noHand || hout ? 0 : Math.min(14, tiles.length), nm = p.melds.length;
    const pup = side === 'right' ? parseFloat(getComputedStyle(box).paddingBottom) || 0 : 0;   // 下家の列は、自分の抜き牌の上の段のぶん短い（index.html の --pup）
    const room = (u * 6 - 1) + 2 + (u * 4 + 2) - pup - 3 - (nh ? nh * (u * .36 - 1) + 4 : 0) - Math.max(0, nm - 1) * 3;   // 3px＝手牌の段との間
    // Y2：鳴き3組・4組は、3組めからを卓の外の空きの列に置く（1列に2組まで）。844×390 などでは、どの組も卓の牌と同じ大きさのまま入る。
    //   2列の幅が足りない画面（932×430 など）は、2列に入る倍率と、1列に詰めた時の倍率の大きい方を取る
    const fit = (ms, rm) => { const mu = ms.reduce((a, m) => a + cells(m), 0), nrot = ms.reduce((a, m) => a + meldSeq(m, i).filter((x) => !(x.side && x.stack === undefined)).length, 0); return ms.length && u > 0 ? (rm + nrot - .5) / (mu * u) : 1; };
    const mk1 = Math.min(1, fit(p.melds, room)), rm2 = room + Math.max(0, nm - 1) * 3 - 3;
    const mk2 = hout && nm >= 3 ? Math.min(1, (slack + vRect(box).width + 1) / (u * 8 / 3), fit(p.melds.slice(0, 2), rm2), fit(p.melds.slice(2), rm2)) : 0;
    const two = mk2 > mk1 + .001, mk = two ? mk2 : fit(p.melds, room);
    box.classList.toggle('two', two);
    if (two) {
      const mx = el('div', 'emelds emx');
      [...melds.children].slice(2).forEach((g) => mx.appendChild(g));
      box.appendChild(mx);
    }
    // Y3c：外の列の組が長い時（大明槓2組など）は、立てた手牌の1枚を薄くして、組に重ならないようにする（ふだんは 16px のまま）
    if (two && tiles.length) {
      const k2 = mk < 1 ? mk - .012 : 1, len = p.melds.slice(2).reduce((a, m) => a + cells(m) * u * k2, 0) + (nm - 3) * 3, hp = (tb.height - pup - len - 2) / tiles.length;
      if (hp < parseFloat(box.style.getPropertyValue('--hp'))) box.style.setProperty('--hp', Math.max(7, hp).toFixed(2) + 'px');
    }
    box.style.setProperty('--mk', mk < 1 ? (mk - .012).toFixed(4) : '1');   // 縮める時は、端数のぶん少しだけ余分に（下の手牌の段に掛けない）
    return 0;
  }
  // 横向きで、縦に並ぶ牌の数（伏せた牌と、鳴きの長さ）。CSS が鳴いた牌の大きさを決めるのに使う
  const units = (m) => .4 + meldSeq(m, i).reduce((a, x) => a + (x.side && x.stack === undefined ? 4 / 3 + .1 : 1), 0);
  const nb = Math.min(14, tiles.length);
  // 1.05：鳴いた牌を縮めずに済むように、手の列（伏せた牌を 0.3u まで薄くして）に入りきらない鳴きは、内側の2列目に置く
  let k = p.melds.length, cs = 0, u = 0, ew = 0;
  if (isLand() && k >= 2) {
    cs = $('center').getBoundingClientRect().height; u = (cs + 1) / 6; ew = u * .7;
    let room = cs - 10 - nb * (u * .3 + 1) - .4 * ew;
    k = 0;
    while (k < p.melds.length && units(p.melds[k]) * ew + 5 <= room) { room -= units(p.melds[k]) * ew + 5; k++; }
    k = Math.max(1, k);
  }
  let enm = k ? .4 : 0, enm2 = 0;
  p.melds.forEach((m, j) => { if (j < k) enm += units(m); else enm2 += units(m); });
  if (k < p.melds.length) {
    const m2 = el('div', 'emelds emelds2');
    [...melds.children].slice(k).forEach((g) => m2.appendChild(g));
    box.appendChild(m2);
    box.style.setProperty('--enm2', String((enm2 + .4).toFixed(2)));
    // 列の幅：加槓（足した牌を横に並べる）があると、牌2枚ぶんの幅になる
    const pair = (ms) => ms.some((m) => meldSeq(m, i).some((x) => x.stack !== undefined));
    const c1 = Math.max(u * .56, pair(p.melds.slice(0, k)) ? ew * 2 + 1 : ew * 4 / 3), c2k = pair(p.melds.slice(k)) ? 2 : 4 / 3;
    box.style.setProperty('--c1w', c1.toFixed(1) + 'px');
    box.style.setProperty('--c2k', String(c2k.toFixed(3)));
    return c1 + 3 + ew * c2k + 1;
  }
  box.style.removeProperty('--c1w');
  box.style.setProperty('--enb', String(nb));
  box.style.setProperty('--enm', String(enm.toFixed(2)));
  return 0;
}
// 1.06.3（卓の作り直し）：抜き牌の置き場は固定の枠（横の配置）。ルールごとに差し替える定義。五等は2段×4枠（上段 春・夏・秋・冬、下段 北・金北・紫北・紫の夏）。[牌の名前, 抜いていない時に見せる牌, その枠に入る枚数の上限]
const PULL_SLOTS = { rocket5: [[['spring', 108, 2], ['summer', 110, 1], ['autumn', 112, 2], ['winter', 114, 2]], [['north_red', 92, 2], ['north_gold', 94, 1], ['north_rocket', 95, 1], ['summer_rocket', 111, 1]]] };
function pullSlots(ts) {   // 戻り値：段ごとの [見せる牌, 枚数]（枚数0＝抜いていない枠）。定義に無い牌は下の段の後ろに足す（今のルールでは起きない）
  const def = PULL_SLOTS.rocket5, m = new Map();
  ts.forEach((t) => { const n = tileName(t); if (!m.has(n)) m.set(n, [t, 0]); m.get(n)[1]++; });
  const rows = def.map((row) => row.map(([n, rep]) => { const v = m.has(n) ? m.get(n) : [rep, 0]; m.delete(n); return v; }));
  m.forEach((v) => rows[rows.length - 1].push(v));
  return rows;
}
function pullBadge(n) { const b = el('span', 'pxn'); b.textContent = '×' + n; b.dataset.n = String(n); return b; }
// Y2：2枚めは、牌の下に少しずらして重ねた牌の縁（.pxu）で見せる。数字の札は牌の外（縁の上）に置き、牌の字を隠さない
function pullStack(cell, n) { cell.classList.add('px2'); const u = el('span', 'pxu'); u.setAttribute('aria-hidden', 'true'); cell.insertBefore(u, cell.firstChild); cell.appendChild(pullBadge(n)); }
function drawPullCols(id, i, side, per) {
  const pulled = sortPulled(S.players[i].pulled), box = $(id);
  if (newLand() && sameBox(box, JSON.stringify([side, S.players[i].pulled, dmKey()]))) return;
  box.replaceChildren();
  if (newLand()) {   // 横の配置：花の列と北の列（どちらも1列に入る）。牌は捨て牌と同じ大きさ
    pullSlots(S.players[i].pulled).forEach((list, c) => {
      const col = el('div', 'pcol ' + (c ? 'pn' : 'pf'));
      list.forEach(([t, n]) => { const cell = exCell(t, side); cell.classList.add('pxc'); if (!n) { cell.classList.add('pgh'); cell.querySelector('.t').setAttribute('aria-label', tileLabel(t) + '（抜いていない枠）'); } if (n > 1) pullStack(cell, n); if (n) dm(cell, t); col.appendChild(cell); });
      dmLink(col.children);
      box.appendChild(col);
    });
    box.boxHtml = box.innerHTML;
    return;
  }
  box.style.setProperty('--pn', String(pulled.length));
  for (let c = 0; c * per < pulled.length; c++) {
    const col = el('div', 'pcol');
    pulled.slice(c * per, c * per + per).forEach((t) => col.appendChild(exCell(t, side)));
    box.appendChild(col);
  }
}
function drawOpenRow() {
  const box = $('openrow');
  box.replaceChildren();
  $('openrow2').replaceChildren();
  if (S.status === 0) return;
  S.players.forEach((p, i) => {
    if (i === G.human || !p.open || !p.visible) return;
    const line = el('div', 'openline');
    line.appendChild(el('span', 'grplabel', `${seatName(i)}の見せ牌`));
    const sh = openShowSeat(p);
    p.hand.filter((t) => sh.has(t)).sort((x, y) => x - y).forEach((t) => line.appendChild(tileEl(t, 'xs')));
    line.appendChild(el('span', 'grplabel wait', '待ち'));
    for (let k = 0; k < 27; k++) if ((p.tenpai >>> k) & 1) line.appendChild(tileEl(k * 4, 'xs'));
    box.appendChild(line);
  });
  $('openrow2').replaceChildren(...[...box.children].map((x) => x.cloneNode(true)));
}
// 中央の盤（1.07）。月の光っている所＝残りの山。S.left（表示の残り枚数）だけから描くので、嶺上などで数え方が変わっても数字とずれない
const BAN_MAX = 56;   // 局の始まりの残り（これ以上は満月）
let kazeTimer = 0, banEl = null;
function kazeShow(ms) { const c = $('center'); if (!c) return; c.classList.add('kaze'); clearTimeout(kazeTimer); if (ms) kazeTimer = setTimeout(() => c.classList.remove('kaze'), ms); }
function kazeHide() { clearTimeout(kazeTimer); const c = $('center'); if (c) c.classList.remove('kaze'); }
// 3人の収支：盤を1回押すと出て、もう1回か3秒で消える。札は押す所を取らない（下の盤がそのまま押せる）
let syuTimer = 0;
function syuShow() { const c = $('center'); c.classList.add('syu'); syuDraw(c); clearTimeout(syuTimer); syuTimer = setTimeout(syuHide, 3000); }
function syuHide() { clearTimeout(syuTimer); const c = $('center'); if (!c) return; c.classList.remove('syu'); c.querySelectorAll('.sybox').forEach((e) => e.remove()); }
function syuDraw(c) {
  c.querySelectorAll('.sybox').forEach((e) => e.remove());
  const box = el('div', 'sybox'); box.setAttribute('role', 'status');
  for (let i = 0; i < 3; i++) {
    const v = rv ? S.delta[i] : tsuusan(i), t = signed(v), e = el('div', 'sy ' + ['bottom', 'right', 'left'][rel(i)] + (i === S.dealer ? ' oy' : '')), n = el('span', 'v' + (v < 0 ? ' m' : v > 0 ? ' p' : '') + (t.length > 4 ? ' nagai' : ''));
    n.append(el('b', '', t), el('small', '', '枚')); e.append(el('span', 'k', windOf(i) + ' ' + seatName(i)), n); box.appendChild(e);
  }
  c.appendChild(box);
}
function drawBan(c) {
  if (!c.dataset.ban) { c.dataset.ban = '1'; c.addEventListener('click', (e) => { if (!newSeat() || ending || (rv && rv.set) || e.target.closest('.ficon, .cwait')) return; e.stopPropagation(); if (c.classList.contains('syu')) syuHide(); else syuShow(); }); }   // 盤を押すと3人の収支（問題集では出さない）。卓の早送りには伝えない
  const me = S.players[G.human], k0 = JSON.stringify([S.left, S.dealer, G.human, G.sid]);
  let b = banEl;
  if (!b || b.dataset.k !== k0) { b = banEl = banMake(); b.dataset.k = k0; }   // 変わらない盤は作り直さない
  c.prepend(b);
  { const hr = $('hand').parentNode, rs = me.riichi && S.status !== 0; if (hr) { hr.classList.toggle('jri', !!rs); hr.classList.toggle('jop', !!(rs && me.open)); } }   // 自分のリーチの札とチップは、手牌の左の決まった所
  const key = G.sid + ':' + G.handNo; if (!rv && S.status !== 0 && c.dataset.te !== key) { c.dataset.te = key; syuHide(); if (!G.decs.length) kazeShow(1800); }   // 局の始まりだけ、3席の風を大きく見せる
  if (c.classList.contains('syu')) syuDraw(c);
}
function banMake() {
  const b = el('div', 'ban'), n = Math.max(0, S.left), r = 37.6, m = 81.5, sue = n <= 4, x = m + 2 * r * Math.min(1, n / BAN_MAX), at = (deg, q) => [m + q * Math.cos(deg * Math.PI / 180), m + q * Math.sin(deg * Math.PI / 180)];
  const ang = { bottom: 90, left: 180, right: 0 };
  const op = ['bottom', 'right', 'left'][rel(S.dealer)];
  // 欠けた所＝同じ大きさの丸い影が右から入る。数字は1色（象牙色）で、月の中心だけ静かに暗くして、明るい面でも影の中でも読めるようにする
  const mo = `x="${m - r}" y="${m - r}" width="${2 * r}" height="${2 * r}"`;
  b.innerHTML = `<svg viewBox="0 0 163 163" aria-hidden="true"><defs><mask id="banhi"><rect width="163" height="163" fill="#000"/><circle cx="${m}" cy="${m}" r="${r}" fill="#fff"/>${n < BAN_MAX ? `<circle cx="${x.toFixed(2)}" cy="${m}" r="${r}" fill="#000"/>` : ''}</mask><radialGradient id="banku"><stop offset="0" stop-color="#101c30" stop-opacity=".74"/><stop offset=".62" stop-color="#101c30" stop-opacity=".56"/><stop offset="1" stop-color="#101c30" stop-opacity="0"/></radialGradient></defs><image href="tsuki_kurai.webp" ${mo}/>${n ? `<image href="tsuki_akarui.webp" ${mo} mask="url(#banhi)"/><ellipse cx="${m}" cy="${m + 1}" rx="31" ry="27" fill="url(#banku)"/>` : ''}</svg>`;
  { const t = el('div', 'nokori' + (sue ? ' sue' : '')); t.append(el('span', '', '残り'), el('b', '', String(n))); b.appendChild(t); }
  b.setAttribute('role', 'img'); b.setAttribute('aria-label', `残り ${n}枚、親は${S.dealer === G.human ? 'あなた' : seatName(S.dealer)}`);
  b.appendChild(el('i', 'oya ' + { bottom: 'sita', left: 'hidari', right: 'migi' }[op]));
  const put = (cl, deg, q, t) => { const [u, v] = at(deg, q), e = el('span', cl, t || ''); e.style.left = u / 1.63 + '%'; e.style.top = v / 1.63 + '%'; b.appendChild(e); };
  for (let i = 0; i < 3; i++) { const pos = ['bottom', 'right', 'left'][rel(i)]; put('bw' + (i === S.dealer ? ' oy' : '') + (pos === 'bottom' ? ' me' : ''), ang[pos], 61, windOf(i)); }
  return b;
}
// いま打つ番の席（相手の手を1つずつ見せている間も）。分からない時は -1
function turnSeat() { if (!S || !S.players || S.status === 0) return -1; const h = S.players.findIndex((p) => p.nHand % 3 === 2); return h >= 0 ? h : playing ? (S.lastWho + 1) % 3 : -1; }
function drawCenter() {
  const c = $('center');
  c.replaceChildren();
  c.classList.remove('wR', 'wL');
  const mid = el('div', 'cmid');
  mid.appendChild(el('b', '', rv ? (rv.src === 'past' && rv.rec ? `${rv.rec.n}局目` : rv.label) : `${G.handNo}局目`));
  if (G.last && !rv) { const x = el('span', 'clast', 'ラスト'); x.append(el('i', '', 'ゲーム')); mid.appendChild(x); }
  mid.appendChild(el('span', 'cleft', `余 ${S.left}`));
  const stk = el('span', 'csticks');
  const hb = el('span', 'sk'), ky = el('span', 'sk');
  hb.append('本場 ', el('b', '', String(S.honba)));
  ky.append('供託 ', el('b', '', String(S.kyotaku)));
  stk.append(hb, el('span', 'sdot', '・'), ky);
  mid.appendChild(stk);
  const tm = newLand() ? $('tmid') : null;   // 横向き：帯の真ん中に描く。中央の箱は風と点数（とオープンの待ち）だけになる
  if (tm) tm.replaceChildren(mid); else c.appendChild(mid);
  // オープンリーチの待ち（横向き）：その相手の顔の下に
  if (S.status !== 0) S.players.forEach((p, i) => {
    if (i === G.human || !p.open || !p.visible) return;
    const w = el('div', 'cwait ' + (rel(i) === 1 ? 'right' : 'left'));
    w.appendChild(el('span', 'grplabel', '待ち'));
    const ws = el('div', 'ws');
    for (let k = 0; k < 27; k++) if ((p.tenpai >>> k) & 1) ws.appendChild(tileEl(k * 4, 'xs'));
    w.appendChild(ws);
    // 新しい並び：待ちは盤の外、その人の顔の横（卓の内側）。1段4枚で2段まで。9種以上の時だけ6枚ずつに詰める。捨て牌の4列めが待ちの所まで来た時（右の席は19枚め、左の席は21枚めから）は、残った幅に2種まで。3種以上は数だけ出し、押すと全部見える
    if (newSeat()) { const n = ws.children.length; w.classList.toggle('n5', n > 4 && n < 9); w.classList.toggle('w9', n > 8); if (riverTiles(i).length > (rel(i) === 1 ? 18 : 20)) { w.classList.add('kawa4'); if (n > 2) ws.replaceChildren(el('b', 'wn', n + '種')); } w.addEventListener('click', (e) => { e.stopPropagation(); waitBig(p.tenpai); }); c.appendChild(w); return; }
    // 1.05：1段に入らない分は「＋n」。押すと、待ちを全部大きく出す
    w.addEventListener('click', (e) => { if (!ws.querySelector('.wmore')) return; e.stopPropagation(); waitBig(p.tenpai); });
    c.appendChild(w);
    c.classList.add(rel(i) === 1 ? 'wR' : 'wL');   // 自分の点を、待ちと反対の側へ寄せる（小さい画面で重なるため）
  });
  if (c.querySelector('.cwait') && !newSeat()) requestAnimationFrame(fitWaits);
  requestAnimationFrame(fitLeft);
  // 各プレイヤーの辺に「風・点数」を、その人の正面向きに（雀魂・天鳳と同じ）
  for (let i = 0; i < 3; i++) {
    const pos = ['bottom', 'right', 'left'][rel(i)];
    const g = el('div', 'cside ' + pos);
    g.appendChild(el('span', 'wind' + (i === S.dealer ? ' dealer' : ''), windOf(i)));
    g.appendChild(el('span', 'cscore', signed(rv ? S.delta[i] : tsuusan(i))));
    if (i === G.human) {
      const me = S.players[i];
      if (me.riichi) g.appendChild(el('span', 'chip hot', me.open ? 'オープン' : 'リーチ'));
    }
    c.appendChild(g);
    if (S.players[i].riichi) c.appendChild(el('span', 'stick ' + pos));
  }
  if (newSeat()) {
    drawBan(c);
    ky.replaceChildren('供託 ', el('i', 'cten'), el('b', '', '×' + S.kyotaku));
    { const v = rv ? S.delta[G.human] : tsuusan(G.human), m = el('span', 'cme'); m.append('自分 ', el('b', '', signed(v)), '枚'); mid.appendChild(m); }
  }
  // 1.07：描いたその場でも合わせる（上の2つは次の描画の前に走るが、描き直しが描画の合わせ直しの中から呼ばれた時は1こま遅れ、
  //   入りきらない待ちの牌が自分の札に掛かったまま出る事があった）
  if (newLand() && c.offsetWidth) { fitLeft(); if (c.querySelector('.cwait') && !newSeat()) fitWaits(); }
}
// 待ちの牌は1段だけ。入らない分は隠して「＋n」と数で出す
function waitBig(bits) {
  document.getElementById('infobig')?.remove();
  const o = el('div', ''), box = el('div', 'ibig wbig'), ws = el('div', 'ws');
  o.id = 'infobig';
  let n = 0;
  for (let k = 0; k < 27; k++) if ((bits >>> k) & 1) { ws.appendChild(tileEl(k * 4, 'sm')); n++; }
  box.append(el('p', '', `オープンリーチの待ち（${n}種）`), ws);
  o.append(box, el('p', 'ibclose', '押すと閉じます'));
  o.addEventListener('click', () => o.remove());
  document.body.appendChild(o);
}
// 1.06.3（卓の2段め）：相手の風と点数の段は、局の番号・残り・本場供託の文のすぐ下に置く（文が2行でも3行でも重ねない）。開発版（1.07）の fitLeft のうち、この置き方の所だけ
function fitLeft() {
  const cl = document.querySelector('#tmid .cleft, #center .cleft');
  if (!cl || !S) return;
  const mid = cl.parentElement, inBand = !!cl.closest('#tmid');
  if (newLand()) {   // 1.06.3（卓の2段め）：相手の風と点数の段は、局の番号・残り・本場供託の文のすぐ下（文が2行でも3行でも重ねない）
    if (inBand) setText(cl, `残り ${S.left}`);
    const c = $('center'), y = inBand ? Math.round(c.clientHeight * .2) : vRect(mid).bottom - vRect(c).top - c.clientTop + 2;   // 文が帯にある時は、箱の上から2割の所
    c.querySelectorAll('.cside.left, .cside.right').forEach((e) => { e.style.top = y.toFixed(1) + 'px'; });
  }
}
function fitWaits() {
  document.querySelectorAll('#center .cwait .ws').forEach((ws) => {
    ws.querySelectorAll('.wmore').forEach((x) => x.remove());
    ws.parentElement.classList.remove('more');
    const ts = [...ws.children];
    ts.forEach((t) => { t.style.display = ''; });
    const box = vRect(ws), me = document.querySelector('#center .cside.bottom'), mr = newLand() && me && me.offsetWidth ? vRect(me) : null;
    const hitMe = (t) => { if (!mr) return false; const r = vRect(t); return Math.min(r.right, mr.right) - Math.max(r.left, mr.left) > .5 && Math.min(r.bottom, mr.bottom) - Math.max(r.top, mr.top) > .5; };   // 自分の風・点数の札に掛かる牌（小さい画面）
    if (!box.width || ts.every((t) => vRect(t).right <= box.right + .5 && !hitMe(t))) return;
    const more = el('span', 'wmore', '');
    ws.appendChild(more);
    for (let k = ts.length - 1; k >= 0; k--) {   // 1枚も置けない時（両方の相手がオープンで、自分の札が中央にある小さい箱）は「n種」だけ
      ts[k].style.display = 'none';
      setText(more, k ? `＋${ts.length - k}` : `${ts.length}種`);
      if (vRect(more).right <= box.right + .5 && !ts.slice(0, k).some(hitMe) && !hitMe(more)) break;
    }
    ws.parentElement.classList.add('more');
  });
}
// 横の配置：自分の抜き牌は常に8枠（4列×2段）。手牌の幅（index.html の --LW）が4列ぶんを空けてあるので、重ねない。
//   万一入りきらない時（想定していない画面）は記録だけ残す（window.__pullOver。検査が見る）
function fitMine() {
  if (!newLand()) return;
  const hd = $('hand'), ts = [...hd.children].filter((c) => c.offsetWidth > 0 && !c.classList.contains('drawn') && !c.classList.contains('drawgap'));   // ツモ牌は枠の外に置く作りなので数えない
  window.__pullOver = ts.length ? Math.round((vRect(ts[ts.length - 1]).right - vRect(hd).right) * 10) / 10 : 0;
  // 自分の河の3段めが長い時（19枚め〜）：自分の抜き牌の上の段の手前で止まるように、7枚めからを詰めて重ねる（牌の大きさは同じ）
  const mp0 = $('mypull');
  mp0.classList.remove('tight0', 'tightp');   // Y3c：ふだんは付けない（どの枠も同じ間で、×2 になっても動かない）
  if (!newSeat()) { const dw = $('hand').querySelector('.drawn'); if (dw && dw.offsetWidth && mp0.firstElementChild && vRect(mp0).left < vRect(dw).right + 1) mp0.classList.add('tightp', 'tight0'); }   // ツモ牌に届く画面（想定外）：間を詰め、数字を牌の内側へ
  const r3 = document.querySelectorAll('#riverM .rrow')[2], pl = $('mypull').firstElementChild;
  if (r3 && pl && r3.children.length > 6) {
    const cs = [...r3.children]; cs.forEach((c) => { c.style.marginLeft = ''; });
    const ov = vRect(cs[cs.length - 1]).right - (vRect(pl).left - 1);   // Y3c：抜き牌の手前 1px まで使う（抜き牌の間は詰めない＝手牌が動かない）
    if (ov > 0) { const d = ov / (cs.length - 6); cs.slice(6).forEach((c) => { c.style.marginLeft = `-${d.toFixed(2)}px`; }); }
  }
}
function drawMine() {
  const me = S.players[G.human];
  const pull = $('mypull');
  const same = newLand() && sameBox(pull, JSON.stringify([me.pulled, dmKey()]));
  if (!same) pull.replaceChildren();
  if (same) { /* 前のまま */ }
  else if (newLand()) { pullSlots(me.pulled).forEach((row) => row.forEach(([t, n]) => { const w = el('span', 'pxc' + (n ? '' : ' pgh')); w.appendChild(tileEl(t, 'sm')); if (!n) w.querySelector('.t').setAttribute('aria-label', tileLabel(t) + '（抜いていない枠）'); if (n > 1) pullStack(w, n); if (n) dm(w, t); pull.appendChild(w); })); }
  else sortPulled(me.pulled).forEach((t) => pull.appendChild(tileEl(t, 'sm')));
  if (newLand()) { if (!same) { const c = [...pull.children]; dmLink(c.slice(0, 4)); dmLink(c.slice(4, 8)); } pull.boxHtml = pull.innerHTML; }
  pull.classList.toggle('many', !newLand() && me.pulled.length > 6);   // 7枚目からは、3列ぶんの幅に縮める（縦の配置だけ）
  pull.style.setProperty('--mc', String(Math.ceil(me.pulled.length / 2)));
  const meld = $('mymeld');
  meld.replaceChildren();
  me.melds.forEach((m, mi) => {
    const g = el('span', 'grp');
    meldSeq(m, G.human).forEach((x) => {
      if (!x.side) { g.appendChild(dm(tileEl(x.t, 'sm'), x.t)); return; }
      const side = (t) => { const c = el('span', 'cell l90'); c.appendChild(tileEl(t, 'rv')); return dm(c, t); };
      if (x.stack === undefined) { g.appendChild(side(x.t)); return; }
      const st = el('span', 'mstack');      // 加槓：足した牌を、横向きの牌の上に重ねる
      st.appendChild(side(x.stack));
      st.appendChild(side(x.t));
      g.appendChild(st);
    });
    dmLink(g.children);
    meldNo(g, mi + 1);
    meld.appendChild(g);
  });
  const st = $('mystate');
  st.replaceChildren();
  if (me.riichi) st.appendChild(el('span', 'chip hot', me.open ? 'オープン' : 'リーチ'));
  $('mystate2').replaceChildren(...[...st.children].map((x) => x.cloneNode(true)));
}
function draw() {
  drawTop();
  const L = (G.human + 2) % 3, R = (G.human + 1) % 3;
  drawOpenRow();
  const e2L = drawEdge('edgeL', L, 'left'), e2R = drawEdge('edgeR', R, 'right');
  const tb = document.querySelector('.table');
  tb.classList.toggle('e2', !!(e2L || e2R));
  if (e2L || e2R) tb.style.setProperty('--ECn', Math.max(e2L, e2R).toFixed(1) + 'px');   // どちらかの相手が2列目を使うときは、両側の列を広げる（中央の枠を動かさない）
  const land = isLand();
  drawPullCols('pullL', L, 'left', land ? 99 : 5);
  drawPullCols('pullR', R, 'right', land ? 99 : 4);
  drawRiver('riverL', L, 'left');
  drawRiver('riverR', R, 'right');
  drawRiver('riverM', G.human, 'me');
  drawCenter();
  drawMine();
  drawHand();
  fitMine();
  drawActions();
  drawFaces();
  const host = land ? $('bandL').querySelector('.blslot') || $('table') : $('table');
  const strip = document.querySelector('.rvstrip');
  if (strip && strip.parentNode !== host) strip.remove();
  if (rv) {
    const t = host.querySelector('.rvstrip') || host.appendChild(el('div', 'rvstrip'));
    t.classList.toggle('nani', !!rv.quiz && (newSeat() || !land));
    if (newSeat()) t.textContent = rv.quiz ? ''   // 新しい並びの左の枠は幅が14字ほど。何切るの見出しは下の naniObi
      : rv.back && rv.back.k === rv.list[rv.pos] ? `ミオの解説：${rv.back.turn || rv.turn}巡目`
      : rv.all ? `${rv.pos + 1}／${rv.list.length}手${rv.diff.has(rv.list[rv.pos]) ? '・ミオと違う' : ''}` : `ミオと違う選択 ${rv.pos + 1}／${rv.list.length}`;
    else t.textContent = rv.quiz ? `あなたの局から何切る（${rv.label}）　あと${rv.quiz.nLeft}問／全${rv.quiz.nAll}問`
      : rv.back && rv.back.k === rv.list[rv.pos] ? `ミオの解説の場面：${rv.label}・${rv.back.turn || rv.turn}巡目`
      : rv.all ? `見直し中：${rv.label}（${rv.pos + 1}／${rv.list.length}手${rv.diff.has(rv.list[rv.pos]) ? '・ミオと違う選択' : ''}）`
      : `振り返り中：${rv.label}（ミオと違う選択 ${rv.pos + 1}／${rv.list.length}）`;
    const cho = !(rv.back && rv.back.k === rv.list[rv.pos]);
    t.classList.toggle('cho', cho);
    if (cho && !newSeat()) {   // 狭いので短く。元の全文は読み上げに残す
      t.setAttribute('aria-label', t.textContent);
      const i = `${rv.pos + 1}／${rv.list.length}`;
      t.textContent = rv.quiz ? `${land ? '何切る' : 'あなたの局から何切る'}　あと${rv.quiz.nLeft}問／全${rv.quiz.nAll}問` : land ? (rv.all ? `見直し中　${i}手${rv.diff.has(rv.list[rv.pos]) ? '・ミオと違う' : ''}` : `振り返り中　違う選択 ${i}`) : t.textContent.replace(/：.*?の(?=\d+局目)/, '：');
    } else t.removeAttribute('aria-label');
    if (rv.quiz && (newSeat() || !land)) naniObi(t);
  } else if (strip) strip.remove();
  requestAnimationFrame(markInfoMore);   // 縦の画面に替えた時は、横の時の切り取りを外す
  outSoon();
  if (window.AGARI) AGARI.nao();
  if (window.HAKOBU) HAKOBU.hajimari();
}
// 何切るの見出し：2行。横は枠が狭いので、1行目に打った日時、2行目に残りの問数（何局目かは上の帯に出ている）。全文は読み上げに残す
function naniObi(t) {
  const land = isLand(), q = rv.quiz, w = whenOf(rv.rec.t), kazu = `あと${q.nLeft}問／全${q.nAll}問`, a = el('b', '', '何切る'), g = [el('span'), el('span')];
  g[0].append(a, land ? w : kazu); g[1].textContent = land ? kazu : rv.label; t.replaceChildren(...g);
  t.setAttribute('aria-label', `あなたの局から何切る（${rv.label}）　${kazu}`);
}
// ツモ牌（14枚目）は、切るまで右端に離して置き、切ったあとで手牌に入れる（何をツモったかが和了の後も分かり、北・華を引いても手牌が左右に動かない）。
// 自分の手番の場面はエンジンの pdrawn。相手の手を1手ずつ見せている途中（北・華を抜いて嶺上から引くところなど）は、前の場面から増えた1枚（myDrawn）。
// 和了ったあとは、ツモの和了牌。鳴いたあと（pafter）と、親の最初の手番（まだ引いていない）は、ツモ牌なし
function drawnNow() {
  const h = S.players[G.human].hand;
  if (h.length % 3 !== 2) return -1;
  if (S.status === 1) { if (S.pafter) return -1; if (S.pdrawn >= 0) return S.pdrawn; }
  else if (S.status === 0) { const w = (S.wins || []).find((x) => x.who === G.human && x.tsumo); return w && w.tile >= 0 ? w.tile : -1; }
  else if ((S.status === 3 || S.status === 4) && S.pdrawn >= 0) return S.pdrawn;   // ツモ和了・リーチ後の暗槓の問い
  return h.includes(myDrawn) ? myDrawn : playing && h.includes(nextDrawn) ? nextDrawn : -1;
}
function trackDrawn(prev, cur) {
  const h = cur.players[G.human].hand;
  if (h.length % 3 !== 2) { myDrawn = -1; return; }
  const ph = prev && prev.players && prev.players[G.human].hand;
  if (!ph) return;
  // 前の場面に無かった牌が1枚だけなら、それがツモ牌（抜いて補充した時は、枚数が同じまま1枚入れ替わる）
  const had = new Set(ph), nt = h.filter((t) => !had.has(t));
  if (nt.length === 1 && ph.length >= h.length - 1) myDrawn = nt[0];
}
// 手牌の並び。ふだんは牌の順。自分の番に北・華を1枚だけ抜いた時は並べ替えず、抜いた牌の場所へ前のツモ牌を入れ、補充の牌を右端に置く（残る牌は動かない）。次に切った時に、まとめて並べる。
// 最初の打牌の前と、同じ番に2枚以上抜いた時は、順でない牌が増えて読みにくいので、抜くたびに前のツモ牌を牌の順の所へ入れる（補充の牌は右端のまま）
let handSeq = { k: '', q: [], n: 0 };   // n＝この番に入れ替えた枚数
function handOrder() {
  const me = S.players[G.human];
  const list = me.hand.map((t, j) => ({ t, o: S.opts ? S.opts.tiles[j] : null }));
  const drawn = drawnNow();
  let rest = list.filter((x) => x.t !== drawn).sort((x, y) => x.t - y.t);
  if (!rv && S.status !== 0) {
    const k = [G.sid, G.handNo, me.river.length, me.melds.map((m) => m.tiles.length).join('')].join(':'), ids = rest.map((x) => x.t);
    if (handSeq.k === k) {
      const now = new Set(ids), old = new Set(handSeq.q), came = ids.filter((t) => !old.has(t)), q = [];
      handSeq.q.forEach((t) => { if (now.has(t)) q.push(t); else if (came.length) { q.push(came.shift()); handSeq.n++; } });
      handSeq.q = q.concat(came);
      if (handSeq.n > 1 || !me.river.length || (handSeq.q.length % 3 === 1 && q.length !== handSeq.q.length)) handSeq.q = ids;   // 増えただけの時も、ふつうに並べる
    } else handSeq = { k, q: ids, n: 0 };
    const at = new Map(rest.map((x) => [x.t, x])); rest = handSeq.q.map((t) => at.get(t));
  }
  const d = list.find((x) => x.t === drawn);
  return { rest, drawn: d || null, n: list.length };
}
function drawHand() {
  const box = $('hand');
  box.replaceChildren();
  const { rest, drawn, n } = handOrder();
  const sig = rest.map((x) => x.t).join(',') + '|' + (drawn ? drawn.t : '');
  if (sig !== handSig) { handSig = sig; handChangedAt = performance.now(); }
  const live = S.status === 1 && !playing && !rv;
  const add = (x, extra) => {
    const b = el('button', 'tilebtn' + (extra || ''));
    b.type = 'button';
    b.appendChild(tileEl(x.t, 'lg'));
    if (isDora(x.t)) b.classList.add('dora');   // 1.07：表示牌から決まるドラの印（新しい並び＝明るい面と輪郭の光、ほか＝右上の角の朱の三角。index.html）
    if (rv && rv.quiz && rv.quiz.ans === null && S.status === 1 && x.o) {
      // あなたの局から何切る：答える前。牌を選んで、もう一度押すと答える
      if (!x.o.can) b.classList.add('locked');
      if (x.t === sel) b.classList.add('sel');
      b.addEventListener('click', () => drillTap(x));
    } else if (rv) {
      if (x.t === rv.mineT) b.classList.add('mine');
      if (x.t === rv.botT) b.classList.add('botring');
      if (rv.back && rv.back.k === rv.list[rv.pos] && rv.decs[rv.back.k] === undefined && (rv.back.cands || []).includes(x.t)) b.classList.add('cand');
      if (rv.quiz && rv.quiz.ans !== null && x.t === rv.quiz.ans && S.status === 1) b.classList.add('pick');
      b.disabled = true;
    } else if (live && x.o) {
      const north = S.manual && !S.pafter && tileKind(x.t) === 23;
      if (!x.o.can && !north) b.classList.add('locked');
      if (mode) b.classList.add(x.o.can && x.o.riichi ? 'cand' : 'dim');
      if (mode && G.oadv && S.opts.openOk && x.o.can && x.o.riichi) { const k = openAdvice(x.o).kind; if (k !== 'out') b.classList.add(k === 'open' ? 'oyes' : k === 'hold' ? 'ohold' : 'ono'); }
      if (x.t === sel) b.classList.add('sel');
      if (G.hint && x.t === S.sugTile && S.sugKan < 0) b.classList.add('botpick');
      b.addEventListener('click', (e) => tapTile(x, e));
    } else b.disabled = true;
    b.setAttribute('aria-label', tileLabel(x.t));
    box.appendChild(b);
  };
  const tail = !rv && !drawn && n % 3 === 2 ? rest.length - 1 : -1;   // 鳴いた後・親の最初の手番：右端の1枚を、ツモ牌の場所に置く（切った後に、手牌の左端が動かない）
  rest.forEach((x, i) => { if (i !== tail) add(x); });
  if (newSeat()) dmLink(box.children);
  if (tail >= 0) add(rest[tail], ' drawn');
  if (drawn) add(drawn, ' drawn');
  if (drawn && newSeat() && !rv && S.status !== 0 && isDora(drawn.t)) {   // ツモって来たドラ：光が1度通る。途中で描き直しても、続きから
    const k = G.sid + ':' + G.handNo + ':' + drawn.t, now = performance.now();
    if (doraIn.k !== k) doraIn = { k, t0: now };
    if (now - doraIn.t0 < 500) { const e = box.lastElementChild; e.classList.add('kita'); e.style.setProperty('--hd', `${Math.round(doraIn.t0 - now)}ms`); }
  }
  if (drawn) { /* 上で足した */ }
  else if (rest.length && n % 3 === 1) {
    // ツモ牌がないときも、その場所を空けておく（ツモ牌が来たときに、ほかの牌の位置が動かない）
    const ph = el('span', 'tilebtn drawn ghostslot');
    ph.setAttribute('aria-hidden', 'true');
    ph.appendChild(tileEl(rest[0].t, 'lg'));
    box.appendChild(ph);
  } else if (rest.length && tail < 0) {
    // 振り返りで、14枚目がツモ牌でないとき（鳴いたあと・親の最初の手番）：全部並べて、ツモ牌の前の隙間だけ空ける（並びの幅を変えない）
    const gp = el('span', 'drawgap');
    gp.setAttribute('aria-hidden', 'true');
    box.appendChild(gp);
  }
  if (window.HIRAKU) HIRAKU.nao();
}
function tapTile(x, e) {
  if (playing || rv) return;
  if (itsu(e) - Math.max(handChangedAt, hairiAt) < 320) { if (handSig !== hairiSig || sel === x.t) return; hairiAt = itsu(e); }   // 手牌の並びが変わった直後のタップは、ねらった牌と違うことがあるので無視する
  if (tileKind(x.t) === 23) {
    // 北は切れない。自分で抜く設定なら、選んでもう一度押すと抜く
    if (!S.manual || S.pafter || mode) { const m = S.pafter && S.players[G.human].melds.slice(-1)[0]; flash(m && m.type === 1 ? 'カンの直後は、北を抜けません。次の番に抜けます' : '北は切れません'); return; }
    if (sel === x.t) { decide(7000 + x.t); return; }
    sel = x.t;
    drawHand();
    drawActions();
    return;
  }
  if (!x.o.can) { flash(kirenai(x.t)); return; }
  if (mode) {
    if (!x.o.riichi) { flash('その牌では、リーチできません'); return; }
    if (sel === x.t) { decide(x.t + (mode === 'open' ? 2000 : 1000)); return; }   // 宣言牌も、ふだんの打牌と同じ：触れて選び、もう一度押すと切る
    sel = x.t; drawHand(); drawActions();
    return;
  }
  if (sel === x.t) { decide(x.t); return; }
  sel = x.t;
  drawHand();
  drawActions();
}
function describe(code, kind) {
  if (code === 9999) return 'おまかせ';   // 前の版の「おまかせ」のボタンの手（いまは、切れる牌が無い時の「進む」だけ）
  if (kind === 1 && tezCode(code)) return `${tileLabel(code % 1000)}切り（手詰まり。${code < 4000 ? '下家' : '上家'}へ振る）`;
  if (kind === 3) return code === 1 ? '和了' : '見逃し';
  if (kind === 4) return code === 1 ? 'カン' : 'カンせず切る';
  if (kind === 2) return code === 2 ? '大明槓' : code === 1 ? 'ポン' : 'スルー';
  if (code >= 7000) return tileLabel(code - 7000) + 'を抜く';
  if (code >= 6000) return KIND_JA[code - 6000] + 'を加槓';
  if (code >= 5000) return KIND_JA[code - 5000] + 'を暗槓';
  const fl = Math.floor(code / 1000), t = code % 1000;
  return tileLabel(t) + (fl === 2 ? 'を切ってオープンリーチ' : fl === 1 ? 'を切ってリーチ' : '切り');
}
// 教本の「テンパイは即リーチ」と違う手をミオが選んだ時の一言。s＝「ミオなら：…（教本は即リー）」に続けて、箱の一番下に出す短い文、l＝解説の画面の文。違わなければ null
//   待ち3枚以下で相手のリーチが無く、1シャンテンに戻すと進む牌が38枚以上ある形は、教本にある例外なので出さない
//   理由を書くのは、待ち3枚以下・相手のリーチなし・進む牌18枚以上の時だけ（打ち直しで優位を確かめた所）。ほかは、対局中は計算をしないので、どちらが良いかは言えないと書く
// 振り返りの文。a＝あなたの手。即リー（オープンは入れない）と比べた時だけ、その差の答えに合わせる
//   即リーが優位＝教本どおり　差が無い＝即リーでも良い　分からない＝まだ言い切れない　ミオの手が優位＝上に理由が出ていれば、違う手とだけ言う。理由が無い時だけ「言葉にできていません」
//   mini＝卓の横の小さい箱に出す短い文
const KYOHON_TO = '私の手は、教本の「テンパイは即リーチ」と違います';
function kyohonSay(kn, v, a, mini) {
  const k = a >= 1000 && a < 2000 && v.sum ? v.sum.kind : '', say = (s, l) => (mini ? s : l);
  if (k === 'say' && v.sum.m > 0) return say('教本どおりで良い場面です', '教本の「テンパイは即リーチ」どおりで良い場面です。');
  if (k === 'none') return say('教本の即リーでも構いません', kn.u ? `${KYOHON_TO}が、即リーでも構いません。` : `${kn.l}ただ、即リーでも構いません。`);
  if (k === 'unk') return say('教本の即リーとの差は、まだ言えません', `${kn.u ? `${KYOHON_TO}。` : kn.l}即リーとの差は、まだ言い切れません。`);
  return say('ミオの手は、教本と違います', !kn.u ? kn.l : k !== 'say' ? `${KYOHON_TO}。即リーとの差は、まだ比べていません。` : v.w.text ? `${KYOHON_TO}。` : kn.l);
}
function kyohonNote(code, kind) {
  if (kind !== 1 || !(code >= 0 && code < 1000) || !S.opts || S.players[G.human].riichi || (typeof ZANMODE !== 'undefined' && ZANMODE)) return null;
  const T = S.opts.tiles.filter((v) => v.can), R = T.filter((v) => v.riichi && v.shanten === 0 && !noCountAfter(v));
  const x = T.find((v) => v.t === code);
  if (!R.length || !x) return null;
  const w = Math.max(...R.map((v) => v.uke)), few = w <= 3 && !S.players.some((p, i) => i !== G.human && p.riichi);
  const go = Math.max(0, ...T.filter((v) => v.shanten === 1).map((v) => v.uke));
  if (few && go >= 38) return null;
  if (x.shanten === 0 && R.every((v) => v.uke <= 2 && furiAfter(v.t, v.waits))) return null;   // フリテンで待ち2枚以下は、教本も「待ちが替わるまでダマ」
  if (!few || go < 18) return { s: '教本の即リーとの優劣は、まだ言えません', l: '私の手は、教本の「テンパイは即リーチ」と違います。理由は、まだ言葉にできていません。', u: true };
  return x.shanten > 0 ? { s: '待ちが少ないので、崩して広い待ちへ', l: `教本は「テンパイは即リーチ」ですが、待ちが${w}枚と少ないので、私は聴牌を崩して広い待ちを狙います。` }
    : { s: '待ちが少ないので、この巡は曲げない', l: `教本は「テンパイは即リーチ」ですが、待ちが${w}枚と少ないので、私はこの巡は曲げずに、手が替わるのを待ちます。` };
}
function sameChoice(a, b, kind) {
  if (a === b) return true;
  if (!(kind >= 2) && a >= 7000 && b >= 7000 && a < 9999 && b < 9999) return true;
  if (kind >= 2 || a >= 3000 || b >= 3000) return false;
  return tileName(a % 1000) === tileName(b % 1000) && Math.floor(a / 1000) === Math.floor(b / 1000);
}
function btn(label, cls, fn, disabled) {
  const b = el('button', 'act ' + (cls || ''), label);
  b.type = 'button';
  if (disabled) b.disabled = true; else b.addEventListener('click', fn);
  return b;
}
// ---- 連打の守り：続けて押している指は、押し始めた時に見えていた問い（自分の番・鳴き・和了・リーチの牌選びなど）にだけ効く ----
//   直前の押下から TAP_MA より短く、近く（48px）をもう一度押したら連打の続き。その間に問いが替わったら、手が止まるまで（TAP_MA あくまで）次の問いには答えない。
//   押し続ける限り延びる（上限は無い。進まないだけで、間違って決まる事は無い）。同じ問いの中の2度押し（牌を選んで、もう一度）は、そのまま効く。待ち時間は足さない
//   ボタンは、問いが出て TOI_MA の間も受けない（見てから押したのではない指）。その間に押し始めた連打も、手が止まるまで受けない（tapHaya）。キーボードは守らない
const TAP_MA = 300, TOI_MA = 250;
let rvAt = -1e9;   // 見直しを開いた時
let toiK = '', toiAt = 0, tapD = false, tapNg = false, tapHaya = false, tapR = null, tapT = -1e9, tapO = 0, tapT0 = 0, tapX = 0, tapY = 0, tapK = '', tapIma = '';
const toiKey = () => (rv && rv.quiz ? ['何切る', rv.quiz.id, rv.quiz.ans === null ? 0 : 1].join(':') : !S || playing || ending ? '-' : [G.sid, G.handNo, G.decs.length, S.status].join(':'));
const tapKey = () => toiKey() + '|' + (mode || '');
function toiMita() { const k = toiKey(); if (k !== toiK) { toiK = k; toiAt = performance.now(); } }
function tapMiru(e) {   // 押し始め（押せないボタンの上でも数える）
  const now = performance.now(), ren = now - tapT < TAP_MA && Math.hypot(e.clientX - tapX, e.clientY - tapY) <= 48;
  tapIma = tapKey();
  tapO = itsu(e); tapX = e.clientX; tapY = e.clientY;
  if (!ren) { tapK = tapIma; tapT0 = now; tapHaya = tapO - toiAt < TOI_MA; }
  tapR = [...document.querySelectorAll('#actr button')].filter((b) => naka(b.getBoundingClientRect()));
  tapD = true; tapNg = tapIma !== tapK || tapO < toiAt; tapT = now;
}
// 端末は、釦のすぐ外（すき間・華・空き）を押した指を、近い釦へ寄せる。押し始めの点が釦の四角の中に無ければ、その釦には決めない
const naka = (r) => tapX >= r.left && tapX <= r.right && tapY >= r.top && tapY <= r.bottom;
function tapTome(e) {   // 止めるなら true
  if (!tapD || !e.detail) return false;
  tapD = false;
  if (rv && !rv.quiz && (tapT0 <= rvAt || tapT - rvAt < TOI_MA) && e.target.closest && e.target.closest('#actl button, #actr button')) { tapT = performance.now(); return true; }   // 見直しが開く前から続けて押している指は、開いた画面の釦に当てない
  const b = e.target.closest ? e.target.closest('#hand button, #actr button') : null;
  if (!b || !S || (rv && !rv.quiz)) return false;   // 見直しの「前」「次」は、続けて押せる
  if (S.status > 0 && b.closest('#actr') && !tapR.includes(b) && !naka(b.getBoundingClientRect())) { tapT = performance.now(); return true; }
  const hayai = S.status > 0 && !!b.closest('#actr') && (tapHaya || tapO - toiAt < TOI_MA);
  tapT = performance.now();
  if (!tapNg && !hayai && tapKey() === tapIma) return false;
  if (tapT - tapT0 > 2500) { tapT0 = tapT; flash('連打の間は決まりません。ひと息おいて押してください', 2500); }
  return true;
}
function drawActions() {
  toiMita();
  const left = $('actl'), right = $('actr'), info = $('info');
  placeBands();
  left.replaceChildren();
  right.replaceChildren();
  info.replaceChildren();
  swDraw();
  if (!S) return;
  if (rv) { if (rv.quiz) drawDrill(); else drawReview(); return; }
  if (S.status === 0) {
    if (ending) return;   // 和了・流局の演出の間は、ボタンを出さない（終わると自動で結果の画面へ進む。卓を押せば、すぐ進む）。演出の後は、「卓を見る」で卓へ戻った時と、結果の画面が描けなかった時の道として残す
    right.appendChild(btn('結果を見る', 'pass', () => showResult()));
    if (!resMustSee()) right.appendChild(btn(nextText(), 'call', nextHand));
    return;
  }
  // 左のボタンは、相手の番も出したままにする（出たり消えたりすると、隣のドラ表示が左右に揺れる）。早送りは、自分のリーチの後だけ
  if (playing) { if (S.players[G.human].riichi) left.appendChild(btn('早送り', 'ghost', () => { skip = true; })); else if (ASK_ON && db) left.appendChild(btn('相談', 'ghost', () => flash('相談は、自分の番に送れます'))); return; }
  if (S.status === 2) {
    kikuHai(info, G.hint ? 'yoso' : ''); info.appendChild(el('p', 'ask', `${seatName(S.pfrom)}の ${tileLabel(S.ptile)}`));
    if (G.hint) mioHint(info, S.sugPon ? 'ポン' : 'スルー');
    if (ponNokoru()) right.appendChild(btn('ポン', 'call', () => decide(1)));
    else info.appendChild(el('p', 'ask', 'ポンすると切れる牌が残らないので、ポンはできません'));
    if (S.pkan) right.appendChild(btn('カン', 'call', () => decide(2)));
    right.appendChild(btn('スルー', 'pass suru', () => decide(0)));
    if (ASK_ON && db) left.appendChild(btn('相談', 'ghost', openLiveAsk));
    return;
  }
  if (S.status === 3 || S.status === 4) { drawAsk(info, right); return; }
  if (S.status !== 1) return;
  const o = S.opts;
  if (ASK_ON && db) left.appendChild(btn('相談', 'ghost', openLiveAsk));
  if (!o.any) {
    const to = [1, 2].map((d) => (G.human + d) % 3).filter((i) => (S.tezSel >> i) & 1 && tezPai(i) >= 0);
    info.appendChild(el('p', 'ask', to.length > 1 ? 'どちらに振るかを選んでください。切れる牌が無いので、役満を払います。' : '切れる牌がありません（全部がオープンリーチの和了牌）。「進む」を押すと、手詰まりとして進みます。'));
    if (to.length > 1) to.forEach((i) => right.appendChild(btn(`${seatName(i)}に振る`, 'call', () => decide((i === (G.human + 1) % 3 ? 3000 : 4000) + tezPai(i)))));
    else right.appendChild(btn('進む', 'call', () => decide(9999)));
    return;
  }
  if (mode) {
    const nm = mode === 'open' ? 'オープン' : 'リーチ', p = el('p', 'ask', G.hint ? '' : `${mode === 'open' ? 'オープンリーチ' : 'リーチ'}して切る牌を選んでください`);
    if (G.hint) p.append(el('span', 'askl', `${nm}の宣言牌を選んでください`), el('span', 'asks', `${nm}の牌を選ぶ`));   // 「ミオなら」が上に入るので、幅の狭い画面では短い方を出す
    if (sel >= 0) { p.replaceChildren(); if (G.hint) p.append(el('span', 'askl', `${tileLabel(sel)}切り${nm}。もう一度押すと決定`), el('span', 'asks', 'もう一度押すと決定')); else p.textContent = `${tileLabel(sel)}切り${nm}。もう一度押すと決定`; }
    info.appendChild(p);
    if (G.oadv && o.openOk) info.appendChild(openLine(o.tiles.find((v) => v.t === sel) || null, mode));
    if (G.hint) mioTurn(info);
    const eru = o.tiles.find((v) => v.t === sel);   // 選んである宣言牌。決める釦は初めから置き（選ぶまでは薄い）、選んだ時に「やめる」の場所を動かさない
    right.appendChild(btn(`${mode === 'open' ? 'オープン' : 'リーチ'}`, 'call', () => decide(sel + (mode === 'open' ? 2000 : 1000)), !eru));
    right.appendChild(btn('やめる', 'pass', () => { mode = null; sel = -1; drawHand(); drawActions(); }));
    return;
  }
  if (o.tiles.some((v) => v.can && v.riichi)) {
    right.appendChild(btn('リーチ', 'call', () => { mode = 'riichi'; sel = -1; drawHand(); drawActions(); }));
    if (o.openOk) right.appendChild(btn('オープン', 'call', () => { mode = 'open'; sel = -1; drawHand(); drawActions(); }));
    else info.appendChild(el('p', 'ask', '3件目のリーチなので、オープンにはできません'));
    if (G.oadv && o.openOk) info.appendChild(openLine(o.tiles.find((v) => v.t === sel) || null, null));
  }
  const norths = S.manual && !S.pafter ? S.players[G.human].hand.filter((t) => tileKind(t) === 23) : [];
  if (norths.length && G.sw.p && yaochuKinds() >= KOKUSHI_FROM) info.appendChild(el('p', 'ask', `么九牌 ${yaochuKinds()}種。北を1枚残しています`));
  if (norths.length) right.appendChild(btn('北を抜く', 'call', () => decide(7000 + (norths.includes(sel) ? sel : Math.max(...norths)))));
  o.ankan.forEach((k) => right.appendChild(btn(`カン ${KIND_JA[k]}`, 'call kan', () => decide(5000 + k))));
  o.kakan.forEach((k) => right.appendChild(btn(`カン ${KIND_JA[k]}`, 'call kan', () => decide(6000 + k))));
  const x = o.tiles.find((v) => v.t === sel);
  if (x && G.hint) {
    const sh = shText(x);
    const any = S.players.some((p, i) => i !== G.human && p.riichi && !p.open);
    const p = el('p', 'hint', tileLabel(x.t));
    p.append(el('span', 'kiru', 'を切ると'), `：${sh}、受け入れ ${x.uke}枚${any ? `、放銃率 ${pmText(x)}` : ''}`);   // 幅の狭い画面では「3索：…」と短くする（最後の放銃率まで箱に入れるため）
    info.appendChild(p);
  }
  if (G.hint) mioTurn(info);
}
// 自分の番の「ミオなら」。牌を選ぶ画面と、リーチを押した後の宣言牌を選ぶ画面で、同じ文を出す
function mioTurn(info) {
  const c = botCode(), kn = kyohonNote(c, 1);
  mioHint(info, describe(c, 1), kn ? '（教本は即リー）' : '');
  if (kn) info.appendChild(el('p', 'hint kyohon', kn.s));
}
// ヒントの「ミオなら」は、場面によらず箱の一番上（助言が長いと、下の行は箱に入りきらないため）。新しい番では、送った位置も上へ戻す
let mioAt = '';
function mioHint(info, text, tail) {
  const p = el('p', 'hint mio', `ミオなら：${text}`);
  if (tail) p.appendChild(el('span', 'nw', tail));   // かっこの中では折り返さない
  info.prepend(p);
  const k = `${G.sid}:${G.handNo}:${G.decs.length}`;
  if (k !== mioAt) { mioAt = k; info.scrollTop = 0; }
}

// ---- 先制オープンの助言：単元1の決まり。1.06.33 で、bot の基準（翻数・親子・山の残り）から差し替えた。開発版と同じ ----
// 決まり：先制リーチすると決め、宣言牌を決めた後、見た目枚数（自分から見えていない待ちの牌の枚数）を数える。8枚以下は普通のリーチ。10枚以上はオープンリーチ。
// 9枚は、どちらを選んでもよい（内部の印は記録の互換のため 'hold' のまま）。
// 先にリーチ者がいる時（追っかけ）は、決まりの対象外。研究で指定した bot の型（v24）を相手に確かめた決まりで、人が相手の時は未確認。
// 待ちの枚数はエンジンの uke（自分から見えていない待ち牌の枚数。金・紫の5は同じ5、白ぽっちは白。リーチ後の白ぽっちの分は足さない）。
// bot（相手の2人と、ヒント・おまかせの手）は別の基準で打つ（x.open）。ここでは「bot の基準では…」と言う時だけ使う
// 返す値：kind＝'riichi'｜'open'｜'hold'｜'out'、label＝判定の言葉、fact＝この手の事実、why＝基準の表の区分（8枚以下・10枚以上。9枚は「どちらでも正解」。対象外は理由の文）、bot＝bot の基準（決まりと同じ向きなら ''）
const OPEN_LABEL = { riichi: '普通のリーチ', open: 'オープン', hold: 'どちらでも', out: '対象外' };   // 横の画面の小さい箱に1行で収める。理由は2行目と「基準」に
function openRuleKind(u, chase) { return chase ? 'out' : u <= 8 ? 'riichi' : u === 9 ? 'hold' : 'open'; }
// 国士無双のテンパイ（切った後の13枚が全部ヤオ九牌で、12種類以上）。エンジンの待ちの枚数（uke）は国士を数えない（0 になる）ので、決まりを当てない。北が待ちになる手は単元1の範囲の外
function kindsAfter(x) {
  const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human];   // 振り返りでは、その牌を持つ席（牌の番号は1枚ずつ別）
  const h = me.hand.slice(), i = h.indexOf(x.t);
  if (i >= 0) h.splice(i, 1);
  return h.map((t) => (t >= 0 && t < 108 ? tileKind(t) : -1));
}
// 切った後の13枚が、国士無双のテンパイか（ヤオ九牌だけで、12種類以上）
function kokushiAfter(x) { const ks = kindsAfter(x); return ks.length === 13 && ks.every((k) => YAOCHU_KINDS.has(k)) && new Set(ks).size >= 12; }
// 切った後の手牌に北が残る手（エンジンの待ちの枚数は北を数えない）。決まりを当てない
function northKept(x) { return kindsAfter(x).includes(NORTH_KIND); }
function openAdvice(x) {
  const nc = kokushiAfter(x) ? '国士無双' : northKept(x) ? '北を手に残す手' : '';
  if (nc) return { kind: 'out', label: OPEN_LABEL.out, fact: nc, why: 'この欄では、待ちの枚数を確かめられない', bot: '', nocount: true };
  const chase = S.players.some((p, i) => i !== G.human && p.riichi), u = x.uke, kind = openRuleKind(u, chase);
  const bo = x.open ? 'オープン' : '普通のリーチ';
  if (kind === 'out') return { kind, label: OPEN_LABEL.out, fact: 'すでにリーチ者がいる', why: '決まりは、先制の時だけ', bot: `ミオの基準では、${bo}` };
  // 1.07：横の画面の小さい箱で1行に収める。判定（普通のリーチ・オープン）は1行目の札にあるので、ここは基準の表の左の列（枚数の区分）だけ。
  //   9枚は区分が事実と同じになるので、表の右の列（どちらでも正解）。前は「8枚以下は、普通のリーチ」などで、912×420 でも箱の下に隠れていた
  const why = kind === 'riichi' ? '8枚以下' : kind === 'open' ? '10枚以上' : 'どちらでも正解';
  const bot = kind === 'hold' || (kind === 'open') !== !!x.open ? `ミオの基準では、${bo}` : '';
  return { kind, label: OPEN_LABEL[kind], fact: `見た目${u}枚`, why, bot };
}
// 北を手で使えるのは小四喜・大四喜・国士無双だけ。ほかの形で北が残るとテンパイにならない。その3つの北待ちは、他家が抜いた北でロンできる
const NORTH_KIND = 23;
// 待ち牌を、手牌と鳴いた牌で4枚とも自分で使っている形。テンパイと数えない
// エンジンの待ちの印は、手の中で4枚持つ牌では消え、鳴きと暗槓が入った牌では残る。残った印から、合わせて4枚の牌を外して見る
function usedUp(x) {
  if (x.shanten !== 0 || noCountAfter(x)) return false;
  const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human], n = new Array(27).fill(0);
  kindsAfter(x).concat(...me.melds.map((m) => m.tiles.map(tileKind))).forEach((k) => { if (k >= 0 && k < 27) n[k]++; });
  for (let k = 0; k < 27; k++) if (((x.waits >>> k) & 1) && n[k] < 4) return false;
  return true;
}
function shText(x) {
  if (x.shanten !== 0) return `${x.shanten}シャンテン`;
  if (usedUp(x)) return '待ち牌を4枚とも自分で使っているため、ノーテン';
  const hand = S.players[S.human].hand.filter((t) => t !== x.t);
  return !x.waits && hand.some((t) => tileKind(t) === NORTH_KIND) ? '北をこの形では使えないため、ノーテン' : 'テンパイ';
}
// 抜いた北でのロンか：放銃した席の最後の抜き牌が、和了の牌
function pulledRon(st) {
  if (!st || st.status !== 0 || st.rtype < 2 || st.loser < 0 || !st.wins.length) return false;
  const pl = st.players[st.loser].pulled;
  return pl.length > 0 && pl[pl.length - 1] === st.wins[0].tile && tileKind(st.wins[0].tile) === NORTH_KIND;
}
function doraNext(k) {
  if (k <= 8) return (k + 1) % 9;
  if (k <= 17) return 9 + ((k - 9 + 1) % 9);
  if (k === 18) return 19;
  if (k === 19) return 18;
  if (k <= 23) return 20 + ((k - 20 + 1) % 4);
  if (k <= 26) return 24 + ((k - 24 + 1) % 3);
  return -1;
}
// 判定の欄（3行）：1行目＝判定と切る牌、2行目＝見た目枚数と決まり、3行目＝bot の基準（決まりと違う時）、その下に待ちの点。
// x＝選んでいる牌（なければ、待ちの点がいちばん高い牌（同じなら枚数の多いほう）で判定する。bot の打牌は見せない）。m＝押したボタン（'riichi'／'open'）
// いちばん強い待ちの話だけにする：選んでいないときは、枚数が同じでも弱い待ちの牌を出さない
function openLine(x, m) {
  const cands = S.opts.tiles.filter((v) => v.can && v.riichi);
  const chosen = !!(x && x.can && x.riichi);
  const rem = ex.api_remain ? Array.from(new Int32Array(ex.memory.buffer, ex.api_remain(), 27)) : null;
  const ws = (c) => (rem && c.waits ? waitTen(c, rem).v : c.uke);
  const tgt = chosen ? x : cands.slice().sort((a, b) => ws(b) - ws(a) || b.uke - a.uke)[0];
  const box = el('div', 'oadv');
  if (!tgt) return box;
  const a = openAdvice(tgt);
  const l1 = el('div', 'oa1');
  const kindOf = (v) => openAdvice(v).kind;
  l1.appendChild(el('b', a.kind === 'open' ? 'oyes' : a.kind === 'hold' ? 'ohold' : 'ono', a.label));
  l1.appendChild(el('span', 'otile', `${tileLabel(tgt.t)}切り`));
  if (!chosen && cands.some((v) => kindOf(v) !== a.kind)) l1.appendChild(el('span', 'onote', '切る牌で変わる'));
  // 押したボタンが、どの牌を切っても決まりと逆の時だけ知らせる（9枚・追っかけでは知らせない）
  if (m && cands.every((v) => kindOf(v) === (m === 'riichi' ? 'open' : 'riichi'))) l1.appendChild(el('span', 'owarn', m === 'riichi' ? '押したのはリーチ' : '押したのはオープン'));
  const b = el('button', 'olink', '基準');
  b.type = 'button';
  b.addEventListener('click', showOpenRules);
  l1.appendChild(b);
  box.appendChild(l1);
  const l2 = el('div', 'oa2');
  l2.appendChild(el('span', 'ofact', a.fact));
  if (a.why && a.kind !== 'out') { const w = el('span', 'owhy'); w.appendChild(phr(autoPhr(`（${a.why}）`))); l2.appendChild(w); }
  else if (a.why) { l2.appendChild(el('span', 'oarrow', '→')); const w = el('span', 'owhy'); w.appendChild(phr(autoPhr(a.why))); l2.appendChild(w); }   // 1.05：語の途中で折り返さない
  box.appendChild(l2);
  if (a.bot) box.appendChild(el('div', 'oa3', a.bot));
  // 待ちの点（教本の第五章と同じ数え方）：残り枚数＋字牌1種類2＋1・9（萬子も）1種類1＋翻1つ1。ミオの打牌の選び方（出やすさを掛けた枚数）とは別
  // この欄は対局中だけに出る。フリテンは自分で気づく物なので、引く点（−3）も、引いた合計も、引いた後の順番も出さない
  const wl = a.nocount ? null : waitTenLine(tgt, rem);   // 国士無双・北を手に残す手では、枚数を確かめられないので出さない
  if (wl) box.appendChild(wl);
  return box;
}
// 切った後の待ちがフリテンか：t＝切る牌、waits＝待ちの種類。自分の河と、いま切る牌に待ちが1つでもあれば、ロンできない
function furiAfter(t, waits) { return [t, ...S.players[S.human].river].some((q) => q >= 0 && tileKind(q) < 27 && (waits >>> tileKind(q)) & 1); }
const WAIT_W = (k) => (k >= 20 ? 1.8 : k >= 18 ? 1.7 : [1.4, 1.25, 1.05, 1.0, 1.0, 1.0, 1.05, 1.25, 1.4][k % 9]);
function waitStrength(x, rem) {
  let v = 0;
  const parts = [];
  for (let k = 0; k < 27; k++) {
    if (!((x.waits >>> k) & 1)) continue;
    const r = rem[k] | 0;
    v += r * WAIT_W(k);
    parts.push(`${KIND_JA[k]} ${r}枚×${WAIT_W(k) === 1 ? '1.0' : WAIT_W(k)}`);
  }
  return { v, parts };
}
// 待ちの点。翻には、リーチの1翻とドラ・色の5も入る（どの切り方にも付くリーチの分は、比べる時は同じ）
function waitTen(x, rem) {
  const han = x.ohan || 0, parts = [];
  let v = han;
  for (let k = 0; k < 27; k++) {
    const r = (x.waits >>> k) & 1 ? rem[k] | 0 : 0;
    if (r <= 0) continue;
    const p = k >= 20 ? 2 : k >= 18 || k % 9 === 0 || k % 9 === 8 ? 1 : 0;
    v += r + p;
    parts.push(`${KIND_JA[k]} ${r}枚${p ? `＋${p}` : ''}`);
  }
  if (han) parts.push(`${han}翻`);
  if (S.players.some((p, i) => i !== G.human && p.riichi)) parts.push('無スジを切る分は別に引く');
  return { v, parts };
}
function waitTenLine(tgt, rem) {
  if (!rem || !tgt || !tgt.waits) return null;
  const me = waitTen(tgt, rem);
  return el('div', 'oa5', `待ちの点 ${me.v}（${me.parts.join('・')}）`);
}
function openRulesEl() {
  const box = el('div', 'orules');
  box.appendChild(el('h2', '', '先制リーチをオープンにするか'));
  box.appendChild(el('p', '', '先制リーチすると決め、宣言牌を決めたら、その牌を切った後の見た目枚数（自分から見えていない待ちの牌の枚数）を数えます。'));
  const tb = el('table', 'otbl');
  [['見た目枚数', 'リーチ'], ['8枚以下', '普通のリーチ'], ['9枚', 'どちらでも正解'], ['10枚以上', 'オープンリーチ']].forEach((r, i) => {
    const tr = el('tr', '');
    r.forEach((c) => tr.appendChild(el(i ? 'td' : 'th', '', c)));
    tb.appendChild(tr);
  });
  box.appendChild(tb);
  box.appendChild(el('p', 'small', '8枚以下と10枚以上は、4つの検査を通った決まりです。9枚は、どちらを選んでもかまいません。9枚から開けるか、10枚から開けるかを先に自分で決めておくと、卓で迷わずに済みます。'));
  box.appendChild(el('p', 'small', '数え方：待ちの牌の種類ごとに、4枚から自分に見えている牌を除いた残りを数えて、合計します。見えている牌は、自分の手牌・3人の河・3人の副露（暗槓も）・ドラ表示牌。宣言牌と鳴かれた牌は、それぞれ1度だけ数えます。金の5・紫の5は同じ5として、白ぽっちは白として数えます。リーチの後に白ぽっちを引くと和了になる分は足しません。抜き牌は数えません。北が待ちになる手（国士無双など）は、この決まりの対象外です。判定の欄は、国士無双のテンパイと、切った後の手牌に北が残る手を「対象外」と出します（この欄では、待ちの枚数を確かめられません）。'));
  box.appendChild(el('p', 'small', '待ちの点は、フリテンの分を引く前の点です。'));
  const list = (title, items) => { box.appendChild(el('h3', '', title)); const ul = el('ul', ''); items.forEach((t) => ul.appendChild(el('li', '', t))); box.appendChild(ul); };
  list('使える場面', ['先制リーチの時だけ。追っかけは、別の線です。残る1人（リーチしていない人）が、ふだんリーチに降りる人なら、見た目枚数7枚以上でオープン、4枚以下は普通のリーチ（5〜6枚は、まだ言えません）。押す人か、分からない人なら、8枚以下は普通のリーチで、9枚以上はまだ言えません。',
    'リーチするかどうか、どの牌を切るかは、この決まりでは決めません。決めた後の、普通のリーチかオープンかの2択だけです。',
    'フリテンでも、ダマでロンできる役がなくても、先制リーチをすると決めた後は同じ決まりを使います。それぞれに分けた時の期待値の差は、まだ確かめていません。',
    '研究で指定した打ち方を相手にした計算で確かめた決まりです（月待の相手とは版が違います）。人が相手の時にも成り立つかは、まだ確認できていません。']);
  list('9枚をどちらでも正解にする理由', ['枚数だけの決まりを比べると、上位の2つは「9枚以上で開ける」と「10枚以上で開ける」でした。この2つで答えが分かれるのが9枚です。',
    'どちらの期待値が高いかは、研究では決まっていません（配牌と山を替えて計算し直すと首位が入れ替わり、調べた卓によって、有利なほうが逆になりました）。']);   // 1.07：言葉の決まり。前は「どちらが上か」「配を引き直すと」
  list('ミオの基準との違い', ['相手と、ヒントの手は、この決まりではなく、ミオの基準で打ちます。ミオの基準は、先制でリーチする場合、9枚以上はオープンにし、7〜8枚でも、親か子か・翻数・山の残り・本場の条件を選んでオープンにします。',
    '判定の欄に「ミオの基準では…」と出るのは、決まりとミオの基準が違う時（と、9枚・追っかけの時）です。国士無双のテンパイと、切った後の手牌に北が残る手は「対象外」と出し、ミオの基準も出しません。',
    '決まりどおりに打つと、振り返りで「ミオと違う選択」に数えられる事があります。',
    'ミオの基準は、人が覚える決まりとしては確かめていません。']);
  box.appendChild(el('p', 'small', '出典：教材の単元1「先制リーチをオープンにするか」。'));
  return box;
}
// 五等の卓のメニュー。形はザンと DUO のメニューと同じ（choumen.css の .zmenu）
function goMenu() {
  haiMita(true);
  const sh = $('sheet'), box = el('div', 'zmenu'), j = goJo(), row = el('div', 'rbtns'), at = performance.now(), b = (t, c, go) => btn(t, c, (e) => { if (performance.now() - at > 350 || !(e.clientX || e.clientY)) go(); });
  box.append(el('h2', '', 'ロケット五等'), el('p', '', j.sub), el('p', '', '成績は、ミオの席の「振り返る」で。')); $('sheetbody').replaceChildren(box);
  row.append(b('卓に戻る', 'primary big', () => { closeSheet(); draw(); }), b(S.status > 0 ? '中断する（続きは残る）' : '待ち席へ', 'pass big', () => { closeSheet(); robiHe('machi'); })); $('sheetfoot').replaceChildren(row);
  sh.classList.remove('res', 'one', 'two', 'w3', 'multi', 'pay', 'withart'); sh.classList.add('on'); sh.scrollTop = 0;
}
function showOpenRules(src) {
  const sh = $('sheet'), body = $('sheetbody'), foot = $('sheetfoot');
  sh.classList.remove('res', 'two');
  body.replaceChildren(openRulesEl());
  if (foot) foot.replaceChildren(btn('閉じる', 'call', () => { closeSheet(); if (src === 'menu') { pageMa(); $('menu').classList.add('on'); } }));   // 設定から開いた時は、設定へ戻る
  sh.classList.add('on');
  sh.scrollTop = 0;
}

// ---- 局の結果 ----
function handTiles(i, size) {
  const p = S.players[i], g = el('div', 'resulthand');
  p.hand.slice().sort((x, y) => x - y).forEach((t) => g.appendChild(tileEl(t, size)));
  p.melds.forEach((m) => g.appendChild(meldEl(m, 'xs', i)));
  if (p.pulled.length) g.appendChild(tilesRow(sortPulled(p.pulled), 'xs', '抜き'));
  return g;
}
// ---- 和了の申告：ルール表の「申告の仕方」の順（① 打点 → ② 祝儀 → ③ サイコロ）に、1段ずつ見せる。数字は全部エンジンの内わけ（w.det）から ----
let declSkip = false, declSeq = 0, declPg = {};
// 卓・受付・成績に出す枚数。和了を最後の段まで見せ終えるまでは、和了の前の数のまま（裏・冬・サイコロの前に「卓を見る」や受付を押しても、先の枚数が分からないように）。ダブロンは2人とも見せ終えてから
let tsuIma = null;   // 打っている局の状態（見直しの間は S が別の局になるので、覚えておく）
const tsuK = () => G.seed.join() + ':' + G.handNo;
const misezumi = (s) => !s.wins.length || s.wins.every((w, p) => { const k = G.sid + ':' + G.handNo; return declPg[k + ':' + p] || (resKey === k && p < resPage); });
const machuuDelta = (s, i) => { const w = s.wins.find((x) => x.who === i); return s.cat[i][5] + s.cat[i][10] - (w ? w.det.kyotaku : 0); };   // 局の途中で動いた分（抜いた春と、リーチの供託）
function tsuusan(i, owari) {   // owari＝終わった局の分だけ（受付の「この対局」）
  if (S && !rv) tsuIma = { k: tsuK(), s: S }; const v = G.totals[i], s = tsuIma && tsuIma.k === tsuK() ? tsuIma.s : null; if (!s) return v;
  if (s.status !== 0) return owari ? v : v + s.delta[i];
  if (misezumi(s)) return v;
  return v - (handSaved(G) ? s.delta[i] : 0) + (owari ? 0 : machuuDelta(s, i));
}
const miseMae = (h) => { tsuusan(0); return !!tsuIma && tsuIma.k === tsuK() && tsuIma.s.status === 0 && h.sid === G.sid && h.n === G.handNo && !misezumi(tsuIma.s); };   // まだ見せ終えていない局の記録か
const kaoDelta = (i) => (rv || misezumi(S) ? S.delta[i] : S.rtype === 1 ? -1 : machuuDelta(S, i));   // 顔に使う増減。ツモは、いつも払う
const declMita = () => !!declPg[fyKagi()], declOku = () => { declPg[fyKagi()] = 1; };   // 申告を見せ終えた頁（ダブロンの2人めも、初めて見る時は順に出す）
const times = (name, n) => (n > 1 ? `${name}×${n}` : name);
const B = (text) => ({ b: text });
const DIM = (text) => ({ dim: text });
const BLIST = (names) => names.flatMap((nm, i) => (i ? ['、', B(nm)] : [B(nm)]));
function putParts(ct, parts) {
  parts.forEach((x) => {
    if (x === null || x === undefined || x === '') return;
    if (typeof x === 'string') ct.appendChild(document.createTextNode(x));
    else if (x.nodeType) ct.appendChild(x);
    else if (x.b !== undefined) ct.appendChild(el('b', '', x.b));
    else if (x.dim !== undefined) ct.appendChild(el('span', 'dim', x.dim));
  });
}
const NB = (...parts) => { const e = el('span', 'nb'); putParts(e, parts); return e; };      // 途中で折り返さないひとかたまり
function winTiles(w) {            // 和了者の牌（手牌＋ロン牌＋副露）
  const p = S.players[w.who], ts = p.hand.slice();
  if (!w.tsumo && w.tile >= 0) ts.push(w.tile);
  p.melds.forEach((m) => m.tiles.forEach((t) => ts.push(t)));
  return ts;
}
function colorFives(w) {          // 金・紫の5（1枚＝1ハン）の呼び名
  const n = {};
  winTiles(w).forEach((t) => {
    if (t < 0 || t >= 108) return;
    const k = t >> 2, c = t & 3;
    if ((k === 4 || k === 13) && c >= 2) { const nm = (c === 2 ? '金' : '紫') + KIND_SHORT[k]; n[nm] = (n[nm] || 0) + 1; }
  });
  const d = w.det, names = Object.keys(n);
  if (names.reduce((x, nm) => x + n[nm], 0) !== d.g5p + d.g5s) return [d.g5p ? times('色5p', d.g5p) : '', d.g5s ? times('色5s', d.g5s) : ''].filter(Boolean);
  return names.map((nm) => times(nm, n[nm]));
}
function yakuhaiNames(w, han) {   // 役牌：どの牌か（合わなければ「役牌」とだけ出す）
  const cnt = {};
  winTiles(w).forEach((t) => { if (t >= 0 && t < 108) cnt[t >> 2] = (cnt[t >> 2] || 0) + 1; });
  if (w.almighty && w.det.almKind >= 0) { cnt[24] = (cnt[24] || 0) - 1; cnt[w.det.almKind] = (cnt[w.det.almKind] || 0) + 1; }
  const seat = 20 + ((w.who - S.dealer + 3) % 3), names = [];
  let sum = 0;
  [24, 25, 26].forEach((k) => { if ((cnt[k] || 0) >= 3) { names.push(KIND_SHORT[k]); sum += 1; } });
  if ((cnt[20] || 0) >= 3) { const v = seat === 20 ? 2 : 1; names.push(v === 2 ? 'ダブ東' : '東'); sum += v; }
  if (seat !== 20 && (cnt[seat] || 0) >= 3) { names.push(KIND_SHORT[seat]); sum += 1; }
  return sum === han && names.length ? names.join('、') : `役牌${han > 1 ? `（${han}）` : ''}`;
}
function declSteps(w) {
  const d = w.det, who = w.who, dealer = who === S.dealer;
  const special = !!(d.rights & 256);                      // 流し役満・手詰まり放銃（役満として払う）
  const yakuman = d.yakuHan.some((x) => x.y >= 29);
  const oru = d.from < 0;                                   // 両者が払う（ツモ・流し役満）
  const steps = [];
  const add = (ph, no, label, parts, on, extra) => steps.push(Object.assign({ ph, no, label, parts, on }, extra || {}));
  // ドラの呼び名（1つ＝1ハン）：裏ドラをめくる前に数える分（pre）と、めくってから足す分（post）
  const pre = [], post = [];
  d.omote.forEach((x) => { if (x.n) pre.push(times(x.k === 23 ? 'ドラの北' : KIND_SHORT[x.k], x.n)); });      // 北がドラのときは、抜いた北の分（下の「北」）と別に数える
  colorFives(w).forEach((nm) => pre.push(nm));
  if (d.norths) pre.push(times('北', d.norths));
  if (d.north4) pre.push('4北（＋4）');
  const isAki = (t) => tileKind(t) === 29;
  const akiPre = Math.min(2, S.players[who].pulled.filter(isAki).length + S.dora.filter(isAki).length);   // 裏ドラ表示牌の秋は、めくってから
  const akiHanPre = (akiPre >= 1 ? d.g5p + d.g5s : 0) + (akiPre >= 2 ? d.b5 + d.norths : 0);
  if (akiHanPre) pre.push(times('秋', akiHanPre));
  d.ura.forEach((x) => { if (x.n) post.push(times(KIND_SHORT[x.k], x.n)); });
  const akiHanPost = d.aki1 + d.aki2 - akiHanPre;
  if (akiHanPost > 0) post.push(times('秋', akiHanPost));
  const hanPre = d.han0 - d.ura.reduce((x, y) => x + y.n, 0) - Math.max(0, akiHanPost);
  const yk = d.yakuHan.map((x) => (x.y === 8 ? yakuhaiNames(w, x.han) : x.han > 1 ? `${YAKU_JA[x.y]}（${x.han}）` : YAKU_JA[x.y]));
  // ① 打点
  if (special) {
    add(1, 1, '手牌の打点', [B(S.nagashi ? '流し役満' : '手詰まり放銃'), '（役満として払う）'], true);
    add(1, 2, '裏ドラ', [DIM('なし')], false);
  } else if (yakuman) {
    add(1, 1, '手牌の打点', BLIST(yk).concat([' ＝ ', B(d.mult > 1 ? kasaneYm(d.mult) : '役満')]), true);
    if (w.riichi) add(1, 2, '裏ドラ', post.length ? [post.join('、'), DIM('（祝儀に数える）')] : [DIM('裏なし')], post.length > 0, { ura: true });
    else add(1, 2, '裏ドラ', [DIM('なし（リーチしていない）')], false);
  } else {
    const head = BLIST(yk);
    if (pre.length) head.push('、' + pre.join('、'));
    const closing = d.rank0 >= 1 ? [' で ', B(RANK_JA[d.rank0])] : [`（${w.fu}符）`];
    if (w.riichi) {
      add(1, 1, '手牌の打点', head.concat([' の ', NB(B(`${hanPre}ハン`), ' から—')]), true);
      let tail = [post.length ? `—${post.join('、')} の ` : '—裏なし。'];
      if (w.riinomi) tail = tail.concat([B('リーチのみ'), '（ドラ・色牌・北・華牌なし）＝ ', B('役満払い')]);
      else tail = tail.concat([B(`${d.han0}ハン`)], closing);
      add(1, 2, '裏ドラ', tail, true, { ura: true });
    } else {
      add(1, 1, '手牌の打点', head.concat([' の ', B(`${d.han0}ハン`)], closing), true);
      add(1, 2, '裏ドラ', [DIM('なし（リーチしていない）')], false);
    }
  }
  const pts = oru ? `${w.chips}点オール` : `${w.chips}点`;
  const oya = dealer ? '親の' : '';
  const natsuWord = d.natsu >= 2 ? `夏×${d.natsu}` : '夏';
  let p3;
  if (special || yakuman || w.riinomi || d.rank0 >= 1) {
    const base = special || w.riinomi ? '役満' : yakuman && d.mult > 1 ? kasaneYm(d.mult) : RANK_JA[d.rank0];
    if (d.natsu > 0 && w.rank > d.rank0) p3 = [`${oya}${base}は、${natsuWord}で `, B(RANK_JA[w.rank]), ' なので、', NB(B(pts), ' です')];
    else p3 = [DIM(d.natsu > 0 ? `（${natsuWord}の効果なし）` : '（夏なし）'), `${oya}${base}、`, NB(B(pts), ' です')];
  } else {
    // 満貫未満は、符と翻で決まる。夏は、翻に足す
    const lead = d.natsu > 0 ? [`${natsuWord}で `, B(`${w.han}ハン`), '。'] : [DIM('（夏なし）')];
    if (w.rank >= 1) p3 = lead.concat([w.han >= 5 ? oya : `${oya}${w.fu}符${w.han}ハンは `, B(RANK_JA[w.rank]), '、', NB(B(pts), ' です')]);
    else p3 = lead.concat([`${oya}${w.fu}符${w.han}ハンは、`, NB(B(pts), ' です')]);
  }
  add(1, 3, '夏', p3, true);
  // 払う人と額（放銃者を先に）
  const payList = (col, unit) => BLIST([0, 1, 2].filter((o) => o !== who && d.paid[o][col] > 0).sort((x, y) => (y === d.from) - (x === d.from))
    .map((o) => `${seatName(o)} −${d.paid[o][col]}${unit}`));
  let p4 = [];
  if (d.honba > 0) p4.push(oru ? `${d.honba}本場で＋${d.honba}点ずつ。` : `${d.honba}本場で＋${2 * d.honba}点。`);
  const basePay = payList(0, '点');
  p4 = p4.concat(basePay.length ? basePay : [B('支払いなし')]);
  if (d.kyotaku > 0) p4.push(' ', NB(`供託 ${d.kyotaku}点も受け取る`));
  add(1, 4, '打点の\n支払い', p4, true);
  // ② 祝儀
  const iro = [];
  if (d.red) iro.push(`赤×${d.red}`);
  if (d.gold) iro.push(`金×${d.gold}`);
  if (d.purple) iro.push(`紫×${d.purple}`);
  add(2, 5, '色牌', d.iro > 0 ? [iro.join('＋') + ' ＝ ', B(`${d.iro}枚`), DIM('（赤1・金2・紫4）')] : [DIM('なし')], d.iro > 0);
  const bn = [];
  if (w.ippatsu) bn.push('一発 1');
  if (w.ura > 0) bn.push(`裏ドラ ${w.ura}`);
  if (w.almighty) bn.push('白ぽっち 1');
  add(2, 6, '一発・裏\n白ぽっち', d.bonus > 0 ? [bn.join('＋') + ' ＝ ', B(`${d.bonus}枚`)] : [DIM('なし')], d.bonus > 0);
  let p7 = [];
  if (d.sanbai > 0) p7 = p7.concat(['三倍満：', B(`${d.sanbai}枚オール`)]);
  if (d.rankShugi > 0) p7 = p7.concat(['役満：', B(`${d.rankShugi}枚`)]);
  add(2, 7, '三倍満\n役満', p7.length ? p7 : [DIM('なし')], p7.length > 0);
  add(2, 8, '春', d.haru > 0 ? ['表示牌の華牌（和了春）：', B(`${d.haru}枚オール`)] : [DIM('なし')], d.haru > 0);
  let p9 = [DIM('なし')];
  if (d.fuyu > 0) {
    p9 = [d.fuyu >= 2 ? 'チューリップ ' : 'アリス '];
    d.flips.forEach((f) => { p9.push(tileEl(f.t, 'xs' + (f.n ? '' : ' miss'))); p9.push(f.n ? ` ${f.n} ` : ' 外れ '); });
    if (fySaki(d) > 0) p9.push('…（まだ続く） ');
    if (d.fuyuHits > 0) p9.push(`当たり ${d.fuyuHits}枚${w.menzen ? ' ×2（門前）' : ''} ＝ `);
    p9.push(B(`${d.fuyuChips}枚`));
  }
  add(2, 9, '冬', p9, d.fuyu > 0);
  if (d.kMain > 0) add(2, '', '懸賞', [`${d.honba}本場：`, B(oru ? `${d.kMain}枚オール` : `放銃者 ${d.kMain}枚、もう1人 ${d.kSide}枚`)], true);
  const chipsPay = payList(1, '枚');
  add(2, 10, '祝儀の\n支払い', chipsPay.length ? chipsPay : [DIM('なし')], chipsPay.length > 0);
  // ③ サイコロ
  let p11 = [DIM('なし')];
  if (d.rights) {
    const names = RIGHT_JA.filter(([bit]) => d.rights & bit).map(([bit, nm]) => (bit === 256 ? (S.nagashi ? '流し役満' : '手詰まり放銃') : nm));
    p11 = [names.join('・') + '：'];
    d.rolls.forEach(([x, y]) => {
      p11.push(el('span', 'die', String(x)), el('span', 'die', String(y)));
      p11.push(x === 1 && y === 1 ? ' ピンゾロ20、もう1回 ' : x === y ? ' ゾロ目、もう1回 ' : ' ');
    });
    p11.push('＝ ', B(`${d.dice}枚オール`));
  }
  add(3, 11, 'サイコロ', p11, !!d.rights);
  // 試験用：読み上げる呼び名の数が、翻の数と合っているか
  const preCount = d.omote.reduce((x, y) => x + y.n, 0) + d.g5p + d.g5s + d.norths + d.north4 + akiHanPre;
  const postCount = d.ura.reduce((x, y) => x + y.n, 0) + akiHanPost;
  const yakuSum = d.yakuHan.reduce((x, y) => x + y.han, 0);
  steps.problems = [];
  if (!d.ok) steps.problems.push('engine');
  if (!special && !yakuman) {
    if (yakuSum !== w.yakuHan) steps.problems.push('yaku');
    if (yakuSum + preCount !== hanPre) steps.problems.push('pre');
    if (hanPre + postCount !== d.han0) steps.problems.push('post');
    if (akiHanPost < 0) steps.problems.push('aki');
    if (!w.riichi && postCount !== 0) steps.problems.push('ura-without-riichi');
    if (yk.some((x) => x.startsWith('役牌'))) steps.problems.push('yakuhai-name');
    if (colorFives(w).some((x) => x.startsWith('色'))) steps.problems.push('five-name');
  }
  return steps;
}
// ---- 和了画面（12/11 作り直し）：立ち絵と、役の札・点数を大きく。申告の順（① 打点 → ② 祝儀 → ③ サイコロ）は残し、ない項目は出さない ----
function fiveCounts(w) {          // 金・紫の5（1枚＝1翻）：[{ name, n }]
  const n = {};
  winTiles(w).forEach((t) => {
    if (t < 0 || t >= 108) return;
    const k = t >> 2, c = t & 3;
    if ((k === 4 || k === 13) && c >= 2) { const nm = (c === 2 ? '金' : '紫') + KIND_SHORT[k]; n[nm] = (n[nm] || 0) + 1; }
  });
  const d = w.det, names = Object.keys(n);
  if (names.reduce((x, nm) => x + n[nm], 0) !== d.g5p + d.g5s) return [{ name: '色5p', n: d.g5p }, { name: '色5s', n: d.g5s }].filter((x) => x.n);
  return names.map((nm) => ({ name: nm, n: n[nm] }));
}
// ① 打点の中身：pre＝裏をめくる前の札、post＝裏ドラの札、natsu＝夏の札、rank・han・pts＝結果
function hanInfo(w) {
  const d = w.det, who = w.who;
  const special = !!(d.rights & 256);
  const yakuman = d.yakuHan.some((x) => x.y >= 29);
  const oru = d.from < 0;
  const pre = [], post = [];
  let natsu = null;
  const natsuWord = d.natsu >= 2 ? `夏×${d.natsu}` : '夏';
  const isAki = (t) => tileKind(t) === 29;
  const akiPre = Math.min(2, S.players[who].pulled.filter(isAki).length + S.dora.filter(isAki).length);
  const akiHanPre = (akiPre >= 1 ? d.g5p + d.g5s : 0) + (akiPre >= 2 ? d.b5 + d.norths : 0);
  const akiHanPost = d.aki1 + d.aki2 - akiHanPre;
  if (special) pre.push({ name: S.nagashi ? '流し役満' : '手詰まり放銃', val: '役満払い' });
  else {
    d.yakuHan.forEach((x) => {
      if (x.y === 8) { const nm = yakuhaiNames(w, x.han); pre.push({ name: nm.startsWith('役牌') ? nm : '役牌 ' + nm.replace(/、/g, '・'), han: x.han }); }
      else pre.push(x.y >= 29 ? { name: YAKU_JA[x.y], val: '役満' } : { name: YAKU_JA[x.y], han: x.han });
    });
    if (!yakuman) {
      d.omote.forEach((x) => { if (x.n) pre.push({ name: 'ドラ ' + (x.k === 23 ? '北' : KIND_SHORT[x.k]), han: x.n, pai: ['dora', x.k] }); });
      fiveCounts(w).forEach((x) => pre.push({ name: x.name, han: x.n, pai: /^[金紫]/.test(x.name) ? ['iro', x.name.endsWith('p') ? 4 : 13] : null }));
      if (d.norths) pre.push({ name: newSeat() ? '抜きドラ（北）' : '北（抜き）', han: d.norths, pai: ['nuki', 23] });
      if (d.north4) pre.push({ name: '4北', han: d.north4, pai: ['yon', 23] });
      if (akiHanPre) pre.push({ name: '秋', han: akiHanPre, pai: ['hana', 29] });
    }
    if (w.riichi) {
      d.ura.forEach((x) => { if (x.n) post.push(yakuman ? { name: '裏ドラ ' + KIND_SHORT[x.k], val: `${x.n}（祝儀）`, pai: ['ura', x.k] } : { name: '裏ドラ ' + KIND_SHORT[x.k], han: x.n, pai: ['ura', x.k] }); });
      if (akiHanPost > 0 && !yakuman) post.push({ name: '秋（裏）', han: akiHanPost, pai: ['hana', 29] });
      if (!post.length) post.push({ name: '裏ドラ', val: 'なし', dim: true });
    }
    if (w.riinomi) post.push({ name: 'リーチのみ', val: '役満払い', hot: true });
  }
  let rank, han = '';
  if (special || yakuman || w.riinomi || d.rank0 >= 1) {
    const base = special || w.riinomi ? '役満払い' : yakuman && d.mult > 1 ? kasaneYm(d.mult) : RANK_JA[d.rank0];
    if (d.natsu > 0 && w.rank > d.rank0) { natsu = { name: natsuWord, val: `→ ${RANK_JA[w.rank]}`, hot: true, pai: ['hana', 28] }; rank = RANK_JA[w.rank]; }
    else rank = base;
    if (!special && !yakuman && !w.riinomi) han = `${w.han}翻`;
  } else {
    if (d.natsu > 0) natsu = { name: natsuWord, han: w.han - d.han0, pai: ['hana', 28] };
    rank = w.rank >= 1 ? RANK_JA[w.rank] : '';
    han = w.rank >= 1 ? `${w.han}翻` : `${w.han}翻 ${w.fu}符`;
  }
  return { pre, post, natsu, rank, han, pts: w.chips, oru };
}
// 払う人（放銃者を先に）：col 0＝点、1＝枚
function payNames(w, col, unit) {
  const d = w.det;
  return [0, 1, 2].filter((o) => o !== w.who && d.paid[o][col] > 0).sort((x, y) => (y === d.from) - (x === d.from))
    .map((o) => `${seatName(o)} −${d.paid[o][col]}${unit}`);
}
function yakuLi(r) {
  const li = el('li', (r.dim ? 'dim' : '') + (r.hot ? ' hot' : ''));
  li.appendChild(el('span', 'nm', r.name));
  const v = el('span', 'hn');
  if (r.han !== undefined) { v.appendChild(el('b', '', String(r.han))); v.appendChild(document.createTextNode('翻')); }
  else v.appendChild(el('i', '', r.val));
  li.appendChild(v);
  return li;
}
function resCard(cap, cls) {
  const c = el('div', 'rcard' + (cls ? ' ' + cls : ''));
  c.appendChild(el('div', 'rcap', cap));
  return c;
}
// 1人の和了（雀魂の並びにならう）：手牌 → ドラ・裏ドラ・抜き → 立ち絵（左）と ① 打点の札・翻・役の格・点数（右）→ ② 祝儀 → ③ サイコロ
function resWin(w) {
  const d = w.det, p = S.players[w.who], sec = el('section', 'rwin');
  if (S.wins.length > 1) {   // 1.06.3（開発版の R2b の見出しだけ）：和了が2人以上の時、誰の和了か・何人めかを見出しの帯で示す
    const k = S.wins.indexOf(w), nx = S.wins[k + 1], hd = el('h3', 'rwho2');
    hd.appendChild(el('span', 'rwt', `ダブロン ${k + 1}人め　${seatName(w.who)}の和了`));   // 並びはエンジンの順＝放銃者からツモ順が近い人が1人め（供託を取る人）
    if (nx) hd.appendChild(el('span', 'rwn', `次の画面：${seatName(nx.who)}の和了`));
    sec.appendChild(hd);
  }
  const g = el('div', 'rhand');
  const hand = p.hand.slice().sort((x, y) => x - y);
  if (w.tsumo && w.tile >= 0) { const j = hand.indexOf(w.tile); if (j >= 0) hand.splice(j, 1); }
  hand.forEach((t) => g.appendChild(tileEl(t, 'rs')));
  if (w.tile >= 0) { const a = tilesRow([w.tile], 'rs', ''); a.classList.add('agari'); g.appendChild(a); }
  p.melds.forEach((m) => g.appendChild(meldEl(m, 'rs', w.who)));
  sec.appendChild(g);
  const u = el('div', 'rdora');
  const d1 = el('span', 'dgrp');
  d1.appendChild(el('span', 'grplabel', 'ドラ'));
  S.dora.forEach((t) => d1.appendChild(tileEl(t, 'xs')));
  u.appendChild(d1);
  if (w.riichi && S.ura.length) {
    const d2 = el('span', 'dgrp'), back = el('span', 'uraback'), face = el('span', 'uraface');
    d2.appendChild(el('span', 'grplabel', '裏'));
    S.ura.forEach((t) => { back.appendChild(tileEl(-1, 'xs')); face.appendChild(tileEl(t, 'xs')); });
    d2.appendChild(back);
    d2.appendChild(face);
    u.appendChild(d2);
  }
  if (p.pulled.length) { const d3 = el('span', 'dgrp nuki'); d3.appendChild(el('span', 'grplabel', '抜き牌')); sortPulled(p.pulled).forEach((t) => d3.appendChild(tileEl(t, 'xs'))); u.appendChild(d3); }
  if (w.almighty && d.almKind >= 0) u.appendChild(el('span', 'rnote', '白ぽっち＝' + jaHai(KIND_SHORT[d.almKind])));
  sec.appendChild(u);
  // 立ち絵（和了った bot のときだけ）と ① 打点
  const mid = el('div', 'rmid');
  const ar = rel(w.who);
  if (ar && w.who !== S.tezWho) {
    mid.classList.add('art');
    mid.style.setProperty('--c', CHARS[ar].color);
    const a = el('div', 'rart');
    const gim = charaImg(CHARS[ar], 'good');
    if (gim) a.style.setProperty('--ar', (gim.w / gim.h).toFixed(4));
    a.innerHTML = charaSvg(ar, false, 'good');
    if ((charaImg(CHARS[ar], 'good') || {}).cut) a.classList.add('fade');   // 脚の途中までの絵は、下をぼかして切れ目を見せない
    mid.appendChild(a);
  }
  const hi = hanInfo(w);
  if (isLand() && mid.classList.contains('art')) sec.appendChild(mid);
  resWinW(w, hi, sec);
  if (!isLand() && mid.classList.contains('art')) sec.appendChild(mid);   // 縦は、いちばん下の空きに立ち絵
  return sec;
}
function jaHai(s) { return String(s).replace(/([1-9])([psm])/g, (m, n, k) => (k === 'm' ? '一二三四五六七八九'[n - 1] + '萬' : n + (k === 'p' ? '筒' : '索'))); }
// 役の行に出す牌（字の代わりに絵で）。lab＝前に付ける字、ts＝その行の翻を作った実物の牌（表示牌ではなく、ドラになった牌）。絵にしない行は null
function rowPai(w, r) {
  if (!r.pai) return null;
  const p = S.players[w.who], all = winTiles(w).concat(p.pulled), of = (k) => all.filter((t) => tileKind(t) === k), [f, k] = r.pai;
  if (f === 'dora' || f === 'ura') return { lab: f === 'ura' ? '裏ドラ' : 'ドラ', ts: k.map((x) => [0, 1, 2, 3].map((c) => x * 4 + c).find((t) => tileName(t) !== 'pocchi')) };   // 牌種ごとに1枚（赤や金の5でも、絵は普通の5）。枚数は翻の数で分かる
  if (f === 'iro') return { lab: r.name[0], ts: of(k).filter((t) => (t & 3) === (r.name[0] === '金' ? 2 : 3)) };
  if (f === 'nuki') return { lab: '抜きドラ', ts: p.pulled.filter((t) => tileKind(t) === 23).sort((a, b) => a - b).slice(0, 1) };   // 色は「抜き牌」と「色牌」に出る。ここは北1枚と翻
  if (f === 'yon') return { lab: '', ts: p.pulled.filter((t) => tileKind(t) === 23).slice(0, 1), tail: '4枚' };
  if (f === 'hana' && k === 28) return { lab: '', ts: p.pulled.concat(S.dora, w.riichi ? S.ura : []).filter((t) => tileKind(t) === 28).slice(0, 1), tail: el('span', 'natu', r.name.slice(1)) };   // 夏は、色が違っても1枚の絵に「×2」
  if (f === 'hana') return { lab: r.name.includes('裏') ? '裏' : '', ts: (r.name.includes('裏') ? S.ura : p.pulled.concat(S.dora)).filter((t) => tileKind(t) === k).slice(0, 2) };
  return null;
}
// ドラの行を1つに、裏ドラの行を1つにまとめる（翻は合計）。k＝牌種の並び
function doraMatome(rows) {
  const o = [], at = {};
  rows.forEach((r) => {
    const f = r.pai && r.pai[0]; if (f !== 'dora' && f !== 'ura') { o.push(r); return; }
    const n = r.han ?? parseInt(r.val, 10); if (!at[f]) { at[f] = { ...r, sum: 0, pai: [f, []] }; o.push(at[f]); }
    const q = at[f]; q.sum += n; if (!q.pai[1].includes(r.pai[1])) q.pai[1].push(r.pai[1]);
    if (r.han === undefined) q.val = q.sum + '（祝儀）'; else q.han = q.sum;
    q.name = (f === 'ura' ? '裏ドラ ' : 'ドラ ') + q.pai[1].map((k) => (k === 23 ? '北' : KIND_SHORT[k])).join('・');
  });
  return o;
}
// 牌の絵：同じ見た目の牌は1枚だけにして、2枚以上なら「×枚数」
function paiHtml(q, cls) {
  const h = el('span', 'ph ' + (cls || '')), g = new Map(); q.ts.forEach((t) => { const k = tileName(t), a = g.get(k); if (a) a.n++; else g.set(k, { t, n: 1 }); });
  g.forEach(({ t, n }) => { h.append(tileEl(t, 'yp')); if (n > 1) h.append(el('b', 'pn', '×' + n)); }); return h;
}
// 色牌（祝儀の付く赤・金・紫）の実物。枚数が精算の表と合わない時は null（字で出す）
// 紫の祝儀が付いた、表示牌の紫の夏（裏はリーチの人だけ）。手と抜き牌の紫だけで枚数が合う局（この決まりの前のエンジンで打った局）では空
function hyojiNatsu(w) {
  const natsu = (t) => tileKind(t) === 28 && (t & 3) === 3, mura = (t) => (t & 3) === 3 && [4, 13, 23, 28].includes(tileKind(t));
  const h = S.dora.concat(w.riichi ? S.ura : []).filter(natsu), n = winTiles(w).concat(S.players[w.who].pulled).filter(mura).length;
  return h.length && n + h.length === w.det.purple ? h : [];
}
function iroPai(w) {
  const d = w.det, col = (t) => { const k = tileKind(t), c = t & 3; return k === 4 || k === 13 ? (c === 2 ? 2 : c === 3 ? 3 : 0) : k === 23 ? (c < 2 ? 1 : c) : k === 28 && c === 3 ? 3 : 0; };
  const ts = winTiles(w).concat(S.players[w.who].pulled, hyojiNatsu(w)).filter(col), n = [0, d.red, d.gold, d.purple];
  return [1, 2, 3].every((c) => ts.filter((t) => col(t) === c).length === n[c]) ? ts.sort((a, b) => col(b) - col(a) || a - b) : null;
}
// この和了で、ほかの2人から受け取る枚数。T＝内訳の札（v の合計＝total）、pay＝払う人（放銃者が先）。kyo・stick・haru・out は、局の増減との差
function winCalc(w) {
  const d = w.det, ron = d.from >= 0, m = ron ? 1 : 2, T = [], add = (k, n, v) => { if (v) T.push({ k, n, v }); };
  const pay = [0, 1, 2].filter((o) => o !== w.who).sort((a, b) => (b === d.from) - (a === d.from)).map((o) => ({ o, b: d.paid[o][0], s: d.paid[o][1], v: d.paid[o][0] + d.paid[o][1] + d.paid[o][2] }));
  const sum = (k) => pay.reduce((a, p) => a + p[k], 0);
  if (d.rights & 256) { add('b', '役満払い', sum('b')); add('s', '祝儀', sum('s')); }
  else {
    add('b', '素点', w.chips * m); add('b', '本場', d.honba * 2); add('s', '色牌', d.iro * m);
    add('s', [w.ippatsu ? '一発' : '', w.ura > 0 ? '裏' + w.ura : '', w.almighty ? '白ぽっち' : ''].filter(Boolean).join('・'), d.bonus * m);
    add('s', '三倍満', d.sanbai * 2); add('s', '役満', d.rankShugi * m); add('s', '春', d.haru * 2); add('s', '冬', d.fuyuChips * m); add('s', '懸賞', ron ? d.kMain + d.kSide : d.kMain * 2);
  }
  add('d', 'サイコロ', d.dice * 2);
  const c = S.cat[w.who], ow = S.wins.find((x) => x !== w);
  return { T, pay, total: sum('v'), ron, kyo: d.kyotaku, stick: c[10] - d.kyotaku, haru: c[5], out: ow ? ow.det.paid[w.who].reduce((a, b) => a + b, 0) : 0, delta: S.delta[w.who] };
}
// 和了の申告の、声に出す言葉。途中では払わず、全部数えてから最後に合計を1回だけ言う（打点 → 祝儀 → 本場・懸賞 → サイコロ → 合計）。段ごとの文と、その段で数えた枚数（v＝放銃者、またはツモの1人分。side＝ロンの時の脇）を返す
function yomiage(w, hi) {
  const d = w.det, oru = d.from < 0, special = !!(d.rights & 256), yakuman = d.yakuHan.some((x) => x.y >= 29);
  const nm = (k) => (k === 23 ? '北' : jaHai(KIND_SHORT[k])), many = (x, n) => Array(n).fill(x), sum = (a) => a.reduce((x, y) => x + y, 0);
  const pay = [0, 1, 2].filter((o) => o !== w.who).sort((a, b) => (b === d.from) - (a === d.from)).map((o) => d.paid[o]), o = {};
  // 同じ呼び名は「北×2」とまとめる（表ドラの5筒と色の5筒も同じ5筒。並びは、はじめに出た順）
  const matome = (a) => { const m = new Map(); a.flatMap((x) => x.split('、')).forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].map(([x, n]) => (n > 1 ? `${x}×${n}` : x)).join('、'); };
  // 足した数を、項目ごとに言っていく：「色牌で9、裏1で10」
  const tasu = (a) => { let t = 0; return a.map(([x, n], i) => { t += n; return i ? `${x}${n}で${t}` : `${x}で${n}`; }).join('、'); };
  const names = RIGHT_JA.filter(([b]) => d.rights & b).map(([b, x]) => (b === 256 ? (S.nagashi ? '流し役満' : '手詰まり放銃') : x)).join('・');
  o.na = special ? names.split('・').pop() : '';
  if (special) {
    const b = pay[0][0] - (oru ? 1 : 2) * d.honba, s = pay[0][1] - d.kMain, s2 = oru ? 0 : pay[1][1] - d.kSide; o.ten = { v: b, side: oru ? 0 : pay[1][0], a: `${names}${S.nagashi ? '' : 'で役満払い'}なので、${b}枚から` };
    if (s || s2) o.shugi = { v: s, side: s2, items: [['祝儀', s]], a: `祝儀は${s}枚` + (s2 ? `、脇は${s2}枚` : '') };
  } else {
    const yk = d.yakuHan.map((x) => (x.y === 8 ? yakuhaiNames(w, x.han) : x.y === 9 ? (w.tsumo ? '海底' : '河底') : YAKU_JA[x.y]));
    const base = yakuman && d.mult > 1 ? kasaneYm(d.mult) : w.riinomi ? '役満' : RANK_JA[d.rank0], pts = `${w.chips}枚から`, up = d.natsu > 0 && w.rank > d.rank0 && (yakuman || d.rank0 >= 1);
    const natsu = d.natsu >= 2 ? `夏×${d.natsu}` : '夏', fin = d.rank0 >= 1 || yakuman || w.riinomi ? base + (up ? `。${natsu}で${RANK_JA[w.rank]}` : '') + 'なので、' + pts
      : (d.natsu ? `${natsu}で${w.han}ハン。` : '') + (w.rank < 1 || w.han < 5 ? `${w.fu}符${w.han}ハンは` : '') + (w.rank ? RANK_JA[w.rank] + 'なので、' : '') + pts;
    const aki = (hi.post.find((r) => r.name === '秋（裏）') || { han: 0 }).han, ura = yakuman ? [] : [].concat(...d.ura.map((x) => many(nm(x.k), x.n)), Array(aki).fill('秋'));
    o.yk = yk; o.ten = { v: w.chips, side: 0 }; o.na = up || (!d.rank0 && w.rank) ? RANK_JA[w.rank] : base;   // 見せ場に大きく出す名（満貫未満は空）
    if (w.riinomi) { o.ten.a = matome(yk) + 'の1ハンから'; o.ten.b = `裏なし。リーのみで${fin}`; }
    else if (yakuman) { o.ten.a = yk.join('、') + (w.riichi ? 'で役満から' : `で${fin}`); if (w.riichi) o.ten.b = (w.ura ? `裏は祝儀に${w.ura}枚。` : '裏なし。') + fin; }
    else {
      const akiPre = d.aki1 + d.aki2 - aki, a = [...yk, ...[].concat(...d.omote.map((x) => many(nm(x.k), x.n))), ...many('5筒', d.g5p), ...many('5索', d.g5s), ...(d.north4 ? [`4北で${d.norths + d.north4}つ`] : many('北', d.norths)), ...Array(akiPre).fill('秋')];
      const han = matome(a) + `の${d.han0 - sum(d.ura.map((x) => x.n)) - aki}ハン`;
      if (w.riichi) { o.ten.a = han + 'から'; o.ten.b = (ura.length ? matome(ura) + `の${d.han0}ハン` + (d.rank0 ? 'で' : '。') : d.rank0 ? `裏なし、${d.han0}ハンで` : '裏なし。') + fin; } else o.ten.a = han + (d.rank0 ? 'で' : '。') + fin;
    }
    const it = [['色牌', d.iro], ['一発', w.ippatsu ? 1 : 0], ['裏', w.ura], ['白ぽっち', w.almighty ? 1 : 0], ['三倍満', d.sanbai], ['役満', d.rankShugi], ['春', d.haru], [d.fuyu >= 2 ? 'チューリップ' : 'アリス', d.fuyuChips]].filter((x) => x[1]);
    if (it.length) { const side = oru ? 0 : d.sanbai + d.haru; o.shugi = { v: sum(it.map((x) => x[1])), side, items: it, saki: tasu(it.filter(([n]) => !/^(アリス|チューリップ)$/.test(n))), nani: [d.sanbai ? '三倍満' : '', d.haru ? '春' : ''].filter(Boolean).join('・'), a: (it.length > 1 ? tasu(it) + '。' : it[0][0] + 'で、') + `祝儀は${sum(it.map((x) => x[1]))}枚` + (side ? `、脇は${side}枚` : '') }; }
  }
  const hk = [[`${d.honba}本場`, oru ? d.honba : 2 * d.honba], ['懸賞', d.kMain]].filter((x) => x[1]);
  if (hk.length) { const side = oru ? 0 : d.kSide, t = sum(hk.map((x) => x[1])); o.honba = { name: hk.map((x) => x[0].replace(/^\d+/, '')).join('・'), v: t, side, items: hk, a: hk.map(([x, n]) => (x === '懸賞' ? `懸賞は${n}枚` : `${x}で${n}枚`)).join('。') + (side ? `、脇は${side}枚` : '') }; }
  if (d.rights) {   // どの条件で振れたかと、その牌（金ロケ＝金と紫の5の4枚、全ロケ＝紫の4枚は、その4枚そのもの）。回数＝ゾロ目の振り直しを除いた数
    const pull = S.players[w.who].pulled, n = d.rolls.filter(([x, y]) => x !== y).length, on = RIGHT_JA.filter(([b]) => d.rights & b).map(([b]) => b), ts = { 1: pull.filter((t) => t >= 108), 2: pull.filter((t) => t >= 108), 4: pull.filter((t) => tileKind(t) === 23), 8: w.almighty ? [w.tile] : [], 64: [18, 19, 54, 55], 128: [19, 55, 95, 111] };
    const yobi = { 1: '4華', 2: '8華', 64: '金ロケ', 128: '全ロケ', 256: names }, nm2 = (b) => yobi[b] || RIGHT_JA.find((x) => x[0] === b)[1];
    o.sai = { v: d.dice, side: oru ? 0 : d.dice, items: on.map((b) => [nm2(b), (ts[b] || []).slice().sort((x, y) => x - y)]),
      a: on.map(nm2).join('と') + (n > 1 ? `でサイコロ${n}回。` : 'でサイコロ。') + d.rolls.map(([x, y]) => (x === 1 && y === 1 ? 'ピンゾロで20' : `${x}と${y}で${x + y}`) + (x === y ? '、もう1回' : '')).join('、') + (d.rolls.length > 1 ? `。合わせて${d.dice}枚` : '枚') + (oru ? '' : '、脇も同じ') };
  }
  const all = pay.map((p) => sum(p)); o.goukei = { v: all[0], side: oru ? 0 : all[1] };
  return o;
}
// 和了の画面の中身：手牌の下の帯（obi.js）に、申告の順に1段ずつ。段ごとに、声に出す言葉・その内訳・受け取る枚数
function resWinW(w, hi, sec) {
  const d = w.det, y = yomiage(w, hi), sp = (cls, t) => el('span', cls, t === undefined ? '' : String(t));
  sec.classList.add('w3s');
  // 声に出す言葉。「、」「。」の所でだけ折る
  const yo = (t) => { const p = el('div', 'yo'); `「${t}」`.match(/[^、。]+[、。]?/g).forEach((x) => p.append(sp('nw', x), document.createElement('wbr'))); return p; };
  const chip = (a, n) => { const e = sp('ck1'); e.append(...a, el('b', '', String(n))); return e; }, chips = (a) => { const g = el('div', 'ck'); g.append(...a); return g; };
  const row = (r) => { const q = rowPai(w, r), v = r.han !== undefined ? r.han : r.val; return q && q.ts.length ? chip([...(q.lab ? [q.lab] : []), paiHtml(q), ...(q.tail ? [q.tail] : [])], v) : chip([jaHai(r.name)], v); };
  const oru = d.from < 0, kara = oru ? '2人から' : `${seatName(d.from)}から`, mai = (na, q) => ({ na, v: q && q.v, oru, kara, waki: !oru && q && q.side ? `脇から${q.side}枚` : '' }), D = [];
  // 役と素点：役 → 裏をめくった後（符・ハン・満貫などの名と、枚数は、ここまで出さない）
  const post = doraMatome(hi.post).filter((r) => !r.dim && !(w.riinomi && r.hot)), dai = y.yk && y.yk.length < 3 && y.yk.join('').length < 13 ? y.yk.join('・').replace(/、/g, '・') : '', na = y.na || (y.yk ? `${w.han}ハン` : ''), g1 = el('div', 'gr'), g2 = el('div', 'gr ato'), t0 = el('div', 'oda' + (dai ? '' : ' ato'), dai || na);
  if (y.yk && !w.riinomi && !d.yakuHan.some((x) => x.y >= 29)) t0.append(el('small', dai ? 'ato' : '', [w.han < 5 && w.rank < 1 ? `${w.fu}符` : '', dai || y.na ? `${w.han}ハン` : '', dai ? y.na : ''].filter(Boolean).join('　'))); else if (dai && na) t0.append(el('small', 'ato', na));
  g1.append(yo(y.ten.a), chips(doraMatome(hi.pre).map(row))); if (y.ten.b) g2.append(el('div', 'ura', '裏をめくって'), yo(y.ten.b));
  if (post.length || hi.natsu) g2.append(chips([...post, ...(hi.natsu ? [hi.natsu] : [])].map(row)));
  if (y.ten.b && g2.childElementCount) { const n = el('div', 'obnaka'), k = el('div', 'obkari'); n.append(...g2.childNodes); k.append(el('div', 'ura', '裏をめくって'), yo('裏1の3ハンで満貫なので、8枚から'), chips([chip(['裏ドラ'], 1)])); k.setAttribute('aria-hidden', 'true'); k.style.visibility = 'hidden'; g2.classList.add('obaku'); g2.append(n, k); }
  D.push({ id: 'ten', na: '役', e: OBI.dan('役と素点', [t0, g1, g2.childElementCount ? g2 : null], mai('素点', y.ten)), ms: 900, kei: ['素点', y.ten.v], ura: !!y.ten.b });
  // 祝儀：めくる冬がある時は、春までを先に、冬と祝儀の合計はめくった後の段に。当たる局も外れる局も、めくる前は同じ言い方にする
  const it = y.shugi ? y.shugi.items : [], fuyu = (n) => n === 'アリス' || n === 'チューリップ', saki = it.filter(([n]) => !fuyu(n)), nw = y.shugi ? y.shugi.a.match(/[^、。]+[、。]?/g) : [], fari = !!d.flips.length;
  const fz = fari && G.decl && fyShown !== fyKagi() ? fyBa(w) : null; if (fz) sec.append(fz);   // 冬をめくる場面。冬がある時だけ、1つの和了に1回
  if (saki.length) D.push({ id: 'shu', na: '祝儀', e: OBI.dan('祝儀', [yo(fari ? y.shugi.saki : y.shugi.a), chips(saki.map(([n, v]) => {
    const a = [n]; if (n === '色牌') { const ts = iroPai(w), iro = [d.red ? '赤' + d.red : '', d.gold ? '金' + d.gold : '', d.purple ? '紫' + d.purple : ''].filter(Boolean).join(' '); if (ts && ts.length) { const h = paiHtml({ ts }, 'hitotsuzutsu'); h.setAttribute('aria-label', iro); a.push(h); } else a.push(iro); }
    return chip(a, v);
  }))], mai(fari ? '冬の前まで' : '祝儀', { v: saki.reduce((a, x) => a + x[1], 0), side: y.shugi.side })), ms: 1000, kei: ['祝儀', saki.reduce((a, x) => a + x[1], 0)] });
  if (d.fuyu) {
    const kekka = fari ? [fyShiki(w).firstElementChild, d.fuyuChips ? yo(nw.slice(saki.length).join('')) : el('div', 'fynasi', '冬の祝儀はありません'), d.fuyuChips ? fyUchi(w) : null] : [el('div', 'fynasi', 'めくれる牌がありません')];
    D.push({ id: 'fuyu', na: '冬', e: OBI.dan(fyNa(d) + (fyKansou(d) ? ' 完走' : ''), kekka, mai('祝儀の合計', y.shugi)), ms: d.fuyuChips ? 1000 : 700, kei: y.shugi ? ['祝儀', y.shugi.v] : null });
  }
  if (y.honba) {   // 本場と懸賞は行を分ける（ロンの本場は放銃者だけ。脇が払うのは懸賞）
    const g = el('div', 'hon'); y.honba.items.forEach(([n, v]) => { const k = n === '懸賞', h = el('div'); h.append(sp('', k ? n : '本場'), el('b', '', `${v}枚`), sp('sd', k && y.honba.side ? `脇から${y.honba.side}枚` : !k && !oru ? '放銃者だけ' : '')); g.append(h); });
    D.push({ id: 'honba', na: y.honba.name, e: OBI.dan(y.honba.name, [yo(y.honba.a), oru && y.honba.items.length < 2 ? null : g], mai(y.honba.name, y.honba)), ms: 900, kei: [y.honba.name, y.honba.v] });
  }
  if (y.sai) {
    const t = chips(y.sai.items.map(([n, ts]) => { const e = sp('ck1', n); if (ts.length) { const h = sp('ph'); ts.forEach((x) => h.append(tileEl(x, 'yp'))); e.append(h); } return e; })), me = el('div', 'ods'); d.rolls.forEach(([a, b]) => { const g = sp(a === b ? 'zoro' : ''); g.append(YAMA.sai(a), YAMA.sai(b)); me.append(g); });
    D.push({ id: 'sai', na: 'サイコロ', e: OBI.dan('サイコロ', [t, me, yo(y.sai.a)], mai('サイコロ', y.sai)), ms: 700, kei: ['サイコロ', y.sai.v] });
  }
  sec.yama = { w, y, me: w.who === G.human }; const ym = yamaHyou(sec); D.push({ id: 'gou', na: '合計', e: OBI.goukei(ym.gou, ym.dai), ms: [1400, 1300, 1800][ym.dai] });
  if (S.wins[S.wins.length - 1] === w) { const e = el('div'), f = resFlow(); e.append(f); D.push({ id: 'uke', na: '受け渡し', e, ms: 0, ashi: [...f.querySelectorAll(f.chips ? '.rfashi' : '.rfwake, .rfnote')] }); }   // ダブロンの受け渡しは、2人めの後に1回
  OBI.kumu(sec, D);
}
// 大きさ合わせ：手牌は横いっぱい（鳴きが増えると、その分だけ小さい）。帯は、ドラの行の下から「次へ」の上まで
function fitWin() {
  const sh = $('sheet'), s = sh && sh.querySelector('.w3s'); if (!s) return;
  const h = s.querySelector('.rhand'), nx = sh.querySelector('.rnext'); if (!h || !nx || !h.offsetWidth) return;
  const w0 = 20; h.style.setProperty('--rsw', w0 + 'px');
  const cs = getComputedStyle(h), wide = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), used = () => { const a = h.firstElementChild, b = h.lastElementChild; return b.offsetLeft + b.offsetWidth - a.offsetLeft; };
  const u0 = used(); h.style.setProperty('--rsw', w0 * 2 + 'px'); const per = (used() - u0) / w0; h.style.setProperty('--rsw', Math.min(64, Math.floor((w0 + (wide - u0) / per) * 4) / 4) + 'px');   // per＝牌の幅 1px あたりの、全体の幅
  // 低い横の画面：言葉の帯が 84px より低くなる時は、その分だけ手牌を小さくする（牌の幅 26px まで）
  if (isLand()) { const t = nx.getBoundingClientRect().top - 10 - s.querySelector('.rdora').getBoundingClientRect().bottom, r = parseFloat(h.style.getPropertyValue('--rsw')); if (t < 84 && r > 26) h.style.setProperty('--rsw', Math.max(26, r - (84 - t) * .75).toFixed(2) + 'px'); }
  fyOku(); s.querySelectorAll('.od').forEach(fyFit); OBI.awaseru(s);
  const m = !isLand() && s.querySelector('.rmid.art'); if (m) { const Q = (e) => e.getBoundingClientRect(); m.style.height = '0px'; const z = Q($('sheetfoot')).top - Q(s).bottom - 6; m.style.height = z > 150 ? Math.min(z, 330) + 'px' : ''; m.hidden = z <= 150; }
  s.dataset.fit = h.style.getPropertyValue('--rsw');
}
function oru2(d) { return d.from < 0 ? `${d.kMain}枚オール` : `${d.kMain}枚／${d.kSide}枚`; }
// いちばん上の帯：だれが・どこから（左）、ロン・ツモ（右）
function resTop(w1) {   // w1：1人ずつ見せる時の、その枚の和了（ダブロンでも見出しはその1人）
  const top = el('div', 'rtop');
  const w0 = S.wins[0];
  let kind = '流局', who = '', from = '';
  if (S.tezumari && !(w1 && w1.who !== S.tezWho)) { kind = '手詰まり'; who = `${seatName(S.loser)} → ${seatName(S.tezWho)}`; from = '役満払い'; if (S.wins.length > 1 && !w1) who += `（${S.wins.filter((w) => w.who !== S.tezWho).map((w) => seatName(w.who)).join('・')}もロン）`; }
  else if (S.nagashi) { kind = '流し役満'; who = seatName(S.winner[0]); }
  else if (S.rtype === 1) { kind = 'ツモ'; who = seatName(w0.who); }
  else if (S.rtype >= 2) { kind = S.wins.length > 1 ? 'ダブロン' : 'ロン'; who = w1 ? seatName(w1.who) : S.wins.map((w) => seatName(w.who)).join('・'); from = pulledRon(S) ? `${seatName(S.loser)}の抜いた北で` : `${seatName(S.loser)}から`; }
  else {
    const tp = [0, 1, 2].filter((i) => S.tenpai[i]).map(seatName);
    who = tp.length ? `テンパイ：${tp.join('・')}` : '全員ノーテン';
  }
  const l = el('div', 'rwho', who);
  if (from) l.appendChild(el('span', 'from', ' ' + from));
  top.appendChild(l);
  top.appendChild(el('div', 'rkind' + (S.rtype === 0 && !S.nagashi ? ' draw' : ''), kind));
  return top;
}
// この局の収支：あなた・下家・上家の ±枚
function resSum() {
  const sum = el('div', 'rsum');
  [G.human, (G.human + 1) % 3, (G.human + 2) % 3].forEach((i) => {
    const r = rel(i), c = el('div', 'rp' + (S.wins.some((w) => w.who === i) ? ' win' : ''));
    const nm = el('div', 'nm');
    if (r) { const f = el('span', 'fc mini'); f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, seatMood(i)); nm.appendChild(f); }
    nm.appendChild(document.createTextNode(seatName(i)));
    c.appendChild(nm);
    c.appendChild(el('div', 'v' + (S.delta[i] > 0 ? ' pos' : S.delta[i] < 0 ? ' neg' : ''), signed(S.delta[i]) + '枚'));
    sum.appendChild(c);
  });
  return sum;
}
// 開いて見るもの：収支の内わけの表・ほかの人の手牌・記録の注意書き
function resMore() {
  const box = el('div', 'rafter');
  const order = [G.human, (G.human + 1) % 3, (G.human + 2) % 3];
  const det = el('details', 'rmore');
  det.appendChild(el('summary', '', '収支の内わけ'));
  const tbl = el('table', 'receipt');
  const hr = el('tr');
  ['', 'あなた', CHARS[1].short, CHARS[2].short].forEach((h) => hr.appendChild(el('th', '', h)));
  tbl.appendChild(hr);
  for (let k = 0; k < 12; k++) {
    if (!order.some((i) => S.cat[i][k])) continue;
    const tr = el('tr');
    tr.appendChild(el('th', '', CAT_JA[k]));
    order.forEach((i) => tr.appendChild(el('td', S.cat[i][k] < 0 ? 'neg' : '', S.cat[i][k] ? signed(S.cat[i][k]) : '')));
    tbl.appendChild(tr);
  }
  const tot = el('tr', 'sum');
  tot.appendChild(el('th', '', 'この局の合計'));
  order.forEach((i) => tot.appendChild(el('td', S.delta[i] < 0 ? 'neg' : '', signed(S.delta[i]))));
  tbl.appendChild(tot);
  det.appendChild(tbl);
  box.appendChild(det);
  const others = order.filter((i) => !S.wins.some((w) => w.who === i));
  if (others.length && (S.wins.length || !S.tenpai.every(Boolean))) {   // 流局で全員テンパイなら、上にもう全員の手牌が出ている
    const d2 = el('details', 'rmore');
    d2.appendChild(el('summary', '', S.wins.length ? 'ほかの人の手牌' : '全員の手牌'));
    others.forEach((i) => { d2.appendChild(el('p', 'who', seatName(i))); d2.appendChild(handTiles(i, 'xs')); });
    box.appendChild(d2);
  }
  if (dbState === 'none' || dbState === 'err') box.appendChild(el('p', 'rwarn', syncText() + '。設定の「記録」で写しを取れば、ミオに見せられます。'));
  return box;
}
// 冬（アリス・チューリップ）：めくった牌ごとに、何に当たったか。[{ t：めくった牌, n：当たり, why：理由, ks：当たった牌の種類 [k, 枚数], hana：華牌がめくれた }]
function fuyuWake(w) {
  const d = w.det, p = S.players[w.who], te = winTiles(w).concat(p.pulled), hana = p.pulled.concat(S.dora, w.riichi ? S.ura : []).filter((t) => tileKind(t) >= 27);
  const jun = (k) => { const [a, n] = k < 9 ? [0, 9] : k < 18 ? [9, 9] : k < 20 ? [18, 2] : k < 24 ? [20, 4] : [24, 3]; return [...new Set([k, a + (k - a + n - 1) % n, a + (k - a + 1) % n])]; };   // その牌と、上下の牌（端はつながる）
  return d.flips.map(({ t, n, retsu, dan }) => ({ retsu, dan, ...nani(t, n) }));   // retsu・dan（山の列と段）は、下の段もめくるルールの記録にだけ付く
  function nani(t, n) {
    const k = tileKind(t); if (k >= 27) return { t, n, hana: true, why: '華牌', ks: [[k, hana.length]] };
    const ks = (d.fuyu >= 2 ? jun(k) : [k]).map((x) => [x, te.filter((y) => tileKind(y) === x).length]).filter((x) => x[1]);
    return { t, n, why: !ks.length ? '外れ' : ks[0][0] !== k ? '上下' : ks.length > 1 ? '同じ牌と上下' : '同じ牌', ks };
  }
}
const fyRei = (k) => (k >= 27 ? 108 + (k - 27) * 2 : [0, 1, 2, 3].map((c) => k * 4 + c).find((t) => tileName(t) !== 'pocchi'));   // その種類の、ふつうの牌の絵
// 当たった牌：「4筒×2 6筒×1」。華牌は「華牌ぜんぶ×7」
function fyAtari(x) {
  const h = el('span', 'ph'); if (x.hana) { h.append(el('span', 'fyh', '華牌ぜんぶ'), el('b', 'pn', '×' + x.n)); return h; }
  x.ks.forEach(([k, n]) => h.append(tileEl(fyRei(k), 'yp'), el('b', 'pn', '×' + n))); return h;
}
const fyNa = (d) => (d.fuyu >= 2 ? 'チューリップ' : 'アリス');
const fySaki = (d) => d.fuyuHits - d.flips.reduce((a, x) => a + x.n, 0);   // 記録は10枚まで。その先の当たり
// 冬をめくる場面の枠。手牌・ドラ・抜き牌の下に重ねる。上から、残りの山・めくった牌と理由・HIT。場所は fyOku で決める
function fyBa(w) {
  const d = w.det, z = el('div', 'wfy'), a = el('div', 'fyt'); a.append(el('b', '', fyNa(d)), el('span', '', d.fuyu >= 2 ? '同じ牌・上下・華牌が当たり' : '同じ牌・華牌が当たり'));
  const m = el('div', 'fym'), r = el('div', 'fyr'), g = el('div', 'fyg'); g.append(el('b', '', '0'), el('span', '', 'HIT')); z.append(fyYama(), a, m, r, g); z.fw = w; return z;
}
// めくれる枚数：ドラ表示牌の隣のトンから、上の段だけ。1トン＝2枚（上・下）で、残りが奇数の時、いちばん先のトンは上がもうツモられている
const fyKazu = () => Math.floor(S.left / 2);
// 最後の1枚まで当たり続けて、めくりきったか（記録は10枚まで。その先は分からないので言わない）
const fyKansou = (d) => d.flips.length > 0 && d.flips.length === fyKazu() && d.flips[d.flips.length - 1].n > 0 && !fySaki(d);
// 残りの山：左からドラ表示牌、めくる列。初めから上下2段で見せ、めくれる最後の1枚（ここまで行けば完走）には金の縁を付ける。まだめくっていない牌の中身は、画面にも持たせない
function fyYama() {
  const y = el('div', 'fyy'), g = el('span', 'fyd'), n = Math.ceil(S.left / 2), ton = (cls, ue) => { const c = el('span', 'fyton' + cls); c.append(tileEl(-1, 'fyz shita')); if (ue !== undefined) c.append(tileEl(ue, 'fyz ue')); return c; };
  y.style.setProperty('--n', String(n + S.dora.length)); S.dora.forEach((t) => g.append(ton('', t))); y.append(g);
  for (let i = 0; i < n; i++) y.append(ton(' yama' + (i === fyKazu() - 1 ? ' goal' : ''), i < fyKazu() ? -1 : undefined));
  const k = el('span', 'fynk'); fyNokori(k, fyKazu()); y.append(k); return y;
}
const fyNokori = (e, n) => e.replaceChildren(el('span', '', '完走まで'), el('b', '', `あと${n}枚`));
// 山の1枚を表にする。retsu＝ドラ表示牌の隣から何列目か（0から）、dan＝'ue'（上の段）か 'shita'（下の段）
function fyAkeru(y, retsu, dan, t, n) {
  const c = y.querySelectorAll('.yama')[retsu], u = c && c.querySelector('.' + dan); if (!u) return;
  u.replaceWith(tileEl(t, `fyz ${dan} ake ima` + (n ? '' : ' miss'))); c.classList.toggle('ryou', c.querySelectorAll('.ake').length > 1);
}
// めくる順：1回にめくる牌の組。今のルールは、1列に上の段の1枚ずつ。下の段もめくるルールでは、記録の牌に retsu と dan を付ければ、同じ列の2枚が1組になる
function fyKumi(W) {
  const o = []; W.forEach((x, i) => { const y = { ...x, retsu: x.retsu ?? i, dan: x.dan || 'ue' }, a = o[o.length - 1]; if (a && a[0].retsu === y.retsu) a.push(y); else o.push([y]); }); return o;
}
// 縦の画面の帯の高さ：ふつうは300。見出しや抜き牌の行が増えて、下の釦までの空きが足りない時だけ低くする（帯の下に、操作の列の8＋48と、釦との間4を残す）
function obTate(s) {
  const r = s.querySelector('.rdora'), nx = $('sheet').querySelector('.rnext'); if (!r || !nx || !r.offsetWidth) return 300;
  const t = Math.max(200, Math.min(300, Math.floor(nx.getBoundingClientRect().top - 65 - r.getBoundingClientRect().bottom - $('sheet').scrollTop)));
  s.classList.toggle('mijika', t < 300); s.style.setProperty('--obh', t + 'px'); return t;
}
function fyOku() {
  if (!isLand()) document.querySelectorAll('#sheet .w3s').forEach(obTate);
  document.querySelectorAll('#sheet .wfy, #sheet .yma' + (isLand() ? ', #sheet .obi' : '')).forEach((z) => {
    const s = z.closest('.w3s'), Q = (e) => e.getBoundingClientRect(), o = z.offsetParent; if (!o) return;
    const u = Q(s.querySelector('.rdora')), h = Q(s.querySelector('.rhand')), nx = Q($('sheet').querySelector('.rnext')), b = Q(o);
    for (const c of s.querySelectorAll(isLand() ? '.fyc, .obf' : '.fyc')) { const yo = isLand(); c.style.left = h.left - b.left - o.clientLeft + 'px'; c.style.width = (yo ? nx.left - 10 - h.left : h.width) + 'px'; c.style.top = (yo ? nx.top : u.bottom + 5 + obTate(s) + 8) - b.top - o.clientTop + o.scrollTop + 'px'; c.style.height = (yo ? nx.height : 48) + 'px'; }
    z.style.left = h.left - b.left - o.clientLeft + 'px'; z.style.width = h.width + 'px'; z.style.top = u.bottom + 5 - b.top - o.clientTop + o.scrollTop + 'px'; if (isLand()) { const t = nx.top - 5 - u.bottom - 5; z.style.height = t + 'px'; z.classList.toggle('hikui', t < 158); z.classList.toggle('semai', t < 134); z.classList.toggle('hosoi', t >= 66 && t < 118); z.classList.toggle('yamanashi', t < 66); z.style.setProperty('--fyh', Math.floor((t - (t < 66 ? 14 : t < 134 ? 63 : 79)) * .75) + 'px'); }   // --fyh＝高さに入る牌の幅
  });
}
addEventListener('resize', () => { if (!isLand() && $('sheet').classList.contains('on')) fyOku(); });   // 縦のまま画面の高さが替わった時
// 1枚ずつめくる。手動（初めの形）は、押すたびに1枚。オートは、当たりの所で少し長く止まる。相手の和了は、いつもオート。「全部めくる」で、いつでも終わりまで開く
//   めくる間に数えるのは HIT（当たりの数）だけ。枚数は、めくり終わってから、式で1回だけ見せる（鳴いているかどうかで、1 HIT の枚数が違う）
//   順番：打点 → 春までの祝儀 → ここ → 祝儀の合計・本場・懸賞・サイコロ・合計。自分の和了は、めくる前に「冬をめくる」を押すまで待つ（先の段を声に出す間、枚数を見せない）
const FY_KEY = 'rocket5_fuyu', FY_HIT = 1400, FY_MISS = 900;   // FY_KEY：'1'＝オート、無ければ手動
let fyShown = '', fyMachi = 0, fyAuto = false;   // fyMachi：0＝ふつう、1＝めくる前（押すのを待つ）、2＝押した、3＝めくっている
let fyOsi = false, fyUke = 0, fyUkeMax = 0, fyOwari = false, fyTochu = { k: '', i: 0 };   // fyOsi＝押された、fyUke＝この時刻まで受けない、fyOwari＝最後の1枚をめくった後、fyTochu＝途中で閉じた時の、めくった回数
try { fyAuto = localStorage.getItem(FY_KEY) === '1'; } catch (e) { /* 読めない時は手動 */ }
const fyJibun = (w) => w.who === G.human, fyKagi = () => `${G.sid}:${G.handNo}:${resPage}`;
const fyTe = () => { const z = $('sheet').querySelector('.wfy:not(.uchi)'); return !!z && fyJibun(z.fw) && !fyAuto; };   // 今、手動か
// 当たりの手ごたえ。iPhone には振動の命令が無いが、画面のスイッチを指で押すと、端末が1回だけ軽く震える（iOS 17.4 から）。
//   次の1枚が当たりで、押下を受ける間だけ、透明なスイッチを「めくる」と場面に重ねる。押すと「めくる」と同じに進む。オートでは震えない（指で押した時だけの仕組み）
//   振動の命令がある端末（Android など）では、めくった時に命令で震わせる
const FY_SW = 'switch' in HTMLInputElement.prototype;
let fyAtaru = false;   // 次の1枚が当たりか。画面には出さない
function fyShin() {
  if (!FY_SW) return; const on = fyMachi === 3 && !fyOwari && fyAtaru && !declSkip && Date.now() >= fyUke && fyTe();
  $('sheet').querySelectorAll('.rnext, .wfy:not(.uchi)').forEach((h) => {
    const fuda = h.matches('.rnext'); let x = fuda ? h.nextElementSibling : h.lastElementChild; if (!x || !x.classList.contains('fysin')) { if (!on) return; x = document.createElement('input'); x.type = 'checkbox'; x.setAttribute('switch', ''); x.className = 'fysin'; x.tabIndex = -1; x.setAttribute('aria-hidden', 'true'); x.addEventListener('change', () => fyOsu()); if (fuda) h.after(x); else h.append(x); }   // ボタンの中には置けないので、すぐ上に同じ大きさで重ねる
    if (fuda && on) Object.assign(x.style, { left: h.offsetLeft + 'px', top: h.offsetTop + 'px', width: h.offsetWidth + 'px', height: h.offsetHeight + 'px' });
    x.classList.toggle('on', on);
  });
}
// 当たりの瞬間：光って、枠が小さく揺れる。まとめて当たった数だけ強く（1・2・3以上）
function fyHikari(z, n) {
  z.classList.remove('hika'); void z.offsetWidth; z.style.setProperty('--tsuyo', String(Math.min(3, n))); z.classList.add('hika');
  if (!FY_SW && navigator.vibrate) try { navigator.vibrate(20 + 15 * Math.min(3, n)); } catch (e) { /* 震えなくても進む */ }
}
function fyBotan() {
  fyShin();
  const b = $('sheet').querySelector('.rnext'); if (!b) return; if (!b.dataset.moto) b.dataset.moto = b.textContent;
  const t = YAMA.botan() || (fyMachi === 1 ? '冬をめくる ▶' : !fyMachi ? OBI.botan() || b.dataset.moto : fyOwari ? ($('sheet').querySelector('.wfy:not(.uchi)').fw.det.fuyuChips ? '祝儀計へ ▶' : OBI.botan()) : fyTe() ? 'めくる ▶' : '全部めくる ▶'); if (b.textContent !== t) b.textContent = t;
  b.classList.toggle('fymada', fyMachi === 3 && fyOwari && Date.now() < fyUke);
  const c = $('sheet').querySelector('.fyc'); if (c) { c.querySelectorAll('.fysw button').forEach((x, i) => x.setAttribute('aria-pressed', String(fyAuto === (i === 1)))); c.querySelector('.fyzen').hidden = fyOwari || !fyTe(); }
}
// 手動とオートの切り替えと、「全部めくる」。自分の和了の時だけ、「次へ」の左に出す
function fySousa() {
  const c = el('div', 'fyc'), g = el('div', 'fysw'), kae = (v) => () => { fyUke = Math.max(fyUke, Date.now() + 400); if (fyAuto === v) return; fyAuto = v; fyOsi = false; try { if (v) localStorage.setItem(FY_KEY, '1'); else localStorage.removeItem(FY_KEY); } catch (e) { /* 覚えられなくても、この画面では効く */ } fyBotan(); };
  g.append(btn('手動', '', kae(false)), btn('オート', '', kae(true))); c.append(g, btn('全部めくる', 'fyzen', () => { if (fyMachi === 3 && !fyOwari) declSkip = true; })); return c;
}
// 「次へ」を押した時、冬の途中なら、その続きに使う（真を返したら、次の枚へ進まない）。
//   めくった直後の0.4秒は受けない。最後の1枚の後は、式を見せるまで受けず、連打が続く間はのばす（めくる押下が「合計へ」や「次へ」に化けないように）
function fyOsu() {
  if (YAMA.osu()) return true;
  if (!fyMachi) return OBI.osu(); const now = Date.now();
  if (fyMachi < 3) { sheetAt = now + 400; fyMachi = 2; fyBotan(); return true; }
  if (now < fyUke) { if (fyOwari) fyUke = Math.max(fyUke, Math.min(now + 400, fyUkeMax)); return true; }
  if (fyOwari || fyTe()) { fyOsi = true; fyUke = now + 400; } else declSkip = true;
  return true;
}
const fyHai = (t, n) => tileEl(t, 'fyb' + (t < 0 ? '' : n ? ' fyin' : ' miss fyin'));   // 大きく出す、今めくる1枚
// めくり終わった後の式：「6 HIT × 門前2枚 ＝ 12枚」と、払う人
function fyShiki(w) {
  const d = w.det, o = el('div', 'fys'), q = el('div', 'fyq'), n = (v, c) => el('b', c || '', String(v)); if (!d.fuyuHits) { q.append(n(0), ' HIT'); o.append(q, el('div', 'fyw', '冬の祝儀はありません')); return o; }
  q.append(n(d.fuyuHits), ' HIT × ', w.menzen ? '門前' : '鳴き', n(d.fuyuChips / d.fuyuHits), '枚 ＝ ', n(d.fuyuChips, 'mai'), '枚');
  o.append(q, el('div', 'fyw', d.from < 0 ? `ツモなので、${d.fuyuChips}枚オール` : `ロンなので、放銃した${seatName(d.from)}から${d.fuyuChips}枚`)); return o;
}
// 終わりまで見せたら真、途中で閉じた・描き直した時は偽（その時は fyTochu から続ける）
async function fyMekuru(z, seq) {
  const w = z.fw, d = w.det, s = z.closest('.w3s'), K = fyKumi(fuyuWake(w)), [y, m, r, g] = ['.fyy', '.fym', '.fyr', '.fyg'].map((c) => z.querySelector(c)), num = g.querySelector('b'), kagi = fyKagi();
  const iru = () => seq === declSeq && $('sheet').classList.contains('on');
  const matsu = async (ms, oseru, tobu = true) => { const t0 = Date.now(); if (oseru) fyOsi = false; while (iru() && !(tobu && declSkip) && !(oseru && fyOsi) && ((oseru && !declSkip && fyTe()) || Date.now() - t0 < ms)) { await sleep(20); fyBotan(); } return iru(); };   // oseru＝押すと先へ進む所（手動なら、押すまで待つ）
  const te = [...s.querySelectorAll('.rhand .t')], nuki = [...s.querySelectorAll('.rdora .t')], shu = (e) => tileKind(e.hai >= 0 ? e.hai : [...e.parentElement.querySelectorAll('.t')].map((x) => x.hai).find((t) => t >= 0)); let sum = 0;   // shu＝暗槓の伏せた2枚も、その牌として数える
  const ato = y.querySelector('.fynk'); let nokori = fyKazu(); if (K.some((a) => a.length > 1)) z.classList.add('nimai');
  const tsugi = (i) => { y.querySelectorAll('.tsugi').forEach((e) => e.classList.remove('tsugi')); const c = i < fyKazu() && y.querySelectorAll('.yama')[i], u = c && c.querySelector('.ue'); if (u) u.classList.add('tsugi'); };
  const tsugiAtari = (i) => !!K[i] && K[i].some((x) => x.n > 0);
  const hiraku = (i) => {
    const a = K[i], n = a.reduce((v, x) => v + x.n, 0), hana = a.some((x) => x.hana), ks = a.flatMap((x) => x.ks.map((v) => v[0])); sum += n;
    y.querySelectorAll('.ima').forEach((e) => e.classList.remove('ima')); a.forEach((x) => fyAkeru(y, x.retsu, x.dan, x.t, x.n)); nokori--; if (nokori > 0) fyNokori(ato, nokori); else ato.textContent = ''; tsugi(n ? i + 1 : Infinity);
    m.replaceChildren(...a.map((x) => fyHai(x.t, x.n)));
    r.replaceChildren(...a.flatMap((x) => [el('b', x.n ? '' : 'no', x.why), ...(x.n ? [fyAtari(x)] : [])])); if (n) r.append(el('em', '', `+${n} HIT`));
    num.textContent = String(sum); fyTochu = { k: kagi, i: i + 1 }; fyAtaru = tsugiAtari(i + 1); if (n && i >= i0 && !declSkip) fyHikari(z, n); else z.classList.remove('hika'); if (i >= i0 && !declSkip && window.OTO_ON) OTO.fuyu(n);
    te.forEach((e) => e.classList.toggle('fyhit', ks.includes(shu(e)))); nuki.forEach((e) => e.classList.toggle('fyhit', e.hai >= 0 && (tileKind(e.hai) >= 27 ? hana : ks.includes(tileKind(e.hai)) && !!e.closest('.nuki'))));
    return n ? FY_HIT : FY_MISS;
  };
  const i0 = fyTochu.k === kagi ? Math.min(fyTochu.i, K.length) : 0; fyTochu = { k: kagi, i: i0 }; fyAtaru = tsugiAtari(i0);
  fyOwari = false; fyMachi = 3; fyUke = Date.now() + 400;
  s.classList.add('urashown', 'fyon'); z.classList.add('deru'); if (fyJibun(w)) { s.append(fySousa()); fyOku(); } fyBotan();
  let ms = 700; if (!i0) { m.append(fyHai(-1)); tsugi(0); } else for (let i = 0; i < i0; i++) ms = hiraku(i);
  for (let i = i0; i < K.length; i++) { if (!await matsu(ms, true)) return false; ms = hiraku(i); }
  fyOwari = true; fyUke = fyUkeMax = Infinity; fyBotan(); if (!await matsu(ms)) return false;
  if (fyKansou(d)) { ato.replaceChildren(el('span', '', '全部'), el('b', '', 'めくった')); z.querySelector('.fyt b').textContent = `${fyNa(d)} 完走`; r.replaceChildren(el('b', 'kan', '完走')); if (!declSkip) fyHikari(z, 3); if (!await matsu(1300)) return false; }   // 特典のあるルールでは、ここに枚数を足して見せる（枚数はエンジンが決める）
  if (fySaki(d) > 0) { r.replaceChildren(el('b', '', 'この先も当たり'), el('em', '', `+${fySaki(d)} HIT`)); num.textContent = String(d.fuyuHits); if (!await matsu(1100)) return false; }
  z.classList.add('owari'); z.append(fyShiki(w)); fyShown = kagi;
  if (!d.fuyuHits) { fyUke = fyUkeMax = Date.now() + 1300; return matsu(1200, false, false); }   // 1枚も当たらなかった時は、押さなくても先へ進む
  fyUke = Date.now() + 700; fyUkeMax = Date.now() + 2500; return matsu(declSkip ? 1500 : 2600, true, false);
}
// 場面をしまう（途中で飛ばした時も、ここで元へ戻す）
function fyShimau() { document.querySelectorAll('#sheet .w3s.fyon').forEach((s) => s.classList.remove('fyon')); document.querySelectorAll('#sheet .fyhit').forEach((e) => e.classList.remove('fyhit')); document.querySelectorAll('#sheet .wfy:not(.uchi), #sheet .fyc').forEach((z) => z.remove()); }
// 内訳：1枚ごとに「4筒→4筒×2 6筒×1」
function fyHito(x) { const e = el('span', 'fy1' + (x.n ? '' : ' no')); e.append(tileEl(x.t, 'yp'), x.n ? '→' : '外れ'); if (x.n) e.append(fyAtari(x)); return e; }
// 「内訳」のボタン：全部を開く（どこかを押すと閉じる）
function fyBtn(w) {
  const d = w.det, b = btn('内訳', 'fybtn', () => {
    const s = b.closest('.w3s'), a = s.querySelector('.wfy.uchi'); if (a) { a.remove(); return; }
    const z = el('div', 'wfy uchi'), l = el('div', 'fyl'), t = el('div', 'fyt'); t.append(el('b', '', `${fyNa(d)} ${d.fuyuHits} HIT` + (w.menzen ? '（門前×2）' : '')), el('span', '', '押すと閉じます'));
    fuyuWake(w).forEach((x) => l.append(fyHito(x))); if (fySaki(d) > 0) l.append(el('span', 'fy1', `この先 ${fySaki(d)} HIT`)); z.append(t, l); s.append(z); fyOku();
  });
  return b;
}
// 申告の画面の、冬の行の下に、入る分だけの内訳。入りきらない時は「内訳」のボタンも出す
function fyUchi(w) { const h = el('div', 'fyu'); fuyuWake(w).filter((x) => x.n).forEach((x) => h.append(fyHito(x))); h.append(fyBtn(w)); return h; }
function fyFit(s) {
  const h = s.querySelector('.fyu'); if (!h) return; const a = [...h.querySelectorAll('.fy1')], b = h.querySelector('.fybtn'), over = () => h.scrollWidth > h.clientWidth + .5; a.forEach((e) => { e.hidden = false; });
  b.hidden = true; if (!over() && a.length < 10) return; b.hidden = false; for (let i = a.length - 1; i > 0 && over(); i--) a[i].hidden = true;
}
// 申告を、決めた順に出す。画面を押すと、残りをまとめて出す。同じ局をもう一度開いたときは、最初から全部出す
// 見せ場の材料：サイコロを振る所（yamaba.js）と、合計の段。数字は申告の文と同じ物（yomiage・w.det）を渡す
let yamaChip = '';   // チップを動かし終えた局
function yamaHyou(s) {
  const { w, y, me } = s.yama, d = w.det, rolls = d.rolls.map(([a, b]) => [a, b, a === 1 && b === 1 ? 20 : a + b]), rank = d.rights & 256 || w.riinomi ? 5 : w.rank;
  return { me, dai: YAMA.ookisa({ rank, goukei: y.goukei.v, me }), sai: y.sai && rolls.length && rolls.reduce((t, x) => t + x[2], 0) === d.dice ? { rolls, jibun: me && !fyAuto, wake: [...s.querySelectorAll('.od.sai .ck1')].map((e) => e.cloneNode(true)) } : null,
    gou: { na: y.na, rank, v: y.goukei.v, side: y.goukei.side, me, kara: d.from < 0 ? '2人から' : `${seatName(d.from)}から`, ato: d.from < 0 ? 'オール' : '' } };
}
function revealRes() {
  const seq = ++declSeq, s = $('sheetbody').querySelector('.w3s'); YAMA.shimau();   // 画面を回した・開き直した時の、前の場面を残さない
  if (s) OBI.hajimeru(s, seq); else { declOku(); if (window.EN) EN.kekka(true); }
}
// 1.06.3（開発版の R3c）局末の画面を分ける：和了は1人ずつ1枚（ダブロンは2枚続く）→ 最後の1枚＝三人の増減＋内訳＋bot との相違点（チップの受け渡しは、和了の枚の帯の終わりに出す）。流局は今までどおり1枚。
//   横の配置では、「次へ」「次の局へ」を、どの枚でも右下の同じ場所・同じ大きさに置く（「卓を見る」「◀ 和了」は右上）。続けて押しても次の枚を見ないまま進まないように、画面の出はじめの押下は受けない（sheetAt）
let resPage = 0, resKey = '';
// 受け渡しの枚を見るまで、卓の「次の局へ」を出さない（和了の枚で「卓を見る」→「次の局へ」と押すと、受け渡しを見ないまま進めた）。
//   resHold＝和了の枚を描き終えた局、resSeen＝受け渡しの枚（流局は結果の1枚）を描き終えた局。結果画面が描けなかった局は resHold が付かないので、卓から進める（N1c の逃げ道）
let resHold = '', resSeen = '';
function resMustSee() { const k = `${G.sid}:${G.handNo}`; return resHold === k && resSeen !== k; }
// 次の局へ。押したボタンの場所に手牌の右端が来るので、押した指の近く（半径 48px）だけは、始まって1秒の間、受けない。ほかの場所は初めから受ける。
//   ボタンから 0.7 秒空けずに押し続けている連打の時だけ、止むまで延ばす（長くても始まって REN_MAX まで）。一度手を止めてから押した人は、連打と見ない＝1秒を過ぎれば、続けて押しても受ける。
//   指がずれていく連打は、最後に押した所を中心に追う。キーボードで押した時（場所が 0,0）は守らない
const REN_MAX = 60000, REN_MA = 900;   // REN_MA＝これより間があけば、連打は途切れた
let tableAt = 0, tableX = 0, tableY = 0, renEnd = 0, renLast = 0;   // renEnd＝延ばせる終わり（0 は連打でない）、renLast＝最後に押した時刻
// 押した時刻。画面が固まっている間の押しは後からまとめて届くので、届いた時でなく、触れた時で数える。
//   click の時刻は、端末によっては届いた時になる。直前の押し始めが遅れて届いた分（okure）も引く。キーボード（e.detail が 0）や、時刻が読めない・10秒より離れている時は、いまの時刻
let okure = 0;
function itsu(e) {
  const n = performance.now(), d = e && e.timeStamp ? n - e.timeStamp : 0, o = d > 0 && d < 10000 ? d : 0;
  if (!e || (e.type === 'click' && !e.detail)) return n;
  if (e.type === 'pointerdown') { okure = o; return n - o; }
  return n - Math.max(o, okure);
}
// 卓に入る・次の局へ：押した所の守りを始める。卓が画面に出る前の押しは、いつの押しでも受けない（tableMada）。出てから 0.35 秒までは必ず守る
let tableMada = 0;
function renStart(e) {
  if (!e || !(e.clientX || e.clientY)) return;
  tableX = e.clientX; tableY = e.clientY; renLast = itsu(e); tableAt = renLast + 1000; renEnd = renLast + REN_MAX;
  const k = tableMada = renBan += 1;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (tableMada === k) { const n = performance.now(); tableMada = 0; tableAt = Math.max(tableAt, n + 300, Math.min(renLast + REN_MA, n + REN_MA)); renEnd = n + REN_MAX; } }));
}
let renBan = 0;
function nextHand(e) { if (lastDone()) { showLast(); return; } skip = true; renStart(e); startHand(false); }
// kubari＝配っている間の押し（kubaru.js が受け止めた物）。守りが切れた後でも、入った所と同じなら、そこからまた連打と数える。2＝速い連打なら、押した所へ守りを移す
function renda(e, kubari) {
  const now = itsu(e); if ((now >= tableAt && !tableMada && !kubari) || !(e.clientX || e.clientY) || (kubari !== 2 && Math.hypot(e.clientX - tableX, e.clientY - tableY) > 48)) return false;
  if (kubari) renEnd = Math.max(renEnd, now + REN_MAX); else if (now - renLast > REN_MA) renEnd = 0;
  tableX = e.clientX; tableY = e.clientY; renLast = now; tableAt = Math.max(tableAt, Math.min(now + REN_MA, renEnd)); return true;
}
// ---- ラストゲーム：宣言した後、決めた人の親が落ちたら、次の局へ進まずに対局を終える ----
// 局が終わった所（受け渡しの枚・流局の枚）でだけ宣言する。親は、次の局の親（連荘ならいまの親）。連荘の間は続く
const lastOya = () => G.dealer;   // だれの親が落ちるまでか。「あなたの親が落ちるまで」に替える時は、ここを G.human にする
function lastDone() { return !!G.last && (!S || S.status === 0) && G.dealer !== G.last.oya; }
const nextText = () => (lastDone() ? '対局を終える' : '次の局へ');
function lastSet(v) { G.last = v; saveLocal(); }
function lastClose() { document.querySelectorAll('#sheet > .rbask').forEach((x) => x.remove()); $('sheetbody').inert = $('sheetfoot').inert = false; document.removeEventListener('keydown', lastKagi, true); $('sheet').classList.remove('owari'); }
// 小窓が出ている間のキー：Tab は小窓の釦の間だけを回り、Esc で閉じる。裏の「次の局へ」などへは届かない
function lastKagi(e) {
  const w = document.querySelector('#sheet > .rbask');
  if (!w) return;
  const bs = [...w.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lastClose(); const m = document.querySelector('#sheet .lastb'); if (m) m.focus({ preventScroll: true }); } else if (e.key === 'Tab') { e.preventDefault(); bs[e.shiftKey ? (i > 0 ? i - 1 : bs.length - 1) : (i + 1) % bs.length].focus({ preventScroll: true }); } else if (i < 0 && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); }
}
function lastAsk() {
  if (!S || S.status !== 0) return;
  lastClose();
  const w = el('div', 'rbask'), d = el('div', ''), row = el('div', 'row'), on = !!G.last, who = seatName(on ? G.last.oya : lastOya());
  const mk = (t, cls, fn) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', fn); return b; };
  d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'ラストゲーム');
  d.appendChild(el('b', '', on ? 'ラストゲーム中です' : 'ラストゲームにしますか'));
  const p = el('p', ''); p.append(`${who}の親が落ちたら、この対局を終わります。`, el('br'), '連荘の間は続きます。'); d.appendChild(p);
  const no = mk('閉じる', 'act pass', lastClose);
  row.append(no, on ? mk('取り消す', 'act', () => { lastSet(null); showResult(); }) : mk('ラストゲームにする', 'act', () => { lastSet({ oya: lastOya() }); showResult(); }));
  d.append(row, mk('続けずに、ここで卓を立つ', 'lastima', () => { lastSet({ oya: -1 }); showLast(); }));
  w.appendChild(d);
  $('sheet').appendChild(w); $('sheetbody').inert = $('sheetfoot').inert = true; document.addEventListener('keydown', lastKagi, true);
  sheetMamoru(); no.focus();
}
// 終わりのまとめ。この対局・今日・通算の局数と枚数だけを出す
function lastMatome() {
  const all = statHands(), own = (hs) => ({ n: hs.length, v: hs.reduce((a, h) => a + h.delta[h.hs | 0], 0) }), hi = (t) => new Date(t).toLocaleDateString('sv'), kyo = hi(Date.now());
  const me = all.filter((h) => h.sid === G.sid), k = me.map((h) => KK.m[kkId(h)]);
  return { me: own(me), kyo: own(all.filter((h) => h.t && hi(h.t) === kyo)), all: own(all), agari: k.filter((x) => x === 1).length, houju: k.filter((x) => x === 2).length, kazoeta: k.every((x) => x >= 0) };
}
function showLast() {
  if (!S || S.status !== 0) return;
  closeSheet();
  const sh = $('sheet'), body = $('sheetbody'), m = lastMatome(), box = el('div', 'lastm'), L = el('div', 'lasts'), ren = G.last && G.last.oya >= 0;
  box.append(el('h2', '', ren ? 'ラストゲーム終了' : '対局終了'));
  if (ren) box.append(el('p', 'small', `${seatName(G.last.oya)}の親が落ちました`));
  const sum = el('div', 'rsum');
  [G.human, (G.human + 1) % 3, (G.human + 2) % 3].forEach((i) => {
    const r = rel(i), c = el('div', 'rp'), nm = el('div', 'nm'), v = G.totals[i];
    if (r) { const f = el('span', 'fc mini'); f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, ''); nm.appendChild(f); }
    nm.appendChild(document.createTextNode(seatName(i)));
    c.append(nm, el('div', 'v' + (v > 0 ? ' pos' : v < 0 ? ' neg' : ''), signed(v) + '枚')); sum.appendChild(c);
  });
  box.append(sum);
  const li = (a, x, c) => { const d = el('div', ''); d.append(el('span', '', a), el('b', '', x), el('span', c.startsWith('−') ? 'neg' : '', c)); L.appendChild(d); };
  li('この対局', `${m.me.n}局`, m.kazoeta ? `アガリ ${m.agari}回・放銃 ${m.houju}回` : '');
  li('今日', `${m.kyo.n}局`, `${signed(m.kyo.v)}枚`);
  if (!db || G.lifetime) li('通算', `${m.all.n}局`, `${signed(m.all.v)}枚`);   // 保存先の記録を読み終えるまでは、出さない
  box.append(L);
  if (G.kyotaku > 0) box.append(el('p', 'small', `場に残った供託 ${G.kyotaku}枚は、だれの枚数にも入っていません。`));
  const row = el('div', 'lastr');
  row.append(btn('まだ打つ', 'pass big', (e) => { lastSet(null); nextHand(e); }), btn('待ち席へ', 'primary big', lastOut));
  box.append(row);
  body.replaceChildren(box); $('sheetfoot').replaceChildren();
  sh.classList.remove('one', 'two', 'w3', 'multi', 'pay', 'withart'); sh.classList.add('res', 'owari', 'on'); sh.scrollTop = 0;
  sheetMamoru();
}
// 卓を立つ：新しい対局の1局めを配ってから、待ち席を見せる（「この卓で打つ」から始まる）
function lastOut() {
  newTaku();
  pageTo(() => robiHe('machi'));
  startHand(false);
  drawLobby(); haiKimeru();
}
// 守りの間でも、まだ選んでいない牌を選ぶ押しは通す（切る・鳴く・釦は止める）。選ばれて持ち上がるので、押しが無視されたように見えない
function erabuDake(e) { const b = e.target.closest ? e.target.closest('#hand .tilebtn') : null; return !!b && !tableMada && !!S && S.status === 1 && !playing && !rv && !b.classList.contains('sel'); }
function resLast() { return !S.wins.length || resPage >= S.wins.length; }
// 和了した人の収支の内訳：「あなたの内訳 和了28 ＋供託1 −リーチ棒1 −途中の春4」。足すと、上の札の枚数になる。和了の受け取りだけの時は、札と同じなので出さない
function wakeLine(w) {
  const c = winCalc(w), ex = [['和了', c.total], ['供託', c.kyo], ['リーチ棒', c.stick], ['途中の春', c.haru], ['相手への支払い', -c.out]].filter((x) => x[1]); if (ex.length < 2) return null;
  const p = el('div', 'rfwake'), nw = (t) => p.append(el('span', 'nw', t)); nw(`${seatName(w.who)}の内訳`); ex.forEach(([n, v], i) => nw((i ? (v < 0 ? '−' : '＋') : '') + n + Math.abs(v))); return p;
}
// 和了で渡す枚数を、払う人ごとの明細（w.det.paid）から出す：[[出す人, もらう人, 枚数]]。2人が互いに払う時（ダブロンの脇）は差し引く
//   3人とも「受け取り − 支払い ＋ 途中の春 ＋ 供託とリーチ棒」が、この局の増減と合う時だけ返す。1つでも合わなければ null（前からの差し引きの矢印にする）
function wataMeisai() {
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], out = [];
  for (const w of S.wins) { if (!w.det || w.det.ok !== true) return null; for (let o = 0; o < 3; o++) { const p = w.det.paid[o], v = p[0] + p[1] + p[2]; if (!Number.isInteger(v) || v < 0 || (o === w.who && v)) return null; M[o][w.who] += v; } }
  for (let i = 0; i < 3; i++) { let v = S.cat[i][5] + S.cat[i][10]; for (let o = 0; o < 3; o++) v += M[o][i] - M[i][o]; if (v !== S.delta[i]) return null; }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (M[a][b] > M[b][a]) out.push([a, b, M[a][b] - M[b][a]]);
  return out.length ? out : null;
}
function resFlow() {
  const box = el('div', 'rflow'), wake = el('div', 'rfwakes'), me = G.human, L = (me + 2) % 3, R = (me + 1) % 3;
  const pot = [0, 1, 2].map((i) => (S.cat[i] && S.cat[i][10]) || 0), d = [0, 1, 2].map((i) => S.delta[i] - pot[i]);
  const fuda = {}, pos = [0, 1, 2].filter((i) => d[i] > 0), neg = [0, 1, 2].filter((i) => d[i] < 0), flows = [];
  const mei = window.WATASHI ? wataMeisai() : null; if (mei) flows.push(...mei); else if (pos.length === 1) neg.forEach((n) => flows.push([n, pos[0], -d[n]])); else if (neg.length === 1) pos.forEach((q) => flows.push([neg[0], q, d[q]]));
  const card = (i, cls) => { const c = el('div', 'rfc ' + cls + (S.wins.some((w) => w.who === i) ? ' win' : '')), r = rel(i), nm = el('div', 'nm');
    if (r) { const f = el('span', 'fc mini'); f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, seatMood(i)); nm.appendChild(f); }
    nm.appendChild(document.createTextNode(seatName(i))); c.appendChild(nm);
    c.appendChild(el('div', 'v' + (S.delta[i] > 0 ? ' pos' : S.delta[i] < 0 ? ' neg' : ''), signed(S.delta[i]) + '枚')); fuda[i] = c; return c; };
  const arrow = (a, b, cls, g1, g2) => { const c = el('div', 'rfa ' + cls), fl = flows.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)); if (!fl) return c;
    c.appendChild(el('span', 'rfarr', fl[0] === a ? g1 : g2)); c.appendChild(el('span', 'rfn', fl[2] + '枚')); return c; };
  box.appendChild(card(L, 'cl')); box.appendChild(arrow(L, R, 'at', '→', '←')); box.appendChild(card(R, 'cr'));
  box.appendChild(arrow(L, me, 'al', '↘', '↖')); box.appendChild(card(me, 'me')); box.appendChild(arrow(R, me, 'ar', '↙', '↗'));
  box.yama = [flows.map(([a, b, n]) => [fuda[a], fuda[b], n]), [0, 1, 2].map((i) => [fuda[i].lastElementChild, S.delta[i], (n) => signed(n) + '枚'])];
  S.wins.forEach((w) => { const p = wakeLine(w); if (p) wake.append(p); }); if (wake.childElementCount) box.appendChild(wake);
  if (mei) {   // 足元は1行：矢印の外で動いた分（途中の春・供託とリーチ棒）だけ。和了した人の内訳は、押すと入れ替わる
    box.chips = mei.map(([, , n]) => ({ n })); WATASHI.miru(box);
    const J = [me, R, L], gyo = (na, f) => { const a = J.filter((i) => f(i)); return a.length ? na + '：' + a.map((i) => `${seatName(i)}\u00a0${signed(f(i))}`).join('\u00a0\u00a0 ') : ''; };
    box.appendChild(WATASHI.ashi([gyo('途中の春', (i) => S.cat[i][5]), gyo('供託', (i) => pot[i])].filter(Boolean), [...wake.children])); wake.remove(); return box;
  }
  const kari = pot.some((x) => x), notes = [0, 1, 2].filter((i) => pot[i] && !S.wins.some((w) => w.who === i)).map((i) => `供託：${seatName(i)} ${signed(pot[i])}枚`);
  box.appendChild(el('div', 'rfnote', (notes.length ? notes.join('　') + '　' : '') + '矢印は差し引きの枚数' + (kari ? '（供託を除く）' : '')));
  return box;
}
function resDiffStat() { return AUTO.hand !== G.handNo || !AUTO.done ? '打ち比べ中…' : AUTO.neg.length ? '' : '速報では、怪しい手は見つかりませんでした'; }
function resDiff(nd) {
  const box = el('div', 'rdiff');
  box.appendChild(el('div', 'rcap', 'ミオとの相違点'));
  box.appendChild(el('div', 'rdn', nd ? `ミオと違う選択は ${nd}手` : 'ミオと同じ選択でした'));
  const body = el('div', 'rdiffbody'); body.appendChild(el('div', 'rdst small', resDiffStat())); box.appendChild(body);
  if (nd) box.appendChild(btn(`ミオと比較 ${nd}手`, 'pass', () => openReview('live')));
  if (G.decs.length) box.appendChild(sbResBtn('pass'));
  return box;
}
// 1.06.3（開発版の R3d）：結果画面を描く途中の例外を1か所で受ける。枚をめくった時（「次へ」）に描けないと、結果画面が空のまま残り、押せるボタンが無くなる。
//   結果画面を閉じて卓へ戻し、卓の「次の局へ」の守りを外す（局の終わりに描けなかった時と同じ逃げ道）。例外は今までどおり投げ直す
function showResult() {
  try { showResult0(); }
  catch (e) {
    resHold = '';
    try { $('sheet').classList.remove('on'); drawActions(); } catch (e2) { /* 逃げ道を描けなくても、元の例外を投げる */ }
    throw e;
  }
}
function showResult0() {
  const key = `${G.sid}:${G.handNo}`;
  if (key !== resKey) { resKey = key; resPage = 0; }
  const sh = $('sheetbody');
  sh.replaceChildren();
  lastClose();
  const paged = S.wins.length > 0, last = resLast(), nd = realDiffLive().length;
  const top = resTop(paged && !last ? S.wins[resPage] : null);
  sh.appendChild(top);
  if (paged && !last) sh.appendChild(resWin(S.wins[resPage]));
  else {
    const more = resMore(); sh.appendChild(resSum());
    if (!paged && S.tenpai.some(Boolean)) { const t = el('div', 'rtenp'); [G.human, (G.human + 1) % 3, (G.human + 2) % 3].filter((i) => S.tenpai[i]).forEach((i) => t.append(el('span', 'n', seatName(i)), handTiles(i, 'xs'))); sh.appendChild(t); }   // 流局：テンパイの手は、開かなくても見える
    if (paged) { const d0 = more.querySelector('details.rmore'); if (d0) d0.open = true; }
    sh.appendChild(more);
    if (paged) { const df = resDiff(nd), d2 = more.querySelectorAll('details.rmore')[1]; if (d2) df.appendChild(d2); sh.appendChild(df); }   // ほかの人の手牌は右の列の下へ（左下は、押しても何も起きない内訳の表だけにする）
  }
  const turn = paged && !last, low = isLand();
  const next = turn ? btn(resPage < S.wins.length - 1 ? `${resPage + 2}人めへ ▶` : '局後へ ▶', 'primary big rnext', () => { if (fyOsu()) return; resPage++; showResult(); }) : btn(nextText(), 'primary big rnext', nextHand);
  const peek = btn('卓を見る', 'peek big', () => { closeSheet(); draw(); });
  const row = el('div', 'rbtns');
  row.appendChild(peek);
  if (!turn && !lastDone()) { const b = btn('ラストゲーム', 'peek big lastb' + (G.last ? ' on' : ''), lastAsk); b.setAttribute('aria-pressed', String(!!G.last)); row.appendChild(b); }
  if (paged && last) row.appendChild(btn('◀ 和了', 'pass big', () => { resPage = S.wins.length - 1; showResult(); }));
  if (nd && !paged) row.appendChild(btn(`ミオと比較 ${nd}手`, 'pass big', () => openReview('live')));
  if (!paged && G.decs.length) row.appendChild(sbResBtn('pass big'));
  if (!low) row.appendChild(next);
  $('sheetfoot').replaceChildren(row);
  if (isLand()) resLand(sh, row, nd);
  if (low) sh.appendChild(next);
  $('sheet').classList.remove('two');
  $('sheet').classList.add('res');
  $('sheet').classList.toggle('one', paged && !last);
  $('sheet').classList.toggle('w3', !!sh.querySelector('.w3s'));
  $('sheet').classList.toggle('pay', paged && last);
  $('sheet').classList.toggle('withart', !!sh.querySelector('.rmid.art'));
  $('sheet').classList.add('on');
  $('sheet').scrollTop = 0;
  sheetMamoru();
  drawAutoAlert();
  fitRes();
  if (window.EN) EN.kekka(false);
  revealRes();
  if (paged && !last) resHold = key; else resSeen = key;   // ここまで描けた時だけ付ける
  if (AUTO.hand !== G.handNo || (!AUTO.done && !AUTO.running)) autoEv();
}
// 卓の色は濃紺（html に kon。色は index.html の「卓の色」）。前の緑と前の牌の絵を選んでいた端末の印は、ここで消す
document.documentElement.classList.add('kon');
try { ['rocket5_kon', 'rocket5_pai'].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* 消せなくても、もう読まない */ }
// 横向き（1.04）：ボタンは上の行の右へ。和了1人のときは、右の枠を「打点／内わけ」のタブにして、内わけ（と、ほかの人の手牌）をその中に入れる
function resLand(sh, row, nd) {
  const top = sh.querySelector('.rtop');
  if (top) { top.appendChild(row); $('sheetfoot').replaceChildren(); }
  const cmp = [...row.children].find((b) => b.textContent.startsWith('ミオと比較'));
  if (cmp) cmp.textContent = `比較 ${nd}`;
  const pn = sh.querySelectorAll('.rpanel');
  if (pn.length !== 1) return;
  const p = pn[0], cap = p.querySelector('.rcap'), ul = p.querySelector('.ryaku'), tot = p.querySelector('.rtotal');
  const tabs = el('div', 'rtabs');
  const t1 = btn('① 打点', 'on', () => { p.classList.remove('det'); t1.classList.add('on'); t2.classList.remove('on'); sc.scrollTop = 0; });
  const t2 = btn('収支の内わけ', '', () => { p.classList.add('det'); t2.classList.add('on'); t1.classList.remove('on'); sc.scrollTop = 0; });
  t1.className = 'on'; t2.className = ''; t2.style.display = 'none';   // 1.06.3：内わけは最後の1枚へ移した
  tabs.append(t1, t2);
  if (cap) cap.replaceWith(tabs); else p.prepend(tabs);
  const sc = el('div', 'rscroll'), det = el('div', 'rdet');
  const af = sh.querySelector('.rafter');
  if (af) af.querySelectorAll('.rmore').forEach((d) => { [...d.children].forEach((c) => { if (c.tagName !== 'SUMMARY') det.appendChild(c); }); });
  if (af) { const wn = af.querySelector('.rwarn'); if (wn) det.appendChild(wn); }
  if (ul) sc.appendChild(ul);
  sc.appendChild(det);
  // 1.05：役の一覧が入りきらないときは、下の端をぼかして「▼ 続き」を出す（切れた行の端だけが見えて、続きがあるか分からないため）
  const cont = el('div', 'rcont', '上にスワイプして続きを見る');   // 一覧の外に1行取る（中に重ねると、役の文字と重なる）
  const mark = () => p.classList.toggle('more', sc.scrollHeight > sc.clientHeight + 2 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2);
  sc.addEventListener('scroll', mark);
  t1.addEventListener('click', () => requestAnimationFrame(mark)); t2.addEventListener('click', () => requestAnimationFrame(mark));
  requestAnimationFrame(mark);
  if (tot) { p.insertBefore(sc, tot); p.insertBefore(cont, tot); } else { p.appendChild(sc); p.appendChild(cont); }
}
// 1画面に収める：収支が下のボタンに隠れるなら、立ち絵と ① 打点の欄を、はみ出す分だけ縮める（役の札も詰める）
function fitRes() {
  const sh = $('sheet'), body = $('sheetbody'), foot = $('sheetfoot');
  sh.dataset.oki = resOki(); sh.dataset.yoko = String(isLand());   // 向きか、横の時の大きさ・左右の余白が変わったら描き直す（resTurn）
  if (body.querySelector('.w3s')) { fitWin(); return; }   // 和了の画面は、大きさの決め方が別
  const sum = body.querySelector('.rsum'), mids = body.querySelectorAll('.rmid');
  if (!sum || mids.length !== 1) return;
  if (matchMedia('(orientation: landscape) and (min-aspect-ratio: 13/10)').matches) return;   // 横向きは2列なので縮めない
  const mid = mids[0], lim = sh.clientHeight - (foot ? foot.offsetHeight : 0) - 6;
  const over = () => sum.getBoundingClientRect().bottom - sh.getBoundingClientRect().top + sh.scrollTop - lim;
  if (over() <= 0) return;
  const pn = mid.querySelector('.rpanel');
  if (pn) pn.classList.add('many');
  const o = over();
  if (o > 0) mid.style.minHeight = Math.max(150, mid.getBoundingClientRect().height - o) + 'px';
}
// 1.06（4a）役の名前は語の途中で折らない（「オープンリー／チ」と折れていた）。1行に入らない名前は、字を1段小さく（11px まで）して1行に。
// それでも入らなければ語の切れ目（「オープン／リーチ」。yakuLi が入れる）で折る。1語が欄より長いときは、翻の札を次の行に回して同じ順に試す。
// 最後に、2列の段で、小さくして1行にした名前を元の大きさ（2行）に戻しても段が高くならないなら戻す（字だけ小さくなるのを避ける）。
// 隠れている一覧（横向きで「収支の内わけ」を開いている間）は測れないので、合わせたまま残す（「① 打点」に戻すと合わせ直す）
// 1.07：名前のはみ出しは小数で測る（画面を回した時は、回す前の向きの横）。
//   前は scrollWidth と clientWidth（どちらも整数）を 1px の許しで比べていて、667×375 の「抜きドラ（北）」の 1.33px のはみ出しを見逃していた。
//   許しは検査（lines_lib の ④）と同じ 1px。1px 以下のはみ出し（例 0.67px）は、翻の札との間の 4px の内で見えないので、今のまま
function fitYaku(sh) {
  const ok = [];
  sh.querySelectorAll('.ryaku li .nm').forEach((n) => {
    if (!n.getClientRects().length || !n.clientWidth) return;
    const li = n.closest('li');
    if (li) li.classList.remove('ywrap');
    n.classList.remove('tsume');
    const over = () => spillX(n) > 1, one = () => !over() && Math.round(n.clientHeight / (parseFloat(getComputedStyle(n).lineHeight) || 16)) <= 1;
    const set = (c) => { n.classList.remove('sm', 'xs', 'wrap'); if (c) n.classList.add(c); };
    const steps = ['', 'sm', 'xs'];              // 元の大きさ → 1.5px 小さく → 11px
    const fit = () => { for (const c of steps) { set(c); if (one()) { if (c) ok.push(n); return true; } } for (const c of steps) { set(c); if (!over()) return true; } return false; };
    if (n.querySelector('.ph')) {   // 牌の絵がある行：入らなければ、字より先に絵を少し小さくする
      for (const c of ['', 'sm']) { set(c); if (one()) return; }
      n.classList.add('tsume');
    }
    if (fit()) return;                           // 1行に入る、いちばん大きい字 → 語の切れ目で折れば入る、いちばん大きい字
    if (li) { li.classList.add('ywrap'); if (fit()) return; }   // 1語が欄より長い：翻の札を次の行に回して、名前に行の幅いっぱいを使わせる
    set('xs'); n.classList.add('wrap');          // それでも入らないときだけ、語の途中で折る
  });
  ok.forEach((n) => {
    const li = n.closest('li'), ul = li && li.parentElement;
    if (!ul || li.classList.contains('ywrap')) return;
    const row = () => Math.max(...[...ul.children].filter((x) => Math.abs(x.offsetTop - li.offsetTop) < 2).map((x) => x.offsetHeight));
    const c = n.classList.contains('xs') ? 'xs' : 'sm', h = row();
    for (const d of c === 'xs' ? ['', 'sm'] : ['']) {
      n.classList.remove(c); if (d) n.classList.add(d);
      if (spillX(n) <= 1 && row() <= h + .5) return;
      if (d) n.classList.remove(d);
      n.classList.add(c);
    }
  });
}
function closeSheet() { declSeq++; lastClose(); $('sheet').classList.remove('on'); }

// ---- メニュー ----
// ---- 成績・解析・見直し・設定（1.06.89）----
// 画面に出す局はルールごと（印の無い局はロケット五等）。いまの画面はこのページのルールだけを出す
const RULE_NAME = { rocket5: 'ロケット五等' };
const ruleHands = (hs) => hs.filter((h) => h && (h.rule || 'rocket5') === RULE && !miseMae(h));
// 保存先とこの端末の局を合わせた、終わった局の全部（同じ局は1つ）
function statHands() {
  const m = new Map();
  for (const h of ruleHands(DBHANDS.concat(ARCH.hands))) if (Number.isFinite(h.n) && Array.isArray(h.delta) && Number.isFinite(h.delta[h.hs | 0])) m.set(kkId(h), h);
  return [...m.values()];
}
// 局の終わり方（1＝自分のアガリ、2＝自分の放銃、0＝ほか、-1＝いまのエンジンで打ち直せない）。収支だけからは決まらない（懸賞や春で動く）ので、
//   打った局はその場で、前の局は別スレッドで打ち直して数える。答えはこの端末に控える。記録の形は変えない
const KK_KEY = 'rocket5_kekka', kkId = (h) => `${h.sid}|${h.n}`;
const kkOf = (t, who, loser, me) => (t > 0 && who.includes(me) ? 1 : t >= 2 && loser === me ? 2 : 0);
let KK = (() => { try { const o = JSON.parse(localStorage.getItem(KK_KEY) || 'null'); if (o && o.m && typeof o.m === 'object') { if (o.v !== ENGINE_VER) for (const k of Object.keys(o.m)) if (o.m[k] < 0) delete o.m[k]; return { v: ENGINE_VER, m: o.m, b: o.v === ENGINE_VER && o.b && typeof o.b === 'object' ? o.b : {} }; } } catch (e) { /* 読めない・壊れている時は数え直す */ } return { v: ENGINE_VER, m: {}, b: {} }; })();
function kkSave() { try { localStorage.setItem(KK_KEY, JSON.stringify(KK)); } catch (e) { /* 書けなくても、この画面の間は使う */ } }
function kkPut(id, x) { KK.m[id] = x; kkSave(); }
const KKW_SRC = `${maeDelta}
let ex=null;onmessage=async(e)=>{const m=e.data;try{if(m.bytes){const mod=await WebAssembly.compile(m.bytes);ex=(await WebAssembly.instantiate(mod,{})).exports;ex.__wasm_call_ctors();ex.api_init();postMessage({ok:1});return;}
const h=m.h,T=m.T,b=[];let x=-1;try{ex.api_set_open3_compat(!h.e||h.e<='c11e'?1:0);for(let i=0;i<3;i++)if(!ex.api_set_policy(i,h.pol[i]))throw 0;ex.api_set_manual_north((h.mn|0)&3);ex.api_hand_start(h.seed[0]>>>0,h.seed[1]>>>0,h.d,h.h,h.k,h.hs|0);
const n=h.decs.length;if(n>600)throw 0;new Int32Array(ex.memory.buffer,ex.api_decs(),n).set(h.decs);if(n&&ex.api_set_ndecs(n-1)<=0)throw 0;if(ex.api_set_ndecs(n)<0)throw 0;const a=new Int32Array(ex.memory.buffer,ex.api_state(),T.SIZE);
const dl=maeDelta(a,h.e,T);if(a[T.STATUS]===0&&[0,1,2].every((i)=>dl[i]===h.delta[i]))x=[a[T.RTYPE],Array.from(a.subarray(T.WINNER,T.WINNER+a[T.NWIN])),a[T.LOSER]];
if(Array.isArray(x))for(const K of m.Ks||[]){if(ex.api_set_ndecs(K)<0){b.push(-1);continue;}const s=new Int32Array(ex.memory.buffer,ex.api_state(),T.SIZE),f=(i)=>s[T.PLAYER+((h.hs+i)%3)*T.PL+T.FL];b.push(s[T.STATUS]>0?[s[T.PLAYER+h.hs*T.PL+T.NR]+1,f(0)&5,f(1)&5,f(2)&5,s[T.STATUS]===1?s[T.OPT+T.SH]:9]:-1);}}catch(z){if(z instanceof WebAssembly.RuntimeError)throw z;}postMessage({ok:1,x,b});}catch(err){postMessage({ok:0});}};`;
let kkRun = null;
// 成績と解析の画面を開いている間だけ、まだ数えていない局を数え、怪しい手の場面の様子（巡目・リーチ・自分のシャンテン）も一緒に読む。怪しい手のある局が先。局の後の計算（別スレッド）とは重ねない。止まったら、その局は打ち直せない物とする
async function kkCount() {
  if (kkRun || !engBytes) return;
  const aya = new Map(); ayaList().forEach(({ h, K }) => { if (!(`${kkId(h)}|${K}` in KK.b)) aya.set(kkId(h), { h, Ks: (aya.get(kkId(h)) || { Ks: [] }).Ks.concat(K) }); });
  const todo = [...aya.values()].concat(statHands().filter((h) => !(kkId(h) in KK.m) && !aya.has(kkId(h))).map((h) => ({ h, Ks: [] }))); if (!todo.length) return;
  const me = kkRun = {}, on = () => kkRun === me && $('menu').classList.contains('on') && ['st', 'ask'].includes($('menu').dataset.tab), kaku = () => { drawMenuStats(); drawAyaList(); };
  let w = null, url = '', wait = null;
  const ask = (m) => new Promise((ok) => { const tm = setTimeout(() => ok(null), 20000); wait = (v) => { clearTimeout(tm); ok(v); }; w.postMessage(m); });
  const boot = async () => { if (w) w.terminate(); w = new Worker(url); w.onmessage = (e) => wait && wait(e.data); w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); if (wait) wait(null); }; const r = await ask({ bytes: engBytes }); return !!(r && r.ok); };
  try {
    url = URL.createObjectURL(new Blob([KKW_SRC], { type: 'text/javascript' }));
    while (evwLive > 0 && on()) await sleep(200);
    if (!on() || !await boot()) return;
    let t = Date.now(), nAya = aya.size;
    for (const { h, Ks } of todo) {
      if (!on()) break;
      const g = Array.isArray(h.decs) && Array.isArray(h.pol) && Array.isArray(h.seed) ? await ask({ Ks, h: { e: h.e, pol: h.pol, mn: h.mn, seed: h.seed, d: h.d, h: h.h, k: h.k, hs: h.hs | 0, decs: h.decs, delta: h.delta }, T: { ...MAE_T, SIZE: ST.SIZE, STATUS: ST.STATUS, DELTA: ST.DELTA, RTYPE: ST.RTYPE, NWIN: ST.NWIN, WINNER: ST.WINNER, LOSER: ST.LOSER, PLAYER: ST.PLAYER, PL: ST.PL_SIZE, FL: ST.P_FLAGS, NR: ST.P_NRIVER, OPT: ST.OPT, SH: ST.O_SHANTEN } }) : { ok: 1, x: -1 };
      KK.m[kkId(h)] = g && g.ok && Array.isArray(g.x) ? kkOf(g.x[0], g.x[1], g.x[2], h.hs | 0) : -1;
      Ks.forEach((K, j) => { KK.b[`${kkId(h)}|${K}`] = g && g.ok && Array.isArray(g.b) && g.b[j] ? g.b[j] : -1; });
      if (!(g && g.ok) && !await boot()) break;
      if (Date.now() - t > 700 || (Ks.length && --nAya === 0)) { t = Date.now(); kkSave(); if (on()) kaku(); }
    }
  } catch (e) { /* 別スレッドを使えない時は、アガリと放銃を出さない */ } finally {
    if (w) w.terminate(); if (url) URL.revokeObjectURL(url); kkSave();
    if (kkRun === me) kkRun = null;
    if ($('menu').classList.contains('on')) kaku();
  }
}
// 怪しい手：局の後の計算（速報）で、損かもしれないと印の付いた手。伏せた手の打ち直しを直した版より前に数えた物は使わない
const AYA_VER = 'c12z1', AYA_HANDS = 100;
// 局の記録に、作り直した答えを重ねた物（naoshi.js）。記録そのものは替えない
const ima = (h) => (typeof naIma === 'function' ? naIma(h) : h);
const ayaOf = (h) => { const ok = new Set(realDiffRec(h)); if (typeof naIma === 'function') return naAe(h).filter((a) => ok.has(a[0]) && evAyashii({ m: a[1], se: a[2] })); return (h.ae || []).filter((a) => typeof a[4] === 'string' && a[4] >= AYA_VER && ok.has(a[0]) && evAyashii({ m: a[1], se: a[2] })); };
// 新しい100局の中の怪しい手を、はっきりしている順に。いまの版で場面を開けないと分かった手は入れない。ロビーの「怪しい手 ○」もこの数
function ayaList() {
  const out = [];
  ruleHands(ARCH.hands).slice(-AYA_HANDS).forEach((h) => ayaOf(h).filter((a) => KK.b[`${kkId(h)}|${a[0]}`] !== -1).forEach((a) => out.push({ h, K: a[0], z: -a[1] / Math.max(.1, a[2]) })));
  return out.sort((a, b) => b.z - a.z);
}
// 怪しい手の行に出す、場面の様子を1つ：相手のリーチ、無ければ自分の手の進み
function ayaSama(h, K) {
  const kd = (h.kd || [])[K] || 1, b = KK.b[`${kkId(h)}|${K}`], nani = kd === 2 ? '鳴くかどうか' : kd === 1 ? '' : 'その他の選択';
  if (!Array.isArray(b)) return nani || '打牌';
  const nm = [CHARS[1].short, CHARS[2].short], r = [b[2], b[3]].map((f, i) => (f ? `${nm[i]}が${f & 4 ? 'オープンリーチ' : 'リーチ'}中` : '')).filter(Boolean);
  const sama = r.length === 2 ? '2人がリーチ中' : r.length ? r[0] : kd !== 1 ? '' : b[4] <= 0 ? '自分はテンパイ' : b[4] < 9 ? `自分は${b[4]}シャンテン` : '';
  return [`${b[0]}巡目`, nani, sama].filter(Boolean).join('・');
}
function sxRow(t, s, go) {
  const b = el(go ? 'button' : 'div', 'sxr'), g = el('span', 'g');
  if (go) { b.type = 'button'; b.addEventListener('click', go); }
  g.appendChild(el('b', '', t)); if (s) g.appendChild(el('small', '', s)); b.appendChild(g);
  return b;
}
// 「もっと見る」の後：足した行の最初を、紙の一番上へ送る。釦のあった所に行が来るので、続けて押しても開かない（pageMa）
function tashitaHe(e, k) { if (!e || !k) return; k.scrollTop += e.getBoundingClientRect().top - k.getBoundingClientRect().top - k.clientTop - 8; e.focus({ preventScroll: true }); pageMa(); }
function sxMore(n, u, go) { const m = el('button', 'plain', `もっと見る（あと ${n}${u}）`); m.type = 'button'; m.addEventListener('click', go); return m; }
// 枚数や割合を、符号・数・単位に分けて出す（続けて読むと元の文と同じ）
function suji(t, c) {
  const b = el('b', 'suji' + (c ? ' ' + c : ''));
  const maru = /〜/.test(t), o = (e, t) => t.split(/([+−±]|[枚%])/).forEach((x) => { if (x) e.appendChild(/^[+−±枚%]$/.test(x) ? el('i', /[枚%]/.test(x) ? 'tan' : 'fu', x) : document.createTextNode(x)); });
  (maru ? t.split(SHU) : [t]).forEach((x) => { if (maru && SHU.test(x)) { const i = el('i', 'shu'); o(i, x); b.appendChild(i); } else o(b, x); });
  return b;
}
const SHU = /(−[\d.]*[1-9][\d.]*)/, shuB = (t) => { const b = el('b'); b.append(...t.split(SHU).map((x) => (SHU.test(x) ? el('i', 'shu', x) : x))); return b; };   // 幅の端がマイナスなら、そこだけ朱
const sujiMai = (x) => suji(`${signed(x)}枚`, x < 0 ? 'neg' : x > 0 ? 'pos' : '');
const sxHead = (t, s) => { const h = el('h3', '', t + ' '); if (s) h.appendChild(el('small', '', s)); return h; };
function drawMenuStats() {
  const b = $('stats');
  if (!b) return;
  b.replaceChildren();
  const hs = statHands(), n = hs.length, v = hs.map((h) => h.delta[h.hs | 0]), sum = v.reduce((a, x) => a + x, 0), m = n ? sum / n : 0;
  const machi = dbYomi > 0 || !dbEnd, mikaku = (db || NUSHI.me) && !G.lifetime;   // machi＝つないでいる途中、mikaku＝ネットに残した局を、まだ数えていない
  const zero = !n && !machi && !mikaku && !ruleHands(ARCH.hands).length;   // まだ1局も無い（つなぎに行っている間、読み込み中、ログインした人の記録を読めなかった時は決めない）
  const tan = !db && (machi || NUSHI.me) && !DBHANDS.length;   // この端末の局だけで数えている
  const hd = sxHead('これまで', `${RULE_NAME[RULE] || RULE}${n ? `・${n}局` : ''}`), kami = el('div', 'chh');
  kami.appendChild(hd);
  if (n) {
    if (db && mikaku) hd.appendChild(el('small', 'chm', machi ? '（保存先を読み込み中）' : '（保存先は未確認）'));
    else if (tan) hd.appendChild(el('small', 'chm', machi ? '（接続中）' : '（保存先は未確認）'));
    const t = el('span', 'cht', tan ? 'この端末の収支 ' : '収支 '); t.appendChild(sujiMai(sum)); kami.appendChild(t);
  }
  b.appendChild(kami);
  // ゲーム代を引いた手取り。端末は、送った局を2000局、まだの局を4000局までしか残さない（saveArchive）ので、欠けていそうな時は「残っている局の分」と断る
  if (n) b.appendChild(ZFU.go5(sum, n, tan || mikaku || ARCH.hands.length >= 4000 || (!db && ARCH.hands.length >= 2000 && ARCH.hands.some((h) => !ARCH.dirty[chunkKey(h.sid, h.c)])), drawMenuStats));
  if (!n) {
    const p = el('p', 'chz' + (zero ? '' : machi ? ' matsu' : ' mada'));
    if (zero) p.append(el('b', '', '0局'), el('span', '', 'まだありません。1局打つと、ここに出ます。'));
    else p.appendChild(el('b', '', machi ? (db ? '保存先を読み込み中' : '接続中') : '通算の局数を確認できていません。'));
    b.appendChild(p);
  } else {
    const se = n > 1 ? Math.sqrt(v.reduce((a, x) => a + (x - m) * (x - m), 0) / (n - 1) / n) : Infinity, lo = m - 2 * se, hi = m + 2 * se;
    const f = (x) => `${x > 0.04 ? '+' : x < -0.04 ? '−' : ''}${Math.abs(x).toFixed(1)}`;
    const box = el('div', 'nums'), cell = (a, x, c, usu) => { const d = el('div', usu ? 'usu' : ''); d.append(el('span', '', a), suji(x), el('span', '', c)); box.appendChild(d); };
    if (n >= 30) cell('1局あたりの収支', `${f(lo)}〜${f(hi)}枚`, lo > 0 ? '勝ち越しています' : hi < 0 ? '負け越しています' : 'まだ、勝ち負けは言えません');
    else cell('1局あたりの収支', '—', '30局たまると出ます');
    const k = hs.map((h) => KK.m[kkId(h)]), left = k.filter((x) => x === undefined).length, use = k.filter((x) => x >= 0).length;
    const av = (z) => { const q = v.filter((x, i) => k[i] === z); return q.length ? signed(Math.round(q.reduce((a, x) => a + x, 0) / q.length)) : '—'; };
    if (left || !use) { const t = left && !kkRun ? '—' : left ? '…' : '—'; cell('アガリ', t, left ? `あと${left}局` : '数えられません'); cell('放銃', t, ''); cell('アガリの平均', t, ''); }
    else {
      const A = k.filter((x) => x === 1).length, H = k.filter((x) => x === 2).length, pc = (x) => `${Math.round(100 * x / use)}%`;
      // 局が少ないうちは、割合も平均もまだ当てにならないので、薄くして局数を添える
      if (use < 30) { cell('アガリ', pc(A), `まだ${use}局`, 1); cell('放銃', pc(H), `まだ${use}局`, 1); cell('アガリの平均', av(1) === '—' ? '—' : `${av(1)}枚`, A ? `まだ${A}回` : '', 1); }
      else { cell('アガリ', pc(A), `${A}局`); cell('放銃', pc(H), `${H}局`); cell('アガリの平均', av(1) === '—' ? '—' : `${av(1)}枚`, av(2) === '—' ? '' : `放銃は ${av(2)}枚`); }
    }
    b.appendChild(box);
    const bad = k.filter((x) => x === -1).length;
    if (!left && bad) b.appendChild(el('p', 'small', `アガリと放銃は、いまの版で打ち直せた${use}局で数えました（古い版の${bad}局は入れていません）。`));
  }
  // 途中でやめた局の数（記録の yame は、その局の前にやめた数。G.yame は、まだ記録に足していない数）
  const yame = hs.reduce((q, h) => q + (h.yame > 0 ? h.yame | 0 : 0), 0) + (G.yame > 0 ? G.yame | 0 : 0);
  if (yame) b.appendChild(el('p', 'small', `途中でやめた局 ${yame}（通算に入っていません）`));
  const na = ayaList().length;
  const dan = (h, x, c) => { const d = el('div', 'chd' + (c ? ' ' + c : '')); d.append(h, x); b.appendChild(d); };
  const r = zero ? sxRow('最初の1局を打つ', '終わると、ここから見直せます', toTable) : na ? sxRow(`怪しい手が ${na}手あります`, `新しい${AYA_HANDS}局の中から。まだ損とは言い切れません`, () => menuTab('ask')) : ruleHands(ARCH.hands).length ? sxRow('前の局を見直す', '1手ずつ、場面を見られます', () => menuTab('past')) : sxRow('局を見直す', 'この端末の一覧へ', () => menuTab('past'));
  r.classList.add('nuno');
  if (na) r.appendChild(el('span', 'fuda', '速報'));
  r.appendChild(el('span', 'ar', '›')); dan(sxHead('見直す所'), r);
  const now = Math.max(0, G.handNo - (S && S.status !== 0 ? 1 : 0));
  const t = el('div', 'sxr seki3'); [[G.human, 'あなた'], [(G.human + 1) % 3, CHARS[1].short], [(G.human + 2) % 3, CHARS[2].short]].forEach(([i, nm]) => { const x = el('span', '', nm + ' '); x.appendChild(sujiMai(tsuusan(i, true))); t.appendChild(x); });
  dan(sxHead('この対局', `${now}局`), t, 'ima');
  const note = $('note');
  note.textContent = G.note || 'ありません。';
}
let ayaShow = 10;
function drawAyaList() {
  const t = $('tashika'), box = $('ayalist');
  if (!box) return;
  sbList(t);
  box.replaceChildren();
  if (typeof naIma === 'function') naAskHead(box);
  const L = ayaList();
  if (!L.length) { box.appendChild(el('p', 'sxn', `新しい${AYA_HANDS}局には、ありません。`)); return; }
  L.slice(0, ayaShow).forEach(({ h, K }) => {
    const kd = (h.kd || [])[K] || 1, b = sxRow(`${whenOf(h.t)}　${h.n}局目`, ayaSama(h, K), () => openAya(h, K));
    [['あなた', h.decs[K]], ['ミオ', ima(h).sugs[K]]].forEach(([nm, c]) => { const e = el('span', 'te', nm); if (kd === 1 && c >= 0 && c < 1000) e.appendChild(tileEl(c, 'sm')); else e.appendChild(el('b', '', describe(c, kd))); b.appendChild(e); });
    b.appendChild(el('span', 'ar', '›'));
    box.appendChild(b);
  });
  if (L.slice(0, ayaShow).some(({ h, K }) => { const b = KK.b[`${kkId(h)}|${K}`]; return Array.isArray(b) && [b[2], b[3]].some((f) => f && !(f & 4)); })) box.appendChild(el('p', 'small', '相手がリーチしている場面は、その人の切り順を見ずに数えています。'));
  if (L.length > ayaShow) box.appendChild(sxMore(L.length - ayaShow, '手', () => { const n = ayaShow; ayaShow += 10; drawAyaList(); tashitaHe(box.querySelectorAll('.sxr')[n], gyoKami()); }));
}
function openAya(h, K) {
  openReview('past', h, false, () => openAya(h, K));
  if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); }
}
// タブ（st＝成績、ask＝解析、past＝見直し、set＝設定）と、設定の奥（kimari・mitame・kiroku）。前の rec（記録）は設定の奥
function menuTab(t, oku) {
  const m = $('menu');
  if (t === 'set' && oku === undefined) oku = m.classList.contains('stari') ? 'oto' : '';   // 設定は「音と声」から
  if (t === 'rec') { t = 'set'; oku = 'kiroku'; }
  m.dataset.tab = t; m.dataset.oku = t === 'set' && oku ? oku : '';
  document.querySelectorAll('#menu .mtabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  document.querySelectorAll('#menu .stnav button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.oku === m.dataset.oku)));
  resetOff(); gyoKesu();
  document.querySelector('#menu > .inner').scrollTop = 0; m.scrollTop = 0; if ($('sthon')) $('sthon').scrollTop = 0;
  if ((t === 'st' || t === 'ask') && m.classList.contains('on')) kkCount();
}
// 「新しい対局を始める」は2回押しで決まる。面を替えたら1回目を取り消し、続けて押した指は受けない（止んでから 0.8 秒）
let resetAt = 0;
function resetOff() { const b = $('reset'); b.dataset.armed = ''; b.textContent = '新しい対局を始める（通算を0に戻す）'; }
function menuClose() { $('menu').classList.remove('on'); }
// 選んだ物に色を付ける。値は、奥の選び（#speed・#pol1・#pol2）と同じ物を使う
const polBun = (o) => (!o ? '' : o.value === '147' ? '標準の打ち方です' : o.textContent.replace(/^.*?（(.*)）$/, '$1'));   // 1人ずつの打ち方の説明
// 説明の長さが替わっても札を動かさない：選べる説明を全部、同じマスに見えない形で重ね、いちばん長い物の高さを取っておく。動くと、続けて押した時に下の人の札へ入る
function polTaka(id) {
  const st = $(id + 'st'), sm = st && st.parentNode; if (!sm || sm.classList.contains('polma')) return;
  const mi = el('span'); mi.append(...sm.childNodes); sm.append(mi); sm.classList.add('polma');
  for (const o of $(id).options) { const k = el('span', 'polk'); k.setAttribute('aria-hidden', 'true'); k.append(mi.firstElementChild.cloneNode(true), el('span', '', polBun(o))); sm.append(k); }
}
function menuMarks() {
  const on = (b, v) => { b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); };
  document.querySelectorAll('#speedsg button').forEach((b) => on(b, b.dataset.v === $('speed').value));
  const a = $('pol1').value, c = $('pol2').value, same = a === c && ['147', '126'].includes(a);
  document.querySelectorAll('#polsg button').forEach((b) => on(b, same && b.dataset.v === a));
  ['pol1', 'pol2'].forEach((id) => { const s = $(id), o = s.options[s.selectedIndex]; document.querySelectorAll(`#${id}sg button`).forEach((b) => on(b, b.dataset.v === s.value)); const z = $(id + 'st'); if (z) z.textContent = polBun(o); });
  $('polst').textContent = same ? '2人いっしょに替わります' : '「決まり」で1人ずつ選んだ打ち方です';
  if ($('mnst')) $('mnst').textContent = G.swk ? 'いまの「北」も替わります' : '次の局から';
}
function menuSetup() {
  if (window.EN) EN.settei();
  document.querySelectorAll('#menu .mtabs button').forEach((b) => b.addEventListener('click', () => menuTab(b.dataset.t)));
  document.querySelectorAll('#menu button[data-oku]').forEach((b) => b.addEventListener('click', () => menuTab('set', b.dataset.oku)));
  const sg = (id, L, go) => $(id) && L.forEach(([v, t]) => { const b = el('button', '', t); b.type = 'button'; b.dataset.v = v; b.addEventListener('click', () => { go(v); menuMarks(); }); $(id).appendChild(b); });
  const put = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); };
  sg('speedsg', [...$('speed').options].map((o) => [o.value, o.textContent]), (v) => put('speed', v));
  sg('polsg', [['147', 'いちばん強い'], ['126', '人に近い']], (v) => { put('pol1', v); $('pol2').value = v; put('pol2', v); });
  ['pol1', 'pol2'].forEach((id) => { sg(id + 'sg', [['147', 'いちばん強い'], ['126', '人に近い'], ['8', '鳴きを警戒'], ['0', '押すだけ']], (v) => put(id, v)); $(id).addEventListener('change', menuMarks); polTaka(id); });
}
function openMenu() {
  $('menu').classList.add('on');
  const av = $('appver');
  if (av) av.textContent = `月待 ${APP_VER}`;
  $('setver').textContent = `月待 ${APP_VER}`;
  drawDevice();
  drawCharBtns();
  $('hintsw').checked = G.hint;
  $('speed').value = String(G.speed);
  $('mnsw').checked = G.mn;
  $('swksw').checked = G.swk;
  $('declsw').checked = G.decl;
  $('oadvsw').checked = G.oadv;
  $('pol1').value = String(G.pol[(G.human + 1) % 3]);
  $('pol2').value = String(G.pol[(G.human + 2) % 3]);
  menuMarks();
  menuTab($('menu').dataset.tab || 'st');
  drawMenuStats();
  drawPastList();
  drawAskList();
  drawAyaList();
  loadAsks();
}
function setup() {
  relayout();
  $('menubtn').addEventListener('click', () => { if (playing || ending) { flash('演出が終わってから開いてください'); return; } if (rv || !S) { robiHe('machi'); return; } goMenu(); });   // 1.05：対局中のボタンは「ロビー」（機能はロビーに集める）
  ['lobby', 'mio', 'menu', 'jugyou'].forEach((id) => { if ($(id)) $(id).addEventListener('click', pageGuard, true); });
  $('tolobby').addEventListener('click', () => pageTo($('menu').dataset.kara === 'furi' ? () => furiTo('noren') : openLobby));
  menuSetup();
  $('mioclose').addEventListener('click', () => { if (mioUe) mioUe(); else pageTo(openLobby); });
  $('miogo').addEventListener('click', toTable);
  ['mio', 'miobody'].forEach((id) => $(id).addEventListener('scroll', shioriScroll, { passive: true }));
  $('miobody').addEventListener('scroll', mioTsuzuki, { passive: true }); window.addEventListener('resize', mioTsuzuki);
  window.addEventListener('resize', shioriMuki);
  window.addEventListener('pagehide', shioriKaku); document.addEventListener('visibilitychange', () => { if (document.hidden) shioriKaku(); });
  $('menuclose').addEventListener('click', (e) => { const r = takuIma(); if (r.play || !(rv || goJo().mid)) { takuHe(r, e); return; } menuClose(); if (!rv && S) draw(); });
  $('profclose').addEventListener('click', () => { pageMa(); $('prof').classList.remove('on'); });   // 続けて押した指が、下のロビーに当たらないように
  // 1.05：結果の画面の出はじめ 0.4 秒は、押しても効かない（カットインを飛ばした指で「次の局へ」を押してしまわないように）
  // 1.06.4：守りの間の押下は、守りを 0.4 秒のばす（連打が止むまで効かない）。縦向きは「次へ」と次の枚の「次の局へ」が同じ位置なので、0.4 秒を越えた連打が受け渡しの枚を飛ばしていた
  $('sheet').addEventListener('click', (e) => { if (Date.now() < sheetAt) { sheetAt = Math.min(Date.now() + 400, sheetEnd); e.stopPropagation(); e.preventDefault(); } }, true);
  $('info').addEventListener('scroll', () => { if (!document.querySelector('.ibox')) markInfoMore(); }, { passive: true });   // 縦の画面。横は箱を作る時に付けている
  window.addEventListener('pointerdown', tapMiru, { capture: true, passive: true });
  document.querySelector('.app').addEventListener('click', (e) => { if (tapTome(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.querySelector('.app').addEventListener('click', (e) => { if (renda(e) && !erabuDake(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.querySelector('.app').addEventListener('pointerdown', renda, { capture: true, passive: true });   // 自動で北を抜いている間は、押しても click が来ない。押し始めでも連打と数えて、守りを延ばす（ここでは止めない）
  $('hintsw').addEventListener('change', (e) => { G.hint = e.target.checked; saveLocal(); if (S && S.status !== 0 && !playing) draw(); });
  $('speed').addEventListener('change', (e) => { G.speed = Number(e.target.value); saveLocal(); });
  $('mnsw').addEventListener('change', (e) => { G.mn = e.target.checked; if (G.swk) { G.sw.p = G.mn ? 0 : 1; G.hold = G.decs.length; swDraw(); } saveLocal(); flash(G.swk ? '「北」の切り替えを変えました' : '次の局から、「北」の切り替えがこの形で始まります'); });
  $('swksw').addEventListener('change', (e) => { G.swk = e.target.checked; saveLocal(); menuMarks(); });
  $('declsw').addEventListener('change', (e) => { G.decl = e.target.checked; saveLocal(); });
  paiShow();
  $('oadvsw').addEventListener('change', (e) => { G.oadv = e.target.checked; saveLocal(); if (S && S.status !== 0 && !playing) draw(); });
  $('orulesbtn').addEventListener('click', () => { $('menu').classList.remove('on'); showOpenRules('menu'); });
  $('sheetbody').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (YAMA.osu()) return; if (fyMachi === 3) { if (e.target.closest('.wfy') && fyTe()) fyOsu(); return; } OBI.osu(); const u = $('sheetbody').querySelector('.uchi'); if (u) u.remove(); });
  $('table').addEventListener('click', () => { if (playing || (ending && Date.now() >= skipAt)) skip = true; });
  const polChange = () => {
    G.pol[(G.human + 1) % 3] = Number($('pol1').value);
    G.pol[(G.human + 2) % 3] = Number($('pol2').value);
    saveLocal();
    flash('相手の打ち方は、次の局から変わります');
  };
  $('pol1').addEventListener('change', polChange);
  $('pol2').addEventListener('change', polChange);
  $('copylog').addEventListener('click', async () => {
    // 保存先の局（DBHANDS）と、この端末の局（ARCH）を合わせる。asks・note は、ほかの版（GitHub Pages）へ移すため
    const all = ARCH.hands.slice(), seen = new Set(all.map((h) => h.sid + '/' + recKey(h)));
    DBHANDS.forEach((h) => { const k = h.sid + '/' + recKey(h); if (!seen.has(k)) { seen.add(k); all.push(h); } });
    all.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
    const text = JSON.stringify({ engine: ENGINE_VER, hands: all, asks: ASK, note: G.note || '' });
    try { await navigator.clipboard.writeText(text); flash(`記録の写しを取りました（${all.length}局・依頼${ASK.length}件）。貼り付けると、ミオに見せられます`); } catch (e) { $('logtext').value = text; $('logtext').hidden = false; $('logtext').select(); }
  });
  $('reset').addEventListener('click', () => {
    const n = performance.now(), hayai = n < resetAt; resetAt = n + 800;
    if ($('reset').dataset.armed !== '1') { $('reset').dataset.armed = '1'; $('reset').textContent = 'もう一度押すと、通算を0に戻して新しい対局を始めます'; return; }
    if (hayai) return;
    resetOff();
    newTaku();
    $('menu').classList.remove('on');
    startHand(false);
  });
}
// ---- 対戦相手のキャラクター ----
// 相手の表情：局の終わり＝和了（流し役満も）は good、放銃（手詰まりの払いも）は sad、ほかに払った人は think。打っている間は、リーチ中なら good
function seatMood(i) {
  if (!S || !S.players || !S.players[i]) return '';
  const km = window.EN ? EN.kao(i) : undefined;   // 新しい並びの対局中と、設定の「なし」（enshutsu.js）
  if (km !== undefined) return km;
  if (S.status === 0) {
    if ((S.wins || []).some((w) => w.who === i) || (S.nagashi && S.winner && S.winner[0] === i)) return 'good';
    if ((S.rtype >= 2 || S.tezumari) && S.loser === i) return 'sad';
    return S.delta && kaoDelta(i) < 0 ? 'think' : '';
  }
  return S.players[i].riichi ? 'riichi' : '';
}
function drawFaces() {
  const tb = isLand() ? $('center') : $('table');
  if (isLand()) $('table').querySelectorAll(':scope > .ficon').forEach((x) => x.remove());
  for (const [r, pos] of [[1, 'right'], [2, 'left']]) {
    let f = tb.querySelector('.ficon.' + pos);
    if (!f) {
      f = el('button', 'ficon ' + pos);
      f.type = 'button';
      f.style.setProperty('--c', CHARS[r].color);
      f.setAttribute('aria-label', `${CHARS[r].name}のプロフィール`);
      const fc = el('span', 'fc');
      fc.innerHTML = charaSvg(r, true);
      f.appendChild(fc);
      f.appendChild(el('span', 'nm', CHARS[r].short));
      f.addEventListener('click', (e) => { if (playing || ending) return; e.stopPropagation(); openProfile(r); });
      tb.appendChild(f);
    }
    const p = S && S.players ? S.players[(G.human + r) % 3] : null;
    f.classList.toggle('riichi', !!(p && p.riichi)); f.classList.toggle('copen', !!(p && p.riichi && p.open)); f.classList.toggle('teban', newSeat() && !rv && turnSeat() === (G.human + r) % 3);
    const mood = seatMood((G.human + r) % 3);
    if ((f.dataset.mood || '') !== mood) { f.dataset.mood = mood; f.querySelector('.fc').innerHTML = charaSvg(r, true, mood); }
    if (window.EN) f.dataset.en = EN.kaoK(r);
    let rc = f.querySelector('.frc');      // 横向きでは、リーチの札を顔の下に出す（相手の手の列には出さない）
    if (!rc) rc = f.appendChild(el('span', 'frc'));
    rc.textContent = p && p.riichi ? (p.open ? 'オープン' : 'リーチ') : '';
  }
}
// 横長の横向き：相手のセリフは、上の帯の空き（ドラ表示と局の字の間）に、その人の顔をつけて出す。牌・点数・ボタンのある所には出さない。
//   卓の中では、立てた手牌と抜き牌で外側の空きが無くなり、セリフを置ける場所がほとんど無い（sideOut は牌を避けて、出さないを選ぶ）
//   位置は計算しない。帯の並びの1つとして入れ、空きが減れば先に縮む（index.html の .bandsay）。だからドラ表示や左のボタンが増えても、重なる事が無い。
//   縮んで字が入らなくなったら、描かれる前（ResizeObserver）に入れ直し、それでも入らなければ引っ込める
function bandSay(r, text, ms, mood) {   // 出せたら true
  const top = document.querySelector('.app > .top'), tm = $('tmid');
  if (!top || !tm || tm.parentNode !== top) return false;
  top.querySelectorAll('.bandsay').forEach((x) => x.remove());   // 空きは1人分。続けて話した時は、後の人のセリフにする
  const b = el('div', 'bandsay ' + (r === 1 ? 'right' : 'left')), f = el('span', 'fc mini');
  f.style.setProperty('--c', CHARS[r].color);
  f.innerHTML = charaSvg(r, true, mood || '');
  b.append(f, el('span', 'tx'));
  top.insertBefore(b, tm);
  if (!bandSayFit(b, text)) return false;
  const ro = new ResizeObserver(() => { if (b.isConnected && b.offsetWidth && bandSayOver(b)) bandSayFit(b, text); });
  ro.observe(b);
  setTimeout(() => { ro.disconnect(); b.remove(); }, ms || 1900);
  return true;
}
function bandSayOver(b) {
  const tx = b.querySelector('.tx');
  return b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight || tx.scrollWidth > tx.clientWidth;
}
// 空きに入る形を、よい順に試す：全文 → 「リーチ」を省いた短い文 → 顔なしの小さい字。どれも入らなければ消す（false）
function bandSayFit(b, full) {
  const tx = b.querySelector('.tx'), short = sayShort(full) || full;
  for (const [t, mini] of [[full, false], [short, false], [full, true], [short, true]]) {
    b.classList.toggle('mini', mini);
    b.style.maxWidth = '';
    tx.textContent = t;
    if (bandSayOver(b)) continue;
    const rg = document.createRange();   // 2行に折った時は、右の余りを詰める（回して描く画面では縦と横が入れ替わるので、長い方を取る）
    rg.selectNodeContents(tx);
    b.style.maxWidth = b.offsetWidth - tx.offsetWidth + Math.ceil(Math.max(...[...rg.getClientRects()].map((q) => Math.max(q.width, q.height)))) + 1 + 'px';
    return true;
  }
  b.remove();
  return false;
}
function bubble(i, text, ms) {
  const r = rel(i);
  if (!r || !text || (window.EN && EN.mode() < 2)) return;
  const pos = r === 1 ? 'right' : 'left';
  document.querySelectorAll('.bubble.' + pos).forEach((x) => x.remove());
  if (newLand()) { bandSay(r, text, ms); return; }
  const b = el('div', 'bubble ' + pos, text);
  $('table').appendChild(b);
  b.dataset.say = text;
  sideOut(b, pos);
  outSoon();
  setTimeout(() => b.remove(), ms || 1900);
}
// 1.06.7（開発版 1.06・T6f・Y3d の載せ直し）：横長の横向きの知らせとセリフの置き場所。上の帯を足したので、帯の下・牌の外に置く（前は CSS の決まった場所）
const vH = () => window.innerHeight, sayText = (t) => t;
const sayShort = (text) => String(text).replace(/(^|\s)(オープン)?リーチ[。！!、]?/g, '$1').replace(/…+/g, '').trim();
// セリフの箱の外へのはみ出しを小数で測る（開発版の spillX のうち、画面を回さない時の分）
function spillX(n) {   // 字の幅（左右の余白を除いた幅）からのはみ出し
  const rg = document.createRange(), cs = getComputedStyle(n);
  rg.selectNodeContents(n);
  if (!rg.getClientRects().length) return 0;
  const a = n.getBoundingClientRect(), c = rg.getBoundingClientRect();
  return Math.max(0, c.right - a.right + (parseFloat(cs.paddingRight) || 0), a.left + (parseFloat(cs.paddingLeft) || 0) - c.left);
}
// 1.06：知らせ・セリフを置く所を探す。範囲 [x0,x1]×[y0,y1]（画面の座標）の中で、hard（重ねてはいけない四角）に
//   掛からず、soft（伏せた牌）との重なりが少なく、(xP, yP) に近い所の左上（p）と、その点数（sc。小さいほどよい）。k は出るときの大きさ（知らせは 1.15 倍、真ん中から大きくなる）。無ければ null
function spotFind(W, H, o) {
  const { x0, x1, y0, y1, hard, soft = [], k = 1, xP, yP } = o, gap = 2; let bk = null;
  const hit = (L, T) => {   // 置けない所は -1、置ける所は伏せた牌に重なる面積
    const l = L - W * (k - 1) / 2, tp = T - H * (k - 1) / 2, rt = l + W * k, bt = tp + H * k;
    if (l < x0 || rt > x1 || tp < y0 || bt > y1) return -1;
    if (bk && bk.left < rt + gap && bk.right > l - gap && bk.top < bt + gap && bk.bottom > tp - gap) return -1;   // 直前にふさいでいた四角を先に見る（隣の候補も、たいてい同じ四角がふさぐ）
    for (const q of hard) if (q.left < rt + gap && q.right > l - gap && q.top < bt + gap && q.bottom > tp - gap) { bk = q; return -1; }
    let v = 0;
    for (const q of soft) v += (q.w || 1) * Math.max(0, Math.min(q.right, rt) - Math.max(q.left, l)) * Math.max(0, Math.min(q.bottom, bt) - Math.max(q.top, tp));
    return v;
  };
  let p = null, ps = Infinity;
  for (let y = y0; y + H <= y1 + .01; y += 2) for (let x = x0; x + W <= x1 + .01; x += 2) {
    if (Math.abs(y - yP) + Math.abs(x - xP) * .5 >= ps) continue;   // 重なりが0でも今の一番に勝てない
    const v = hit(x, y);
    if (v < 0) continue;
    const sc = v * .05 + Math.abs(y - yP) + Math.abs(x - xP) * .5;   // 伏せた牌に少し重なるより、決まった所から大きく動かないほうを先に
    if (sc < ps) { ps = sc; p = [x, y]; }
  }
  return p && { p, sc: ps };
}
// 置く：style の left・top は格子の区画から測るので、置いたあとで実際の位置との差を直す。
//   幅も書き込む（右の席の区画は狭いので、left を書くと区画の残りの幅に縮んで、セリフが折れて背が伸びる）
function spotPut(b, p, t) {
  b.style.boxSizing = 'border-box'; b.style.width = b.offsetWidth + 'px';
  b.style.margin = '0'; b.style.right = 'auto';
  b.style.left = Math.round(p[0] - t.left) + 'px'; b.style.top = Math.round(p[1] - t.top) + 'px';
  const dx = p[0] - (t.left + b.offsetLeft), dy = p[1] - (t.top + b.offsetTop);
  if (Math.abs(dx) >= .5) b.style.left = Math.round(p[0] - t.left + dx) + 'px';
  if (Math.abs(dy) >= .5) b.style.top = Math.round(p[1] - t.top + dy) + 'px';
}
// 1.06（4a）横向き：横の席のセリフと知らせ（リーチ・ポン・抜き）は河の外側（抜き牌・伏せた手の列と、卓の外の余白）に寄せ、河の牌（宣言牌）に重ねない。
// 1.06：河の外側でも、見せている牌（抜き牌・鳴いた牌・オープンの見せ牌）・左下と右下の枠・手牌にかからない所を探して置く
//   （前は河だけを避けていて、セリフと知らせが抜き牌の列を隠していた）。抜き牌の列は、出ている間に次の1枚を抜くことがあるので、その1枚の場所も空ける。
//   伏せた牌には重ねてよい（中身の見えない牌。重ならない所があればそちらを選ぶ）。知らせは出るときに 1.15 倍になるので、その大きさで調べる。
//   知らせが入らなければ小さい札（.mini）にし、それでも入らなければ札は出さない（リーチは顔の下の札、鳴き・抜きは牌の列で分かる）。
//   セリフは知らせにも重ねない。入らなければ短く（sayShort）、それでも入らなければ出さない（知らせだけ）。
//   選ぶ所は、知らせは CSS の高さ、セリフは河の下の端にそろえた高さに近く、外側に寄った所
function sideOut(b, pos) {
  if (!newLand()) return;
  const rv = $(pos === 'right' ? 'riverR' : 'riverL'), app = document.querySelector('.app'), tb = $('table');
  if (!rv || !app || !tb) return;
  const R = vRect, talk = b.classList.contains('bubble');
  const r = R(rv), a = R(app), t = R(tb), cs = getComputedStyle(app);
  const lo = a.left + (parseFloat(cs.paddingLeft) || 0) + 4, hi = a.right - (parseFloat(cs.paddingRight) || 0) - 4;
  const cr = newSeat() ? R($('center')) : null, x0 = pos === 'right' ? (cr || r).right + 3 : lo, x1 = pos === 'right' ? hi : (cr || r).left - 3;   // 置いてよい横の範囲（河の外側）
  // 縦は河の下の端まで（その下は左下・右下の枠の段。自分の知らせを置く所なので、重ならないように）
  const tbar = document.querySelector('.app > .top'), tbb = tbar && tbar.offsetHeight ? R(tbar).bottom : 0;   // 上の帯があれば、その下から（帯は札より手前にあり、札が帯の下に隠れた）
  const y0 = Math.max(a.top + (parseFloat(cs.paddingTop) || 0) + 2, tbb + 2), y1 = Math.min(a.bottom - 2, vH() - 2, r.bottom);
  const hard = [], soft = [], inX = (q) => q.right > x0 - 4 && q.left < x1 + 4;
  document.querySelectorAll('#table .t, #handrow .t').forEach((e) => {
    const q = R(e);
    if (q.width && inX(q)) (e.getAttribute('aria-label') === '伏せた牌' ? soft : hard).push(q);
  });
  document.querySelectorAll('#center .cwait > *').forEach((e) => { const q = R(e); if (q.width && inX(q)) hard.push(q); });   // オープンの待ち（盤の外）にも重ねない
  ['bandL', 'bandR', 'center', 'tsw'].forEach((id) => { const e = $(id); if (e && e.offsetWidth && inX(R(e))) hard.push(R(e)); });
  document.querySelectorAll('#center .ficon').forEach((e) => { const q = R(e); if (q.width && inX(q)) soft.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom, w: 6 }); });   // Y3d：顔と名前は伏せた牌の6倍避ける（iPhone Air では札が必ず顔に掛かっていた）
  document.querySelectorAll('.edge.hout .ehand .cell.bk').forEach((e) => { const q = R(e); if (q.width && inX(q)) soft.push(q); });   // Y2：卓の外に立てた相手の手牌（伏せ）
  // 抜き牌の列：次に抜く1枚の場所も（左の席は列の下から上へ、右の席は上から下へ伸びる）
  const pc = $(pos === 'right' ? 'pullR' : 'pullL');
  if (pc && pc.offsetWidth && !pc.querySelector('.pxc')) {   // 8枠が固定の時は、枠の牌（抜いていない枠も）が上の牌の一覧に入っているので足さない
    const q = R(pc), ts = [...pc.querySelectorAll('.t')].map(R), h = ts.length ? ts[0].height : q.width * .75;
    if (pos === 'right') { const y = ts.length ? Math.max(...ts.map((x) => x.bottom)) : q.top; hard.push({ left: q.left, right: q.right, top: q.top, bottom: y + h + 1 }); }
    else { const y = ts.length ? Math.min(...ts.map((x) => x.top)) : q.bottom; hard.push({ left: q.left, right: q.right, top: y - h - 1, bottom: q.bottom }); }
  }
  // 同じ側の知らせ（1.15 倍の大きさ）には、セリフを重ねない
  const c = talk && tb.querySelector('.callout.' + pos);
  if (c && !c.hidden) { const L = t.left + c.offsetLeft, T = t.top + c.offsetTop, W = c.offsetWidth, H = c.offsetHeight; hard.push({ left: L - W * .075, right: L + W * 1.075, top: T - H * .075, bottom: T + H * 1.075 }); }
  const o = { x0, x1, y0, y1, hard, soft, k: talk ? 1 : 1.15 };
  const best = (W, H, yP) => spotFind(W, H, Object.assign(o, { yP, xP: newSeat() ? (pos === 'right' ? r.right + 3 : r.left - 3 - W) : pos === 'right' ? x1 - W : x0 }));
  const put = (p) => spotPut(b, p, t);
  if (!talk) {
    const yP = t.top + b.offsetTop;   // CSS の高さ（顔の高さのあたり）
    b.hidden = false;
    const kao = newSeat() ? [...document.querySelectorAll('#center .ficon')].map(R).filter((q) => q.width && inX(q)) : [];
    for (const [mini, yoke] of kao.length ? [[false, 1], [true, 1], [false, 0], [true, 0]] : [[false, 0], [true, 0]]) {   // 新しい並び：まず顔に掛からない所を（小さい札でも）探し、無い時だけ今までの決め方
      b.classList.toggle('mini', mini); o.hard = yoke ? hard.concat(kao) : hard;
      const f = best(b.offsetWidth, b.offsetHeight, yP);
      if (f) { put(f.p); return; }
    }
    // 小さい札でも入らない（568x320 で、相手の鳴きが3つ（2列）と抜き牌があるときなど）：札は出さない。
    //   リーチは場の箱の顔の下の札（.frc）と顔の光で、鳴き・抜きは牌の列で分かる
    b.hidden = true;
    return;
  }
  const full = b.dataset.say || b.textContent, short = sayShort(full);
  b.hidden = false; b.style.overflowWrap = 'normal';   // 1文節が入らない幅は使わない（語の途中で折らない）
  // 1.07：守る単位（span.nw）が字の幅（左右の余白を除いた幅）より広い幅も使わない。
  //   前は scrollWidth と clientWidth だけで比べていて、はみ出しが余白（左右 10px）の中に収まる間は見逃し、
  //   1024×768 で「ツモー！」（52px）を字の幅 41px の吹き出しに入れて、「！」が箱の外に出ていた
  //   箱の外へのはみ出しも、整数の scrollWidth に 1px の許しを付けた比べでは 1〜2px を見逃すので、小数で測る（spillX。役の名前と同じ。許しは検査と同じ 1px）
  const csb = getComputedStyle(b), padX = (parseFloat(csb.paddingLeft) || 0) + (parseFloat(csb.paddingRight) || 0);
  const unitW = () => Math.max(0, ...[...b.querySelectorAll('.nw')].map((n) => n.offsetWidth));
  for (const s of short && short !== full ? [full, short] : [full]) {
    setText(b, sayText(s));
    let g = null;
    for (let mw = Math.floor(x1 - x0); mw >= 48;) {   // 幅を狭めながら（行が増えて背が高くなる）、いちばん点数のよい幅と所
      b.style.maxWidth = mw + 'px';
      if (spillX(b) > 1 || unitW() > b.clientWidth - padX + .5) break;
      const W = b.offsetWidth, H = b.offsetHeight, f = best(W, H, r.bottom - 4 - H);
      if (f && (!g || f.sc < g.sc)) g = { p: f.p, sc: f.sc, mw };
      mw = Math.min(mw, W) - 12;
    }
    if (g) { b.style.maxWidth = g.mw + 'px'; put(g.p); return; }
  }
  b.hidden = true;   // どこにも入らない：セリフは出さない（知らせとリーチの札だけ）
}
// 1.06：知らせは、その出来事を卓に描く前（announce のあとに draw）に出すので、描いたあとの卓で置き直す。
//   出ている間に卓を描き直したとき（相手が鳴いて列が広がった・抜いた牌が増えたなど）も置き直す（同じ卓なら同じ所に置く）
let outQ = 0;
function outSoon() {
  if (outQ || !document.querySelector('#table > .callout, #table > .bubble, #table > .enh')) return;
  outQ = requestAnimationFrame(() => { outQ = 0; reOut(); });
}
// 1.06（4回目の確かめ）：知らせ・セリフが出ている間に向きや大きさが変わったら、書き込んだ位置を消して置き直す（縦にすると画面の外や卓の真ん中に出ていた）
function reOut() {
  const tb = $('table');
  if (!tb) return;
  const xs = [...tb.querySelectorAll(':scope > .callout, :scope > .bubble')];
  xs.forEach((x) => {
    x.style.left = ''; x.style.right = ''; x.style.top = ''; x.style.maxWidth = ''; x.style.margin = ''; x.style.overflowWrap = ''; x.style.width = ''; x.style.boxSizing = '';
    x.classList.remove('mini'); x.hidden = false;
    if (x.classList.contains('bubble')) { x.hidden = false; if (x.dataset.say) setText(x, sayText(x.dataset.say)); }   // 短くした・隠したセリフは元に戻してから置き直す
    // 横の席のオープンリーチの知らせは、横向きでは2行（縦で出た1行のままだと、余白に入らず河に重なる）
    if (x.classList.contains('callout') && !x.classList.contains('bottom') && /^オープン\n?リーチ$/.test(x.textContent)) setText(x, isLand() ? 'オープン\nリーチ' : 'オープンリーチ');
  });
  if (window.EN) EN.oku();   // 縦に回した時は、大きい顔をしまう
  if (!newLand()) { xs.forEach((x) => { if (x.classList.contains('bottom') && x.classList.contains('ichi')) meIchi(x); }); return; }
  xs.sort((a, b) => a.classList.contains('bubble') - b.classList.contains('bubble')).forEach((x) => {   // 知らせが先（セリフは知らせを避けて置く）
    const pos = ['right', 'left', 'bottom'].find((q) => x.classList.contains(q));
    if (pos === 'bottom') meOut(x); else if (pos && !x.classList.contains('seki')) sideOut(x, pos);
  });
}
// 1.06（4a）横向き：自分の知らせは、左下の枠の「ドラ表示・ロビー」の段より下に出す（重なると、出ている間ドラが読めない）。
// 1.06：電話の横向きでは、ドラ表示の段と下のボタン（おまかせ・戻す）の段の間に札が入らず、ボタンの字を 0.8〜1.3秒隠していた
//   （押すのは妨げないが、何のボタンか読めない）。左下の枠と、その左・下の空いた所（卓の外の余白・手牌の左）から、ボタン・ドラ表示・ロビー・帯・
//   手牌・自分の抜き牌と鳴いた牌にかからない所を探して置く（1.15 倍の大きさで調べる）。入らなければ小さい札（.mini）に。
//   それでも入らなければ札は出さず、抜き・ポン・カンは手牌の右の列（抜いた牌・鳴いた牌）を短く光らせる（.meflash）。
//   リーチは自分で押した宣言で、場の箱のリーチ棒と横にした宣言牌で分かるので、何も足さない（568x320 の「リーチ」だけがこれ）
// 小さい横・縦の画面の、自分の掛け声の絵：場の箱と手牌の間の、牌・ボタン・ドラ表示にかからない所に。小さい絵、文字だけ、小さい文字の順に試し、どれも入らなければ、文字だけを前の場所に
function meIchi(c) {
  const R = vRect, a = R(document.querySelector('.app')), cb = R($('center')), hr = R($('handrow')), hard = [];
  document.querySelectorAll('.app .t, .app button, .app .ibox, .app .lbl').forEach((e) => { if (e.offsetWidth) hard.push(R(e)); });
  c.style.left = c.style.top = c.style.right = c.style.margin = '';
  const kata = (k) => { ['s', 'ji', 'mini'].forEach((x) => c.classList.toggle(x, x === k)); c.style.width = ''; };
  for (const k of ['', 's', 'ji', 'mini']) {
    kata(k);
    const W = c.offsetWidth, H = c.offsetHeight, f = spotFind(W, H, { x0: a.left + 4, x1: a.right - 4, y0: cb.bottom, y1: hr.top - 2, hard, xP: (cb.left + cb.right - W) / 2, yP: (cb.bottom + hr.top - H) / 2 });
    if (f) { spotPut(c, f.p, R($('table'))); return; }
  }
  kata('ji');
}
function meOut(c) {
  if (!newLand()) { if (c.classList.contains('ichi')) meIchi(c); return; }
  // T6d：対局中は左下の枠に説明の箱が入るので、札は右下の枠（宣言のボタンの上）に置く
  const inR = !!document.querySelector('#bandL > .ibox'), band = $(inR ? 'bandR' : 'bandL'), top = band && band.querySelector('.bl1'), act = $(inR ? 'actr' : 'actl'), app = document.querySelector('.app');
  if (!band || !app || (!inR && !top)) return;
  const R = vRect, t = R($('table')), bd = R(band), a = R(app), cs = getComputedStyle(app);
  const x0 = inR ? bd.left : a.left + (parseFloat(cs.paddingLeft) || 0) + 4, x1 = inR ? a.right - (parseFloat(cs.paddingRight) || 0) - 4 : bd.right, y0 = bd.top, y1 = Math.min(a.bottom, vH()) - 2;
  const hard = [];
  band.querySelectorAll('button, .t, .lbl, .rvstrip, .ibox').forEach((e) => { if (e.offsetWidth) hard.push(R(e)); });
  document.querySelectorAll('#handrow .t, #handrow button, #riverL .t, #riverM .t, #center' + (newSeat() ? ', #mypull .t, #riverR .t, #center .ficon' : '')).forEach((e) => { if (e.offsetWidth) hard.push(R(e)); });
  // 決まった所：左下の枠の真ん中、ドラ表示の段とボタンの段の間
  const ya = top ? R(top).bottom : bd.top, yb = act && act.offsetHeight ? R(act).top : bd.bottom;
  c.hidden = false;
  const dan = c.classList.contains('ichi') ? ['', 's', 'ji', 'mini'] : ['', 'mini'], kata = (k) => ['s', 'ji', 'mini'].forEach((x) => c.classList.toggle(x, x === k));   // 掛け声の絵は、小さい絵、文字だけの順にも試す
  for (const k of dan) {
    kata(k);
    const W = c.offsetWidth, H = c.offsetHeight;
    const f = spotFind(W, H, { x0, x1, y0, y1, hard, k: 1.15, xP: (bd.left + bd.right) / 2 - W / 2, yP: (ya + yb) / 2 - H / 2 });
    if (f) { spotPut(c, f.p, t); return; }
  }
  // 左下の枠に入らない（小さい画面）：自分の河の横、手牌の上のあいた所（牌・ボタン・ほかの知らせにかからない所）
  const cb = $('center') && R($('center')), hr = $('handrow') && R($('handrow')), br = $('bandR') && R($('bandR'));
  if (cb && hr) {
    const hard2 = hard.slice();
    document.querySelectorAll('#table .t, #bandR button, .aband .ibox, .callout:not(.bottom)').forEach((e) => { if (e.offsetWidth && !e.hidden) hard2.push(R(e)); });
    for (const k of dan) {
      kata(k);
      const W = c.offsetWidth, H = c.offsetHeight;
      const f = spotFind(W, H, { x0: inR ? R($('bandL')).left : x0, x1: br ? br.right : a.right - 4, y0: cb.bottom, y1: hr.top - 2, hard: hard2, k: 1.15, xP: bd.right, yP: (cb.bottom + hr.top) / 2 - H / 2 });
      if (f) { spotPut(c, f.p, t); return; }
    }
  }
  // 札の入る所がない：札は出さず、手牌の右の列（抜いた牌・鳴いた牌）を短く光らせる
  c.hidden = true;
  const g = !c.classList.contains('riichi') && document.querySelector('#handrow .rgt');
  if (g && !c.dataset.flashed) { c.dataset.flashed = '1'; g.classList.remove('meflash'); void g.offsetWidth; g.classList.add('meflash'); setTimeout(() => g.classList.remove('meflash'), 900); }   // 置き直しのたびには光らせない
}
// 受付でレイを押した時：いつもの紹介の上に、挨拶を出して読む（卓の中から開いた時は、席の案内になるので出さない）。もう一度押せば聞き直せる
const REI_AISATSU = 'いらっしゃい。今日は、ゆっくりだね。……席、空いてるよ。';
function reiHanasu() {
  openProfile(1);
  const p = el('p', 'reiai', `「${REI_AISATSU}」`), yomu = () => { if (window.OTO_ON && OTO.mio) OTO.mio(REI_AISATSU, p); };
  p.setAttribute('role', 'button'); p.setAttribute('aria-label', `挨拶をもう一度聞く。${REI_AISATSU}`);
  p.addEventListener('click', yomu);
  $('profbody').insertBefore(p, $('profbody').children[1]);
  yomu();
}
function openProfile(r) {
  const c = typeof r === 'object' ? r : CHARS[r], b = $('profbody');
  b.replaceChildren();
  b.style.setProperty('--c', c.color);
  b.appendChild(el('h2', '', `${c.name}（${c.kana}）`));
  b.appendChild(el('p', 'small', c.guideLines ? '解説役です（卓には座りません）。解析の依頼の返事を話します' : `${c.seat}に座っています`));
  const box = el('div', 'prof');
  const a = el('div', 'art');
  const pim = charaImg(c, '');
  if (pim) a.style.setProperty('--ar', (pim.w / pim.h).toFixed(4));
  a.innerHTML = charaSvgOf(c, false);
  box.appendChild(a);
  const dl = el('dl');
  c.profile.forEach(([k, v]) => { dl.appendChild(el('dt', '', k)); dl.appendChild(el('dd', '', v)); });
  box.appendChild(dl);
  b.appendChild(box);
  const ul = el('ul', 'lines');
  (c.guideLines || [['リーチ', c.lines.riichi], ['ロン', c.lines.ron], ['ツモ', c.lines.tsumo]]).filter(([k, v]) => k !== v).forEach(([k, v]) => ul.appendChild(el('li', '', `${k}：「${v}」`)));
  if (ul.children.length) b.append(el('h3', '', 'セリフ'), ul);
  $('prof').classList.add('on');
  $('prof').scrollTop = 0;
}
function drawCharBtns() {
  const box = $('charbtns');
  if (!box || box.childElementCount) return;
  [1, 2].forEach((r) => {
    const c = CHARS[r], b = el('button', 'charbtn');
    b.type = 'button';
    b.style.setProperty('--c', c.color);
    const fc = el('span', 'fc');
    fc.innerHTML = charaSvg(r, true);
    b.appendChild(fc);
    const lb = el('span', 'cbl');
    lb.appendChild(el('b', '', c.short));
    lb.appendChild(el('small', '', c.seat));
    b.appendChild(lb);
    b.addEventListener('click', () => openProfile(r));
    box.appendChild(b);
  });
  if (typeof GUIDE !== 'undefined') {
    const b = el('button', 'charbtn');
    b.type = 'button';
    b.style.setProperty('--c', GUIDE.color);
    const fc = el('span', 'fc');
    fc.innerHTML = charaSvgOf(GUIDE, true);
    b.appendChild(fc);
    const lb = el('span', 'cbl');
    lb.appendChild(el('b', '', GUIDE.short));
    lb.appendChild(el('small', '', '解説'));
    b.appendChild(lb);
    b.addEventListener('click', () => openProfile(GUIDE));
    box.appendChild(b);
  }
}

// ---- 振り返り（bot との比較） ----
// 局が終わったあと、または控えに残っている局で、bot と違う選択の場面を1つずつ出し、その手の損得を打ち比べで見積もる。
// 損得＝あなたに見えない牌（相手の伏せた手・山・嶺上・裏ドラ表示牌）を配り直した世界で、あなたの手と bot の手を EV_N 回ずつ最後まで打った差の平均（K のあとは bot が打つ）。
//   配り直す相手の手は、実際の対局の手と同じくらいの形・ドラ・待ちになるように作る（エンジンの redeal.h、12/12〜。前は相手の手を実際のまま使っていて、結果論が混ざっていた）
const EV_N = 200, EV_CHUNK = 20;
let rv = null;                 // 振り返り中の情報（なければ null）
let curStart = { d: 0, h: 0, k: 0, pol: [23, 23, 23], mn: 0 };   // いまの局の始まり（振り返りから戻るとき、いまの局を作り直すのに使う）
let handSig = '', handChangedAt = 0, hairiSig = null, hairiAt = 0;   // hairiSig＝卓に入って初めて見えた手牌。この並びの間は、守りの間でも選ぶ押しだけ通し、切る押しはそこから数え直す（hairiAt。黙って捨てると、効かない釦に見える）
let nextDrawn = -1;
let myDrawn = -1;               // 1手ずつ見せている途中の、自分のツモ牌（drawnNow を参照）
function diffIdx(decs, sugs, kinds) {
  const out = [];
  (decs || []).forEach((c, j) => { if (!tezCode(c) && sugs && sugs[j] !== undefined && !(sugs[j] < 0) && !sameChoice(c, sugs[j], kinds ? kinds[j] : 1)) out.push(j); });
  return out;
}
// bot と違う選択のうち「切り順だけの違い」（差の小さい切り順は、違いに数えない）：
//   打牌どうしで、切ったあとのシャンテン数が同じ・受け入れの差が1枚以内・危なさの差が10‰以内（リーチ者も鳴きの脅威もなければ見ない）、
//   どちらもドラ・色5でないもの。リーチの宣言・鳴き・槓・抜きの違いは、いつも数える。エンジンに読み込んでいる局の決定 K を調べる
function trivialOf(list, decs, sugs, kinds, doraInd, sh) {   // sh＝別スレッドで調べた形 { K: 9つの数 }（無ければ表のエンジンに聞く）
  if (!sh && (!ex || !ex.api_shape)) return [];
  const dk = new Set((doraInd || []).map((t) => doraNext(tileKind(t))));
  const valuable = (t) => /5g$|5r$/.test(tileName(t)) || dk.has(tileKind(t));
  const out = [];
  for (const K of list) {
    const a = decs[K], b = sugs[K];
    if ((kinds ? kinds[K] : 1) !== 1 || !(a >= 0 && a < 1000) || !(b >= 0 && b < 1000)) continue;
    if (valuable(a) || valuable(b)) continue;
    const o = sh ? sh[K] || [0] : new Int32Array(ex.memory.buffer, ex.api_shape(K, a, b), 9);
    if (!o[0]) continue;
    const threat = o[7] + o[8] > 0;
    if (o[1] === o[3] && Math.abs(o[2] - o[4]) <= 1 && (!threat || Math.abs(o[5] - o[6]) <= 10)) out.push(K);
  }
  return out;
}
// いまの局（終わったあと）の、切り順だけの違い。局と決定の数で控えておく
let TRIV = { hand: -1, n: -1, list: [] };
function trivLive() {
  if (TRIV.hand === G.handNo && TRIV.n === G.decs.length) return TRIV.list;
  const list = diffIdx(G.decs, G.sugs, G.kinds);
  TRIV = { hand: G.handNo, n: G.decs.length, list: trivialOf(list, G.decs, G.sugs, G.kinds, S ? S.dora : []) };
  return TRIV.list;
}
const realDiffLive = () => { const t = trivLive(); return diffIdx(G.decs, G.sugs, G.kinds).filter((k) => !t.includes(k)); };
const realDiffRec = (h) => { const z = ima(h); return diffIdx(z.decs, z.sugs, z.kd).filter((k) => !(z.tv || []).includes(k)); };
function putDecs(decs) { if (decs.length) new Int32Array(ex.memory.buffer, ex.api_decs(), decs.length).set(decs); }
function whenOf(t) {
  const d = new Date(t);
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function loadPast(rec) {
  for (let i = 0; i < 3; i++) if (!ex.api_set_policy(i, rec.pol[i])) throw new Error('この版に無い打ち方');   // 新しい版の記録（知らない番号だと、前の型のまま黙って進む）
  heroPolNow = rec.pol[rec.hs];
  ex.api_set_manual_north((rec.mn | 0) & 3);
  ex.api_set_open3_compat(!rec.e || rec.e <= 'c11e' ? 1 : 0);   // c11e までの版は、3件目のオープンリーチを通していた
  ex.api_hand_start(rec.seed[0] >>> 0, rec.seed[1] >>> 0, rec.d, rec.h, rec.k, rec.hs);
}
// 打ち終えた局のエンジンの状態 a から、記録の版 e の決まりでの3人の収支を出す。c13b5 までは、表示牌・裏表示牌（裏はリーチの人だけ）の紫の夏に紫の祝儀が付かないので、その4枚ずつを引く
// 別スレッド（KKW_SRC）にも字のまま渡すので、外の名前は使わない（T＝状態の並び）。版の名前は字の順で比べる
function maeDelta(a, e, T) {
  const v = [0, 1, 2].map((i) => a[T.DELTA + i]);
  if (e && e >= 'c13b6') return v;
  for (let w = 0; w < a[T.NWIN]; w++) {
    if (!a[T.DECL + w * T.D_SIZE + T.PURPLE]) continue;   // 流し役満と手詰まりには、今の決まりでも色の祝儀が付かない
    const q = T.WIN + w * T.W_SIZE, who = a[q], from = a[T.DECL + w * T.D_SIZE + T.FROM];
    for (let i = 0; i < a[T.NIND]; i++) for (const t of a[q + 8] ? [a[T.DORA + i], a[T.URA + i]] : [a[T.DORA + i]]) {
      if (t === T.NATSU3) for (let o = 0; o < 3; o++) if (o !== who && (from < 0 || o === from)) { v[who] -= 4; v[o] += 4; }
    }
  }
  return v;
}
const MAE_T = Object.assign({}, ST, { FROM: D.FROM, PURPLE: D.PURPLE, NATSU3: [...Array(140).keys()].find((t) => tileKind(t) === 28 && (t & 3) === 3) });
// 1.06.10（開発版の守りの写し）：記録の局を、いまのエンジンで記録どおりに打ち直せるか。古い版の記録は、相手の打ち方が変わっていて、途中から違う局になる事がある。
//   ・通らない決定が無く、余分な決定も無い（この版のエンジンは読んだ数を返さないので、最後の決定の1つ手前でまだ終わっていない事で確かめる）
//   ・終わった局（収支あり）：局が終わり、3人の収支が記録と同じ。途中の記録（収支なし。相談の場面）：打ちかけの場面で止まる
//   ・K を渡した時：その場面（K 番目の決定）が記録の中にある
// 呼んだ後のエンジンは記録の局のまま。呼び手が loadPast か restoreLive で決め直す
function replayOk(rec, K) {
  try {
    const decs = Array.isArray(rec.decs) ? rec.decs : [], n = decs.length, fin = Array.isArray(rec.delta) && rec.delta.length === 3;
    if (n > 600) return false;   // エンジンの決定の列の長さ（MAX_DECS）。越えて書くと、エンジンの中を壊す
    loadPast(rec);
    putDecs(decs);
    if (n && ex.api_set_ndecs(n - 1) <= 0) return false;
    if (ex.api_set_ndecs(n) < 0) return false;
    const st = readState();
    const dl = fin ? maeDelta(new Int32Array(ex.memory.buffer, ex.api_state(), ST.SIZE), rec.e, MAE_T) : null;
    if (fin ? st.status !== 0 || [0, 1, 2].some((i) => dl[i] !== rec.delta[i]) : !(st.status >= 1 && st.status <= 4)) return false;
    if (fin && Number.isInteger(rec.fp) && rec.fp !== handFp()) return false;   // 収支は同じでも、途中が違う
    return K === undefined || (Number.isInteger(K) && K >= 0 && (K < n || (K === n && !fin)));
  } catch (e) { return false; }
}
// 終わった局の場面の指紋：3人の手牌・鳴き・抜き牌・捨て牌（切った順と、ツモ切り・リーチの印）・ドラ表示から作る1つの数。局の記録に入れる。
// 後でエンジンの版が変わって、収支は同じでも途中の手が違う局になった時に、打ち直しの後の指紋が合わないので分かる
function handFp(b) {   // b＝別スレッドから受け取った状態（無ければ表のエンジン）
  const a = b || new Int32Array(ex.memory.buffer, ex.api_state(), ST.SIZE);
  let h = 2166136261;
  const mix = (x) => { h ^= x & 0xffff; h = Math.imul(h, 16777619); };
  for (let i = 0; i < 3; i++) for (let j = 1; j < 135; j++) mix(a[ST.PLAYER + i * ST.PL_SIZE + j]);
  for (let j = ST.DORA - 1; j < ST.URA; j++) mix(a[j]);
  return h >>> 0;
}
// 指紋の無い古い版（c11x まで）の記録：収支が合っても、途中の相手の手が違う事がある（合成の記録で 221局中19局。c11y は 40局中0局）
const loosePast = (rec) => !!rec && !Number.isInteger(rec.fp) && (!rec.e || rec.e < 'c11y');
const pastLabel = (rec, t) => { const w = whenOf(t || rec.t); return `${w ? w + 'の' : ''}${rec.n}局目${loosePast(rec) ? '・古い版' : ''}`; };
const LOOSE = '古い版の記録です。途中の相手の手が、実際と違っている事があります';
const NO_REPLAY = 'この局は、いまの版では記録と同じに打ち直せないので、開けません（記録は残っています）';
function restoreLive() {
  ex.api_set_open3_compat(0);
  for (let i = 0; i < 3; i++) ex.api_set_policy(i, curStart.pol[i]);
  heroPolNow = curStart.pol[G.human];
  ex.api_set_manual_north(curStart.mn);
  ex.api_hand_start(G.seed[0], G.seed[1], curStart.d, curStart.h, curStart.k, G.human);
  if (G.decs.length) { putDecs(G.decs); ex.api_set_ndecs(G.decs.length); }
  S = readState();
  sel = -1; mode = null;
  draw();
}
// 演出の最中に「開く」を押した時：断らずに待ち、終わったら開く。待つ間に別の所を押した・局が進んだ・ロビーへ戻った時は、開かずにやめる
let waitOpen = null;
const WAIT_OPEN = '演出が終わったら開きます';
function openLater(go) {
  openLaterStop();
  const at = () => `${G.sid}:${G.handNo}:${G.decs.length}`, key = at(), lobby = $('lobby').classList.contains('on');
  const tick = () => {
    if (at() !== key || (!lobby && $('lobby').classList.contains('on'))) { openLaterStop(); return; }
    if (playing || ending) return;
    openLaterStop();
    go();
  };
  waitOpen = setInterval(tick, 50);
  flash(WAIT_OPEN, 60000);
}
function openLaterStop() {
  if (waitOpen === null) return;
  clearInterval(waitOpen); waitOpen = null;
  if ($('flash').textContent === WAIT_OPEN) $('flash').classList.remove('on');
}
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, openLaterStop, true));
function openReview(src, rec, all, again) {   // again：待った後にやり直す物（開いた後に場面まで進む時など）
  if (playing || ending) { openLater(again || (() => openReview(src, rec, all))); return; }
  if (src === 'past' && typeof naIma === 'function') naKyoku(rec);   // 前の答えの局は、開く前に今のミオに聞き直す
  const r = src === 'live'
    ? { src, decs: G.decs.slice(), sugs: G.sugs.slice(), kinds: G.kinds.slice(), hs: G.human, label: `${G.handNo}局目` }
    : { src, rec, decs: (rec.decs || []).slice(), sugs: (ima(rec).sugs || []).slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: pastLabel(rec) };
  if (src === 'past' && !replayOk(rec)) { restoreLive(); flash(NO_REPLAY, 5000); return; }
  const diffs = src === 'live' ? realDiffLive() : realDiffRec(rec);
  r.diff = new Set(diffs);
  r.menu = $('menu').classList.contains('on');   // 成績などの画面から開いた時は、おわると同じ画面へ戻る
  // all：全部の手（打牌と鳴くかどうか）を1手ずつ見る（前の局の手も、後から質問できる）
  r.all = !!all;
  const adv = (src === 'live' ? G.adv : rec.adv) || [], autoAt = (i) => adv[i] > 0 && !!(adv[i] & 8);   // 切り替えに従った自動の答え（北抜きなど）は、bot と違う時だけ出す
  r.list = all ? r.kinds.map((k, i) => (k >= 1 && k <= 4 && (!autoAt(i) || r.diff.has(i)) ? i : -1)).filter((i) => i >= 0 && r.decs[i] !== undefined) : diffs;
  if (!r.list.length) { if (src === 'past') restoreLive(); flash(all ? 'この局には、見られる手がありません' : 'この局は、ミオと違う選択がありません（切り順だけの違いは数えていません）'); return; }
  const kept = evKeep(r);   // 途中まで数えた分。この画面を開いている間は、続きから
  r.ev = kept.ev;
  r.pos = all && diffs.length ? Math.max(0, r.list.indexOf(diffs[0])) : 0;
  r.seed = kept.seed;
  closeSheet();
  $('menu').classList.remove('on');
  rv = r; rvAt = performance.now(); gyoMita = null;
  document.body.classList.add('review');
  if (src === 'past') { loadPast(rec); if (loosePast(rec)) flash(LOOSE, 5000); }
  reviewShow(r.pos);
  evRun(r);
}
// 見直しの「おわる」：隣の釦とのすき間を押した指は、端末が近い釦へ寄せて「おわる」になる事がある。押し始めた所が釦の外で、隣の釦のすぐ近くなら、終わらない
let osiMoto = null;
document.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; osiMoto = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, t: e.timeStamp }; }, { capture: true, passive: true });
function sukima(e) {
  const m = osiMoto, b = e.currentTarget, soto = (x) => { const r = x.getBoundingClientRect(); return Math.hypot(Math.max(r.left - m.x, 0, m.x - r.right), Math.max(r.top - m.y, 0, m.y - r.bottom)); };
  osiMoto = null; if (!m || !e.detail || e.timeStamp - m.t > 3000 || !soto(b)) return false;
  return [...document.querySelectorAll('#actl > .act, #actr > .act')].some((x) => x !== b && x.offsetWidth && soto(x) < 12);
}
const owaruBtn = (na) => btn(na, 'pass', (e) => { if (!sukima(e)) reviewClose(true); });
function reviewShow(pos) {
  if (!rv || pos < 0 || pos >= rv.list.length) return;
  rv.pos = pos;
  const K = rv.list[pos];
  putDecs(rv.decs);
  ex.api_set_ndecs(K);
  S = readState();
  const mc = rv.decs[K], bc = rv.sugs[K];
  rv.mineT = S.status === 1 && mc < 3000 ? mc % 1000 : -1;
  rv.botT = S.status === 1 && bc >= 0 && bc < 3000 && !tezBa(rv.decs[K], rv.kinds[K] || 1) ? bc % 1000 : -1;   // 手詰まりの場面は比べないので、印も出さない
  rv.turn = S.players[rv.hs].river.length + (S.status === 1 || S.status === 4 || (S.status === 3 && S.pfrom < 0) ? 1 : 0);
  sel = -1; mode = null;
  draw();
  $('info').scrollTop = 0;   // 前の手の説明の途中から始めない
}
function reviewClose(toResult) {
  if (!rv) return;
  const src = rv.src, moto = rv.moto || [], menu = rv.menu, mita = gyoMita && gyoMita.id === gyoId(rv.rec) ? gyoMita : null;
  rv.stop = true;
  kaiClose();
  rv = null;
  document.body.classList.remove('review', 'drill');
  if (src === 'past') { restoreLive(); if (menu) { openMenu(); if (mita) gyoModoru(mita); } moto.forEach((id) => $(id).classList.add('on')); return; }
  putDecs(G.decs);
  ex.api_set_ndecs(G.decs.length);
  S = readState();
  draw();
  if (toResult && S.status === 0) showResult();
}
// 速報：400回までの打ち比べ（局の後の計算と、何切る）では、枚数も損得も言わない。損かもしれない手に「怪しい手」の印を付けるだけ。枚数を言うのは、振り返りの解説（800回から）だけ
const evStat = (e) => { const m = e.sd / e.n; return { m, se: e.n > 1 ? Math.sqrt(Math.max(0, e.sq / e.n - m * m) / (e.n - 1)) : 99 }; };
const evAyashii = (v) => v.m <= -AUTO_MIN && -v.m >= AUTO_Z * v.se;
const evMark = (e) => (e && e.done && e.n ? evAyashii(evStat(e)) : null);   // まだなら null
// 質問と相談は、返事を書く役が決まるまで出さない（前に送った物と返事は、今までどおり読める）
const ASK_ON = false;
// 打ち直しの相手（開発版と同じ決まり）：相手に学習モデルの型がいて、残りも学習モデルか v26 の局は、比べる場面の後だけ、相手2人に v26 を打たせる（枚数の答えはほぼ同じで、計算が約2.4倍速い。場面までは、打った時の相手のまま再現する）。
//   それ以外の局は、打った時の型のまま（−1）。記録に残す枚数には、打ち直した型の印を付ける
const EV_L7 = [140, 141, 143, 146, 147];
const evPolOf = (pol, human) => { const o = (pol || []).filter((x, i) => i !== human); return o.some((x) => EV_L7.includes(x)) && o.every((x) => x === 26 || EV_L7.includes(x)) ? 26 : -1; };
// 打ち直しの続きの自分の席：ミオの選択は147番（ザンは143番）でも、続きは23番に打たせる。計算の速さが前と同じで、差の向きも同じ（差は小さめに出る）。
//   続きも147番にすると PC で約1.9倍かかる。替える時は、記録の枚数（ae・解説の結論）に印を足して、前の数字と混ぜない事
//   決定に「進む」（9999＝エンジンに任せた手）がある局は、場面を同じに作り直すため、打った時の型のまま
const EV_SEAT = 23;
const evSeatPol = (pol, hs, decs) => pol.map((x, i) => (i === hs && EV_L7.includes(x) && !(decs || []).includes(9999) ? EV_SEAT : x));
// 表のエンジンで打ち直す間だけ、自分の席を替えて、終わったら戻す
function evSeatRun(pol, hs, decs, f) {
  const p = evSeatPol(pol, hs, decs)[hs];
  if (p === pol[hs]) return f();
  ex.api_set_policy(hs, p);
  try { return f(); } finally { ex.api_set_policy(hs, pol[hs]); }
}
// 打ち比べを1かたまり回して、6つの数と、内わけの48個を返す。エンジンが止まったら、開いている局を打ち直して戻し、このかたまりは数えない
function evOne(K, a, b, seed) {
  const past = rv && rv.src === 'past' ? rv.rec : null;
  ex.api_set_evpol(past ? evPolOf(past.pol, past.hs | 0) : evPolOf(curStart.pol, G.human));
  const o = engTry(() => Array.from(new Int32Array(ex.memory.buffer, evSeatRun(past ? past.pol : curStart.pol, past ? past.hs | 0 : G.human, past ? past.decs : G.decs, () => ex.api_evcmp(K, a, b, EV_CHUNK, seed)), 6)).concat(Array.from(new Int32Array(ex.memory.buffer, ex.api_evdet() + 16, 48))));
  if (o) return o;
  if (rv && rv.src === 'past') { loadPast(rv.rec); reviewShow(rv.pos); } else if (rv) { restoreLive(); reviewShow(rv.pos); } else restoreLive();
  return new Array(54).fill(0);
}
// 振り返り・何切るの打ち比べ：別スレッドで回し、使えない時は表で回す（v26 の相手だと1かたまりが長く、表で回すと押しても動かない間ができる）。
// body には「1かたまり回して6つの数を返す関数」を渡す。画面を閉じた時は null を返すので、body はそこでやめる
async function evSession(r, body, win) {   // win：アガり方（出アガリ・ツモ）と打点の表も要る時（解説の決め手）
  const live = r.src !== 'past', rec = r.rec;
  const st = live ? evwLiveSt() : { seed: [rec.seed[0] >>> 0, rec.seed[1] >>> 0], pol: evSeatPol(rec.pol.slice(0, 3), rec.hs | 0, r.decs), mn: (rec.mn | 0) & 3, d: rec.d, h: rec.h, k: rec.k, human: rec.hs | 0, ep: evPolOf(rec.pol, rec.hs | 0), c3: !rec.e || rec.e <= 'c11e' ? 1 : 0, open: 1 };
  const ake = () => evwOpen(r.decs.filter((x) => x !== undefined), st);
  let wk = await ake();
  // 「詳しく調べる」を待っている間は、別スレッドを閉じて譲る（エンジンを2つ重ねない）
  const yuzuru = async () => {
    if (typeof sbSaki !== 'function' || !sbSaki()) return;
    const h = !!wk; if (wk) { wk.close(); wk = null; }
    while (sbSaki() && !r.stop && rv === r) await sleep(120);
    if (h && !r.stop && rv === r) wk = await ake();
  };
  const one = async (K, a, b, seed) => {
    await yuzuru();
    if (r.stop || rv !== r) return null;
    if (wk) {
      try { const q = await wk.ask({ t: 'ev', a: [K, a, b, EV_CHUNK, seed], w: win ? 1 : 0 }), o = q.o; if (win) o.win = q.w; return r.stop || rv !== r ? null : o; }
      catch (e) { wk.close(); wk = null; evwFail('途中で止まった', e); if (r.stop || rv !== r) return null; }
    }
    const o = evOne(K, a, b, seed);
    if (win && o[0]) o.win = evWin();
    await sleep(0);
    return r.stop || rv !== r ? null : o;
  };
  one.yuzuru = yuzuru;
  try { await body(one); } finally { if (wk) wk.close(); }
}
// 振り返りの解析：いつ止めて、どう言うかは kaisetsu.js（800・2000・4000回の3回だけ見て、決まれば終わり）
async function evRun(r) { kaiSort(r); klNg(r); await evSession(r, (one) => evRunAll(r, one), true); }
// ---- 解説の画面（kaisetsu.js）が使う部品 ----
const engDown = false, engLog = (o) => console.error('kaisetsu', o);
const hk3 = (h) => `${h.sid}|${h.n}|${Array.isArray(h.seed) ? h.seed.join(',') : ''}`;
const evPolRec = (rec) => evPolOf(rec && rec.pol, rec ? rec.hs : -1);
// 一覧の場面を裏で解析する仕組みは、公開版では使わない（場面を出さないので、何も動かない）
const viewHands = () => ARCH.hands, lookScenes = () => [], BG = { loop: false }, BGW_SRC = '';
function restoreLiveEngine() { restoreLive(); }
// 条件を替えた打ち比べ（エンジンの api_evcmp2）。conds＝[[3, 牌]]（その牌を場に見えた事にする）など。b に EV_ORI を渡すと、局の終わりまでオリきる打ち方と比べる。
//   b＝EV_DAMA＋牌：その牌を切って、局の終わりまでリーチしない打ち方
const EV_ORI = 9998, EV_DAMA = 20000;
const evWin = () => Array.from(new Int32Array(ex.memory.buffer, ex.api_evwin(), 1312));
function evCmpIf(K, a, b, n, seed, conds) {
  const past = rv && rv.src === 'past' ? rv.rec : null;
  const o = engTry(() => {
    ex.api_set_evpol(past ? evPolRec(past) : evPolOf(curStart.pol, G.human));
    const box = new Int32Array(ex.memory.buffer, ex.api_evcond_buf(), 32);
    box[0] = conds.length;
    conds.slice(0, 8).forEach((c, i) => { for (let j = 0; j < 3; j++) box[1 + 3 * i + j] = c[j] | 0; });
    const p = Array.from(new Int32Array(ex.memory.buffer, evSeatRun(past ? past.pol : curStart.pol, past ? past.hs | 0 : G.human, past ? past.decs : G.decs, () => ex.api_evcmp2(K, a, b, n, seed)), 6));
    return { o: p, det: Array.from(new Int32Array(ex.memory.buffer, ex.api_evdet() + 16, 48)), err: box[31], ind: box[30], win: evWin() };
  });
  if (o) return o;
  if (rv && rv.src === 'past') { loadPast(rv.rec); reviewShow(rv.pos); } else if (rv) { restoreLive(); reviewShow(rv.pos); } else restoreLive();   // エンジンが止まった：開いている局へ戻し、この調べ物はやめる
  return { o: [0, 0, 0, 0, 0, 0], det: [], err: 2, ind: -1, win: [] };
}
// アガり方の表を読む：c＝0 あなた・1 ミオ、k＝0 自分の出アガリ・1 自分のツモ・2 相手の出アガリ・3 相手のツモ。枚数は1人あたり
function evWinOf(win, c, k) {
  const q = win.slice((c * 4 + k) * 164, (c * 4 + k + 1) * 164), n = q[0];
  if (!n) return null;
  const at = (p) => { let t = 0; for (let v = 0; v < 160; v++) { t += q[4 + v]; if (t >= p * n) return v; } return 159; };
  return { n, avg: q[1] / n, mid: at(0.5), lo: at(0.25), hi: at(0.75), dice: q[2] / n, over: q[3] };
}
// 北の扱い（ロケット五等：抜く牌）
const northPlain = () => false;
function kokushiShAfter(x) {
  const ks = kindsAfter(x);
  if (ks.length !== 13) return 99;
  const y = ks.filter((k) => YAOCHU_KINDS.has(k)), d = new Set(y).size;
  return 13 - d - (y.length > d ? 1 : 0);
}
function kokuHand(x) { const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human], ks = me.hand.map((t) => (t >= 0 ? tileKind(t) : -1)); return (!northPlain() && ks.includes(NORTH_KIND)) || new Set(ks.filter((k) => YAOCHU_KINDS.has(k))).size >= KOKUSHI_FROM; }
function northDead(x) { return x.shanten === 0 && !x.waits && northKept(x); }
function noCountAfter(x) { return ((northPlain() ? kokuHand(x) : S.manual && (!((rv && rv.rec ? rv.rec.mn : G.handMn) & 2) || kokuHand(x))) && kokushiShAfter(x) === x.shanten) || (x.shanten === 0 && northKept(x)); }
// 損得を測る選択か：打った手とミオの手が両方あり、おまかせでも同じ手でもなく、全部の手を見る時は「切り順だけの違い」でもない
function rvMeasures(r, K) {
  const a = r.decs[K], b = r.sugs[K];
  if (a === undefined || b === undefined || b < 0 || tezCode(a) || sameChoice(a, b, (r.kinds || [])[K] || 1)) return false;
  return !(r.all && !r.diff.has(K));
}
// 文を、読点・句点・かっこの所でだけ折り返すかたまりに分ける（14字より長いかたまりは、ふつうに折り返す）
function rvWords(t) {
  const f = document.createDocumentFragment();
  String(t).replace(/([、。：）])/g, '$1\n').split('\n').forEach((w) => { if (w) f.appendChild([...w].length > 14 ? document.createTextNode(w) : el('span', 'rvw', w)); });
  return f;
}
// この局の合計：測る選択が2つ以上あり、全部の解析が終わってから。線と幅は1手ずつと同じ
function rvTotal(r) {
  const ks = r.list.filter((k) => rvMeasures(r, k));
  if (ks.length < 2 || r.back) return '';
  if (r.ng && ks.some((k) => r.ng.has(k))) return 'この局の合計は、比べられない場面があるので出しません';
  let m = 0, v2 = 0, n = 0;
  for (const k of ks) { const e = r.ev[k]; if (!e || !e.done) return 'この局の合計は解析中'; if (e.n >= 2) { const x = evJudge(e); m += x.m; v2 += x.se * x.se; n++; } }
  return n < 2 ? '' : `この局の合計 ${evSay(evKind(m, Math.sqrt(v2), 1000))}`;
}
function drawReview() {
  const left = $('actl'), right = $('actr'), info = $('info');
  const K = rv.list[rv.pos], kind = rv.kinds[K];
  const tot = rvTotal(rv), measured = rvMeasures(rv, K), tez = tezBa(rv.decs[K], kind || 1);
  const futa = !rv.back && rv.decs[K] !== undefined;   // 二人の手を並べる
  const atama = el('p', 'ask', `${rv.turn}巡目${S.status === 2 || (S.status === 3 && S.pfrom >= 0) ? `・${seatName(S.pfrom)}の ${tileLabel(S.ptile)}` : S.status >= 3 ? `・ツモ ${tileLabel(S.ptile)}` : ''}${rv.back || newSeat() || futa ? '' : `　${tot}`}`);
  if (futa) { atama.classList.add('rvh'); if (sbRvMark()) atama.appendChild(el('span', 'mayo', '迷った')); if (rv.src === 'past' && typeof naIma === 'function' && naMae(rv.rec, K) !== undefined) atama.appendChild(el('span', 'mayo', '答えが替わった')); }
  info.appendChild(atama);
  if (rv.src === 'past' && (typeof naIma === 'function' ? naTeOf(rv.rec) !== KOTAE.te : rv.rec.pol[rv.hs] !== HERO_POL) && !tez && rv.decs[K] !== undefined && !(rv.sugs[K] < 0)) info.appendChild(el('p', 'hint', 'ミオの手は、打った時の答えです'));   // 前の打ち方の記録。何切るは今のミオに聞き直すので、答えが違う事がある
  const anyR = S.players.some((p, i) => i !== rv.hs && p.riichi && !p.open);
  const detail = (code) => {
    if (S.status !== 1 || !(code >= 0) || code >= 3000 || !S.opts) return '';
    const x = S.opts.tiles.find((v) => v.t === code % 1000);
    if (!x) return '';
    return `（${shText(x)}・受け入れ${x.uke}枚${anyR ? `・放銃率${pmText(x)}` : ''}）`;
  };
  const asked = rv.back && rv.back.k === K;
  if (rv.decs[K] === undefined) {
    // 相談した場面（まだ打っていない）：候補と、ミオの結論だけ
    const c = (rv.back && rv.back.cands) || [];
    info.appendChild(el('p', 'rvev', `相談した場面${c.length ? `：候補 ${c.map((x) => describe(x, 1)).join('／')}` : ''}`));
  } else {
    const ln = el('div', 'rvline'), duo = el('div', 'rvd');
    // 札：牌（打つ手だけ）と、だれの何か。向聴・受け入れなどは、下の行に分ける
    const fuda = (c, nm, code) => {
      const d = el('div', 'rvp ' + c), t = el('span', 'tx'), z = tez && code === 9999 ? '進む' : describe(code, kind), d1 = detail(code), m = z.replace('を切って', '');
      if (kind === 1 && code >= 0 && code < 3000) d.appendChild(tileEl(code % 1000, 'sm'));
      t.append(el('small', '', nm), el('b', '', m)); d.appendChild(t); if (m.length > 5) d.classList.add('nagai'); d.setAttribute('aria-label', `${nm}：${z}`); duo.appendChild(d);
      if (d1 || m !== z) { const r = el('span', c); r.append(el('b', '', nm), ` ${m !== z ? `${z}　` : ''}${d1.slice(1, -1)}`); ln.appendChild(r); }
    };
    if (futa) { fuda('me', 'あなた', rv.decs[K]); if (!(rv.sugs[K] < 0) && !tez) fuda('bot', 'ミオ', rv.sugs[K]); info.appendChild(duo); }
    else {
    ln.appendChild(el('span', 'me', `あなた：${tez && rv.decs[K] === 9999 ? '進む' : describe(rv.decs[K], kind)}${detail(rv.decs[K])}`));
    if (!(rv.sugs[K] < 0) && !tez) ln.appendChild(el('span', 'bot', `ミオ：${describe(rv.sugs[K], kind)}${detail(rv.sugs[K])}`));
    }
    if (!newSeat() && !futa) info.appendChild(ln);   // 新しい並びの箱は幅が狭く4行ほど。答えを先に出す
    { const e = rv.src === 'past' && !tez && typeof naIma === 'function' ? naKawariE(rv.rec, K) : null; if (e) info.appendChild(e); }
    if (tez) info.appendChild(el('p', 'rvev', '手詰まりの場面です。ミオとは比べません'));
    else if (rv.sugs[K] < 0) info.appendChild(el('p', 'rvev', '北を手に残した場面です。ミオとは比べません'));
    else if (rv.all && !rv.diff.has(K)) info.appendChild(el('p', 'rvev', rv.decs[K] === rv.sugs[K] ? 'ミオと同じ選択です' : 'ミオと切り順だけの違いです（損得は測っていません）'));
    else if (measured) kaiBox(info, el('p', 'rvev'));   // 解析が終わるまで、枚数は出さない
    else info.appendChild(el('p', 'rvev', 'ミオと比べられない選択です'));
    if (futa) { const g = info.querySelector('.kaigo'); if (g) duo.after(g); }
    if (newSeat() || futa) { if (ln.children.length) info.appendChild(ln); if (tot && !rv.back) info.appendChild(el('p', 'rvgk', tot)); }
  }
  if (asked && rv.back.status === 'answered' && typeof rv.back.answer === 'string') {
    const v = answerVerdict(parseAnswer(rv.back.answer));
    if (v) info.appendChild(el('p', 'rvmio', `${typeof naIma === 'function' ? '前の答え' : 'ミオの解説'}：${v.main}${v.sub ? `（${v.sub}）` : ''}`));
  }
  if (measured && !newSeat()) info.appendChild(el('p', 'rvnote', kaiHelp()));   // 横向きは、解説の画面の「？」の中
  if (!futa && sbRvMark()) info.appendChild(el('p', 'rvev sbn', '「迷った」の印の場面'));
  left.appendChild(btn('◀ 前', 'ghost', () => reviewShow(rv.pos - 1), rv.pos === 0));
  left.appendChild(btn('次 ▶', 'ghost', () => reviewShow(rv.pos + 1), rv.pos >= rv.list.length - 1));
  const rec0 = reviewRec(), aid = rec0 ? askId(rec0.sid || G.sid, rec0.n, K) : '';
  if (rv.back) {
    // 返事のページから来たとき：解説に戻る（いちばん目立つボタン）
    const back = rv.back;
    right.appendChild(btn('解説に戻る', 'call', () => { reviewClose(false); openAnswer(back); }));
    right.appendChild(owaruBtn('閉じる'));
    return;
  }
  const askedId = ASK.some((a) => a.id === aid);
  if (ASK_ON) right.appendChild(btn(askedId ? '送った手' : '質問する', 'ghost', openAsk, askedId || !db));
  sbRvBtn(right);
  right.appendChild(owaruBtn(rv.src === 'live' ? '‹ 結果' : '閉じる'));
}
// ---- あなたの局から何切る----
// 控えに残っている局で、bot と違う選択を打った場面（切り順だけの違いは除く。打牌どうしとポンの判断だけ）を、その局面のまま出す。
// 牌を選んで答えると、前のあなたの手・bot の手・いまの答えを並べ、前の手といまの手に「怪しい手」の印が付くかを出す
const DRILL_KEY = 'rocket5_drill';
function drillDone() { try { return JSON.parse(localStorage.getItem(DRILL_KEY) || '{}') || {}; } catch (e) { return {}; } }
function drillSave(id, v) { try { const r = drillDone(); r[id] = v; localStorage.setItem(DRILL_KEY, JSON.stringify(r)); } catch (e) { /* 保存できなくても解ける */ } }
function drillCands() {
  const out = [];
  ARCH.hands.forEach((h) => {
    if (!h || !Array.isArray(h.decs) || !Array.isArray(h.sugs) || !Array.isArray(h.pol) || !Array.isArray(h.seed)) return;
    realDiffRec(h).forEach((K) => {
      const kind = (h.kd || [])[K] || 1, a = h.decs[K], b = ima(h).sugs[K];
      if ((kind === 1 && a >= 0 && a < 1000 && b >= 0 && b < 1000) || (kind === 2 && (a === 0 || a === 1) && (b === 0 || b === 1))) out.push({ h, K });
    });
  });
  return out;
}
const drillIdOf = (c) => `${c.h.sid || G.sid}-${c.h.n}-${c.K}`;
function drillStart() {
  if (playing || ending) { openLater(drillStart); return; }
  const all = drillCands();
  if (!all.length) { flash('まだ問題がありません。月待でミオと違う選択をすると、ここに出ます'); return; }
  const done = drillDone();
  const ok = all.filter((c) => !(done[drillIdOf(c)] && done[drillIdOf(c)].bad));
  const fresh = ok.filter((c) => !(drillIdOf(c) in done));
  if (rv) { rv.stop = true; rv = null; }
  closeSheet();
  ['menu', 'lobby', 'mio'].forEach((id) => $(id).classList.remove('on'));
  document.body.classList.add('review', 'drill');
  let nAll = ok.length;
  // 選んだ場面がこの版のエンジンで再現できない（古い版の局など）ときは、印をつけてほかの場面を選ぶ
  for (let tries = 0; tries < 20; tries++) {
    const useFresh = fresh.length > 0, pool = useFresh ? fresh : ok;
    if (!pool.length) break;
    const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    // 自分の席は、いまの bot（いまの設定の方針）にして打ち直す。相手は記録のまま（12/12：古い bot と比べないように）
    const rec = Object.assign({}, c.h, { pol: c.h.pol.slice() });
    rec.pol[c.h.hs | 0] = curStart.pol[G.human];
    if (!replayOk(c.h)) { drillSave(drillIdOf(c), { bad: 1 }); nAll--; continue; }   // 記録どおりに打ち直せない局は、問題にしない
    rv = { src: 'past', rec, decs: rec.decs.slice(), sugs: rec.sugs.slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: pastLabel(rec), list: [c.K], pos: 0, ev: {},
      seed: (Date.now() & 0x3fffffff) >>> 0, quiz: { ans: null, id: drillIdOf(c), nAll, nLeft: useFresh ? fresh.length : 0 } };
    loadPast(rec);
    reviewShow(0);
    const kind = rv.kinds[c.K] || 1;
    const has = (code) => S.opts && S.opts.tiles.some((v) => v.t === code && v.can);
    if ((kind === 1 && S.status === 1 && S.opts) || (kind === 2 && S.status === 2)) {
      const now = botCode();   // この場面での、いまの bot の手
      if (sameChoice(rv.decs[c.K], now, kind)) { drillSave(rv.quiz.id, { same: 1 }); nAll--; continue; }   // いまの bot はあなたと同じ手：問題にしない
      if (kind === 2 || (has(rv.decs[c.K]) && now < 1000 && has(now))) {
        if (!sameChoice(rv.sugs[c.K], now, kind)) rv.quiz.mae = rv.sugs[c.K];   // ミオの打ち方が新しくなって、打った時の答えと違う
        rv.sugs[c.K] = now;
        rv.botT = S.status === 1 ? now % 1000 : -1;
        draw();
        return;
      }
    }
    drillSave(rv.quiz.id, { bad: 1 });
    nAll--;
  }
  rv = null;
  document.body.classList.remove('review', 'drill');
  restoreLive();
  flash('問題を出せませんでした（記録が古い版の局だけのようです）');
  openLobby();
}
function drillTap(x) {
  if (!rv || !rv.quiz || rv.quiz.ans !== null) return;
  if (performance.now() - handChangedAt < 320) return;
  if (!x.o.can) { flash(kirenai(x.t)); return; }
  if (sel === x.t) { drillAnswer(x.t); return; }
  sel = x.t;
  drawHand();
}
function drillAnswer(code) {
  const r = rv;
  if (!r || !r.quiz || r.quiz.ans !== null) return;
  const K = r.list[0], kind = r.kinds[K] || 1;
  r.quiz.ans = code;
  r.quiz.sameBot = sameChoice(code, r.sugs[K], kind);
  r.quiz.sameOld = sameChoice(code, r.decs[K], kind);
  drillSave(r.quiz.id, { t: Date.now(), bot: r.quiz.sameBot ? 1 : 0, old: r.quiz.sameOld ? 1 : 0 });
  sel = -1;
  draw();
  drillEval(r);
}
async function drillEval(r) { await evSession(r, (one) => drillEvalAll(r, one)); }
async function drillEvalAll(r, one) {
  const K = r.list[0];
  const jobs = [['old', r.decs[K], 0]];
  if (!r.quiz.sameBot && !r.quiz.sameOld) jobs.push(['now', r.quiz.ans, 5]);
  for (const [key, code, salt] of jobs) {
    const acc = r.quiz[key] = { n: 0, sd: 0, sq: 0, done: false };
    for (let c = 0; c < EV_N / EV_CHUNK; c++) {
      const o = await one(K, code, r.sugs[K], (r.seed + K * 7919 + c * 104729 + salt) >>> 0);
      if (!o) return;
      acc.n += o[0]; acc.sd += o[3]; acc.sq += o[4];
      if (c === EV_N / EV_CHUNK - 1) acc.done = true;
      drawActions();
    }
  }
}
// 答えの後に出す言葉：同じか違うかだけ。数百回の速報なので、正解とも、どちらが上とも言わない
function drillVerdict(q) { return q.sameBot ? 'ミオと同じ選択です' : q.sameOld ? '前と同じ選択です' : 'どちらとも違います'; }
function drillMark(q) {
  const a = evMark(q.old), nw = !q.sameBot && !q.sameOld, b = nw ? evMark(q.now) : false;
  if (a === null || b === null) return '速報を計算中…';
  const w = (x) => (x ? '怪しい手' : '印なし');
  return `前：${w(a)}${nw ? `／いま：${w(b)}` : ''}（速報）`;
}
function drawDrill() {
  const left = $('actl'), right = $('actr'), info = $('info');
  const r = rv, K = r.list[0], kind = r.kinds[K] || 1, q = r.quiz;
  const jun = el('p', 'ask', `${r.turn}巡目${S.status === 2 ? `・${seatName(S.pfrom)}の ${tileLabel(S.ptile)}` : ''}`), semai = newSeat();   // 横の左の枠は2行なので、操作を1文にまとめ、答えた後は判定を先に出す
  if (q.ans === null || !semai) info.appendChild(jun);
  if (q.ans === null) {
    if (semai && kind !== 2) { jun.textContent += '、どれを切る？'; info.appendChild(el('p', 'hint', '牌を2回押すと決定')); }
    else info.appendChild(el('p', 'hint', kind === 2 ? 'ポンしますか？' : 'どれを切りますか？（牌を選んで、もう一度押すと答えます）'));
    if (kind === 2) { right.appendChild(btn('ポン', 'call', () => drillAnswer(1))); right.appendChild(btn('スルー', 'pass suru', () => drillAnswer(0))); }
    left.appendChild(btn('やめる', 'ghost', drillClose));
    left.appendChild(btn('とばす', 'ghost', drillStart));
    return;
  }
  const anyR = S.players.some((p, i) => i !== r.hs && p.riichi && !p.open);
  const detail = (code) => {
    if (S.status !== 1 || code >= 3000 || !S.opts) return '';
    const x = S.opts.tiles.find((v) => v.t === code % 1000);
    if (!x) return '';
    return `（${shText(x)}・受け入れ${x.uke}枚${anyR ? `・放銃率${pmText(x)}` : ''}）`;
  };
  info.appendChild(el('p', 'drillv', drillVerdict(q))); if (semai) info.appendChild(jun);
  if (q.mae !== undefined) info.appendChild(el('p', 'rvev', `ミオの答えは、打った時の「${describe(q.mae, kind)}」から変わりました`));   // 見直しには、打った時の答えが出る
  info.appendChild(el('p', 'rvev', drillMark(q)));
  const ln = el('div', 'rvline');
  ln.appendChild(el('span', 'now', `いま：${describe(q.ans, kind)}${q.sameBot ? '（ミオと同じ）' : q.sameOld ? '（前と同じ）' : detail(q.ans)}`));
  ln.appendChild(el('span', 'me', `前：${describe(r.decs[K], kind)}${detail(r.decs[K])}`));
  ln.appendChild(el('span', 'bot', `ミオ：${describe(r.sugs[K], kind)}${detail(r.sugs[K])}`));
  info.appendChild(ln);
  left.appendChild(btn('やめる', 'ghost', drillClose));
  right.appendChild(btn('次の問題', 'call', drillStart));
}
function drillClose() {
  if (!rv) return;
  rv.stop = true;
  rv = null;
  document.body.classList.remove('review', 'drill');
  restoreLive();
  openLobby();
}
// ---- bot と期待値が大きく違った手を、局の終わりに自動で測って知らせる（12/11）----
//   測り方は振り返りと同じ。最大400回ずつ。差が3枚以上で、誤差の2.5倍を超えたら「大きく違う」
//   bot より大きく損したように見える手に「怪しい手」の印を付け、押すとその場面を開く。枚数は出さない（記録には残す）。
//   あなたの手が上（bot の問題）のときは案内しない（局の記録 rec.ae には残るので、bot の研究に使う）
// 1.06.12：回数を、端末の速さに合わせる（相手が v26 だと1場面の計算が長い）。まず全部の場面を 100回ずつ回し、かかった時間から、
//   1局の計算が AUTO_MS に収まる回数（100・200・300・400）を全部の場面に同じだけ決める。速い端末では今までと同じ 400回で、数字も同じ。
//   決めるのは時間だけで、途中の損得は見ない（損得を見て止めると、差の無い手を「大きく損した」と言う割合が増えるため）
const AUTO_N = 400, AUTO_STEP = 100, AUTO_MS = 20000, AUTO_MIN = 3, AUTO_Z = 2.5;
let AUTO = { hand: -1, list: [], res: {}, big: [], neg: [], running: false, done: false, token: 0, prompted: false };
// ---- 局の後の打ち比べを別スレッドで回す（1.06.10、開発版の W1 の写し）----
// 同じエンジン（同じバイト）をもう1つ、Worker の中で起こして、いまの局を作り直し、api_evcmp だけをそこで回す。表のエンジンには触れない。
// 引数（種・回数）は表で回す時と同じなので、数字も同じ。打ち比べの間だけ生かして、終われば捨てる（エンジン1つで 64MB）。
// 作れない・起こせない・途中で落ちた・返事が来ない時は、表で続ける。その画面ではもう使わない。
const EVW_SRC = `let ex=null;onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){const mod=await WebAssembly.compile(m.bytes);ex=(await WebAssembly.instantiate(mod,{})).exports;ex.__wasm_call_ctors();ex.api_init();const s=m.st;
ex.api_set_open3_compat(s.c3|0);for(let i=0;i<3;i++)if(!ex.api_set_policy(i,s.pol[i]))throw new Error('pol');ex.api_set_evpol(Number.isInteger(s.ep)?s.ep:-1);ex.api_set_manual_north(s.mn);ex.api_hand_start(s.seed[0],s.seed[1],s.d,s.h,s.k,s.human);
new Int32Array(ex.memory.buffer,ex.api_decs(),s.decs.length).set(s.decs);const r=ex.api_set_ndecs(s.decs.length);if(s.open?r<0:r!==0)throw new Error('replay '+r);postMessage({ok:1});}
else if(m.t==='kyoku'){const s=m.st,n=m.decs.length,T=m.T,v=[];ex.api_set_open3_compat(s.c3|0);for(let i=0;i<3;i++)if(!ex.api_set_policy(i,s.pol[i]))throw new Error('pol');ex.api_set_evpol(Number.isInteger(s.ep)?s.ep:-1);ex.api_set_manual_north(s.mn);ex.api_hand_start(s.seed[0],s.seed[1],s.d,s.h,s.k,s.human);
new Int32Array(ex.memory.buffer,ex.api_decs(),n).set(m.decs);const jo=()=>new Int32Array(ex.memory.buffer,ex.api_state(),T.SIZE);
if(T)for(let K=0;K<n;K++){ex.api_set_ndecs(K);const a=jo(),q=a[T.STATUS];v.push(q<1||q>4?null:q>=2?(a[T.SUG_PON]?1:0):a[T.SUG_PULL]>=0?7000+a[T.SUG_PULL]:a[T.SUG_KAN]>=0?a[T.SUG_KAN]:a[T.SUG_TILE]+(a[T.SUG_FLAGS]&2?2000:a[T.SUG_FLAGS]&1?1000:0));}   // 手の番号は botCode と同じ
const r=ex.api_set_ndecs(n),sh={};if(T&&ex.api_shape)for(let K=0;K<n;K++){const a=m.decs[K],b=v[K];if(b!==null&&b!==a&&a>=0&&a<1000&&b>=0&&b<1000)sh[K]=Array.from(new Int32Array(ex.memory.buffer,ex.api_shape(K,a,b),9));}
postMessage({ok:1,r,v,sh,a:T?Array.from(jo()):null});}
else if(m.t==='ev'){let p,er=0;if(m.c){const q=ex.api_evcond_buf();new Int32Array(ex.memory.buffer,q,32)[0]=0;p=ex.api_evcmp2(m.a[0],m.a[1],m.a[2],m.a[3],m.a[4]);er=new Int32Array(ex.memory.buffer,q,32)[31];}else p=ex.api_evcmp(m.a[0],m.a[1],m.a[2],m.a[3],m.a[4]);postMessage({ok:1,er,o:Array.from(new Int32Array(ex.memory.buffer,p,6)).concat(Array.from(new Int32Array(ex.memory.buffer,ex.api_evdet()+16,48))),w:m.w?Array.from(new Int32Array(ex.memory.buffer,ex.api_evwin(),1312)):null});}
}catch(err){postMessage({ok:0,err:String(err&&err.message||err)});}};`;
const EVW_WAIT = 15000;   // 1かたまりの返事を待つ長さ（ふつうは 0.1〜1秒）
// 端末で動いたかの控え（この端末の中だけ。送らない）：wk・tb＝別スレッド・表で終えた局、ms・kn＝かかった時間と場面、
//   busy＝計算中の印。印が残ったまま次に開いたら、計算の途中で画面ごと落ちたと数え（x）、続けて2回（row）なら別スレッドを使わない
const EVW_KEY = 'rocket5_evw';
let EVW = (() => { try { const o = JSON.parse(localStorage.getItem(EVW_KEY) || 'null'); if (o && o.v === APP_VER) return o; } catch (e) { /* 読めない・壊れている時は初めから */ } return { v: APP_VER }; })();
const evwNum = (k) => (Number.isFinite(EVW[k]) && EVW[k] > 0 ? EVW[k] : 0);
const evwAdd = (k, n) => { EVW[k] = evwNum(k) + n; };
function evwSave() { try { localStorage.setItem(EVW_KEY, JSON.stringify(EVW)); } catch (e) { /* 書けなくても、計算は続ける */ } }
if (EVW.busy) { EVW.busy = 0; evwAdd('x', 1); evwAdd('row', 1); evwSave(); }
let evwOff = evwNum('row') >= 2 ? '計算の途中で画面が2回続けて閉じた' : '', evwLive = 0, evwWant = 0, evwSeen = 0;   // evwWant＝前の計算が閉じるのを待っている数（ゆっくり調べる方は、これを見て場所を空ける）
function evwBusy(on) { if (!!EVW.busy !== on) { EVW.busy = on ? 1 : 0; evwSave(); } }
// 画面を離れた間に閉じられたのは、計算のせいとは数えない
document.addEventListener('visibilitychange', () => { evwSeen = Date.now(); evwBusy(evwLive > 0 && document.visibilityState !== 'hidden'); });
window.addEventListener('pagehide', () => evwBusy(false));
function evwFail(at, e) { if (!evwOff) evwOff = `${at}：${String((e && e.message) || e).slice(0, 60)}`; }
// いまの局の始まりの条件（別スレッドで同じ局を作り直すため）
const evwLiveSt = () => ({ seed: [G.seed[0], G.seed[1]], pol: evSeatPol(curStart.pol.slice(0, 3), G.human, G.decs), mn: curStart.mn | 0, d: curStart.d, h: curStart.h, k: curStart.k, human: G.human, ep: evPolOf(curStart.pol, G.human) });
async function evwOpen(decs, st) {
  if (evwOff || !engBytes || !decs.length) return null;
  evwWant++;
  for (let i = 0; i < 100 && evwLive > 0; i++) await sleep(40);   // 前の計算の別スレッドが閉じるのを待つ（エンジン1つで 64MB。2つ重ねない）
  evwWant--;
  let w, url;
  try {
    url = URL.createObjectURL(new Blob([EVW_SRC], { type: 'text/javascript' }));
    w = new Worker(url);
  } catch (e) { if (url) URL.revokeObjectURL(url); evwFail('作れない', e); return null; }
  const h = { dead: false, wait: null };
  const settle = (ok, v) => { const q = h.wait; if (!q) return; h.wait = null; clearTimeout(q.tm); if (ok) q.res(v); else q.rej(v); };
  w.onmessage = (e) => { const d = e.data; if (d && d.ok) settle(true, d); else settle(false, new Error((d && d.err) || 'bad reply')); };
  w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); settle(false, new Error((e && e.message) || 'worker error')); };
  h.ask = (m) => new Promise((res, rej) => {
    if (h.dead) { rej(new Error('closed')); return; }
    const q = h.wait = { res, rej, tm: 0 };
    // 画面を離れている間は別スレッドも止まるので、離れた・戻った時は待ち直す（戻った時に、返事より先に時間切れにしない）
    const arm = () => { const t0 = Date.now(); q.tm = setTimeout(() => { if (evwSeen >= t0 || document.visibilityState === 'hidden') arm(); else settle(false, new Error('timeout')); }, EVW_WAIT); };
    arm();
    try { w.postMessage(m); } catch (e) { settle(false, e); }
  });
  h.close = () => { if (h.dead) return; h.dead = true; evwLive--; evwBusy(evwLive > 0 && document.visibilityState !== 'hidden'); settle(false, new Error('closed')); try { w.terminate(); } catch (e) { /* 捨てるだけ */ } URL.revokeObjectURL(url); };
  evwLive++; evwBusy(document.visibilityState !== 'hidden');
  try { await h.ask({ t: 'boot', bytes: engBytes, st: Object.assign({ decs }, st) }); } catch (e) { h.close(); evwFail('起こせない', e); return null; }
  return h;
}
// 設定の「端末」の行（写真1枚で分かる形。対局の中身・名前は出さない）
function drawDevice() {
  const box = $('devrow');
  if (!box) return;
  const cs = getComputedStyle(document.documentElement), px = (k) => parseFloat(cs.getPropertyValue(k)) || 0, wk = evwNum('wk'), tb = evwNum('tb'), kn = evwNum('kn');
  const how = evwOff ? `ふつうの計算（別スレッドを使えない：${evwOff}）` : wk ? '別スレッドで動いています' : 'まだ計算していません';
  box.replaceChildren(
    el('p', 'small', `局の後の計算：${how}`),
    el('p', 'small', `別スレッド ${wk}局・ふつう ${tb}局${kn ? `・1場面 ${(evwNum('ms') / kn / 1000).toFixed(1)}秒（平均${Math.round(evwNum('nn') / kn)}回）` : ''}・途中で画面が閉じた ${evwNum('x')}回`),
    el('p', 'small', `画面 ${innerWidth}×${innerHeight}（${devicePixelRatio}倍）・余白 左${px('--sal')} 右${px('--sar')} 下${px('--sab')}・${APP_VER}・${ENGINE_VER}`));
}
async function autoEv() {
  if (!S || S.status !== 0 || !ex || !ex.api_evcmp) return;
  const token = ++AUTO.token, hand = G.handNo;
  const decs = G.decs.slice(), sugs = G.sugs.slice(), kinds = G.kinds.slice(), turns = (G.turns || []).slice();
  const tv = trivLive();
  const list = diffIdx(decs, sugs, kinds).filter((k) => !tv.includes(k));
  const same = AUTO.hand === hand;
  const sent = same ? AUTO.big.slice() : [], neg0 = same ? AUTO.neg.slice() : [], res0 = same ? AUTO.res : {};
  AUTO = { hand, list, res: Object.assign({}, res0), big: sent, neg: neg0, running: true, done: false, token, prompted: same && AUTO.prompted, decs, sugs, kinds, turns };
  const seed = (Date.now() & 0x3fffffff) >>> 0, t0 = Date.now();
  let wk = list.length && !rv ? await evwOpen(decs, evwLiveSt()) : null;   // 起こせなければ null で、前と同じく表で回す
  const sid = G.sid, acc = {}, saved = new Set();
  // 振り返りを開いた・次の局に進んだ・ほかの自動の計算が始まった、のどれかなら止める（結果の画面に戻ったら、やり直す）
  const halt = () => AUTO.token !== token || G.handNo !== hand || rv || !S || S.status !== 0;
  const run = async (K, c0, c1) => {
    const x = acc[K] = acc[K] || { n: 0, sd: 0, sq: 0, det: new Array(48).fill(0) };
    for (let c = c0; c < c1; c++) {
      if (halt()) return false;
      const sd = (seed + K * 7919 + c * 104729) >>> 0;
      let o = null;
      if (wk) {
        try { o = (await wk.ask({ t: 'ev', a: [K, decs[K], sugs[K], EV_CHUNK, sd] })).o; }
        catch (e) { wk.close(); wk = null; evwFail('途中で止まった', e); c--; continue; }   // このかたまりから表で続ける（同じ種なので数字は同じ）
      } else { o = evOne(K, decs[K], sugs[K], sd); await sleep(0); }
      x.n += o[0]; x.sd += o[3]; x.sq += o[4];
      for (let i = 0; i < 48; i++) x.det[i] += o[6 + i];
    }
    return !halt();
  };
  const stat = (x) => { const m = x.n ? x.sd / x.n : 0; return { m, se: x.n > 1 ? Math.sqrt(Math.max(0, x.sq / x.n - m * m) / (x.n - 1)) : 99 }; };
  const bigDiff = (v) => Math.abs(v.m) >= AUTO_MIN && Math.abs(v.m) >= AUTO_Z * v.se;
  const store = (K) => {
    const x = acc[K];
    if (!x || !x.n || saved.has(K) || G.sid !== sid) return null;
    const { m, se } = stat(x);
    saved.add(K);
    aeStore(hand, K, m, se, x.n);
    return { m, se, n: x.n, det: x.det };
  };
  // 途中で止める時：100回を終えた場面は、その回数の数字を記録に残す
  const quit = () => { list.forEach((K) => { if (acc[K] && acc[K].n >= AUTO_STEP * 0.9) store(K); }); if (AUTO.token === token) AUTO.running = false; };
  try {
  for (const K of list) if (!await run(K, 0, AUTO_STEP / EV_CHUNK)) { quit(); return; }
  const goal = Math.min(AUTO_N, Math.max(1, Math.floor(AUTO_MS / Math.max(1, Date.now() - t0))) * AUTO_STEP);
  for (const K of list) {
    if (!await run(K, AUTO_STEP / EV_CHUNK, goal / EV_CHUNK)) { quit(); return; }
    // 回数を減らした端末でも、「大きく違う」と出た手だけは 400回まで足して、400回ぜんぶで決め直す（少ない回数で選ぶと、差を大きめに言うため）
    const x = acc[K];
    if (x.n < AUTO_N && bigDiff(stat(x)) && !await run(K, goal / EV_CHUNK, AUTO_N / EV_CHUNK)) { quit(); return; }
    const v = store(K);
    if (!v) continue;
    const { m } = v;
    AUTO.res[K] = v;
    if (bigDiff(v) && !AUTO.big.includes(K)) {
      AUTO.big.push(K);
      if (m < 0) { AUTO.neg.push(K); drawAutoAlert(true); }
    }
  }
  if (list.length) { evwAdd(wk ? 'wk' : 'tb', 1); evwAdd('ms', Date.now() - t0); evwAdd('kn', list.length); evwAdd('nn', list.reduce((q, K) => q + acc[K].n, 0)); if (wk) EVW.row = 0; evwSave(); }
  } finally { if (wk) wk.close(); }
  AUTO.running = false;
  AUTO.done = true;
  aeFlush(hand);
  drawAutoAlert();
  // 1.06.3（開発版の R3c）：選ぶ画面（小窓）は自動では開かない。結果画面の損の欄のボタンから開く（自動で出た小窓が、「次の局へ」を押す指に当たった。和了の局・流局の局とも）
}
// 印を付けた手の場面を、振り返りで開く
function autoOpenScene(K) {
  openReview('live', null, false, () => autoOpenScene(K));
  if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); }
}
// 自動で測った損得（bot と違う選択すべて）を、その局の記録に残す（rec.ae＝[[K, あなた−bot の平均, 標準誤差, 回数, 数えたエンジンの版, 打ち直した型], …]）。6番目は、相手を v26 に替えて数えた時だけ。logs にも送る（12/12）
// 1.06.23：版を足した。局の版（rec.e）は打った時の物で、開き直して数え直すと、数えた版と違う事がある。版の無い行は c12f2 までで数えた物（相手の伏せた手が混じる場合がある）
function aeStore(hand, K, m, se, n) {
  const rec = ARCH.hands.find((x) => x.sid === G.sid && x.n === hand);
  if (!rec) return;
  const r1 = (x) => Math.round(x * 10) / 10;
  const ae = (rec.ae || []).filter((a) => a[0] !== K);
  const ep = evPolOf(rec.pol, rec.hs | 0);
  ae.push(ep < 0 ? [K, r1(m), r1(se), n, ENGINE_VER] : [K, r1(m), r1(se), n, ENGINE_VER, ep]);
  ae.sort((a, b) => a[0] - b[0]);
  rec.ae = ae;
  if (typeof naIma === 'function' && naKeiOf(ENGINE_VER) !== KOTAE.kei) { naAeOku(rec, K, m, se, n); naSave(); }
  ARCH.dirty[chunkKey(rec.sid, rec.c)] = 1;
  saveArchive();
}
function aeFlush(hand) {
  const rec = ARCH.hands.find((x) => x.sid === G.sid && x.n === hand);
  if (rec && ARCH.dirty[chunkKey(rec.sid, rec.c)]) writeChunk(rec.sid, rec.c);
}
async function autoSend(hand, K, m, se, n, decs, sugs, kinds, turns) {
  if (!db) return;
  const rec = ARCH.hands.find((x) => x.sid === G.sid && x.n === hand);
  if (!rec) return;
  const id = askId(rec.sid || G.sid, rec.n, K);
  if (ASK.some((a) => a.id === id)) return;
  const r1 = (x) => Math.round(x * 100) / 100;
  const q = `（自動）ミオの選択（練習相手の計算が選んだ手）と、期待値が大きく違った選択です。あなたの選択は、ミオより ${Math.abs(m).toFixed(1)}枚 ${m > 0 ? '得' : '損'}（±${se.toFixed(1)}、${n}回）。` +
    (m < 0 ? '損になった理由を確かめてください。' : 'ミオの弱みかもしれません。');
  const body = {
    sid: rec.sid || G.sid, n: rec.n, k: K, t: new Date().toISOString(), turn: turns[K] || 0,
    mine: decs[K], bot: sugs[K], kind: kinds[K], ev: { m: r1(m), se: r1(se), n, e: ENGINE_VER }, q, status: 'open', auto: true,
    rec: { n: rec.n, t: rec.t || '', seed: rec.seed, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, mn: rec.mn | 0, pol: rec.pol, decs: rec.decs, sugs: rec.sugs || [], kd: rec.kd || [], delta: rec.delta || [], e: rec.e || ENGINE_VER },
  };
  try {
    await db.doc('requests/' + id).set(Object.assign({ rule: RULE }, body));
    ASK = [Object.assign({ id }, body)].concat(ASK.filter((a) => a.id !== id));
    drawAskDot();
  } catch (err) { /* 送れなくても、知らせは出す */ }
}
// 和了画面のいちばん上に、大きく違った手を知らせる（押すと、その手の振り返りを開く）
function drawAutoAlert(fresh) {
  const body = $('sheetbody');
  if (!body || !$('sheet').classList.contains('on') || $('sheet').classList.contains('owari') || AUTO.hand !== G.handNo) return;
  let box = $('autoalert');
  if (S.wins.length && !resLast()) { if (box) box.remove(); return; }   // 和了の画面には出さない（最後の1枚の相違点の欄に出す）
  { const st = body.querySelector('.rdst'); if (st) st.textContent = resDiffStat(); }
  if (!AUTO.neg.length) { if (box) box.remove(); return; }
  if (!box) {
    box = el('div', 'ralert');
    box.id = 'autoalert';
    const top = body.querySelector('.rtop'), host = body.querySelector('.rdiffbody');
    if (host) host.appendChild(box); else if (top && top.nextSibling) body.insertBefore(box, top.nextSibling); else body.prepend(box);
  }
  const links = el('div', 'ralinks');
  box.replaceChildren(el('span', 'ralab', '怪しい手（速報）。押すと、その場面を見直せます'), links);
  AUTO.neg.forEach((K) => {
    const r = AUTO.res[K];
    if (!r) return;
    const b = el('button', 'ralink', `${(G.turns || [])[K] || '?'}巡目`);
    b.type = 'button';
    b.addEventListener('click', (e) => { e.stopPropagation(); autoOpenScene(K); });
    links.appendChild(b);
  });
  if (fresh) { box.classList.remove('flashin'); void box.offsetWidth; box.classList.add('flashin'); fitRes(); }
}
// ---- 解析の依頼（db の requests）：振り返りの手を Claude に送り、返事を受け取る ----
function askId(sid, n, k) { return `${sid}-${n}-${k}`; }
function reviewRec() {
  if (!rv) return null;
  if (rv.src === 'past') return rv.rec;
  const h = ARCH.hands.find((x) => x.sid === G.sid && x.n === G.handNo);
  if (h) return h;
  return { sid: G.sid, n: G.handNo, t: new Date().toISOString(), seed: G.seed.slice(), d: curStart.d, h: curStart.h, k: curStart.k, hs: G.human, pol: curStart.pol.slice(),
    decs: G.decs.slice(), sugs: G.sugs.slice(), kd: G.kinds.slice(), mn: curStart.mn, e: ENGINE_VER };
}
async function loadAsks() {
  if (!db) return;
  try {
    const snap = await db.collection('requests').get();
    ASK = snap.docs.map((d) => Object.assign({ id: d.id }, d.data() || {})).sort((a, b) => String(b.t || '').localeCompare(String(a.t || '')));
  } catch (e) { /* 読めなくても、対局は続ける */ }
  drawAskDot();
  if ($('menu').classList.contains('on')) drawAskList();
}
// 知らせに数える返事：まだ読んでいなくて、解析を作り直した 1.06.89（12/27 01:42）より後に頼んだ物。前の返事は知らせず、解析の「前の返事」で読める
const ASK_FROM = Date.parse('2026-12-27T01:42:00+09:00');
const askNew = (a) => a.status === 'answered' && !a.seen && (typeof a.t === 'number' ? a.t : Date.parse(a.t)) >= ASK_FROM;
function drawAskDot() { $('menubtn').classList.toggle('dot', ASK.some(askNew)); }
// 解析の依頼の一覧（1.04、受信箱）：［新着］［返事待ち］［読んだ］で分け、日ごとの見出しをつけて 20件ずつ出す（前は新しい30件だけで、31件目から先を開けなかった）
let askFilter = '', askShow = 20;
function askState(a) {
  const fl = ASK.filter((x) => x.follow === a.id);
  const fresh = (a.status === 'answered' && !a.seen) || fl.some((x) => x.status === 'answered' && !x.seen);
  const wait = a.status !== 'answered' || fl.some((x) => x.status !== 'answered');
  return { fl, fresh, wait, cat: fresh ? 'new' : wait ? 'wait' : 'read' };
}
function drawAskList() {
  const box = $('asklist');
  if (!box) return;
  box.replaceChildren();
  if (!db) { box.appendChild(el('p', 'small', '記録につながっていないので、依頼は送れません。')); return; }
  const top = ASK.filter((a) => !a.follow).sort((x, y) => (y.t || 0) - (x.t || 0));
  if (!top.length) { box.appendChild(el('p', 'small', 'まだありません。')); return; }
  const st = new Map(top.map((a) => [a, askState(a)]));
  const cnt = { new: 0, wait: 0, read: 0 };
  top.forEach((a) => cnt[st.get(a).cat]++);
  if (!askFilter || (askFilter !== 'all' && !cnt[askFilter])) askFilter = cnt.new ? 'new' : cnt.wait ? 'wait' : 'read';
  const bar = el('div', 'askfilter');
  [['new', '新着'], ['wait', '返事待ち'], ['read', '読んだ'], ['all', 'すべて']].forEach(([k, nm]) => {
    const b = el('button', k === askFilter ? 'on' : '', `${nm} ${k === 'all' ? top.length : cnt[k]}`);
    b.type = 'button';
    b.addEventListener('click', () => { askFilter = k; askShow = 20; drawAskList(); });
    bar.appendChild(b);
  });
  box.appendChild(bar);
  const list = top.filter((a) => askFilter === 'all' || st.get(a).cat === askFilter);
  let day = '';
  const dayOf = (t) => { const d = new Date(t || 0); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const perDay = {};
  list.forEach((a) => { const k = dayOf(a.t); perDay[k] = (perDay[k] || 0) + 1; });
  list.slice(0, askShow).forEach((a) => {
    const k = dayOf(a.t);
    if (k !== day) { day = k; box.appendChild(el('h4', 'askday', `${k}（${perDay[k]}件）`)); }
    const { fl, fresh, wait } = st.get(a);
    const b = el('button', 'pastitem');
    b.type = 'button';
    const lt = el('span', 'pastl', `${whenOf(a.t)}　${a.n}局目 ${a.turn || '?'}巡目`);   // 古い版の計算なので、勝ち負けの札は付けない
    b.appendChild(lt);
    const sx = a.status !== 'answered' ? '返事待ち' : fresh ? '返事あり（新着）' : wait ? '質問の返事待ち' : '返事あり';
    if (typeof naIma === 'function' && a.status === 'answered') b.appendChild(naAskFuda(a));
    b.appendChild(el('span', fresh ? 'newmark' : '', fl.length ? `${sx}・質問${fl.length}` : sx));
    b.addEventListener('click', () => openAnswer(a));
    box.appendChild(b);
  });
  if (list.length > askShow) {
    const m = el('button', 'plain', `もっと見る（あと ${list.length - askShow}件）`);
    m.type = 'button';
    m.addEventListener('click', () => { const n = askShow; askShow += 20; drawAskList(); tashitaHe(box.querySelectorAll('.pastitem')[n], gyoKami()); });
    box.appendChild(m);
  }
}
function askPanel(title, build, foot) {
  const body = $('askbody'), ft = $('askfoot');
  body.replaceChildren();
  ft.replaceChildren();
  if (title) body.appendChild(el('h2', '', title));
  $('ask').classList.remove('ansmode', 'cho');
  ft.style.justifyContent = '';   // 自動の小窓の左寄せを、ほかの小窓に残さない
  build(body);
  foot(ft);
  $('ask').classList.add('on');
}
function closeAsk() { $('ask').classList.remove('on'); }
function openAsk() {
  if (!rv) return;
  if (!db) { flash('記録につながっていないので、依頼を送れません'); return; }
  const K = rv.list[rv.pos], rec = reviewRec();
  if (!rec) return;
  const id = askId(rec.sid || G.sid, rec.n, K), kind = rv.kinds[K];
  const picked = new Set();
  askPanel('この場面を質問する', (body) => {
    body.appendChild(el('p', '', `${rv.label}・${rv.turn}巡目`));
    body.appendChild(el('p', '', `あなた：${describe(rv.decs[K], kind)}　ミオ：${describe(rv.sugs[K], kind)}`));
    if (rv.diff.has(K)) body.appendChild(el('p', '', `ミオとの差：${evSayE(rv.ev[K])}`));
    const me = S && S.players ? S.players[rv.hs] : null;
    if (kind === 1 && S && S.status === 1 && me) {
      body.appendChild(el('p', 'small', 'ほかに比べたい牌があれば選んでください（いくつでも。選ばなくても送れます）。'));
      const row = el('div', 'askpick');
      const seen = new Set();
      me.hand.slice().sort((x, y) => x - y).forEach((t) => {
        const nm = tileName(t);
        if (seen.has(nm)) return;
        seen.add(nm);
        const b = el('button', 'pickt');
        b.type = 'button';
        b.appendChild(tileEl(t, 'sm'));
        b.addEventListener('click', () => { if (picked.has(t)) picked.delete(t); else picked.add(t); b.classList.toggle('on', picked.has(t)); });
        row.appendChild(b);
      });
      body.appendChild(row);
    }
    body.appendChild(el('p', 'small', '気になる点を書いてください（なくても送れます）。ミオが、相手の手が見えない前提での損得や、差がつく理由を調べて返事を書きます。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = '例：受け入れが多いのに、なぜミオの選択のほうがいいのか';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendAsk(id, rec, K, [...picked])));
    ft.appendChild(btn('やめる', 'big', closeAsk));
  });
}
// 打っている途中の相談：いまの場面を、迷っている牌といっしょに送る。
//   返事は局が終わったあとに書く（相手の手が見える計算の結果を、打っている途中に見せないため）
function openLiveAsk() {
  if (!S || (S.status !== 1 && S.status !== 2) || playing || rv) return;
  if (!db) { flash('記録につながっていないので、相談を送れません'); return; }
  const K = G.decs.length, kind = S.status === 2 ? 2 : 1, me = S.players[G.human];
  const id = askId(G.sid, G.handNo, K), turn = me.river.length + 1;
  const picked = new Set();
  askPanel('この場面を相談する', (body) => {
    body.appendChild(el('p', '', `${G.handNo}局目・${turn}巡目の${kind === 2 ? `${seatName(S.pfrom)}の ${tileLabel(S.ptile)} を鳴くかどうか` : '打牌'}`));
    if (kind === 1) {
      body.appendChild(el('p', 'small', '迷っている牌を選んでください（いくつでも。選ばなくても送れます）。'));
      const row = el('div', 'askpick');
      const seen = new Set();
      me.hand.slice().sort((x, y) => x - y).forEach((t) => {
        const nm = tileName(t);
        if (seen.has(nm)) return;
        seen.add(nm);
        const b = el('button', 'pickt');
        b.type = 'button';
        b.appendChild(tileEl(t, 'sm'));
        b.addEventListener('click', () => { if (picked.has(t)) picked.delete(t); else picked.add(t); b.classList.toggle('on', picked.has(t)); });
        row.appendChild(b);
      });
      body.appendChild(row);
    }
    body.appendChild(el('p', 'small', '返事は、この局が終わってから書きます（打っている途中に、相手の手が見える計算を見せないため）。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = kind === 2 ? '例：ポンして速さを取るか、門前で待つか' : '例：受け入れは同じだけど、安全度と打点のどちらを取るべきか';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendLiveAsk(id, K, kind, turn, [...picked])));
    ft.appendChild(btn('やめる', 'big', closeAsk));
  });
}
async function sendLiveAsk(id, K, kind, turn, cands) {
  if (!db || !S) return;
  const q = String(($('askq') || {}).value || '').slice(0, 1000);
  const body = {
    sid: G.sid, n: G.handNo, k: K, t: new Date().toISOString(), turn, mine: null, bot: null, kind, live: true, cands, q, status: 'open',
    rec: { n: G.handNo, t: '', seed: G.seed.slice(), d: G.dealer, h: G.honba, k: G.kyotaku, hs: G.human, mn: G.handMn | 0, pol: curStart.pol.slice(), decs: G.decs.slice(), sugs: G.sugs.slice(), kd: G.kinds.slice(), delta: [], e: ENGINE_VER },
  };
  try {
    await db.doc('requests/' + id).set(Object.assign({ rule: RULE }, body));
    ASK = [Object.assign({ id }, body)].concat(ASK.filter((a) => a.id !== id));
    closeAsk();
    flash('送りました。局が終わったあと、返事は「振り返る」の「一打の解析」に出ます');
  } catch (err) { flash('送れませんでした。少し待ってから、もう一度押してください'); }
}
async function sendAsk(id, rec, K, cands) {
  if (!db || !rv) return;
  const e = rv.ev[K];
  const m = e && e.n ? e.sd / e.n : null;
  const se = m !== null && e.n > 1 ? Math.sqrt(Math.max(0, e.sq / e.n - m * m) / (e.n - 1)) : null;
  const q = String(($('askq') || {}).value || '').slice(0, 1000);
  const body = {
    sid: rec.sid || G.sid, n: rec.n, k: K, t: new Date().toISOString(), turn: rv.turn,
    mine: rv.decs[K], bot: rv.sugs[K], kind: rv.kinds[K], cands: cands || [],
    ev: m === null ? null : { m: Math.round(m * 100) / 100, se: se === null ? null : Math.round(se * 100) / 100, n: e.n, e: ENGINE_VER },   // e＝枚数を数えたエンジンの版（rec.e は打った時の版）
    q, status: 'open',
    rec: { n: rec.n, t: rec.t || '', seed: rec.seed, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, mn: rec.mn | 0, pol: rec.pol, decs: rec.decs, sugs: rec.sugs || [], kd: rec.kd || [], delta: rec.delta || [], e: rec.e || ENGINE_VER },
  };
  try {
    await db.doc('requests/' + id).set(Object.assign({ rule: RULE }, body));
    ASK = [Object.assign({ id }, body)].concat(ASK.filter((a) => a.id !== id));
    closeAsk();
    flash('送りました。返事は「振り返る」の「一打の解析」に出ます');
    if (rv) drawActions();
  } catch (err) { flash('送れませんでした。少し待ってから、もう一度押してください'); }
}
// 解説への質問を送る。id＝元の id-q（時刻）、follow＝元の id
function openFollowAsk(a) {
  if (!db) { flash('記録につながっていないので、質問を送れません'); return; }
  askPanel('この解説について質問する', (body) => {
    body.appendChild(el('p', '', `${a.n}局目・${a.turn || '?'}巡目の解説への質問`));
    const v = typeof a.answer === 'string' ? answerVerdict(parseAnswer(a.answer)) : null;
    if (v) body.appendChild(rich('p', 'small', `解説の結論：${v.main}（${v.sub}）`));
    body.appendChild(el('p', 'small', '分からなかった所や、ほかの手との比べ方など、なんでも書いてください。ミオが返事を書きます（研究の合間に書きます）。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = '例：受け入れが同じなら、どちらを切ってもいい？';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendFollowAsk(a)));
    ft.appendChild(btn('やめる', 'big', () => openAnswer(a)));
  });
}
async function sendFollowAsk(a) {
  if (!db) return;
  const q = String(($('askq') || {}).value || '').trim().slice(0, 1000);
  if (!q) { flash('質問を書いてから送ってください'); return; }
  const id = `${a.id}-q${Date.now().toString(36)}`;
  const body = { sid: a.sid, n: a.n, k: a.k, t: new Date().toISOString(), turn: a.turn || null, mine: a.mine === undefined ? null : a.mine, bot: a.bot === undefined ? null : a.bot,
    kind: a.kind, live: !!a.live, cands: a.cands || [], q, status: 'open', follow: a.id, rec: a.rec || null };
  try {
    await db.doc('requests/' + id).set(Object.assign({ rule: RULE }, body));
    ASK = [Object.assign({ id }, body)].concat(ASK.filter((x) => x.id !== id));
    flash('送りました。返事はこの解説のページの下に出ます');
    openAnswer(a);
  } catch (err) { flash('送れませんでした。少し待ってから、もう一度押してください'); }
}
// ---- 解析の返事のページ（12/12 作り直し：ミオの吹き出し・結論・場面の牌・見出しごとのカード。場面を見たあと解説に戻れる）----
function parseAnswer(text) {
  const out = [];
  const re = /【([^】]{1,12})】/g;
  let m, last = null, pre = '';
  while ((m = re.exec(text))) {
    if (last) last.t = text.slice(last.from, m.index).trim();
    else pre = text.slice(0, m.index).trim();
    last = { h: m[1], from: m.index + m[0].length };
    out.push(last);
  }
  if (last) last.t = text.slice(last.from).trim();
  if (!out.length && text.trim()) out.push({ h: '', t: text.trim() });
  else if (pre) out.unshift({ h: '', t: pre });
  return out.map((x) => ({ h: x.h, t: x.t }));
}
// ミオの表情：返事に mood があればそれ、なければ文から推す（good＝あなたが上、sad＝bot が上、think＝差が小さい・運、normal）
function answerMood(a, text) {
  if (a.mood) return a.mood;
  const t = text || '';
  const good = /(あなたの[^。]{0,12}(手|切り|選び|判断|選択)[^。]{0,8}(が|は)上|あなたが上|正解|あなたの(?:手|選択)のほうが)/.test(t);
  const bad = /((?:bot |ミオ|私)の[^。]{0,12}(手|切り|選択)[^。]{0,8}(が|は)上|(?:bot |ミオ|私)が上|(?:bot |ミオ|私)の(?:手|選択)のほうが|損でした|直すところ)/.test(t);
  const even = /(互角|差は小さ|ほぼ同じ|運で|運でした|誤差の範囲|どちらでも)/.test(t);
  if (good && !bad) return 'good';
  if (bad && !good) return 'sad';
  if (even) return 'think';
  return 'normal';
}
// ---- 解説の文の見せ方（12/12）：牌の書き方（7s・3p4p・345p・9m9m）を牌の絵にし、ほかは文節の切れ目でだけ改行する ----
const JP_CLOSE = '、。・，．！？!?）」』】〕〉》…';
const JP_OPEN = '（「『【〔〈《';
function jpClass(ch) {
  if (!ch) return '';
  if ('ーゝゞヽヾ々〻'.includes(ch)) return 'X';     // のばす音・くり返し（前の文字にくっつける）
  if (JP_CLOSE.includes(ch)) return 'P';
  if (JP_OPEN.includes(ch)) return 'O';
  if (/\s/.test(ch)) return 'S';
  const c = ch.codePointAt(0);
  if (c >= 0x3040 && c <= 0x309f) return 'H';
  if ((c >= 0x30a0 && c <= 0x30ff) || (c >= 0xff66 && c <= 0xff9f)) return 'K';
  if ((c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf) || c === 0x3006) return 'J';
  return 'A';
}
// 改行してよい所：句読点・閉じかっこ・空白のあと、開きかっこの前、ひらがなのあとに漢字・カタカナ・英数字が来る所
function jpBreak(p, c) { return c !== 'X' && (p === 'P' || p === 'S' || (c === 'O' && p !== 'O' && p !== '') || (p === 'H' && (c === 'J' || c === 'K' || c === 'A'))); }
const JP_PART = 'をがはにでともへのや';
function jpChunks(s) {
  const out = [], chars = [...s];
  let cur = '';
  chars.forEach((ch, i) => {
    const p = jpClass(chars[i - 1]), c = jpClass(ch);
    let br = jpBreak(p, c);
    // 漢字にはさまれた送りがな1文字（配り直す・取り返す・受け入れ）では切らない（助詞なら切る）
    if (br && p === 'H' && c === 'J' && jpClass(chars[i - 2]) === 'J' && !JP_PART.includes(chars[i - 1])) br = false;
    if (cur && br) { out.push(cur); cur = ''; }
    cur += ch;
  });
  if (cur) out.push(cur);
  return out;
}
// 牌の書き方 → 種類の番号（1p〜9p＝0〜8、1s〜9s＝9〜17、1m＝18、9m＝19）。三麻にない牌（2m〜8m）なら null
function textKinds(tok) {
  const ks = [];
  for (const m of tok.matchAll(/([1-9]+)([mps])/g)) {
    for (const d of m[1]) {
      const n = +d;
      if (m[2] === 'p') ks.push(n - 1);
      else if (m[2] === 's') ks.push(n + 8);
      else if (n === 1 || n === 9) ks.push(n === 1 ? 18 : 19);
      else return null;
    }
  }
  return ks;
}
// node に s を入れる（tiles＝false なら牌の絵にしない）。「5p紫」「5s金」は最後の5を紫・金の牌にする
// 牌の絵は前後の文字と同じ行に置く（「（」＋牌、牌＋「切り」「を」「・」「）」などを1つの塊にして、塊の中では改行しない）
function richText(node, s, tiles) {
  s = String(s === undefined || s === null ? '' : s);
  node.classList.add('jpw');
  const items = [];                      // {t: 文字} か {g: 牌の番号の列}。brk＝この項目の前で改行してよいか
  let lastCls = '';
  const pushText = (t) => jpChunks(t).forEach((c, i) => {
    const c0 = jpClass(c[0]);
    items.push({ t: c, brk: items.length > 0 && (i > 0 || jpBreak(lastCls, c0) || c0 === 'S') });
    lastCls = jpClass(c[c.length - 1]);
  });
  let last = 0;
  if (tiles !== false) {
    for (const m of s.matchAll(/[1-9]+[mps](?:[1-9]+[mps])*/g)) {
      const a = m.index;
      let b = a + m[0].length;
      if (a < last || (a > 0 && /[A-Za-z0-9_.]/.test(s[a - 1])) || /[A-Za-z]/.test(s[b] || '')) continue;
      const ks = textKinds(m[0]);
      if (!ks) continue;
      const ids = ks.map((k) => k * 4);
      const kl = ks[ks.length - 1], col = s[b];
      if ((kl === 4 || kl === 13) && (col === '紫' || col === '金')) { ids[ids.length - 1] = kl * 4 + (col === '紫' ? 3 : 2); b++; }
      pushText(s.slice(last, a));
      items.push({ g: ids, brk: items.length > 0 && jpBreak(lastCls, 'A') });
      lastCls = 'A';
      last = b;
    }
  }
  pushText(s.slice(last));
  // 改行してよい所で区切った塊ごとに出す。塊は inline-block の箱に入れる（ブラウザが塊の中、たとえば「16,」や「（」のあとで折り返さないように。
  // 行より長い塊だけは箱の中で折り返す）。長すぎる塊（牌なしで18文字より長い）は箱に入れず、ふつうに折り返させる
  let run = [];
  const flush = () => {
    if (!run.length) return;
    const hasTile = run.some((x) => x.g);
    const len = run.reduce((n, x) => n + (x.g ? x.g.length : [...x.t].length), 0);
    const boxed = hasTile || len <= 18;
    const box = boxed ? el('span', 'itw') : node;
    run.forEach((x) => {
      if (x.t !== undefined) { box.appendChild(document.createTextNode(x.t)); return; }
      const g = el('span', 'itl');
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', x.g.map((t) => tileLabel(t)).join(' '));
      x.g.forEach((t) => { const e = tileEl(t, 'it'); e.removeAttribute('role'); e.removeAttribute('aria-label'); g.appendChild(e); });
      box.appendChild(g);
    });
    if (boxed) {
      // 塊の終わりの空白は箱の外に出す（inline-block の中の行末の空白は消えるため）
      const tl = box.lastChild;
      let tail = '';
      if (tl && tl.nodeType === 3) { const m = tl.data.match(/\s+$/); if (m) { tail = m[0]; tl.data = tl.data.slice(0, -tail.length); } }
      node.appendChild(box);
      if (tail) node.appendChild(document.createTextNode(tail));
    }
    run = [];
  };
  items.forEach((x) => {
    if (x.brk && run.length) { flush(); node.appendChild(document.createElement('wbr')); }
    run.push(x);
  });
  flush();
  return node;
}
function rich(tag, cls, s, tiles) { return richText(el(tag, cls), s, tiles); }
function answerVerdict(secs) {
  const s = secs.find((x) => /比べた結果|結論|結果/.test(x.h)) || secs.find((x) => x.h && !/この局/.test(x.h)) || secs[0];
  if (!s) return null;
  const first = s.t.split(/。/)[0];
  const m = first.match(/^(.*?)([+−\-])(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚(.*)$/);
  if (!m) { const f = plainNums(yobina(first)); return { main: f.length > 40 ? f.slice(0, 40) + '…' : f, sub: '' }; }
  const neg = m[2] !== '+', head = yobina(m[1].trim()), val = m[3];
  const cnt = (m[5].match(/([\d,]+)\s*回/) || [])[1];
  const sub = `誤差 ±${m[4]}枚` + (cnt ? `・試行${cnt}回` : '');
  const ab = head.match(/^(.+?)が(.+?)より$/);
  let main;
  if (ab) main = `${neg ? ab[2] : ab[1]}のほうが ${val}枚上`;
  else if (!neg && /が$/.test(head)) main = `${head} ${val}枚上`;
  else main = `${head} ${neg ? '−' : '+'}${val}枚`;
  return { main, sub };
}
// 解説の文の数字を読みやすく：「+1.0±0.2枚（見えない牌を配り直して16,000回）」→「+1.0枚（誤差±0.2・試行16,000回）」
// 前にもらった返事の「bot」を今の呼び名に替える。手を選んでいる時だけ na（ミオか私）、卓の相手や打ち比べの話は「コンピュータ」
function yobina(t, na) {
  return String(t).replace(/相手の ?bot ?/g, '相手').replace(/(^|[^A-Za-z_])( ?)bot(?![A-Za-z_])( ?)/g, (m, a, b, c, at, all) => {
    const mae = all.slice(0, at) + a, ato = all.slice(at + m.length);
    const te = !/(の|とも|相手[がはも]|全員|みんな)$/.test(mae) && (/^(の([^のが、。 ]{1,8}(?:切り|抜き)|(?:ポン|スルー|カン|大明槓)(?:$|より|のほう|が|と)|手|切り|選[びん択]|打牌|推奨|おすすめ|答え|判断|基準|弱み)|より|との差|と(違う|同じ)手)/.test(ato) || /^(は|が|なら)(?!、?([0-9０-９一二三]人|相手|人|同士|どうし|全員|みんな|打[ちっつ]))/.test(ato));
    return a + (te ? na || 'ミオ' : 'コンピュータ');
  });
}
function plainNums(t) {
  return yobina(t, '私')
    .replace(/([+−\-]?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚\s*（(?:見えない牌を配り直して|試行)?\s*([\d,]+)\s*回(?:の打ち比べ)?）/g, '$1枚（誤差±$2・試行$3回）')
    .replace(/([+−\-]?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚/g, '$1枚（誤差±$2）')
    .replace(/見えない牌を配り直して/g, '相手の手と山を作り直して');
}
// 文を「。」で1文ずつに分ける（かっこの中の「。」では分けない）
function sentences(t) {
  const out = [];
  let cur = '', depth = 0;
  for (const ch of String(t)) {
    cur += ch;
    if (ch === '（' || ch === '(') depth++;
    else if ((ch === '）' || ch === ')') && depth > 0) depth--;
    else if (ch === '。' && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const ANS_HELP = [
  '「○枚上」：その手を選ぶと、この局の収支が平均でそれだけよくなる、という意味です。',
  '「誤差 ±0.2枚」：数字のぶれ幅の目安です。いまは、差が誤差の3.5倍より大きい時だけ「差がある」と言います。この返事を書いた頃は2倍で言っていたので、結論は少し強めです。',
  '「試行8,000回」：あなたから見えない牌（相手の手牌と山）を、捨て牌や鳴きと合うように毎回作り直して、両方の手で最後まで打った回数です。',
];
const ANS_SCENE = {};   // 返事の場面の牌（依頼ごとに1回だけ数える）
function answerScene(a, rec) {
  if (ANS_SCENE[a.id]) return ANS_SCENE[a.id];
  if (!rec || rv || playing || ending || !ex || !S) return null;
  let out = null;
  try {
    if (!replayOk(rec, a.k)) throw new Error('replay');
    ex.api_set_ndecs(a.k);
    const st = readState(), me = st.players[rec.hs | 0];
    out = { status: st.status, hand: me.hand.slice(), melds: me.melds.map((m) => m.tiles.slice()), drawn: st.status === 1 ? st.pdrawn : -1, ptile: st.status === 2 ? st.ptile : -1 };
  } catch (e) { out = null; }
  restoreLive();
  if (out) ANS_SCENE[a.id] = out;
  return out;
}
function answerTiles(sc, a) {
  const box = el('div', 'ans-scene');
  const row = el('div', 'ans-row');
  const marks = {};
  const mark = (code, cls, lab) => { if (code === null || code === undefined || code < 0 || code >= 3000) return; const t = code % 1000; (marks[t] = marks[t] || []).push([cls, lab]); };
  if (a.kind !== 2) { mark(a.mine, 'mine', 'あなた'); mark(a.bot, 'bot', 'ミオ'); (a.cands || []).forEach((c) => mark(c, 'cand', '候補')); }
  const tile = (t) => {
    const w = el('span', 'ans-t');
    w.appendChild(tileEl(t, 'at'));
    const mk = marks[t];
    if (mk) { w.classList.add(mk[0][0]); w.appendChild(el('span', 'ans-lab', mk.map((x) => x[1]).join('・'))); }
    return w;
  };
  const hand = sc.hand.filter((t) => t !== sc.drawn).sort((x, y) => x - y);
  const nT = sc.hand.length + sc.melds.reduce((n, m) => n + m.length, 0);
  row.style.setProperty('--aw', nT >= 14 ? '18px' : '20px');   // 14枚が1行に収まる大きさ
  hand.forEach((t) => row.appendChild(tile(t)));
  if (sc.drawn >= 0) { row.appendChild(el('span', 'ans-gap')); row.appendChild(tile(sc.drawn)); }
  sc.melds.forEach((m) => { row.appendChild(el('span', 'ans-gap')); m.forEach((t) => { const w = el('span', 'ans-t meld'); w.appendChild(tileEl(t, 'at')); row.appendChild(w); }); });
  box.appendChild(row);
  if (sc.status === 2 && sc.ptile >= 0) box.appendChild(el('p', 'ans-cap', `ポンするかの場面：鳴ける牌は ${tileLabel(sc.ptile)}`));
  return box;
}
function openAnswer(a) {
  const done = a.status === 'answered' && typeof a.answer === 'string';
  const text = done ? a.answer : '', naru = typeof naIma === 'function' && !a.follow;   // naru＝今のミオの答えで評価し直す返事
  const secs = done ? parseAnswer(text) : [];
  const mood = done ? (naru ? naHyoka(a) : answerMood(a, text)) : 'normal';
  const rec = ARCH.hands.find((h) => h.sid === a.sid && h.n === a.n) || (a.rec && Array.isArray(a.rec.decs) ? Object.assign({ sid: a.sid }, a.rec) : null);
  const sc = done ? answerScene(a, rec) : null;
  askPanel('', (body) => {
    body.replaceChildren();
    let page = el('div', 'ansv mood-' + mood);
    const top = el('div', 'ans-top');
    top.appendChild(el('span', 'ans-kick', typeof GUIDE !== 'undefined' ? `${GUIDE.short}の解説` : '解析の返事'));
    top.appendChild(el('h2', 'ans-title', `${a.n}局目・${a.turn || '?'}巡目`));
    const wh = el('span', 'ans-when');
    wh.append(el('span', 'ans-wl', '送った日時 '), whenOf(a.t));
    top.appendChild(wh);
    page.appendChild(top);
    const hero = el('div', 'ans-hero');
    if (typeof GUIDE !== 'undefined') {
      const art = el('div', 'ans-art');
      art.innerHTML = charaSvgOf(GUIDE, false, mood, 'bust');
      hero.appendChild(art);
    }
    const bub = el('div', 'ans-bubble');
    if (done) {
      const v = answerVerdict(secs);
      if (typeof naIma === 'function' && !a.follow) bub.appendChild(naAnsAtama(a, v));   // 確かめ直した答えがあれば、それを出す
      else { bub.appendChild(el('span', 'ans-chip', '古い版の計算')); if (v) { bub.appendChild(rich('span', 'ans-verdict', v.main)); if (v.sub) bub.appendChild(rich('span', 'ans-sub', v.sub)); } }
      if (naru) naHito = { m: mood, f: (m) => { const t = hero.querySelector('.ans-art'); if (t) t.innerHTML = charaSvgOf(GUIDE, false, m, 'bust'); page0.classList.replace('mood-' + naHito.m, 'mood-' + m); naHito.m = m; } };
    } else {
      bub.appendChild(rich('span', 'ans-verdict', '返事はまだありません'));
      bub.appendChild(rich('p', 'ans-say', '返事を書くのは、いまお休みしています。送ってもらった質問は、消さずに残しています。'));
    }
    hero.appendChild(bub);
    page.appendChild(hero);
    // 1.04：横向きでは、左（固定）＝ミオと結論、右（ここだけ動く）＝あなたの質問・本文・追加の質問
    const right = el('div', 'ans-right');
    const page0 = page;
    page = right;
    if (a.q) {
      const q = el('div', 'ans-q');
      q.appendChild(el('span', 'ans-qlab', 'あなたの質問'));
      q.appendChild(rich('p', '', a.auto ? yobina(a.q) : String(a.q)));
      page.appendChild(q);
    }
    if (sc) page.appendChild(answerTiles(sc, a));
    if (done && !a.follow && typeof naIma === 'function') { page.appendChild(naAnsE(a)); page.appendChild(el('p', 'ans-mae', '前の答え')); }
    secs.forEach((x) => {
      const card = el('section', 'ans-sec' + (/比べた結果|結論/.test(x.h) ? ' res' : /理由/.test(x.h) ? ' why' : ''));
      if (x.h) card.appendChild(el('h3', '', x.h));
      sentences(plainNums(x.t)).forEach((t) => card.appendChild(rich('p', 'ans-line', t)));
      page.appendChild(card);
    });
    // この解説への質問（follow＝元の依頼の id）
    const fl = ASK.filter((x) => x.follow === a.id).sort((x, y) => String(x.t || '').localeCompare(String(y.t || '')));
    if (fl.length) {
      const th = el('section', 'ans-thread');
      th.appendChild(el('h3', '', 'この解説への質問'));
      fl.forEach((f) => {
        const q = el('div', 'ans-q');
        q.appendChild(el('span', 'ans-qlab', `あなたの質問　${whenOf(f.t)}`));
        q.appendChild(rich('p', '', String(f.q || '')));
        th.appendChild(q);
        const r = el('div', 'msay ans-fa');
        const ok = f.status === 'answered' && typeof f.answer === 'string';
        r.appendChild(mioFace('xs', ok ? f.mood : 'think'));
        const bb = el('div', 'mbub');
        if (ok) sentences(plainNums(f.answer)).forEach((t) => bb.appendChild(rich('p', 'ans-line', t)));
        else bb.appendChild(rich('p', 'ans-line', '返事はまだありません。書くのは、いまお休みしています。質問は残しています。'));
        r.appendChild(bb);
        th.appendChild(r);
        if (ok && !f.seen && db) { f.seen = true; db.doc('requests/' + f.id).update({ seen: true }).catch(() => {}); }
      });
      page.appendChild(th);
      drawAskDot();
    }
    if (ASK_ON && done && db) page.appendChild(btn('この解説について、ミオに質問する', 'big ans-more', () => openFollowAsk(a)));
    if (done) {
      const help = el('details', 'ans-help');
      help.appendChild(el('summary', '', '数字の見方'));
      const ul = el('ul');
      ANS_HELP.forEach((t) => ul.appendChild(rich('li', '', t, false)));
      help.appendChild(ul);
      page.appendChild(help);
    }
    page0.appendChild(right);
    body.appendChild(page0);
    $('ask').classList.add('ansmode');
  }, (ft) => {
    const row = el('div', 'ans-foot');
    if (rec) row.appendChild(btn('この場面を見る', 'big', () => { closeAsk(); openAskScene(rec, a); }));
    row.appendChild(btn('閉じる', 'primary big', closeAsk));
    ft.appendChild(row);
  });
  if (a.status === 'answered' && !a.seen && db) {
    a.seen = true;
    db.doc('requests/' + a.id).update({ seen: true }).catch(() => {});
    drawAskDot();
    drawAskList();
  }
}
// 返事の場面を、振り返りの画面で開く（相談した場面でも開ける）。「解説に戻る」で返事のページに戻る
function openAskScene(rec, a) {
  if (playing || ending) { openLater(() => openAskScene(rec, a)); return; }
  const K = a.k, nd = (rec.decs || []).length;
  if (!replayOk(rec, K)) { restoreLive(); flash(NO_REPLAY, 5000); return; }
  const list = realDiffRec(rec).filter((k) => k < nd);
  if (!list.includes(K)) list.push(K);
  list.sort((x, y) => x - y);
  if (rv) { rv.stop = true; rv = null; }
  const moto = ['menu', 'lobby', 'mio'].filter((id) => $(id).classList.contains('on'));   // 入った時の画面
  closeSheet();
  ['menu', 'lobby', 'mio'].forEach((id) => $(id).classList.remove('on'));
  rv = { src: 'past', moto, rec, decs: (rec.decs || []).slice(), sugs: (ima(rec).sugs || []).slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: pastLabel(rec, rec.t || a.t),
    list, pos: 0, ev: {}, seed: (Date.now() & 0x3fffffff) >>> 0, back: a };
  document.body.classList.add('review');
  loadPast(rec);
  reviewShow(list.indexOf(K));
  evRun(rv);
}
function openReviewAt(rec, K) {
  openReview('past', rec, false, () => openReviewAt(rec, K));
  if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); }
}
let pastShow = 20;
// 帳面の中の、ミオの小さい絵（飾り。状態は字で伝え、絵が届かなくても読める）
function koE(n) { const i = el('img', 'mioko'); i.src = artSrc({ src: n + '.webp' }); i.alt = ''; i.draggable = false; i.addEventListener('error', () => i.remove()); return i; }
// 見直した局を閉じた時に、見ていた行へ戻す（端末には残さない）。同じ局か＝保存先の名前と中身。一覧の中で1つに決まる時だけ戻す
let gyoMita = null;   // { id, y } y＝紙の上の端から行までの高さ
const gyoId = (h) => (h && h.sid ? `${h.sid}|${recKey(h)}` : ''), gyoKami = () => document.querySelector('#menu > .inner');
const gyoY = (e) => e.getBoundingClientRect().top - gyoKami().getBoundingClientRect().top - gyoKami().clientTop;
const gyoMie = (e) => gyoY(e) > -1 && gyoY(e) + e.offsetHeight < gyoKami().clientHeight + 1;
function gyoNo(id) { if (!id) return -1; let at = -1, n = 0; ruleHands(ARCH.hands).slice().reverse().forEach((h, i) => { if (gyoId(h) === id) { at = i; n++; } }); return n === 1 ? at : -1; }
const gyoE = (id) => [...$('pastlist').children].find((e) => e.gyo === id);
function gyoKesu() { gyoMita = null; document.querySelectorAll('#pastlist .imamita').forEach((e) => { e.classList.remove('imamita'); e.querySelector('.imaji').remove(); }); }
function gyoShirushi(e) { e.classList.add('imamita'); e.querySelector('.g b').appendChild(el('i', 'imaji', 'いま見た局')); }
function gyoHirogeru(i) { if (i < pastShow) return false; pastShow = Math.ceil((i + 1) / 20) * 20; return true; }
function gyoAkeru(h, b) {
  const id = gyoId(h), y = gyoY(b), go = () => { openReview('past', h, true, go); if (rv && rv.rec === h && gyoNo(id) >= 0) gyoMita = { id, y }; };
  go();
}
function gyoModoru(m) {
  const i = gyoNo(m.id), k = gyoKami(); if (i < 0 || $('menu').dataset.tab !== 'past') return;
  if (gyoHirogeru(i)) drawPastList();
  const e = gyoE(m.id); if (!e) return;
  gyoMita = m; gyoShirushi(e); k.scrollTop += gyoY(e) - Math.max(0, Math.min(m.y, k.clientHeight - e.offsetHeight)); e.focus({ preventScroll: true });   // 見ている間に画面の向きが替わっても、行は全部見える高さに
}
// 開いている間に一覧を書き直す時（新しい局・答えの替わり）は、見ていた行の高さと、選んでいた行をそのまま引き継ぐ
function gyoMae() {
  if (!$('menu').classList.contains('on') || $('menu').dataset.tab !== 'past') return null;
  const R = [...$('pastlist').children].filter((e) => e.gyo), f = R.find((e) => e === document.activeElement), mie = f && gyoMie(f), t = gyoKami().scrollTop, a = mie ? f : t > 0 ? R.find(gyoMie) : null;
  if (mie) gyoHirogeru(gyoNo(f.gyo));   // 選んでいた行が、新しい局に押されて「もっと見る」の先へ出る時
  return { t, id: a ? a.gyo : '', y: a ? gyoY(a) : 0, f: f ? f.gyo : '' };
}
function gyoAto(m) {
  if (gyoMita) { const e = gyoNo(gyoMita.id) < 0 ? null : gyoE(gyoMita.id); if (e) gyoShirushi(e); else gyoMita = null; }
  if (!m) return; const k = gyoKami(), a = gyoNo(m.id) < 0 ? null : gyoE(m.id), f = gyoNo(m.f) < 0 ? null : gyoE(m.f);
  k.scrollTop = m.t; if (a) k.scrollTop += gyoY(a) - m.y; if (f) f.focus({ preventScroll: true });
}
function drawPastList() {
  const box = $('pastlist');
  if (!box) return;
  const mae = gyoMae();
  box.replaceChildren();
  const hands = ruleHands(ARCH.hands).slice().reverse();
  if (!hands.length) {   // この端末に無いだけなのか、まだ1局も無いのかを分ける
    const zero = !dbYomi && dbEnd && !((db || NUSHI.me) && !G.lifetime) && !statHands().length;
    const p = el('p', 'chz' + (zero ? '' : ' mada')); p.appendChild(el('b', '', 'この端末で見直せる局はありません。'));
    if (zero) { p.appendChild(el('span', '', '1局打つと、ここに出ます。')); p.classList.add('koe'); p.prepend(koE('mio_matsu')); }
    box.appendChild(p); return;
  }
  if (typeof naIma === 'function') naPastHead(box);
  hands.slice(0, pastShow).forEach((h) => {
    const nd = realDiffRec(h).length, na = ayaOf(h).length, d = h.delta ? h.delta[h.hs | 0] : 0;
    const b = sxRow(`${whenOf(h.t)}　${h.n}局目`, `ミオと違う選択 ${nd}${typeof naIma === 'function' && naDame(h) ? '（前の答え）' : ''}`, () => gyoAkeru(h, b)); b.gyo = gyoId(h);
    if (na) b.appendChild(el('span', 'fuda', `怪しい手 ${na}`));
    b.appendChild(sujiMai(d));
    b.appendChild(el('span', 'ar', '›'));
    box.appendChild(b);
  });
  if (hands.length > pastShow) box.appendChild(sxMore(hands.length - pastShow, '局', () => { const n = pastShow; pastShow += 20; drawPastList(); tashitaHe([...box.children].filter((e) => e.gyo !== undefined)[n], gyoKami()); }));
  gyoAto(mae);
}

// ---- ロビーと「教えて！ミオ先生」（12/12） ----
// ロビー：起動したときと、成績と設定の「ロビーへ」から。月待（ロケット5等3麻）・ミオ先生・成績と設定。ほかのルールは準備中
// ミオ先生：章の一覧 → 章（ミオのあいさつ・節・表・牌の例・この章のポイント）。中身は mio.js（MIO_BOOK）。読んだ章は、この端末に印を残す
const MIO_KEY = 'rocket5_mio_read';
function mioRead() { try { return JSON.parse(localStorage.getItem(MIO_KEY) || '{}') || {}; } catch (e) { return {}; } }
// 「読んだ」：章の終わりのボタンを押す、確かめ問題を全部答える、章のいちばん下から離れる、のどれか。前に付いた「読んだ」はそのまま
// rocket5_mio_ima（最後に開いた章）は、1.06.177 へ戻した時のために書き続ける。しおりが無い時だけ読む
const MIO_IMA_KEY = 'rocket5_mio_ima';
function mioIma(n, rd) { try { const s = localStorage.getItem(MIO_IMA_KEY), i = s === null || s === '' ? -1 : +s; return Number.isInteger(i) && i >= 0 && i < n && !rd[i] ? i : -1; } catch (e) { return -1; } }
function mioHiraku(i) { try { localStorage.setItem(MIO_IMA_KEY, String(i)); } catch (e) { /* 保存できなくても読める */ } }
function mioMark(i) { try { const r = mioRead(); r[i] = 1; localStorage.setItem(MIO_KEY, JSON.stringify(r)); const m = shioriRead(); if (m[i]) { delete m[i]; localStorage.setItem(SHIORI_KEY, JSON.stringify(m)); } } catch (e) { /* 保存できなくても読める */ } }
// しおり：読み終えていない章の、読んでいた所。{ 章: { s 節（0＝冒頭）, d その節の中の割合, t 時刻 } }。端末に置く（ログインしていれば、控え hikae.js に入る）。割合で持つので、画面の向きや大きさが変わっても同じ所へ戻る
const SHIORI_KEY = 'tsuki.shiori.v1';
function shioriRead() {
  const o = {};
  try { const v = JSON.parse(localStorage.getItem(SHIORI_KEY) || '{}'); if (v && typeof v === 'object') Object.keys(v).forEach((k) => { const x = v[k]; if (/^\d+$/.test(k) && x && Number.isInteger(x.s) && x.s >= 0 && x.d >= 0 && x.d <= 1 && Number.isFinite(x.t)) o[k] = { s: x.s, d: x.d, t: x.t }; }); } catch (e) { /* 読めなければ、しおり無し */ }
  return o;
}
const shioriSusumu = (x) => !!x && (x.s > 0 || x.d > 0);   // 冒頭より先へ読んだ
// いま挟んである1つ（無ければ -1）。先へ読んだ章を、開いただけの章より先に選ぶ
function shioriIma(n, rd) {
  const m = shioriRead(); let p = -1;
  for (let i = 0; i < n; i++) if (m[i] && !rd[i] && (p < 0 || (shioriSusumu(m[i]) !== shioriSusumu(m[p]) ? shioriSusumu(m[i]) : m[i].t > m[p].t))) p = i;
  return p >= 0 ? p : mioIma(n, rd);
}
const shioriNa = (c, x) => { const k = c.lessons.length; return !x || !x.s ? '冒頭' : x.s <= k ? c.lessons[x.s - 1].t : x.s === k + 1 ? 'この章のポイント' : '確かめ問題'; };
let shiCi = -1, shiUgo = false, shiT = 0;   // 開いている章、開いてから自分で動かしたか
const shiBox = () => { const b = $('miobody'), m = $('mio'); return m.scrollHeight - m.clientHeight > 1 && getComputedStyle(b).overflowY === 'visible' ? m : b; };
const shiTop = (e, s) => e.getBoundingClientRect().top - (s.id === 'mio' ? 0 : s.getBoundingClientRect().top) + s.scrollTop;
function shioriKaku() {
  clearTimeout(shiT); shiT = 0;
  const s = shiBox();
  if (shiCi < 0 || mioRead()[shiCi] || !s.clientHeight) return;
  const m = shioriRead(), a = m[shiCi];
  let x = a ? { s: a.s, d: a.d } : { s: 0, d: 0 };
  if (shiUgo) {
    const y = s.scrollTop + 12;
    x = { s: 0, d: 0 };
    document.querySelectorAll('#miobody [data-s]').forEach((e) => { const p = shiTop(e, s); if (p <= y) x = { s: +e.dataset.s, d: Math.max(0, Math.min(1, (y - 12 - p) / (e.offsetHeight || 1))) }; });
    if (!x.s) x.d = s.scrollTop > 40 ? Math.min(1, s.scrollTop / s.scrollHeight) : 0;   // 冒頭は、少し動いただけなら冒頭のまま
  }
  m[shiCi] = { s: x.s, d: Math.round(x.d * 1000) / 1000, t: Date.now() };
  try { localStorage.setItem(SHIORI_KEY, JSON.stringify(m)); } catch (e) { /* 保存できなくても読める */ }
}
// 章を離れる時。いちばん下まで読んでいたら「読んだ」
function shioriHanasu() {
  if (shiCi < 0) return;
  const s = shiBox(), ci = shiCi, sue = s.scrollHeight - s.clientHeight;
  if (s.clientHeight && sue > 40 && s.scrollTop >= sue - 4 && (shiUgo || shioriSusumu(shioriRead()[ci]))) mioMark(ci); else shioriKaku();
  shiCi = -1; shiUgo = false;
}
let shiAto = 0, shiW = 0;
function shioriModosu(x) {   // しおりの所へ動かし、右の余白に絵を挟む
  const s = shiBox(), es = [...document.querySelectorAll('#miobody [data-s]')], e = x.s ? es[Math.min(x.s, es.length) - 1] : null;
  document.querySelectorAll('#miobody .shiori').forEach((y) => y.remove());
  s.scrollTop = e ? Math.max(0, shiTop(e, s) + (x.d ? x.d * e.offsetHeight : -10)) : x.d * s.scrollHeight;
  if (e) { const y = shioriE('sec'); y.style.top = x.d ? `${Math.round(x.d * e.offsetHeight)}px` : '-6px'; e.appendChild(y); }
}
function shioriHiraku(ci) {
  const x = shioriRead()[ci];
  shiBox().scrollTop = 0;
  if (!mioRead()[ci] && shioriSusumu(x)) shioriModosu(x);
  shiCi = ci; shiUgo = false; shiAto = shiBox().scrollTop; shiW = innerWidth;
  shioriKaku();
}
// 読んでいる間に向きを替えたら、動く枠が替わって頭へ戻るので、しおりの所へ戻す
function shioriMuki() {
  if (shiCi < 0 || innerWidth === shiW) return;
  shiW = innerWidth; clearTimeout(shiT); shiT = 0;
  const x = shioriRead()[shiCi];
  if (!mioRead()[shiCi] && shioriSusumu(x)) shioriModosu(x);
  shiUgo = false; shiAto = shiBox().scrollTop;
}
function shioriScroll() { if (shiCi < 0) return; if (Math.abs(shiBox().scrollTop - shiAto) > 1) shiUgo = true; if (!shiT) shiT = setTimeout(shioriKaku, 400); }
// しおりの絵
const SHIORI_SVG = '<svg aria-hidden="true" viewBox="0 0 20 48" preserveAspectRatio="none"><defs><linearGradient id="silk" x2="1" y2="0"><stop stop-color="#104b47"/><stop offset=".38" stop-color="#31897a"/><stop offset="1" stop-color="#12534b"/></linearGradient></defs><path d="M1 -1H19V46L10 39 1 46Z" fill="url(#silk)" stroke="#14534c" stroke-width=".8"/><path d="M3 0V42L10 36.5 17 42V0" fill="none" stroke="#f1d490" stroke-width=".8"/><path d="M13.8 24.8A5.6 5.6 0 1 1 9.9 15a5.6 5.6 0 0 0 3.9 9.8" fill="#f7db98"/><path d="M13 15l.7 2.2 2.3.8-2.3.8-.7 2.2-.7-2.2L10 18l2.3-.8z" fill="#fff3c7"/></svg>';
function shioriE(id) { const e = el('span', 'shiori'); e.setAttribute('aria-hidden', 'true'); e.innerHTML = SHIORI_SVG.replaceAll('silk', 'silk' + id); return e; }
// 確かめ問題の答え（章-問の番号 → 1＝正解、0＝はずれ。最初に答えたものを残す）
const MIOQ_KEY = 'rocket5_mio_quiz';
function mioQuiz() { try { return JSON.parse(localStorage.getItem(MIOQ_KEY) || '{}') || {}; } catch (e) { return {}; } }
function mioQuizSave(key, ok) { try { const r = mioQuiz(); if (!(key in r)) r[key] = ok ? 1 : 0; localStorage.setItem(MIOQ_KEY, JSON.stringify(r)); } catch (e) { /* 保存できなくても答えられる */ } }
// 12/13：第一章を書き直し（読んだ印と問題の記録を消す）、最終章の前に第六章（オープンリーチ）を入れた（最終章の印を 5→6 に移す）。1回だけ
function mioMigrate() {
  try {
    if (+(localStorage.getItem('rocket5_mio_v') || 0) >= 2) { mioReset(3, [1]); mioReset(4, [2]); mioReset(5, [3]); mioReset(6, [4]); return; }
    const r = mioRead(), nr = {};
    Object.keys(r).forEach((k) => { const i = +k; if (i === 0) return; nr[i === 5 ? 6 : i] = r[k]; });
    localStorage.setItem(MIO_KEY, JSON.stringify(nr));
    const q = mioQuiz(), nq = {};
    Object.keys(q).forEach((k) => { const [ci, qi] = k.split('-').map(Number); if (ci === 0) return; nq[`${ci === 5 ? 6 : ci}-${qi}`] = q[k]; });
    localStorage.setItem(MIOQ_KEY, JSON.stringify(nq));
    localStorage.setItem('rocket5_mio_v', '2');
  } catch (e) { /* 保存できなくても読める */ }
  mioReset(3, [1]);
  mioReset(4, [2]);
  mioReset(5, [3]);
  mioReset(6, [4]);
}
// 書き直した章の、読んだ印と問題の記録を消す（ver＝この版の番号、chs＝章の番号の並び）。1回だけ
function mioReset(ver, chs) {
  try {
    const cur = +(localStorage.getItem('rocket5_mio_v') || 0);
    if (cur >= ver) return;
    const r = mioRead();
    chs.forEach((i) => { delete r[i]; });
    localStorage.setItem(MIO_KEY, JSON.stringify(r));
    const q = mioQuiz();
    Object.keys(q).forEach((k) => { if (chs.includes(+k.split('-')[0])) delete q[k]; });
    localStorage.setItem(MIOQ_KEY, JSON.stringify(q));
    localStorage.setItem('rocket5_mio_v', String(ver));
  } catch (e) { /* 保存できなくても読める */ }
}
function mioQuizEl(ci, quiz) {
  const sec = el('section', 'mquiz');
  sec.append(el('h3', '', '確かめ問題'), rich('p', 'mbsub', 'ロケット五等の卓で打つ時の答えを選んでください。'));
  quiz.forEach((q, qi) => {
    const card = el('div', 'mq');
    card.appendChild(rich('p', 'mqq', `問${qi + 1}　${q.q}`));
    if (q.tiles) card.appendChild(mioBlock(['tiles', q.tiles]));
    const chs = el('div', 'mqch');
    const res = el('div', 'mqres');
    q.ch.forEach((t, k) => {
      const b = rich('button', 'mqbtn', t);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (card.classList.contains('done')) return;
        card.classList.add('done');
        const ok = k === q.ans;
        mioQuizSave(`${ci}-${qi}`, ok);
        if (sec.querySelectorAll('.mq.done').length === quiz.length) mioMark(ci);
        [...chs.children].forEach((x, j) => { x.disabled = true; if (j === q.ans) x.classList.add('right'); else if (j === k) x.classList.add('wrong'); kotaeFuda(x, j, k, q.ans); });
        mioKao(ok ? 'good' : 'sad');
        const tx = el('p', 'mqrt');
        tx.append(el('b', ok ? 'ok' : 'ng', ok ? '正解！' : 'ざんねん'), richText(el('span'), `　${q.why}`));
        res.replaceChildren(mioFace('xs', ok ? 'good' : 'sad'), tx);
      });
      chs.appendChild(b);
    });
    card.appendChild(chs);
    card.appendChild(res);
    sec.appendChild(card);
  });
  return sec;
}
// 答えた後の印：正しい方に ○、選んで外れた方に ×。自分が選んだ方には「あなたの答え」の札
function kotaeFuda(b, i, my, ok) {
  if (i === ok) b.prepend('○ '); else if (i === my) b.prepend('× ');
  if (i === my) { const f = el('span', 'mfuda'); f.appendChild(el('i', '', 'あなたの答え')); b.appendChild(f); }
}
function mioBust(mood) {
  const f = el('span', 'mbust');
  if (typeof GUIDE !== 'undefined') f.innerHTML = charaSvgOf(GUIDE, false, mood, 'bust');
  return f;
}
function mioFace(cls, mood) {
  const f = el('span', 'mioface' + (cls ? ' ' + cls : ''));
  if (typeof GUIDE !== 'undefined') { f.style.setProperty('--c', GUIDE.color); f.innerHTML = charaSvgOf(GUIDE, true, mood); }
  return f;
}
// 文を、語のまとまり（「|」で区切る）ごとに折り返さない塊にする。日本語は語の途中でも折り返すので、「要／点」のように1字だけ次の行に落ちるのを防ぐ（1.05）
// 1.05：日本語の文に、語のまとまりの切れ目（'|'）を入れる。助詞（は・が・を・に・で・と・も・の）と「、」のあとで切る（前が仮名でない語のときだけ）
function autoPhr(text) {
  return String(text).replace(/([^ぁ-ゖ|])([はがをにでともの]、?)(?=[^ぁ-ゖ、。）」|])/g, '$1$2|').replace(/、(?=[^|])/g, '、|');
}
function phr(text) {
  const f = document.createDocumentFragment();
  String(text).split('|').forEach((w) => { if (w) f.appendChild(el('span', 'phr', w)); });
  return f;
}
// ---- 受付（レイ）：卓を選んで打つ。待ち席（常連）：同じ卓でもう一度打つのと、レイの話。ミオの席：習う・振り返る。場所は、押した時だけ替わる。どこからでも、残りの2つへ1回で行ける。形は uketsuke.css ----
//   卓を足す時は TAKU に1つと、暖簾の絵 noren_<id>.svg を足す（書き出しの一覧 build_site.sh にも）。tag＝暖簾に添える一言、soon＝まだ打てない（押せない）、
//   narau＝習うを押した時の動き（mio＝そこにミオがいる。入口の名前が「ミオに習う」になる）、furi＝振り返るがある（どちらも無ければ「準備中」）、play＝打つを押した時の動き（無ければ今の卓へ）、
//   jo＝卓の今の様子（無ければ五等の goJo）。夜話は、待ち席で休んでいる時にレイが話しかける（yasumu）。レイを押しても開ける
//   sosa＝選べる操作、ana＝落とし穴、q＝思い出す5問（ルールの違い3問、打ち方2問）、p＝打ち方の要点（h 見出し・w わけ・c 変わる条件）。答えと結論は研究ノートに合わせる
const kakuSu = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('ja-JP');
let takuNow = '';   // 選んでいる卓（空＝まだ決めていない。初めて描く時に決める）
const TAKU = [{ id: 'go5', name: 'ロケット五等', col: '#e2b46a', mio: true, narau: () => pageTo(() => openMio(-1)), furi: true,
  q: [
    { t: '子の満貫をツモ。1人からもらう枚数は？', a: ['ロンと同じ枚数', 'ロンの半分'], ok: 0, why: '2人から、ロンと同じ枚数を1人ずつもらいます。' },
    { t: 'オープンリーチは、リーチ込みで何翻？', a: ['2翻', '3翻'], ok: 0, why: 'リーチ込みで2翻。リーチの時に出すチップは3枚です（ふつうのリーチは1枚）。ダブルリーチと重なった時は、合わせて3翻です。' },
    { t: '流局した時の、テンパイ料の合計は？', a: ['5枚', '10枚'], ok: 1, why: '合計10枚。子の満貫の8枚より大きいです。' },
    { t: '最初のテンパイ。ずっとダマで構えるのと、優位なのは？', a: ['ずっとダマ', '即リー'], ok: 1, why: '待ちが悪くても、ずっとダマで構えるよりは、即リーが優位です。' },
    { t: '先制で、相手の傾向は分からない。オープンは、見た目枚数で何枚から？', a: ['7枚以上', '10枚以上'], ok: 1, why: '10枚以上からです。9枚はどちらでも、8枚以下はふつうのリーチです。' },
  ],
  sosa: 'リーチ、オープンリーチ、ポン、カン、北を抜く、見逃し（リーチの後も）。チーはありません。北は、設定で自動にもできます。',
  ana: '相手のオープンリーチの待ち牌は切れません（オープンした人がフリテンなら切れます）。手牌がそれだけになると、手詰まり放銃で役満払いです（2人のオープンに当たるなら、振る相手を選びます）。ポンした牌と同じ牌は、すぐには切れません。',
  p: [
    { h: 'テンパイしたら、即リーです', w: '待ちが悪くても、ずっとダマで構えるよりは、即リーが優位です。', c: '見た目枚数で待ちが3枚以下、相手のリーチは無し、崩せば進む牌が38枚以上。3つ揃ったら、聴牌を崩すほうが優位です。ただし、待ちがちょうど3枚の時、待ちが広がる牌が31枚以上で、広がった先が9枚以上なら、崩さずダマで手替わりを待ちます。待ち1〜2枚の同じ形も、ダマで待ちます（崩すとの差は、まだ傾向です）。' },
    { h: '先制のオープンは、見た目枚数で10枚から', w: '期待は当然ツモる事で、2人からチップを取りに行きます。', c: '2人とも、オープンにも現物で降りる人なら、見た目枚数で7枚から開けます。見分けが付かないうちは、10枚からです。' },
    { h: 'リーチ1件なら、降り切らない', w: '降りていても、ツモられれば、素点と祝儀は放銃と同じ枚数を払います。', c: '一向聴なら自分のツモがあと1回、二向聴ならあと4回になったら、危ない牌は切らず、安全な牌だけで手を進めます。三向聴以上なら、そこで降ります。オープンリーチを受けた時は別です。' },
  ] },
// DUO も別のページ（duo/）。作りはザンと同じで、日（緑ぽっちの日・虹の日）は中で選ぶ
{ id: 'duo', name: 'DUO', naka: { ask: ['DUO の卓の中で見られます', '対局中に「迷った」を押すと、|局の後に2つの手を打ち比べます'] }, col: '#83bdb5', get soon() { return typeof duoRobi !== 'function'; }, get tag() { return this.soon ? '支度中' : ''; },
  miru: (k) => typeof ZFU !== 'undefined' && ZFU.hiraku(k, '', 'duo'), play: (e) => duoIku(e),
  jo() {
    const z = duoRobi();
    return { mid: !!z.live, half: false, fumei: z.fumei, ato: z.ato, sub: z.fumei ? '読み込めません' : z.live ? `${z.live}の途中` : z.n ? `東南戦　通算 ${kakuSu(z.kei)}` : '東南戦の半荘' };
  } },
// ザンは別のページ（zanrobi.js の口で開く）。口が無い版では「準備中」のまま押せない。五等の記録・通算は出さない
{ id: 'zan', name: 'ザン', col: '#d18580', get soon() { return typeof zanRobi !== 'function'; }, get tag() { return this.soon ? '支度中' : ''; },
  narau: () => zanIku(null, 'zan/?mondai=1'), miru: (k) => typeof ZFU !== 'undefined' && ZFU.hiraku(k), play: (e) => zanIku(e),
  jo() {
    const z = zanRobi();
    return { mid: !!z.live, half: false, fumei: z.fumei, ato: z.ato, sub: z.fumei ? '読み込めません' : z.live ? `${z.live}の途中` : z.n ? `東南戦　通算 ${kakuSu(z.kei)}枚` : '東南戦の半荘' };
  } }];
// 選んだ卓は、ほかのページから戻っても、開き直しても同じにする（開き直した後は、最後に打った卓）
const TAKU_KEY = 'tsuki.robi.taku', BA_KEY = 'tsuki.robi.ba', ROBI_KEY = 'tsuki.robi.oboe';   // この窓の間の、選んでいる卓と居る所。端末に残すのは ROBI_KEY だけ（taku＝最後に打った卓、yo＝レイが最後に話しかけた日、yonda＝終わりまで読んだ夜話の題、yomi＝読みかけの夜話と段）
function robiOboe(o) {
  let a = null; try { a = JSON.parse(localStorage.getItem(ROBI_KEY)); } catch (e) { /* 壊れた覚えは、無い事にする */ }
  if (!a || typeof a !== 'object' || Array.isArray(a)) a = {}; if (!Array.isArray(a.yonda)) delete a.yonda; if (!a.yomi || typeof a.yomi !== 'object' || Array.isArray(a.yomi)) delete a.yomi;
  if (o) { Object.assign(a, o); try { localStorage.setItem(ROBI_KEY, JSON.stringify(a)); } catch (e) { /* 覚えられなくても打てる */ } }
  return a;
}
const takuUteru = (id) => TAKU.some((x) => x.id === id && !x.soon);
function takuBack() { let v = ''; try { v = sessionStorage.getItem(TAKU_KEY); } catch (e) { /* 覚えていない */ } takuNow = [v, robiOboe().taku].find(takuUteru) || TAKU[0].id; }
function takuPick(id) { takuNow = id; try { sessionStorage.setItem(TAKU_KEY, id); } catch (e) { /* 覚えられなくても選べる */ } }
const TAKU_JUN = ['zan', 'duo', 'go5'].map((id) => TAKU.find((x) => x.id === id));   // 並べる順。前に打った卓が替わっても、場所は替えない
const BA = { uke: '受付', machi: '待ち席', mio: 'ミオの席' };
let ba = 'uke', owaTaku = '';   // 居る所。習う・振り返る・設定からは、居た所へ戻る。卓からは、いつも待ち席へ。owaTaku＝いま打ち終えた卓（待ち席を離れるまで）
const modoJi = () => '‹ ' + BA[ba];
function robiBa(b) { ba = b; owaTaku = ''; takuSai = ''; try { if (b === 'uke') sessionStorage.removeItem(BA_KEY); else sessionStorage.setItem(BA_KEY, b); } catch (e) { /* 覚えられない時は、受付に戻る */ } }
function robiHe(b) { yobuSumi = false; robiBa(b); openLobby(); if (b === 'mio' && window.SHIGUSA) SHIGUSA.mio(document.querySelector('#lobby .fumio')); }
function machiModori(id) { robiBa('machi'); owaTaku = id; openLobby(); }   // 打ち終えて待ち席から見に来た帳面を閉じた時
function robiTatsu(id) { takuPick(id); robiBa('machi'); robiOboe({ taku: id }); }   // 卓へ立つ時
// 選んでいる卓と、その卓へ行く（受付の「打つ」と、帳面の右上の釦で同じ）
function takuIma() { if (!takuNow) takuBack(); return TAKU.find((x) => x.id === takuNow) || TAKU[0]; }
// 読めない打ちかけがある卓は、1回めの押しでは読み直すだけ（読めても、そのまま始めない）。まだ読めず、その記録を別の名前で取っておけた時だけ、次の押しで新しく打てる。出した後で記録が替わっていた時も、進まずに出し直す
const takuMita = {};   // いま画面に出している、卓ごとの打ちかけの印
let takuSai = '', takuSaiAt = 0;      // 読み直しても読めなかった卓と、そう出した時
const takuDasu = (r, jo) => { takuMita[r.id] = jo.ato; return jo; };
const takuSue = (r, jo, t) => (jo.fumei ? (takuSai === r.id ? '新しく打つ' : '再確認') : t);
const takuOmote = () => $('lobby').classList.contains('on') && !furiMen && (ba === 'uke' || ba === 'machi');
function takuTomaru(r, e) {
  const jo = r.jo(), onaji = takuMita[r.id] === jo.ato, n = (e && e.timeStamp) || performance.now();
  if (onaji && jo.fumei && takuSai === r.id && n - Math.max(takuSaiAt, oshiMae) < 1200) { takuSaiAt = n; return true; }   // 「再確認」を押し続けた指で、新しい半荘を始めない。前の押しから1.2秒空くまで受けない
  if (onaji && (!jo.fumei || takuSai === r.id)) { takuSai = ''; return false; }
  if (takuOmote()) { const yo = jo.fumei && onaji && robiYokeru(r.id); takuSai = yo ? r.id : ''; takuSaiAt = performance.now(); pageMa(); drawLobby(); if (jo.fumei && onaji) { flash(yo ? `${r.name}の読めない記録は、消さずに取っておきました` : `${r.name}の読めない記録を取っておけないので、新しく打てません`, 8000); $('flash').style.zIndex = 31; } } else { robiBa('uke'); pageTo(openLobby); }
  return true;
}
// ほかの頁や別の窓から戻った時、受付と待ち席の暖簾が古ければ出し直す
function takuMinaosu() { if (takuOmote() && TAKU_JUN.some((x) => x.jo && !x.soon && takuMita[x.id] !== undefined && takuMita[x.id] !== x.jo().ato)) { takuSai = ''; drawLobby(); } }
function takuHe(r, e) { if (!r.play) { toTable(e); return; } if (takuTomaru(r, e)) return; robiTatsu(r.id); haiTatsu(r.id, r.id === 'zan' ? zanRobi : duoRobi); r.play(e); }
// 帳面の右上の釦の字。打ちかけが無い時は「戻る」と言わない。見ている記録と選んでいる卓が違う時は、行き先の名前を書く
function takuJi(kara) { const r = takuIma(); if (r.jo && !r.soon && takuDasu(r, r.jo()).fumei) return '受付へ'; return kara && r.id !== furiTaku ? `${r.name}の卓へ` : (r.jo ? r.jo() : goJo()).mid || (!r.play && rv) ? '卓に戻る' : 'この卓で打つ'; }
// 五等の卓の今の様子：mid＝つづきから、half＝途中の局がある、sub＝打つの下の一言
function goJo() {
  const mid = S && (G.handNo > 1 || G.decs.length > 0 || haiMita()), half = handHalf();
  return { mid, half, sub: mid ? (S.status > 0 ? `${G.handNo}局目の途中` : `${G.handNo}局目まで終了`) : '1局ずつ精算' };
}
// 画面が替わった直後の 0.35 秒は押しても効かない（二度押しの2打めが、次の画面の同じ場所に当たらないように）。キーボード（場所が 0,0）は受ける
let pageAt = 0;
//   pageEnd：押し続けている間は、止むまで延ばす（次の画面の同じ場所に別の釦が来るため。長くてもここまで）
let pageEnd = 0, oshiAt = -9999, oshiMae = -9999;   // oshiMae＝1つ前に触れた時
//   onajiAt：画面を替えた押しと同じ所（48px まで）だけは、もう少し長く0.7秒まで受けない（「卓を選ぶ」の2打めで、五等の暖簾に入らないように）。ほかの所と、戻る釦（続けて押して2つ戻る）は0.35秒のまま
let onajiAt = 0, oshiX = -999, oshiY = -999, kaeX = -999, kaeY = -999;
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { oshiX = e.clientX; oshiY = e.clientY; oshiMae = oshiAt; oshiAt = e.timeStamp; }, { capture: true, passive: true });
function pageGuard(e) {
  const n = Math.min(performance.now(), e.timeStamp || Infinity), onaji = n < onajiAt && Math.hypot(e.clientX - kaeX, e.clientY - kaeY) <= 48 && !e.target.closest('#tolobby, #mioclose, .fumodo, .zfb'); if (!(n < pageAt || onaji) || !(e.clientX || e.clientY)) return;
  if (n < pageAt) pageAt = Math.max(pageAt, Math.min(n + 400, pageEnd)); if (onaji) onajiAt = Math.max(onajiAt, Math.min(n + 500, pageEnd));
  e.stopPropagation(); e.preventDefault();
}
function pageMa() { flashOwari(); const n = performance.now(); pageAt = n + 350; onajiAt = n + 700; kaeX = oshiX; kaeY = oshiY; pageEnd = pageAt + SHEET_MAX; }
function pageTo(open) { shioriHanasu(); ['lobby', 'mio', 'menu', 'jugyou'].forEach((id) => { if ($(id)) $(id).classList.remove('on'); }); pageMa(); open(); }
// 卓へ。「打つ」を押した場所に手牌が来るので、次の局へと同じ守り（renda）を掛ける
// 配牌の場面（haipai.js）に渡す物。卓・親の席・ドラ表示牌を、いまの局から出す（席の側：手前＝自分、右＝下家、奥＝空いた席、左＝上家）
//   山の分け方・表示牌と取る牌の場所は、haipai.js の KATACHI
function haipaiO(na, taku) { const oya = [0, 1, 3][(S.dealer - G.human + 3) % 3]; return { na, taku, oya, te: 12, dora: S.dora.slice(0, 2), zu: () => (PAI.img ? PAI.img[0] : null), masu: (t) => SPRITE.pos[tileName(t)] }; }
// 五等：1局目は受付の後ろで始まっているので、卓に着いた時に配る。同じ局では、読み直しても、受付と行き来しても、もう配らない
const HAIPAI_KEY = 'mj-haipai';
// この局の配牌を、卓でもう見たか。見ていれば、まだ1枚も切っていなくても「つづきから」（同じ手に戻るので）。oku＝見た印を残す
function haiMita(oku) { const k = [G.sid, G.seed].join(':'); try { if (oku && S && G.handNo === 1) localStorage.setItem(HAIPAI_KEY, k); return localStorage.getItem(HAIPAI_KEY) === k; } catch (e) { return false; } }
function haipaiGo5() {
  if (!window.KUBARU || !(G.speed > 0) || !S || S.status <= 0 || S.status === 9 || playing || G.handNo !== 1 || G.decs.length) return false;
  const k = [G.sid, G.seed].join(':');
  try { if (localStorage.getItem(HAIPAI_KEY) === k) return false; localStorage.setItem(HAIPAI_KEY, k); } catch (e) { return false; }   // 残せない端末では配らない（開くたびに配ってしまうため）
  miseYame(); KUBARU.taku(null, () => { if (window.EN) EN.hajime(900); settle(0, null); });
  return true;
}
// 打ちかけの局へ入る時：待たせていた自動の北抜きを、手牌が見える前に済ませる（見えてから抜くと、その間の0.4秒ほどの押しが黙って消える）。配牌の動きがある時は、前のとおり、配り終えてから抜く
function nukiSumasu() {
  if (playing || ending || !S || S.status !== 1 || !(swAuto() >= 7000)) return;
  const sp = G.speed; G.speed = 0; try { swStep(); } finally { G.speed = sp; }
}
function toTable(e) {
  robiTatsu('go5'); if (flashUra === 'go5') $('flash').style.zIndex = '';   // 五等の記録の知らせは、卓へも持っていく
  renStart(e);
  noren();
  pageTo(() => { if (rv) { rv.moto = null; reviewClose(false); } else if (S) { draw(); const kubaru = haipaiGo5(); haiMita(true); if (!kubaru) { nukiSumasu(); if (window.EN) EN.hajime(900); } hairiSig = handSig; }
    if (takuShirase) { const k = takuShirase; takuShirase = null; flash(...k); } });
}
// 成績・解析・見直しと設定を、決めた項目から開く。kara＝どこから（furi＝「振り返る」。戻る先が暖簾になり、項目から設定を外す）
function openMenuAt(t, kara) {
  pageTo(() => {
    const m = $('menu'); m.dataset.kara = kara || '';
    m.setAttribute('aria-label', kara ? '振り返る' : '設定'); $('tolobby').textContent = kara ? '‹ 戻る' : modoJi();
    $('menuclose').textContent = takuJi(kara); $('menuclose').hidden = !kara;   // 設定からは「〜へ」で来た所へ戻るだけ。卓へ行く釦は、帳面の時に出す
    const a = $('start'); if (a && !kara && !a.childElementCount) a.append(robiImg('sthei', 'bg_hitoyasumi.webp'), robiImg('stkoko', 'koko_settei.webp'));
    openMenu(); menuTab(t); if (!kara && window.SHIGUSA) SHIGUSA.koko(a && a.querySelector('.stkoko'));
  });
}
// 途中の局がある（自分で1回でも決めた、まだ記録に入っていない局）
// 新しい対局の始まり（この対局の通算・親・本場・供託を初めに戻す。成績の通算と記録は残る）
//   局の番号も1に戻るので、番号で覚えている物（局の後の計算・申告の画面・ドラの強調）は忘れる
function newTaku() {
  Object.assign(G, { sid: newSid(), handNo: 0, dealer: 0, honba: 0, kyotaku: 0, totals: [0, 0, 0], chunk: [], chunkNo: 0, last: null });
  AUTO = { hand: -1, list: [], res: {}, big: [], neg: [], running: false, done: false, token: AUTO.token + 1, prompted: false };
  TRIV = { hand: -1, n: -1, list: [] }; declPg = {}; doraSig = '';
}
function handHalf() { return !!S && !handSaved(G) && G.decs.some((c, i) => !swAutoAt(i)); }
// 途中の局をやめて、同じ局数・親・本場から配り直す。やめた局は通算にも記録にも入らないので、先に1回だけ確かめる
function newHandAsk(e) {
  const w = el('div', 'rbkiku'), d = el('div', ''), row = el('div', 'row'), ura = [...$('lobbybody').children], moto = e && e.currentTarget;
  d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', `${G.handNo}局目を途中でやめますか`);
  const p = el('p', '', 'やめた局は、通算にも記録にも入りません。親・本場・供託はそのままで、配り直します。');
  const no = robiMk('button', '', () => tojiru()), ok = robiMk('button', 'yaru', (ev) => { toTable(ev); G.handNo--; startHand(false); });
  const tojiru = () => { pageMa(); w.remove(); ura.forEach((x) => { x.inert = false; }); if (moto) moto.focus({ preventScroll: true }); };
  no.textContent = 'やめない'; ok.textContent = 'やめて新しく打つ';
  w.addEventListener('mousedown', (e) => { if (!e.target.closest('button')) e.preventDefault(); });   // 釦の外を押しても、焦点は釦に残す
  w.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); tojiru(); } else if (ev.key === 'Tab') { ev.preventDefault(); (document.activeElement === no ? ok : no).focus({ preventScroll: true }); } else if (ev.repeat && (ev.key === 'Enter' || ev.key === ' ')) ev.preventDefault(); });
  row.append(no, ok); d.append(el('b', '', `${G.handNo}局目を途中でやめますか`), p, row); w.appendChild(d);
  pageMa();
  ura.forEach((x) => { x.inert = true; });   // 出ている間、後ろは押せない
  $('lobbybody').appendChild(w); no.focus({ preventScroll: true });
}
function openLobby() { swIn = false; furiMen = ''; haiOwari(); pageMa(); const t = ba === 'machi' && owaMiru(); drawLobby(); $('lobby').classList.add('on'); haiKimeru(t); }   // 居る所を開く
// ---- 待ち席：レイがお茶とおしぼりを運んだ席。離れるまで、絵は替わらない ----
const HAIZEN = { e: 'rei_haizen.webp', kotoba: 'お茶、\u200bここに置くわね。' };
const UTI_KEY = 'tsuki.robi.uti';   // ほかの卓へ立った時に一番新しかった、終わった半荘
let haiIma = false, haiBan = 0, utiOwa = '';   // 席の絵が出ているか、今の回の番号（替わったら前の待ちは捨てる）、打ち終えた卓
const haiKyou = () => new Date().toLocaleDateString('sv');
function haiTatsu(id, robi) { try { sessionStorage.setItem(UTI_KEY, JSON.stringify([id, robi().sue])); } catch (e) { /* 覚えられなくても打てる */ } }
function haiModori() {   // ザン・DUO の卓から戻った時：立った時より新しい半荘が終わっていれば、打ち終えた事にする（端末に残る半荘は60までなので、数では見分けられない）
  try { const v = JSON.parse(sessionStorage.getItem(UTI_KEY) || 'null'), r = v && { zan: window.zanRobi, duo: window.duoRobi }[v[0]]; sessionStorage.removeItem(UTI_KEY); if (r && !r().live && r().sue > v[1]) utiOwa = v[0]; } catch (e) { /* 読めない時は出さない */ }
}
// 打ち終えて待ち席に着いた時の、その卓。五等は、次の局が途中なら打ち終えていない（ほかの卓を打ち終えた時は、五等の局が途中でも、そう扱う）
function owaMiru() { if (!utiOwa || (utiOwa === 'go5' && handHalf())) return ''; owaTaku = utiOwa; utiOwa = ''; return owaTaku; }
function haiKimeru(uti) {
  if (ba !== 'machi') { if (window.BAMEN) BAMEN.kita('', () => {}); return; }
  const hai = () => { const b = ++haiBan; haiIma = true; $('lobbybody').classList.add('hai'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) haiMabataki(b); };
  if (window.BAMEN) BAMEN.kita(uti ? 'modori' : '', hai, true, uwasa()); else hai();   // 打ち終えて戻った時は、お茶の代わりに、ほかの席の絵（bamen.js）が出る事もある。どちらも、離れるまで替わらない
  yasumu();
}
const haiMieru = () => $('lobby').classList.contains('on') && ba === 'machi' && !furiMen && !$('lobby').inert && !document.hidden && !document.querySelector('.rbkiku, .rbhanashi, #prof.on');
// 配膳のレイの瞬き：目の所だけの絵（ほかは透明）を、半目、閉じ目、半目の順に重ねる。絵が間に合わない時、待ち席の外や裏にいる時は省く。何か押したら、すぐ元の絵に戻す
const HAI_ME = ['rei_haizen_me1.webp', 'rei_haizen_me2.webp'], HAI_MA = [1550, 3100, 2900];   // 運んできてから、瞬きまでの間（ミリ秒）
async function haiMabataki(b) {
  const me = HAI_ME.map((u) => robiImg('rbme', u)), matsu = (ms) => new Promise((f) => setTimeout(f, ms)), kesu = () => me.forEach((i) => i.remove());
  let yomeru = false; Promise.all(me.map((i) => i.decode())).then(() => { yomeru = true; }, () => {});
  const osu = new AbortController(); let tome = false; ['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { tome = true; kesu(); }, { capture: true, passive: true, signal: osu.signal }));
  for (const ma of HAI_MA) {
    await matsu(ma); if (tome || b !== haiBan || !haiIma) break;
    for (const [n, ms] of [[0, 50], [1, 50], [0, 67]]) {
      const e = document.querySelector('.rbhai'); if (!e || !yomeru || tome || b !== haiBan || !haiMieru()) break;
      kesu(); e.appendChild(me[n]); await matsu(ms);
    }
    kesu();
  }
  osu.abort();
}
function haiOwari() { haiBan++; haiIma = false; yobu = null; clearTimeout(yasumuT); const b = $('lobbybody'); if (b) b.classList.remove('hai'); }
// レイの一言。枠は付けず、絵の暗い所に字を直に置く（名前は小さく上、言葉は下）
function kotoba(na, t) { const p = el('p', 'rbkoto rei'); p.append(el('b', '', na), el('span', '', t)); return p; }
// 待ち席に着くと、レイが夜話の口を開く。何か押すたびに数え直す。1日に1回（読みかけの話は、次に来た時も）。終わりまで読んだ話では話しかけない。ほかの釦の場所は替えない
const YASUMU = 600, YOMU = 3000;   // 着いて約1秒で、言葉が読める。言葉が出てから3秒いたら、今日はもう話したと覚える（すぐ卓へ行った人には、次に着いた時にまた話す）
let yobu = null, yobuT = null, yobuSumi = false, yasumuT = 0;   // いま話しかけている話、今の席でもう話しかけたか
// 話の続き：読み終えた話に続きが付いたら、付いてから最初に来た時に1度だけ、レイが触れる。新しい話が先。2つたまっていたら新しい方だけ言い、開くのは、まだ見ていない最初の続きから
const tsuzukiL = (h) => (window.YOBA && YOBA.tsuzuki ? YOBA.tsuzuki(h) : []), tsuzukiNa = (h, z) => h.dai + z.kara;   // 覚える名前＝題＋続きの日（読んだ話と同じ並びに入れる）
function tsuzukiMi(yonda) {
  const L = YOBA.yomeru().filter((h) => yonda.includes(h.dai)).map((h) => { const m = tsuzukiL(h).filter((z) => !yonda.includes(tsuzukiNa(h, z))); return m.length ? { h, m, z: m[m.length - 1], dan: m[0].dan } : null; }).filter((x) => x && x.z.koe);
  return L.sort((a, b) => b.z.kara - a.z.kara)[0] || null;
}
// 今夜、レイが話すはずの話（h＝話、t＝話の続き）。話す夜は、お茶の一言を言わない
function yobuHazu() {
  if (!(window.YOBA && YOBA.yomeru)) return {};
  const o = robiOboe(), sumi = o.yo === haiKyou(), mi = YOBA.yomeru().filter((x) => x.koe && !(o.yonda || []).includes(x.dai)), h = mi.find((x) => (o.yomi || {})[x.dai]) || (sumi ? null : mi[0]);
  return { h, t: h || sumi ? null : tsuzukiMi(o.yonda || []), sumi };
}
const ochaIu = () => { const x = yobuHazu(); return !(x.h || x.t || x.sumi); };
// その人の出てくる話を、これからするか。する夜は、その人のいる席の絵を出さない（本人の前で噂をしない）
const uwasa = () => { const x = yobuHazu(), h = yobu || (yobuSumi ? null : x.h || (x.t && x.t.h)), t = h ? JSON.stringify(h) : ''; return (na) => t.includes(na); };   // 着いた時に決める（絵を待つ間に話し始めても、替わらない）
let yomiT = 0;
function yobuMita() { const t = yobuT, o = robiOboe(); robiOboe({ yo: haiKyou(), ...(t ? { yonda: [...new Set([...(o.yonda || []), ...t.m.map((z) => tsuzukiNa(t.h, z))])] } : {}) }); }
function yasumu() {
  clearTimeout(yasumuT); if (ba !== 'machi' || yobu || yobuSumi || !(window.YOBA && YOBA.yomeru)) return;
  yasumuT = setTimeout(() => {
    if (!haiMieru()) return;   // 何かが開いている・裏にいる間は話しかけない。次に押した時から、また数える
    const { h: h0, t } = yobuHazu(), ga = window.BAMEN && BAMEN.iru ? BAMEN.iru() : []; let h = h0; if (!(h || t) || ga.some(uwasa())) return;
    if (t) h = t.h;
    yobuT = t; yobu = h; yobuSumi = true; if (window.KAISOU) KAISOU.maeni(h); clearTimeout(yomiT); yomiT = setTimeout(() => { if (yobu === h && haiMieru()) yobuMita(); }, YOMU);
    { const m = $('lobbybody').querySelector('.machi .rboki, .rboki'); if (!m || ba !== 'machi') return; $('lobbybody').querySelectorAll('.rbkoto').forEach((x) => x.remove()); const n = yobuKoto(h); n.classList.add('kie'); m.append(n); void n.offsetWidth; n.classList.remove('kie'); }
  }, YASUMU);
}
function yobuKoto(h) { const b = robiMk('button', 'rbkoto rei yobu', () => hanasu(h, T && T.dan)), T = yobuT && yobuT.h === h ? yobuT : null; b.append(el('b', '', 'レイ'), el('span', '', T ? T.z.koe : h.koe), el('em', '', `「${h.dai.replace('「', '『').replace('」', '』')}」の${T || (robiOboe().yomi || {})[h.dai] ? '続き' : '話'}を聞く`)); return b; }
// 夜話を開く。読みかけなら続きから。終わりの行まで見えたら、読んだ事にする（読んだ話は、レイを押した時の一覧からいつでも読める）
function hanasu(h, tsu) {   // tsu＝話の続きの、最初の段（続きの一言から開く時）
  if (yobu) yobuMita(); yobu = null; yobuSumi = true;
  const kara = tsu || (robiOboe().yomi || {})[h.dai] || 0, kaku = (x, i, owari) => {
    const o = robiOboe(), yomi = { ...o.yomi }, yonda = new Set(o.yonda || []); if (owari) yonda.add(x.dai);
    tsuzukiL(x).forEach((z) => { if (i >= z.dan || owari === true) yonda.add(tsuzukiNa(x, z)); });   // 続きまで読んだら、レイはもう触れない
    if (yonda.has(x.dai) || !i) delete yomi[x.dai]; else yomi[x.dai] = i; robiOboe({ yomi, yonda: [...yonda] });
  }, r = machiTaku(), taku = r && { ji: `${r.name}の卓へ`, iku: (e) => takuHe(r, e) };   // 話の途中から、さっきの卓へ。まだ打っていない人には出さない
  const yomu = () => YOBA.hiraku(h, kara, kaku, (x) => (robiOboe().yomi || {})[x.dai] || 0, taku);
  // 場面の割りがある話は、回想で見せる（kaisou.js）。絵がそろわない時は、読む頁を開く
  if (!(window.KAISOU && KAISOU.aru(h) && KAISOU.hiraku(h, kara, kaku, (dame) => { if (dame) yomu(); else openLobby(); }, taku))) yomu();
}
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { if (ba === 'machi' && $('lobby').classList.contains('on')) yasumu(); }, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && ba === 'machi' && $('lobby').classList.contains('on')) yasumu(); });
// 待ち席でレイを押した時：今まで読める話と、紹介。もう一度押すか、ほかを押すと閉じる
function reiKiku() {
  const box = $('lobbybody'), mae = box.querySelector('.rbhanashi'); if (mae) { mae.remove(); return; }
  const L = window.YOBA && YOBA.yomeru ? YOBA.yomeru().slice().reverse() : []; if (!L.length) { reiHanasu(); return; }
  const m = el('div', 'rbhanashi'), o = robiOboe().yonda || []; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'レイの話'); const naga = el('div', 'rbnaga'); m.append(el('small', '', 'レイの話'), naga);
  if (window.KAISOU) L.forEach(KAISOU.maeni);
  L.sort((a, b) => o.includes(a.dai) - o.includes(b.dai));   // まだの話が先
  L.forEach((h) => { const b = robiMk('button', o.includes(h.dai) ? '' : 'shin', () => { m.remove(); hanasu(h); }); b.textContent = h.dai; naga.append(b); });
  const p = robiMk('button', 'hito', () => { m.remove(); reiHanasu(); }); p.textContent = 'レイの紹介'; m.append(p); box.append(m); naga.classList.toggle('okuru', naga.scrollHeight > naga.clientHeight + 1); pageMa();   // 話が増えたら、一覧だけを指で送る
  setTimeout(() => document.addEventListener('pointerdown', function f(e) { if (m.isConnected && (m.contains(e.target) || e.target.closest('.rbrei'))) return; document.removeEventListener('pointerdown', f, true); if (!m.isConnected) return; m.remove();
    // 一覧の外の1回めは、閉じるだけ（閉じるつもりの指で、卓に入らない）。動かした指で押しにならなかった時は、次に触れた所で外す
    const tomeru = (c) => { if (c.clientX || c.clientY) { c.stopPropagation(); c.preventDefault(); } }; document.addEventListener('click', tomeru, { capture: true, once: true }); document.addEventListener('pointerdown', () => document.removeEventListener('click', tomeru, true), { capture: true, once: true });
  }, true));
}
// 受付の形（uketsuke.css）が前の版のまま残っている時は、この版の物を読み直す（古いページと混ざって崩れないように）
if (window.SITE_VER) { const l = document.querySelector('link[href^="uketsuke.css"]') || document.head.appendChild(el('link')); if (!(l.getAttribute('href') || '').includes('?v=' + APP_VER + '-')) { l.rel = 'stylesheet'; l.href = 'uketsuke.css?v=' + APP_VER + '-'; } }
// 受付の絵とレイ。描き直しても同じ絵を使い回す（読み直しでちらつかない）。読めない時は、絵なしで出す
const robiE = (() => {
  const c = {}, mk = (k, cls, src) => () => { if (!c[k]) { const i = (cls && document.querySelector('#lobby .' + cls)) || el('img', cls); if (!i.src) { i.alt = ''; i.draggable = false; i.src = artSrc({ src }); } i.addEventListener('error', () => { i.hidden = true; }); if (i.complete && !i.naturalWidth && i.getAttribute('src')) i.hidden = true; c[k] = i; } return c[k]; };
  return { bg: mk('bg', 'rbbg', 'robi_uketsuke.webp'), rei: mk('rei', '', 'rei_tebura.webp'), anna: mk('anna', 'nranna', 'rei_guide.webp') };
})();
// 受付の釦が出る前に置いた指は、出てから離しても押した事にしない。触れた所が釦でなかったか、ページが動き出す前に触れていた時
{ let ue; document.addEventListener('pointerdown', (e) => { ue = !!e.target.closest('button'); }, true);
  $('lobbybody').addEventListener('click', (e) => { const a = ue; ue = undefined; if (e.detail && e.target.closest('button') && (a === false || (a === undefined && e.pointerType === 'touch' && performance.now() < 8000))) { e.stopPropagation(); e.preventDefault(); } }, true); }
// 店に入った時だけ：灯りが入る。釦と暖簾は初めから見えていて、すぐ押せる
function robiIri() {
  const b = $('lobbybody'), i = robiE.rei();
  b.classList.add('iri', 'mada');
  const go = () => { b.classList.remove('mada'); setTimeout(() => b.classList.remove('iri'), 1800); };
  Promise.race([i.decode ? i.decode().catch(() => 0) : 0, new Promise((f) => setTimeout(f, 1200))]).then(() => IRI.hairu()).then(go);   // その日の最初は、入口の絵から中へ入る
}
// 席へ着く時：レイが席を示し、のれんが左右に開く（0.75 秒）。見た目だけで、押下は受けず、卓の進みも待たせない
function noren() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.noren').forEach((x) => x.remove());
  const n = el('div', 'noren');
  n.setAttribute('aria-hidden', 'true');
  n.innerHTML = '<i></i><i></i>';
  const a = robiE.anna();   // レイが席へ手を向ける。絵が間に合っていない時は、のれんだけ
  if (a.complete && a.naturalWidth) n.appendChild(a); else n.classList.add('naku');
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 900);
}
// 記録を送れていない時と、ログインの前だけ出す札（つながる前と、送れている時は出さない）
function drawRobiWarn() {
  const w = $('robiwarn'), u = $('machishi');
  if (u) u.textContent = archNg && dbState !== 'ok' ? '記録を残せていません' : dbState === 'err' ? '記録を送れていません' : 'レイの話';   // 受付では、待ち席への釦に添える
  if (!w) return;
  const t = archNg && dbState !== 'ok' ? ['この端末の空きが足りず、', '記録を残せていません'] : dbState === 'err' ? ['記録を送れていません。', '端末には残っています'] : dbState === 'none' && BACKEND === 'sb' ? ['記録はこの端末だけです。', 'ログインする'] : [];
  w.hidden = !t.length; w.replaceChildren(...t.map((x) => el('span', x === 'ログインする' ? 'yuku' : '', x)));
}
let furiMen = '', furiTaku = '';   // 「振り返る」の画面（noren＝3つの暖簾、st・ask・past＝記録の無い卓を選んでいる時）と、見ている卓。打つ卓は替えない
const robiMk = (tag, cls, fn, label) => { const b = el(tag, cls); if (tag === 'button') { b.type = 'button'; b.addEventListener('click', fn); } if (label) b.setAttribute('aria-label', label); return b; };
// 受付のほかの絵。受付が落ち着いてから先に読み、同じ物を使い回す（開いた時に、遅れて出ないように）
const robiEs = {};
const robiImg = (cls, src) => { const i = robiEs[src] || (robiEs[src] = el('img')); i.className = cls; i.alt = ''; i.draggable = false; if (!i.src) i.src = artSrc({ src }); return i; };
setTimeout(() => { robiImg('', HAIZEN.e); HAI_ME.forEach((u) => robiImg('rbme', u)); TAKU.forEach((x) => robiImg('', `mon_${x.id}.svg`)); }, 3500);   // 待ち席の絵
setTimeout(() => [['fumado', 'furi_mado.webp'], ['fumio', 'mio.webp'], ['', 'noren_furi.svg'], ['sthei', 'bg_hitoyasumi.webp'], ['stkoko', 'koko_settei.webp']].forEach((x) => robiImg(...x)), 6000);   // 「振り返る」と「設定」の絵
// ザンの席の二人の顔。押すと「今夜の顔ぶれ」（打ちかけの半荘がある間は、見えるだけ）
function kaoFuda({ s, live }) {
  const na = s.map((x) => ZAN_NIN[x][0]), b = robiMk(live ? 'span' : 'button', 'rbkao', (e) => zanIku(e, 'zan/?seki=1'), live ? '' : `今夜の顔ぶれ。下家は${na[0]}、上家は${na[1]}。押すと選び直せます`);
  [1, 0].forEach((i) => { const [t, c, [x, y, z]] = ZAN_NIN[s[i]], n = el('span'), m = el('i'), g = el('img'); m.style.setProperty('--c', c); g.alt = ''; g.draggable = false; g.src = artSrc({ src: `zan/${s[i]}.webp` }); g.style.cssText = `width:${683 / z * 100}%;left:${-x / z * 100}%;top:${-y / z * 100}%`; g.addEventListener('error', () => { g.hidden = true; }); m.append(g); n.append(m, el('small', '', t)); b.append(n); });   // 卓と同じ並び：左が上家、右が下家
  return b;
}
const robiHenji = () => { const n = ASK.filter((a) => !a.follow && askNew(a)).length; return n ? `解析の返事${n}件` : ''; };
const ayaKazu = (r) => (r.furi ? ayaList().length : 0);   // 局の後の計算（速報）で印の付いた手。まだ損とは言い切れないので、速報と添える
// 「ミオの席へ」に添える字：解析の返事、怪しい手。どちらも無ければ、そこで出来る事
const mioYou = (r) => { const n = ayaKazu(r); return robiHenji() || (n ? `怪しい手${n}手（速報）` : '習う・振り返る'); };
// 卓の札（ミオの席）。押すと、見ている卓が替わる
function takuFuda() {
  const f = el('div', 'rbtaku'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', '卓');
  TAKU_JUN.forEach((x) => { const b = robiMk('button', x.id, () => { takuPick(x.id); drawLobby(); }); b.disabled = !!x.soon; b.setAttribute('aria-pressed', String(x === takuIma())); b.append(robiImg('', `mon_${x.id}.svg`), x.name); f.append(b); });
  return f;
}
const futae = (cls, t, s, fn) => { const b = robiMk('button', cls, fn); b.append(el('b', '', t), el('small', '', s)); return b; };
function drawLobby() {
  robiE.bg();   // 前の絵を、消す前に控える
  if (window.KAZARI) KAZARI();   // 年末年始の飾り（index.html）
  const box = $('lobbybody'); box.replaceChildren(); $('lobby').setAttribute('aria-label', BA[ba]);
  box.classList.toggle('uke', !furiMen && ba === 'uke'); box.classList.toggle('machi', !furiMen && ba === 'machi');
  if (furiMen) drawFuriMen(box); else { ({ uke: drawUke, machi: drawMachi, mio: drawMioSeki })[ba](box); drawRobiWarn(); if (window.BAMEN) BAMEN.noseru(); if (ba === 'machi' && window.YOBA && YOBA.okuSeki) YOBA.okuSeki(); }
}
// 受付：卓ごとの暖簾。押すと、そのまま打つ（途中があれば、つづきから）
function drawUke(box) {
  const mk = robiMk, art = el('div', 'rbart'), oki = el('div', 'rboki'), men = el('div', 'tkmen'), kami = el('div', 'tkkami'), row = el('div', 'tkrow'), ashi = el('div', 'ukashi'), mae = robiOboe().taku; let tochu = false;
  art.append(robiE.bg(), el('span', 'rbkaz'), el('span', 'rbhi'));
  const rei = mk('button', 'rbrei', reiHanasu, 'レイのプロフィール');   // 絵が読めない時は、絵なしで出す
  rei.appendChild(robiE.rei()); kami.append(el('h1', '', '今夜の卓'), el('i'));
  TAKU_JUN.forEach((x) => {
    const b = mk('button', 'tkno ' + x.id, (e) => takuHe(x, e)), nu = el('span', 'tknu'), jo = x.soon ? null : (x.jo ? takuDasu(x, x.jo()) : goJo()), sub = !jo ? '東南戦の半荘' : jo.mid || jo.fumei || !x.jo ? jo.sub : '東南戦の半荘';   // 収支は待ち席に出す
    b.disabled = !!x.soon; b.classList.toggle('mae', x.id === mae); if (jo && jo.mid) tochu = true;
    nu.append(el('b', '', x.name), el('span', jo && jo.fumei ? 'yomenu' : sub.length > 7 ? 'naga' : '', sub), el('small', '', x.tag || takuSue(x, jo, jo.mid ? 'つづきから' : x.id === mae ? '前に打った卓' : '')));
    b.append(robiImg('', `noren_${x.id}.svg`), nu); row.appendChild(b);
  });
  const m = futae('machihe', '待ち席へ', '', () => robiHe('machi')), se = mk('button', 'set', () => openMenuAt('set')); m.lastChild.id = 'machishi'; se.textContent = '設定';
  ashi.append(m, futae('miohe', 'ミオの席へ', mioYou(TAKU.find((x) => x.id === mae) || TAKU[0]), () => robiHe('mio')), se);
  men.append(kami, row, ashi); oki.append(rei, men, kotoba('レイ', tochu ? '卓はそのままに\u200bしてあるわ。' : mae ? 'いつもの\u200b卓でいい？' : 'どの卓に\u200bする？')); box.append(art, oki);
  if (typeof ugNoseru === 'function') ugNoseru(rei);
  if (window.YOBA && YOBA.oku) YOBA.oku();   // 話に出た小さな物を、受付の卓に置く日（まだ無い。後の版の夜話が使う）
}
// 待ち席の卓：さっきまで打っていた卓。まだ打っていない人は、途中の半荘がある卓（それも無ければ、無し）
function machiTaku() {
  const jo = (x) => (x.jo ? x.jo() : goJo()), v = robiOboe().taku;
  return takuUteru(v) ? TAKU.find((x) => x.id === v) : TAKU_JUN.find((x) => !x.soon && jo(x).mid) || null;
}
// 卓の部屋の入口：柱と鴨居に、さっきの卓の暖簾が1枚。押すと、そのまま打つ。まだ打っていない人には、受付へ行く字だけ
function takuGuchi(r, jo) {
  const g = el('div', 'tkguchi'); g.append(el('i', 'tkkabe'), el('i', 'tkoku'), el('i', 'tkwaku'));
  if (!r) { g.append(futae('tkhajime', '卓を選ぶ', '受付で', () => robiHe('uke'))); return g; }
  const b = robiMk('button', 'tkno ' + r.id, (e) => takuHe(r, e)), nu = el('span', 'tknu'), utu = takuSue(r, takuDasu(r, jo), jo.mid ? 'つづきから' : 'もう一度打つ');
  const sub = jo.mid || jo.fumei || !r.jo ? jo.sub : '東南戦の半荘';   // 通算は成績の画面に。受付の暖簾と同じ字
  nu.append(el('b', '', r.name), el('span', jo && jo.fumei ? 'yomenu' : sub.length > 7 ? 'naga' : '', sub), el('small', '', utu)); b.setAttribute('aria-label', `${r.name}。${sub}。${utu}`);
  b.append(robiImg('', `noren_${r.id}.svg`), nu); g.append(b); return g;
}
// 待ち席：さっきの卓の暖簾（もう一度打つ）、レイの話、ミオの席への口。打ち終えたばかりなら、そのままミオと振り返る。卓を替えるのは受付
function drawMachi(box) {
  const r = machiTaku(), jo = !r ? {} : r.jo ? r.jo() : goJo(), mk = robiMk; if (r) takuPick(r.id);
  const art = el('div', 'rbart'), oki = el('div', 'rboki'), hai = el('div', 'rbhai'), rei = mk('button', 'rbrei', reiKiku, 'レイと話す');
  hai.append(robiImg('', HAIZEN.e)); art.append(robiE.bg(), hai); box.classList.toggle('hai', haiIma);
  const za = el('div', 'rbza'), kae = el('div', 'rbkae');
  if (jo.half) { const b = mk('button', 'rbnew', newHandAsk); b.appendChild(el('span', '', '新しく打つ')); kae.appendChild(b); }   // 途中の局がある時だけ
  if (r && r.id === 'zan' && window.IREKA) IREKA.awase();   // 日が替わった時と、間が空いた時は、ここで顔ぶれが替わる
  const nin = r && r.id === 'zan' && typeof zanSeki === 'function' && zanSeki(); if (nin) kae.append(el('small', 'nindai', '今夜の顔ぶれ'), kaoFuda(nin));   // 席に座っている二人
  // 知らせ（記録・ログイン）の木札。用がある時だけ、1枚
  const shi = el('div', 'rbshi'), warn = mk('button', 'rbwarn', () => openMenuAt('rec'));
  warn.id = 'robiwarn'; warn.hidden = true; shi.appendChild(warn);
  za.append(takuGuchi(r, jo), kae, shi);
  const iri = el('nav', 'rbiri'), owa = owaKiroku(), se = mk('button', 'rbset', () => openMenuAt('set')), modo = mk('button', 'fumodo', () => robiHe('uke'));
  iri.setAttribute('aria-label', '待ち席のご案内'); se.append(el('b', '', '設定')); modo.textContent = '‹ 受付';
  iri.append(owa ? futae('mio owa', owa.dai, 'ミオの席へ', () => { robiBa('mio'); owa.iku(); }) : futae('mio', 'ミオの席へ', mioYou(r || TAKU[0]), () => robiHe('mio')), se);
  oki.append(rei, za, iri, yobu ? yobuKoto(yobu) : ochaIu() ? kotoba('レイ', HAIZEN.kotoba) : ''); box.append(art, oki, modo);
}
// いま打ち終えた半荘（五等は局）を、すぐミオと見る口。記録が開ける卓だけ。DUO は、卓の中で見る
function owaKiroku() {
  if (owaTaku === 'zan' && typeof ZFU !== 'undefined') { const h = ZFU.yomu().L[0]; if (h && h.hands) return { dai: 'さっきの半荘を振り返る', iku: () => { furiTaku = 'zan'; furiTo('noren'); ZFU.hiraku('past', h.id); ZFU.machiKara(); } }; }
  if (owaTaku === 'go5') { const h = ruleHands(ARCH.hands).reduce((a, x) => (!a || Date.parse(x.t) > Date.parse(a.t) ? x : a), null); if (h) return { dai: 'さっきの局を振り返る', iku: () => { furiTaku = 'go5'; openMenuAt('past', 'furi'); openReview('past', h, !realDiffRec(h).length); } }; }
  return null;
}
// ミオの席：窓の部屋に、ミオがいる。上の札で卓を替えて、習うか、振り返る
function drawMioSeki(box) {
  const r = takuIma(), he = el('div', 'fuheya mioseki'), nav = el('nav', 'funav'), n = ayaKazu(r), henji = robiHenji(), modo = robiMk('button', 'fumodo', () => robiHe('uke')), ashi = el('div', 'ukashi');
  modo.textContent = '‹ 受付'; nav.setAttribute('aria-label', 'ミオの席のご案内'); 
  const na = futae('msnarau', '習う', !r.narau ? '支度中' : r.mio ? '授業と、打ち方の本' : '打ち方の本と、五問', r.narau || (() => {})); na.disabled = !r.narau;
  const fu = futae('msfuri', '振り返る', henji || (n ? `怪しい手${n}手（速報）` : '成績・解析・見直し'), () => { furiTaku = henji ? TAKU.find((x) => x.furi).id : r.id; furiTo('noren'); }); fu.classList.toggle('aru', !!(henji || n));
  const se = robiMk('button', 'set', () => openMenuAt('set')); se.textContent = '設定'; ashi.append(futae('machihe', '待ち席へ', 'レイの話', () => robiHe('machi')), se);
  nav.append(takuFuda(), na, fu, ashi); he.append(robiImg('fumado', 'furi_mado.webp'), el('i', 'fukage'), robiImg('fumio', 'mio.webp'), modo, nav); box.append(he);
}
// 振り返る：ミオの部屋。暖簾を選ぶと、見ている卓の成績・解析・見直しへ。記録の無い卓は「準備中」を出し、上の札で卓を替える
const FURI = [['st', '成績'], ['ask', '一打の解析'], ['past', '局を見直す']];
function furiTo(m) { furiMen = m; pageMa(); drawLobby(); $('lobby').classList.add('on'); }
function furiHe(k) { const r = TAKU.find((x) => x.id === furiTaku) || TAKU[0]; if (r.furi) openMenuAt(k, 'furi'); else if (!(r.miru && r.miru(k))) furiTo(k); }   // miru＝その卓の帳面を開く。まだ無い画面なら false
function drawFuriMen(box) {
  const mk = robiMk, he = el('div', 'fuheya'), nav = el('nav', 'funav'), kou = FURI.find((x) => x[0] === furiMen), r = TAKU.find((x) => x.id === furiTaku) || TAKU[0];
  const modo = mk('button', 'fumodo', kou ? () => furiTo('noren') : openLobby); modo.textContent = kou ? '‹ 戻る' : modoJi();
  nav.setAttribute('aria-label', kou ? kou[1] : '振り返る'); nav.appendChild(el('h1', '', kou ? kou[1] : '振り返る'));
  if (kou) {
    const f = el('div', 'fufuda'), n = el('div', 'funai'); he.classList.add('taku2'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', '記録の卓');
    TAKU_JUN.forEach((x) => { const b = mk('button', x.id + (x.furi ? '' : ' nai'), () => { furiTaku = x.id; furiHe(kou[0]); }); b.setAttribute('aria-pressed', String(x === r)); b.append(robiImg('', `mon_${x.id}.svg`), el('b', '', x.name)); f.appendChild(b); });
    const na = (r.naka || {})[kou[0]]; n.append(el('p', '', `${r.name}の${kou[1]}`), el('strong', na ? 'naka' : '', na ? na[0] : '支度中')); if (na) { const s = el('small'); s.appendChild(phr(na[1])); n.appendChild(s); } nav.append(f, n);
  } else {
    const w = el('div', 'funoren'), nNew = ASK.filter((a) => !a.follow && askNew(a)).length, nAya = r.furi ? ayaList().length : 0; w.appendChild(robiImg('', 'noren_furi.svg'));
    FURI.forEach(([k, t]) => { const b = mk('button', k, () => furiHe(k)); const n = el('b'); n.setAttribute('aria-hidden', 'true'); n.append(...[...t].map((c) => el('i', '', c))); b.setAttribute('aria-label', t); b.appendChild(n); if (k === 'ask' && r.furi) {   // 布の上に返事、下に怪しい手。無い側は何も出さない
      const kazu = (cls, n, tani, ue, mae) => { const s = el('span', 'fukazu ' + cls), g = el('span', 'gyo'), a = el('span', 'atai'); s.setAttribute('aria-hidden', 'true'); if (ue) s.appendChild(el('span', '', ue)); a.append(el('span', 'suji', String(n)), tani); g.append(el('span', '', mae), a); s.appendChild(g); b.appendChild(s); };
      if (nNew) kazu('henji', nNew, '件', '', '返事'); if (nAya) kazu('ayashi', nAya, '手', '怪しい手', '速報');
      b.setAttribute('aria-label', [t, nNew ? `解析の返事${nNew}件` : '', nAya ? `怪しい手${nAya}手、速報` : ''].filter(Boolean).join('、'));
    } w.appendChild(b); });
    nav.appendChild(w);
  }
  he.append(robiImg('fumado', 'furi_mado.webp'), el('i', 'fukage'), robiImg('fumio', 'mio.webp'), modo, nav); box.append(he);
}
// 牌の並びの文字（mio.js の 'tiles'）→ 牌番号の列（-1 は、かたまりの切れ目）
function mioTiles(str) {
  const out = [], used = {};
  const take = (k, color) => {
    if (color) return k * 4 + color;
    const c = used[k] = (used[k] || 0) + 1;
    return k * 4 + Math.min(c - 1, 3);
  };
  str.split(/\s+/).filter(Boolean).forEach((tok) => {
    let i = 0;
    while (i < tok.length) {
      const hi = '東南西北白發中'.indexOf(tok[i]);
      if (hi >= 0) { out.push(take(20 + hi, 0)); i++; continue; }
      if (/[1-9]/.test(tok[i]) && /[psm]/.test(tok[i + 1] || '')) {
        const n = +tok[i], su = tok[i + 1];
        const k = su === 'p' ? n - 1 : su === 's' ? 8 + n : n === 1 ? 18 : 19;
        i += 2;
        let color = 0;
        if (tok[i] === '金') { color = 2; i++; } else if (tok[i] === '紫') { color = 3; i++; }
        out.push(take(k, color));
        continue;
      }
      i++;
    }
    out.push(-1);
  });
  if (out.length && out[out.length - 1] === -1) out.pop();
  return out;
}
// ミオの声（oto.js の表にある、決まった台詞だけ）。自分から読むのは、開いている間に1回ずつ。k＝同じ台詞でも別に数える時の印
const mioYonda = new Set();
function mioKoe(t, e, k) {
  const id = t + (k || '');
  if (window.OTO_ON && OTO.mio && !mioYonda.has(id) && OTO.mio(t, e)) mioYonda.add(id);
}
// 教材の吹き出し：画面に出て0.6秒たったら読む。押せば、もう一度読む
function mioFuki(t) {
  const p = rich('p', 'mbub', t);
  p.addEventListener('click', () => { if (window.OTO_ON && OTO.mio) OTO.mio(t, p); });   // OTO.mio が無い＝前の版の oto.js が端末に残っている時は、黙って進む
  if (window.IntersectionObserver) {
    let y = 0;
    new IntersectionObserver((L) => { clearTimeout(y); if (L[L.length - 1].isIntersecting) y = setTimeout(() => mioKoe(t, p), 600); }, { threshold: .6 }).observe(p);
  }
  return p;
}
function mioBlock(b) {
  const [kind, a, c] = b;
  if (kind === 'p') return rich('p', 'mp', a);
  if (kind === 'say') {
    const d = el('div', 'msay');
    d.appendChild(mioFace('sm', c));
    d.appendChild(mioFuki(a));
    return d;
  }
  // 立ち絵（上半身）とせりふ。c＝表情（good／sad／think／normal）
  if (kind === 'mio') {
    const d = el('div', 'mmio');
    d.appendChild(mioBust(c));
    d.appendChild(mioFuki(a));
    return d;
  }
  // 流れ図（黒板）：a＝[{ q: 問い, yes: はいのとき }, …, { end: 結論 }]
  if (kind === 'flow') {
    const d = el('div', 'mflow');
    a.forEach((st, i) => {
      if (st.end) { d.appendChild(rich('div', 'mfend', st.end)); return; }
      const row = el('div', 'mfrow');
      row.appendChild(rich('div', 'mfq', st.q));
      if (st.yes) {
        const y = el('div', 'mfyes');
        y.appendChild(el('span', 'mfyl', 'はい →'));
        y.appendChild(rich('span', 'mfyt', st.yes));
        row.appendChild(y);
      }
      d.appendChild(row);
      if (i + 1 < a.length) d.appendChild(el('div', 'mfarrow', '↓ いいえ'));
    });
    return d;
  }
  if (kind === 'list') { const u = el('ul', 'mlist'); a.forEach((x) => u.appendChild(rich('li', '', x))); return u; }
  if (kind === 'tbl') {
    const w = el('div', 'mtblw'), t = el('table', 'mtbl'), hr = el('tr');
    a.forEach((h) => hr.appendChild(el('th', '', h)));
    t.appendChild(hr);
    c.forEach((r) => { const tr = el('tr'); r.forEach((x) => tr.appendChild(el('td', /^−\d/.test(x) ? 'mna' : '', x))); t.appendChild(tr); });
    w.appendChild(t);
    return w;
  }
  if (kind === 'tiles') {
    const d = el('div', 'mtiles'), row = el('div', 'mtrow');
    const T = mioTiles(a), n = T.filter((t) => t >= 0).length;
    row.style.setProperty('--mai', n); row.style.setProperty('--ma', T.length - n);
    const ki = a.split(/\s+/).filter(Boolean).indexOf('｜'); let naki = null, g = 0;   // 「｜」の後は、鳴いた組
    T.forEach((t) => { if (t >= 0) (naki || row).append(tileEl(t, 'mt')); else if (++g === ki) { naki = el('span', 'mnaki'); row.append(naki); } else if (!naki) row.append(el('span', 'mgap')); });
    if (naki) { naki.append(el('small', '', 'ポン')); row.classList.add('ari'); }
    d.appendChild(row);
    if (c) d.appendChild(rich('p', 'mcap', c));
    return d;
  }
  // 枚数の図：a＝[{ t 言葉, te 手の牌, m [[牌, 枚数]…], k 右の字 }…]、c＝丸の読み方
  if (kind === 'zu') {
    const d = el('div', 'mzu');
    a.forEach((r) => {
      const g = el('div', 'mzg'), h = el('div', 'mzh'), n = el('div', 'mzn'); h.appendChild(rich('span', '', r.t)); h.appendChild(el('b', '', r.k));
      const pai = (s) => { const x = el('span', 'mzp'); mioTiles(s).forEach((t) => { if (t >= 0) x.append(tileEl(t, 'mt')); }); return x; };
      if (r.te) { n.append(pai(r.te)); n.append(el('i', 'mzy', '→')); }
      r.m.forEach(([p, k]) => { const q = el('span', 'mzm'), o = el('span', 'mzo'); if (p) q.append(pai(p)); for (let i = 0; i < k; i++) o.append(el('i')); o.setAttribute('role', 'img'); o.setAttribute('aria-label', k + '枚'); q.append(o); n.append(q); });
      g.append(h, n); d.appendChild(g);
    });
    if (c) d.appendChild(el('p', 'mcap', c));
    return d;
  }
  return el('p', 'mp', String(a || ''));
}
// 「習う」：入口に2冊の本（ミオの授業＝別の画面。jugyou.js、打ち方の本＝章ごとの教本）と「思い出す」（5問・要点・オープンの基準）。形は narau.css
//   mioTab＝iri 入口／omoi 思い出す／youten 要点／open オープンの基準／jugyo 打ち方の本の一覧。mioUe＝左上の釦で戻る先（無ければ受付）
let mioTab = 'iri', omoi = null, mioUe = null;   // omoi＝思い出す5問の途中 { i 何問め, a 選んだ答え }。覚えておくのはこの画面の間だけ
const mioGo = (t) => () => { mioTab = t; pageMa(); drawMio(-1); };
function mioBtn(cls, text, fn) { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
// 左のミオの顔
function mioKao(mood) {
  const im = (typeof ART_IMG !== 'undefined' && (ART_IMG['mio_' + mood] || ART_IMG.mio)) || { src: 'mio.webp' }, u = artSrc(im), e = $('miotachi');
  if (e.getAttribute('src') !== u) e.src = u;
}
// 題・本の種類・戻る先を替える。men＝iri 入口／hon 本
function mioMen(men, dai, no, na, ue) {
  $('mio').dataset.men = men; $('miohead').hidden = men === 'iri'; $('miobody').classList.toggle('nkami', men !== 'iri');
  $('miodai').replaceChildren(phr(dai)); $('miono').textContent = no; $('mioclose').textContent = na; mioUe = ue;
  const tk = TAKU.find((x) => x.id === takuNow) || TAKU[0], i = el('img'); i.src = `mon_${tk.id}.svg`; i.alt = ''; i.draggable = false; ((men !== 'iri' && $('miofuda')) || $('miotaku')).replaceChildren(i, tk.name);   // 卓の名前：入口は右上、本は紙の見出し（別の卓の教本と取り違えないため）
  mioKao('normal'); mioIu('');
}
// 左のミオの下に出す一言（空なら出さない）
function mioIu(t) { $('miose').replaceChildren(...(t ? [el('b', '', GUIDE.short), phr(t)] : [])); $('mio').classList.toggle('iu', !!t); }
// 下にまだ続きがある時だけ「続きは下へ」を出す
function mioTsuzuki() { const b = $('miobody'); $('miotsu').classList.toggle('nai', $('mio').dataset.men === 'iri' || b.scrollHeight - b.clientHeight - b.scrollTop < 24); }
// 入口
function iriEl(B, rd) {
  const kire = (t) => (t.match(/[^、　]*[、　]|[^、　]+$/g) || [t]).map((x) => el('span', 'kire', x));   // 「、」と空きの後だけで折る
  const f = document.createDocumentFragment(), tana = el('div', 'nhondana'), jug = !!(window.JUGYOU && JUGYOU.aru('go5'));
  const hon = (cls, na, a, sita, fn) => { const b = mioBtn('nhyo ' + cls, undefined, fn), s = el('span'); a.forEach((t, i) => { if (i) s.appendChild(el('br')); s.append(...kire(t)); }); b.append(el('strong', '', na), s, el('small', '', sita)); return b; };
  if (jug) tana.appendChild(hon('jug', 'ミオの授業', ['決まったことを', '声と図で習う'], `目次へ　全${DAIHON.go5.length}章`, () => JUGYOU.hiraku('go5')));
  const n = B.chapters.filter((c, i) => rd[i]).length, im = shioriIma(B.chapters.length, rd), sh = shioriRead()[im];
  const nt = hon('not', '打ち方の本', ['手の作り方も、押し引きも', '章ごとに読む'], n ? `全${B.chapters.length}章　${n}章は読んだ` : `章の一覧へ　全${B.chapters.length}章`, mioGo('jugyo')); tana.appendChild(nt); f.appendChild(tana);
  if (im >= 0) {
    const c = B.chapters[im], b = mioBtn('ntsuki', undefined, () => { mioTab = 'jugyo'; pageMa(); drawMio(im); });
    nt.appendChild(shioriE('hyo')); b.append(shioriE('tsuki'), el('b', '', shioriSusumu(sh) ? '続きから' : 'はじめから'), el('span', '', `${c.no}　${c.title}`)); f.appendChild(b);
  }
  const o = mioBtn('nomo', undefined, () => { omoi = null; mioGo('omoi')(); }), t = el('span'); t.append(el('i', '', '5問で復習'), '打ち方の要点・オープンの基準'); o.append(el('b', '', '思い出す'), t);
  if (window.NOTE && NOTE.kazu) {   // ミオが自分で調べている事を書いた帳面（note.js）。「思い出す」と横に並べる
    const n2 = mioBtn('nomo nchou', undefined, () => NOTE.hiraku()), u = el('span'), w = el('div', 'nfuta'); u.append(el('i', '', '調べて、書き直した事'), ...kire(`全${NOTE.kazu}ページ　${NOTE.hi}まで`)); n2.append(el('b', '', 'ミオのノート'), u); w.append(o, n2); f.appendChild(w);
  } else f.appendChild(o);
  mioIu('');
  return f;
}
function omoiEl(r) {
  const d = el('div', 'omoi'), Q = r.q, go = el('div', 'row');
  const start = () => { omoi = { i: 0, a: [] }; mioGo('omoi')(); };
  if (!omoi) {
    d.appendChild(el('p', '', 'ルールの違いが3問、打ち方が2問です。答えは成績に入りません。'));
    d.appendChild(mioBtn('act mnext', '5問を始める', start));
    const na = el('div', 'narabi');
    [['打ち方の要点', '3つの打ち方と、判断が変わる条件', 'youten'], ['オープンの基準', '先制リーチの見た目枚数と選び方', 'open']].forEach(([t, x, to]) => { const b = mioBtn('ngyo', undefined, mioGo(to)); b.append(el('b', '', t), x); na.appendChild(b); });
    d.appendChild(na);
    [['選べる操作', r.sosa], ['落とし穴', r.ana]].forEach(([t, x]) => { const y = el('p', 'yjo'); y.appendChild(el('b', '', t)); y.appendChild(document.createTextNode(x)); d.appendChild(y); });
  } else if (omoi.i >= Q.length) {
    const ng = Q.filter((x, i) => omoi.a[i] !== x.ok);
    d.appendChild(el('h2', '', ng.length ? `抜けていたのは${ng.length}つ` : '全部合っていました'));
    ng.forEach((x) => { const c = el('div', 'mles'); c.appendChild(el('h3', '', x.t)); c.appendChild(el('p', '', x.why)); d.appendChild(c); });
    go.appendChild(mioBtn('act mnext', '要点へ進む', mioGo('youten')));
    go.appendChild(mioBtn('act pass', 'もう一度', start));
  } else {
    const x = Q[omoi.i], my = omoi.a[omoi.i];
    d.appendChild(el('h2', '', x.t));
    const an = el('div', 'omans');
    x.a.forEach((t, k) => {
      const b = mioBtn('' + (my === undefined ? '' : k === x.ok ? 'ok' : k === my ? 'ng' : ''), t, () => { if (omoi.a[omoi.i] !== undefined) return; omoi.a[omoi.i] = k; mioGo('omoi')(); });
      if (my !== undefined) { b.disabled = true; kotaeFuda(b, k, my, x.ok); }
      an.appendChild(b);
    });
    d.appendChild(an);
    if (my !== undefined) {
      const ok = my === x.ok, w = el('p'); w.append(el('b', ok ? 'ok' : 'ng', ok ? '正解！' : 'ざんねん'), `　${x.why}`); d.appendChild(w);
      go.appendChild(mioBtn('act mnext', omoi.i + 1 < Q.length ? '次の問題' : '結果を見る', () => { omoi.i++; mioGo('omoi')(); }));
    }
  }
  if (go.childNodes.length) d.appendChild(go);
  return d;
}
function youtenEl(r) {
  const d = el('div', 'omoi');
  d.appendChild(el('p', 'small', '試し打ちの数字です（人の卓では未確認）。'));
  r.p.forEach((x, i) => {
    const c = el('div', 'mles');
    c.appendChild(el('h3', '', `${i + 1}．${x.h}`));
    c.appendChild(el('p', '', x.w));
    const y = el('p', 'yjo'); y.appendChild(el('b', '', '変わる条件')); y.appendChild(document.createTextNode(x.c)); c.appendChild(y);
    d.appendChild(c);
  });
  const go = el('div', 'row');
  go.appendChild(mioBtn('act mnext', '打ち方の本へ進む', mioGo('jugyo')));
  d.appendChild(go);
  return d;
}
function openMio(ci) { if (window.JUGYOU) JUGYOU.yobu(); mioTab = 'iri'; omoi = null; $('mio').classList.add('on'); drawMio(ci); }   // 先に出してから描く（しおりの所へ動かすため）
function drawMio(ci) {
  const B = window.MIO_BOOK, box = $('miobody');
  shioriHanasu();
  box.replaceChildren();
  box.scrollTop = 0; $('mio').scrollTop = 0;
  setTimeout(mioTsuzuki, 0);
  if (!B) { mioMen('hon', '習う', '', modoJi(), null); box.appendChild(el('p', 'small', '読み込めませんでした。ページを開き直してください。')); return; }
  const rd = mioRead(), top0 = ci < 0 || ci >= B.chapters.length;
  const tk = TAKU.find((x) => x.id === takuNow) || TAKU[0], iri = mioGo('iri'), fuku = () => { omoi = null; mioGo('omoi')(); };
  if (top0 && mioTab === 'iri') { mioMen('iri', '', '', modoJi(), null); box.appendChild(iriEl(B, rd)); return; }
  if (top0 && mioTab === 'omoi') {
    const q = omoi && omoi.i < tk.q.length;
    mioMen('hon', '思い出す', q ? `${omoi.i + 1}／${tk.q.length}問め` : '', omoi ? '‹ 戻る' : '‹ 五等の入口', omoi ? fuku : iri);
    if (q && omoi.a[omoi.i] !== undefined) mioKao(omoi.a[omoi.i] === tk.q[omoi.i].ok ? 'good' : 'sad');
    box.appendChild(omoiEl(tk)); return;
  }
  if (top0 && mioTab === 'youten') { mioMen('hon', '打ち方の要点', '', '‹ 戻る', fuku); box.appendChild(youtenEl(tk)); return; }
  if (top0 && mioTab === 'open') { mioMen('hon', 'オープンの基準', '', '‹ 戻る', fuku); box.appendChild(openRulesEl()); return; }
  if (top0) {
    mioMen('hon', '打ち方の本', `全${B.chapters.length}章`, '‹ 五等の入口', iri);
    const sh = shioriRead(), im = shioriIma(B.chapters.length, rd), nx = im >= 0 ? im : B.chapters.findIndex((c, i) => !rd[i]);
    const list = el('div', 'mchaps');
    B.chapters.forEach((c, i) => {
      const b = el('button', 'mchap' + (rd[i] ? ' read' : '') + (i === nx ? ' nx' : '') + (i === im ? ' shio' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'mchn', c.no));
      const t = el('span', 'mct');
      t.appendChild(el('b', '', c.title));
      t.appendChild(el('span', 'msub', i === im && shioriSusumu(sh[i]) ? shioriNa(c, sh[i]) : c.sub));
      b.appendChild(t);
      const qz = mioQuiz(), nq = c.quiz ? c.quiz.length : 0;
      const nok = c.quiz ? c.quiz.filter((q, qi) => qz[`${i}-${qi}`] === 1).length : 0, nans = c.quiz ? c.quiz.filter((q, qi) => `${i}-${qi}` in qz).length : 0;
      const ji = rd[i] ? '読んだ' : i === im ? (shioriSusumu(sh[i]) ? '続きから' : 'はじめから') : shioriSusumu(sh[i]) ? '途中' : '';
      b.appendChild(el('span', 'mmark', ji + (nans ? `${ji ? '・' : ''}問題 ${nok}／${nq}` : '')));
      if (i === im) b.appendChild(shioriE('list'));
      b.addEventListener('click', () => drawMio(i));
      list.appendChild(b);
    });
    mioIu('まだ|調べている|途中の|所も|あります。|新しく|分かったら、|書き直しますね。');   // 打ち方の章は、変わっていく物だと先に言う
    box.appendChild(list);
    const cs = drillCands(), dn = drillDone(), nleft = cs.filter((c) => !(drillIdOf(c) in dn)).length;
    if (cs.length) {
      const b = el('button', 'mchap'), t = el('span', 'mct');
      b.type = 'button';
      t.appendChild(el('b', '', 'あなたの局から何切る'));
      t.appendChild(el('span', 'msub', 'ミオと違う選択をした場面'));
      b.appendChild(t);
      b.appendChild(el('span', 'mmark', nleft ? `残り ${nleft}／${cs.length}問` : `${cs.length}問 解いた`));
      b.addEventListener('click', drillStart);
      box.appendChild(b);
    }
    box.appendChild(el('p', 'small', 'この本の数字は、数十万局の試し打ちの「1回あたりの得（枚）」です（人の卓では未確認）。'));
    return;
  }
  const c = B.chapters[ci];
  mioHiraku(ci);
  mioMen('hon', c.title, c.no, '‹ 打ち方の本', mioGo('jugyo')); mioKao(c.mood || 'normal');
  if (c.sub) box.appendChild(rich('p', 'mbsub', c.sub));
  if (MIO_BOOK.note) box.appendChild(rich('p', 'mp mnote', MIO_BOOK.note));   // 1.06：数字と結論を確かめ直している事を、章の頭に出す
  const say = mioBlock(['say', c.intro, c.mood || 'normal']); say.lastChild.prepend(el('span', 'kokowa', 'ここは、ロケット五等の卓です。')); box.appendChild(say);   // 声は c.intro の文で鳴るので、文は替えずに前へ足す
  c.lessons.forEach((l, j) => {
    const sec = el('section', 'mles');
    sec.dataset.s = j + 1;
    sec.appendChild(el('h3', '', `${j + 1}．${l.t}`));
    l.b.forEach((b) => sec.appendChild(mioBlock(b)));
    box.appendChild(sec);
  });
  const pts = el('div', 'mpts');
  pts.dataset.s = c.lessons.length + 1;
  pts.appendChild(el('b', '', 'この章のポイント'));
  const u = el('ol');
  c.pts.forEach((x) => u.appendChild(el('li', '', x)));
  pts.appendChild(u);
  box.appendChild(pts);
  if (c.quiz && c.quiz.length) { const q = mioQuizEl(ci, c.quiz); q.dataset.s = c.lessons.length + 2; box.appendChild(q); }
  const nav = el('div', 'mnav');
  if (ci > 0) { const b = el('button', 'act pass', `← ${B.chapters[ci - 1].no}`); b.type = 'button'; b.addEventListener('click', () => drawMio(ci - 1)); nav.appendChild(b); }
  else nav.appendChild(el('span'));
  if (ci + 1 < B.chapters.length) { const b = el('button', 'act call', `読み終えた（${B.chapters[ci + 1].no}へ）`); b.type = 'button'; b.addEventListener('click', () => { mioMark(ci); drawMio(ci + 1); }); nav.appendChild(b); }
  else { const b = el('button', 'act call', '読み終えた'); b.type = 'button'; b.addEventListener('click', () => { mioMark(ci); drawMio(-1); }); nav.appendChild(b); }
  box.appendChild(nav);
  shioriHiraku(ci);
}

async function main() {
  mioMigrate();
  setup();
  NUSHI.me = nushiYomu();
  [LS_ARCH, LS_KEY].forEach(yokeru);
  loadArchive();
  nushiSb();
  nushiTaku();
  robiE.rei();   // 入口の絵は、エンジンと一緒に読み始める
  try { await loadEngine(); } catch (e) { IRI.owari(); $('lobby').classList.remove('on'); $('info').textContent = '卓を整えられませんでした。ページを開き直してください。'; return; }
  const v = nushiAki ? null : loadLocal();
  if (v) {
    hiraki = { e: v.e, bm: v.bm };
    Object.assign(G, { sid: v.sid, handNo: v.handNo | 0, dealer: v.dealer | 0, honba: v.honba | 0, kyotaku: v.kyotaku | 0, totals: v.totals || [0, 0, 0], pol: polIma(v.pol), polv: 147, handPol: v.handPol || v.pol || [23, 23, 23],
      hint: !!v.hint, speed: Number.isFinite(v.speed) ? v.speed : 400, mn: !!v.mn, decl: v.decl !== false, oadv: v.oadv !== false, oa: v.oa | 0, handMn: (v.handMn | 0) & 3, swk: !!v.swk, swo: !!v.swo, hold: Number.isInteger(v.hold) ? v.hold : -1, adv: Array.isArray(v.adv) ? v.adv : (v.decs || []).map(() => -1), seed: v.seed || [0, 0], decs: v.decs || [], sugs: v.sugs || [], turns: v.turns || [], kinds: v.kinds || [], undo: v.undo | 0, hinted: v.hinted | 0, chunk: v.chunk || [], chunkNo: v.chunkNo | 0, last: v.last && [-1, 0, 1, 2].includes(v.last.oya) ? { oya: v.last.oya } : null });
    G.modori = G.decs.length ? G.handNo : -1;
    G.sw = Object.fromEntries(['a', 'n', 'p'].map((k) => [k, v.sw && v.sw[k] !== undefined ? (v.sw[k] ? 1 : 0) : swBase()[k]]));
    (Array.isArray(v.nk) ? v.nk : []).forEach((h) => {   // 空きが無くて控えに書けなかった局
      if (!h) return;
      const A = jibunNo(h.sid) ? ARCH : HOKA;
      if (!A.hands.some((x) => x.sid === h.sid && recKey(x) === recKey(h))) { A.hands.push(h); A.dirty[chunkKey(h.sid, h.c)] = 1; }
    });
    // 前の版で打った局が控えにまだ入っていなければ、入れておく
    G.chunk.forEach((rec) => {
      if (!ARCH.hands.some((h) => h.sid === G.sid && recKey(h) === recKey(rec))) { ARCH.hands.push(Object.assign({ sid: G.sid, c: G.chunkNo }, rec)); ARCH.dirty[chunkKey(G.sid, G.chunkNo)] = 1; }
    });
    saveArchive();
    if (G.handNo > 0 && handSaved(G) && lastDone()) newTaku();   // ラストゲームが終わった所で閉じていた：次は新しい対局から
    startHand(G.handNo > 0 && !handSaved(G));   // 1.06.10 までの保存は、終わって記録する前の局に「途中」の印が無いので、印でなく記録の有無で決める
  } else {
    G.sid = newSid();
    startHand(false);
  }
  {
    const a = yomenai5.has(LS_ARCH), b = yomenai5.has(LS_KEY), t = a && b ? 'この端末のロケット五等の記録を読めませんでした。いまから打つ局は、この端末に残りません' : b ? 'ロケット五等の打ちかけの局を読めませんでした。途中で閉じた局は、続きから打てません'
      : a || yoketa5.length ? `ロケット五等の${a || yoketa5.includes(LS_ARCH) ? 'これまでの記録' : '打ちかけの局'}を読めませんでした。いまから打つ局は、記録に残ります` : '';
    if (t) { flash(t, 8000); $('flash').style.zIndex = 31; flashUra = 'go5'; }   // 受付の上に出す
  }
  haiModori(); try { const b = sessionStorage.getItem(BA_KEY); if (BA[b]) ba = b; } catch (e) { /* 覚えていない時は受付から */ }
  openLobby(); if ((typeof ZFU !== 'undefined' && ZFU.modori()) || ba !== 'uke') { IRI.owari(); document.documentElement.classList.remove('irikara'); $('lobbybody').classList.remove('iri', 'mada'); }   // ほかの頁から戻った時は、店に入る動きを飛ばして、出し終えた形にする
  else robiIri();
  setTimeout(robiE.anna, 600);
  connectDb();
  // 和了のカットインで使う表情差分を先に読んでおく（初めての和了で絵が遅れないように）
  setTimeout(() => { if (typeof ART_IMG !== 'undefined') ['rei_good', 'koko_good', 'koko_cutin', 'rei_riichi', 'koko_riichi', 'rei', 'koko', 'rei_think', 'koko_think', 'rei_sad', 'koko_sad', 'koko_surprise'].forEach((k) => { if (ART_IMG[k]) { const im = new Image(); im.src = artSrc(ART_IMG[k]); } }); if (window.EN) EN.yomu(); }, 2500);
}
main();
// 画面の向きが変わったら描き直す（抜き牌の列の折り返しが、縦と横でちがう）
matchMedia(LANDQ).addEventListener('change', () => { relayout(); if (S) draw(); });
// 1.05：バックグラウンドから戻ったとき（iPhone の横向きで、戻ったあと操作を受け付けなくなることがあった）。
// 横向きは html・body を position: fixed にしているので、iOS が戻るときにページを少しずらしたままにすると、押した所と画面がずれる。
// 戻ったら、ずれを0に戻し、並べ直して描き直す。待ちが残っていたら（演出の途中で止まった）、早送りで抜ける
function onResume(e) {
  if (document.visibilityState === 'hidden') return;
  { const m = nushiYomu(); if (m && NUSHI.me && m !== NUSHI.me) { location.reload(); return; } }   // 眠っている間に、ほかのタブで別の人に替わった
  try {
    window.scrollTo(0, 0);
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    relayout(); takuMinaosu();
    if ((playing || ending) && e && e.type !== 'focus') skip = true;
    if (S && !playing) draw();
  } catch (err) { console.error('resume', err); }
}
document.addEventListener('visibilitychange', onResume);
window.addEventListener('pageshow', onResume);
window.addEventListener('focus', onResume);
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (isLand()) { window.scrollTo(0, 0); } });
// 1.06.4：横長の卓は、画面の大きさが変わったら描き直す（相手の風と点数の段・鳴いた牌の列などは、描いた時の大きさで位置を決めているので、前の位置に残っていた）。動きの途中は次の描き直しに任せる
// 1.06.41：和了の枚を見ている間に縦・横が替わったら、その向きの形で描き直す（申告の画面は横だけの形で、縦のままだと「次へ」が画面の下に隠れる）。順に出す動きはやり直さず、全部出す
const resOki = () => { const c = getComputedStyle(document.documentElement); return isLand() ? [innerWidth, innerHeight, c.getPropertyValue('--sal'), c.getPropertyValue('--sar')].join() : ''; };   // 横の時の大きさと左右の余白
function resTurn() {
  const sh = $('sheet'); if (!S || S.status !== 0 || !S.wins.length || !sh.classList.contains('on') || !sh.querySelector('.rnext') || resKey !== `${G.sid}:${G.handNo}`) return;
  if (sh.querySelector('.w3s') ? (sh.dataset.yoko !== String(isLand()) || sh.dataset.oki !== resOki()) : resPage < S.wins.length) showResult();   // 帯は、見ていた段から続ける
}
let resizeRaf = 0;
window.addEventListener('resize', () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; resTurn(); if (!newLand() || !S) return; if (!playing) draw(); else reOut(); });   // 1.06.7：動いている間は、出ている知らせの位置だけ合わせる
});
