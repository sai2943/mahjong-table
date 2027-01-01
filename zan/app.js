'use strict';
const APP_VER = '1.06.961';
const APP_DEV = '';
const ENGINE_VER = 'c14w';
const RULE = 'rocket5';
const ST = { STATUS: 0, DEALER: 1, HONBA: 2, KYOTAKU: 3, HUMAN: 4, LEFT: 5, NIND: 6, DORA: 7, URA: 13, PKIND: 19, PTILE: 20, PFROM: 21, PDRAWN: 22, PAFTER: 23,
  SUG_TILE: 24, SUG_FLAGS: 25, SUG_KAN: 26, SUG_PON: 27, NDECS: 28, NKANS: 29, RTYPE: 30, NWIN: 31, WINNER: 32, LOSER: 34, NEXT_DEALER: 35, NEXT_HONBA: 36,
  KY_AFTER: 37, NAGASHI: 38, TEZUMARI: 39, DELTA: 40, TENPAI: 43, EVCOUNT: 46, LASTWHO: 47, SUG_PULL: 48, MANUAL: 49, PKAN: 50, DECPOS: 51, TEZSEL: 52, TEZWHO: 53, PLAYER: 64, PL_SIZE: 160, P_FLAGS: 0, P_NHAND: 1, P_HAND: 2, P_NMELD: 16, P_MELD: 17,
  P_NPULL: 41, P_PULL: 42, P_NRIVER: 54, P_RIVER: 55, P_RFLAG: 95, P_TENPAI: 135, P_NNORTH: 136, P_NFLOWER: 137, P_NHARU: 138, OPT: 544, O_N: 0, O_SHANTEN: 1,
  O_NANKAN: 2, O_ANKAN: 3, O_NKAKAN: 7, O_KAKAN: 8, O_ANY: 12, O_OPEN_OK: 13, O_DORA: 14, O_TILE: 16, O_TSIZE: 6, WIN: 660, W_SIZE: 20, CAT: 700, DECL: 800, D_SIZE: 140, SIZE: 1080 };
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
const KIND_SHORT = ['1p', '2p', '3p', '4p', '5p', '6p', '7p', '8p', '9p', '1s', '2s', '3s', '4s', '5s', '6s', '7s', '8s', '9s', '1m', '9m', '東', '南', '西', '北', '白', '發', '中', '春', '夏', '秋', '冬'];
const RIGHT_JA = [[1, '4華'], [2, '8華（2回）'], [4, '4北'], [8, '即ポ'], [16, '本役満'], [32, 'リーのみ'], [64, 'オールスター（面前金ロケ）'], [128, 'オールスター（面前全ロケ）'], [256, '役満払い']];
const CAT_JA = ['素点', '本場', '色牌の祝儀', '一発・裏・ぽっち', '三倍満・役満の祝儀', '春（抜いたとき）', '春（和了）', '冬', '懸賞', 'サイコロ', '供託', 'ノーテン'];
const SPRITE = { cols: 8, pos: {} };
['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 'm1', 'm9', 'east', 'south', 'west', 'north_red',
  'north_gold', 'north_rocket', 'haku', 'pocchi', 'hatsu', 'chun', 'p5g', 'p5r', 's5g', 's5r', 'spring', 'summer', 'summer_rocket', 'autumn', 'winter', 'back']
  .forEach((n, i) => { SPRITE.pos[n] = [i % 8, Math.floor(i / 8)]; });
const LANDQ = '(orientation: landscape) and (min-aspect-ratio: 13/10)';
const isLand = () => document.documentElement.classList.contains('land');
function vRect(e) {
  const r = e.getBoundingClientRect(), h = document.documentElement;
  if (!h.classList.contains('rot')) return r;
  const B = document.body.getBoundingClientRect();
  return h.classList.contains('rotR')
    ? new DOMRect(r.top - B.top, B.right - r.right, r.height, r.width)
    : new DOMRect(B.bottom - r.bottom, r.left - B.left, r.height, r.width);
}
const vW = () => (document.documentElement.classList.contains('rot') ? document.body.clientWidth : window.innerWidth);
const vH = () => (document.documentElement.classList.contains('rot') ? document.body.clientHeight : window.innerHeight);
function newSeat() { return isLand() && document.documentElement.classList.contains('pai'); }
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
    if (!ib) { ib = br.appendChild(el('div', 'ibox')); ib.addEventListener('click', (e) => { if (e.target.closest('button')) return; if (kaiCan()) kaiOpen(); else infoBig(); }); q('info').addEventListener('scroll', markInfoMore); new MutationObserver(markInfoMore).observe(q('info'), { childList: true, subtree: true, characterData: true }); }
    if (!rg) rg = q('handrow').appendChild(el('div', 'rgt'));
    let tm = q('tmid'); if (!tm) { tm = el('div', ''); tm.id = 'tmid'; }
    top.prepend(dbox); top.append(tm, q('menubtn'));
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
function placeBands() {
  if (!isLand()) return;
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
function edgeShow(on) {
  let o = document.getElementById('edgeov');
  if (on === undefined) on = !o;
  if (!on) { if (o) o.remove(); return; }
  if (!o) {
    o = el('div', '');
    o.id = 'edgeov';
    o.innerHTML = '<i class="el"></i><i class="er"></i><i class="et"></i><i class="eb"></i><div class="einfo"></div>';
    o.querySelector('.einfo').addEventListener('click', () => edgeShow(false));
    document.body.appendChild(o);
  }
  const pr = el('div', '');
  pr.style.cssText = 'position:absolute;visibility:hidden;padding:var(--eT) var(--eR) var(--eB) var(--eL);margin:var(--sat) var(--sar) var(--sab) var(--sal)';
  o.appendChild(pr);
  const cs = getComputedStyle(pr), px = (v) => Math.round(parseFloat(v) || 0);
  const env = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map(px), sa = [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft].map(px);
  pr.remove();
  const ov = window.mjOrientUpdate ? mjOrientUpdate() : {};
  setText(o.querySelector('.einfo'), [
    `env（端末の値） 上${env[0]} 右${env[1]} 下${env[2]} 左${env[3]}`,
    `卓の帯（点線） 上${sa[0]} 右${sa[1]} 下${sa[2]} 左${sa[3]}`,
    `回す ${ov.rot || 0}°・設定 ${ov.pref || '-'}・angle ${ov.angle}・orientation ${window.orientation === undefined ? '-' : window.orientation}`,
    `印 ${document.documentElement.className || '-'}`,
    `卓の画面 ${vW()}×${vH()}・端末 ${window.innerWidth}×${window.innerHeight}・screen ${screen.width}×${screen.height}`,
    '押すと閉じます'].join('\n'));
}
function infoBig() {
  let o = document.getElementById('infobig');
  if (o) { o.remove(); return; }
  const info = $('info');
  if (!info.textContent.trim()) return;
  o = el('div', '');
  o.id = 'infobig';
  const box = o.appendChild(el('div', 'ibig'));
  o.appendChild(el('p', 'ibclose', '押すと閉じます'));
  o.addEventListener('click', () => o.remove());
  document.body.appendChild(o);
  box.addEventListener('scroll', () => infoBigMark(box));
  infoBigSync();
}
const infoBigMark = (box) => box.classList.toggle('more', box.scrollTop + box.clientHeight < box.scrollHeight - 2);
function infoBigSync() {
  const o = document.getElementById('infobig'), info = $('info');
  if (!o || !info.textContent.trim()) return;
  const box = o.querySelector('.ibig'), y = box.scrollTop;
  box.innerHTML = info.innerHTML;
  jpMark(box);
  box.querySelectorAll('button').forEach((b) => b.remove());
  nwFit(box);
  box.scrollTop = y;
  infoBigMark(box);
  setText(o.querySelector('.ibclose'), box.scrollHeight > box.clientHeight + 2 ? '上に送ると続き・押すと閉じます' : '押すと閉じます');
}
function markInfoMore() {
  const ib = document.querySelector('.ibox'), info = $('info');
  if (!ib) return;
  const cut = fitInfoLines(ib, info);
  ib.classList.toggle('more', cut || (info.scrollHeight > info.clientHeight + 2 && info.scrollTop + info.clientHeight < info.scrollHeight - 2));
}
function fitInfoLines(ib, info) {
  info.style.clipPath = info.style.webkitClipPath = '';
  if (!isLand()) { ib.classList.remove('tight'); return false; }
  ib.classList.toggle('tight', ib.clientHeight < 57);
  const H = document.documentElement, rot = H.classList.contains('rot'), rotR = H.classList.contains('rotR'), B = rot ? document.body.getBoundingClientRect() : null;
  const ty = (r) => (!rot ? [r.top, r.bottom] : rotR ? [B.right - r.right, B.right - r.left] : [r.left - B.left, r.right - B.left]);
  const ir = ty(info.getBoundingClientRect()), top = ir[0], vb = ib.parentNode && ib.parentNode.id === 'bandL' ? ir[1] : top + info.clientHeight, rg = document.createRange(), tw = document.createTreeWalker(info, NodeFilter.SHOW_TEXT);
  let y = Infinity;
  const all = [];
  for (let nd; (nd = tw.nextNode());) {
    if (!nd.nodeValue.trim()) continue;
    rg.selectNodeContents(nd);
    for (const r of rg.getClientRects()) { const [t, bt] = ty(r); all.push([t, bt]); if (bt - t > 1 && t > top + 2 && t < vb - .5 && bt > vb + 1.5) y = Math.min(y, t); }
  }
  if (y === Infinity) return false;
  let cut = y - 2;
  if (ib.parentNode && ib.parentNode.id === 'bandL') { let pb = -Infinity; for (const [t, bt] of all) if (t < y - 1 && bt > pb) pb = bt; cut = Math.max(cut, Math.min(y, pb - 1.5)); }
  info.style.clipPath = info.style.webkitClipPath = `inset(0 0 ${(vb - cut).toFixed(1)}px 0)`;
  return true;
}
function tileKind(t) { if (ZANMODE) return zanKind(t); return t < 108 ? t >> 2 : 27 + ((t - 108) >> 1); }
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
  if (Wg.length) {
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
function openShowSeat(p) {
  if (ZANMODE && ZAN_ZENKAI) return new Set(p.hand.slice(0, 13 - 3 * p.melds.length));   // ザンのオープンは、手牌を全部見せる（規定の「手牌を全て公開しての立直」）
  const n = p.hand.length, m = p.melds.length;
  if (n === 13 - 3 * m) return openShow(p.hand, p.tenpai);
  if (n === 14 - 3 * m) return openShow(p.hand.slice(0, -1), p.tenpai);
  return new Set();
}
function tileName(t) {
  if (t < 0) return 'back';
  if (ZANMODE) { const z = zanName(t); if (z) return z; }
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
const pullYobi = (t) => (ZANMODE && t >= 108 ? zanYobi(t) : KIND_SHORT[tileKind(t)]);
function tileLabel(t) {
  if (ZANMODE) { const z = zanLabel(t); if (z) return z; }
  const n = tileName(t), k = tileKind(t);
  const extra = { p5g: '（金）', p5r: '（紫）', s5g: '（金）', s5r: '（紫）', north_red: '（赤）', north_gold: '（金）', north_rocket: '（紫）', summer_rocket: '（紫）' }[n] || '';
  return n === 'pocchi' ? '白ぽっち' : KIND_JA[k] + extra;
}
function tileEl(t, cls) {
  const e = document.createElement('span');
  const [cx, cy] = SPRITE.pos[tileName(t)];
  const nm = tileName(t);
  e.className = 't ' + (cls || '') + (ZANMODE ? '' : /5g$|_gold$/.test(nm) ? ' gold' : /5r$|_rocket$/.test(nm) ? ' purple' : '');
  e.style.backgroundPosition = `calc(var(--w) * (.5 - ${cx + .5} * var(--zk, 1) + var(--zx, 0))) calc(var(--w) * ((.5 - ${cy + .5} * var(--zv, var(--zk, 1))) * 4 / 3 + var(--zy, 0))), 0 0`;
  e.setAttribute('role', 'img');
  e.setAttribute('aria-label', t < 0 ? '伏せた牌' : tileLabel(t));
  e.hai = t;
  return e;
}
const PAI_FILES = ['pai_zu_zan.webp', 'pai_te.png', 'pai_ne.png', 'pai_ne_r.png', 'pai_ne_l.png', 'pai_men.png', 'pai_sok.png', 'pai_hi.png', 'pai_mi.png', 'pai_hi_y.png', 'pai_ura.png'];
const BAN_FILES = ['ban_b.webp', 'tsuki_akarui.webp', 'tsuki_kurai.webp', 'chip_ten.webp'];
const PAI = { st: '', img: null };
function paiShow() { if (PAI.st === 'ok' && !PAI.ban) PAI.ban = BAN_FILES.map((f) => { const x = new Image(); x.src = f; return x; }); const c0 = document.documentElement.classList, was = c0.contains('pai'); c0.toggle('pai', PAI.st === 'ok'); if (was !== c0.contains('pai') && isLand()) { relayout(); if (S && S.players) draw(); } const w = $('paist'); if (w) w.hidden = PAI.st !== 'ng'; }
async function paiYomu() {
  try { PAI.img = await Promise.all(PAI_FILES.map(async (f) => { const x = new Image(); x.src = f; await x.decode(); if (!x.naturalWidth) throw new Error(f); if (/png$/.test(f)) { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(x, -(x.naturalWidth >> 1), 3 - x.naturalHeight); if (!g.getImageData(0, 0, 1, 1).data[3]) throw new Error(f); }   return x; })); PAI.st = 'ok'; } catch (e) { PAI.st = 'ng'; }
  paiShow();
}
paiYomu();
const JT_DONE = window.__jtDone || (window.__jtDone = new WeakSet());
const JT_JA = /[\u3041-\u3096\u30A1-\u30FA\u30FC\u4E00-\u9FFF\u3400-\u4DBF々〆]/;
const JT_CLOSE = '、。・，．！？!?）」』】〕〉》…：；)]}';
const JT_OPEN = '（「『【〔〈《([{';
const JT_HEAD_NG = JT_CLOSE + 'ーゝゞヽヾ々〻ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ';
const JT_PART = 'のをがはにでともへやかてばずど';
const JT_UNITS = '巡目|巡|枚|回|%|％|倍|局|点|本|件|問|字|人|秒|分|位|種|段|行|割|番|個|σ|px';
const JT_RAW = /^(?:OPTION|TITLE|TEXTAREA|STYLE|SCRIPT)$/;
const JT_SKIP = 'textarea, input, select, option, svg, script, style, noscript, title';
const jtCls = (s) => s.replace(/[\\\]\[^\-(){}]/g, '\\$&');
const JT_SM = 'ーゝゞヽヾ々〻ぁぃぅぇぉっゃゅょゎゕゖ';
const JT_UNIT_RE = (() => {
  const P = `(?:[${jtCls(JT_OPEN)}][ 　]*)*`, T = `(?:[${JT_SM}]*(?:[ 　]*[${jtCls(JT_CLOSE)}])*)`, K = '\u4E00-\u9FFF\u3400-\u4DBF々〆';
  return new RegExp([
    `${P}[0-9０-９]*[\u30A1-\u30FA\u30FC]{2,}${T}`,
    `${P}[0-9]*[A-Za-z][0-9A-Za-z]*${T}`,
    `${P}[約第計各全毎]?[+\u2212\\-±]?[0-9０-９][0-9０-９.,]*(?:万|億)?(?:(?:${JT_UNITS})目?)?${T}`,
    `${P}(?:(?![約第計各全毎][0-9０-９])[${K}]){2,}${T}`,
    `(?:[${jtCls(JT_OPEN)}][ 　]*)+[^\\s]${T}`,
    `[^\\s](?:[ 　]*[${jtCls(JT_CLOSE)}])+`,
  ].join('|'), 'gu');
})();
const JT_GLUE_RE = new RegExp(`[^\\s${JT_SM}][${JT_SM}]+(?:[ 　]*[${jtCls(JT_CLOSE)}])*`, 'gu');
function jpCutSet(s) {
  const cut = new Set(), H = /[\u3041-\u3096]/, K = /[\u4E00-\u9FFF\u3400-\u4DBF々〆]/;
  for (let i = 1; i < s.length; i++) {
    const c = s[i];
    if (!H.test(s[i - 1]) || H.test(c) || /\s/.test(c) || JT_HEAD_NG.includes(c)) continue;
    if (K.test(c) && !JT_PART.includes(s[i - 1]) && (K.test(s[i - 2] || '') || (H.test(s[i - 2] || '') && K.test(s[i - 3] || '')))) continue;
    cut.add(i);
  }
  for (const m of s.matchAll(/(?:ほうが|のは)(?=[\u3041-\u3096])/g)) cut.add(m.index + m[0].length);
  for (const m of s.matchAll(/の(?=ほうが)/g)) cut.add(m.index + 1);
  return cut;
}
function jtNode(t) { const n = document.createTextNode(t); JT_DONE.add(n); return n; }
function jtWb() { const w = document.createElement('span'); w.className = 'wb'; return w; }
function jpText(s, nb) {
  s = s === undefined || s === null ? '' : String(s);
  const f = document.createDocumentFragment();
  if (!s) return f;
  if (nb || !JT_JA.test(s)) { f.appendChild(jtNode(s)); return f; }
  const units = [];
  for (const m of s.matchAll(JT_UNIT_RE)) if (m[0].length >= 2) units.push([m.index, m.index + m[0].length]);
  const cut = jpCutSet(s);
  for (let j = 1; j < units.length; j++) if (units[j - 1][1] === units[j][0]) cut.add(units[j][0]);
  const glue = [...s.matchAll(JT_GLUE_RE)].map((m) => [m.index, m.index + m[0].length]);
  if (glue.length) {
    const all = [...units, ...glue].sort((x, y) => x[0] - y[0] || y[1] - x[1]);
    units.length = 0;
    for (const [a, b] of all) { const L = units[units.length - 1]; if (L && a < L[1]) L[1] = Math.max(L[1], b); else units.push([a, b]); }
  }
  units.forEach(([a, b]) => { for (let i = a + 1; i < b; i++) cut.delete(i); });
  units.forEach(([a, b]) => { if (/[\u30A1-\u30FA\u30FCA-Za-z]/.test(s[b - 1] || '') && /[\u4E00-\u9FFF\u3400-\u4DBF々〆]/.test(s[b] || '') && /[\u3041-\u3096]/.test(s[b + 1] || '') && !JT_PART.includes(s[b + 1]) && !JT_HEAD_NG.includes(s[b + 1])) cut.add(b); });
  for (const i of [...cut]) if (JT_HEAD_NG.includes(s[i]) || JT_OPEN.includes(s[i]) || JT_OPEN.includes(s[i - 1]) || /\s/.test(s[i]) || /\s/.test(s[i - 1])) cut.delete(i);
  const cs = [...cut].sort((x, y) => x - y);
  cs.forEach((a, j) => { const x = s.slice(a, j + 1 < cs.length ? cs[j + 1] : s.length); if ([...x.replace(/[）」』]/g, '')].length <= (/[）」』]$/.test(x) ? 2 : 1)) cut.delete(a); });
  if (!units.length && !cut.size) { f.appendChild(jtNode(s)); return f; }
  const marks = [...new Set([0, s.length, ...cut, ...units.flat()])].sort((x, y) => x - y);
  let ui = 0, buf = '';
  const put = () => { if (buf) { f.appendChild(jtNode(buf)); buf = ''; } };
  for (let j = 0; j + 1 < marks.length; j++) {
    const a = marks[j], b = marks[j + 1];
    if (cut.has(a)) { put(); f.appendChild(jtWb()); }
    while (ui < units.length && units[ui][1] <= a) ui++;
    if (ui < units.length && units[ui][0] === a) { put(); const w = document.createElement('span'); w.className = 'nw'; w.appendChild(jtNode(s.slice(a, b))); f.appendChild(w); }
    else buf += s.slice(a, b);
  }
  put();
  return f;
}
function setText(e, s) {
  s = s === undefined || s === null ? '' : String(s);
  if (JT_RAW.test(e.tagName) || !JT_JA.test(s)) { e.textContent = s; return e; }
  const nb = e.classList.contains('nw');
  if (!nb) e.classList.add('jt');
  e.replaceChildren(jpText(s, nb));
  return e;
}
function jpPh(t, cls) {
  const y = document.createElement('span');
  y.className = cls || 'nw';
  y.classList.add('jt');
  y.dataset.ph = '1';
  y.appendChild(jpText(t));
  return y;
}
function jpSpan(t) { const y = document.createElement('span'); y.className = 'jt'; y.appendChild(jpText(t)); return y; }
function jpFix(root) {
  if (!root) return;
  const ns = [], tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!JT_DONE.has(n) && JT_JA.test(n.nodeValue) && n.parentElement && !n.parentElement.closest(JT_SKIP)) ns.push(n);
  }
  ns.forEach((n) => {
    const pe = n.parentElement, nb = !!pe.closest('.nw');
    if (!nb) pe.classList.add('jt');
    n.replaceWith(jpText(n.nodeValue, nb));
  });
}
function jpMark(root) {
  if (!root) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) JT_DONE.add(n);
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) setText(e, text);
  return e;
}
let ex = null, engMod = null, engBytes = null, engDown = false, pastLoaded = false;
function wrapEngine(fn, name) {
  return (...a) => { try { return fn(...a); } catch (err) { if (err instanceof WebAssembly.RuntimeError) engineFail(err, name, a); throw err; } };
}
async function bootEngine() {
  const raw = (await WebAssembly.instantiate(engMod, {})).exports, w = {};
  Object.keys(raw).forEach((k) => { w[k] = typeof raw[k] === 'function' ? wrapEngine(raw[k], k) : raw[k]; });
  ex = w;
  ex.__wasm_call_ctors();
  ex.api_init();
  if (ZANMODE) { ex.api_set_rule(3); if (typeof zanGoalPut === 'function') zanGoalPut(ex); zanNedanPut(ex); }
}
async function loadEngine() {
  engBytes = Uint8Array.from(atob(window.ENGINE_B64), (c) => c.charCodeAt(0));
  engMod = await WebAssembly.compile(engBytes);
  await bootEngine();
}
function liveRecorded() { const c = G.chunk && G.chunk[G.chunk.length - 1]; return !!(c && G.seed && c.n === G.handNo && c.seed[0] === G.seed[0] && c.seed[1] === G.seed[1]); }
function liveKey() { return [G.sid || '', G.handNo, (G.seed || []).join('.'), (G.decs || []).join(',')].join('|'); }
let ENG_LOOP = { key: '', armed: false };
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { ENG_LOOP.armed = false; }, true));
let REMAIN_OFF = '';
let ENG_NESTED = '';
let PAST_REC = null;
let IN_TRIV = 0;
const BAD_REPLAY = new Set();
const recKey = (r) => [r.sid || '', r.n, (r.seed || []).join('.'), r.d, r.h, r.k, r.hs | 0, r.mn | 0, (r.pol || []).join('.'), r.e || '', (r.decs || []).join(',')].join('|');
const ENGLOG_MEM = [];
function engLog(o) {
  if (REC_OFF) { ENGLOG_MEM.push(Object.assign({ t: new Date().toISOString(), e: ENGINE_VER, app: APP_VER }, o)); if (ENGLOG_MEM.length > 20) ENGLOG_MEM.shift(); return; }
  try {
    const log = JSON.parse(localStorage.getItem('rocket5_engfail') || '[]');
    log.push(Object.assign({ t: new Date().toISOString(), e: ENGINE_VER, app: APP_VER }, o));
    localStorage.setItem('rocket5_engfail', JSON.stringify(log.slice(-20)));
  } catch (e2) {   }
}
function engGuard(e) { if (!(e instanceof WebAssembly.RuntimeError)) throw e; }
function engineFail(err, name, args) {
  if (engDown) {
    ENG_NESTED = name || '';
    engLog({ msg: String(err && err.message || err), fn: name || '', nested: 1, n: G.handNo });
    return;
  }
  engDown = true;
  console.error('engine', name, err);
  const rvNow = rv, recd0 = liveRecorded(), key = liveKey();
  endSeq++; ending = false;
  if (typeof AUTO !== 'undefined') {
    const autoFail = name === 'api_evcmp' && !rvNow && !pastLoaded && AUTO.running;
    AUTO.token++;
    if (AUTO.running) { AUTO.running = false; AUTO.done = autoFail; }
  }
  if (name === 'api_remain') REMAIN_OFF = key;
  const inTriv = IN_TRIV > 0;
  const replaying = !!rvNow || pastLoaded || inTriv || name === 'api_evcmp' || name === 'api_shape';
  const feature = replaying || name === 'api_remain';
  if (pastLoaded && PAST_REC) BAD_REPLAY.add(recKey(PAST_REC));
  {
    const a = Array.from(args || []).slice(0, 8).map((v) => (typeof v === 'number' ? v : String(v).slice(0, 20)));
    const rr = (rvNow && rvNow.rec) || (pastLoaded && PAST_REC) || null;
    engLog({ msg: String(err && err.message || err), fn: name || '', args: a, dec: name === 'api_decide' ? a[0] : null,
      n: G.handNo, recd: recd0 ? 1 : 0, seed: (G.seed || []).slice(), d: curStart ? curStart.d : G.dealer, h: curStart ? curStart.h : G.honba, k: curStart ? curStart.k : G.kyotaku, hs: G.human, mn: G.handMn | 0,
      pol: (G.handPol || G.pol || []).slice(), decs: (G.decs || []).slice(), rv: rvNow ? (rvNow.set ? 'set' : rvNow.quiz ? 'drill' : rvNow.src || 1) : 0,
      where: inTriv ? 'triv' : replaying ? 'replay' : 'live', past: rr ? { n: rr.n, t: rr.t || '', seed: (rr.seed || []).slice(), d: rr.d, h: rr.h, k: rr.k, hs: rr.hs, mn: rr.mn | 0, pol: (rr.pol || []).slice(), e: rr.e || '', nd: (rr.decs || []).length, at: rvNow && rvNow.list ? rvNow.list[rvNow.pos] : null } : null });
  }
  if (ZANMODE) { zanFail(); return; }
  const cleanup = () => {
    playing = false; skip = false;
    if (rv) { rv.stop = true; rv = null; }
    document.body.classList.remove('review', 'drill', 'pset');
    ['menu', 'ask', 'mio'].forEach((id) => $(id).classList.remove('on'));
    yasClose(true);
  };
  (async () => {
    await bootEngine();
    cleanup();
    const recd = liveRecorded();
    const liveBad = name === 'api_decide' && !replaying;
    const loop = !feature && ENG_LOOP.armed && ENG_LOOP.key === key;
    if (!liveBad && !loop) {
      let back = false;
      try { back = restoreLiveEngine() && S.status >= 0; } catch (e) { if (!(e instanceof WebAssembly.RuntimeError)) throw e; await bootEngine(); }
      if (back) back = await drawAfterFail();
      if (back) {
        if (!feature) ENG_LOOP = { key, armed: true };
        engDown = false;
        if (S.status !== 0) closeSheet();
        saveLocal();
        flash(rvNow ? '続けられない所があったので、開いていた画面を閉じて、対局に戻しました' : '続けられない所があったので、卓を整え直しました（対局はそのままです）', 6000);
        if (S.status === 0) { if (recd) showResult(); else endOfHand(); }
        return;
      }
    }
    const raw = !recd && G.decs.length > 0 && !!RESUMED && RESUMED === key;
    if (raw) { holdRaw('異常の後に戻せない'); G.inHand = false; }
    if (!recd && G.handNo > 0) G.handNo--;
    ENG_LOOP = { key: '', armed: false };
    startHand(false);
    engDown = false;
    draw();
    if (S.status === 0) endOfHand();
    openLobby();
    flash(recd ? '卓を整え直しました。終わった局の記録は残っています。次の局を始めます'
      : raw ? rawMsg('打ちかけの局を戻せなかったので')
      : 'この局を続けられなくなったので、取り消しました（記録には残しません）。新しい局を始めます', 6000);
  })().catch((e) => { engDown = false; console.error('engine boot', e); flash('卓を整えられませんでした。ページを開き直してください', 60000); });
}
async function drawAfterFail() {
  for (let t = 0; t < 2; t++) {
    ENG_NESTED = '';
    try { draw(); return true; } catch (e) {
      if (!(e instanceof WebAssembly.RuntimeError)) throw e;
      const fn = ENG_NESTED;
      await bootEngine();
      if (fn !== 'api_remain' || t > 0) return false;
      REMAIN_OFF = liveKey();
      try { if (!restoreLiveEngine() || S.status < 0) return false; } catch (e2) { if (!(e2 instanceof WebAssembly.RuntimeError)) throw e2; await bootEngine(); return false; }
    }
  }
  return false;
}
function readMekuri(w) {
  const q = new Int32Array(ex.memory.buffer, ex.api_fuyu(w), 8 + 10 * 64), hai = [];
  for (let i = 0; i < q[0]; i++) { const o = 8 + q[5] * i, atari = []; for (let k = 0; k < 3; k++) if (q[o + 5 + 2 * k] > 0) atari.push({ k: q[o + 4 + 2 * k], n: q[o + 5 + 2 * k] }); hai.push({ retsu: q[o], dan: q[o + 1], t: q[o + 2], n: q[o + 3], atari }); }
  return { hai, retsu: q[1], kansou: !!q[2], tokuten: q[3], ryoudan: !!q[4] };
}
const pmText = (x) => (x.pt <= 0 ? '0%' : x.pt < 5 ? '1%未満' : `約${Math.round(x.pt / 10)}%`);
// 画面に出す放銃率（千分率）。エンジンが渡す値は五等の対局で数えた見積もりなので、このルールの標準の打ち手どうしの対局に合わせ直す。打ち方・記録・エンジンには触らない
//   HJ＝当てはめた倍率（千分率）。A 区分×見えている枚数、L 残りの山、S 危なさの合計、T リーチの巡目、N リーチの人数、残りは掛け合わせのずれ
//   リーチした後に通った牌を組み立てられない時は null（エンジンの値のまま）
const HJ = { A: [1420,1176,975,1000,1207,1152,128,1000,883,965,112,1000,1473,1469,2062,1000,1872,1758,1585,1262,1213,1015,975,693,1372,1284,1181,1031,824,718,725,450,1066,1021,1020,780,796,748,644,595,1118,1071,1020,1123,1355,1262,1184,1153], L: [1685,1624,1598,1373,1146,1118,969,943,902], S: [1788,1304,1232,1090,994,974,901,834,716], T: [1013,1012,968], N: [999,1004], CL: [989,1055,1079,970,890,1158,1290,922,916,852,935,1031,863,812,828,834,805,893,989,1060,838,798,834,780,772,847,986,1065,713,729,803,849,721,830,966,1086,755,779,773,726,703,789,897,991,750,864,1016,1137], CS: [1211,1020,879,1269,983,886,1278,1034,837,1134,931,860,1112,1016,954,1086,961,885,1074,1003,976,1044,942,1016,1094,998,976,1005,942,1086,1094,999,949,1150,1036,959], LS: [955,915,973,980,942,965,1007,978,976,1020,1016,1006], CT: [935,1129,905,935,1151,882,986,1087,877,844,972,1308,885,1004,1185,1073,948,1050,939,982,1122,1037,1005,972,966,990,1059,1106,935,1071,915,979,1121,916,984,1145] };
const HJ_BASE = [[48, 28, 4, 0], [44, 26, 4, 0], [52, 27, 3, 0], [50, 28, 4, 0], [63, 58, 58, 73], [65, 59, 47, 50], [95, 100, 108, 132], [115, 124, 135, 143], [132, 147, 167, 193], [85, 82, 78, 77], [106, 113, 130, 145], [120, 135, 156, 192]];
const HJ_NEAR = [[95, 70], [120, 83], [134, 108]], HJ_JI = [90, 103, 217], HJ_LB = [3, 6, 9, 15, 21, 27, 33, 41], HJ_SB = [900, 1108, 1297, 1433, 1548, 1655, 1768, 1914], HJ_L4 = [0, 0, 0, 1, 2, 2, 3, 3, 3], HJ_S3 = [0, 0, 1, 1, 1, 2, 2, 2, 2];
function hojuuRitsu(s) {
  const R = [0, 1, 2].filter((i) => i !== s.human && s.players[i].riichi);
  if (!R.some((i) => !s.players[i].open)) return null;
  const pass = riPass(s); if (!pass) return null;
  const mie = new Array(27).fill(0), e = new Int32Array(ex.memory.buffer, ex.api_extra(), 9), ba = e[8] * 2 < e[3] ? 20 : 21, ids = new Set(s.dora.concat(s.players[s.human].hand));
  s.players.forEach((p) => { p.river.forEach((t) => ids.add(t)); p.melds.forEach((m) => m.tiles.forEach((t) => ids.add(t))); });
  ids.forEach((t) => { const k = tileKind(t); if (k < 27) mie[k]++; });
  const hito = R.filter((i) => !s.players[i].open).map((r) => {
    const p = s.players[r], kawa = p.river.map(tileKind), rt = p.rflag.findIndex((f) => f & 2) + 1, t = rt <= 5 ? 0 : rt <= 9 ? 1 : 2, kaze = 20 + (r - s.dealer + 3) % 3, mae = kawa.slice(0, 6), v = [], kubun = [];
    let gen = pass[r]; kawa.forEach((k) => { if (k < 27) gen |= 1 << k; });
    const ari = (k) => (gen >>> k) & 1;
    let sum = 0;
    for (let k = 0; k < 27; k++) {
      const n = k % 9 + 1;
      let c = -1, bai = HJ_JI[t];
      if (!ari(k)) c = k >= 20 ? (k >= 23 || k === ba || k === kaze ? 0 : 1) : k >= 18 ? 2 : n <= 3 ? 9 - 2 * (4 - n) + 1 - ari(k + 3) : n >= 7 ? 9 - 2 * (n - 6) + 1 - ari(k - 3) : 11 - ari(k - 3) - ari(k + 3);
      if (k < 18) {
        bai = HJ_NEAR[t][mae.some((x) => x < 18 && (x < 9) === (k < 9) && x !== k && Math.abs(x - k) <= 2) ? 1 : 0];
        if ((n > 7 || mie[k + 1] >= 4 || mie[k + 2] >= 4) && (n < 3 || mie[k - 1] >= 4 || mie[k - 2] >= 4)) bai = Math.floor(bai * 84 / 100);
      }
      kubun[k] = c; v[k] = c < 0 ? 0 : Math.floor(HJ_BASE[c][Math.min(4, Math.max(1, mie[k])) - 1] * bai / 100);
      sum += v[k];
    }
    const a = HJ_LB.filter((x) => s.left >= x).length, b = HJ_SB.filter((x) => sum >= x).length, a4 = HJ_L4[a], b3 = HJ_S3[b];
    return (k) => {
      const c = kubun[k], m = Math.min(4, Math.max(1, mie[k])) - 1;
      if (c < 0) return 0;
      if (c <= 3 && m === 3) return 1;   // 4枚見えの字牌・萬子・1・9のスジ。国士無双だけに当たる（数えると 0.02〜0.3%）
      return Math.min(950, [HJ.A[c * 4 + m], HJ.L[a], HJ.S[b], HJ.T[t], HJ.N[R.length > 1 ? 1 : 0], HJ.CL[c * 4 + a4], HJ.CS[c * 3 + b3], HJ.LS[a4 * 3 + b3], HJ.CT[c * 3 + t]].reduce((q, x) => q * x / 1000, Math.max(1, v[k])));
    };
  });
  return (t) => { const k = tileKind(t); return k > 26 ? 0 : Math.floor(1000 * (1 - hito.reduce((q, f) => q * (1 - f(k) / 1000), 1)) + 0.5); };
}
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
    const pt = ex.api_pmt ? new Int32Array(ex.memory.buffer, ex.api_pmt(), 14) : null;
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
    for (let i = 0; i < 3; i++) det.paid.push([a[d + D.PAID + 3 * i], a[d + D.PAID + 3 * i + 1], a[d + D.PAID + 3 * i + 2]]);
    for (let j = 0; j < a[d + D.NYAKU]; j++) det.yakuHan.push({ y: a[d + D.YAKU + 2 * j], han: a[d + D.YAKU + 2 * j + 1] });
    if (det.fuyu > 0 && ex.api_fuyu) det.mekuri = readMekuri(w);
    s.wins.push({ who: a[q], rank: a[q + 1], han: a[q + 2], chips: a[q + 3], yaku, dora: a[q + 6], ura: a[q + 7], riichi: a[q + 8], open: a[q + 9], ippatsu: a[q + 10],
      almighty: a[q + 11], fuyu: a[q + 12], tile: a[q + 13], fu: a[q + 14], yakuHan: a[q + 15], tsumo: a[q + 16], riinomi: a[q + 17], dice: a[q + 18], menzen: a[q + 19], det });
  }
  for (let i = 0; i < 3; i++) { const row = []; for (let k = 0; k < 12; k++) row.push(a[ST.CAT + i * 12 + k]); s.cat.push(row); }
  if (s.opts && typeof riPass === 'function') { const f = hojuuRitsu(s); if (f) s.opts.tiles.forEach((x) => { if (x.can) x.pt = f(x.t); }); }
  return ZANMODE ? zanState(s) : s;
}
const LS_KEY = 'rocket5.table.v1';
const LS_ARCH = 'rocket5.table.archive.v1';
const G = {
  sid: '', handNo: 0, dealer: 0, honba: 0, kyotaku: 0, totals: [0, 0, 0], human: 0, pol: [147, 147, 147], polv: 147, hint: false, speed: 400, mn: false, handMn: 0, decl: true, oadv: true, oa: 0,
  seed: [0, 0], decs: [], sugs: [], turns: [], kinds: [], undo: 0, hinted: 0, adv: [], hseen: false, tp: false, chunk: [], chunkNo: 0, lifetime: null, note: '',
  hown: '', gown: '', inHand: false,
  sw: { a: 1, n: 1, p: 1 }, hold: -1, swk: false, swo: false,
};
let S = null;
let sel = -1;
let mode = null;
let playing = false, skip = false;
let skipAt = 0, sheetAt = 0;
const SHEET_MAX = 4000;
let sheetEnd = 0;
function sheetMamoru() { const t = Date.now(); sheetAt = t + 400; sheetEnd = t + SHEET_MAX; }
let ending = false, endSeq = 0;
let mise = 0;   // 何回目の「動きを見せる」か。見せている間に別の局を配ったら、前の分は、その後に何もしない（続けると、同じ局を二重に精算する）
function miseYame() { mise++; playing = false; }
let db = null, dbState = 'wait';
let ARCH = { hands: [], dirty: {}, held: {}, last: '' };
let HELD = {};
const GAME_KEYS = ['sid', 'handNo', 'dealer', 'honba', 'kyotaku', 'totals', 'handPol', 'handMn', 'seed', 'decs', 'sugs', 'turns', 'kinds', 'undo', 'hinted', 'oa', 'adv', 'hseen', 'chunk', 'chunkNo', 'hown', 'gown', 'inHand', 'resp', 'sw', 'hold'];
function gameSnap() { const g = {}; GAME_KEYS.forEach((k) => { g[k] = G[k]; }); return JSON.parse(JSON.stringify(g)); }
let LOCAL_READ_OK = true, ARCH_READ_OK = true;
function saveLocal() {
  if (ZANMODE) return zanSave();
  if (!canWrite()) return false;
  if (LS_OFF || !LOCAL_READ_OK) { LOCAL_OK = false; return false; }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(Object.assign(gameSnap(), { cv: 3, pol: G.pol, hint: G.hint, speed: G.speed, mn: G.mn, decl: G.decl, oadv: G.oadv, polv: G.polv, tp: G.tp, swk: G.swk, swo: G.swo, held: HELD })));
    LOCAL_OK = true;
    return true;
  } catch (e) { LOCAL_OK = false; return false;   }
}
const localWhy = () => (LS_OFF ? 'このタブでは端末の保存を使えない' : !LOCAL_READ_OK ? '開いた時に端末の対局の保存を読めなかった（このページでは書かない）' : '端末の容量が足りない');
function loadLocal() {
  if (LS_OFF) return null;
  try { const v = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); return v && v.sid ? v : null; } catch (e) { LOCAL_READ_OK = false; return null; }
}
const LS_LAST = 'rocket5.table.last.v1';
const ARCH_CAP = 2000;
const isRec = (h) => !!h && typeof h === 'object' && !Array.isArray(h);
let LAST_READ_OK = true;
function loadArchive() {
  if (LS_OFF) return;
  try {
    const v = JSON.parse(localStorage.getItem(LS_ARCH) || 'null');
    if (v && Array.isArray(v.hands)) ARCH = { hands: v.hands.filter(isRec), dirty: v.dirty || {}, held: v.held || {}, last: '' };
  } catch (e) { ARCH_READ_OK = false;   }
  try { ARCH.last = localStorage.getItem(LS_LAST) || ''; } catch (e) { ARCH.last = ''; LAST_READ_OK = false; }
}
function setLast(o) {
  ARCH.last = o || '';
  if (!canWrite() || LS_OFF || !ARCH_READ_OK || !LAST_READ_OK) return;
  try { if (o) localStorage.setItem(LS_LAST, o); else localStorage.removeItem(LS_LAST); } catch (e) {   }
}
const hk3 = (h) => `${h.sid}|${h.n}|${Array.isArray(h.seed) ? h.seed.join(',') : ''}`;
const TAB = Math.random().toString(36).slice(2, 8);
const LS_YIELD = 'rocket5.table.yield.v1';
let TABMODE = 'lock';
let WRITER = false;
let REC_OFF = false;
let LOADED = false;
let YIELDING = false;
let WRITER_FREE = null;
let TAB_STATE = '', TAB_TAKING = false, TAB_ABORT = null;
let LS_OFF = false;
function tabModeInit() {
  try { localStorage.getItem(LS_KEY); } catch (e) { LS_OFF = true; }
  TABMODE = navigator.locks && typeof navigator.locks.request === 'function' ? 'lock' : 'off';
}
function canWrite() { return WRITER && LOADED; }
function claimWriter(wait) {
  if (TABMODE !== 'lock') return Promise.resolve('off');
  return new Promise((resolve) => {
    let got = false;
    const cb = (lock) => {
      if (!lock) { resolve(false); return null; }
      got = true; WRITER = true; YIELDING = false;
      resolve(true);
      return new Promise((free) => { WRITER_FREE = free; });
    };
    let p;
    try {
      let opt = { ifAvailable: true };
      if (wait) { TAB_ABORT = typeof AbortController === 'function' ? new AbortController() : null; opt = TAB_ABORT ? { signal: TAB_ABORT.signal } : {}; }
      p = navigator.locks.request('rocket5-writer', opt, cb);
    } catch (e) { p = Promise.reject(e); }
    Promise.resolve(p).catch((err) => {
      if (got) { tabLost(); return; }
      if (err && err.name === 'AbortError') { resolve(false); return; }
      TABMODE = 'off';
      resolve('off');
    });
  });
}
const INFLIGHT = new Set();
function track(p) {
  const q = Promise.resolve(p).catch(() => {});
  INFLIGHT.add(q);
  q.then(() => INFLIGHT.delete(q));
  return p;
}
let LOCAL_OK = true;
async function yieldWriter() {
  if (!WRITER || YIELDING) return;
  const unsaved = () => LOADED && (!LOCAL_OK || !ARCH_OK);
  const refuse = () => {
    try { if (TAB_CH) TAB_CH.postMessage({ t: 'refuse', from: TAB }); } catch (e) {   }
    try { localStorage.setItem(LS_YIELD, 'refuse:' + TAB + ':' + Date.now()); } catch (e) {   }
    flash('ほかのタブが続けようとしましたが、この端末に保存できていない記録があるので、このタブで続けます', 6000);
  };
  if (unsaved()) { refuse(); return; }
  try { bgYield(); } catch (e) { console.error('bg', e); }
  YIELDING = true;
  tabShow('yield');
  for (let n = 0; n < 50; n++) {
    const w = writeChain, all = [w, ...INFLIGHT];
    await Promise.all(all.map((x) => Promise.resolve(x).catch(() => {})));
    if (w === writeChain && !INFLIGHT.size) break;
  }
  if (unsaved()) {
    YIELDING = false; tabHide(); refuse();
    if (ID.st === 'conn') connectDb(); else resendDirty();
    bgKick();
    drawSync();
    return;
  }
  const free = WRITER_FREE;
  WRITER_FREE = null;
  WRITER = false; YIELDING = false;
  if (free) free();
  tabLost();
}
function tabLost() {
  WRITER = false;
  CONN_GEN++;
  db = null; dbState = 'none';
  tabShow('gone');
}
const TAB_CH = typeof BroadcastChannel === 'function' ? new BroadcastChannel('rocket5-tab') : null;
function onRefused() {
  if (!TAB_TAKING) return;
  if (TAB_ABORT) { try { TAB_ABORT.abort(); } catch (e) {   } }
  tabShow('refused');
}
if (TAB_CH) TAB_CH.onmessage = (e) => {
  if (!e.data || e.data.from === TAB) return;
  if (e.data.t === 'yield') yieldWriter();
  if (e.data.t === 'refuse') onRefused();
};
window.addEventListener('storage', (e) => {
  if (e.key !== LS_YIELD || !e.newValue) return;
  if (e.newValue.startsWith('refuse:')) { if (!e.newValue.startsWith('refuse:' + TAB + ':')) onRefused(); return; }
  if (!e.newValue.startsWith(TAB + ':')) yieldWriter();
});
function askYield() {
  try { if (TAB_CH) TAB_CH.postMessage({ t: 'yield', from: TAB }); } catch (e) {   }
  try { localStorage.setItem(LS_YIELD, TAB + ':' + Date.now()); } catch (e) {   }
}
function tabShow(kind) {
  TAB_STATE = kind;
  let box = $('tabwait');
  if (!box) { box = el('div'); box.id = 'tabwait'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'ほかのタブ'); document.body.appendChild(box); }
  if (box.contains(document.activeElement)) document.activeElement.blur();
  box.replaceChildren();
  const inner = el('div', 'twbox');
  inner.appendChild(el('p', '', {
    busy: 'ほかのタブで、この卓を使っています。',
    wait: '前のタブの書き込みが終わるのを待っています…',
    stuck: '前のタブが応えません。前のタブを閉じると、このタブで続けます。',
    yield: 'ほかのタブに引き継いでいます…',
    gone: 'ほかのタブで続けています。このタブは止めました。',
    refused: '前のタブに、この端末に保存できていない記録があります。前のタブで記録を確かめてから、もう一度押してください。',
  }[kind] || ''));
  if (kind === 'busy' || kind === 'gone' || kind === 'refused') {
    const b = el('button', 'act primary big', 'このタブで続ける');
    b.type = 'button';
    b.addEventListener('click', () => tabTake());
    inner.appendChild(b);
    inner.appendChild(el('p', 'small', kind === 'gone' ? '押すと、前のタブを止めて、このタブで読み直します。' : '押すと、前のタブは書き込みを終えてから止まり、このタブで読み直して続きを打てます。'));
  }
  box.appendChild(inner);
  box.classList.add('on');
  [...document.body.children].forEach((e) => { if (e !== box && !e.inert) { e.inert = true; TAB_INERT.add(e); } });
}
const TAB_INERT = new Set();
function tabHide() {
  TAB_STATE = '';
  const box = $('tabwait');
  if (box) box.classList.remove('on');
  TAB_INERT.forEach((e) => { e.inert = false; });
  TAB_INERT.clear();
}
async function tabTake() {
  if (TAB_TAKING) return;
  TAB_TAKING = true;
  tabShow('wait');
  const slow = setTimeout(() => { if (!WRITER && TAB_STATE === 'wait') tabShow('stuck'); }, 4000);
  askYield();
  const got = await claimWriter(true);
  clearTimeout(slow);
  TAB_TAKING = false;
  if (got !== true) { if (TAB_STATE !== 'refused') tabShow('busy'); return; }
  try { sessionStorage.setItem('rocket5.take', '1'); } catch (e) {   }
  location.reload();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || TAB_STATE !== 'busy' || TAB_TAKING || WRITER) return;
  claimWriter(false).then((ok) => { if (ok === true && TAB_STATE === 'busy') location.reload(); });
});
function capArchive() {
  let over = ARCH.hands.length - ARCH_CAP;
  if (over <= 0) return;
  const order = ARCH.hands.map((h, i) => i).sort((a, b) => String(ARCH.hands[a].t || '').localeCompare(String(ARCH.hands[b].t || '')) || a - b);
  const drop = new Set();
  for (const i of order) {
    if (over <= 0) break;
    const h = ARCH.hands[i];
    if (h === LAST_REC || h.u || isDirty(h.sid, h.c, h.o || '') || ARCH.held[dirtyKey(chunkKey(h.sid, h.c), h.o || '')]) continue;
    drop.add(i); over--;
  }
  if (drop.size) ARCH.hands = ARCH.hands.filter((h, i) => !drop.has(i));
}
let ARCH_OK = true;
function saveArchive() {
  if (!canWrite()) return false;
  if (LS_OFF || !ARCH_READ_OK) { ARCH_OK = false; return false; }
  capArchive();
  try { localStorage.setItem(LS_ARCH, JSON.stringify({ hands: ARCH.hands, dirty: ARCH.dirty, held: ARCH.held })); ARCH_OK = true; return true; } catch (e) { ARCH_OK = false; return false; }
}
function chunkKey(sid, c) { return `${sid}-${String(c).padStart(3, '0')}`; }
const ownerOf = (d) => (d ? String(d.owner || 'claude') : '');
const dirtyKey = (key, o) => `${key}@${o || ''}`;
function dirtySplit(k) { const i = k.lastIndexOf('@'); return i < 0 ? [k, ''] : [k.slice(0, i), k.slice(i + 1)]; }
let DSEQ = 0;
const nextMark = () => `${TAB}:${++DSEQ}`;
function unmark(k) { delete ARCH.dirty[k]; }
function markDirty(sid, c, o) { ARCH.dirty[dirtyKey(chunkKey(sid, c), o)] = nextMark(); }
let LAST_REC = null;
const viewer = () => (ID.st === 'ok' ? (ID.d && ID.d === db ? ID.o : '') : ID.st === 'none' ? ARCH.last || '' : '');
function liveRec(hand, seed) {
  const ok = (x) => !!x && x.sid === G.sid && x.n === hand && Array.isArray(x.seed) && !!seed && x.seed[0] === seed[0] && x.seed[1] === seed[1];
  if (ok(LAST_REC)) return LAST_REC;
  const v = viewer(), dj = (G.decs || []).join();
  return ARCH.hands.find((x) => ok(x) && (!x.o || x.o === v) && (x.decs || []).join() === dj) || null;
}
function viewHands() { const v = viewer(); return ARCH.hands.filter((h) => !h.o || h.o === v); }
function isDirty(sid, c, o) { const key = chunkKey(sid, c); return o ? !!ARCH.dirty[dirtyKey(key, o)] : !!(ARCH.dirty[dirtyKey(key, '')] || ARCH.dirty[key]); }
function stableStr(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
const handBare = (h) => { const r = JSON.parse(JSON.stringify(h)); delete r.sid; delete r.c; delete r.o; delete r.u; return r; };
const handCore = (h) => { const r = Object.assign({}, h); delete r.ae; return stableStr(r); };
const handKey = (h) => (Number.isFinite(h.n) && Array.isArray(h.seed) ? `${h.n}|${h.seed[0]}|${h.seed[1]}` : 'x' + handCore(h));
const EV_L7 = [140, 141, 143, 146, 147, 150, 152, 153, 154, 155, 156, 157];
const evPolOf = (pol, human) => { const o = (pol || []).filter((x, i) => i !== human); return o.some((x) => EV_L7.includes(x)) && o.every((x) => x === 26 || EV_L7.includes(x)) ? 26 : -1; };
const EV_SEAT = 23;
const evSeatPol = (pol, hs, decs) => pol.map((x, i) => (i === hs && EV_L7.includes(x) && !(decs || []).includes(9999) ? EV_SEAT : x));
function evSeatRun(pol, hs, decs, f) {
  const p = evSeatPol(pol, hs, decs)[hs];
  if (p === pol[hs]) return f();
  ex.api_set_policy(hs, p);
  try { return f(); } finally { ex.api_set_policy(hs, pol[hs]); }
}
const evPolRec = (rec) => evPolOf(rec && rec.pol, rec ? rec.hs : -1);
const aeRow = (rec, K, m, se, n) => { const ep = evPolRec(rec); return ep < 0 ? [K, m, se, n, ENGINE_VER] : [K, m, se, n, ENGINE_VER, ep]; };
function evCmp(K, a, b, n, seed) {
  if (ex.api_set_evpol) ex.api_set_evpol(pastLoaded && PAST_REC ? evPolRec(PAST_REC) : evPolOf(curStart.pol, G.human));
  return evSeatRun(pastLoaded && PAST_REC ? PAST_REC.pol : curStart.pol, pastLoaded && PAST_REC ? PAST_REC.hs | 0 : G.human, pastLoaded && PAST_REC ? PAST_REC.decs : G.decs, () => ex.api_evcmp(K, a, b, n, seed));
}
const EV_ORI = 9998;
function evCmpIf(K, a, b, n, seed, conds) {
  if (!ex.api_evcmp2) return { o: [0, 0, 0, 0, 0, 0], det: [], err: 2, ind: -1 };
  if (ex.api_set_evpol) ex.api_set_evpol(pastLoaded && PAST_REC ? evPolRec(PAST_REC) : evPolOf(curStart.pol, G.human));
  const box = new Int32Array(ex.memory.buffer, ex.api_evcond_buf(), 32);
  box[0] = conds.length;
  conds.slice(0, 8).forEach((c, i) => { for (let j = 0; j < 3; j++) box[1 + 3 * i + j] = c[j] | 0; });
  const o = Array.from(new Int32Array(ex.memory.buffer, evSeatRun(pastLoaded && PAST_REC ? PAST_REC.pol : curStart.pol, pastLoaded && PAST_REC ? PAST_REC.hs | 0 : G.human, pastLoaded && PAST_REC ? PAST_REC.decs : G.decs, () => ex.api_evcmp2(K, a, b, n, seed)), 6));
  return { o, det: Array.from(new Int32Array(ex.memory.buffer, ex.api_evdet() + 16, 48)), err: box[31], ind: box[30], win: evWin() };
}
const EV_DAMA = 20000;
function evCmpDama(K, t, n, seed) {
  const kono = evCmpIf(K, 1000 + t, t, n, seed, []), zutto = evCmpIf(K, 1000 + t, EV_DAMA + t, n, seed, []);
  return { kono, zutto, err: kono.err || zutto.err };
}
const evWin = () => (ex.api_evwin ? Array.from(new Int32Array(ex.memory.buffer, ex.api_evwin(), 1312)) : []);
function evWinOf(win, c, k) {
  const q = win.slice((c * 4 + k) * 164, (c * 4 + k + 1) * 164), n = q[0];
  if (!n) return null;
  const at = (p) => { let s = 0; for (let v = 0; v < 160; v++) { s += q[4 + v]; if (s >= p * n) return v; } return 159; };
  return { n, avg: q[1] / n, mid: at(0.5), lo: at(0.25), hi: at(0.75), dice: q[2] / n, over: q[3] };
}
const AE_OLD = ['c12f3', 'c12f4', 'c12f5', 'c12h', 'c12i', 'c12j', 'c12k', 'c12l', 'c12n', 'c12p', 'c12q', 'c14i', 'c14l', 'c14n', 'c14p', 'c14r', 'c14u'];
const aeEng = (e) => typeof e === 'string' && e !== '' && !AE_OLD.includes(e);
const aeOk = (a) => Array.isArray(a) && a[3] > 0 && aeEng(a[4]);
const aeRows = (rec) => (rec && Array.isArray(rec.ae) ? rec.ae.filter(aeOk) : []);
function aeMerge(a, b) {
  const m = new Map();
  (Array.isArray(a) ? a : []).forEach((x) => { if (Array.isArray(x)) m.set(x[0], x); });
  (Array.isArray(b) ? b : []).forEach((x) => {
    if (!Array.isArray(x)) return;
    const y = m.get(x[0]);
    if (!y || (aeOk(x) !== aeOk(y) ? aeOk(x) : (x[3] | 0) > (y[3] | 0))) m.set(x[0], x);
  });
  return [...m.values()].sort((x, y) => x[0] - y[0]);
}
function aeBack(sid, c, o, merged) {
  const by = new Map(merged.map((h) => [handKey(h), h]));
  ARCH.hands.forEach((x) => {
    if (x.sid !== sid || x.c !== c || (x.o || '') !== o) return;
    const m = by.get(handKey(handBare(x)));
    if (m && Array.isArray(m.ae) && m.ae.length && handCore(handBare(x)) === handCore(m)) x.ae = aeMerge(x.ae, m.ae);
  });
}
function mergeChunk(stored, mine) {
  const out = [], idx = new Map();
  let clash = 0;
  stored.forEach((h) => { if (!h || typeof h !== 'object') return; const k = handKey(handBare(h)); if (!idx.has(k)) idx.set(k, out.length); out.push(h); });
  mine.forEach((h) => {
    const k = handKey(h);
    if (!idx.has(k)) { idx.set(k, out.length); out.push(h); return; }
    const i = idx.get(k), st = out[i];
    if (handCore(handBare(st)) !== handCore(h)) { clash++; return; }
    const ae = aeMerge(st.ae, h.ae);
    if (ae.length) out[i] = Object.assign({}, st, { ae });
  });
  const num = (h) => (Number.isFinite(h.n) ? h.n : 1e9);
  out.sort((a, b) => num(a) - num(b) || String(a.t || '').localeCompare(String(b.t || '')));
  return { hands: out, clash };
}
function writeChunk(sid, c) {
  const d0 = db;
  if (!sendOk(d0)) return Promise.resolve({ st: 'none' });
  const o0 = ownerOf(d0), key = chunkKey(sid, c), dk = dirtyKey(key, o0);
  const pick = () => ARCH.hands.filter((h) => h.sid === sid && h.c === c && !h.u && h.o === o0);
  const mine0 = pick();
  if (!mine0.length) { unmark(dk); saveArchive(); return Promise.resolve({ st: 'none' }); }
  if (!ARCH.dirty[dk]) ARCH.dirty[dk] = nextMark();
  saveArchive();
  const run = async () => {
    if (db !== d0 || !canWrite()) throw new Error('接続先か書き手が替わった');
    const r = d0.doc('logs/' + key);
    for (let t = 0; t < 4; t++) {
      const cur = await r.get();
      if (db !== d0 || !canWrite()) throw new Error('接続先か書き手が替わった');
      const v = cur.exists ? cur.data() : null;
      const seen = ARCH.dirty[dk];
      const mine = pick().map(handBare);
      if (cur.exists && !(v && Array.isArray(v.hands) && v.hands.every(isRec))) return { st: 'held', seen, n: mine.length };
      const m = mergeChunk(v ? v.hands : [], mine);
      const body = { sid, chunk: c, rule: RULE, engine: ENGINE_VER, updated: new Date().toISOString(), hands: m.hands };
      if (typeof r.setIf !== 'function') return { st: 'wait' };
      if (await r.setIf(body, cur.exists ? cur.ver : undefined)) return { st: 'ok', seen, clash: m.clash, hands: m.hands };
    }
    throw new Error('束を合わせられなかった');
  };
  const cas = typeof d0.doc('logs/' + key).setIf === 'function';
  const go = () => (!cas ? Promise.resolve({ st: 'wait' }) : run());
  const p = writeChain.then(go).then(
    (res) => {
      if (res.st === 'wait') {
        EXCL_WAIT = true;
        if (!ARCH.dirty[dk]) ARCH.dirty[dk] = nextMark();
        saveArchive();
        if (db === d0) { dbState = 'err'; drawSync(); }
        return res;
      }
      EXCL_WAIT = false;
      if (ARCH.dirty[dk] === res.seen) unmark(dk);
      if (res.hands) {
        aeBack(sid, c, o0, res.hands);
        if (db === d0) dbPut(sid, c, res.hands);
      }
      const nh = res.st === 'held' ? res.n : res.clash;
      if (nh) ARCH.held[dk] = nh; else delete ARCH.held[dk];
      saveArchive();
      if (db === d0) { dbState = 'ok'; drawSync(); }
      return res;
    },
    () => { if (!ARCH.dirty[dk]) ARCH.dirty[dk] = nextMark(); saveArchive(); if (db === d0) { dbState = 'err'; drawSync(); } return { st: 'fail' }; });
  writeChain = p;
  return track(p);
}
function newSid() {
  const d = new Date(), z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${Math.random().toString(36).slice(2, 8)}`;
}
let writeChain = Promise.resolve();
let EXCL_WAIT = false;
let DBSEQ = 0;
const DBNEW = new Map();
function dbPut(sid, c, hands) {
  DBNEW.set(sid + '|' + c, ++DBSEQ);
  DBHANDS = DBHANDS.filter((h) => !(h.sid === sid && h.c === c));
  hands.forEach((h) => { if (h && Number.isFinite(h.n)) DBHANDS.push(Object.assign({ sid, c }, h)); });
}
let ASK = [];
let ASK_ADD = 0;
const ASK_ADDED = new Map();
function askAdd(a) { ASK_ADDED.set(a.id, ++ASK_ADD); ASK = [a].concat(ASK.filter((x) => x.id !== a.id)); }
const ASK_SEEN = new Set();
function askSeen(a) { a.seen = true; ASK_SEEN.add(a.id); if (sendOk(db)) track(db.doc('requests/' + a.id).update({ seen: true }).catch(() => {})); }
let DBHANDS = [];
function saveChunk() {
  if (G.chunk.length === 0) return;
  writeChunk(G.sid, G.chunkNo);
}
function resendDirty() {
  const out = [];
  if (!sendOk(db)) return out;
  const o0 = ownerOf(db), done = new Set();
  Object.keys(ARCH.dirty).forEach((k) => {
    const [key, o] = dirtySplit(k);
    if (o !== o0 || done.has(key)) return;
    done.add(key);
    const i = key.lastIndexOf('-');
    out.push(writeChunk(key.slice(0, i), Number(key.slice(i + 1))));
  });
  return out;
}
function dbReset() {
  ASK = []; ASK_ADDED.clear(); ASK_SEEN.clear(); G.note = ''; DBHANDS = []; DBNEW.clear(); G.lifetime = null;
  const lt = $('logtext');
  if (lt) { lt.value = ''; lt.hidden = true; }
  drawAskDot();
  if ($('menu').classList.contains('on')) { drawMenuStats(); drawAskList(); drawPastList(); }
}
async function dbSignOut() {
  const g = ++CONN_GEN;
  db = null; setLast('');
  dbReset(); dbState = 'none';
  setId({ gen: g, st: 'none', o: '', d: null });
  try { await window.mjBackend.signOut(); } catch (e) {   }
  if (g !== CONN_GEN) return;
  drawSync(); drawAcct();
}
let BACKEND = 'none';
let ACCT_NAME = '';
let NOBODY_TOLD = '';
let CONN_GEN = 0;
let ID = { gen: 0, st: 'conn', o: '', d: null };
const idKey = () => (ID.st === 'ok' ? 'o:' + ID.o : ID.st === 'none' ? 'n' : ID.st === 'bad' ? 'u' : '');
const sendOk = (d) => !!d && d === db && canWrite() && !YIELDING && ID.st === 'ok' && ID.d === d;
function setId(v) {
  ID = v;
  if (v.st === 'ok') setLast(v.o);
  drawSync();
  if ($('menu').classList.contains('on')) drawPastList();
  yasWho();
  trySwitch();
  bgKick();
}
async function connectDb() {
  if (window.PSET_ONLY) { dbState = 'none'; drawSync(); return; }
  if (!WRITER) { dbState = 'none'; drawSync(); return; }
  const g = ++CONN_GEN;
  ID = { gen: g, st: 'conn', o: '', d: null };
  const slow = setTimeout(() => { if (ID.gen === g && ID.st === 'conn') setId({ gen: g, st: 'bad', o: '', d: null, slow: 1 }); }, 10000);
  const stale = () => g !== CONN_GEN || !WRITER || YIELDING;
  try {
    let nd = null;
    if (window.claude && window.claude.use) {
      BACKEND = 'claude';
      nd = await window.claude.use('db');
    } else if (window.mjBackend && window.mjBackend.configured()) {
      BACKEND = 'sb';
      try { nd = await window.mjBackend.connect(); } catch (e) { nd = null; }
    }
    if (stale()) return;
    if (nd !== db) { db = nd; dbReset(); ACCT_NAME = ''; }
    if (BACKEND === 'sb') drawAcct();
    if (!db) { clearTimeout(slow); dbState = 'none'; setId({ gen: g, st: 'none', o: '', d: null }); return; }
    const d0 = db;
    let ok = BACKEND !== 'sb';
    if (BACKEND === 'sb') {
      for (let t = 0; t < 2 && !ok; t++) {
        let u = null;
        try { u = await window.mjBackend.user(); } catch (e) { u = null; }
        if (stale() || db !== d0) return;
        if (u) ACCT_NAME = u.email || '';
        ok = !!u && String(u.id) === ownerOf(d0);
      }
    }
    clearTimeout(slow);
    if (!ok) { dbState = 'err'; setId({ gen: g, st: 'bad', o: '', d: d0 }); return; }
    dbState = 'ok';
    setId({ gen: g, st: 'ok', o: ownerOf(d0), d: d0 });
    resendDirty();
    const nb = nobodyHands().length, tag = ownerOf(d0) + '|' + nb;
    if (nb && NOBODY_TOLD !== tag) { NOBODY_TOLD = tag; flash(`${BACKEND === 'sb' ? 'ログインする前' : '記録につながる前'}に打った${nb}局は、まだ記録に入れていません。成績と設定の「記録」で入れられます`, 5000); }
    const timer = setTimeout(() => { if (!G.lifetime) drawMenuStats(); }, 10000);
    const s0 = DBSEQ;
    const snap = await d0.collection('logs').get();
    clearTimeout(timer);
    if (stale() || db !== d0) return;
    let hands = 0, sum = 0;
    const fresh = new Set([...DBNEW].filter(([, q]) => q > s0).map(([k]) => k));
    DBHANDS = DBHANDS.filter((h) => fresh.has(h.sid + '|' + h.c));
    snap.docs.forEach((d) => {
      const v = d.data() || {};
      (Array.isArray(v.hands) ? v.hands : []).forEach((h) => { if (h && Number.isFinite(h.n) && !fresh.has(v.sid + '|' + v.chunk)) DBHANDS.push(Object.assign({ sid: v.sid, c: v.chunk }, h)); });
      (Array.isArray(v.hands) ? v.hands : []).forEach((h) => { if (h && Array.isArray(h.delta) && Number.isFinite(h.delta[h.hs | 0])) { hands++; sum += h.delta[h.hs | 0]; } });
    });
    G.lifetime = { hands, sum };
    const note = await d0.doc('notes/latest').get();
    if (stale() || db !== d0) return;
    if (note.exists) { const v = note.data() || {}; G.note = typeof v.text === 'string' ? v.text : ''; }
    drawMenuStats();
    await loadAsks();
  } catch (e) {
    clearTimeout(slow);
    if (stale()) return;
    if (ID.gen === g && ID.st === 'conn') setId({ gen: g, st: 'none', o: '', d: null });
    if (dbState !== 'ok') dbState = 'none';
    drawSync();
  }
}
const HERO_POL = 147;
function syncHeroPol() { G.pol[G.human] = HERO_POL; }
let heroPolNow = 22;
function applyPolicies() { for (let i = 0; i < 3; i++) ex.api_set_policy(i, G.pol[i]); heroPolNow = G.pol[G.human]; }
let SWITCH_WAIT = false;
let GAME_READY = false;
const recOn = () => WRITER && !REC_OFF && !window.PSET_ONLY;
function idGate() {
  if (!recOn()) return true;
  if (ID.st === 'conn') { flash('記録の送り先を確かめています。少し待ってから打ってください'); return false; }
  if (SWITCH_WAIT) { flash('記録の送り先が替わったので、対局を切り替えています'); return false; }
  return true;
}
function heldKeyFor(K) { return Object.keys(HELD).filter((k) => k.startsWith(K + '|')).sort((a, b) => ((HELD[b] || {}).at || 0) - ((HELD[a] || {}).at || 0))[0] || ''; }
function switchNeeded(K) {
  if (!K) return false;
  if (G.inHand && G.hown) return G.hown.startsWith('o:') && G.hown !== K;
  if (G.gown) return G.gown !== K;
  return !!heldKeyFor(K);
}
const busyNow = () => playing || ending || !!rv || engDown || pastLoaded || $('sheet').classList.contains('on');
function trySwitch() {
  if (!recOn() || !LOADED || !GAME_READY || YIELDING) return false;
  const K = idKey();
  if (!switchNeeded(K)) { SWITCH_WAIT = false; return false; }
  if (busyNow()) { SWITCH_WAIT = true; return true; }
  SWITCH_WAIT = false;
  doSwitch(K);
  return true;
}
setInterval(() => { if (SWITCH_WAIT) trySwitch(); }, 400);
function newGame() {
  Object.assign(G, { sid: newSid(), handNo: 0, dealer: 0, honba: 0, kyotaku: 0, totals: [0, 0, 0], chunk: [], chunkNo: 0, hown: '', gown: '', inHand: false, resp: 0,
    seed: [0, 0], decs: [], sugs: [], turns: [], kinds: [], undo: 0, hinted: 0, oa: 0, adv: [], hseen: false, handPol: null, handMn: HAND_MN, sw: swBase(), hold: -1 });
}
function applyGame(g) {
  newGame();
  GAME_KEYS.forEach((k) => { if (g && g[k] !== undefined) G[k] = JSON.parse(JSON.stringify(g[k])); });
  ['handNo', 'dealer', 'honba', 'kyotaku', 'chunkNo', 'undo', 'hinted', 'oa', 'resp'].forEach((k) => { G[k] = G[k] | 0; });
  ['decs', 'sugs', 'turns', 'kinds', 'chunk'].forEach((k) => { if (!Array.isArray(G[k])) G[k] = []; });
  if (!Array.isArray(G.adv)) G.adv = G.decs.map(() => -1);
  if (!Array.isArray(G.totals) || G.totals.length !== 3) G.totals = [0, 0, 0];
  if (!Array.isArray(G.seed) || G.seed.length !== 2) G.seed = [0, 0];
  if (!Array.isArray(G.handPol) || G.handPol.length !== 3) G.handPol = null;
  G.handMn = (G.handMn | 0) & 3; G.hseen = !!G.hseen; G.inHand = !!G.inHand;
  G.sw = Object.fromEntries(['a', 'n', 'p'].map((k) => [k, G.sw && G.sw[k] !== undefined ? (G.sw[k] ? 1 : 0) : swBase()[k]])); G.hold = Number.isInteger(G.hold) ? G.hold : -1;
  G.hown = typeof G.hown === 'string' ? G.hown : ''; G.gown = typeof G.gown === 'string' ? G.gown : '';
}
function syncChunk(g) {
  if (!g || !g.sid || !Array.isArray(g.chunk)) return false;
  const core = (h) => handCore(handBare(h)), c = g.chunkNo | 0;
  let changed = false;
  g.chunk.forEach((rec) => {
    if (!isRec(rec)) return;
    const x = Object.assign({ sid: g.sid, c }, rec), o = rec.o || '';
    const list = ARCH.hands.filter((h) => hk3(h) === hk3(x));
    if (!o) {
      const own = list.find((h) => h.o && core(h) === core(x));
      if (own) { rec.o = own.o; delete rec.u; return; }
    }
    if (list.some((h) => !o || (h.o || '') === o)) return;
    changed = true;
    const nobody = list.find((h) => !h.o && core(h) === core(x));
    if (nobody) {
      nobody.o = o;
      const key = chunkKey(nobody.sid, nobody.c);
      if (ARCH.dirty[dirtyKey(key, '')] || ARCH.dirty[key]) { if (!ARCH.hands.some((h) => h !== nobody && !h.o && !h.u && h.sid === nobody.sid && h.c === nobody.c)) { delete ARCH.dirty[dirtyKey(key, '')]; delete ARCH.dirty[key]; } markDirty(nobody.sid, nobody.c, o); }
      return;
    }
    ARCH.hands.push(x);
    if (!x.u) markDirty(g.sid, c, o);
  });
  return changed;
}
function syncAllChunks() {
  let changed = syncChunk(G);
  Object.keys(HELD).forEach((k) => { const v = HELD[k]; if (v && v.g && syncChunk(v.g)) changed = true; });
  return changed;
}
function holdRaw(why) { HELD[`x|${G.sid}|${G.handNo}|${Date.now()}`] = { at: Date.now(), raw: 1, why, g: gameSnap() }; }
function replayCheck() {
  try {
    const hp = Array.isArray(G.handPol) && G.handPol.length === 3 ? G.handPol : G.pol;
    for (let i = 0; i < 3; i++) ex.api_set_policy(i, hp[i]);
    ex.api_set_manual_north(G.handMn | 0);
    ex.api_set_open3_compat(0);
    ex.api_hand_start(G.seed[0], G.seed[1], G.dealer, G.honba, G.kyotaku, G.human);
    const n = G.decs.length;
    if (n) { putDecs(G.decs); if (ex.api_set_ndecs(n) < 0) return null; }
    const st = readState();
    if (st.decpos !== n) return null;
    return { ended: st.status === 0 };
  } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; return null; }
}
function setCurStart() {
  const hp = Array.isArray(G.handPol) && G.handPol.length === 3 ? G.handPol.slice() : G.pol.slice();
  curStart = { d: G.dealer, h: G.honba, k: G.kyotaku, pol: hp, mn: G.handMn | 0 };
}
let RESUMED = '';
const rawMsg = (head) => (canWrite() && LOCAL_OK ? head + '、元の記録を端末に残して、次の局を始めました' : head + '、次の局を始めました。' + localWhy() + 'ので、元の記録を端末に保存できていません（このタブを閉じると消えます）');
function resumeGame(g) {
  applyGame(g);
  if (!(G.inHand && G.handNo > 0)) { if (!reshowResult()) startHand(false); return; }
  setCurStart(); RESUMED = liveKey();
  if (!replayCheck()) { holdRaw('打ち直せない'); G.inHand = false; startHand(false); flash(rawMsg('打ちかけの局を打ち直せなかったので'), 6000); return; }
  startHand(true);
}
let RESHOWN = null;
function reshowResult() {
  const rec = G.chunk[G.chunk.length - 1];
  if (!(G.resp > 0 && G.resp === G.handNo && rec && rec.n === G.handNo && Array.isArray(rec.seed) && rec.seed[0] === G.seed[0] && rec.seed[1] === G.seed[1]
    && (rec.decs || []).join() === G.decs.join() && (rec.hs | 0) === G.human && rec.e === ENGINE_VER && Array.isArray(rec.delta))) return false;
  const keep = { dealer: G.dealer, honba: G.honba, kyotaku: G.kyotaku };
  let ok = false;
  try {
    G.dealer = rec.d | 0; G.honba = rec.h | 0; G.kyotaku = rec.k | 0;
    if (Array.isArray(rec.pol) && rec.pol.length === 3) G.handPol = rec.pol.slice();
    G.handMn = (rec.mn | 0) & 3;
    setCurStart();
    const r = replayCheck();
    if (r && r.ended) { const st = readState(); if (st.delta.join() === rec.delta.join() && st.rtype === rec.type) { RESHOWN = { hand: G.handNo, s0: G.seed[0], s1: G.seed[1] }; startHand(true); ok = true; } }
  } finally {
    Object.assign(G, keep);
    if (ok) saveLocal(); else RESHOWN = null;
  }
  return ok;
}
function resumeOld() {
  if (G.handNo <= 0) { startHand(false); return; }
  const dj = G.decs.join(), same = (h) => h.n === G.handNo && Array.isArray(h.seed) && h.seed[0] === G.seed[0] && h.seed[1] === G.seed[1] && (h.decs || []).join() === dj;
  if (G.chunk.some(same)) { startHand(false); return; }
  const inArch = ARCH.hands.find((h) => h.sid === G.sid && same(h));
  G.inHand = true;
  G.hown = inArch ? (inArch.o ? 'o:' + inArch.o : inArch.u ? 'u' : 'n') : (G.decs.length ? 'u' : '');
  if (G.hown === 'n' || G.hown.startsWith('o:')) G.gown = G.hown;
  setCurStart(); RESUMED = liveKey();
  if (!replayCheck()) { holdRaw('前の版の局を打ち直せない'); G.inHand = false; startHand(false); flash(rawMsg('前の版の打ちかけの局を打ち直せなかったので'), 6000); return; }
  startHand(true);
}
function inferGown(chunk) {
  const last = Array.isArray(chunk) && chunk.length ? chunk[chunk.length - 1] : null;
  if (!last) return '';
  return last.o ? 'o:' + last.o : last.u ? '' : 'n';
}
function doSwitch(K) {
  const has = G.handNo > 1 || G.chunk.length > 0 || G.decs.length > 0;
  const key = G.inHand && G.hown ? G.hown : G.gown || (has ? 'u' : '');
  if (key) {
    let k = key + '|' + G.sid;
    if (HELD[k]) k += '|' + Date.now();
    HELD[k] = { at: Date.now(), g: gameSnap() };
  }
  const hk = heldKeyFor(K), back = hk ? HELD[hk].g : null;
  if (hk) delete HELD[hk];
  endSeq++; ending = false; skip = true;
  closeSheet();
  LAST_REC = null;
  if (back) resumeGame(back);
  else { newGame(); startHand(false); }
  if (!LOCAL_OK) flash(localWhy() + 'ので、この端末に保存できませんでした。前の人の対局は、このページを閉じるまで、このページの中にあります', 8000);
  else flash(back ? '記録の送り先が替わったので、この人の対局に戻しました（前の対局は、その人に替わった時に戻ります）' : '記録の送り先が替わったので、新しい対局を始めました（前の対局は、その人に替わった時に戻ります）', 6000);
  if ($('menu').classList.contains('on')) { drawMenuStats(); drawPastList(); }
}
function startHand(resume) {
  if (ZANMODE) { if (resume) zanLoad(true); else zanNext(); return; }
  document.getElementById('infobig')?.remove();
  endSeq++; ending = false; miseYame();
  if (!resume && !engDown) { closeSheet(); if (trySwitch()) return; }
  if (!resume && G.polv !== 23 && G.polv !== 26 && G.polv !== 147) { const old = G.polv >= 9 ? G.polv : 7; G.pol = G.pol.map((x) => (x === old ? 23 : x === 120 || x === 122 || x === 124 ? 126 : x === 121 || x === 123 || x === 125 ? 127 : x)); G.polv = 23; }
  if (!resume && G.polv !== 26 && G.polv !== 147) { G.pol = G.pol.map((x, i) => (i !== G.human && x === 23 ? 26 : x)); G.polv = 26; }
  if (!resume && G.polv !== 147) { G.pol = G.pol.map((x, i) => (i !== G.human && x === 26 ? 147 : x)); G.polv = 147; }
  if (!resume) G.pol = G.pol.map((x, i) => (ex.api_set_policy(i, x) ? x : 147));
  if (!resume) syncHeroPol();
  const hp = resume && Array.isArray(G.handPol) && G.handPol.length === 3 ? G.handPol.slice() : null;
  if (!resume) {
    const r = new Uint32Array(2);
    crypto.getRandomValues(r);
    G.seed = [r[0], r[1]];
    G.decs = []; G.sugs = []; G.turns = []; G.kinds = []; G.undo = 0; G.hinted = 0; G.oa = 0; G.adv = []; G.hseen = false;
    G.handNo++;
    G.hown = ''; G.inHand = true;
    G.resp = 0; RESHOWN = null;
    G.handMn = HAND_MN;
    if (!G.swk) G.sw = swBase();
    G.hold = -1; skip = false;
  }
  G.swo = false;
  curStart = { d: G.dealer, h: G.honba, k: G.kyotaku, pol: hp || G.pol.slice(), mn: G.handMn };
  G.handPol = curStart.pol.slice();
  pastLoaded = false; PAST_REC = null;
  for (let i = 0; i < 3; i++) ex.api_set_policy(i, curStart.pol[i]);
  heroPolNow = curStart.pol[G.human];
  ex.api_set_manual_north(G.handMn);
  ex.api_set_open3_compat(0);
  ex.api_hand_start(G.seed[0], G.seed[1], G.dealer, G.honba, G.kyotaku, G.human);
  if (resume && G.decs.length) {
    const d = new Int32Array(ex.memory.buffer, ex.api_decs(), G.decs.length);
    d.set(G.decs);
    if (ex.api_set_ndecs(G.decs.length) < 0) { G.decs = []; G.sugs = []; G.turns = []; G.kinds = []; G.adv = []; ex.api_hand_start(G.seed[0], G.seed[1], G.dealer, G.honba, G.kyotaku, G.human); }
  }
  sel = -1; mode = null; myDrawn = -1;
  document.querySelectorAll('.callout, .bubble').forEach((x) => x.remove());
  S = readState();
  saveLocal();
  closeSheet();
  settle(resume ? S.ev : 0, resume ? S : null);
}
const HAND_MN = 3;
const swBase = () => ({ a: 1, n: 1, p: G.mn ? 0 : 1 });
const swAutoAt = (i) => G.adv[i] > 0 && !!(G.adv[i] & 8);
const northsIn = () => ZANMODE ? [] : S.players[G.human].hand.filter((t) => tileKind(t) === NORTH_KIND).sort((a, b) => b - a);
function yaochuKinds() { const me = S.players[G.human]; return me.melds.length ? 0 : new Set(me.hand.map(tileKind).filter((k) => YAOCHU_KINDS.has(k))).size; }
const KOKUSHI_FROM = 10;
function northGivenUp() { return G.decs.some((c, i) => c >= 7000 && c < 9999 && G.kinds[i] === 1 && G.adv[i] !== 8); }
function swAuto() {
  if (!S || S.status <= 0 || S.status === 9 || G.hold === G.decs.length) return null;
  if (S.status === 2) return G.sw.n ? null : 0;
  if (!(G.handMn & 2)) return null;
  if (S.status === 3) return G.sw.a ? 1 : null;
  if (S.status === 1 && G.sw.p && !S.pafter) { const ns = northsIn(); if (ns.length > (!northGivenUp() && yaochuKinds() >= KOKUSHI_FROM ? 1 : 0)) return 7000 + ns[0]; }
  return null;
}
let swTimer = 0;
let swIn = null;
function swHeld() {
  if (swIn === null) return true;
  if (['lobby', 'uketsuke'].some((id) => $(id) && $(id).classList.contains('on'))) swIn = false;
  else if (!swIn && !rv && !document.querySelector('.panel.on')) swIn = true;
  return !swIn;
}
function swLater(ms) { clearTimeout(swTimer); swTimer = setTimeout(() => { if (rv) swLater(ms); else if (!playing && !ending && !engDown) swStep(); }, ms); }
function swStep() {
  const c = swAuto();
  if (c === null) return false;
  if (swHeld()) { swLater(100); return false; }
  if (recOn() && (ID.st === 'conn' || SWITCH_WAIT)) {
    swLater(300);
    return false;
  }
  return decide(c, true) === true;
}
const SW_KEYS = [['a', '和', '自動で和了'], ['n', '鳴', '鳴きを聞く'], ['p', '北', '自動で抜く']];
let swAt = 0;
function swTap(k) {
  if (!S || rv || engDown || S.status === 0 || performance.now() - swAt < 280 || swFresh()) return;
  if (k !== 'n' && !(G.handMn & 2)) { flash('この局は前の版で始めたので、次の局から切り替えられます'); return; }
  swAt = performance.now();
  G.sw[k] = G.sw[k] ? 0 : 1;
  if (!playing) G.hold = G.decs.length;
  saveLocal(); swDraw();
  const on = !!G.sw[k];
  flash(k === 'a' ? (on ? '自動の和了：入' : '自動の和了：切。和了できる時に聞きます')
    : k === 'n' ? (on ? '鳴き：入' : '鳴き：切。ポンとカンを聞きません（ロンはできます）')
      : on ? '自動の北抜き：入（次のツモから）' : '自動の北抜き：切。「北を抜く」で抜けます', 0, true);
}
function swDraw() {
  let b = $('tsw');
  if (!b) {
    const part = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; };
    const btn = (cls, go, ...kids) => { const x = part('button', cls); x.type = 'button'; x.append(...kids); x.addEventListener('click', (e) => { e.stopPropagation(); go(); }); b.appendChild(x); return x; };
    b = part('div'); b.id = 'tsw'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', '対局中の切り替えと、1手戻す');
    btn('tsk', swFold, ...SW_KEYS.map(([k, ch]) => part('b', '', { a: '和了', n: '鳴き' }[k] || ch)), part('b', 'tsr', '戻す'), part('i', '', '▶'), part('em', '', '◀ たたむ'));
    btn('tsu', () => { if (!swFresh()) undoTap(); }, part('em', '', '1手戻す'));
    SW_KEYS.forEach(([k, ch, name]) => { const x = btn('tsb', () => swTap(k), part('b', '', ch), part('em', '', name), part('u')); x.dataset.k = k; x.setAttribute('role', 'switch'); x.setAttribute('aria-label', name); });
    b.addEventListener('click', (e) => e.stopPropagation());
  }
  const host = isLand() ? $('table') : document.querySelector('.app > main');
  if (b.parentNode !== host) host.appendChild(b);
  b.hidden = !S || !!rv;
  if (b.hidden) return;
  if (S.status === 0) G.swo = false;
  b.classList.toggle('rest', S.status === 0);
  b.classList.toggle('open', G.swo);
  const fold = b.querySelector('.tsk'), off = SW_KEYS.filter(([k]) => !G.sw[k]);
  SW_KEYS.forEach(([k], i) => { const x = b.querySelector(`.tsb[data-k="${k}"]`), on = !!G.sw[k]; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); fold.children[i].classList.toggle('off', !on); });
  b.querySelector('.tsu').setAttribute('aria-disabled', String(!canUndo())); fold.querySelector('.tsr').classList.toggle('mada', !canUndo());
  fold.setAttribute('aria-expanded', String(G.swo));
  fold.setAttribute('aria-label', G.swo ? '切り替えをたたむ' : `切り替えと「1手戻す」を開く${off.length ? `（切：${off.map((x) => x[2]).join('、')}）` : ''}`);
}
let swFoldAt = -1e9, swFoldEnd = 0;
function swFresh() { const now = performance.now(); if (now - swFoldAt >= 400) return false; if (now < swFoldEnd) swFoldAt = now; return true; }
function swFold() {
  if (swFresh()) return;
  swFoldAt = performance.now(); swFoldEnd = swFoldAt + 4000;
  G.swo = !G.swo;
  saveLocal(); swDraw();
}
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
    info.appendChild(el('p', 'ask', `${tileLabel(S.ptile)} でカンできます。${left0 ? `待ちの残り ${left0}枚` : '待ちはもう残っていません'}`));
    if (hit.length) info.appendChild(el('p', 'ask', `切ると、${hit.map((x) => seatName(x.i)).join('と')}に当たります`));
    else if (gen.length) info.appendChild(el('p', 'ask', `${gen.map((x) => seatName(x.i)).join('と')}には現物`));
    right.appendChild(btn(`カン ${KIND_JA[k]}`, 'call kan', go(1)));
    right.appendChild(btn('カンせず切る', 'pass nagai', go(0)));
  }
  if (G.hint) info.appendChild(el('p', 'hint', `ミオなら：${describe(botCode(), S.status)}`));
}
// 手詰まりの手：9999＝進む（エンジンに任せる）、3000＋牌＝下家へ、4000＋牌＝上家へ振る。ほかに切れる牌が無いので、ミオの選択とは比べない
const tezCode = (c) => c === 9999 || (c >= 3000 && c < 5000);
// 振り返りの場面が手詰まりか：振る相手を選んだか、切れる牌が無くて「進む」を押した
const tezBa = (c, kind) => kind === 1 && tezCode(c) && (c < 5000 || !(S.opts && S.opts.tiles.some((v) => v.can)));
// 手詰まりで席 i に振る牌：その人の当たり牌のうち、選んでいる牌。無ければ、エンジンの見積もりのいちばん低い牌（画面の放銃率ではない。前の版と同じ牌になるように）
function tezPai(i) {
  const L = S.opts.tiles.filter((v) => tileKind(v.t) < 27 && (S.players[i].tenpai >>> tileKind(v.t)) & 1);
  return (L.find((v) => v.t === sel) || L.sort((p, q) => p.pm - q.pm)[0] || { t: -1 }).t;
}
// ポンした後に、切れる牌が残るか（北・華牌と、ポンした牌と同じ牌は切れない）。残らないポンはできない
const ponNokoru = () => S.players[G.human].hand.some((t) => { const k = tileKind(t); return k < 27 && k !== tileKind(S.ptile) && (k !== 23 || northPlain()); });
// いま聞かれている牌が、国士無双で当たる暗槓の牌か（捨て牌・抜いた北・加槓の牌ではない）
function ankanRon() {
  const q = S.players[S.pfrom], k = tileKind(S.ptile), yao = (x) => x > 17 || x % 9 === 0 || x % 9 === 8;
  return !!q && !S.players[G.human].melds.length && S.players[G.human].hand.every((t) => t === S.ptile || yao(tileKind(t))) && q.river[q.river.length - 1] !== S.ptile && q.pulled[q.pulled.length - 1] !== S.ptile && !q.melds.some((m) => m.type !== 2 && m.tiles.some((t) => tileKind(t) === k));
}
// 切れない牌を押した時の言葉
function kirenai(t) {
  const M = S.players[G.human].melds, m = S.pafter && M.length ? M[M.length - 1] : null, k = tileKind(t);
  if (k > 26) return m && m.type === 1 ? '華牌は切れません（カンの直後は、抜けません。次の番に抜きます）' : '華牌は切れません';
  return m && m.type === 0 && tileKind(m.tiles[0]) === k ? 'ポンした牌と同じ牌は、すぐには切れません' : 'その牌は切れません（オープンリーチの当たり牌）';
}
function botCode() {
  if (S.status >= 2) return S.sugPon ? 1 : 0;
  if (S.sugPull >= 0) return 7000 + S.sugPull;
  if (S.sugKan >= 0) return S.sugKan;
  return S.sugTile + (S.sugFlags & 2 ? 2000 : S.sugFlags & 1 ? 1000 : 0);
}
function decide(code, auto) {
  if (window.PSET_ONLY) return;
  if (!S || S.status <= 0 || S.status === 9 || playing || engDown) return;
  if (!idGate()) return;
  if (recOn() && !G.hown && GAME_READY && switchNeeded(idKey())) { trySwitch(); return; }
  const kept = S.status === 1 && !S.pafter && S.sugPull >= 0 && !tezCode(code) && code < 7000;
  const bot = kept ? -1 : botCode(), turn = S.players[G.human].river.length + 1, kind = S.status, prevE = S.ev, before = S, prior = G.decs.length;
  const oaShown = !auto && G.oadv && kind === 1 && !!S.opts && S.opts.openOk && S.opts.tiles.some(riKa);
  const st = ex.api_decide(code);
  if (st < 0) { flash('その手は選べません'); S = readState(); draw(); return; }
  G.decs.push(code); G.sugs.push(bot); G.turns.push(turn); G.kinds.push(kind);
  if (!G.hown) { if (prior) G.hown = 'u'; else { G.hown = recOn() ? idKey() || 'u' : 'u'; G.gown = G.hown; } }
  if (G.hint && !auto) G.hinted++;
  if (oaShown) G.oa++;
  if (!auto) G.swo = false;
  G.adv.push(auto ? 8 : (G.hseen || G.hint ? 1 : 0) | (G.hint ? 2 : 0) | (oaShown ? 4 : 0));
  if (!auto) G.hseen = false;
  sel = -1; mode = null;
  S = readState();
  saveLocal();
  if (!(G.speed > 0 && S.ev > prevE)) announce(before, S);
  settle(prevE, before, auto && skip);
  return true;
}
const BLANK = { players: [0, 1, 2].map(() => ({ riichi: false, open: false, melds: [], pulled: [] })) };
async function settle(prevE, from, keepSkip) {
  const lastE = S.ev, seq = ++mise;
  if (G.speed > 0 && lastE > prevE) {
    nextDrawn = S.status === 1 && !S.pafter ? S.pdrawn : -1;
    playing = true; skip = !!keepSkip;
    const toi = S.status > 0 && swAuto() === null;
    let was = from || BLANK;
    try {
      for (let e = prevE + 1; e <= lastE && !skip && !engDown; e++) {
        const t0 = performance.now();
        if (ex.api_view(e) !== 9) break;
        S = readState();
        trackDrawn(was, S);
        const hk = window.HAKOBU ? HAKOBU.mae(was, S) : null, big = announce(was, S), fast = was.players[G.human].riichi;
        const ma = window.AIDA ? AIDA.made(was, S, G.human, G.speed) : 0, made = ma && !fast && !(toi && e === lastE) ? t0 + ma : 0;
        was = S;
        draw();
        if (hk) HAKOBU.ugoku(hk, fast ? Math.min(G.speed, 130) : G.speed);
        await sleep(fast ? Math.min(G.speed, 130) + (big ? 350 : 0) : G.speed + (big ? 700 : 0));
        for (let n; !skip && seq === mise && (n = made - performance.now()) > 0;) await sleep(Math.min(40, n));
        if (seq !== mise) return;
      }
    } catch (err) { console.error('settle', err); }
    finally {
      if (seq === mise) {
        if (!engDown) try { ex.api_refresh(); S = readState(); if (!skip) announce(was, S); } catch (err) { console.error('settle', err); }
        playing = false;
      }
    }
  }
  if (engDown) return;
  if (undoWant) {
    undoWant = false;
    if (S.status !== 0) { undo(); return; }
    flash('局が終わったので、戻せません');
  }
  if (swStep()) return;
  draw();
  if (S.status === 0) endOfHand();
}
async function endOfHand() {
  if (engDown) return;
  recordHand();
  if (engDown) return;
  autoEv();
  const seq = ++endSeq;
  let hold = 1800;
  ending = true; skip = false; skipAt = Date.now() + 600;
  try {
  if (window.AGARI && await AGARI.hiku() && seq !== endSeq) return;
  draw();
  if (S.wins.length && !S.tezumari && !S.nagashi) hold = 1200;   // 掛け声（0.6秒ほど）の後、開いた手を見てから結果へ
  if (S.tezumari) { callout(S.loser, '手詰まり', 'win'); S.wins.forEach((w) => { if (w.who !== S.tezWho) callout(w.who, 'ロン', 'win'); }); }
  else if (S.nagashi) callout(S.winner[0], '流し役満', 'win');
  else if (S.wins.length) S.wins.forEach((w) => callout(w.who, w.tsumo ? 'ツモ' : 'ロン', 'win'));
  else callout(-1, '流局', 'call', hold);
  if (window.HIRAKU) HIRAKU.hajime();   // 自分1人のアガりだけ、手を倒す（待ちの長さは変えない）
  const t0 = Date.now();
  while (Date.now() - t0 < hold && !skip && seq === endSeq) await sleep(40);
  } catch (err) { console.error('endOfHand', err); }
  if (seq !== endSeq) return;
  ending = false;
  drawActions();
  if (S.status === 0) showResult();
}
let undoWant = false;
let undoAt = 0;
function undoTap() {
  if (!canUndo() || performance.now() - undoAt < 280) return;
  undoAt = performance.now();
  if (playing) { undoWant = true; skip = true; return; }
  undo();
}
const canUndo = () => !!S && S.status !== 0 && !rv && !engDown && !ending && G.decs.length > 0 && !(playing && S.players[G.human].riichi);
function undo() {
  if (window.PSET_ONLY) return;
  if (!S || G.decs.length === 0 || S.status === 0 || playing || engDown) return;
  if (!idGate()) return;
  document.getElementById('infobig')?.remove();
  let at = G.decs.length - 1;
  while (at > 0 && swAutoAt(at)) at--;
  while (G.decs.length > at) {
    ex.api_undo();
    G.decs.pop(); G.sugs.pop(); G.turns.pop(); G.kinds.pop();
    if ((G.adv.pop() | 0) & 1) G.hseen = true;
  }
  G.undo++;
  skip = false;
  G.hold = G.decs.length;
  sel = -1; mode = null;
  S = readState();
  saveLocal();
  draw();
}
function recordHand() {
  if (ZANMODE) return;
  if (engDown) return;
  const dj = G.decs.join(), same = (h) => h.n === G.handNo && Array.isArray(h.seed) && h.seed[0] === G.seed[0] && h.seed[1] === G.seed[1] && (h.decs || []).join() === dj;
  const inChunk = G.chunk.find(same), inArch = ARCH.hands.find((h) => h.sid === G.sid && same(h));
  if (!G.hown) { if (G.decs.length) G.hown = 'u'; else { G.hown = recOn() && ID.st !== 'conn' ? idKey() || 'u' : 'u'; G.gown = G.hown; } }
  const mark = (h) => { if (!h.u) markDirty(h.sid, h.c, h.o || ''); };
  if (inChunk) {
    if (!inArch) { const ah = Object.assign({ sid: G.sid, c: G.chunkNo }, JSON.parse(JSON.stringify(inChunk))); ARCH.hands.push(ah); LAST_REC = ah; mark(ah); saveArchive(); }
    else LAST_REC = inArch;
    G.inHand = false; G.resp = G.handNo;
    saveLocal(); drawSync(); drawTop();
    return;
  }
  let rec;
  if (inArch) { rec = JSON.parse(JSON.stringify(inArch)); delete rec.sid; delete rec.c; }
  else {
    const tv = trivLive().slice();
    if (engDown) return;
    rec = { n: G.handNo, t: new Date().toISOString(), seed: G.seed.slice(), d: G.dealer, h: G.honba, k: G.kyotaku, hs: G.human, pol: curStart.pol.slice(),
      decs: G.decs.slice(),
      sugs: G.sugs.slice(), kd: G.kinds.slice(), delta: S.delta.slice(), type: S.rtype, undo: G.undo, hinted: G.hinted, oa: G.oa, adv: G.adv.slice(), tp: G.tp ? 1 : 0, mn: G.handMn, e: ENGINE_VER, tv };
    if (G.hown.startsWith('o:')) rec.o = G.hown.slice(2);
    else if (G.hown === 'u') rec.u = 1;
  }
  for (let i = 0; i < 3; i++) G.totals[i] += S.delta[i];
  G.dealer = S.nextDealer; G.honba = S.nextHonba; G.kyotaku = S.kyAfter;
  if (G.chunk.length >= 20) { G.chunk = []; G.chunkNo++; }
  if (inArch && Number.isInteger(inArch.c) && inArch.c > G.chunkNo) { G.chunk = []; G.chunkNo = inArch.c; }
  G.chunk.push(rec);
  if (inArch) LAST_REC = inArch;
  else {
    const ah = Object.assign({ sid: G.sid, c: G.chunkNo }, rec);
    ARCH.hands.push(ah);
    LAST_REC = ah;
    mark(ah);
    saveArchive();
    if (G.lifetime && ID.st === 'ok' && rec.o && rec.o === ID.o) { G.lifetime.hands++; G.lifetime.sum += S.delta[G.human]; }
  }
  G.inHand = false; G.resp = G.handNo;
  drawSync();
  saveLocal();
  saveChunk();
  drawTop();
}
const $ = (id) => document.getElementById(id);
function rel(i) { return (i - G.human + 3) % 3; }
function seatName(i) { const r = rel(i); return r === 0 ? 'あなた' : CHARS[r].short; }
function windOf(i) { return ['東', '南', '西'][(i - S.dealer + 3) % 3]; }
function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function callout(i, text, cls, ms) {
  if (i >= 0 && window.OTO_ON) OTO.yobi(rel(i), text, cls);
  const pos = i < 0 ? 'mid' : ['bottom', 'right', 'left'][rel(i)];
  document.querySelectorAll('.callout.' + pos).forEach((x) => x.remove());
  const koe = !!window.EN && !!EN.aru && i >= 0 && !/pull/.test(cls) && EN.aru(text), seki = koe && rel(i) > 0;   // 掛け声：絵のある言葉だけ。横の席の置き場は EN.oku が決める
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
  if (!a || !b || a.players.length !== 3) return false;
  if (window.OTO_ON) OTO.sa(a, b);
  for (let i = 0; i < 3; i++) {
    const pa = a.players[i], pb = b.players[i];
    if (!pa.riichi && pb.riichi) { callout(i, pb.open ? (rel(i) && isLand() ? 'オープン\nリーチ' : 'オープンリーチ') : 'リーチ', 'riichi'); if (rel(i)) { const k = CHARS[rel(i)].lines.riichi; if (k !== 'リーチ') bubble(i, k); }; big = true; }
    else if (pb.melds.length > pa.melds.length) callout(i, pb.melds[pb.melds.length - 1].type === 0 ? 'ポン' : 'カン', 'call', 900);
    else if (pb.melds.some((m, j) => pa.melds[j] && m.type !== pa.melds[j].type)) callout(i, 'カン', 'call', 900);
    else if (pb.pulled && pa.pulled && pb.pulled.length > pa.pulled.length) callout(i, pullYobi(pb.pulled[pb.pulled.length - 1]), 'call pull', 800);
  }
  return big;
}
let flashTimer = 0;
function flash(text, ms, aki) {   // aki＝卓の空きを探して置く（河・問い・ボタンを隠さない）
  const f = $('flash');
  setText(f, text);
  kanaNw(f);
  f.removeAttribute('style'); f.classList.remove('aki');
  if (aki) flashAki(f);
  f.classList.add('on');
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
  const o0 = ownerOf(db), n = Object.keys(ARCH.dirty).filter((k) => dirtySplit(k)[1] === o0).length;
  const nh = Object.keys(ARCH.held || {}).reduce((a, k) => { const o = dirtySplit(k)[1]; return a + (o === o0 ? ARCH.held[k] | 0 : 0); }, 0);
  const held = nh ? `（${nh}局は、保存先にある記録と中身が合わないので、上書きしていません。保存先の記録を残しています）` : '';
  const nu = ARCH.hands.reduce((a, h) => a + (h.u ? 1 : 0), 0);
  const unk = nu ? `（誰の局か分からない${nu}局は、送らずにこの端末に残しています）` : '';
  const lost = LS_OFF ? 'このタブでは、この端末の控えを使えません。このタブを閉じると、送れていない局は消えます' : 'この端末の控えにも書けていません（容量）。このタブを閉じると、送れていない局は消えます';
  if (REC_OFF) return window.PSET_ONLY ? '' : '記録：このブラウザでは記録を残せません（ほかのタブと書き込みを分ける仕組みが使えないため）。打つ事はできます';
  if (ID.st === 'bad' && ID.slow) return '記録：ログインしている人を、まだ確かめられていません。その間に打った局は、誰の局か分からない局として、送らずに' + (ARCH_OK ? 'この端末に残します' : '置いています（' + lost + '）');
  if (dbState === 'ok' && ID.st === 'conn') return '記録：記録の送り先を確かめています';
  if (dbState === 'ok') return (n ? '記録：送っています' : '記録：保存できています（Claude が読めます）') + held + unk + (ARCH_OK ? '' : '（この端末の控えに書けていません：容量）');
  if (dbState === 'err') {
    const head = ID.st === 'bad' ? '記録：ログインしている人を確かめられないので、送っていません。' : EXCL_WAIT ? '記録：この保存先には、書き込みの順番を確かめる仕組みが無いので、送っていません。' : '記録：保存に失敗しました。';
    return head + (ARCH_OK ? (EXCL_WAIT ? 'この端末に残してあります' : 'この端末に残してあり、次に開いたときに送り直します') + unk : lost);
  }
  if (dbState === 'none') {
    if (!ARCH_OK) return '記録：' + lost;
    return (BACKEND === 'sb' ? '記録：この端末だけに残っています（下でログインすると、ログインしてから打った局が保存され、Claude も読めます。ログインする前に打った局は、ログインした後に、記録に入れるかを確かめます）' : '記録：この端末だけに残っています（Claude からは見えません）') + unk;
  }
  return '記録：接続中';
}
function drawSync() {
  const e = $('sync');
  if (e) { setText(e, syncText()); kanaNw(e); }
  drawBind();
}
function nobodyHands() { return ARCH.hands.filter((h) => !h.o && !h.u && isDirty(h.sid, h.c, '')); }
function drawBind() {
  const box = $('bindbox');
  if (!box) return;
  box.replaceChildren();
  const n = sendOk(db) ? nobodyHands().length : 0;
  if (!n) return;
  const ctx = { d: db, o: ID.o, keys: nobodyKeys() };
  const sb = BACKEND === 'sb', to = ACCT_NAME || 'いまログインしている人';
  box.appendChild(el('p', 'small', sb ? `ログインする前に打った${n}局は、まだ記録に入れていません。${to} の記録に入れると、保存して、Claude も読めます（ほかの人が打った局なら、入れないでください）。`
    : `記録につながる前に打った${n}局は、まだ記録に入れていません。入れると、保存して、Claude も読めます（ほかの人が打った局なら、入れないでください）。`));
  const b = el('button', 'plain', sb ? `${n}局を ${to} の記録に入れる` : `${n}局を記録に入れる`);
  b.type = 'button';
  b.addEventListener('click', () => bindNobody(ctx));
  box.appendChild(b);
  kanaNw(box);
}
const nobodyKeys = () => nobodyHands().map((h) => hk3(h) + '|' + (h.decs || []).join(',')).sort().join(';');
async function bindNobody(ctx) {
  const d0 = db;
  if (!sendOk(d0)) return;
  if (!ctx || ctx.d !== d0 || ctx.o !== ID.o || ctx.o !== ownerOf(d0) || ctx.keys !== nobodyKeys()) { flash('記録の送り先か局が替わったので、入れませんでした。もう一度確かめてください', 5000); drawSync(); return; }
  const o0 = ownerOf(d0), hs = nobodyHands();
  if (!hs.length) return;
  const sameIn = (g) => (r) => isRec(r) && !r.o && !r.u && hs.some((h) => h.sid === g.sid && h.c === (g.chunkNo | 0) && h.n === r.n && Array.isArray(r.seed) && Array.isArray(h.seed)
    && h.seed[0] === r.seed[0] && h.seed[1] === r.seed[1] && (h.decs || []).join() === (r.decs || []).join());
  const games = [G].concat(Object.keys(HELD).map((k) => HELD[k] && HELD[k].g).filter((g) => g && g.sid && Array.isArray(g.chunk)));
  const live = [];
  games.forEach((g) => g.chunk.filter(sameIn(g)).forEach((r) => live.push(r)));
  const dirty0 = Object.assign({}, ARCH.dirty), wasOk = ARCH_OK;
  hs.forEach((h) => { h.o = o0; });
  live.forEach((r) => { r.o = o0; });
  new Set(hs.map((h) => chunkKey(h.sid, h.c))).forEach((key) => { delete ARCH.dirty[dirtyKey(key, '')]; delete ARCH.dirty[key]; ARCH.dirty[dirtyKey(key, o0)] = nextMark(); });
  const okL = LS_OFF || saveLocal(), okA = LS_OFF || (okL && saveArchive());
  if (!okA) {
    hs.forEach((h) => { delete h.o; });
    live.forEach((r) => { delete r.o; });
    ARCH.dirty = dirty0;
    if (okL) saveLocal();
    const why = !okL ? localWhy() : !ARCH_READ_OK ? '開いた時に端末の控えを読めなかった（このページでは書かない）' : '端末の控えに書けない（容量）';
    flash(why + 'ので、記録に入れられませんでした。' + (wasOk ? '局は、前に書けた端末の控えに残っています' : '控えに書けるようになるまで、このタブを閉じないでください'), 6000);
    drawSync();
    return;
  }
  drawSync();
  if (!sendOk(d0)) return;
  await Promise.all(resendDirty());
}
async function drawAcct() {
  const box = $('acct');
  if (!box) return;
  if (box.contains(document.activeElement)) blurTyping();
  box.replaceChildren();
  if (BACKEND !== 'sb') return;
  let u = null;
  try { u = await window.mjBackend.user(); } catch (e) { u = null; }
  if (u) {
    box.appendChild(el('p', 'small', `ログイン中：${u.email || ''}`));
    const out = el('button', 'plain', 'ログアウト');
    out.type = 'button';
    out.addEventListener('click', dbSignOut);
    box.appendChild(out);
    return;
  }
  box.appendChild(el('p', 'small', 'ログインすると、記録がネットに保存されて、ほかの端末でも続きを見られます。質問も送れます。'));
  const em = el('input', 'acin');
  em.type = 'email'; em.placeholder = 'メールアドレス'; em.autocomplete = 'email'; em.setAttribute('aria-label', 'メールアドレス');
  const pw = el('input', 'acin');
  pw.type = 'password'; pw.placeholder = 'パスワード（6文字以上）'; pw.autocomplete = 'current-password'; pw.setAttribute('aria-label', 'パスワード');
  const msg = el('p', 'small', '');
  const run = async (fn) => {
    setText(msg, '送っています…');
    try { await fn(); } catch (e) { setText(msg, 'うまくいきませんでした：' + ((e && e.message) || e)); }
  };
  const bIn = el('button', 'plain', 'ログイン');
  bIn.type = 'button';
  bIn.addEventListener('click', () => run(async () => { await window.mjBackend.signIn(em.value.trim(), pw.value); await connectDb(); drawAcct(); }));
  const bUp = el('button', 'plain', '新しく登録');
  bUp.type = 'button';
  bUp.addEventListener('click', () => run(async () => {
    const ok = await window.mjBackend.signUp(em.value.trim(), pw.value);
    if (ok) { await connectDb(); drawAcct(); } else setText(msg, '確認のメールを送りました。メールのリンクを押してから、ここでログインしてください。');
  }));
  box.append(em, pw, bIn, bUp, msg);
}
function drawImport(box) {
  box.appendChild(el('h4', '', 'ほかの版の記録を取り込む'));
  box.appendChild(el('p', 'small', 'Claude の中の版で「この端末にある記録を全部コピー」を押し、ここに貼り付けて「取り込む」。局の記録・質問とその返事・Claude からのメモが移ります（質問とメモは、ログインしてから）。'));
  const ta = el('textarea', 'acin');
  ta.rows = 3; ta.setAttribute('aria-label', '取り込む記録');
  const msg = el('p', 'small', '');
  const b = el('button', 'plain', '取り込む');
  b.type = 'button';
  b.addEventListener('click', async () => {
    let v = null;
    try { v = JSON.parse(ta.value); } catch (e) { setText(msg, '読めませんでした。コピーした文字をそのまま貼り付けてください。'); return; }
    const hs = v && Array.isArray(v.hands) ? v.hands : [];
    let add = 0;
    if (!canWrite() || YIELDING) { setText(msg, 'ほかのタブで続けているので、このタブでは取り込めません。'); return; }
    if (db && !sendOk(db)) { setText(msg, 'ログインしている人を確かめられないので、取り込めません。'); return; }
    const d0 = db, o = ownerOf(d0);
    hs.forEach((h) => {
      if (!h || typeof h.sid !== 'string' || !Number.isFinite(h.c) || !Number.isFinite(h.n)) return;
      const x = Object.assign({}, h);
      delete x.o;
      if (o) x.o = o;
      const y = ARCH.hands.find((z) => hk3(z) === hk3(x) && (!o || !z.o || z.o === o));
      if (y) {
        if (Array.isArray(x.ae) && x.ae.length && (!y.o || y.o === o) && handCore(handBare(y)) === handCore(handBare(x))) {
          const ae = aeMerge(y.ae, x.ae);
          if (stableStr(ae) !== stableStr(y.ae || [])) { y.ae = ae; markDirty(y.sid, y.c, y.o || o); }
        }
        return;
      }
      ARCH.hands.push(x);
      markDirty(x.sid, x.c, o);
      add++;
    });
    ARCH.hands.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
    const kept = saveArchive();
    const ws = d0 && db === d0 ? await Promise.all(resendDirty()) : [];
    const nClash = ws.reduce((a, r) => a + ((r.st === 'held' ? r.n : r.clash) | 0), 0), nFail = ws.filter((r) => r.st === 'fail').length, nWait = ws.filter((r) => r.st === 'wait').length;
    let txt = `${hs.length}局のうち ${add}局を取り込みました（同じ局は飛ばしました）。`;
    if (nClash) txt += ` ${nClash}局は、保存先にある記録と中身が合わないので、上書きしていません（保存先の記録を残しました）。`;
    if (nFail) txt += kept ? ' 保存先に送れなかった局があります（この端末に残してあり、次に開いたときに送り直します）。' : ' 保存先に送れなかった局があります。';
    if (nWait) txt += ' このブラウザでは、ほかのタブと書き込みの順番を守れないので、保存先に送っていない局があります' + (kept ? '（この端末に残してあります）。' : '。');
    if (!kept) txt += (LS_OFF ? ' このタブでは、この端末の控えを使えません。' : ' この端末の控えに書けませんでした（容量）。') + (ws.length && !nFail && !nWait ? '保存先に送れた局は残ります。' : 'このタブを閉じると、保存先に送れていない局は消えます。');
    const asks = v && Array.isArray(v.asks) ? v.asks.filter((a) => a && typeof a.id === 'string' && a.id) : [];
    if (asks.length || (v && typeof v.note === 'string' && v.note)) {
      if (!d0) txt += ' 質問とメモは、ログインしてからもう一度取り込んでください。';
      else {
        let na = 0, nOld = 0, nNg = 0, noteOk = false;
        for (const a of asks) {
          if (db !== d0) { nNg++; continue; }
          const body = Object.assign({}, a);
          delete body.id;
          try {
            const r = d0.doc('requests/' + a.id);
            if (typeof r.create !== 'function') { nNg++; continue; }
            if (await r.create(body)) { na++; if (db === d0) askAdd(Object.assign({ id: a.id }, body)); } else nOld++;
          } catch (e) { nNg++; }
        }
        let noteSt = '';
        if (typeof v.note === 'string' && v.note) {
          if (db !== d0) noteSt = 'ng';
          else {
            try {
              const r = d0.doc('notes/latest');
              if (typeof r.create !== 'function') noteSt = 'ng';
              else if (await r.create({ text: v.note, t: new Date().toISOString() })) { noteSt = 'ok'; if (db === d0) G.note = v.note; }
              else noteSt = 'old';
            } catch (e) { noteSt = 'ng'; }
          }
        }
        txt += ` 質問は ${na}件を移しました${nOld ? `（すでにある ${nOld}件は、書き換えずに残しました）` : ''}。`;
        if (nNg) txt += ` ${nNg}件は送れませんでした（少し待ってから、もう一度取り込んでください。移した分は書き換えません）。`;
        if (noteSt === 'ok') txt += ' Claude からのメモも移しました。';
        else if (noteSt === 'old') txt += ' Claude からのメモは、保存先にすでにあるので、書き換えずに残しました。';
        else if (noteSt === 'ng') txt += ' Claude からのメモは送れませんでした（少し待ってから、もう一度取り込んでください）。';
        await loadAsks();
        if (db === d0) drawMenuStats();
      }
    }
    setText(msg, txt);
    ta.value = '';
    drawSync();
  });
  box.append(ta, b, msg);
}
let doraSig = '';
function drawTop() {
  const d = $('dora');
  if (!S || !sameBox(d, JSON.stringify(S.dora))) { d.replaceChildren(); if (S) { S.dora.forEach((t) => d.appendChild(tileEl(t, 'sm'))); d.boxHtml = d.innerHTML; } }
  if (S) {
    const sig = G.handNo + ':' + S.dora.length, bx = d.parentElement;
    if (sig !== doraSig && S.status !== 0 && isLand()) { bx.classList.remove('dflash'); void bx.offsetWidth; bx.classList.add('dflash'); bx.addEventListener('animationend', () => bx.classList.remove('dflash'), { once: true }); }
    doraSig = sig;
  }
  setText($('honba'), S ? String(S.honba) : '0');
  setText($('kyotaku'), S ? String(S.kyotaku) : '0');
  setText($('total'), rv && rv.set ? '' : S && S.ten ? `自分 ${tenJun(G.human)}` : `通算 ${signed(G.totals[G.human] + (S && S.status !== 0 ? S.delta[G.human] : 0))}枚`);
  if (S) $('seatlbl').replaceChildren(el('small', '', 'あなた'), el('b', '', `${['東', '南', '西'][(G.human - S.dealer + 3) % 3]}家${S.dealer === G.human ? '（親）' : ''}`));
}
function isDora(t) { return t >= 0 && !!S && S.dora.some((d) => (d < 108 ? doraNext(tileKind(d)) : ZANMODE ? 27 : -1) === tileKind(t)); }   // 華牌が表示牌の時は、華牌の全部がドラ
function dm(e, t) { if (newSeat() && isDora(t)) e.classList.add('dm'); return e; }
function dmLink(es) { let q = []; [...es].forEach((e) => { const now = e.matches('.dm, .dora') ? [e] : [...e.querySelectorAll('.dm')]; if (q.length && now.length) { q.forEach((x) => x.classList.add('dn')); now.forEach((x) => x.classList.add('dp')); } q = now; }); }
const dmKey = () => (newSeat() ? S.dora : 0);
let doraIn = { k: '', t0: 0 };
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
    const st = el('span', 'mstack');
    st.appendChild(side(x.stack));
    st.appendChild(side(x.t));
    g.appendChild(st);
  });
  return g;
}
function riverTiles(i) {
  const p = S.players[i], out = [];
  let carry = false;
  p.river.forEach((t, j) => {
    const f = p.rflag[j];
    if (f & 4) { if (f & 2) carry = true; return; }
    out.push({ t, tsumogiri: !!(f & 1), decl: !!(f & 2) || carry });
    carry = false;
  });
  if (out.length && S.lastWho === i && !pulledRon(S) && !(window.AGARI && AGARI.owari())) out[out.length - 1].last = true;
  return out;
}
function riverCell(x, side) {
  const cls = side === 'me' ? (x.decl ? 'l90' : 'up me') : (x.decl ? 'up' : side === 'left' ? 'r90' : 'l90');
  const c = el('span', 'cell ' + cls);
  c.appendChild(tileEl(x.t, 'rv' + (x.tsumogiri ? ' tsumogiri' : '') + (x.last ? ' last' : '')));
  return c;
}
function sameBox(box, key) { if (box.boxKey === key && box.boxHtml === box.innerHTML) return true; box.boxKey = key; box.boxHtml = null; return false; }
function drawRiver(id, i, side) {
  const box = $(id), tiles = riverTiles(i);
  if (isLand() && sameBox(box, JSON.stringify([side, tiles]))) return;
  box.replaceChildren();
  if (isLand()) {
    const rows = side === 'me' ? [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12)] : [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12, 18), tiles.slice(18)];
    rows.forEach((row) => { if (!row.length) return; const line = el('div', side === 'me' ? 'rrow' : 'rcol'); if (side !== 'me' && row.length > 6) { line.classList.add('tight'); line.style.setProperty('--n', String(row.length + (row.some((x) => x.decl) ? 1 : 0))); }
      row.forEach((x) => line.appendChild(riverCell(x, side))); box.appendChild(line); });
    if (side === 'me') { const r3 = rows[2], ex = Math.max(0, r3.length - 6) + (r3.length > 6 && r3.some((x) => x.decl) ? 1 / 3 : 0); $('bandR').style.setProperty('--rx', ex.toFixed(2)); $('table').classList.toggle('r3ex', ex > 0); }
    box.boxHtml = box.innerHTML;
    return;
  }
  [tiles.slice(0, 6), tiles.slice(6, 12), tiles.slice(12)].forEach((row) => {
    if (!row.length) return;
    const decl = row.some((x) => x.decl);
    const line = el('div', (side === 'me' ? 'rrow' : 'rcol') + (row.length > 6 ? ' tight' : '') + (decl ? ' rdecl' : ''));
    if (row.length > 6 || decl) line.style.setProperty('--n', String(row.length));
    row.forEach((x) => line.appendChild(riverCell(x, side)));
    box.appendChild(line);
  });
}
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
    if (side === 'right') seq.reverse();
    seq.forEach((x) => {
      if (!x.side) { g.appendChild(dm(exCell(x.t, side), x.t)); return; }
      const up = (t, cls) => { const c = el('span', 'cell up' + (cls || '')); c.appendChild(tileEl(t, 'rv')); return dm(c, t); };
      if (x.stack === undefined) { g.appendChild(up(x.t)); return; }
      const pair = el('span', 'epair');
      if (side === 'left') { pair.appendChild(up(x.t, ' me')); pair.appendChild(up(x.stack, ' me')); } else { pair.appendChild(up(x.stack, ' me')); pair.appendChild(up(x.t, ' me')); }
      g.appendChild(pair);
    });
    dmLink(g.children);
    meldNo(g, mi + 1);
    melds.appendChild(g);
  });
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
  if (isLand()) {
    const cells = (m) => meldSeq(m, i).reduce((a, x) => a + (x.side && (x.stack === undefined || kk3) ? 4 / 3 : 1), 0);
    const tb = vRect($('table')), hr0 = vRect($('handrow')), slack = side === 'left' ? tb.left - hr0.left : hr0.right - tb.right, hout = slack >= 12;
    box.classList.toggle('hout', hout); box.classList.toggle('thin', hout && slack < 18);
    const kk3 = hout && slack < 18 && (p.melds.length === 4 && p.melds.filter((m) => m.type === 3).length >= 2 || side === 'left' && p.melds.length === 3 && p.melds.filter((m) => m.type === 3).length === 2 && p.melds.every((m) => m.type));
    if (hout) { box.style.setProperty('--hx', slack.toFixed(1) + 'px');
      const pup0 = side === 'right' ? parseFloat(getComputedStyle(box).paddingBottom) || 0 : 0, len = tb.height - pup0 - 4, n = Math.min(14, tiles.length);
      let hp = Math.min(19, len / 14);
      if (p.visible && (shown || p.open)) {
        const u0 = (vRect($('center')).height + 1) / 6, ml = p.melds.reduce((a, m) => a + (cells(m) + (m.type === 3 && !kk3 ? 1 / 3 : 0)) * u0 + 3, 0);
        hp = Math.min(19, len / Math.max(1, n), Math.max((slack + (slack >= 18 && p.melds.some((m) => m.type === 3) ? 0 : 2.5)) * .75, (len - ml - 5) / Math.max(1, n)));
      }
      box.style.setProperty('--hd', Math.min(20, Math.floor(slack + 1)) + 'px'); box.style.setProperty('--hp', hp.toFixed(2) + 'px'); }
    const noHand = !hout && p.melds.length >= 3 && !(p.visible && (p.open || shown));
    hand.classList.toggle('gone', noHand);
    box.classList.toggle('nohand', noHand);
    const u = (vRect($('center')).height + 1) / 6, nh = noHand || hout ? 0 : Math.min(14, tiles.length), nm = p.melds.length;
    const pup = side === 'right' ? parseFloat(getComputedStyle(box).paddingBottom) || 0 : 0;
    const room = (u * 6 - 1) + 2 + (u * 4 + 2) - pup - 3 - (nh ? nh * (u * .36 - 1) + 4 : 0) - Math.max(0, nm - 1) * 3;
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
    if (two && tiles.length) {
      const k2 = mk < 1 ? mk - .012 : 1, len = p.melds.slice(2).reduce((a, m) => a + cells(m) * u * k2, 0) + (nm - 3) * 3, hp = (tb.height - pup - len - 2) / tiles.length;
      if (hp < parseFloat(box.style.getPropertyValue('--hp'))) box.style.setProperty('--hp', Math.max(7, hp).toFixed(2) + 'px');
    }
    box.style.setProperty('--mk', mk < 1 ? (mk - .012).toFixed(4) : '1');
    return 0;
  }
  const units = (m) => .4 + meldSeq(m, i).reduce((a, x) => a + (x.side && x.stack === undefined ? 4 / 3 + .1 : 1), 0);
  const nb = Math.min(14, tiles.length);
  let k = p.melds.length, cs = 0, u = 0, ew = 0;
  if (isLand() && k >= 2) {
    cs = vRect($('center')).height; u = (cs + 1) / 6; ew = u * .7;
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
const PULL_ORDER = ['spring', 'summer', 'summer_rocket', 'autumn', 'winter', 'north_red', 'north_gold', 'north_rocket'];
function pullGroups(ts) {
  const m = new Map();
  ts.forEach((t) => { const n = tileName(t); if (!m.has(n)) m.set(n, [t, 0]); m.get(n)[1]++; });
  return PULL_ORDER.filter((n) => m.has(n)).map((n) => m.get(n)).concat([...m.keys()].filter((n) => !PULL_ORDER.includes(n)).map((n) => m.get(n)));
}
const PULL_SLOTS = { rocket5: [[['spring', 108, 2], ['summer', 110, 1], ['autumn', 112, 2], ['winter', 114, 2]], [['north_red', 92, 2], ['north_gold', 94, 1], ['north_rocket', 95, 1], ['summer_rocket', 111, 1]]] };
function pullSlots(ts) { if (ZANMODE) return [ts.length ? [[ts[0], ts.length]] : [], []];
  const def = PULL_SLOTS.rocket5, m = new Map();
  ts.forEach((t) => { const n = tileName(t); if (!m.has(n)) m.set(n, [t, 0]); m.get(n)[1]++; });
  const rows = def.map((row) => row.map(([n, rep]) => { const v = m.has(n) ? m.get(n) : [rep, 0]; m.delete(n); return v; }));
  m.forEach((v) => rows[rows.length - 1].push(v));
  return rows;
}
// 抜いた華牌：種類で効果も祝儀も替わらないので、牌1つと枚数だけ
function hanaKazu(cell, n) {
  const x = cell.querySelector('.t'), k = el('span', 'hnum'); cell.classList.add('hkz'); x.replaceChildren(el('span', 'hana', '華')); x.setAttribute('aria-label', `華牌 ${n}枚`);
  k.setAttribute('aria-hidden', 'true'); k.append(el('small', '', '×'), String(n)); cell.appendChild(k);
}
function pullBadge(n) { const b = el('span', 'pxn'); b.textContent = '×' + n; b.dataset.n = String(n); return b; }
function pullStack(cell, n) { cell.classList.add('px2'); const u = el('span', 'pxu'); u.setAttribute('aria-hidden', 'true'); cell.insertBefore(u, cell.firstChild); cell.appendChild(pullBadge(n)); }
function drawPullCols(id, i, side, per) {
  const pulled = sortPulled(S.players[i].pulled), box = $(id);
  if (isLand() && sameBox(box, JSON.stringify([side, S.players[i].pulled, dmKey()]))) return;
  box.replaceChildren();
  if (isLand()) {
    pullSlots(S.players[i].pulled).forEach((list, c) => {
      const col = el('div', 'pcol ' + (c ? 'pn' : 'pf'));
      list.forEach(([t, n]) => { const cell = exCell(t, side); cell.classList.add('pxc'); if (!n) { cell.classList.add('pgh'); cell.querySelector('.t').setAttribute('aria-label', tileLabel(t) + '（抜いていない枠）'); } if (ZANMODE) hanaKazu(cell, n); else if (n > 1) pullStack(cell, n); if (n) dm(cell, t); col.appendChild(cell); });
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
    line.appendChild(el('span', 'grplabel', `${seatName(i)}の手牌（オープン）`));
    const sh = openShowSeat(p);
    p.hand.filter((t) => sh.has(t)).sort((x, y) => x - y).forEach((t) => line.appendChild(tileEl(t, 'xs')));
    line.appendChild(el('span', 'grplabel wait', '待ち'));
    for (let k = 0; k < 27; k++) if ((p.tenpai >>> k) & 1) line.appendChild(tileEl(k * 4, 'xs'));
    box.appendChild(line);
  });
  $('openrow2').replaceChildren(...[...box.children].map((x) => x.cloneNode(true)));
}
const BAN_MAX = 56;
let kazeTimer = 0, banEl = null;
function kazeShow(ms) { const c = $('center'); if (!c) return; c.classList.add('kaze'); clearTimeout(kazeTimer); if (ms) kazeTimer = setTimeout(() => c.classList.remove('kaze'), ms); }
function kazeHide() { clearTimeout(kazeTimer); const c = $('center'); if (c) c.classList.remove('kaze'); }
let syuTimer = 0;
const SYU_KEY = 'tsuki_syu', syuN = () => { try { return +localStorage.getItem(SYU_KEY) || 0; } catch (e) { return 9; } }, syuPut = (n) => { try { localStorage.setItem(SYU_KEY, String(n)); } catch (e) {   } };
function syuHint() { const n = syuN(); if (n >= 3 || G.handNo < 2 || !newSeat()) return; syuPut(n + 1); if (syuN() === n + 1) flash(S.ten ? '点数か盤を押すと点差が出ます' : '盤を押すと3人の収支が出ます', 2600); }
function syuShow() { if (syuN() < 3) syuPut(9); const c = $('center'); c.classList.add('syu'); syuDraw(c); clearTimeout(syuTimer); syuTimer = setTimeout(syuHide, 3000); }
function syuHide() { clearTimeout(syuTimer); const c = $('center'); if (!c) return; c.classList.remove('syu'); c.querySelectorAll('.sybox').forEach((e) => e.remove()); }
function syuDraw(c) {
  c.querySelectorAll('.sybox').forEach((e) => e.remove());
  const box = el('div', 'sybox'); box.setAttribute('role', 'status');
  for (let i = 0; i < 3; i++) {
    const v = rv ? S.delta[i] : G.totals[i] + (S.status !== 0 ? S.delta[i] : 0), t = signed(v), e = el('div', 'sy ' + ['bottom', 'right', 'left'][rel(i)] + (i === S.dealer ? ' oy' : '')), n = el('span', 'v' + (v < 0 ? ' m' : v > 0 ? ' p' : '') + (t.length > 4 ? ' nagai' : ''));
    n.append(el('b', '', t), el('small', '', '枚')); e.append(el('span', 'k', windOf(i) + ' ' + seatName(i)), n); box.appendChild(e);
  }
  c.appendChild(box);
}
let tenSa = false, tenTimer = 0;
function tenSaSet(on) { clearTimeout(tenTimer); tenSa = on; if (on) tenTimer = setTimeout(() => { tenSaSet(false); if (S && S.ten && $('center')) drawTen($('center')); }, 3000); }
// 画面に出す今の着順。同じ点の人がいる間は、東場では何着とは言い切らない。南場は判断に要るので、このまま終わった時の着順（起家に近い順）も添える
function tenJun(i) { const p = S.ten.pts, r = tenRank(i) + '着'; return !p.some((x, j) => j !== i && x === p[i]) ? r : S.ten.kyoku[0] === '東' ? '同点' : `同点・このままなら${r}`; }
// 上の帯の空き。相手の一言（リーチなど）が出る分を残せない時は、長い言い方をやめる
function obiAki(mid) { const t = document.querySelector('.app > .top'); return t.clientWidth - [...t.children].reduce((a, e) => a + (e.id === 'tmid' || e.classList.contains('bandsay') ? 0 : e.offsetWidth), 40) - mid.offsetWidth; }
function tenRank(i) { const t = S.ten, k = (x) => (x - (t.kiya | 0) + 3) % 3; return 1 + [0, 1, 2].filter((j) => j !== i && (t.pts[j] > t.pts[i] || (t.pts[j] === t.pts[i] && k(j) < k(i)))).length; }
const TOBI = typeof TENOBI === 'undefined' ? { dasu() {}, kesu() {}, aru() {} } : TENOBI;   // 前の index.html と混ざって開いた時は、前の形のまま
function tenOsu() { if (!S || !S.ten || !newSeat() || ending || (rv && rv.set) || !$('center')) return; tenSaSet(!tenSa); drawTen($('center')); }   // 点数の帯と盤は、同じ切り替え
function drawTen(c) {
  const b = c.querySelector('.ban'), t = S && S.ten;
  c.classList.toggle('ten', !!t); document.querySelector('.app').classList.toggle('tenrule', !!t);
  if (!b) return; b.querySelectorAll('.dp').forEach((e) => e.remove()); if (!t) { TOBI.kesu(); return; }
  if (TOBI.dasu(b)) return;   // 上の帯に出せた時は、盤の中には出さない
  for (let i = 0; i < 3; i++) {
    const pos = ['bottom', 'right', 'left'][rel(i)], d = tenSa && i !== G.human, v = d ? t.pts[i] - t.pts[G.human] : t.pts[i], x = (v < 0 ? '−' : d && v > 0 ? '+' : '') + Math.abs(v).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2');
    const e = el('div', 'dp ' + pos + (i === S.dealer ? ' oy' : '') + (v < 0 ? ' m' : d && v > 0 ? ' p' : '') + (x.length > 6 && pos !== 'bottom' ? ' naga' : '')); e.append(el('i', '', windOf(i)), el('b', '', x)); b.appendChild(e);
  }
}
function drawBan(c) {
  if (!c.dataset.ban) { c.dataset.ban = '1'; c.addEventListener('click', (e) => { if (!newSeat() || ending || (rv && rv.set) || e.target.closest('.ficon, .cwait')) return; e.stopPropagation(); if (S.ten) tenOsu(); else if (c.classList.contains('syu')) syuHide(); else syuShow(); }); }
  const me = S.players[G.human], k0 = JSON.stringify([S.left, S.dealer, G.human, G.sid]);
  let b = banEl;
  if (!b || b.dataset.k !== k0) { b = banEl = banMake(); b.dataset.k = k0; }
  c.prepend(b);
  { const hr = $('hand').parentNode, rs = me.riichi && S.status !== 0; if (hr) { hr.classList.toggle('jri', !!rs); hr.classList.toggle('jop', !!(rs && me.open)); jmachi(hr, rs ? me : null); } }
  const key = G.sid + ':' + G.handNo; if (!rv && S.status !== 0 && c.dataset.te !== key) { c.dataset.te = key; syuHide(); if (!G.decs.length) { kazeShow(1800); syuHint(); } }
  if (c.classList.contains('syu')) syuDraw(c);
  drawTen(c);
}
// 自分のリーチが成立した後だけ、自分の待ちを手牌の左上に出す。宣言牌が通るまで（次の人が引くか鳴くまで）と、カンやロンを聞かれている間（同じ所に問いが出る）、振り返り・問題では出さない
let jmK = '', jmB = 0;
function jmachi(hr, me) {
  const old = hr.querySelector('.jmachi'), n = me ? me.river.length : 0, mada = n && (me.rflag[n - 1] & 2) && S.lastWho === G.human && !S.players.some((p) => p.nHand % 3 === 2);
  if (!me || rv || S.status !== 9 || mada) { if (old) old.remove(); return; }
  const k = G.sid + ':' + G.handNo; if (jmK !== k) { jmK = k; jmB = 0; } if (me.tenpai) jmB = me.tenpai;   // 引いた牌を持つ間は 0 になる事があるので、同じ局の前の値を使う
  const c = {}; me.hand.concat(...me.melds.map((m) => m.tiles)).forEach((t) => { const q = tileKind(t); c[q] = (c[q] || 0) + 1; });
  const w = []; for (let i = 0; i < 27; i++) if ((jmB >>> i) & 1 && (c[i] || 0) < 4) w.push(i);
  if (old && old.dataset.k === w.join()) return; if (old) old.remove(); if (!w.length) return;
  const e = el('div', 'jmachi'), ws = el('div', 'ws'); e.dataset.k = w.join(); w.forEach((i) => ws.appendChild(tileEl(i * 4, 'xs'))); e.append(el('span', '', '待ち'), ws); hr.appendChild(e);
}
function banMake() {
  const b = el('div', 'ban'), n = Math.max(0, S.left), r = 37.6, m = 81.5, sue = n <= 4, x = m + 2 * r * Math.min(1, n / BAN_MAX), at = (deg, q) => [m + q * Math.cos(deg * Math.PI / 180), m + q * Math.sin(deg * Math.PI / 180)];
  const ang = { bottom: 90, left: 180, right: 0 };
  const op = ['bottom', 'right', 'left'][rel(S.dealer)];
  const mo = `x="${m - r}" y="${m - r}" width="${2 * r}" height="${2 * r}"`;
  b.innerHTML = `<svg viewBox="0 0 163 163" aria-hidden="true"><defs><mask id="banhi"><rect width="163" height="163" fill="#000"/><circle cx="${m}" cy="${m}" r="${r}" fill="#fff"/>${n < BAN_MAX ? `<circle cx="${x.toFixed(2)}" cy="${m}" r="${r}" fill="#000"/>` : ''}</mask><radialGradient id="banku"><stop offset="0" stop-color="#101c30" stop-opacity=".74"/><stop offset=".62" stop-color="#101c30" stop-opacity=".56"/><stop offset="1" stop-color="#101c30" stop-opacity="0"/></radialGradient></defs><image href="tsuki_kurai.webp" ${mo}/>${n ? `<image href="tsuki_akarui.webp" ${mo} mask="url(#banhi)"/><ellipse cx="${m}" cy="${m + 1}" rx="31" ry="27" fill="url(#banku)"/>` : ''}</svg>`;
  { const t = el('div', 'nokori' + (sue ? ' sue' : '')); t.append(el('span', '', '残り'), el('b', '', String(n))); b.appendChild(t); }
  b.setAttribute('role', 'img'); b.setAttribute('aria-label', `残り ${n}枚、親は${S.dealer === G.human ? 'あなた' : seatName(S.dealer)}`);
  b.appendChild(el('i', 'oya ' + { bottom: 'sita', left: 'hidari', right: 'migi' }[op]));
  const put = (cl, deg, q, t) => { const [u, v] = at(deg, q), e = el('span', cl, t || ''); e.style.left = u / 1.63 + '%'; e.style.top = v / 1.63 + '%'; b.appendChild(e); };
  for (let i = 0; i < 3; i++) { const pos = ['bottom', 'right', 'left'][rel(i)]; put('bw' + (i === S.dealer ? ' oy' : '') + (pos === 'bottom' ? ' me' : ''), ang[pos], 61, windOf(i)); }
  return b;
}
function turnSeat() { if (!S || !S.players || S.status === 0) return -1; const h = S.players.findIndex((p) => p.nHand % 3 === 2); return h >= 0 ? h : playing ? (S.lastWho + 1) % 3 : -1; }
function drawCenter() {
  const c = $('center');
  c.replaceChildren();
  c.classList.remove('wR', 'wL');
  const mid = el('div', 'cmid');
  const hn = rv ? (rv.src === 'past' && rv.rec ? `${rv.rec.n}局目` : rv.label) : S.ten ? S.ten.kyoku : `${G.handNo}局目`, hm = /^(\d+)(局目)$/.exec(hn);
  const hb0 = el('b');
  const pm = !hm && rv && rv.set && /(問)(\d+／\d+)$/.exec(hn);
  if (hm) hb0.append(el('span', '', hm[1]), el('span', '', hm[2])); else if (pm) hb0.append(el('span', '', pm[1]), el('span', '', pm[2])); else setText(hb0, hn);
  mid.appendChild(hb0);
  if (ZANMODE && zanLast && !rv) { const x = el('span', 'clast', 'ラスト'); x.append(el('i', '', 'ゲーム')); mid.appendChild(x); }
  mid.appendChild(el('span', 'cleft', `残り ${S.left}`));
  const stk = el('span', 'csticks');
  const hb = el('span', 'sk'), ky = el('span', 'sk');
  hb.append(jpText('本場 '), el('b', '', String(S.honba)));
  ky.append(jpText('供託 '), el('b', '', String(S.kyotaku)));
  stk.append(hb, el('span', 'sdot', '・'), ky);
  mid.appendChild(stk);
  const tm = isLand() ? $('tmid') : null;
  if (tm) tm.replaceChildren(mid); else c.appendChild(mid);
  if (window.ANNAI && !rv) ANNAI.nuru(hb0);
  if (S.status !== 0) S.players.forEach((p, i) => {
    if (i === G.human || !p.open || !p.visible) return;
    const w = el('div', 'cwait ' + (rel(i) === 1 ? 'right' : 'left'));
    w.appendChild(el('span', 'grplabel', '待ち'));
    const ws = el('div', 'ws');
    for (let k = 0; k < 27; k++) if ((p.tenpai >>> k) & 1) ws.appendChild(tileEl(k * 4, 'xs'));
    w.appendChild(ws);
    if (newSeat()) { const n = ws.children.length; w.classList.toggle('n5', n > 4 && n < 9); w.classList.toggle('w9', n > 8); if (riverTiles(i).length > (rel(i) === 1 ? 18 : 20)) { w.classList.add('kawa4'); if (n > 2) ws.replaceChildren(el('b', 'wn', n + '種')); } w.addEventListener('click', (e) => { e.stopPropagation(); waitBig(p.tenpai); }); c.appendChild(w); return; }
    w.addEventListener('click', (e) => { if (!ws.querySelector('.wmore')) return; e.stopPropagation(); waitBig(p.tenpai); });
    c.appendChild(w);
    c.classList.add(rel(i) === 1 ? 'wR' : 'wL');
  });
  if (c.querySelector('.cwait') && !newSeat()) requestAnimationFrame(fitWaits);
  requestAnimationFrame(fitLeft);
  for (let i = 0; i < 3; i++) {
    const pos = ['bottom', 'right', 'left'][rel(i)];
    const g = el('div', 'cside ' + pos);
    g.appendChild(el('span', 'wind' + (i === S.dealer ? ' dealer' : ''), windOf(i)));
    if (!(rv && rv.set)) g.appendChild(el('span', 'cscore', S.ten ? S.ten.pts[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2') : signed(rv ? S.delta[i] : G.totals[i] + (S.status !== 0 ? S.delta[i] : 0))));
    if (i === G.human) {
      const me = S.players[i];
      if (me.riichi) g.appendChild(el('span', 'chip hot', me.open ? 'オープン' : 'リーチ'));
    }
    c.appendChild(g);
    if (S.players[i].riichi) c.appendChild(el('span', 'stick ' + pos));
  }
  if (!newSeat()) TOBI.kesu();
  if (newSeat()) {
    drawBan(c);
    ky.replaceChildren(jpText('供託 '), el('i', 'cten'), el('b', '', '×' + (S.ten ? S.kyotaku / 1000 : S.kyotaku)));
    if (S.ten) { setText(hb0, S.ten.kyoku); const m = el('span', 'cme'), b = el('b', '', tenJun(G.human)); m.append(jpText('自分 '), b); mid.appendChild(m); if (b.textContent.length > 2 && obiAki(mid) < 150) setText(b, tenRank(G.human) + '着'); }
    else if (!(rv && rv.set)) { const v = rv ? S.delta[G.human] : G.totals[G.human] + (S.status !== 0 ? S.delta[G.human] : 0), m = el('span', 'cme'); m.append(jpText('自分 '), el('b', '', signed(v)), jpText('枚')); mid.appendChild(m); }
  }
  if (isLand() && c.offsetWidth) { fitLeft(); if (c.querySelector('.cwait') && !newSeat()) fitWaits(); }
}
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
function fitLeft() {
  const cl = document.querySelector('#tmid .cleft, #center .cleft');
  if (!cl || !S) return;
  const mid = cl.parentElement, inBand = !!cl.closest('#tmid');
  setText(cl, `残り ${S.left}`);
  if (!inBand && mid.clientWidth && cl.offsetWidth > mid.clientWidth + .5) setText(cl, `残 ${S.left}`);
  if (isLand()) {
    const c = $('center'), y = inBand ? Math.round(c.clientHeight * .2) : vRect(mid).bottom - vRect(c).top - c.clientTop + 2;
    c.querySelectorAll('.cside.left, .cside.right').forEach((e) => { e.style.top = y.toFixed(1) + 'px'; });
  }
}
function fitWaits() {
  document.querySelectorAll('#center .cwait .ws').forEach((ws) => {
    ws.querySelectorAll('.wmore').forEach((x) => x.remove());
    ws.parentElement.classList.remove('more');
    const ts = [...ws.children];
    ts.forEach((t) => { t.style.display = ''; });
    const box = vRect(ws), me = document.querySelector('#center .cside.bottom'), mr = me && me.offsetWidth ? vRect(me) : null;
    const hitMe = (t) => { if (!mr) return false; const r = vRect(t); return Math.min(r.right, mr.right) - Math.max(r.left, mr.left) > .5 && Math.min(r.bottom, mr.bottom) - Math.max(r.top, mr.top) > .5; };
    if (!box.width || ts.every((t) => vRect(t).right <= box.right + .5 && !hitMe(t))) return;
    const more = el('span', 'wmore', '');
    ws.appendChild(more);
    for (let k = ts.length - 1; k >= 0; k--) {
      ts[k].style.display = 'none';
      setText(more, k ? `＋${ts.length - k}` : `${ts.length}種`);
      if (vRect(more).right <= box.right + .5 && !ts.slice(0, k).some(hitMe) && !hitMe(more)) break;
    }
    ws.parentElement.classList.add('more');
  });
}
function fitMine() {
  if (!isLand()) return;
  const hd = $('hand'), ts = [...hd.children].filter((c) => c.offsetWidth > 0 && !c.classList.contains('drawn') && !c.classList.contains('drawgap'));
  window.__pullOver = ts.length ? Math.round((vRect(ts[ts.length - 1]).right - vRect(hd).right) * 10) / 10 : 0;
  const mp0 = $('mypull');
  mp0.classList.remove('tight0', 'tightp');
  if (!newSeat()) { const dw = $('hand').querySelector('.drawn'); if (dw && dw.offsetWidth && mp0.firstElementChild && vRect(mp0).left < vRect(dw).right + 1) mp0.classList.add('tightp', 'tight0'); }
  const r3 = document.querySelectorAll('#riverM .rrow')[2], pl = $('mypull').firstElementChild;
  if (r3 && pl && r3.children.length > 6) {
    const cs = [...r3.children]; cs.forEach((c) => { c.style.marginLeft = ''; });
    const ov = vRect(cs[cs.length - 1]).right - (vRect(pl).left - 1);
    if (ov > 0) { const d = ov / (cs.length - 6); cs.slice(6).forEach((c) => { c.style.marginLeft = `-${d.toFixed(2)}px`; }); }
  }
}
function drawMine() {
  const me = S.players[G.human];
  const pull = $('mypull');
  const same = isLand() && sameBox(pull, JSON.stringify([me.pulled, dmKey()]));
  if (!same) pull.replaceChildren();
  if (same) {   }
  else if (isLand()) { pullSlots(me.pulled).forEach((row) => row.forEach(([t, n]) => { const w = el('span', 'pxc' + (n ? '' : ' pgh')); w.appendChild(tileEl(t, 'sm')); if (!n) w.querySelector('.t').setAttribute('aria-label', tileLabel(t) + '（抜いていない枠）'); if (ZANMODE) hanaKazu(w, n); else if (n > 1) pullStack(w, n); if (n) dm(w, t); pull.appendChild(w); })); }
  else sortPulled(me.pulled).forEach((t) => pull.appendChild(tileEl(t, 'sm')));
  if (isLand()) { if (!same) { const c = [...pull.children]; dmLink(c.slice(0, 4)); dmLink(c.slice(4, 8)); } pull.boxHtml = pull.innerHTML; }
  pull.classList.toggle('many', !isLand() && me.pulled.length > 6);
  pull.style.setProperty('--mc', String(Math.ceil(me.pulled.length / 2)));
  const meld = $('mymeld');
  meld.replaceChildren();
  me.melds.forEach((m, mi) => {
    const g = el('span', 'grp');
    meldSeq(m, G.human).forEach((x) => {
      if (!x.side) { g.appendChild(dm(tileEl(x.t, 'sm'), x.t)); return; }
      const side = (t) => { const c = el('span', 'cell l90'); c.appendChild(tileEl(t, 'rv')); return dm(c, t); };
      if (x.stack === undefined) { g.appendChild(side(x.t)); return; }
      const st = el('span', 'mstack');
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
  if (G.hint && S && S.status > 0 && S.status !== 9 && !(rv && rv.set)) G.hseen = true;
  document.body.classList.toggle('pset', !!(rv && rv.set));
  drawTop();
  const L = (G.human + 2) % 3, R = (G.human + 1) % 3;
  drawOpenRow();
  const e2L = drawEdge('edgeL', L, 'left'), e2R = drawEdge('edgeR', R, 'right');
  const tb = document.querySelector('.table');
  tb.classList.toggle('e2', !!(e2L || e2R));
  if (e2L || e2R) tb.style.setProperty('--ECn', Math.max(e2L, e2R).toFixed(1) + 'px');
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
    const t = host.querySelector('.rvstrip') || (land ? host.appendChild(el('div', 'rvstrip')) : host.insertBefore(el('div', 'rvstrip'), host.firstChild));
    const n = rv.list.length, dif = rv.all && rv.diff.has(rv.list[rv.pos]);
    setText(t, rv.set ? psetStrip(land) : rv.quiz ? (land ? `何切る あと${rv.quiz.nLeft}問／全${rv.quiz.nAll}問` : `自分の牌譜から何切る（${rv.label}）　あと${rv.quiz.nLeft}問／全${rv.quiz.nAll}問`)
      : rv.back && rv.back.k === rv.list[rv.pos] ? (land ? `ミオの解説の場面・${rv.back.turn || rv.turn}巡目` : `ミオの解説の場面：${rv.label}・${rv.back.turn || rv.turn}巡目`)
      : rv.all ? (land ? `振り返り ${rv.pos + 1}／${n}手${dif ? '・ミオと違う' : ''}` : `振り返り ${rv.pos + 1}／${n}手　${rv.label}${dif ? '（ミオと違う選択）' : ''}`)
      : n === 1 ? (land ? '振り返り：違う選択は1つ' : `振り返り　${rv.label}（ミオと違う選択は1つ）`)
      : land ? `振り返り ${rv.pos + 1}／${n}手` : `振り返り ${rv.pos + 1}／${n}　${rv.label}（ミオと違う選択）`);
    if (land && rv.all && !rv.quiz && !(rv.back && rv.back.k === rv.list[rv.pos]) && t.scrollWidth > t.clientWidth) setText(t, `${rv.pos + 1}／${n}手${dif ? '・ミオと違う' : ''}`);
    if (!land) t.replaceChildren(jaWords(t.textContent));
    t.title = rv.label;
    if (!land) host.style.setProperty('--rvsh', t.offsetHeight + 'px');
  } else if (strip) strip.remove();
  faceFit();
  requestAnimationFrame(markInfoMore);
  outSoon();
  if (window.AGARI) AGARI.nao();
  if (window.HAKOBU) HAKOBU.hajimari();
}
function drawnNow() {
  const h = S.players[G.human].hand;
  if (h.length % 3 !== 2) return -1;
  if (S.status === 1) { if (S.pafter) return -1; if (S.pdrawn >= 0) return S.pdrawn; }
  else if (S.status >= 3 && S.status !== 9) return S.pdrawn;
  else if (S.status === 0) { const w = (S.wins || []).find((x) => x.who === G.human && x.tsumo); return w && w.tile >= 0 ? w.tile : -1; }
  return h.includes(myDrawn) ? myDrawn : playing && h.includes(nextDrawn) ? nextDrawn : -1;
}
function trackDrawn(prev, cur) {
  const h = cur.players[G.human].hand;
  if (h.length % 3 !== 2) { myDrawn = -1; return; }
  const ph = prev && prev.players && prev.players[G.human].hand;
  if (!ph) return;
  const had = new Set(ph), nt = h.filter((t) => !had.has(t));
  if (nt.length === 1 && ph.length >= h.length - 1) myDrawn = nt[0];
}
let handSeq = { k: '', q: [], n: 0 };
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
      if (handSeq.n > 1 || !me.river.length || (handSeq.q.length % 3 === 1 && q.length !== handSeq.q.length)) handSeq.q = ids;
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
  if (sig !== handSig) { if (!handSig) hairiSig = sig; handSig = sig; handChangedAt = performance.now(); }
  const live = S.status === 1 && !playing && !rv;
  const add = (x, extra) => {
    const b = el('button', 'tilebtn' + (extra || ''));
    b.type = 'button';
    b.appendChild(tileEl(x.t, 'lg')); b.dataset.ht = x.t;
    if (isDora(x.t)) b.classList.add('dora');
    if (rv && rv.set) psetTile(b, x);
    else if (rv && rv.quiz && rv.quiz.ans === null && S.status === 1 && x.o) {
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
      if (mode) b.classList.add(riKa(x.o) ? 'cand' : 'dim');
      if (mode && G.oadv && S.opts.openOk && riKa(x.o)) { const ok = openAdvice(x.o).kind; if (ok !== 'out') { const k = ok === 'open' ? 'oyes' : ok === 'hold' ? 'ohold' : 'ono', lab = el('span', 'olab'); lab.dataset.t = { oyes: 'オープン', ohold: 'どちら\u200bでも', ono: 'リーチ' }[k]; b.classList.add(k); b.appendChild(lab); } }
      if (x.t === sel) b.classList.add('sel');
      if (G.hint && x.t === S.sugTile && S.sugKan < 0) b.classList.add('botpick');
      b.addEventListener('click', (e) => tapTile(x, e));
    } else b.disabled = true;
    b.setAttribute('aria-label', tileLabel(x.t));
    box.appendChild(b);
  };
  const tail = !rv && !drawn && n % 3 === 2 ? rest.length - 1 : -1;
  rest.forEach((x, i) => { if (i !== tail) add(x); });
  if (newSeat()) dmLink(box.children);
  if (tail >= 0) add(rest[tail], ' drawn');
  if (drawn) add(drawn, ' drawn');
  if (drawn && newSeat() && !rv && S.status !== 0 && isDora(drawn.t)) {
    const k = G.sid + ':' + G.handNo + ':' + drawn.t, now = performance.now();
    if (doraIn.k !== k) doraIn = { k, t0: now };
    if (now - doraIn.t0 < 500) { const e = box.lastElementChild; e.classList.add('kita'); e.style.setProperty('--hd', `${Math.round(doraIn.t0 - now)}ms`); }
  }
  if (drawn) {   }
  else if (rest.length && n % 3 === 1) {
    const ph = el('span', 'tilebtn drawn ghostslot');
    ph.setAttribute('aria-hidden', 'true');
    ph.appendChild(tileEl(rest[0].t, 'lg'));
    box.appendChild(ph);
  } else if (rest.length && tail < 0) {
    const gp = el('span', 'drawgap');
    gp.setAttribute('aria-hidden', 'true');
    box.appendChild(gp);
  }
  if (window.HIRAKU) HIRAKU.nao();
  fitOlab(box);
}
function fitOlab(box) {
  const labs = box.querySelectorAll('.tilebtn .olab');
  if (!labs.length) return;
  const ws = [...labs].map((l) => l.parentElement.offsetWidth);
  labs.forEach((l, i) => {
    const n = Math.max(...(l.dataset.t || '').split('\u200b').map((p) => p.length), 1);
    const fs = Math.min(9, Math.max(7, Math.floor((ws[i] - 4) / n * 2) / 2));
    l.style.fontSize = fs < 9 ? fs + 'px' : '';
  });
}
function fitWide(root) {
  if (!root || !root.classList.contains('on')) return;
  root.querySelectorAll('.ans-verdict, .ans-sub').forEach((v) => {
    v.style.fontSize = '';
    const w = v.clientWidth, wide = () => Math.max(0, ...[...v.querySelectorAll('.nw')].map((n) => n.offsetWidth));
    const x = wide();
    if (!w || x <= w + .5) return;
    let fs = Math.max(12, Math.floor(parseFloat(getComputedStyle(v).fontSize) * w / x * 2) / 2);
    v.style.fontSize = fs + 'px';
    for (let k = 0; k < 8 && fs > 12 && wide() > w + .5; k++) { fs -= .5; v.style.fontSize = fs + 'px'; }
  });
}
// リーチの釦を出すか、牌を明るくするか。ザンで、その切り方だとふつうのリーチができない聴牌も、同じに見せる（釦の数や牌の明るさで、訳が分かってしまわないように）。断るのは、宣言を決めた時
const riKa = (v) => v.can && (v.riichi || (!rv && !!v.oonly));
function sengen(o) {
  if (!o.riichi && !(mode === 'open' && o.oonly)) { flash(o.oonly ? 'その牌では、ふつうのリーチはできません（オープンはできます）' : 'その牌では、リーチできません'); return; }
  decide(o.t + (mode === 'open' ? 2000 : 1000));
}
function tapTile(x, e) {
  if (playing || rv) return;
  if (itsu(e) - Math.max(handChangedAt, hairiAt) < 320) { if (handSig !== hairiSig || sel === x.t) return; hairiAt = itsu(e); }
  if (tileKind(x.t) === 23 && !northPlain()) {
    if (!S.manual || S.pafter || mode) { const m = S.pafter && S.players[G.human].melds.slice(-1)[0]; flash(m && m.type === 1 ? 'カンの直後は、北を抜けません。次の番に抜けます' : '北は切れません'); return; }
    if (sel === x.t) { decide(7000 + x.t); return; }
    sel = x.t;
    drawHand();
    drawActions();
    return;
  }
  if (!x.o.can) { flash(kirenai(x.t)); return; }
  if (mode) {
    if (!riKa(x.o)) { flash('その牌では、リーチできません'); return; }
    if (sel === x.t) { sengen(x.o); return; }   // 宣言牌も、ふだんの打牌と同じ：触れて選び、もう一度押すと切る
    sel = x.t; drawHand(); drawActions();
    return;
  }
  if (sel === x.t) { decide(x.t); return; }
  sel = x.t;
  drawHand();
  drawActions();
}
function describe(code, kind) {
  if (code === 9999) return 'おまかせ';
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
const kyohonSay = (kn, v) => (kn.u && v.w.text && v.sum && v.sum.kind === 'say' ? '教本の「テンパイは即リーチ」とは違う手です。' : kn.l);
function kyohonNote(code, kind) {
  if (kind !== 1 || !(code >= 0 && code < 1000) || !S.opts || S.players[G.human].riichi || (typeof ZANMODE !== 'undefined' && ZANMODE)) return null;
  const T = S.opts.tiles.filter((v) => v.can), R = T.filter((v) => v.riichi && v.shanten === 0 && !noCountAfter(v));
  const x = T.find((v) => v.t === code);
  if (!R.length || !x) return null;
  const w = Math.max(...R.map((v) => v.uke)), few = w <= 3 && !S.players.some((p, i) => i !== G.human && p.riichi);
  const go = Math.max(0, ...T.filter((v) => v.shanten === 1).map((v) => v.uke));
  if (few && go >= 38) return null;
  if (!few || go < 18) return { s: '教本と違う手です（理由は、まだ言えません）', l: '教本は「テンパイは即リーチ」で、ミオの手はそれと違います。理由は、まだ言葉にできていません。', u: true };
  return x.shanten > 0 ? { s: '教本と違う手です。待ちが少ないので、崩して広い待ちへ', l: `教本は「テンパイは即リーチ」ですが、待ちが${w}枚と少ないので、ミオはテンパイを崩して広い待ちを狙います。` }
    : { s: '教本と違う手です。待ちが少ないので、この巡は曲げない', l: `教本は「テンパイは即リーチ」ですが、待ちが${w}枚と少ないので、ミオはこの巡は曲げずに、手が替わるのを待ちます。` };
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
let toiK = '', toiAt = 0, tapD = false, tapNg = false, tapHaya = false, tapR = null, tapT = -1e9, tapO = 0, tapT0 = 0, tapX = 0, tapY = 0, tapK = '', tapIma = '';
const toiKey = () => (!S || playing || ending ? '-' : [G.sid, G.handNo, G.decs.length, S.status].join(':'));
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
  const b = e.target.closest ? e.target.closest('#hand button, #actr button') : null;
  if (!b || !S || rv || window.PSET_ONLY) return false;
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
  document.querySelectorAll('.rvexit').forEach((b) => b.remove());
  if (!S) return;
  if (rv) { if (rv.set) drawPset(); else if (rv.quiz) drawDrill(); else drawReview(); nwFit(info); infoBigSync(); return; }
  if (S.status === 0) {
    if (ending) return;
    right.appendChild(btn('結果を見る', 'pass', () => showResult()));
    if (!resMustSee()) right.appendChild(btn('次の局へ', 'call', nextHand));
    return;
  }
  if (playing) { if (S.players[G.human].riichi) left.appendChild(btn('早送り', 'ghost', () => { skip = true; })); else if (db) left.appendChild(btn('相談', 'ghost', () => flash('相談は、自分の番に送れます'))); return; }
  if (S.status === 2) {
    kikuHai(info, G.hint ? 'yoso' : ''); info.appendChild(el('p', 'ask', `${seatName(S.pfrom)}の ${tileLabel(S.ptile)}`));
    if (G.hint) info.appendChild(el('p', 'hint', `ミオなら：${S.sugPon ? 'ポン' : 'スルー'}`));
    if (ponNokoru()) right.appendChild(btn('ポン', 'call', () => decide(1)));
    else info.appendChild(el('p', 'ask', 'ポンすると切れる牌が残らないので、ポンはできません'));
    if (S.pkan) right.appendChild(btn('カン', 'call', () => decide(2)));
    right.appendChild(btn('スルー', 'pass suru', () => decide(0)));
    if (db) left.appendChild(btn('質問', 'ghost', openLiveAsk));
    return;
  }
  if (S.status === 3 || S.status === 4) { drawAsk(info, right); return; }
  if (S.status !== 1) return;
  const o = S.opts;
  if (db) left.appendChild(btn('質問', 'ghost', openLiveAsk));
  if (!o.any) {
    const to = [1, 2].map((d) => (G.human + d) % 3).filter((i) => (S.tezSel >> i) & 1 && tezPai(i) >= 0);
    info.appendChild(el('p', 'ask', to.length > 1 ? 'どちらに振るかを選んでください。切れる牌が無いので、役満を払います。' : '切れる牌がありません（全部がオープンリーチの当たり牌）。「進む」を押すと、手詰まりとして進みます。'));
    if (to.length > 1) to.forEach((i) => right.appendChild(btn(`${seatName(i)}に振る`, 'call', () => decide((i === (G.human + 1) % 3 ? 3000 : 4000) + tezPai(i)))));
    else right.appendChild(btn('進む', 'call', () => decide(9999)));
    return;
  }
  if (mode) {
    info.appendChild(el('p', 'ask', sel >= 0 ? `${tileLabel(sel)}切り${mode === 'open' ? 'オープン' : 'リーチ'}。もう一度押すと決定` : `${mode === 'open' ? 'オープン' : 'リーチ'}の宣言牌を選んでください`));
    if (G.oadv && o.openOk) info.appendChild(openLine(o.tiles.find((v) => v.t === sel) || null, mode));
    const eru = o.tiles.find((v) => v.t === sel);   // 選んである宣言牌。決める釦は初めから置き（選ぶまでは薄い）、選んだ時に「やめる」の場所を動かさない
    right.appendChild(btn(`${mode === 'open' ? 'オープン' : 'リーチ'}`, 'call', () => sengen(eru), !eru));
    right.appendChild(btn('やめる', 'pass', () => { mode = null; sel = -1; drawHand(); drawActions(); }));
    return;
  }
  if (o.tiles.some(riKa)) {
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
    info.appendChild(el('p', 'hint', `${tileLabel(x.t)}を切ると：${sh}、${ukeText(x)}${any ? `、放銃率 ${pmText(x)}` : ''}`));
  }
  if (G.hint) info.appendChild(el('p', 'hint', `ミオなら：${describe(botCode(), 1)}`));
  const kn = G.hint && kyohonNote(botCode(), 1);
  if (kn) info.appendChild(el('p', 'hint kyohon', kn.s));
}
const OPEN_LABEL = { riichi: '普通のリーチ', open: 'オープン', hold: 'どちらでも', out: '対象外' };
function openRuleKind(u, chase) { return chase ? 'out' : u <= 8 ? 'riichi' : u === 9 ? 'hold' : 'open'; }
const YAOCHU_KINDS = new Set([0, 8, 9, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]);
function kindsAfter(x) {
  const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human];
  const h = me.hand.slice(), i = h.indexOf(x.t);
  if (i >= 0) h.splice(i, 1);
  return h.map((t) => (t >= 0 && t < 108 ? tileKind(t) : -1));
}
function kokushiShAfter(x) {
  const ks = kindsAfter(x);
  if (ks.length !== 13) return 99;
  const y = ks.filter((k) => YAOCHU_KINDS.has(k)), d = new Set(y).size;
  return 13 - d - (y.length > d ? 1 : 0);
}
function kokushiAfter(x) { return kokushiShAfter(x) === 0; }
const NORTH_KIND = 23;
function northPlain() { return !!(ex.api_extra && new Int32Array(ex.memory.buffer, ex.api_extra(), 2)[1]); }
function kokuHand(x) { const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human], ks = me.hand.map((t) => (t >= 0 ? tileKind(t) : -1)); return (!northPlain() && ks.includes(NORTH_KIND)) || new Set(ks.filter((k) => YAOCHU_KINDS.has(k))).size >= KOKUSHI_FROM; }
function northKept(x) { return !northPlain() && kindsAfter(x).includes(NORTH_KIND); }
function noCountAfter(x) { return ((northPlain() ? kokuHand(x) : S.manual && (!((rv && rv.rec ? rv.rec.mn : G.handMn) & 2) || kokuHand(x))) && kokushiShAfter(x) === x.shanten) || (x.shanten === 0 && northKept(x)); }
function northDead(x) { return x.shanten === 0 && !x.waits && northKept(x); }
function pulledRon(st) {
  if (!st || st.status !== 0 || st.rtype < 2 || st.loser < 0 || !st.wins.length) return false;
  const pl = st.players[st.loser].pulled;
  return pl.length > 0 && pl[pl.length - 1] === st.wins[0].tile && tileKind(st.wins[0].tile) === NORTH_KIND;
}
// 待ち牌を、手牌と鳴いた牌で4枚とも自分で使っている形。テンパイと数えない
// エンジンの待ちの印は、手の中で4枚持つ牌では消え、鳴きと暗槓が入った牌では残る。残った印から、合わせて4枚の牌を外して見る
function usedUp(x) {
  if (x.shanten !== 0 || noCountAfter(x)) return false;
  const me = S.players.find((p) => p.hand && p.hand.includes(x.t)) || S.players[G.human], n = new Array(27).fill(0);
  kindsAfter(x).concat(...me.melds.map((m) => m.tiles.map(tileKind))).forEach((k) => { if (k >= 0 && k < 27) n[k]++; });
  for (let k = 0; k < 27; k++) if (((x.waits >>> k) & 1) && n[k] < 4) return false;
  return true;
}
function shText(x) { return northDead(x) ? '北をこの形では使えないため、ノーテン' : usedUp(x) ? '待ち牌を4枚とも自分で使っているため、ノーテン' : x.shanten === 0 ? 'テンパイ' : `${x.shanten}シャンテン`; }
function ukeText(x, short) {
  const w = x.shanten === 0 && !northDead(x) ? '待ち' : '受け入れ';
  if (noCountAfter(x)) return w === '待ち' ? (short ? '待ちは確認できません' : '待ちの枚数は確認できません') : (short ? '受け入れは確認できません' : '受け入れ枚数は確認できません');
  return short ? `${w}${x.uke}枚` : `${w} ${x.uke}枚`;
}
function openAdvice(x) {
  const nc = kokushiAfter(x) ? '国士無双' : northKept(x) ? '北を手に残す手' : '';
  if (nc) return { kind: 'out', label: OPEN_LABEL.out, fact: nc, why: 'この欄では、待ちの枚数を確かめられない', bot: '', nocount: true };
  const chase = S.players.some((p, i) => i !== G.human && p.riichi), u = x.uke, kind = openRuleKind(u, chase);
  const op = !!x.open || (!rv && !!x.oonly && !chase && u >= 9), bo = op ? 'オープン' : '普通のリーチ';   // oonly の牌はエンジンの答えが入らないので、ミオの基準（先制で9枚以上はオープン）を当てる
  if (kind === 'out') return { kind, label: OPEN_LABEL.out, fact: 'すでにリーチ者がいる', why: '決まりは、先制の時だけ', bot: `ミオの基準では、${bo}` };
  const why = kind === 'riichi' ? '8枚以下' : kind === 'open' ? '10枚以上' : 'どちらでも正解';
  const bot = kind === 'hold' || (kind === 'open') !== op ? `ミオの基準では、${bo}` : '';
  return { kind, label: OPEN_LABEL[kind], fact: `見た目${u}枚`, why, bot };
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
function openLine(x, m) {
  const cands = S.opts.tiles.filter(riKa);
  const chosen = !!(x && riKa(x));
  const rem = ex.api_remain && REMAIN_OFF !== liveKey() ? Array.from(new Int32Array(ex.memory.buffer, ex.api_remain(), 27)) : null;
  const ws = (c) => (rem && c.waits ? Math.round(waitStrength(c, rem).v * 100) : c.uke * 100);
  const tgt = chosen ? x : cands.slice().sort((a, b) => ws(b) - ws(a) || (b.ohan || 0) - (a.ohan || 0) || b.uke - a.uke)[0];
  const box = el('div', 'oadv');
  if (!tgt) return box;
  const a = openAdvice(tgt);
  const l1 = el('div', 'oa1');
  const kindOf = (v) => openAdvice(v).kind;
  l1.appendChild(el('b', a.kind === 'open' ? 'oyes' : a.kind === 'hold' ? 'ohold' : 'ono', a.label));
  l1.appendChild(el('span', 'otile', `${tileLabel(tgt.t)}切り`));
  if (!chosen && cands.some((v) => kindOf(v) !== a.kind)) l1.appendChild(el('span', 'onote', '切る牌で変わる'));
  if (m && cands.every((v) => kindOf(v) === (m === 'riichi' ? 'open' : 'riichi'))) l1.appendChild(el('span', 'owarn', m === 'riichi' ? '押したのはリーチ' : '押したのはオープン'));
  const b = el('button', 'olink', '基準');
  b.type = 'button';
  b.addEventListener('click', showOpenRules);
  l1.appendChild(b);
  box.appendChild(l1);
  const l2 = el('div', 'oa2');
  l2.appendChild(el('span', 'ofact', a.fact));
  if (a.why && a.kind !== 'out') { const w = el('span', 'owhy'); w.appendChild(phr(autoPhr(`（${a.why}）`))); l2.appendChild(w); }
  else if (a.why) { l2.appendChild(el('span', 'oarrow', '→')); const w = el('span', 'owhy'); w.appendChild(phr(autoPhr(a.why))); l2.appendChild(w); }
  box.appendChild(l2);
  if (a.bot) box.appendChild(el('div', 'oa3', a.bot));
  const wl = a.nocount ? null : waitStrengthLine(tgt, cands, rem);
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
function waitStrengthLine(tgt, cands, rem) {
  if (!rem || !tgt || !tgt.waits) return null;
  const me = waitStrength(tgt, rem);
  const d = el('div', 'oa5', `待ちの強さ（補正前） ${me.v.toFixed(1)}枚（${me.parts.join('・')}）`);
  let best = null, bv = -1;
  cands.forEach((c) => { const w = waitStrength(c, rem).v; if (w > bv + 1e-9) { bv = w; best = c; } });
  if (best && best !== tgt && bv > me.v + 0.05) d.appendChild(el('span', 'onote', ` → この数え方で最大は${tileLabel(best.t)}切り ${bv.toFixed(1)}枚`));
  return d;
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
  const list = (title, items) => { box.appendChild(el('h3', '', title)); const ul = el('ul', ''); items.forEach((t) => ul.appendChild(el('li', '', t))); box.appendChild(ul); };
  list('使える場面', ['先制リーチの時だけ。追っかけリーチは、この決まりの対象外です。',
    'リーチするかどうか、どの牌を切るかは、この決まりでは決めません。決めた後の、普通のリーチかオープンかの2択だけです。',
    'ザンのフリテンは、オープンリーチしかできません。この案内は、フリテンかどうかを見ずに出します。',
    '研究で指定した打ち方を相手にした計算で確かめた決まりです（月待の相手とは版が違います）。人が相手の時にも成り立つかは、まだ確認できていません。']);
  list('9枚をどちらでも正解にする理由', ['枚数だけの決まりを比べると、上位の2つは「9枚以上で開ける」と「10枚以上で開ける」でした。この2つで答えが分かれるのが9枚です。',
    'どちらの期待値が高いかは、研究では決まっていません（配牌と山を替えて計算し直すと首位が入れ替わり、調べた卓によって、有利なほうが逆になりました）。']);
  list('ミオの基準との違い', ['相手と、ヒントの手は、この決まりではなく、ミオの基準で打ちます。ミオの基準は、先制でリーチする場合、9枚以上はオープンにし、7〜8枚でも、親か子か・翻数・山の残り・本場の条件を選んでオープンにします。',
    '判定の欄に「ミオの基準では…」と出るのは、決まりとミオの基準が違う時（と、9枚・追っかけの時）です。国士無双のテンパイと、切った後の手牌に北が残る手は「対象外」と出し、ミオの基準も出しません。',
    '決まりどおりに打つと、振り返りで「ミオと違う選択」に数えられる事があります。',
    'ミオの基準は、人が覚える決まりとしては確かめていません。']);
  box.appendChild(el('p', 'small', '出典：教材の単元1「先制リーチをオープンにするか」。'));
  return box;
}
function showOpenRules(src) {
  const sh = $('sheet'), body = $('sheetbody'), foot = $('sheetfoot');
  sh.classList.remove('res', 'two');
  body.replaceChildren(openRulesEl());
  if (foot) foot.replaceChildren(btn('閉じる', 'call', closeSheet));
  sh.classList.add('on');
  sh.scrollTop = 0;
}
function handTiles(i, size) {
  const p = S.players[i], g = el('div', 'resulthand');
  p.hand.slice().sort((x, y) => x - y).forEach((t) => g.appendChild(tileEl(t, size)));
  p.melds.forEach((m) => g.appendChild(meldEl(m, 'xs', i)));
  if (p.pulled.length) g.appendChild(tilesRow(sortPulled(p.pulled), 'xs', '抜き牌'));
  return g;
}
let declSkip = false, declSeq = 0, declShownFor = -1;
const times = (name, n) => (n > 1 ? `${name}×${n}` : name);
const B = (text) => ({ b: text });
const DIM = (text) => ({ dim: text });
const BLIST = (names) => names.flatMap((nm, i) => (i ? ['、', B(nm)] : [B(nm)]));
function putParts(ct, parts) {
  parts.forEach((x) => {
    if (x === null || x === undefined || x === '') return;
    if (typeof x === 'string') { if (JT_JA.test(x)) ct.classList.add('jt'); ct.appendChild(jpText(x)); }
    else if (x.nodeType) ct.appendChild(x);
    else if (x.b !== undefined) ct.appendChild(el('b', '', x.b));
    else if (x.dim !== undefined) ct.appendChild(el('span', 'dim', x.dim));
  });
}
const NB = (...parts) => { const e = el('span', 'nb'); putParts(e, parts); return e; };
function winTiles(w) {
  const p = S.players[w.who], ts = p.hand.slice();
  if (!w.tsumo && w.tile >= 0) ts.push(w.tile);
  p.melds.forEach((m) => m.tiles.forEach((t) => ts.push(t)));
  return ts;
}
function colorFives(w) {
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
function yakuhaiNames(w, han) {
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
  const special = !!(d.rights & 256);
  const yakuman = d.yakuHan.some((x) => x.y >= 29);
  const oru = d.from < 0;
  const steps = [];
  const add = (ph, no, label, parts, on, extra) => steps.push(Object.assign({ ph, no, label, parts, on }, extra || {}));
  const pre = [], post = [];
  d.omote.forEach((x) => { if (x.n) pre.push(times(x.k === 23 ? 'ドラの北' : KIND_SHORT[x.k], x.n)); });
  colorFives(w).forEach((nm) => pre.push(nm));
  if (d.norths) pre.push(times('北', d.norths));
  if (d.north4) pre.push('4北（＋4）');
  const isAki = (t) => tileKind(t) === 29;
  const akiPre = Math.min(2, S.players[who].pulled.filter(isAki).length + S.dora.filter(isAki).length);
  const akiHanPre = (akiPre >= 1 ? d.g5p + d.g5s : 0) + (akiPre >= 2 ? d.b5 + d.norths : 0);
  if (akiHanPre) pre.push(times('秋', akiHanPre));
  d.ura.forEach((x) => { if (x.n) post.push(times(KIND_SHORT[x.k], x.n)); });
  const akiHanPost = d.aki1 + d.aki2 - akiHanPre;
  if (akiHanPost > 0) post.push(times('秋', akiHanPost));
  const hanPre = d.han0 - d.ura.reduce((x, y) => x + y.n, 0) - Math.max(0, akiHanPost);
  const yk = d.yakuHan.map((x) => (x.y === 8 ? yakuhaiNames(w, x.han) : x.han > 1 ? `${YAKU_JA[x.y]}（${x.han}）` : YAKU_JA[x.y]));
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
  const natsuWord = d.natsu >= 2 ? '夏夏' : '夏';
  let p3;
  if (special || yakuman || w.riinomi || d.rank0 >= 1) {
    const base = special || w.riinomi ? '役満' : yakuman && d.mult > 1 ? kasaneYm(d.mult) : RANK_JA[d.rank0];
    if (d.natsu > 0 && w.rank > d.rank0) p3 = [`${oya}${base}は、${natsuWord}で `, B(RANK_JA[w.rank]), ' なので、', NB(B(pts), ' です')];
    else p3 = [DIM(d.natsu > 0 ? `（${natsuWord}の効果なし）` : '（夏なし）'), `${oya}${base}、`, NB(B(pts), ' です')];
  } else {
    const lead = d.natsu > 0 ? [`${natsuWord}で `, B(`${w.han}ハン`), '。'] : [DIM('（夏なし）')];
    if (w.rank >= 1) p3 = lead.concat([w.han >= 5 ? oya : `${oya}${w.fu}符${w.han}ハンは `, B(RANK_JA[w.rank]), '、', NB(B(pts), ' です')]);
    else p3 = lead.concat([`${oya}${w.fu}符${w.han}ハンは、`, NB(B(pts), ' です')]);
  }
  add(1, 3, '夏', p3, true);
  const payList = (col, unit) => BLIST([0, 1, 2].filter((o) => o !== who && d.paid[o][col] > 0).sort((x, y) => (y === d.from) - (x === d.from))
    .map((o) => `${seatName(o)} −${d.paid[o][col]}${unit}`));
  let p4 = [];
  if (d.honba > 0) p4.push(oru ? `${d.honba}本場で＋${d.honba}点ずつ。` : `${d.honba}本場で＋${2 * d.honba}点。`);
  const basePay = payList(0, '点');
  p4 = p4.concat(basePay.length ? basePay : [B('支払いなし')]);
  if (d.kyotaku > 0) p4.push(' ', NB(`供託 ${d.kyotaku}点も受け取る`));
  add(1, 4, '打点の\n支払い', p4, true);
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
    if (d.flips.length >= 10 && d.flips[d.flips.length - 1].n > 0) p9.push('…（まだ続く） ');
    if (d.fuyuHits > 0) p9.push(`当たり ${d.fuyuHits}枚${w.menzen ? ' ×2（門前）' : ''} ＝ `);
    p9.push(B(`${d.fuyuChips}枚`));
  }
  add(2, 9, '冬', p9, d.fuyu > 0);
  if (d.kMain > 0) add(2, '', '懸賞', [`${d.honba}本場：`, B(oru ? `${d.kMain}枚オール` : `放銃者 ${d.kMain}枚、もう1人 ${d.kSide}枚`)], true);
  const chipsPay = payList(1, '枚');
  add(2, 10, '祝儀の\n支払い', chipsPay.length ? chipsPay : [DIM('なし')], chipsPay.length > 0);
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
function fiveCounts(w) {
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
function hanInfo(w) {
  const d = w.det, who = w.who;
  const special = !!(d.rights & 256);
  const yakuman = d.yakuHan.some((x) => x.y >= 29);
  const oru = d.from < 0;
  const pre = [], post = [];
  let natsu = null;
  const natsuWord = d.natsu >= 2 ? '夏夏' : '夏';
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
      if (d.norths) pre.push({ name: '抜きドラ（北）', han: d.norths, pai: ['nuki', 23] });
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
function payNames(w, col, unit) {
  const d = w.det;
  return [0, 1, 2].filter((o) => o !== w.who && d.paid[o][col] > 0).sort((x, y) => (y === d.from) - (x === d.from))
    .map((o) => `${seatName(o)} −${d.paid[o][col]}${unit}`);
}
let resStep = 0;
function rw(e, s, ms) { e.classList.add('rw'); e.dataset.s = String(s); e.dataset.ms = String(ms || 260); return e; }
function yakuLi(r) {
  const li = el('li', (r.dim ? 'dim' : '') + (r.hot ? ' hot' : ''));
  li.appendChild(el('span', 'nm')).appendChild(el('span', 'nw', String(r.name)));
  const v = el('span', 'hn');
  if (r.han !== undefined) { v.appendChild(el('b', '', String(r.han))); v.appendChild(jtNode('翻')); }
  else v.appendChild(el('i', '', r.val));
  li.appendChild(v);
  return li;
}
function resCard(cap, cls) {
  const c = el('div', 'rcard' + (cls ? ' ' + cls : ''));
  c.appendChild(el('div', 'rcap', cap));
  return c;
}
function resWin(w) {
  const d = w.det, p = S.players[w.who], sec = el('section', 'rwin');
  if (S.wins.length > 1) {
    const k = S.wins.indexOf(w), nx = S.wins[k + 1], hd = el('h3', 'rwho2');
    hd.appendChild(el('span', 'rwt', `ダブロン ${k + 1}人め　${seatName(w.who)}の和了`));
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
  const mid = el('div', 'rmid');
  const ar = rel(w.who);
  if (ar && w.who !== S.tezWho) {
    mid.classList.add('art');
    mid.style.setProperty('--c', CHARS[ar].color);
    const a = el('div', 'rart');
    const gim = charaImg(CHARS[ar], 'good');
    if (gim) a.style.setProperty('--ar', (gim.w / gim.h).toFixed(4));
    a.innerHTML = charaSvg(ar, false, 'good');
    if ((charaImg(CHARS[ar], 'good') || {}).cut) a.classList.add('fade');
    mid.appendChild(a);
  }
  const hi = hanInfo(w);
  if (isLand() && mid.classList.contains('art')) sec.appendChild(mid);
  resWinW(w, hi, sec);
  if (!isLand() && mid.classList.contains('art')) sec.appendChild(mid);
  return sec;
}
function jaHai(s) { return String(s).replace(/([1-9])([psm])/g, (m, n, k) => (k === 'm' ? '一二三四五六七八九'[n - 1] + '萬' : n + (k === 'p' ? '筒' : '索'))); }
function rowPai(w, r) {
  if (!r.pai) return null;
  const p = S.players[w.who], all = winTiles(w).concat(p.pulled), of = (k) => all.filter((t) => tileKind(t) === k), [f, k] = r.pai;
  if (f === 'dora' || f === 'ura') return { lab: f === 'ura' ? '裏ドラ' : 'ドラ', ts: k.map((x) => [0, 1, 2, 3].map((c) => x * 4 + c).find((t) => tileName(t) !== 'pocchi')) };
  if (f === 'iro') return { lab: r.name[0], ts: of(k).filter((t) => (t & 3) === (r.name[0] === '金' ? 2 : 3)) };
  if (f === 'nuki') return { lab: '抜きドラ', ts: p.pulled.filter((t) => tileKind(t) === 23).sort((a, b) => a - b).slice(0, 1) };
  if (f === 'yon') return { lab: '', ts: p.pulled.filter((t) => tileKind(t) === 23).slice(0, 1), tail: '4枚' };
  if (f === 'hana') return { lab: r.name.includes('裏') ? '裏' : '', ts: (r.name.includes('裏') ? S.ura : p.pulled.concat(S.dora, w.riichi ? S.ura : [])).filter((t) => tileKind(t) === k).slice(0, 2) };
  return null;
}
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
function paiHtml(q, cls) {
  const h = el('span', 'ph ' + (cls || '')), g = new Map(); q.ts.forEach((t) => { const k = tileName(t), a = g.get(k); if (a) a.n++; else g.set(k, { t, n: 1 }); });
  g.forEach(({ t, n }) => { h.append(tileEl(t, 'yp')); if (n > 1) h.append(el('b', 'pn', '×' + n)); }); return h;
}
function iroPai(w) {
  const d = w.det, col = (t) => { const k = tileKind(t), c = t & 3; return k === 4 || k === 13 ? (c === 2 ? 2 : c === 3 ? 3 : 0) : k === 23 ? (c < 2 ? 1 : c) : k === 28 && c === 3 ? 3 : 0; };
  const ts = winTiles(w).concat(S.players[w.who].pulled).filter(col), n = [0, d.red, d.gold, d.purple];
  return [1, 2, 3].every((c) => ts.filter((t) => col(t) === c).length === n[c]) ? ts.sort((a, b) => col(b) - col(a) || a - b) : null;
}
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
function yomiage(w, hi) {
  const d = w.det, oru = d.from < 0, special = !!(d.rights & 256), yakuman = d.yakuHan.some((x) => x.y >= 29);
  const nm = (k) => (k === 23 ? '北' : jaHai(KIND_SHORT[k])), many = (x, n) => Array(n).fill(x), sum = (a) => a.reduce((x, y) => x + y, 0);
  const pay = [0, 1, 2].filter((o) => o !== w.who).sort((a, b) => (b === d.from) - (a === d.from)).map((o) => d.paid[o]), o = {};
  const matome = (a) => { const m = new Map(); a.flatMap((x) => x.split('、')).forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m].map(([x, n]) => (n > 1 ? `${x}×${n}` : x)).join('、'); };
  const tasu = (a) => { let t = 0; return a.map(([x, n], i) => { t += n; return i ? `${x}${n}で${t}` : `${x}で${n}`; }).join('、'); };
  const names = RIGHT_JA.filter(([b]) => d.rights & b).map(([b, x]) => (b === 256 ? (S.nagashi ? '流し役満' : '手詰まり放銃') : x)).join('・');
  if (special) {
    const b = pay[0][0] - (oru ? 1 : 2) * d.honba, s = pay[0][1] - d.kMain, s2 = oru ? 0 : pay[1][1] - d.kSide; o.ten = { v: b, side: oru ? 0 : pay[1][0], a: `${names}${S.nagashi ? '' : 'で役満払い'}なので、${b}枚から` };
    if (s || s2) o.shugi = { v: s, side: s2, items: [['祝儀', s]], a: `祝儀は${s}枚` + (s2 ? `、脇は${s2}枚` : '') };
  } else {
    const yk = d.yakuHan.map((x) => (x.y === 8 ? yakuhaiNames(w, x.han) : x.y === 9 ? (w.tsumo ? '海底' : '河底') : YAKU_JA[x.y]));
    const base = yakuman && d.mult > 1 ? kasaneYm(d.mult) : w.riinomi ? '役満' : RANK_JA[d.rank0], pts = `${w.chips}枚から`, up = d.natsu > 0 && w.rank > d.rank0 && (yakuman || d.rank0 >= 1);
    const fin = d.rank0 >= 1 || yakuman || w.riinomi ? base + (up ? `。夏で${RANK_JA[w.rank]}` : '') + 'なので、' + pts
      : (d.natsu ? `夏で${w.han}ハン。` : '') + (w.rank < 1 || w.han < 5 ? `${w.fu}符${w.han}ハンは` : '') + (w.rank ? RANK_JA[w.rank] + 'なので、' : '') + pts;
    const aki = (hi.post.find((r) => r.name === '秋（裏）') || { han: 0 }).han, ura = yakuman ? [] : [].concat(...d.ura.map((x) => many(nm(x.k), x.n)), Array(aki).fill('秋'));
    o.ten = { v: w.chips, side: 0 };
    if (w.riinomi) { o.ten.a = 'リーチのみの1ハンから'; o.ten.b = `裏なし。リーのみで${fin}`; }
    else if (yakuman) { o.ten.a = yk.join('、') + (w.riichi ? 'で役満から' : `で${fin}`); if (w.riichi) o.ten.b = (w.ura ? `裏は祝儀に${w.ura}枚。` : '裏なし。') + fin; }
    else {
      const akiPre = d.aki1 + d.aki2 - aki, a = [...yk, ...[].concat(...d.omote.map((x) => many(nm(x.k), x.n))), ...many('5筒', d.g5p), ...many('5索', d.g5s), ...(d.north4 ? [`4北で${d.norths + d.north4}つ`] : many('北', d.norths)), ...Array(akiPre).fill('秋')];
      const han = matome(a) + `の${d.han0 - sum(d.ura.map((x) => x.n)) - aki}ハン`;
      if (w.riichi) { o.ten.a = han + 'から'; o.ten.b = (ura.length ? matome(ura) + `の${d.han0}ハン` + (d.rank0 ? 'で' : '。') : d.rank0 ? `裏なし、${d.han0}ハンで` : '裏なし。') + fin; } else o.ten.a = han + (d.rank0 ? 'で' : '。') + fin;
    }
    const it = [['色牌', d.iro], ['一発', w.ippatsu ? 1 : 0], ['裏', w.ura], ['白ぽっち', w.almighty ? 1 : 0], ['三倍満', d.sanbai], ['役満', d.rankShugi], ['春', d.haru], [d.fuyu >= 2 ? 'チューリップ' : 'アリス', d.fuyuChips]].filter((x) => x[1]);
    if (it.length) { const side = oru ? 0 : d.sanbai + d.haru; o.shugi = { v: sum(it.map((x) => x[1])), side, items: it, nani: [d.sanbai ? '三倍満' : '', d.haru ? '春' : ''].filter(Boolean).join('・'), a: (it.length > 1 ? tasu(it) + '。' : it[0][0] + 'で、') + `祝儀は${sum(it.map((x) => x[1]))}枚` + (side ? `、脇は${side}枚` : '') }; }
  }
  const hk = [[`${d.honba}本場`, oru ? d.honba : 2 * d.honba], ['懸賞', d.kMain]].filter((x) => x[1]);
  if (hk.length) { const side = oru ? 0 : d.kSide, t = sum(hk.map((x) => x[1])); o.honba = { name: hk.map((x) => x[0].replace(/^\d+/, '')).join('・'), v: t, side, items: hk, a: hk.map(([x, n]) => (x === '懸賞' ? `懸賞は${n}枚` : `${x}で${n}枚`)).join('。') + (side ? `、脇は${side}枚` : '') }; }
  if (d.rights) {
    const pull = S.players[w.who].pulled, n = d.rolls.filter(([x, y]) => x !== y).length, on = RIGHT_JA.filter(([b]) => d.rights & b).map(([b]) => b), ts = { 1: pull.filter((t) => t >= 108), 2: pull.filter((t) => t >= 108), 4: pull.filter((t) => tileKind(t) === 23), 8: w.almighty ? [w.tile] : [], 64: [18, 19, 54, 55], 128: [19, 55, 95, 111] };
    const yobi = { 1: '4華', 2: '8華', 64: '金ロケ', 128: '全ロケ', 256: names }, nm2 = (b) => yobi[b] || RIGHT_JA.find((x) => x[0] === b)[1];
    o.sai = { v: d.dice, side: oru ? 0 : d.dice, items: on.map((b) => [nm2(b), (ts[b] || []).slice().sort((x, y) => x - y)]),
      a: on.map(nm2).join('と') + (n > 1 ? `でサイコロ${n}回。` : 'でサイコロ。') + d.rolls.map(([x, y]) => (x === 1 && y === 1 ? 'ピンゾロで20' : `${x}と${y}で${x + y}`) + (x === y ? '、もう1回' : '')).join('、') + (d.rolls.length > 1 ? `。合わせて${d.dice}枚` : '枚') + (oru ? '' : '、脇も同じ') };
  }
  const all = pay.map((p) => sum(p)); o.goukei = { v: all[0], side: oru ? 0 : all[1] };
  return o;
}
function resWinW(w, hi, sec) {
  const d = w.det, c = winCalc(w), y = yomiage(w, hi), sp = (cls, t) => el('span', cls, t === undefined ? '' : String(t));
  sec.classList.add('w3s');
  const fuyu = (n) => n === 'アリス' || n === 'チューリップ', fz = d.flips.length && G.decl && fyShown !== fyKagi() ? fyBa(w) : null;
  if (fz) sec.append(fz);
  const dan = (cls, k, q, u, side) => {
    const z = el('div', 'fz ' + cls), h = el('div', 'fh'), v = sp('v', q ? q.v : 'なし'); if (q) v.append(el('i', '', u));
    h.append(sp('k', k)); if (side) h.append(sp('sd', side)); h.append(v); z.append(h); return z;
  };
  const mida = (t, ck) => t.querySelector('.k').after(ck);
  const yo = (t) => { const p = el('div', 'yo'); `「${t}」`.match(/[^、。]+[、。]?/g).forEach((x) => p.append(sp('nw', x), document.createElement('wbr'))); return p; };
  const chip = (a, n) => { const e = sp('ck1'); e.append(...a, el('b', '', String(n))); return e; }, chips = (a) => { const g = el('div', 'ck'); g.append(...a); return g; };
  const row = (r) => { const q = rowPai(w, r), v = r.han !== undefined ? r.han : r.val; return q && q.ts.length ? chip([...(q.lab ? [q.lab] : []), paiHtml(q), ...(q.tail ? [q.tail] : [])], v) : chip([jaHai(r.name)], v); };
  const waki = (q) => (c.ron && q.side ? `脇 ${q.side}枚` : '');
  const L = el('div', 'wyk'), t1 = dan('ten', '① 打点', y.ten, '枚', waki(y.ten)), post = doraMatome(hi.post).filter((r) => !r.dim && !(w.riinomi && r.hot));
  const g1 = el('div', 'gr'); g1.append(yo(y.ten.a), chips(doraMatome(hi.pre).map(row))); t1.append(rw(g1, ++resStep, 900));
  const g2 = el('div', 'gr'); if (y.ten.b) g2.append(el('div', 'ura', '裏をめくって'), yo(y.ten.b));
  if (post.length || hi.natsu) g2.append(chips([...post, ...(hi.natsu ? [hi.natsu] : [])].map(row)));
  if (g2.childElementCount) { rw(g2, ++resStep, 900); if (y.ten.b) g2.dataset.ura = '1'; t1.append(g2); }
  L.append(t1);
  const R = el('div', 'wrt'), t2 = dan('shu', '② 祝儀', y.shugi, '枚', y.shugi && waki(y.shugi) ? `${waki(y.shugi)}（${y.shugi.nani || '祝儀'}）` : '');
  if (y.shugi) t2.append(yo(y.shugi.a), chips(y.shugi.items.map(([n, v]) => {
    const a = [n];
    if (n === '色牌') { const ts = iroPai(w), iro = [d.red ? '赤' + d.red : '', d.gold ? '金' + d.gold : '', d.purple ? '紫' + d.purple : ''].filter(Boolean).join(' '); if (ts && ts.length) { const h = paiHtml({ ts }, 'hitotsuzutsu'); h.setAttribute('aria-label', iro); a.push(h); } else a.push(iro); }
    if (n === 'アリス' || n === 'チューリップ') a[0] = `${n} ${d.fuyuHits} HIT` + (w.menzen ? '（門前×2）' : '') + (fyKansou(d) ? '完走' : '');
    const e = chip(a, v); if (n === 'アリス' || n === 'チューリップ') e.append(fyBtn(w)); return e;
  })));
  if (d.fuyuChips) { t2.append(fyUchi(w)); const b = fyBtn(w); b.classList.add('mi'); t2.querySelector('.k').after(b); } else if (d.fuyu && !d.flips.length) t2.append(el('div', 'fynasi', `${fyNa(d)}：めくれる牌がありません`));
  if (fz && y.shugi) {
    const saki = ++resStep, ushiro = ++resStep, it = y.shugi.items.filter(([n]) => !fuyu(n)).length, nw = [...t2.querySelectorAll('.yo .nw')]; fz.dataset.s = String(ushiro);
    nw.forEach((e, i) => rw(e, i < it ? saki : ushiro, 700)); t2.querySelectorAll('.fh .v, .fh .sd, .fybtn.mi, .fyu').forEach((e) => rw(e, ushiro, 700)); [...t2.querySelectorAll('.ck > .ck1')].forEach((e, i) => rw(e, i < it ? saki : ushiro, 700)); rw(t2.querySelector('.k'), saki, 700); R.append(t2);
  } else if (fz) { const saki = ++resStep; fz.dataset.s = String(++resStep); rw(t2.querySelector('.k'), saki, 300); rw(t2.querySelector('.v'), resStep, 700); R.append(t2); } else R.append(rw(t2, ++resStep, 700));
  if (y.honba) {
    const t = el('div', 'fz hon'); y.honba.items.forEach(([n, v]) => { const h = el('div', 'fh'), x = sp('v', v), k = n === '懸賞'; x.append(el('i', '', '枚')); h.append(sp('k', k ? n : '本場'), sp('sd', k ? waki(y.honba) : c.ron ? '放銃者だけ' : ''), x); t.append(h); });
    t.append(yo(y.honba.a)); R.append(rw(t, ++resStep, 600));
  }
  if (y.sai) { const t = dan('sai', '③ サイコロ', y.sai, '枚', waki(y.sai)); t.append(yo(y.sai.a)); mida(t, chips(y.sai.items.map(([n, ts]) => { const e = sp('ck1', n); if (ts.length) { const h = sp('ph'); ts.forEach((x) => h.append(tileEl(x, 'yp'))); e.append(h); } return e; }))); R.append(rw(t, ++resStep, 900)); }
  const tot = el('div', 'wtot'), big = el('div', 'wbig'), ps = el('div', 'wps');
  const gk = y.goukei, mai = (n) => sp('num', n); const gyo = (...a) => { const e = sp('nw', ''); e.append(...a); return e; }; big.append(...(gk.side ? [gyo('「放銃者から', mai(gk.v), '枚、'), gyo('脇から', mai(gk.side), '枚です」')] : [gyo('「', mai(gk.v), c.ron ? '枚です」' : '枚オールです」')])); if (gk.side) big.classList.add('naga2');
  c.pay.filter((p) => p.v || !c.ron).forEach((p) => {
    const q = sp('wp'); q.append(sp('n', seatName(p.o)), sp('x', p.v + '枚')); ps.append(q);
  });
  ps.append(sp('kei', `受け取り ${c.total}枚`)); if (c.kyo) ps.append(sp('kei kyo', `供託 ${c.kyo}枚`));
  tot.append(big, ps); sec.append(L, R, rw(tot, ++resStep, 900));
  const ex = [['和了', c.total], ['供託', c.kyo], ['リーチ棒', c.stick], ['途中の春', c.haru], ['相手への支払い', -c.out]].filter((x) => x[1]);
  if (ex.length > 1) { const p = el('div', 'wzo'); p.append(sp('nw', `局の増減 ${signed(c.delta)}枚`)); ex.forEach(([n, v], i) => p.append(sp('nw', (i ? (v < 0 ? '−' : '＋') : '＝') + n + Math.abs(v)))); sec.append(rw(p, resStep, 900)); }
}
function fitWin() {
  const sh = $('sheet'), s = sh && sh.querySelector('.w3s'); if (!s) return;
  document.documentElement.classList.toggle('hoso', isLand() && vW() <= 740);
  const h = s.querySelector('.rhand'), L = s.querySelector('.wyk'), R = s.querySelector('.wrt'), nx = sh.querySelector('.rnext'), tot = s.querySelector('.wtot'), zo = s.querySelector('.wzo'); if (!h || !nx || !h.offsetWidth) return;
  const w0 = 20; h.style.setProperty('--rsw', w0 + 'px');
  const cs = getComputedStyle(h), wide = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), used = () => { const a = h.firstElementChild, b = h.lastElementChild; return b.offsetLeft + b.offsetWidth - a.offsetLeft; };
  const u0 = used(); h.style.setProperty('--rsw', w0 * 2 + 'px'); const per = (used() - u0) / w0; h.style.setProperty('--rsw', Math.min(64, Math.floor((w0 + (wide - u0) / per) * 4) / 4) + 'px');
  const Q = vRect, yoko = isLand(), fz = [...R.querySelectorAll('.fz')], base = Q(nx);
  if (yoko) { const x0 = Q(R).left - Q(tot.offsetParent).left, w = base.left - 8 - Q(R).left; tot.style.left = x0 + 'px'; tot.style.width = w + 'px'; if (zo) { zo.style.left = x0 + 'px'; zo.style.width = Q(R).width + 'px'; } }
  const bottom = Q(sh).bottom - (parseFloat(getComputedStyle(sh.querySelector('.inner')).paddingBottom) || 0);
  fz.filter((e) => !e.classList.contains('hon')).forEach((e) => { const f = e.firstElementChild, k = e.querySelector('.ck'), v = f.lastElementChild; if (k && k.parentElement === f && (k.scrollWidth > k.clientWidth + .5 || Q(v).right > Q(f).right + .5)) f.after(k); });
  const tsume = (box, over) => {
    box.classList.remove('ts2', 'ts3', 'ts4', 'naga', 'nofy'); box.style.maxHeight = ''; box.style.removeProperty('--fy'); let n = 0;
    const ji = (k) => () => box.style.setProperty('--fy', k + 'px');
    const c = box === R && yoko && box.querySelector('.shu > .ck'), up = () => { if (!c) return; const f = c.parentElement.firstElementChild; f.firstElementChild.after(c); if (c.scrollWidth > c.clientWidth + .5) { const u = f.parentElement.querySelector('.fyu'); if (u) u.before(c); else f.parentElement.append(c); } };
    for (const f of [up, () => box.classList.add('ts2'), ...[14.5, 14, 13.5, 13, 12.5].map(ji), ...(box.querySelector('.fyu') ? [() => { box.classList.add('nofy'); ji(14)(); }, ...[13.5, 13, 12.5].map(ji)] : []), () => { box.classList.add('ts3'); ji(14)(); }, ...[13.5, 13, 12.5].map(ji), () => { box.classList.add('ts4'); ji(13)(); }, ...[12.5, 12, 11.5, 11].map(ji)]) { if (!over()) return n; f(); n++; }
    return over() ? 99 : n;
  };
  let a = 0, b = 0;
  if (yoko) {
    const lim = base.top - 5, last = fz[fz.length - 1];
    a = tsume(L, () => Q(L.firstElementChild).bottom > bottom + .5); b = tsume(R, () => Q(last).bottom > lim + .5);
    if (a === 99) { L.style.maxHeight = bottom - Q(L).top + 'px'; L.classList.add('naga'); }
    if (b === 99) { R.style.maxHeight = lim - Q(R).top + 'px'; R.classList.add('naga'); }
  } else { [L, R].forEach((x) => tsume(x, () => false)); const m = s.querySelector('.rmid.art'); if (m) { m.style.height = '0px'; const z = Q($('sheetfoot')).top - Q(s).bottom - 6; m.style.height = z > 150 ? Math.min(z, 330) + 'px' : ''; m.hidden = z <= 150; } }
  const big = tot.querySelector('.wbig'), ps = tot.querySelector('.wps'), deru = (e) => Q(e.lastElementChild).right > Q(tot).right - 7;
  tot.classList.remove('nidan', 'semai', 'chii'); big.style.fontSize = ''; if (deru(big)) tot.classList.add('nidan'); else if (deru(ps)) tot.classList.add('semai');
  if (tot.classList.contains('nidan')) for (let k = 12.5; k > 9 && [...big.children].some((e) => Q(e).right > Q(tot).right - 6); k -= .5) { tot.classList.add('chii'); big.style.fontSize = k + 'px'; }
  const hf = R.querySelectorAll('.hon > .fh'); if (hf.length === 2) { const g = hf[0].parentElement; g.classList.remove('tsumaru'); const [p, q] = [hf[0].lastElementChild, hf[1].lastElementChild].map(Q); if (Math.abs(p.top - q.top) < 5 && (p.right > Q(hf[1].firstElementChild).left - 3 || q.right > Q(g).right - 5)) g.classList.add('tsumaru'); }
  if (zo) for (let k = 11; k > 7 && yoko && zo.scrollWidth > zo.clientWidth; k -= .5) zo.style.fontSize = k - .5 + 'px';
  s.dataset.fit = [a, b, h.style.getPropertyValue('--rsw')].join(' ');
  fyFit(s); fyOku();
}
function oru2(d) { return d.from < 0 ? `${d.kMain}枚オール` : `${d.kMain}枚／${d.kSide}枚`; }
function resTop(w1) {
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
function resSum() {
  const sum = el('div', 'rsum');
  [G.human, (G.human + 1) % 3, (G.human + 2) % 3].forEach((i) => {
    const r = rel(i), c = el('div', 'rp' + (S.wins.some((w) => w.who === i) ? ' win' : ''));
    const nm = el('div', 'nm');
    if (r) { const f = el('span', 'fc mini'); f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, seatMood(i)); nm.appendChild(f); }
    nm.appendChild(jpSpan(seatName(i)));
    c.appendChild(nm);
    c.appendChild(el('div', 'v' + (S.delta[i] > 0 ? ' pos' : S.delta[i] < 0 ? ' neg' : ''), signed(S.delta[i]) + '枚'));
    sum.appendChild(c);
  });
  return sum;
}
function resMore() {
  const box = el('div', 'rafter');
  const order = [G.human, (G.human + 1) % 3, (G.human + 2) % 3];
  const det = el('details', 'rmore');
  det.appendChild(el('summary', '', '収支の内訳'));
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
  if (others.length) {
    const d2 = el('details', 'rmore');
    d2.appendChild(el('summary', '', S.wins.length ? 'ほかの人の手牌' : '全員の手牌'));
    others.forEach((i) => { d2.appendChild(el('p', 'who', seatName(i))); d2.appendChild(handTiles(i, 'xs')); });
    box.appendChild(d2);
  }
  if (dbState === 'none' || dbState === 'err') {
    const w = el('p', 'rwarn', syncText() + '。「成績」から記録をコピーして、Claude に貼ると渡せます。');
    kanaNw(w);
    box.appendChild(w);
  }
  return box;
}
function fuyuWake(w) {
  const d = w.det, p = S.players[w.who], te = winTiles(w).concat(p.pulled), hana = p.pulled.concat(S.dora, w.riichi ? S.ura : []).filter((t) => tileKind(t) >= 27);
  const jun = (k) => { const [a, n] = k < 9 ? [0, 9] : k < 18 ? [9, 9] : k < 20 ? [18, 2] : k < 24 ? [20, 4] : [24, 3]; return [...new Set([k, a + (k - a + n - 1) % n, a + (k - a + 1) % n])]; };
  return d.flips.map(({ t, n, retsu, dan }) => ({ retsu, dan, ...nani(t, n) }));
  function nani(t, n) {
    const k = tileKind(t); if (k >= 27) return { t, n, hana: true, why: '華牌', ks: [[k, hana.length]] };
    const ks = (d.fuyu >= 2 ? jun(k) : [k]).map((x) => [x, te.filter((y) => tileKind(y) === x).length]).filter((x) => x[1]);
    return { t, n, why: !ks.length ? '外れ' : ks[0][0] !== k ? '上下' : ks.length > 1 ? '同じ牌と上下' : '同じ牌', ks };
  }
}
const fyRei = (k) => (k >= 27 ? 108 + (k - 27) * 2 : [0, 1, 2, 3].map((c) => k * 4 + c).find((t) => tileName(t) !== 'pocchi'));
function fyAtari(x) {
  const h = el('span', 'ph'); if (x.hana) { h.append(el('span', 'fyh', '華牌ぜんぶ'), el('b', 'pn', '×' + x.n)); return h; }
  x.ks.forEach(([k, n]) => h.append(tileEl(fyRei(k), 'yp'), el('b', 'pn', '×' + n))); return h;
}
const fyNa = (d) => (d.fuyu >= 2 ? 'チューリップ' : 'アリス');
const fySaki = (d) => d.fuyuHits - d.flips.reduce((a, x) => a + x.n, 0);
function fyBa(w) {
  const d = w.det, z = el('div', 'wfy'), a = el('div', 'fyt'); a.append(el('b', '', fyNa(d)), el('span', '', d.fuyu >= 2 ? '同じ牌・上下・華牌が当たり' : '同じ牌・華牌が当たり'));
  const m = el('div', 'fym'), r = el('div', 'fyr'), g = el('div', 'fyg'); g.append(el('b', '', '0'), el('span', '', 'HIT')); z.append(fyYama(), a, m, r, g); z.fw = w; return z;
}
const fyKazu = () => Math.floor(S.left / 2);
const fyKansou = (d) => d.flips.length > 0 && d.flips.length === fyKazu() && d.flips[d.flips.length - 1].n > 0 && !fySaki(d);
function fyYama() {
  const y = el('div', 'fyy'), g = el('span', 'fyd'), n = Math.ceil(S.left / 2), ton = (cls, ue) => { const c = el('span', 'fyton' + cls); c.append(tileEl(-1, 'fyz shita')); if (ue !== undefined) c.append(tileEl(ue, 'fyz ue')); return c; };
  y.style.setProperty('--n', String(n + S.dora.length)); S.dora.forEach((t) => g.append(ton('', t))); y.append(g);
  for (let i = 0; i < n; i++) y.append(ton(' yama', i < fyKazu() ? -1 : undefined));
  y.append(el('span', 'fynk', `あと${fyKazu()}枚めくれる`)); return y;
}
function fyAkeru(y, retsu, dan, t, n) {
  const c = y.querySelectorAll('.yama')[retsu], u = c && c.querySelector('.' + dan); if (!u) return;
  u.replaceWith(tileEl(t, `fyz ${dan} ake ima` + (n ? '' : ' miss'))); c.classList.toggle('ryou', c.querySelectorAll('.ake').length > 1);
}
function fyKumi(W) {
  const o = []; W.forEach((x, i) => { const y = { ...x, retsu: x.retsu ?? i, dan: x.dan || 'ue' }, a = o[o.length - 1]; if (a && a[0].retsu === y.retsu) a.push(y); else o.push([y]); }); return o;
}
function fyOku() {
  document.querySelectorAll('#sheet .wfy').forEach((z) => {
    const s = z.closest('.w3s'), Q = vRect, o = z.offsetParent; if (!o) return;
    const u = Q(s.querySelector('.rdora')), h = Q(s.querySelector('.rhand')), nx = Q($('sheet').querySelector('.rnext')), b = Q(o);
    const c = s.querySelector('.fyc'); if (c) { const yo = isLand(); c.style.left = h.left - b.left - o.clientLeft + 'px'; c.style.width = (yo ? nx.left - 10 - h.left : h.width) + 'px'; c.style.top = (yo ? nx.top : u.bottom + 5 + 300 + 8) - b.top - o.clientTop + o.scrollTop + 'px'; c.style.height = (yo ? nx.height : 48) + 'px'; }
    z.style.left = h.left - b.left - o.clientLeft + 'px'; z.style.width = h.width + 'px'; z.style.top = u.bottom + 5 - b.top - o.clientTop + o.scrollTop + 'px'; if (isLand()) { const t = nx.top - 5 - u.bottom - 5; z.style.height = t + 'px'; z.classList.toggle('hikui', t < 158); z.classList.toggle('yamanashi', t < 114); z.style.setProperty('--fyh', Math.floor((t - (t < 114 ? 14 : z.classList.contains('nimai') ? 76 : 62)) * .75) + 'px'); }
  });
}
const FY_KEY = 'rocket5_fuyu', FY_HIT = 1400, FY_MISS = 900;
let fyShown = '', fyMachi = 0, fyAuto = false;
let fyOsi = false, fyUke = 0, fyUkeMax = 0, fyOwari = false, fyTochu = { k: '', i: 0 };
try { fyAuto = localStorage.getItem(FY_KEY) === '1'; } catch (e) {   }
const fyJibun = (w) => w.who === G.human, fyKagi = () => `${G.sid}:${G.handNo}:${resPage}`;
const fyTe = () => { const z = $('sheet').querySelector('.wfy:not(.uchi)'); return !!z && fyJibun(z.fw) && !fyAuto; };
function fyBotan() {
  const b = $('sheet').querySelector('.rnext'); if (!b) return; if (!b.dataset.moto) b.dataset.moto = b.textContent;
  const t = fyMachi === 1 ? '冬をめくる ▶' : !fyMachi ? b.dataset.moto : fyOwari ? '合計へ ▶' : fyTe() ? 'めくる ▶' : '全部めくる ▶'; if (b.textContent !== t) b.textContent = t;
  b.classList.toggle('fymada', fyMachi === 3 && fyOwari && Date.now() < fyUke);
  const c = $('sheet').querySelector('.fyc'); if (c) { c.querySelectorAll('.fysw button').forEach((x, i) => x.setAttribute('aria-pressed', String(fyAuto === (i === 1)))); c.querySelector('.fyzen').hidden = fyOwari || !fyTe(); }
}
function fySousa() {
  const c = el('div', 'fyc'), g = el('div', 'fysw'), kae = (v) => () => { fyUke = Math.max(fyUke, Date.now() + 400); if (fyAuto === v) return; fyAuto = v; fyOsi = false; try { if (v) localStorage.setItem(FY_KEY, '1'); else localStorage.removeItem(FY_KEY); } catch (e) {   } fyBotan(); };
  g.append(btn('手動', '', kae(false)), btn('オート', '', kae(true))); c.append(g, btn('全部めくる', 'fyzen', () => { if (fyMachi === 3 && !fyOwari) declSkip = true; })); return c;
}
function fyOsu() {
  if (!fyMachi) return false; const now = Date.now();
  if (fyMachi < 3) { sheetAt = now + 400; if (fyMachi === 1 && document.querySelector('#sheetbody .rw.fymae')) declSkip = true; else { fyMachi = 2; fyBotan(); } return true; }
  if (now < fyUke) { if (fyOwari) fyUke = Math.max(fyUke, Math.min(now + 400, fyUkeMax)); return true; }
  if (fyOwari || fyTe()) { fyOsi = true; fyUke = now + 400; } else declSkip = true;
  return true;
}
function fyKiru(s, on) { const t = s.querySelector('.shu'); if (!t) return; if (!on) { t.style.clipPath = ''; return; } const T = vRect(t), b = Math.max(...[...t.querySelectorAll('.fymae')].map(vRect).filter((r) => r.width).map((r) => r.bottom)); t.style.clipPath = `inset(0 0 ${Math.max(0, T.bottom - b - 6)}px 0 round 12px)`; }
const fyHai = (t, n) => tileEl(t, 'fyb' + (t < 0 ? '' : n ? ' fyin' : ' miss fyin'));
function fyShiki(w) {
  const d = w.det, o = el('div', 'fys'), q = el('div', 'fyq'), n = (v, c) => el('b', c || '', String(v)); if (!d.fuyuHits) { q.append(n(0), ' HIT'); o.append(q, el('div', 'fyw', '冬の祝儀はありません')); return o; }
  q.append(n(d.fuyuHits), ' HIT × ', w.menzen ? '門前' : '鳴き', n(d.fuyuChips / d.fuyuHits), '枚 ＝ ', n(d.fuyuChips, 'mai'), '枚');
  o.append(q, el('div', 'fyw', d.from < 0 ? `ツモなので、2人から${d.fuyuChips}枚ずつ` : `ロンなので、放銃した${seatName(d.from)}から${d.fuyuChips}枚`)); return o;
}
async function fyMekuru(z, seq) {
  const w = z.fw, d = w.det, s = z.closest('.w3s'), K = fyKumi(fuyuWake(w)), [y, m, r, g] = ['.fyy', '.fym', '.fyr', '.fyg'].map((c) => z.querySelector(c)), num = g.querySelector('b'), kagi = fyKagi();
  const iru = () => seq === declSeq && $('sheet').classList.contains('on');
  const matsu = async (ms, oseru, tobu = true) => { const t0 = Date.now(); if (oseru) fyOsi = false; while (iru() && !(tobu && declSkip) && !(oseru && fyOsi) && ((oseru && !declSkip && fyTe()) || Date.now() - t0 < ms)) { await sleep(20); fyBotan(); } return iru(); };
  const te = [...s.querySelectorAll('.rhand .t')], nuki = [...s.querySelectorAll('.rdora .t')], shu = (e) => tileKind(e.hai >= 0 ? e.hai : [...e.parentElement.querySelectorAll('.t')].map((x) => x.hai).find((t) => t >= 0)); let sum = 0;
  const ato = y.querySelector('.fynk'); let nokori = fyKazu(); if (K.some((a) => a.length > 1)) z.classList.add('nimai');
  const tsugi = (i) => { y.querySelectorAll('.tsugi').forEach((e) => e.classList.remove('tsugi')); const c = i < fyKazu() && y.querySelectorAll('.yama')[i], u = c && c.querySelector('.ue'); if (u) u.classList.add('tsugi'); };
  const hiraku = (i) => {
    const a = K[i], n = a.reduce((v, x) => v + x.n, 0), hana = a.some((x) => x.hana), ks = a.flatMap((x) => x.ks.map((v) => v[0])); sum += n;
    y.querySelectorAll('.ima').forEach((e) => e.classList.remove('ima')); a.forEach((x) => fyAkeru(y, x.retsu, x.dan, x.t, x.n)); nokori--; ato.textContent = n && nokori > 0 ? `あと${nokori}枚めくれる` : ''; tsugi(n ? i + 1 : Infinity);
    m.replaceChildren(...a.map((x) => fyHai(x.t, x.n)));
    r.replaceChildren(...a.flatMap((x) => [el('b', x.n ? '' : 'no', x.why), ...(x.n ? [fyAtari(x)] : [])])); if (n) r.append(el('em', '', `+${n} HIT`));
    num.textContent = String(sum); fyTochu = { k: kagi, i: i + 1 };
    te.forEach((e) => e.classList.toggle('fyhit', ks.includes(shu(e)))); nuki.forEach((e) => e.classList.toggle('fyhit', e.hai >= 0 && (tileKind(e.hai) >= 27 ? hana : ks.includes(tileKind(e.hai)) && !!e.closest('.nuki'))));
    return n ? FY_HIT : FY_MISS;
  };
  const i0 = fyTochu.k === kagi ? Math.min(fyTochu.i, K.length) : 0; fyTochu = { k: kagi, i: i0 };
  fyOwari = false; fyMachi = 3; fyUke = Date.now() + 400;
  s.classList.add('urashown', 'fyon'); z.classList.add('deru'); if (fyJibun(w)) { s.append(fySousa()); fyOku(); } fyBotan();
  let ms = 700; if (!i0) { m.append(fyHai(-1)); tsugi(0); } else for (let i = 0; i < i0; i++) ms = hiraku(i);
  for (let i = i0; i < K.length; i++) { if (!await matsu(ms, true)) return false; ms = hiraku(i); }
  fyOwari = true; fyUke = fyUkeMax = Infinity; fyBotan(); if (!await matsu(ms)) return false;
  if (fyKansou(d)) { ato.textContent = '全部めくりました'; z.querySelector('.fyt b').textContent = `${fyNa(d)} 完走`; r.replaceChildren(el('b', 'kan', '完走')); if (!await matsu(1300)) return false; }
  if (fySaki(d) > 0) { r.replaceChildren(el('b', '', 'この先も当たり'), el('em', '', `+${fySaki(d)} HIT`)); num.textContent = String(d.fuyuHits); if (!await matsu(1100)) return false; }
  z.classList.add('owari'); z.append(fyShiki(w)); fyShown = kagi;
  fyUke = Date.now() + 700; fyUkeMax = Date.now() + 2500; return matsu(declSkip ? 1500 : 2600, true, false);
}
function fyShimau() { document.querySelectorAll('#sheet .w3s.fyon').forEach((s) => s.classList.remove('fyon')); document.querySelectorAll('#sheet .fyhit').forEach((e) => e.classList.remove('fyhit')); document.querySelectorAll('#sheet .wfy:not(.uchi), #sheet .fyc').forEach((z) => z.remove()); }
function fyHito(x) { const e = el('span', 'fy1' + (x.n ? '' : ' no')); e.append(tileEl(x.t, 'yp'), x.n ? '→' : '外れ'); if (x.n) e.append(fyAtari(x)); return e; }
function fyBtn(w) {
  const d = w.det, b = btn('内訳', 'fybtn', () => {
    const s = b.closest('.w3s'), a = s.querySelector('.wfy.uchi'); if (a) { a.remove(); return; }
    const z = el('div', 'wfy uchi'), l = el('div', 'fyl'), t = el('div', 'fyt'); t.append(el('b', '', `${fyNa(d)} ${d.fuyuHits} HIT` + (w.menzen ? '（門前×2）' : '')), el('span', '', '押すと閉じます'));
    fuyuWake(w).forEach((x) => l.append(fyHito(x))); if (fySaki(d) > 0) l.append(el('span', 'fy1', `この先 ${fySaki(d)} HIT`)); z.append(t, l); s.append(z); fyOku();
  });
  return b;
}
function fyUchi(w) { const h = el('div', 'fyu'); fuyuWake(w).filter((x) => x.n).forEach((x) => h.append(fyHito(x))); h.append(fyBtn(w)); return h; }
function fyFit(s) {
  const h = s.querySelector('.fyu'); if (!h) return; const a = [...h.querySelectorAll('.fy1')], b = h.querySelector('.fybtn'), over = () => h.scrollWidth > h.clientWidth + .5; a.forEach((e) => { e.hidden = false; });
  b.hidden = true; if (!over() && a.length < 10) return; b.hidden = false; for (let i = a.length - 1; i > 0 && over(); i--) a[i].hidden = true;
}
async function revealRes() {
  const seq = ++declSeq, body = $('sheetbody');
  const items = Array.from(body.querySelectorAll('.rw'));
  const show = (x) => {
    if (!x.classList.contains('rw')) return;
    x.classList.remove('rw');
    if (G.decl && declShownFor !== G.handNo && !declSkip) x.classList.add('rin');
    if (x.dataset.ura) { const s = x.closest('.rwin'); if (s) s.classList.add('urashown'); }
  };
  const finish = () => { fyMachi = 0; fyBotan(); fyShimau(); document.querySelectorAll('#sheet .w3s').forEach((x) => fyKiru(x, false)); items.forEach(show); declShownFor = G.handNo; };
  declSkip = false;
  const fy = body.querySelector('.wfy'), mita = declShownFor === G.handNo, jibun = !!fy && fyJibun(fy.fw), ato = fy ? Number(fy.dataset.s) : 0, tsuzuki = !!fy && fyTochu.k === fyKagi();
  if (!G.decl || !items.length || (mita && !fy)) { finish(); return; }
  fyMachi = 0; if (fy) { items.forEach((x) => x.classList.toggle('fymae', Number(x.dataset.s) < ato)); fyKiru(fy.closest('.w3s'), true); fyMachi = jibun && !tsuzuki ? 1 : 0; fyBotan(); }
  const steps = new Map();
  items.forEach((x) => { const s = Number(x.dataset.s); if (!steps.has(s)) steps.set(s, []); steps.get(s).push(x); });
  const order = Array.from(steps.keys()).sort((a, b) => a - b);
  if (tsuzuki) items.forEach((x) => { if (Number(x.dataset.s) < ato) show(x); }); else await sleep(450);
  for (const s of order) {
    if (seq !== declSeq) return;
    if (tsuzuki && s < ato) continue;
    if (declSkip && !(jibun && fyMachi === 1)) break;
    if (fy && fy.isConnected && s >= ato) {
      if (jibun) { declSkip = false; while (fyMachi === 1 && seq === declSeq) { if (!$('sheet').classList.contains('on')) { fyMachi = 0; return; } await sleep(30); } if (seq !== declSeq) return; declSkip = false; }
      else if (mita && !tsuzuki) { const t1 = Date.now(); while (Date.now() - t1 < 1200 && !declSkip && seq === declSeq) await sleep(30); if (seq !== declSeq) return; if (declSkip) break; }
      if (!await fyMekuru(fy, seq)) { if (!$('sheet').classList.contains('on')) fyMachi = 0; return; }
      fyKiru(fy.closest('.w3s'), false); fyShimau(); fyMachi = 0; fyBotan(); sheetMamoru(); if (mita || declSkip) break;
    }
    const xs = steps.get(s);
    xs.forEach(show);
    const last = xs[xs.length - 1], sheet = $('sheet'), foot = $('sheetfoot');
    if (!last.classList.contains('rafter')) {
      const r = vRect(last), lim = vH() - (foot ? foot.offsetHeight : 0) - 4;
      if (r.bottom > lim && sheet.scrollBy) sheet.scrollBy({ top: r.bottom - lim, behavior: 'smooth' });
    }
    const ms = Math.max(...xs.map((x) => Number(x.dataset.ms) || 260)) * Math.max(.6, Math.min(1.4, (G.speed || 400) / 400));
    const t0 = Date.now();
    while (Date.now() - t0 < (mita ? 0 : ms) && !declSkip && seq === declSeq) await sleep(30);
  }
  if (seq === declSeq) finish();
}
let resPage = 0, resKey = '';
let resHold = '', resSeen = '';
function resMustSee() { const k = `${G.sid}:${G.handNo}`; return resHold === k && resSeen !== k; }
const REN_MAX = 60000, REN_MA = 900;   // REN_MA＝これより間があけば、連打は途切れた
let tableAt = 0, tableX = 0, tableY = 0, renEnd = 0, renLast = 0;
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
function nextHand(e) { skip = true; renStart(e); startHand(false); }
// kubari＝配っている間の押し（kubaru.js が受け止めた物）。守りが切れた後でも、入った所と同じなら、そこからまた連打と数える。2＝速い連打なら、押した所へ守りを移す
function renda(e, kubari) {
  const now = itsu(e); if ((now >= tableAt && !tableMada && !kubari) || !(e.clientX || e.clientY) || (kubari !== 2 && Math.hypot(e.clientX - tableX, e.clientY - tableY) > 48)) return false;
  if (kubari) renEnd = Math.max(renEnd, now + REN_MAX); else if (now - renLast > REN_MA) renEnd = 0;
  tableX = e.clientX; tableY = e.clientY; renLast = now; tableAt = Math.max(tableAt, Math.min(now + REN_MA, renEnd)); return true;
}
// 守りの間でも、まだ選んでいない牌を選ぶ押しは通す（切る・鳴く・釦は止める）。選ばれて持ち上がるので、押しが無視されたように見えない
function erabuDake(e) { const b = e.target.closest ? e.target.closest('#hand .tilebtn') : null; return !!b && !tableMada && !!S && S.status === 1 && !playing && !rv && !b.classList.contains('sel'); }
function resLast() { return !S.wins.length || resPage >= S.wins.length; }
function resFlow() {
  const box = el('div', 'rflow'), me = G.human, L = (me + 2) % 3, R = (me + 1) % 3;
  const pot = [0, 1, 2].map((i) => (S.cat[i] && S.cat[i][10]) || 0), d = [0, 1, 2].map((i) => S.delta[i] - pot[i]);
  const pos = [0, 1, 2].filter((i) => d[i] > 0), neg = [0, 1, 2].filter((i) => d[i] < 0), flows = [];
  if (pos.length === 1) neg.forEach((n) => flows.push([n, pos[0], -d[n]])); else if (neg.length === 1) pos.forEach((q) => flows.push([neg[0], q, d[q]]));
  const card = (i, cls) => { const c = el('div', 'rfc ' + cls + (S.wins.some((w) => w.who === i) ? ' win' : '')), r = rel(i), nm = el('div', 'nm');
    if (r) { const f = el('span', 'fc mini'); f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, seatMood(i)); nm.appendChild(f); }
    nm.appendChild(jpSpan(seatName(i))); c.appendChild(nm);
    c.appendChild(el('div', 'v' + (S.delta[i] > 0 ? ' pos' : S.delta[i] < 0 ? ' neg' : ''), signed(S.delta[i]) + '枚')); return c; };
  const arrow = (a, b, cls, g1, g2) => { const c = el('div', 'rfa ' + cls), fl = flows.find((x) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a)); if (!fl) return c;
    c.appendChild(el('span', 'rfarr', fl[0] === a ? g1 : g2)); c.appendChild(el('span', 'rfn', fl[2] + '枚')); return c; };
  box.appendChild(card(L, 'cl')); box.appendChild(arrow(L, R, 'at', '→', '←')); box.appendChild(card(R, 'cr'));
  box.appendChild(arrow(L, me, 'al', '↘', '↖')); box.appendChild(card(me, 'me')); box.appendChild(arrow(R, me, 'ar', '↙', '↗'));
  const notes = [0, 1, 2].filter((i) => pot[i]).map((i) => `供託：${seatName(i)} ${signed(pot[i])}枚`);
  box.appendChild(el('div', 'rfnote', (notes.length ? notes.join('　') + '　' : '') + '矢印は差し引きの枚数' + (notes.length ? '（供託を除く）' : '')));
  return box;
}
function resDiffStat() { return AUTO.key !== autoKey() || !AUTO.done ? '場面を選んでいます…' : AUTO.big.length ? '' : 'ミオと大きく分かれた場面はありません'; }
function resDiff(nd) {
  const box = el('div', 'rdiff');
  box.appendChild(el('div', 'rcap', 'ミオとの相違点'));
  box.appendChild(el('div', 'rdn', nd ? `ミオと違う選択は ${nd}手` : 'ミオと同じ選択でした'));
  const body = el('div', 'rdiffbody'); body.appendChild(el('div', 'rdst small', resDiffStat())); box.appendChild(body);
  if (nd) box.appendChild(btn(`振り返り ${nd}手`, 'pass', () => openReview('live')));
  const yc = yasCall(); if (yc) box.appendChild(yc);
  return box;
}
function showResult() {
  try { showResult0(); }
  catch (e) {
    resHold = '';
    try { $('sheet').classList.remove('on'); drawActions(); } catch (e2) {   }
    throw e;
  }
}
function showResult0() {
  if (ZANMODE) { zanShowResult(); return; }
  const key = `${G.sid}:${G.handNo}`;
  if (key !== resKey) { resKey = key; resPage = 0; }
  const sh = $('sheetbody');
  sh.replaceChildren();
  resStep = 0;
  const paged = S.wins.length > 0, last = resLast(), nd = realDiffLive().length;
  const top = resTop(paged && !last ? S.wins[resPage] : null);
  if (paged) top.querySelector('.rwho').appendChild(el('span', 'rpg', ` ${Math.min(resPage, S.wins.length) + 1}／${S.wins.length + 1}`));
  sh.appendChild(top);
  if (paged && !last) sh.appendChild(resWin(S.wins[resPage]));
  else {
    if (paged) sh.appendChild(resFlow());
    const sum = resSum(), more = resMore();
    if (!paged) { const yc = yasCall(); if (yc) sh.appendChild(yc); sh.appendChild(sum); }
    if (paged) { const d0 = more.querySelector('details.rmore'); if (d0) d0.open = true; }
    sh.appendChild(more);
    if (paged) { const df = resDiff(nd), d2 = more.querySelectorAll('details.rmore')[1]; if (d2) df.appendChild(d2); sh.appendChild(df); }
  }
  const turn = paged && !last, low = isLand();
  const next = turn ? btn(resPage < S.wins.length - 1 ? `${resPage + 2}人めへ ▶` : '次へ ▶', 'primary big rnext', () => { if (fyOsu()) return; resPage++; showResult(); }) : btn('次の局へ', 'primary big rnext', nextHand);
  const peek = btn('卓を見る', 'peek big', () => { closeSheet(); draw(); });
  const row = el('div', 'rbtns');
  row.appendChild(peek);
  if (paged && last) row.appendChild(btn('◀ 和了', 'pass big', () => { resPage = S.wins.length - 1; showResult(); }));
  if (nd && !paged) row.appendChild(btn(`振り返り ${nd}手`, 'pass big', () => openReview('live')));
  if (!low) row.appendChild(next);
  $('sheetfoot').replaceChildren(row);
  if (isLand()) resLand(sh, row, nd);
  if (low) sh.appendChild(next);
  $('sheet').classList.remove('two');
  $('sheet').classList.add('res');
  $('sheet').classList.toggle('one', paged && !last);
  $('sheet').classList.toggle('w3', !!sh.querySelector('.w3s'));
  $('sheet').classList.toggle('multi', false);
  $('sheet').classList.toggle('pay', paged && last);
  $('sheet').classList.toggle('withart', !!sh.querySelector('.rmid.art'));
  $('sheet').classList.add('on');
  $('sheet').scrollTop = 0;
  sheetMamoru();
  fitYaku(sh);
  drawAutoAlert();
  fitRes();
  fitYaku(sh);
  requestAnimationFrame(markLineMore);
  revealRes();
  if (paged && !last) resHold = key; else resSeen = key;
  if (AUTO.key !== autoKey() || (!AUTO.done && !AUTO.running)) autoEv();
}
document.documentElement.classList.add('kon');
function resLand(sh, row, nd) {
  const top = sh.querySelector('.rtop');
  if (top) { top.appendChild(row); $('sheetfoot').replaceChildren(); }
  const cmp = [...row.children].find((b) => b.textContent.startsWith('振り返り'));
  if (cmp) setText(cmp, `振り返り ${nd}`);
  const pn = sh.querySelectorAll('.rpanel');
  if (pn.length !== 1) return;
  const p = pn[0], cap = p.querySelector('.rcap'), ul = p.querySelector('.ryaku'), tot = p.querySelector('.rtotal');
  const tabs = el('div', 'rtabs');
  const t1 = btn('① 打点', 'on', () => { p.classList.remove('det'); t1.classList.add('on'); t2.classList.remove('on'); sc.scrollTop = 0; fitYaku(sh); });
  const t2 = btn('収支の内訳', '', () => { p.classList.add('det'); t2.classList.add('on'); t1.classList.remove('on'); sc.scrollTop = 0; });
  t1.className = 'on'; t2.className = ''; t2.style.display = 'none';
  tabs.append(t1, t2);
  if (cap) cap.replaceWith(tabs); else p.prepend(tabs);
  const sc = el('div', 'rscroll'), det = el('div', 'rdet');
  const af = sh.querySelector('.rafter');
  if (af) af.querySelectorAll('.rmore').forEach((d) => { [...d.children].forEach((c) => { if (c.tagName !== 'SUMMARY') det.appendChild(c); }); });
  if (af) { const wn = af.querySelector('.rwarn'); if (wn) det.appendChild(wn); }
  if (ul) sc.appendChild(ul);
  sc.appendChild(det);
  const cont = el('div', 'rcont', '上にスワイプして続きを見る');
  const mark = () => p.classList.toggle('more', sc.scrollHeight > sc.clientHeight + 2 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2);
  sc.addEventListener('scroll', mark);
  t1.addEventListener('click', () => requestAnimationFrame(mark)); t2.addEventListener('click', () => requestAnimationFrame(mark));
  requestAnimationFrame(mark);
  if (tot) { p.insertBefore(sc, tot); p.insertBefore(cont, tot); } else { p.appendChild(sc); p.appendChild(cont); }
  const dora = sh.querySelector('.rdora');
  if (dora) { const lf = el('div', 'rleft'); dora.before(lf); lf.append(dora, ...['.rsum', '.rline.r2', '.rline.r3'].map((q) => sh.querySelector(q)).filter(Boolean)); }
}
const RES_MINH = 48;
function fitSum() {
  document.querySelectorAll('#sheet.res .rsum').forEach((sum) => {
    const vs = [...sum.querySelectorAll('.rp .v')];
    const over = () => vs.some((v) => v.offsetWidth > v.parentElement.clientWidth);
    vs.forEach((v) => { v.style.fontSize = ''; });
    if (!vs.length || !over()) return;
    for (let px = Math.floor(parseFloat(getComputedStyle(vs[0]).fontSize)) - 1; px >= 12; px--) {
      vs.forEach((v) => { v.style.fontSize = px + 'px'; });
      if (!over()) break;
    }
  });
}
function markLineMore() {
  fitSum();
  const sh = $('sheet');
  fitAlert();
  if (sh && sh.classList.contains('res') && sh.classList.contains('one')) {
    sh.classList.remove('tight');
    const a = $('autoalert');
    if (sh.querySelector('.rleft') && a && a.offsetHeight && [...sh.querySelectorAll('.rleft .rline.r2, .rleft .rline.r3')].some((e) => e.clientHeight < RES_MINH && e.scrollHeight > e.clientHeight + 2)) sh.classList.add('tight');
  }
  document.querySelectorAll('#sheet.res.one .rline.r2, #sheet.res.one .rline.r3, #sheet.res.one .rleft').forEach((e) => {
    const f = () => e.classList.toggle('more', e.scrollHeight > e.clientHeight + 2 && e.scrollTop + e.clientHeight < e.scrollHeight - 2);
    if (!e.dataset.mk) { e.dataset.mk = '1'; e.addEventListener('scroll', f); }
    f();
  });
}
function fitRes() {
  const sh = $('sheet'), body = $('sheetbody'), foot = $('sheetfoot');
  if (body.querySelector('.w3s')) { fitWin(); return; }
  const sum = body.querySelector('.rsum'), mids = body.querySelectorAll('.rmid');
  if (!sum || mids.length !== 1) return;
  if (isLand()) return;
  const mid = mids[0], pn0 = mid.querySelector('.rpanel');
  if (pn0) pn0.classList.toggle('many', pn0.dataset.many === '1');
  mid.style.minHeight = '';
  const lim = sh.clientHeight - (foot ? foot.offsetHeight : 0) - 6;
  const over = () => vRect(sum).bottom - vRect(sh).top + sh.scrollTop - lim;
  if (over() <= 0) return;
  const pn = mid.querySelector('.rpanel');
  if (pn) pn.classList.add('many');
  const o = over();
  if (o > 0) mid.style.minHeight = Math.max(150, vRect(mid).height - o) + 'px';
}
function spillX(n) {
  const H = document.documentElement, rot = H.classList.contains('rot'), rotR = H.classList.contains('rotR');
  const ax = (r) => !rot ? [r.left, r.right] : rotR ? [r.top, r.bottom] : [-r.bottom, -r.top];
  const rg = document.createRange();
  rg.selectNodeContents(n);
  if (!rg.getClientRects().length) return 0;
  const [a0, a1] = ax(n.getBoundingClientRect()), [c0, c1] = ax(rg.getBoundingClientRect());
  return Math.max(0, c1 - a1, a0 - c0);
}
function fitYaku(sh) {
  const ok = [];
  sh.querySelectorAll('.ryaku li .nm').forEach((n) => {
    if (!n.getClientRects().length || !n.clientWidth) return;
    const li = n.closest('li');
    if (li) li.classList.remove('ywrap');
    n.classList.remove('tsume');
    const over = () => spillX(n) > 1, one = () => !over() && Math.round(n.clientHeight / (parseFloat(getComputedStyle(n).lineHeight) || 16)) <= 1;
    const set = (c) => { n.classList.remove('sm', 'xs', 'wrap'); if (c) n.classList.add(c); };
    const steps = ['', 'sm', 'xs'];
    const fit = () => { for (const c of steps) { set(c); if (one()) { if (c) ok.push(n); return true; } } for (const c of steps) { set(c); if (!over()) return true; } return false; };
    if (n.querySelector('.ph')) {
      for (const c of ['', 'sm']) { set(c); if (one()) return; }
      n.classList.add('tsume');
    }
    if (fit()) return;
    if (li) { li.classList.add('ywrap'); if (fit()) return; }
    set('xs'); n.classList.add('wrap');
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
function closeSheet() { declSeq++; $('sheet').classList.remove('on'); }
function drawMenuStats() {
  const b = $('stats');
  if (!b) return;
  b.replaceChildren();
  const n = Math.max(0, G.handNo - (S && S.status !== 0 ? 1 : 0));
  b.appendChild(el('p', '', `この対局：${n}局、あなた ${signed(G.totals[G.human])}枚、${CHARS[1].short} ${signed(G.totals[(G.human + 1) % 3])}枚、${CHARS[2].short} ${signed(G.totals[(G.human + 2) % 3])}枚`));
  if (G.lifetime) b.appendChild(el('p', '', `これまでの記録：${G.lifetime.hands}局、あなた ${signed(G.lifetime.sum)}枚${G.lifetime.hands ? `（1局あたり ${(G.lifetime.sum / G.lifetime.hands).toFixed(2)}枚）` : ''}`));
  const note = $('note');
  setText(note, G.note || 'まだありません。打った記録がたまると、ここに Claude からの気づきが入ります。');
}
function menuTab(t) {
  $('menu').dataset.tab = t;
  document.querySelectorAll('#menu .mtabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  document.querySelector('#menu > .inner').scrollTop = 0;
}
document.querySelectorAll('#menu .mtabs button').forEach((b) => b.addEventListener('click', () => menuTab(b.dataset.t)));
function openMenu() {
  if (ZANMODE) { zanMenu(); return; }
  menuTab($('menu').dataset.tab || 'st');
  const av = $('appver');
  if (av) setText(av, `バージョン ${APP_VER}（エンジン ${ENGINE_VER}）`);
  drawMenuStats();
  drawSync();
  drawCharBtns();
  drawPastList();
  drawAskList();
  loadAsks();
  $('hintsw').checked = G.hint;
  $('tpsw').checked = G.tp;
  syncSegs();
  $('mnsw').checked = G.mn;
  $('swksw').checked = G.swk;
  $('declsw').checked = G.decl;
  $('oadvsw').checked = G.oadv;
  $('pol1').value = String(G.pol[(G.human + 1) % 3]);
  $('pol2').value = String(G.pol[(G.human + 2) % 3]);
  kanaNw($('menu'));
  $('menu').classList.add('on');
  bgDraw();
}
function syncSegs() {
  const mark = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  document.querySelectorAll('#speedset [data-speed]').forEach((b) => mark(b, Number(b.dataset.speed) === G.speed));
  const p = window.mjOrientPref ? mjOrientPref() : 'r';
  document.querySelectorAll('[data-orient]').forEach((b) => mark(b, b.dataset.orient === p));
  const um = ukeMode();
  document.querySelectorAll('#ukeset [data-uke]').forEach((b) => mark(b, b.dataset.uke === um));
  document.querySelectorAll('#lobby .lflip').forEach(lflipSet);
}
function orientPick(v) {
  const was = document.documentElement.classList.contains('rot');
  const o = mjOrientSet(v);
  syncSegs();
  if (o.rot) return;
  if (was) flash('縦の画面にしました。戻すときは、ロビーの「画面を横にする」をタップ');
  else if (o.land) flash(v === 'p' ? '縦に持ったときは、回さずに縦の画面にします' : '画面縦向きのロックで横に持ったときに、この向きで回します');
}
function lflipSet(b) {
  const rot = document.documentElement.classList.contains('rot'), back = !rot && !!window.mjOrientCan && mjOrientCan() && mjOrientPref() === 'p';
  b.hidden = !rot && !back;
  b.replaceChildren(...(rot ? ['上下を', '入れ替える'] : ['画面を', '横にする']).map((t) => el('span', '', t)));
  b.setAttribute('aria-label', rot ? '上下を入れ替える' : '画面を横にする');
}
function lobbyFlip() {
  if (!window.mjOrientSet) return;
  mjOrientSet(document.documentElement.classList.contains('rot') ? (mjOrientPref() === 'l' ? 'r' : 'l') : 'r');
  syncSegs();
}
function setup() {
  relayout();
  const COVER = ['lobby', 'mio', 'ask', 'yas'];
  const behind = new MutationObserver(() => { document.querySelector('.app').inert = COVER.some((id) => $(id).classList.contains('on')); });
  COVER.forEach((id) => behind.observe($(id), { attributes: true, attributeFilter: ['class'] }));
  $('menubtn').addEventListener('click', () => { if (playing || ending) { flash('演出が終わってから開いてください'); return; } openLobby(); });
  $('tolobby').addEventListener('click', () => { $('menu').classList.remove('on'); openLobby(); });
  $('tolobby').replaceChildren(jaWords($('tolobby').textContent));
  $('mioclose').addEventListener('click', () => { $('mio').classList.remove('on'); openLobby(); });
  $('menuclose').addEventListener('click', () => { blurTyping(); $('menu').classList.remove('on'); });
  $('profclose').addEventListener('click', () => $('prof').classList.remove('on'));
  $('sheet').addEventListener('click', (e) => { if (Date.now() < sheetAt) { sheetAt = Math.min(Date.now() + 400, sheetEnd); e.stopPropagation(); e.preventDefault(); } }, true);
  window.addEventListener('pointerdown', tapMiru, { capture: true, passive: true });
  document.querySelector('.app').addEventListener('click', (e) => { if (tapTome(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.querySelector('.app').addEventListener('click', (e) => { if (renda(e) && !erabuDake(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.querySelector('.app').addEventListener('pointerdown', renda, { capture: true, passive: true });   // 相手の番の間は、手牌を押しても click が来ない（五等と同じ）
  $('hintsw').addEventListener('change', (e) => { G.hint = e.target.checked; saveLocal(); if (S && S.status !== 0 && !playing) draw(); });
  $('tpsw').addEventListener('change', (e) => { G.tp = e.target.checked; saveLocal(); });
  document.querySelectorAll('#speedset [data-speed]').forEach((b) => b.addEventListener('click', () => { G.speed = Number(b.dataset.speed); saveLocal(); syncSegs(); }));
  document.querySelectorAll('#ukeset [data-uke]').forEach((b) => b.addEventListener('click', () => { const o = ukeLoad(); o.mode = b.dataset.uke; ukeSave(o); syncSegs(); }));
  document.querySelectorAll('#orientset [data-orient]').forEach((b) => b.addEventListener('click', () => orientPick(b.dataset.orient)));
  $('bgsw').addEventListener('change', (e) => bgSet(e.target.checked));
  $('yassw').addEventListener('change', (e) => yasSet(e.target.checked));
  $('mnsw').addEventListener('change', (e) => { G.mn = e.target.checked; if (G.swk) { G.sw.p = G.mn ? 0 : 1; G.hold = G.decs.length; swDraw(); } saveLocal(); flash(G.swk ? '「北」の切り替えを変えました' : '次の局から、「北」の切り替えがこの形で始まります'); });
  $('swksw').addEventListener('change', (e) => { G.swk = e.target.checked; saveLocal(); });
  $('declsw').addEventListener('change', (e) => { G.decl = e.target.checked; saveLocal(); });
  paiShow();
  $('oadvsw').addEventListener('change', (e) => { G.oadv = e.target.checked; saveLocal(); if (S && S.status !== 0 && !playing) draw(); });
  $('orulesbtn').addEventListener('click', () => { $('menu').classList.remove('on'); showOpenRules('menu'); });
  let verTaps = [];
  $('appver').addEventListener('click', () => { const t = Date.now(); verTaps = verTaps.filter((x) => t - x < 3000).concat(t); if (verTaps.length >= 5) { verTaps = []; $('menu').classList.remove('on'); edgeShow(true); } });
  if (location.hash === '#edge') edgeShow(true);
  $('sheetbody').addEventListener('click', (e) => { if (e.target.closest('button')) return; if (fyMachi === 3) { if (e.target.closest('.wfy') && fyTe()) fyOsu(); return; } declSkip = true; const u = $('sheetbody').querySelector('.uchi'); if (u) u.remove(); });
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
    const d0 = db;
    const by = new Map();
    const addH = (h, stored) => {
      const k = h.sid + '|' + handKey(handBare(h)), cur = by.get(k);
      if (!cur) { by.set(k, h); return; }
      if (handCore(handBare(cur)) !== handCore(handBare(h))) { if (stored) by.set(k, h); return; }
      const ae = aeMerge(stored ? h.ae : cur.ae, stored ? cur.ae : h.ae);
      by.set(k, Object.assign({}, stored ? h : cur, ae.length ? { ae } : {}));
    };
    DBHANDS.forEach((h) => addH(h, true));
    viewHands().forEach((h) => { const r = Object.assign({}, h); delete r.o; delete r.u; addH(r, false); });
    const all = [...by.values()];
    all.sort((a, b) => String(a.t || '').localeCompare(String(b.t || '')));
    const text = JSON.stringify({ engine: ENGINE_VER, hands: all, asks: ASK, note: G.note || '' });
    try { await navigator.clipboard.writeText(text); if (db === d0) flash(`記録（${all.length}局・質問${ASK.length}件）をコピーしました`); }
    catch (e) { if (db !== d0) return; $('logtext').value = text; $('logtext').hidden = false; $('logtext').select(); }
  });
  $('reset').addEventListener('click', () => {
    if ($('reset').dataset.armed !== '1') { $('reset').dataset.armed = '1'; setText($('reset'), 'もう一度押すと、通算を0に戻して新しい対局を始めます'); return; }
    $('reset').dataset.armed = ''; setText($('reset'), '新しい対局を始める（通算を0に戻す）');
    newGame();
    $('menu').classList.remove('on');
    startHand(false);
  });
}
function seatMood(i) {
  if (!S || !S.players || !S.players[i]) return '';
  if (S.status === 0) {
    if ((S.wins || []).some((w) => w.who === i) || (S.nagashi && S.winner && S.winner[0] === i)) return 'good';
    if ((S.rtype >= 2 || S.tezumari) && S.loser === i) return 'sad';
    return S.delta && S.delta[i] < 0 ? 'think' : '';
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
    let rc = f.querySelector('.frc');
    if (!rc) rc = f.appendChild(el('span', 'frc'));
    setText(rc, p && p.riichi ? (p.open ? 'オープン' : 'リーチ') : '');
  }
}
function faceFit() {
  const tb = $('table');
  const fs = tb ? [...tb.querySelectorAll(':scope > .ficon')] : [];
  fs.forEach((f) => { f.style.left = ''; f.style.right = ''; f.style.top = ''; f.style.visibility = ''; f.classList.remove('fsm', 'fno'); const c = f.querySelector('.frc'); if (c) { c.classList.remove('side'); c.classList.add('gone'); c.style.top = ''; } });
  if (isLand() || !fs.length) { fs.forEach((f) => { const c = f.querySelector('.frc'); if (c) c.classList.remove('gone'); }); return; }
  const R = vRect, t = R(tb);
  const ov = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const shown = (e) => e.offsetWidth > 0 && e.getAttribute('aria-label') !== '伏せた牌';
  const labs = [...document.querySelectorAll('#openrow .grplabel')].filter(shown).map(R);
  const ups = [...document.querySelectorAll('#pullL .t, #pullR .t, #openrow .t')].filter(shown).map(R).concat(labs);
  const lows = [...tb.querySelectorAll('.t')].filter(shown).map(R).concat(labs);
  const ce = $('center');
  if (ce && ce.offsetWidth) lows.push(R(ce));
  const rowB = Math.max(0, ...[...document.querySelectorAll('#openrow .openline')].filter((e) => e.offsetWidth).map((e) => R(e).bottom));
  const cover = (set, q) => set.reduce((s, p) => s + Math.max(0, Math.min(q.right, p.right) - Math.max(q.left, p.left)) * Math.max(0, Math.min(q.bottom, p.bottom) - Math.max(q.top, p.top)) / (p.width * p.height), 0);
  const half = t.left + t.width / 2;
  fs.sort((a, b) => a.classList.contains('right') - b.classList.contains('right')).forEach((f) => {
    const right = f.classList.contains('right'), side = right ? 'right' : 'left', base = parseFloat(getComputedStyle(f)[side]) || 0, top0 = parseFloat(getComputedStyle(f).top) || 0;
    const lim = right ? Math.max(half, ...fs.filter((g) => g !== f).map((g) => R(g).right + 6)) : half;
    const put = (k, low) => {
      f.classList.remove('fsm', 'fno'); if (k) f.classList.add(k);
      f.style[side] = ''; f.style.top = '';
      let q = R(f);
      if (low) {
        if (!(rowB > q.top)) return Infinity;
        f.style.top = (top0 + Math.ceil(rowB - q.top)) + 'px';
        q = R(f);
        if (q.bottom > t.bottom) { f.style.top = ''; return Infinity; }
      }
      const set = low ? lows : ups;
      let best = 0, bs = cover(set, q);
      for (let d = 2; bs > 0; d += 2) {
        const L = right ? q.left - d : q.left + d, Rt = right ? q.right - d : q.right + d;
        if (right ? L < lim : Rt > lim) break;
        const sc = cover(set, { left: L, right: Rt, top: q.top, bottom: q.bottom });
        if (sc < bs - .01 || (!sc && bs)) { bs = sc; best = d; }
      }
      if (best) f.style[side] = (base + best) + 'px';
      return bs;
    };
    for (const [k, low] of [['', false], ['', true], ['fsm', false], ['fsm', true], ['fno', false], ['fno', true]]) if (!put(k, low)) return;
    put('fno', false);
    f.style.visibility = 'hidden';
  });
  fs.forEach((f) => { const c = f.querySelector('.frc'); if (c) c.classList.remove('gone'); });
  if (!document.body.classList.contains('review')) return;
  const hard = [...tb.querySelectorAll('.t, #openrow .grplabel')].filter(shown).map(R);
  ['.rvstrip', '#center'].forEach((s) => { const e = tb.querySelector(s); if (e && e.offsetWidth) hard.push(R(e)); });
  fs.forEach((f) => {
    const c = f.querySelector('.frc');
    if (!c || !c.textContent) return;
    const others = fs.filter((g) => g !== f).map((g) => { const e = g.querySelector('.fc'); return R(e && e.offsetWidth ? e : g); });
    const bad = () => { const q = R(c); return q.left < t.left || q.right > t.right || hard.concat(others).some((p) => ov(q, p)); };
    if (!bad()) return;
    c.classList.add('side');
    for (const y of [12, 24, 0]) { c.style.top = y + 'px'; if (!bad()) return; }
    c.style.top = '';
    c.classList.replace('side', 'gone');
  });
}
const sayText = (text) => jaCut(String(text).replace(/([、。！？!?…])(?=[^、。！？!?…）」』\s])/g, '$1\u0001').replace(/(て)(?=[ぁ-ゖ]{2})/g, '$1\u0001')).join('​');
const sayShort = (text) => String(text).replace(/(^|\s)(オープン)?リーチ[。！!、]?/g, '$1').replace(/…+/g, '').trim();
function bandSay(r, text, ms) {
  if (TOBI.aru()) return TOBI.iu(r, text, ms);
  const top = document.querySelector('.app > .top'), tm = $('tmid');
  if (!top || !tm || tm.parentNode !== top) return;
  top.querySelectorAll('.bandsay').forEach((x) => x.remove());
  const b = el('div', 'bandsay ' + (r === 1 ? 'right' : 'left')), f = el('span', 'fc mini');
  f.style.setProperty('--c', CHARS[r].color);
  f.innerHTML = charaSvg(r, true, '');
  b.append(f, el('span', 'tx'));
  top.insertBefore(b, tm);
  if (!bandSayFit(b, text)) return;
  const ro = new ResizeObserver(() => { if (b.isConnected && b.offsetWidth && bandSayOver(b)) bandSayFit(b, text); });
  ro.observe(b);
  setTimeout(() => { ro.disconnect(); b.remove(); }, ms || 1900);
}
function bandSayOver(b) {
  const tx = b.querySelector('.tx');
  return b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight || tx.scrollWidth > tx.clientWidth;
}
function bandSayFit(b, full) {
  const tx = b.querySelector('.tx'), short = sayShort(full) || full;
  for (const [t, mini] of [[full, false], [short, false], [full, true], [short, true]]) {
    b.classList.toggle('mini', mini);
    b.style.maxWidth = '';
    tx.textContent = t;
    if (bandSayOver(b)) continue;
    const rg = document.createRange();
    rg.selectNodeContents(tx);
    b.style.maxWidth = b.offsetWidth - tx.offsetWidth + Math.ceil(Math.max(...[...rg.getClientRects()].map((q) => Math.max(q.width, q.height)))) + 1 + 'px';
    return true;
  }
  b.remove();
  return false;
}
function bubble(i, text, ms) {
  const r = rel(i);
  if (!r || !text) return;
  const pos = r === 1 ? 'right' : 'left';
  document.querySelectorAll('.bubble.' + pos).forEach((x) => x.remove());
  if (isLand()) { bandSay(r, text, ms); return; }
  const b = el('div', 'bubble ' + pos, sayText(text));
  b.dataset.say = text;
  $('table').appendChild(b);
  sideOut(b, pos);
  outSoon();
  setTimeout(() => b.remove(), ms || 1900);
}
function spotFind(W, H, o) {
  const { x0, x1, y0, y1, hard, soft = [], k = 1, xP, yP } = o, gap = 2; let bk = null;
  const hit = (L, T) => {
    const l = L - W * (k - 1) / 2, tp = T - H * (k - 1) / 2, rt = l + W * k, bt = tp + H * k;
    if (l < x0 || rt > x1 || tp < y0 || bt > y1) return -1;
    if (bk && bk.left < rt + gap && bk.right > l - gap && bk.top < bt + gap && bk.bottom > tp - gap) return -1;
    for (const q of hard) if (q.left < rt + gap && q.right > l - gap && q.top < bt + gap && q.bottom > tp - gap) { bk = q; return -1; }
    let v = 0;
    for (const q of soft) v += (q.w || 1) * Math.max(0, Math.min(q.right, rt) - Math.max(q.left, l)) * Math.max(0, Math.min(q.bottom, bt) - Math.max(q.top, tp));
    return v;
  };
  let p = null, ps = Infinity;
  for (let y = y0; y + H <= y1 + .01; y += 2) for (let x = x0; x + W <= x1 + .01; x += 2) {
    if (Math.abs(y - yP) + Math.abs(x - xP) * .5 >= ps) continue;
    const v = hit(x, y);
    if (v < 0) continue;
    const sc = v * .05 + Math.abs(y - yP) + Math.abs(x - xP) * .5;
    if (sc < ps) { ps = sc; p = [x, y]; }
  }
  return p && { p, sc: ps };
}
function spotPut(b, p, t) {
  b.style.boxSizing = 'border-box'; b.style.width = b.offsetWidth + 'px';
  b.style.margin = '0'; b.style.right = 'auto';
  b.style.left = Math.round(p[0] - t.left) + 'px'; b.style.top = Math.round(p[1] - t.top) + 'px';
  const dx = p[0] - (t.left + b.offsetLeft), dy = p[1] - (t.top + b.offsetTop);
  if (Math.abs(dx) >= .5) b.style.left = Math.round(p[0] - t.left + dx) + 'px';
  if (Math.abs(dy) >= .5) b.style.top = Math.round(p[1] - t.top + dy) + 'px';
}
function sideOut(b, pos) {
  if (!isLand()) return;
  if (b.classList.contains('kao')) { TOBI.oku(b, pos); return; }
  const rv = $(pos === 'right' ? 'riverR' : 'riverL'), app = document.querySelector('.app'), tb = $('table');
  if (!rv || !app || !tb) return;
  const R = vRect, talk = b.classList.contains('bubble');
  const r = R(rv), a = R(app), t = R(tb), cs = getComputedStyle(app);
  const lo = a.left + (parseFloat(cs.paddingLeft) || 0) + 4, hi = a.right - (parseFloat(cs.paddingRight) || 0) - 4;
  const cr = newSeat() ? R($('center')) : null, x0 = pos === 'right' ? (cr || r).right + 3 : lo, x1 = pos === 'right' ? hi : (cr || r).left - 3;
  const tbar = document.querySelector('.app > .top'), tbb = tbar && tbar.offsetHeight ? R(tbar).bottom : 0;
  const y0 = Math.max(a.top + (parseFloat(cs.paddingTop) || 0) + 2, tbb + 2), y1 = Math.min(a.bottom - 2, vH() - 2, r.bottom);
  const hard = [], soft = [], inX = (q) => q.right > x0 - 4 && q.left < x1 + 4;
  document.querySelectorAll('#table .t, #handrow .t').forEach((e) => {
    const q = R(e);
    if (q.width && inX(q)) (e.getAttribute('aria-label') === '伏せた牌' ? soft : hard).push(q);
  });
  document.querySelectorAll('#center .cwait > *').forEach((e) => { const q = R(e); if (q.width && inX(q)) hard.push(q); });
  ['bandL', 'bandR', 'center', 'tsw'].forEach((id) => { const e = $(id); if (e && e.offsetWidth && inX(R(e))) hard.push(R(e)); });
  document.querySelectorAll('#center .ficon').forEach((e) => { const q = R(e); if (q.width && inX(q)) soft.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom, w: 6 }); });
  document.querySelectorAll('.edge.hout .ehand .cell.bk').forEach((e) => { const q = R(e); if (q.width && inX(q)) soft.push(q); });
  const pc = $(pos === 'right' ? 'pullR' : 'pullL');
  if (pc && pc.offsetWidth && !pc.querySelector('.pxc')) {
    const q = R(pc), ts = [...pc.querySelectorAll('.t')].map(R), h = ts.length ? ts[0].height : q.width * .75;
    if (pos === 'right') { const y = ts.length ? Math.max(...ts.map((x) => x.bottom)) : q.top; hard.push({ left: q.left, right: q.right, top: q.top, bottom: y + h + 1 }); }
    else { const y = ts.length ? Math.min(...ts.map((x) => x.top)) : q.bottom; hard.push({ left: q.left, right: q.right, top: y - h - 1, bottom: q.bottom }); }
  }
  const c = talk && tb.querySelector('.callout.' + pos);
  if (c && !c.hidden) { const L = t.left + c.offsetLeft, T = t.top + c.offsetTop, W = c.offsetWidth, H = c.offsetHeight; hard.push({ left: L - W * .075, right: L + W * 1.075, top: T - H * .075, bottom: T + H * 1.075 }); }
  const o = { x0, x1, y0, y1, hard, soft, k: talk ? 1 : 1.15 };
  const best = (W, H, yP) => spotFind(W, H, Object.assign(o, { yP, xP: newSeat() ? (pos === 'right' ? r.right + 3 : r.left - 3 - W) : pos === 'right' ? x1 - W : x0 }));
  const put = (p) => spotPut(b, p, t);
  if (!talk) {
    const yP = t.top + b.offsetTop;
    b.hidden = false;
    const kao = newSeat() ? [...document.querySelectorAll('#center .ficon')].map(R).filter((q) => q.width && inX(q)) : [];
    for (const [mini, yoke] of kao.length ? [[false, 1], [true, 1], [false, 0], [true, 0]] : [[false, 0], [true, 0]]) {
      b.classList.toggle('mini', mini); o.hard = yoke ? hard.concat(kao) : hard;
      const f = best(b.offsetWidth, b.offsetHeight, yP);
      if (f) { put(f.p); return; }
    }
    b.hidden = true;
    return;
  }
  const full = b.dataset.say || b.textContent, short = sayShort(full);
  b.hidden = false; b.style.overflowWrap = 'normal';
  const csb = getComputedStyle(b), padX = (parseFloat(csb.paddingLeft) || 0) + (parseFloat(csb.paddingRight) || 0);
  const unitW = () => Math.max(0, ...[...b.querySelectorAll('.nw')].map((n) => n.offsetWidth));
  for (const s of short && short !== full ? [full, short] : [full]) {
    setText(b, sayText(s));
    let g = null;
    for (let mw = Math.floor(x1 - x0); mw >= 48;) {
      b.style.maxWidth = mw + 'px';
      if (spillX(b) > 1 || unitW() > b.clientWidth - padX + .5) break;
      const W = b.offsetWidth, H = b.offsetHeight, f = best(W, H, r.bottom - 4 - H);
      if (f && (!g || f.sc < g.sc)) g = { p: f.p, sc: f.sc, mw };
      mw = Math.min(mw, W) - 12;
    }
    if (g) { b.style.maxWidth = g.mw + 'px'; put(g.p); return; }
  }
  b.hidden = true;
}
let outQ = 0;
function outSoon() {
  if (outQ || !document.querySelector('#table > .callout, #table > .bubble')) return;
  outQ = requestAnimationFrame(() => { outQ = 0; reOut(); });
}
function reOut() {
  const tb = $('table');
  if (!tb) return;
  const xs = [...tb.querySelectorAll(':scope > .callout, :scope > .bubble')];
  xs.forEach((x) => {
    x.style.left = ''; x.style.right = ''; x.style.top = ''; x.style.maxWidth = ''; x.style.margin = ''; x.style.overflowWrap = ''; x.style.width = ''; x.style.boxSizing = '';
    x.classList.remove('mini'); x.hidden = false;
    if (x.classList.contains('bubble')) { x.hidden = false; if (x.dataset.say) setText(x, sayText(x.dataset.say)); }
    if (x.classList.contains('callout') && !x.classList.contains('bottom') && /^オープン\n?リーチ$/.test(x.textContent)) setText(x, isLand() ? 'オープン\nリーチ' : 'オープンリーチ');
  });
  if (window.EN) EN.oku();
  if (!isLand()) { xs.forEach((x) => { if (x.classList.contains('bottom') && x.classList.contains('ichi')) meIchi(x); }); return; }
  xs.sort((a, b) => a.classList.contains('bubble') - b.classList.contains('bubble')).forEach((x) => {
    const pos = ['right', 'left', 'bottom'].find((q) => x.classList.contains(q));
    if (pos === 'bottom') meOut(x); else if (pos && !x.classList.contains('seki')) sideOut(x, pos);
  });
}
function meOut(c) {
  if (!isLand()) { if (c.classList.contains('ichi')) meIchi(c); return; }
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
function openProfile(r) {
  const c = typeof r === 'object' ? r : CHARS[r], b = $('profbody');
  b.replaceChildren();
  b.style.setProperty('--c', c.color);
  b.appendChild(el('h2', '', `${c.name}（${c.kana}）`));
  b.appendChild(el('p', 'small', c.guideLines ? '解説役です（卓には座りません）。返事はミオが書きます' : `${c.seat}に座っています`));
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
const EV_N = 200, EV_CHUNK = 20;
let rv = null;
let curStart = { d: 0, h: 0, k: 0, pol: [23, 23, 23], mn: 0 };
let handSig = '', handChangedAt = 0, hairiSig = null, hairiAt = 0;
let nextDrawn = -1;
let myDrawn = -1;
function diffIdx(decs, sugs, kinds) {
  const out = [];
  (decs || []).forEach((c, j) => { if (!tezCode(c) && sugs && sugs[j] !== undefined && !(sugs[j] < 0) && !sameChoice(c, sugs[j], kinds ? kinds[j] : 1)) out.push(j); });
  return out;
}
function trivialOf(list, decs, sugs, kinds, doraInd) {
  if (!ex || !ex.api_shape) return [];
  IN_TRIV++;
  try { return trivialOf0(list, decs, sugs, kinds, doraInd); } finally { IN_TRIV--; }
}
function trivialOf0(list, decs, sugs, kinds, doraInd) {
  const dk = new Set((doraInd || []).map((t) => doraNext(tileKind(t))));
  const valuable = (t) => /5g$|5r$|^pocchi$/.test(tileName(t)) || dk.has(tileKind(t));
  const out = [];
  let moved = false;
  for (const K of list) {
    const a = decs[K], b = sugs[K];
    if ((kinds ? kinds[K] : 1) !== 1 || !(a >= 0 && a < 1000) || !(b >= 0 && b < 1000)) continue;
    if (valuable(a) || valuable(b)) continue;
    const o = Array.from(new Int32Array(ex.memory.buffer, ex.api_shape(K, a, b), 9));
    if (!o[0]) continue;
    ex.api_set_ndecs(K);
    moved = true;
    const s = readState();
    if (s.status !== 1 || !s.opts) continue;
    if (s.players[s.human].melds.length) continue;
    const me = s.players[s.human], hk = (t) => tileKind(t), pair = (t) => hk(t) >= 20 && hk(t) <= 26 && me.hand.filter((x) => hk(x) === hk(t)).length >= 2;
    if (pair(a) || pair(b)) continue;
    const mid = (t) => hk(t) < 18 && hk(t) % 9 !== 0 && hk(t) % 9 !== 8;
    if (mid(a) || mid(b)) continue;
    const conn19 = (t) => {
      const k = hk(t);
      if (k >= 18 || (k % 9 !== 0 && k % 9 !== 8)) return false;
      const near = k % 9 === 0 ? [k + 1, k + 2] : [k - 1, k - 2];
      return me.hand.some((x) => near.includes(hk(x)));
    };
    if (conn19(a) || conn19(b)) continue;
    const xa = s.opts.tiles.find((v) => v.t === a), xb = s.opts.tiles.find((v) => v.t === b);
    if (!xa || !xb || xa.shanten !== xb.shanten || Math.abs(xa.uke - xb.uke) > 1) continue;
    const opp = s.players.filter((p, i) => i !== s.human);
    const nr = opp.filter((p) => p.riichi).length, threat = opp.some((p) => p.riichi || p.melds.length > 0);
    const fresh = o[7] === nr;
    const ok = fresh ? o[1] === o[3] && Math.abs(o[2] - o[4]) <= 1 && (!threat && o[8] === 0 || Math.abs(o[5] - o[6]) <= 10 && Math.abs(xa.pm - xb.pm) <= 10) : !threat;
    if (ok) out.push(K);
  }
  if (moved) ex.api_set_ndecs(decs.length);
  return out;
}
let TRIV = { sid: '', hand: -1, n: -1, list: [] };
function trivLive() {
  if (ZANMODE) return [];
  if (TRIV.sid === G.sid && TRIV.hand === G.handNo && TRIV.n === G.decs.length) return TRIV.list;
  const list = diffIdx(G.decs, G.sugs, G.kinds);
  let tl = [];
  try { tl = trivialOf(list, G.decs, G.sugs, G.kinds, S ? S.dora : []); } catch (e) { engGuard(e); tl = []; }
  TRIV = { sid: G.sid, hand: G.handNo, n: G.decs.length, list: tl };
  return TRIV.list;
}
const realDiffLive = () => { if (ZANMODE) return zanDiff(); const t = trivLive(); return diffIdx(G.decs, G.sugs, G.kinds).filter((k) => !t.includes(k)); };
const realDiffRec = (h) => diffIdx(h.decs, h.sugs, h.kd).filter((k) => !(h.tv || []).includes(k));
function putDecs(decs) { if (decs.length) new Int32Array(ex.memory.buffer, ex.api_decs(), decs.length).set(decs); }
function whenOf(t) {
  const d = new Date(t);
  if (!Number.isFinite(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function loadPast(rec) {
  pastLoaded = true; PAST_REC = rec;
  for (let i = 0; i < 3; i++) ex.api_set_policy(i, rec.pol[i]);
  heroPolNow = rec.pol[rec.hs];
  ex.api_set_manual_north((rec.mn | 0) & 3);
  ex.api_set_open3_compat(!rec.e || rec.e <= 'c11e' ? 1 : 0);
  ex.api_hand_start(rec.seed[0] >>> 0, rec.seed[1] >>> 0, rec.d, rec.h, rec.k, rec.hs);
}
function replayOk(rec, K) {
  if (BAD_REPLAY.has(recKey(rec))) return false;
  let ok = false;
  try {
    loadPast(rec);
    const decs = Array.isArray(rec.decs) ? rec.decs : [];
    putDecs(decs);
    if (ex.api_set_ndecs(decs.length) >= 0) {
      const st = readState(), fin = Array.isArray(rec.delta) && rec.delta.length === 3;
      ok = st.decpos === decs.length && (fin ? st.status === 0 && [0, 1, 2].every((i) => st.delta[i] === rec.delta[i]) : st.status >= 1 && st.status <= 4);
      if (ok && K !== undefined) ok = Number.isInteger(K) && K >= 0 && (K < decs.length || (K === decs.length && !fin));
    }
  } catch (e) { if (e instanceof WebAssembly.RuntimeError) throw e; ok = false; }
  loadPast(rec);
  return ok;
}
const NO_REPLAY = 'この局は、今の版では打ち直せません（古い版の記録です）。記録は残っていますが、比べる画面は出せません';
const ENG_NO_REPLAY = 'この局は、続きを確かめられませんでした。ページを開き直すまで、この局は開きません（記録は残っています）';
const noReplayMsg = (rec) => (BAD_REPLAY.has(recKey(rec)) ? ENG_NO_REPLAY : NO_REPLAY);
function restoreLiveEngine() {
  pastLoaded = false; PAST_REC = null;
  ex.api_set_open3_compat(0);
  for (let i = 0; i < 3; i++) ex.api_set_policy(i, curStart.pol[i]);
  heroPolNow = curStart.pol[G.human];
  ex.api_set_manual_north(curStart.mn);
  if (ZANMODE && zanCond) ex.api_set_table(zanCond.pts[0], zanCond.pts[1], zanCond.pts[2], zanCond.ky);
  ex.api_hand_start(G.seed[0], G.seed[1], curStart.d, curStart.h, curStart.k, G.human);
  const n = G.decs.length;
  let ok = true;
  if (n) { putDecs(G.decs); if (ex.api_set_ndecs(n) < 0) ok = false; }
  S = readState();
  if (S.decpos !== n) ok = false;
  sel = -1; mode = null;
  return ok;
}
function restoreLive() { restoreLiveEngine(); draw(); }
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
function openReview(src, rec, all, again) {
  if (playing || ending) { openLater(again || (() => openReview(src, rec, all))); return; }
  const r = src === 'live'
    ? { src, decs: G.decs.slice(), sugs: G.sugs.slice(), kinds: G.kinds.slice(), hs: G.human, label: `${G.handNo}局目` }
    : { src, rec, decs: (rec.decs || []).slice(), sugs: (rec.sugs || []).slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: `${whenOf(rec.t)}の${rec.n}局目` };
  if (src === 'past' && !replayOk(rec)) { restoreLive(); flash(noReplayMsg(rec), 5000); return; }
  const diffs = src === 'live' ? realDiffLive() : realDiffRec(rec);
  r.diff = new Set(diffs);
  r.all = !!all;
  const adv = (src === 'live' ? G.adv : rec.adv) || [], autoAt = (i) => adv[i] > 0 && !!(adv[i] & 8);
  r.list = all ? r.kinds.map((k, i) => (k >= 1 && k <= 4 && (!autoAt(i) || r.diff.has(i)) ? i : -1)).filter((i) => i >= 0 && r.decs[i] !== undefined) : diffs;
  if (!r.list.length) {
    if (src === 'past') restoreLive();
    flash(all ? 'この局には、見られる場面がありません' : 'この局は、ミオと違う選択がありません（切り順だけの違いは数えていません）');
    return;
  }
  const kept = evKeep(r);
  r.ev = kept.ev;
  r.pos = all && diffs.length ? Math.max(0, r.list.indexOf(diffs[0])) : 0;
  r.seed = kept.seed;
  const past0 = src === 'past';
  if (!past0) r.fact = handFact();
  closeSheet();
  $('menu').classList.remove('on');
  rv = r;
  document.body.classList.add('review');
  if (past0) { loadPast(rec); r.fact = handFact(); }
  reviewShow(r.pos);
  evRun(r);
}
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
}
function reviewClose(toResult) {
  if (!rv) return;
  const src = rv.src;
  rv.stop = true;
  kaiClose();
  rv = null;
  document.body.classList.remove('review', 'drill');
  if (src === 'past') { restoreLive(); return; }
  putDecs(G.decs);
  ex.api_set_ndecs(G.decs.length);
  S = readState();
  draw();
  if (toResult && S.status === 0) showResult();
}
const evGt = (x, y) => x > y && x - y > 1e-9 * Math.max(Math.abs(x), Math.abs(y));
function evWord(m, se) { const a = Math.abs(m); return a > 0 && evGt(a, 2 * se) ? '確か' : evGt(a, se) ? '傾向' : '誤差の範囲内'; }
function evWordE(e) {
  const { n, sd, sq } = e;
  if (n >= 2 && [n, sd, sq].every(Number.isSafeInteger)) {
    const a = (n - 1) * sd * sd, b = Math.max(0, n * sq - sd * sd);
    if (Number.isSafeInteger(a) && Number.isSafeInteger(4 * b)) return a > 4 * b ? '確か' : a > b ? '傾向' : '誤差の範囲内';
  }
  const { m, se } = evStat(e);
  return evWord(m, se);
}
const evHalfUp = (x) => Math.floor(x + 0.5 + 1e-9 * Math.max(1, x));
const evDig = (se) => evGt(0.5, se) ? 2 : 1;
const evOut = (sign, ma, sa, dg) => { const f = 10 ** dg; return `${ma === 0 ? '' : sign > 0 ? '+' : '−'}${(ma / f).toFixed(dg)}枚（±${(sa / f).toFixed(dg)}）`; };
function evFmt(m, se, dg) {
  dg = dg || evDig(se);
  const f = 10 ** dg;
  return evOut(m, evHalfUp(Math.abs(m) * f), evHalfUp(se * f), dg);
}
function evStat(e) {
  const { n, sd, sq } = e, m = sd / n;
  if (!(n > 1)) return { m, se: 0, v: 0 };
  const ok = [n, sd, sq, n * sq, sd * sd, n * n * (n - 1)].every(Number.isSafeInteger);
  const v = ok ? Math.max(0, n * sq - sd * sd) / (n * n * (n - 1)) : Math.max(0, sq / n - m * m) / (n - 1);
  return { m, se: Math.sqrt(v), v };
}
function evShow(e) {
  const { n, sd, sq } = e, ok = (...x) => x.every(Number.isSafeInteger);
  if (n >= 2 && ok(n, sd, sq, n * sq, sd * sd)) {
    const B = Math.max(0, n * sq - sd * sd), D = n * n * (n - 1);
    if (ok(D, 40000 * B, 400 * Math.abs(sd) + n)) {
      const dg = 4 * B < D ? 2 : 1, f = 10 ** dg, F = 4 * f * f * B;
      const ma = Math.floor((2 * Math.abs(sd) * f + n) / (2 * n));
      let sa = Math.round(Math.sqrt(B / D) * f);
      if (ok((2 * sa + 3) ** 2 * D)) {
        while ((2 * sa + 1) ** 2 * D <= F) sa++;
        while (sa > 0 && (2 * sa - 1) ** 2 * D > F) sa--;
        return { txt: evOut(sd, ma, sa, dg), c: (sd < 0 ? -ma : ma) * (dg === 2 ? 1 : 10), dg };
      }
    }
  }
  const { m, se } = evStat(e), dg = evDig(se), ma = evHalfUp(Math.abs(m) * 10 ** dg);
  return { txt: evFmt(m, se, dg), c: (m < 0 ? -ma : ma) * (dg === 2 ? 1 : 10), dg };
}
const evNo = (e) => (e.n ? '試行が1回だけ' : '試行が1回も成り立たない');
function evText(e, word) {
  if (e && e.done && e.n < 2) return `判定できない（${evNo(e)}）`;
  if (!e || e.n < 2) return '計算中…';
  return `${evShow(e).txt}${e.done ? (word ? '　' + evWordE(e) : '') : '…計算中'}`;
}
function rvMeasures(r, K) {
  const a = r.decs[K], b = r.sugs[K];
  if (a === undefined || b === undefined || b < 0 || tezCode(a)) return false;
  if (sameChoice(a, b, (r.kinds || [])[K] || 1)) return false;
  return !(r.all && !r.diff.has(K));
}
async function evRun(r) { try { await evRun0(r); } catch (e) { engGuard(e); } }
async function evRun0(r) {
  kaiSort(r); klNg(r);
  await evRunAll(r, async (K, x, y, seed) => {
    if (r.stop || rv !== r) return null;
    const o = Array.from(new Int32Array(ex.memory.buffer, evCmp(K, x, y, EV_CHUNK, seed), 6)).concat(Array.from(new Int32Array(ex.memory.buffer, ex.api_evdet() + 16, 48)));
    if (ZANMODE) { zanEvUnit(o); if (r.ev[K]) zanMark(r.ev[K]); } else o.win = evWin();
    await sleep(0);
    return r.stop || rv !== r ? null : o;
  });
}
function rvWords(t) {
  const f = document.createDocumentFragment();
  const put = (w) => {
    const m = w.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (m[1]) f.append(m[1]);
    if (m[2]) f.appendChild([...m[2]].length > 14 ? jpSpan(m[2]) : jpPh(m[2]));
    if (m[3]) f.append(m[3]);
  };
  String(t).replace(/（(紫|金|赤)）/g, '\u0002$1\u0003').replace(/([：、。・]|）(?![のがはをにでともへや])|を切って(?!も)|切り(?![順）のがはをにでともへや]))/g, '$1\u0001').replace(/（/g, '\u0001（').split('\u0001').forEach((w) => {
    if (!w) return;
    w = w.replace(/\u0002/g, '（').replace(/\u0003/g, '）');
    if ([...w.trim()].length > 14) jaCut(w).forEach((x) => { if (x) put(x); }); else put(w);
  });
  return f;
}
function jaCut(s) {
  s = String(s);
  const forced = [];
  if (s.includes('\u0001')) { let t = ''; for (const ch of s) { if (ch === '\u0001') forced.push(t.length); else t += ch; } s = t; }
  const cut = jpCutSet(s);
  forced.forEach((i) => { if (i > 0 && i < s.length) cut.add(i); });
  for (const m of s.matchAll(/\s+(?=[^\s\u3041-\u3096])/g)) { const i = m.index + m[0].length; if (!JT_CLOSE.includes(s[i])) cut.add(i); }
  const parts = [];
  let k = 0;
  [...cut].sort((x, y) => x - y).forEach((i) => { if (i > k) { parts.push(s.slice(k, i)); k = i; } });
  parts.push(s.slice(k));
  return parts.reduce((a, x) => {
    if (a.length && x && [...x.replace(/[）」』]/g, '')].length <= (/[）」』]$/.test(x) ? 2 : 1) && !/\s$/.test(a[a.length - 1])) a[a.length - 1] += x; else a.push(x);
    return a;
  }, []);
}
let nwGroup = 0;
function nwFit(root) {
  if (!root) return;
  const seen = new Set();
  root.querySelectorAll('[data-nwg]').forEach((x) => {
    const g = x.dataset.nwg;
    if (seen.has(g)) return;
    seen.add(g);
    const all = root.querySelectorAll(`[data-nwg="${g}"]`), r = document.createRange();
    r.setStartBefore(all[0]); r.setEndAfter(all[all.length - 1]); r.deleteContents();
    r.insertNode(jpPh(all[0].dataset.nwt, all[0].className.replace('nwx', 'nw')));
  });
  root.querySelectorAll('.nwx[data-ph]').forEach((x) => x.classList.replace('nwx', 'nw'));
  root.querySelectorAll('.nw[data-ph]').forEach((x) => {
    let b = x.parentElement;
    while (b && b !== root && getComputedStyle(b).display === 'inline') b = b.parentElement;
    if (!b || !b.clientWidth) return;
    const cs = getComputedStyle(b), w = b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (vRect(x).width <= w + .5) return;
    const parts = jaCut(x.textContent).filter(Boolean);
    if (parts.length > 1) {
      const g = String(++nwGroup), nodes = [], ys = [];
      parts.forEach((t) => {
        const m = t.match(/^(\s*)([\s\S]*?)(\s*)$/);
        if (m[1]) nodes.push(document.createTextNode(m[1]));
        if (m[2]) { const y = jpPh(m[2], x.className); y.dataset.nwg = g; ys.push(y); nodes.push(y); }
        if (m[3]) nodes.push(document.createTextNode(m[3]));
      });
      if (ys.length) ys[0].dataset.nwt = x.textContent;
      x.replaceWith(...nodes);
      ys.forEach((y) => { if (vRect(y).width > w + .5) y.classList.replace('nw', 'nwx'); });
    } else x.classList.replace('nw', 'nwx');
  });
}
function rvNoteText(e, full) {
  if (e && e.done && e.n < 2) {
    return (e.n ? 'この選択は、シミュレーションが1回しか成り立たなかったので、標準誤差が出せず、差を出していない'
      : 'この場面では、シミュレーションが1回も成り立たなかったので、差を出していない')
      + `（普通は${EV_N}回ずつシミュレーションした平均を出す）。${e.n ? '' : '古い版の局など、今の版では同じ局を打ち直せない場合がある。'}期待値の差の合計にも足さない。`;
  }
  const fin = e && e.done, n = fin ? e.n : EV_N;
  return `「ミオより」の数は、この場面であなたが選んだ場合とミオが選んだ場合の、局の収支の差（あなた − ミオ。枚／局。この後は、どちらもコンピュータが打つ）。`
    + `相手の手牌と山を、捨て牌・鳴きと矛盾しないように作り直して、${fin ? `${n}回ずつシミュレーションした平均${n < EV_N ? `（${EV_N}回のうち、成り立った${n}回）` : ''}` : `${EV_N}回ずつのシミュレーションを目標に計算している（終わると、成り立った回数の平均を出す）`}。作り直す相手の手牌は、リーチしていればテンパイの形、していなければコンピュータどうしの対局でよくあるシャンテン数の形（オープンリーチや役の見えない仕掛けの相手などは、実際の手牌のまま）。`
    + `± は標準誤差で、差が ± の1倍以内は誤差の範囲内（どちらが高いかは分からない）、1〜2倍は傾向、2倍を超えると確か（丸める前の数で決める）。`
    + (full ? `「確か」は、このシミュレーションで差がはっきり出たという意味で、実際の1局の結果を保証するものではない。`
      + `期待値の差の合計（ミオとの比較）は、この局でミオと違う選択のうち、差を出せた選択の差を足したもの（切り順だけの違いと、判定できない選択は足さない。± は選択ごとの ± を合わせたもの）。実際の収支とは違う。`
      : `期待値の差の合計は、この局で差を出せた選択の差を足したもの（± は選択ごとの ± を合わせたもの）。`);
}
function nwUnits(p, text) {
  p.classList.add('jt');
  text.split(/(枚／局|\d+回ずつ|\d+〜\d+倍|\d+倍|シミュレーション)/).forEach((t, j) => { if (t) p.appendChild(j % 2 ? el('span', 'nw', t) : jpText(t)); });
  return p;
}
function rvTotal(r) {
  const evList = r.list.filter((k) => rvMeasures(r, k));
  if (evList.length < 2 || r.back) return null;
  if (r.ng && evList.some((k) => r.ng.has(k))) return ['この局の合計は、比べられない場面があるので出しません'];
  let raw = 0, v2 = 0, n = 0;
  for (const k of evList) { const e = r.ev[k]; if (!e || !e.done) return ['この局の合計は解析中']; if (e.n >= 2) { const x = evStat(e); raw += x.m; v2 += x.v; n++; } }
  return n < 2 ? null : ['この局の合計', evSay(evKind(raw, Math.sqrt(v2), 1000))];
}
function drawReview() {
  const left = $('actl'), right = $('actr'), info = $('info'), land = isLand();
  const K = rv.list[rv.pos], kind = rv.kinds[K];
  const nw = (t, cls) => jpPh(t, 'nw' + (cls ? ' ' + cls : ''));
  const words = rvWords;
  const tot = rvTotal(rv);
  const totEl = (p) => { tot.forEach((t, j) => { if (j) p.append(' '); p.appendChild(nw(t)); }); return p; };
  const measured = rvMeasures(rv, K);
  const hd = info.appendChild(el('p', 'ask'));
  if (land && measured) hd.appendChild(el('span', 'rvq', '？'));
  hd.appendChild(jpSpan(`${rv.turn}巡目${S.status === 2 || (S.status === 3 && S.pfrom >= 0) ? `・${seatName(S.pfrom)}の ${tileLabel(S.ptile)}` : S.status >= 3 ? `・ツモ ${tileLabel(S.ptile)}` : ''}`));
  if (tot && !land) { hd.append('　'); totEl(hd); }
  const anyR = S.players.some((p, i) => i !== rv.hs && p.riichi && !p.open);
  const opt = (code) => (S.status !== 1 || code === undefined || code >= 3000 || !S.opts) ? null : S.opts.tiles.find((v) => v.t === code % 1000) || null;
  const shapeOf = (x) => x ? [shText(x), ukeText(x, true)] : null;
  const shLine = (sp, pre) => { const g = el('span', 'sh'); if (pre) g.appendChild(jpSpan(pre)); g.append(nw(sp[0] + '・'), nw(sp[1])); return g; };
  const side = (cls, who, code, auto, noShape) => {
    const x = opt(code), g = el('div', cls);
    let d = code === undefined ? '' : code === 9999 && tezBa(code, kind || 1) ? '進む' : land ? describe(code, kind).replace('を切ってリーチ', '切りリーチ').replace('を切ってオープンリーチ', '切りオープンリーチ') : describe(code, kind);
    if (auto) { const nm = S.status === 1 && S.opts && !S.opts.any ? '進む' : 'おまかせ'; d = d ? `${nm}（${d}）` : nm; }
    const mv = g.appendChild(el('span', 'mv'));
    mv.appendChild(words(`${who}：${d}`));
    if (x && anyR) { mv.append(' '); mv.appendChild(nw(`放銃率${pmText(x)}`, 'pm')); }
    if (x && !noShape) g.appendChild(shLine(shapeOf(x)));
    return g;
  };
  const asked = rv.back && rv.back.k === K;
  const mioLine = () => {
    if (!asked) return;
    const pt = rvMioParts(rv.back, land);
    if (!pt) return;
    const p = info.appendChild(el('p', 'rvmio'));
    p.appendChild(words(pt.head));
    if (pt.paren) p.appendChild(pt.err ? nw(pt.paren) : words(pt.paren));
    if (pt.only) p.appendChild(el('span', 'ibonly', pt.only));
  };
  if (rv.decs[K] === undefined) {
    const c = (rv.back && rv.back.cands) || [];
    info.appendChild(el('p', 'rvev')).appendChild(words(`対局中に質問した場面${c.length ? `：候補 ${c.map((x) => describe(x, 1)).join('・')}` : ''}`));
    mioLine();
  } else {
    const tez = tezBa(rv.decs[K], kind || 1), auto = !tez && rv.decs[K] === 9999, noBot = tez || rv.sugs[K] === undefined || rv.sugs[K] < 0;
    const ev = el('p', 'rvev');
    if (measured) kaiBox(info, ev);
    else ev.appendChild(words(tez ? '手詰まりの場面です。ミオとは比べません' : auto ? 'おまかせの選択です' : rv.sugs[K] < 0 ? '北を手に残した場面です。ミオとは比べません' : noBot ? 'ミオの選択の記録がありません' : sameChoice(rv.decs[K], rv.sugs[K], kind || 1) ? 'ミオと同じ選択です' : '切り順だけの違い（期待値の差は計算しない）'));
    if (!measured) info.appendChild(ev);
    mioLine();
    const ln = el('div', 'rvline');
    const sa = shapeOf(opt(rv.decs[K])), sb = shapeOf(opt(rv.sugs[K]));
    const same2 = !auto && !noBot && sa && sb && sa.join() === sb.join();
    ln.appendChild(auto ? side('me', 'あなた', rv.sugs[K], true) : side('me', 'あなた', rv.decs[K], false, same2));
    if (!auto && !noBot) ln.appendChild(side('bot', 'ミオ', rv.sugs[K], false, same2));
    if (same2) ln.appendChild(shLine(sa, '両方 '));
    info.appendChild(ln);
  }
  if (tot && land) info.appendChild(totEl(el('p', 'rvtot')));
  if (measured) {
    info.appendChild(nwUnits(el('p', 'rvnote'), kaiHelp()));
  }
  const rec0 = reviewRec(), aid = rec0 ? askId(rec0.sid || G.sid, rec0.n, K) : '';
  const prev = btn(land ? '◀' : '◀ 前', 'ghost', () => reviewShow(rv.pos - 1), rv.pos === 0);
  const next = btn(land ? '▶' : '次 ▶', 'ghost', () => reviewShow(rv.pos + 1), rv.pos >= rv.list.length - 1);
  if (land) { prev.setAttribute('aria-label', '前の場面'); next.setAttribute('aria-label', '次の場面'); prev.classList.add('rvarrow'); next.classList.add('rvarrow'); }
  left.append(prev, next);
  const exitTo = land ? newSeat() ? left : (document.querySelector('#bandL .bl1') || right) : right;
  const exit = (b) => { if (land) b.classList.add('rvexit'); exitTo.appendChild(b); };
  if (rv.back) {
    const back = rv.back;
    (land ? left : right).appendChild(btn(land ? '解説へ' : '解説に戻る', 'call', () => { reviewClose(false); openAnswer(back); }));
    exit(btn('おわる', 'pass', () => reviewClose(true)));
    return;
  }
  const askedId = !!(rec0 && askOf(aid, rec0, K));
  (land ? left : right).appendChild(btn(askedId ? '質問済み' : '質問する', 'ghost', openAsk, askedId || !db));
  exit(btn(rv.src === 'live' ? '‹ 結果' : 'おわる', 'pass', () => reviewClose(true)));
}
const DRILL_KEY = 'rocket5_drill';
function drillDone() { try { return JSON.parse(localStorage.getItem(DRILL_KEY) || '{}') || {}; } catch (e) { return {}; } }
function drillSave(id, v) { try { const r = drillDone(); r[id] = v; localStorage.setItem(DRILL_KEY, JSON.stringify(r)); } catch (e) {   } }
function drillCands() {
  const out = [];
  viewHands().forEach((h) => {
    if (!h || !Array.isArray(h.decs) || !Array.isArray(h.sugs) || !Array.isArray(h.pol) || !Array.isArray(h.seed)) return;
    realDiffRec(h).forEach((K) => {
      const kind = (h.kd || [])[K] || 1, a = h.decs[K], b = h.sugs[K];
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
  let nAll = ok.length, nEng = 0, nOld = 0;
  for (let tries = 0; tries < 20; tries++) {
    const useFresh = fresh.length > 0, pool = useFresh ? fresh : ok;
    if (!pool.length) break;
    const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const rec = Object.assign({}, c.h, { pol: c.h.pol.slice() });
    rec.pol[c.h.hs | 0] = curStart.pol[G.human];
    if (BAD_REPLAY.has(recKey(c.h)) || BAD_REPLAY.has(recKey(rec))) { nEng++; nAll--; continue; }
    if (!replayOk(c.h)) { drillSave(drillIdOf(c), { bad: 1 }); nOld++; nAll--; continue; }
    rv = { src: 'past', rec, decs: rec.decs.slice(), sugs: rec.sugs.slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: `${whenOf(rec.t)}の${rec.n}局目`, list: [c.K], pos: 0, ev: {},
      seed: evSeed(rec.seed), quiz: { ans: null, id: drillIdOf(c), nAll, nLeft: useFresh ? fresh.length : 0 } };
    loadPast(rec);
    reviewShow(0);
    const kind = rv.kinds[c.K] || 1;
    const has = (code) => S.opts && S.opts.tiles.some((v) => v.t === code && v.can);
    if ((kind === 1 && S.status === 1 && S.opts) || (kind === 2 && S.status === 2)) {
      const now = botCode();
      if (sameChoice(rv.decs[c.K], now, kind)) { drillSave(rv.quiz.id, { same: 1 }); nAll--; continue; }
      if (kind === 2 || (has(rv.decs[c.K]) && now < 1000 && has(now))) {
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
  flash(nEng ? `問題を出せませんでした。エンジンに異常が起きた局は、ページを開き直すまで出しません${nOld ? '（ほかは古い版の局のようです）' : ''}` : '問題を出せませんでした（記録が古い版の局だけのようです）', nEng ? 5000 : undefined);
  openLobby();
}
function drillTap(x) {
  if (!rv || !rv.quiz || rv.quiz.ans !== null) return;
  if (performance.now() - handChangedAt < 320) return;
  if (!x.o.can) { flash('その牌は切れません'); return; }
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
async function drillEval(r) { try { await drillEval0(r); } catch (e) { engGuard(e); } }
async function drillEval0(r) {
  const K = r.list[0];
  const jobs = [['old', r.decs[K], 0]];
  if (!r.quiz.sameBot && !r.quiz.sameOld) jobs.push(['now', r.quiz.ans, 5]);
  for (const [key, code, salt] of jobs) {
    const acc = r.quiz[key] = { n: 0, sd: 0, sq: 0, done: false };
    for (let c = 0; c < EV_N / EV_CHUNK; c++) {
      if (r.stop || rv !== r) return;
      const p = evCmp(K, code, r.sugs[K], EV_CHUNK, (r.seed + K * 7919 + c * 104729 + salt) >>> 0);
      const o = new Int32Array(ex.memory.buffer, p, 6);
      acc.n += o[0]; acc.sd += o[3]; acc.sq += o[4];
      if (c === EV_N / EV_CHUNK - 1) acc.done = true;
      if (rv === r) drawActions();
      await sleep(0);
    }
  }
}
function drillStat(e) {
  const { m, v } = evStat(e);
  return { m, v, w: evWordE(e), small: Math.abs(evShow(e).c) < 100 };
}
const SIM_SURE = 'シミュレーションでは、';
function drillVerdict(q, kind) {
  const e = q.old, w = kind === 2 ? '選択' : '打牌';
  if (!e || !e.done) return '';
  if (e.n < 2) return `実戦の${w}とミオの差は判定できません（${evNo(e)}）`;
  const a = drillStat(e);
  const sm = (x) => x.small ? '（差は1枚未満と小さい）' : '';
  if (q.sameBot) {
    if (a.w === '誤差の範囲内') return `ミオと同じ${w}。実戦との差は誤差の範囲内で、どちらの期待値が高いかは分かりません`;
    if (a.w === '傾向') return `ミオと同じ${w}。${a.m < 0 ? '実戦より' : '実戦のほうが'}期待値が高い傾向ですが、確かとまでは言えません`;
    return a.m < 0 ? `正解。${SIM_SURE}実戦の${w}より、期待値が確かに高い結果でした` + sm(a) : `${SIM_SURE}実戦の${w}のほうが、期待値が確かに高い結果でした（ミオのミスかもしれません${a.small ? '。差は1枚未満と小さい' : ''}）`;
  }
  if (q.sameOld) {
    if (a.w === '誤差の範囲内') return `実戦と同じ${w}。ミオとの差は誤差の範囲内で、どちらの期待値が高いかは分かりません`;
    if (a.w === '傾向') return `実戦と同じ${w}。${a.m > 0 ? 'ミオより' : 'ミオのほうが'}期待値が高い傾向ですが、確かとまでは言えません`;
    return (a.m > 0 ? `正解。${SIM_SURE}ミオより期待値が確かに高い結果でした` : `${SIM_SURE}ミオのほうが、期待値が確かに高い結果でした`) + sm(a);
  }
  const n2 = q.now;
  if (!n2 || !n2.done) return '';
  if (n2.n < 2) return `今回の${w}とミオの差は判定できません（${evNo(n2)}）`;
  const b = drillStat(n2);
  const d = b.m - a.m, se2 = Math.sqrt(a.v + b.v);
  const vsOld = evWord(d, se2) === '確か' ? `。今回は実戦より、期待値が確かに${d > 0 ? '高く' : '低く'}なりました` : '';
  if (b.w === '誤差の範囲内') return 'ミオとの差は誤差の範囲内で、どちらの期待値が高いかは分かりません' + vsOld;
  if (b.w === '傾向') return `${b.m > 0 ? 'ミオより' : 'ミオのほうが'}期待値が高い傾向ですが、確かとまでは言えません` + vsOld;
  return (b.m > 0 ? `${SIM_SURE}ミオより期待値が確かに高い結果でした` : `${SIM_SURE}ミオのほうが、期待値が確かに高い結果でした`) + sm(b) + vsOld;
}
function drawDrill() {
  const left = $('actl'), right = $('actr'), info = $('info');
  const r = rv, K = r.list[0], kind = r.kinds[K] || 1, q = r.quiz, w = kind === 2 ? '選択' : '打牌';
  info.appendChild(el('p', 'ask', `${r.turn}巡目${S.status === 2 ? `・${seatName(S.pfrom)}の ${tileLabel(S.ptile)}` : ''}`));
  if (q.ans === null) {
    info.appendChild(el('p', 'hint', kind === 2 ? 'ポンしますか？' : 'どれを切りますか？（牌を選んで、もう一度押すと答えます）'));
    if (kind === 2) { right.appendChild(btn('ポン', 'call', () => drillAnswer(1))); right.appendChild(btn('スルー', 'pass suru', () => drillAnswer(0))); }
    left.appendChild(btn('おわる', 'ghost', drillClose));
    left.appendChild(btn('次の問題へ', 'ghost', drillStart));
    return;
  }
  const anyR = S.players.some((p, i) => i !== r.hs && p.riichi && !p.open);
  const detail = (code) => {
    if (S.status !== 1 || code >= 3000 || !S.opts) return '';
    const x = S.opts.tiles.find((v) => v.t === code % 1000);
    if (!x) return '';
    return `（${shText(x)}・${ukeText(x, true)}${anyR ? `・放銃率${pmText(x)}` : ''}）`;
  };
  const vt = drillVerdict(q, kind) || '期待値の差を計算中…', vp = info.appendChild(el('p', 'drillv')), vj = vt.indexOf(SIM_SURE);
  if (vj >= 0 && isLand()) { vp.append(rvWords(vt.slice(0, vj)), el('span', 'ibonly', SIM_SURE), rvWords(vt.slice(vj + SIM_SURE.length))); }
  else vp.appendChild(rvWords(vt));
  info.appendChild(el('p', 'rvev')).appendChild(rvWords(`ミオとの差：実戦の${w} ${evText(q.old)}${!q.sameBot && !q.sameOld ? `・今回の${w} ${evText(q.now)}` : ''}`));
  const ln = el('div', 'rvline');
  ln.appendChild(el('span', 'now')).appendChild(rvWords(`今回：${describe(q.ans, kind)}${q.sameBot ? '（ミオと同じ）' : q.sameOld ? '（実戦と同じ）' : detail(q.ans)}`));
  ln.appendChild(el('span', 'me')).appendChild(rvWords(`実戦：${describe(r.decs[K], kind)}${detail(r.decs[K])}`));
  ln.appendChild(el('span', 'bot')).appendChild(rvWords(`ミオ：${describe(r.sugs[K], kind)}${detail(r.sugs[K])}`));
  info.appendChild(ln);
  left.appendChild(btn('おわる', 'ghost', drillClose));
  (isLand() ? left : right).appendChild(btn('次の問題', 'call', drillStart));
}
function drillClose() {
  if (!rv) return;
  rv.stop = true;
  rv = null;
  document.body.classList.remove('review', 'drill');
  restoreLive();
  openLobby();
}
const AUTO_N = 400, AUTO_MIN = 3, AUTO_Z = 2.5;
const AUTO_DEF = '私と違う選択のうち、差が大きそうな場面を選んでいます。どちらの期待値が高いかは、解析が終わってからお話しします。';
let AUTO = { hand: -1, key: '', list: [], res: {}, big: [], neg: [], running: false, done: false, token: 0, prompted: false };
function autoKey() { return [G.sid, G.handNo, (G.seed || []).join('.'), G.decs.join(','), G.sugs.join(',')].join('|'); }
const EVW_SRC = `let ex=null;onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){const mod=await WebAssembly.compile(m.bytes);ex=(await WebAssembly.instantiate(mod,{})).exports;ex.__wasm_call_ctors();ex.api_init();const s=m.st;
ex.api_set_open3_compat(0);for(let i=0;i<3;i++)ex.api_set_policy(i,s.pol[i]);ex.api_set_evpol(Number.isInteger(s.ep)?s.ep:-1);ex.api_set_manual_north(s.mn);ex.api_hand_start(s.seed[0],s.seed[1],s.d,s.h,s.k,s.human);
new Int32Array(ex.memory.buffer,ex.api_decs(),s.decs.length).set(s.decs);const r=ex.api_set_ndecs(s.decs.length);if(r!==0)throw new Error('replay '+r);postMessage({ok:1});}
else if(m.t==='ev'){const p=ex.api_evcmp(m.a[0],m.a[1],m.a[2],m.a[3],m.a[4]);postMessage({ok:1,o:Array.from(new Int32Array(ex.memory.buffer,p,6))});}
}catch(err){postMessage({ok:0,err:String(err&&err.message||err)});}};`;
const EVW_WAIT = 15000;
let evwOff = false;
function evwFail(at, e) {
  if (evwOff) return;
  evwOff = true;
  engLog({ k: 'evw', at, msg: String((e && e.message) || e).slice(0, 120) });
}
async function evwOpen(decs) {
  if (evwOff || pastLoaded || !engBytes || !decs.length) return null;
  let w, url;
  try {
    url = URL.createObjectURL(new Blob([EVW_SRC], { type: 'text/javascript' }));
    w = new Worker(url);
  } catch (e) { if (url) URL.revokeObjectURL(url); evwFail('new', e); return null; }
  const h = { dead: false, wait: null };
  const settle = (ok, v) => { const q = h.wait; if (!q) return; h.wait = null; clearTimeout(q.tm); if (ok) q.res(v); else q.rej(v); };
  w.onmessage = (e) => { const d = e.data; if (d && d.ok) settle(true, d); else settle(false, new Error((d && d.err) || 'bad reply')); };
  w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); settle(false, new Error((e && e.message) || 'worker error')); };
  h.ask = (m) => new Promise((res, rej) => {
    if (h.dead) { rej(new Error('closed')); return; }
    h.wait = { res, rej, tm: setTimeout(() => settle(false, new Error('timeout')), EVW_WAIT) };
    try { w.postMessage(m); } catch (e) { settle(false, e); }
  });
  h.close = () => { if (h.dead) return; h.dead = true; settle(false, new Error('closed')); try { w.terminate(); } catch (e) {   } URL.revokeObjectURL(url); };
  const st = { seed: [G.seed[0], G.seed[1]], pol: evSeatPol(curStart.pol.slice(0, 3), G.human, decs), mn: curStart.mn | 0, d: curStart.d, h: curStart.h, k: curStart.k, human: G.human, ep: evPolOf(curStart.pol, G.human), decs };
  try { await h.ask({ t: 'boot', bytes: engBytes, st }); } catch (e) { h.close(); evwFail('boot', e); return null; }
  return h;
}
const BG_KEY = 'rocket5_bg', BG_MAX = 60, BG_DAYS = 7, BG_LAG = 120, BG_FAILS = 3;
const BGW_SRC = `let ex=null;const st=()=>new Int32Array(ex.memory.buffer,ex.api_state(),${ST.SIZE});onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){const mod=await WebAssembly.compile(m.bytes);ex=(await WebAssembly.instantiate(mod,{})).exports;ex.__wasm_call_ctors();ex.api_init();postMessage({ok:1});}
else if(m.t==='hand'){const s=m.st;ex.api_set_open3_compat(0);for(let i=0;i<3;i++)ex.api_set_policy(i,s.pol[i]);ex.api_set_evpol(Number.isInteger(s.ep)?s.ep:-1);ex.api_set_manual_north(s.mn);ex.api_hand_start(s.seed[0],s.seed[1],s.d,s.h,s.k,s.hs);
new Int32Array(ex.memory.buffer,ex.api_decs(),s.decs.length).set(s.decs);const r=ex.api_set_ndecs(s.decs.length);const a=st();
if(r<0||a[${ST.STATUS}]!==0||a[${ST.DECPOS}]!==s.decs.length||[0,1,2].some((i)=>a[${ST.DELTA}+i]!==s.delta[i]))postMessage({ok:1,bad:1});else postMessage({ok:1});}
else if(m.t==='ev'){const p=ex.api_evcmp(m.a[0],m.a[1],m.a[2],m.a[3],m.a[4]);const o=Array.from(new Int32Array(ex.memory.buffer,p,6));
postMessage({ok:1,o:m.d?o.concat(Array.from(new Int32Array(ex.memory.buffer,ex.api_evdet()+16,48))):o,d:m.det&&ex.api_evdet?Array.from(new Int32Array(ex.memory.buffer,ex.api_evdet(),52)):null,mb:ex.memory.buffer.byteLength/1048576});}
else if(m.t==='at'){const r=ex.api_set_ndecs(m.K),a=st(),h=a[${ST.HUMAN}];const q={ok:1,st:r<0?-1:a[${ST.STATUS}],ri:[0,1,2].some((i)=>i!==h&&(a[${ST.PLAYER}+i*${ST.PL_SIZE}+${ST.P_FLAGS}]&5)!==0)};ex.api_set_ndecs(m.n);postMessage(q);}
}catch(err){postMessage({ok:0,trap:err instanceof WebAssembly.RuntimeError?1:0,err:String(err&&err.message||err)});}};`;
const bgInt = (x) => Number.isInteger(x), bgN = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
const bgLoad = () => { let o = null; try { o = JSON.parse(localStorage.getItem(BG_KEY) || 'null'); } catch (e) {   } return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; };
const BG = { s: bgLoad(), loop: false, w: null, cur: '', part: new Map(), res: new Map(), bad: new Set(), fresh: new Set(), dead: false, nextTry: 0, quiet: 0, resting: '', rafAt: 0, saver: false, mb: 0, live: null };
function bgSave() { if (!WRITER) return; try { localStorage.setItem(BG_KEY, JSON.stringify(BG.s)); } catch (e) {   } }
const bgOn = () => BG.s.on === 1 && !window.PSET_ONLY && canWrite() && !YIELDING;
function bgOk(rec) {
  const ints = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(bgInt);
  return !!rec && rec.e === ENGINE_VER && ints(rec.seed, 2) && ints(rec.pol, 3) && ints(rec.decs) && rec.decs.length > 0 && rec.decs.length < 400 && ints(rec.delta, 3)
    && Array.isArray(rec.sugs) && Array.isArray(rec.kd) && [rec.d, rec.h, rec.k, rec.hs].every(bgInt) && rec.hs >= 0 && rec.hs < 3;
}
const bgList = (rec) => diffIdx(rec.decs, rec.sugs, rec.kd).filter((k) => bgInt(rec.sugs[k]) && !(Array.isArray(rec.tv) && rec.tv.includes(k)));
const bgAe = (rec, K) => aeRows(rec).find((a) => a[0] === K) || null;
const bgLeft = (rec, key) => { const m = BG.res.get(key); return bgList(rec).filter((K) => !bgAe(rec, K) && !(m && m.has(K))); };
const bgIsBad = (key) => BG.bad.has(key) || BAD_REPLAY.has(key) || (Array.isArray(BG.s.bad) && BG.s.bad.includes(bgHash(key)));
function bgRecs() {
  const out = [], seen = new Set(), from = Math.max(bgN(BG.s.since), Date.now() - BG_DAYS * 864e5), v = viewer();
  for (let i = ARCH.hands.length - 1, n = 0; i >= 0 && n < BG_MAX; i--) {
    const rec = ARCH.hands[i];
    if (!rec || typeof rec !== 'object' || !(Date.parse(rec.t) >= from) || (rec.o && rec.o !== v)) continue;
    n++;
    if (!bgOk(rec)) continue;
    const key = recKey(rec);
    if (seen.has(key) || bgIsBad(key)) continue;
    seen.add(key);
    out.push({ rec, key });
  }
  return out;
}
function bgWait() { return bgRecs().map((x) => ({ rec: x.rec, key: x.key, ks: bgLeft(x.rec, x.key) })).filter((x) => x.ks.length); }
const bgSeed = (key, K) => { let x = 2166136261; const t = key + '#' + K; for (let i = 0; i < t.length; i++) x = Math.imul(x ^ t.charCodeAt(i), 16777619) >>> 0; return x & 0x3fffffff; };
function bgClose() { const w = BG.w; BG.w = null; BG.cur = ''; if (w) w.close(); if (BG.s.busy) { BG.s.busy = 0; BG.s.row = 0; bgSave(); } }
function bgFail(at, e) {
  bgClose();
  BG.s.fail = bgN(BG.s.fail) + 1; bgSave();
  engLog({ k: 'bg', at, msg: String((e && e.message) || e).slice(0, 120) });
  BG.nextTry = Date.now() + 60000;
  if (++BG.fails >= BG_FAILS) { BG.dead = true; bgFallback(); }
}
BG.fails = 0;
function bgFallback() {
  if (!BG.live) return;
  BG.live = null;
  if (AUTO.running) { AUTO.running = false; if (S && S.status === 0 && !engDown) autoEv(); }
}
async function bgOpen() {
  let w, url;
  try { url = URL.createObjectURL(new Blob([BGW_SRC], { type: 'text/javascript' })); w = new Worker(url); }
  catch (e) { if (url) URL.revokeObjectURL(url); bgFail('new', e); return false; }
  const o = { dead: false, wait: null };
  const settle = (ok, v) => { const q = o.wait; if (!q) return; o.wait = null; clearTimeout(q.tm); if (ok) q.res(v); else q.rej(v); };
  w.onmessage = (e) => { const d = e.data || {}; if (d.ok) settle(true, d); else settle(false, Object.assign(new Error(d.err || 'bad reply'), { trap: d.trap })); };
  w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); settle(false, new Error((e && e.message) || 'worker error')); };
  o.ask = (m) => new Promise((res, rej) => {
    if (o.dead) { rej(new Error('closed')); return; }
    o.wait = { res, rej, tm: setTimeout(() => settle(false, new Error('timeout')), EVW_WAIT) };
    try { w.postMessage(m); } catch (e) { settle(false, e); }
  });
  o.close = () => { if (o.dead) return; o.dead = true; settle(false, new Error('closed')); try { w.terminate(); } catch (e) {   } URL.revokeObjectURL(url); };
  BG.w = o; BG.cur = ''; BG.s.busy = 1; bgSave();
  try { await o.ask({ t: 'boot', bytes: engBytes }); return BG.w === o; } catch (e) { if (BG.w === o) bgFail('boot', e); return false; }
}
function bgRest() {
  if (engDown) return 'op';
  if (BG.saver) return 'pw';
  if (Date.now() < BG.quiet) return 'op';
  return '';
}
['pointerdown', 'keydown'].forEach((t) => document.addEventListener(t, () => { if (BG.loop) BG.quiet = Math.max(BG.quiet, Date.now() + 300); }, true));
async function bgPower() {
  BG.rafAt = Date.now();
  const ts = [];
  await new Promise((res) => { const tm = setTimeout(res, 1500), f = (t) => { ts.push(t); if (ts.length > 12) { clearTimeout(tm); res(); } else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const d = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b);
  let low = d.length >= 12 && d[2] >= 30 && d[9] <= 37;
  try { if (navigator.getBattery) { const b = await navigator.getBattery(); if (!b.charging && b.level < .2) low = true; } } catch (e) {   }
  BG.saver = low;
}
function bgRestIn(why) { if (BG.resting === why) return; BG.resting = why; if (why) { const r = BG.s.rest = BG.s.rest && typeof BG.s.rest === 'object' ? BG.s.rest : {}; r[why] = bgN(r[why]) + 1; } bgDraw(); }
function bgKick() { if (!BG.loop && bgOn() && !BG.dead && GAME_READY && engBytes) bgLoop().catch((e) => { console.error('bg', e); bgClose(); }); }
async function bgLoop() {
  BG.loop = true;
  try {
    while (bgOn() && !BG.dead && document.visibilityState !== 'hidden') {
      if (Date.now() < BG.nextTry) { await sleep(500); continue; }
      if (Date.now() - BG.rafAt > 30000) await bgPower();
      const why = bgRest();
      if (why) { bgRestIn(why); if (why === 'pw') bgClose(); await sleep(why === 'pw' ? 1000 : 100); continue; }
      bgRestIn('');
      const job = bgWait()[0] || yasWait()[0];
      if (!job) break;
      if (!BG.w && !(await bgOpen())) continue;
      await (job.y ? yasStep(job) : bgStep(job));
      bgDraw();
      const t0 = performance.now(); await sleep(30);
      if (performance.now() - t0 - 30 > BG_LAG) BG.quiet = Math.max(BG.quiet, Date.now() + 800);
    }
  } finally { BG.loop = false; if (BG.resting) BG.resting = ''; bgClose(); bgDraw(); }
}
async function bgLoad1(w, rec, key) {
  if (BG.cur === key) return true;
  const a = await w.ask({ t: 'hand', st: { seed: [rec.seed[0] >>> 0, rec.seed[1] >>> 0], pol: evSeatPol(rec.pol, rec.hs | 0, rec.decs), ep: evPolRec(rec), mn: (rec.mn | 0) & 3, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, decs: rec.decs, delta: rec.delta } });
  if (a.bad) { bgBad(key); return false; }
  if (BG.w !== w) return false;
  BG.cur = key;
  return true;
}
async function bgStep(job) {
  const { rec, key } = job, K = job.ks[0], w = BG.w, id = key + '#' + K, t0 = performance.now();
  try {
    if (!(await bgLoad1(w, rec, key))) return;
    const p = BG.part.get(id) || { c: 0, n: 0, sd: 0, sq: 0, ms: 0 };
    const a = await w.ask({ t: 'ev', a: [K, rec.decs[K], rec.sugs[K], EV_CHUNK, (bgSeed(key, K) + p.c * 104729) >>> 0] }), o = a.o;
    p.c++; p.n += o[0]; p.sd += o[3]; p.sq += o[4]; p.ms += performance.now() - t0; BG.mb = a.mb;
    BG.part.set(id, p);
    if (p.c < AUTO_N / EV_CHUNK) return;
    BG.part.delete(id);
    const m = p.n ? p.sd / p.n : 0, se = p.n > 1 ? Math.sqrt(Math.max(0, p.sq / p.n - m * m) / (p.n - 1)) : 99;
    if (!BG.res.has(key)) BG.res.set(key, new Map());
    BG.res.get(key).set(K, { m, se, n: p.n, sd: p.sd, sq: p.sq }); BG.fresh.add(key);
    BG.s.ms = bgN(BG.s.ms) + p.ms; BG.s.kn = bgN(BG.s.kn) + 1;
    if (job.ks.length === 1) { BG.s.hn = bgN(BG.s.hn) + 1; bgStore(); }
    bgSave();
    bgShow(key);
  } catch (e) {
    if (BG.w !== w || w.dead) return;
    if (e.trap) { bgBad(key); bgClose(); return; }
    bgFail('ev', e);
  }
}
const bgHash = (key) => bgSeed(key, 'x');
function bgBad(key) { BG.bad.add(key); BG.s.bad = (Array.isArray(BG.s.bad) ? BG.s.bad : []).concat(bgHash(key)).slice(-40); BG.res.delete(key); BG.fresh.delete(key); BG.s.skip = bgN(BG.s.skip) + 1; bgSave(); if (BG.live === key) bgFallback(); }
function bgStore() {
  if (!BG.fresh.size) return;
  const r1 = (x) => Math.round(x * 10) / 10, sids = new Set([...BG.fresh].map((k) => k.slice(0, k.indexOf('|')))), chunks = new Map(), found = new Set();
  for (const rec of ARCH.hands) {
    if (!rec || !sids.has(String(rec.sid || '')) || !bgOk(rec)) continue;
    const key = recKey(rec);
    if (!BG.fresh.has(key)) continue;
    found.add(key);
    let ae = Array.isArray(rec.ae) ? rec.ae.filter((a) => Array.isArray(a)) : [], add = 0;
    (BG.res.get(key) || new Map()).forEach((v, K) => { if (!bgAe(rec, K)) { ae = ae.filter((a) => a[0] !== K); ae.push(aeRow(rec, K, r1(v.m), r1(v.se), v.n)); add++; } });
    if (!add) continue;
    ae.sort((a, b) => a[0] - b[0]);
    rec.ae = ae;
    markDirty(rec.sid, rec.c, rec.o || '');
    chunks.set(`${rec.sid}|${rec.c}|${rec.o || ''}`, rec);
  }
  found.forEach((k) => BG.fresh.delete(k));
  while (BG.res.size > 20) { const k = BG.res.keys().next().value; BG.res.delete(k); BG.fresh.delete(k); }
  if (!chunks.size) return;
  saveArchive();
  chunks.forEach((rec) => { if (rec.o && rec.o === ownerOf(db) && sendOk(db) && isDirty(rec.sid, rec.c, rec.o)) writeChunk(rec.sid, rec.c); });
}
function bgShow(key) {
  if (BG.live !== key || AUTO.key !== autoKey()) return;
  const rec = liveRec(G.handNo, G.seed), m = BG.res.get(key);
  if (!rec || recKey(rec) !== key) return;
  let fresh = false;
  for (const K of AUTO.list) {
    if (AUTO.res[K]) continue;
    const a = bgAe(rec, K), v = (m && m.get(K)) || (a ? { m: +a[1], se: +a[2], n: a[3] } : null);
    if (!v) continue;
    AUTO.res[K] = v;
    if (Math.abs(v.m) >= AUTO_MIN && Math.abs(v.m) >= AUTO_Z * v.se && !AUTO.big.includes(K)) { AUTO.big.push(K); fresh = true; if (v.m < 0) AUTO.neg.push(K); }
  }
  AUTO.done = AUTO.list.every((K) => AUTO.res[K]); AUTO.running = !AUTO.done;
  if (AUTO.done) BG.live = null;
  drawAutoAlert(fresh);
}
function bgAuto() {
  if (!bgOn() || BG.dead || !S || S.status !== 0 || engDown) return false;
  const rec = liveRec(G.handNo, G.seed);
  if (!rec || !bgOk(rec) || !(Date.parse(rec.t) >= bgN(BG.s.since))) return false;
  const key = recKey(rec);
  if (bgIsBad(key)) return false;
  AUTO = { hand: G.handNo, key: autoKey(), list: bgList(rec), res: {}, big: [], neg: [], running: true, done: false, token: ++AUTO.token, prompted: false, decs: rec.decs.slice(), sugs: rec.sugs.slice(), kinds: rec.kd.slice(), turns: (G.turns || []).slice() };
  BG.live = key;
  bgShow(key);
  bgKick();
  return true;
}
function bgDraw() {
  const p = $('bgst');
  if (!p || !$('menu').classList.contains('on')) return;
  $('bgsw').checked = BG.s.on === 1;
  $('yassw').checked = yasOn();
  p.hidden = BG.s.on !== 1 && !BG.s.auto;
  if (p.hidden) return;
  const s = BG.s, r = s.rest && typeof s.rest === 'object' ? s.rest : {}, sec = (x) => (x / 1000).toFixed(1) + '秒';
  const n = s.on === 1 ? bgWait().length : 0;
  const now = s.on !== 1 ? '止めました（計算の途中で画面が2回続けて閉じたため）' : BG.dead ? '停止中（起動に失敗。開き直すと、もう一度試します）' : BG.resting === 'pw' ? '休み中（省電力の見込み）' : BG.loop && n ? '計算中' : n ? '待ち' : '残りなし';
  const row = (a, b) => { const d = el('div', 'bgrow'); d.appendChild(el('span', '', a)); d.appendChild(el('b', '', b)); return d; };
  p.replaceChildren(
    row('いま', now), row('残りの局', `${n}局`),
    row('1局あたり', s.hn ? `${sec(bgN(s.ms) / s.hn)}（${s.hn}局）` : 'まだ'), row('1場面あたり', s.kn ? `${sec(bgN(s.ms) / s.kn)}（${s.kn}場面）` : 'まだ'),
    ...(yasOn() ? [row('ひと休み', yasStat())] : []),
    row('休み', `操作 ${bgN(r.op)}回・離れた ${bgN(r.aw)}回・省電力 ${bgN(r.pw)}回`), row('起動や計算の失敗', `${bgN(s.fail)}回`),
    row('途中で画面が閉じた', `${bgN(s.crash)}回`), row('計算できない局', `${bgN(s.skip)}局`),
    row('端末', `${innerWidth}×${innerHeight}・${APP_DEV ? `${APP_DEV}（もとは ${APP_VER}）` : APP_VER}・${ENGINE_VER}${BG.mb ? '・' + Math.round(BG.mb) + 'MB' : ''}`));
}
function bgSet(on) {
  if (on) { BG.s = { on: 1, since: Date.now() }; BG.dead = false; BG.fails = 0; BG.nextTry = 0; bgSave(); bgKick(); }
  else { BG.s.on = 0; BG.s.auto = 0; bgStore(); bgClose(); bgSave(); bgFallback(); }
  bgDraw();
}
function bgBoot() {
  YAS.s = yasLoad();
  BG.s = bgLoad();
  if (BG.s.on !== 1 || !WRITER) return;
  if (BG.s.busy) { BG.s.busy = 0; BG.s.crash = bgN(BG.s.crash) + 1; BG.s.row = bgN(BG.s.row) + 1; if (BG.s.row >= 2) { BG.s.on = 0; BG.s.auto = 1; } }
  bgSave();
  bgKick();
}
const YAS_KEY = 'rocket5_yas', YAS_N = 2000, YAS_MAX = 3, YAS_EVERY = 10, YAS_CAP = 200, YAS_RUNS = 2, YAS_Z = 3.5;
const YAS_RIICHI = false;
const yasLoad = () => { let o = null; try { o = JSON.parse(localStorage.getItem(YAS_KEY) || 'null'); } catch (e) {   } if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; if (!o.items || typeof o.items !== 'object' || Array.isArray(o.items)) o.items = {}; return o; };
const YAS = { s: yasLoad(), v: null, runs: new Map() };
const yasOn = () => YAS.s.on === 1 && BG.s.on === 1;
function yasSave() {
  if (!WRITER) return;
  const ks = Object.keys(YAS.s.items);
  if (ks.length > YAS_CAP) { const live = new Set(yasCands().map((c) => c.id)), old = ks.filter((k) => !live.has(k));
    old.sort((a, b) => bgN((YAS.s.items[a] || {}).at) - bgN((YAS.s.items[b] || {}).at)).slice(0, ks.length - YAS_CAP).forEach((k) => delete YAS.s.items[k]); }
  try { localStorage.setItem(YAS_KEY, JSON.stringify(YAS.s)); } catch (e) {   }
}
const yasBig = (m, se) => Math.abs(m) >= AUTO_MIN && Math.abs(m) >= AUTO_Z * se;
const yasId = (rec, K) => [rec.sid || '', rec.n, rec.seed.join('.'), rec.e, ENGINE_VER, K].join('|');
const yasItem = (id) => { const x = YAS.s.items[id]; return x && typeof x === 'object' && typeof x.st === 'string' ? x : null; };
function yasCands() {
  const out = [];
  if (!yasOn()) return out;
  bgRecs().forEach(({ rec, key }) => bgList(rec).forEach((K) => { const a = bgAe(rec, K); if (a && yasBig(+a[1], +a[2])) out.push({ rec, key, K, id: yasId(rec, K), one: +a[1] }); }));
  return out;
}
function yasWait() { return yasCands().filter((c) => { const x = yasItem(c.id); return (!x || (x.st === 'ri' && YAS_RIICHI)) && (YAS.runs.get(c.id) || 0) < YAS_RUNS; }).map((c) => Object.assign({ y: 1 }, c)); }
function yasPut(c, x) { YAS.runs.set(c.id, (YAS.runs.get(c.id) || 0) + 1); YAS.s.items[c.id] = Object.assign({ at: Date.now() }, x); yasSave(); }
async function yasStep(c) {
  const { rec, key, K } = c, w = BG.w, id = key + '#2#' + K, t0 = performance.now();
  try {
    if (!(await bgLoad1(w, rec, key))) return;
    let p = BG.part.get(id);
    if (!p) {
      const q = await w.ask({ t: 'at', K, n: rec.decs.length });
      if (BG.w !== w) return;
      if (q.st !== 1 && q.st !== 2) { yasPut(c, { st: 'bad' }); return; }
      if (q.ri && !YAS_RIICHI) { yasPut(c, { st: 'ri' }); return; }
      p = { c: 0, n: 0, sd: 0, sq: 0, ms: 0, d: null, y: { ch: [], cnt: new Array(16).fill(0) } };
      BG.part.set(id, p);
    }
    const a = await w.ask({ t: 'ev', det: 1, a: [K, rec.decs[K], rec.sugs[K], EV_CHUNK, (bgSeed(key, '2:' + K) + p.c * 104729) >>> 0] }), o = a.o;
    p.n += o[0]; p.sd += o[3]; p.sq += o[4]; p.ms += performance.now() - t0; BG.mb = a.mb;
    const d = yasDet(a.d, o[0]);
    p.d = p.c === 0 ? d : p.d && d ? p.d.map((x, i) => x + d[i]) : null;
    if (!d) p.y = null; else if (p.y) whyAdd(p.y, [o[0], 0, 0, 0, 0, 0, ...d]);
    p.c++;
    if (p.c < YAS_N / EV_CHUNK) return;
    BG.part.delete(id);
    const m = p.n ? p.sd / p.n : 0, se = p.n > 1 ? Math.sqrt(Math.max(0, p.sq / p.n - m * m) / (p.n - 1)) : 99;
    yasPut(c, { st: yasBig(m, se) && Math.abs(m) >= YAS_Z * se && (m > 0) === (c.one > 0) ? 'keep' : 'gone', m, se, n: p.n, d: p.d, r: p.d && p.y && p.y.ch.length === p.c ? [p.c, ...whyRows(p.y).map((q) => [q.m, q.se])] : null, ms: Math.round(p.ms), ...(evPolRec(rec) < 0 ? {} : { ep: evPolRec(rec) }) });
  } catch (e) {
    if (BG.w !== w || w.dead) return;
    if (e.trap) { yasPut(c, { st: 'bad' }); bgClose(); return; }
    bgFail('yas', e);
  }
}
function yasDet(d, n) { return Array.isArray(d) && d.length === 52 && d[2] === 8 && d[3] === 24 && d[1] === n ? d.slice(4) : null; }
function yasSide(d, n, i) {
  if (!Array.isArray(d) || d.length !== 48 || !(n > 0)) return null;
  const t = d.slice(i * 24, i * 24 + 24);
  return { win: t[0] / n, winAvg: t[0] ? t[8] / t[0] : null, deal: t[1] / n, dealAvg: t[1] ? t[9] / t[1] : null, winSum: t[8] / n, dealSum: t[9] / n, tsumoSum: t[10] / n };
}
function yasWhy(m, f) {
  const x = m.x, q = x.r;
  if (!f || !Array.isArray(q) || q.length !== 5 || !Array.isArray(x.d) || !(x.n > 0)) return null;
  const sum = evKind(x.m, x.se, q[0]), rows = q.slice(1).map((v, i) => Object.assign({ name: WHY_ROWS[i] }, evKind(v[0], v[1], q[0])));
  if (sum.kind !== 'say') return null;
  const w = riTalk(riWhy(f, sum, rows, riSplit(x.d, x.n)), m.c.K);
  return w.kind === 'why' || w.kind === 'part' ? w : null;
}
function yasModel(c) {
  const x = yasItem(c.id), rec = c.rec, K = c.K, kind = (rec.kd || [])[K] === 2 ? 2 : 1, me = bgSeed(c.key, 'ab' + K) & 1;
  const code = [], side = [];
  code[me] = rec.decs[K]; code[1 - me] = rec.sugs[K];
  side[me] = yasSide(x.d, x.n, 0); side[1 - me] = yasSide(x.d, x.n, 1);
  const up = x.m > 0 ? me : 1 - me, same = kind === 1 && code[0] < 3000 && code[1] < 3000 && code[0] % 1000 === code[1] % 1000;
  const name = same ? code.map((v) => ['ダマ', 'リーチ', 'オープンリーチ'][Math.floor(v / 1000)]) : code.map((v) => describe(v, kind));
  return { c, x, kind, me, up, code, name, same, side: side[0] && side[1] ? side : null, gap: Math.abs(x.m), se: x.se, n: x.n, hand: rec.n, std: rec.pol.every((v, i) => i === rec.hs || v === 26) };
}
function yasList() {
  const o = { keep: [], gone: 0, ri: 0, left: 0, hands: 0, seen: 0, wait: 0, at0: Date.now() };
  if (!yasOn()) return o;
  yasCands().forEach((c) => { const x = yasItem(c.id); if (!x || (x.st === 'ri' && YAS_RIICHI)) { o.left++; return; } if (x.seen) { o.seen++; return; } if (x.st === 'keep' && c.rec.hs === G.human) o.keep.push(c); else if (x.st === 'gone') o.gone++; else if (x.st === 'ri') o.ri++; });
  o.hands = bgRecs().length; o.wait = bgWait().length;
  return o;
}
function yasPick(keep) {
  const s = keep.slice().sort((a, b) => Math.abs(b.one) - Math.abs(a.one)), out = [];
  const add = (c) => { if (c && !out.includes(c) && out.length < YAS_MAX) out.push(c); };
  const half = keep.find((c) => yasItem(c.id).ans !== undefined); add(half);
  add(s.find((c) => yasItem(c.id).m > 0)); add(s.find((c) => yasItem(c.id).m < 0)); s.forEach(add);
  return out.sort((a, b) => (a === half ? -1 : b === half ? 1 : 0) || String(a.rec.t).localeCompare(String(b.rec.t)) || a.K - b.K);
}
const yasHandKey = () => `${G.sid}:${G.handNo}`;
function yasDue() {
  if (!yasOn() || !S || S.status !== 0 || rv || YAS.v || !canWrite()) return 0;
  const n = yasList().keep.length;
  if (!n) return 0;
  if (YAS.s.callHand === yasHandKey()) return YAS.s.later === YAS.s.callHand ? 0 : Math.min(n, YAS_MAX);
  const at = bgN(YAS.s.callAt) || bgN(YAS.s.since);
  if (bgRecs().filter((x) => Date.parse(x.rec.t) > at).length < YAS_EVERY) return 0;
  YAS.s.callHand = yasHandKey(); YAS.s.callAt = Date.now(); yasSave();
  return Math.min(n, YAS_MAX);
}
function yasSet(on) {
  if (on) { if (BG.s.on !== 1) bgSet(true); YAS.s.on = 1; YAS.s.since = Date.now(); YAS.s.callAt = 0; YAS.s.callHand = ''; yasSave(); bgKick(); }
  else { YAS.s.on = 0; yasClose(true); yasSave(); }
  bgDraw();
}
function yasWho() { if (YAS.v && YAS.v.who !== viewer()) yasClose(true); }
function yasCall() {
  const n = yasDue();
  if (!n) return null;
  const box = el('div', 'yascall'), t = el('div', 'yct'), b = el('div', 'ycb');
  box.appendChild(mioFace('', ''));
  t.append(jpSpan('ひと休みしませんか。'), jpSpan(`見ておきたい場面が${n}つあります。`));
  b.appendChild(btn('見てみる', 'call', () => yasOpen()));
  b.appendChild(btn('あとで', 'pass', () => { YAS.s.later = yasHandKey(); yasSave(); document.querySelectorAll('.yascall').forEach((e) => e.remove()); }));
  const r = el('div', 'ycr'); r.append(t, b); box.appendChild(r);
  return box;
}
function yasSort(v) {
  const ok = new Set();
  for (;;) {
    const c = v.list.find((q) => !ok.has(q.id)); let s = null;
    if (!c) return;
    try { s = yasShot(c); } catch (e) { return; }
    if (!s || !s.ng) { if (s) v.pre.set(c.id, { s, z: vW() + 'x' + vH() }); ok.add(c.id); continue; }
    yasPut(c, { st: 'bad' }); v.ng = 1; v.L.keep = v.L.keep.filter((q) => q.id !== c.id); v.list = yasPick(v.L.keep);
  }
}
function yasOpen() {
  if (playing || ending) { flash('演出が終わってから開いてください'); return; }
  if (!yasOn() || engDown) return;
  const L = yasList();
  closeSheet();
  if (rv) reviewClose(false);
  ['menu', 'lobby', 'mio'].forEach((id) => $(id).classList.remove('on'));
  YAS.v = { L, list: yasPick(L.keep), i: 0, at: 0, who: viewer(), shot: null, pre: new Map() };
  if (S && S.status === 0) { YAS.s.callHand = yasHandKey(); YAS.s.later = YAS.s.callHand; YAS.s.callAt = Date.now(); yasSave(); }
  yasSort(YAS.v);
  $('yas').classList.add('on');
  yasShow();
}
function yasClose(quiet) {
  if (!YAS.v) return;
  YAS.v = null;
  $('yas').classList.remove('on');
  $('yas').replaceChildren();
  if (!quiet && S && !engDown) draw();
}
function yasShot(c) {
  let out = null, info = null;
  const { rec, K } = c, ds = doraSig;
  try {
    rv = { src: 'past', rec, decs: rec.decs.slice(), sugs: rec.sugs.slice(), kinds: rec.kd.slice(), hs: rec.hs, label: `${rec.n}局目`, list: [K], pos: 0, ev: {}, quiz: { ans: null, id: '', nAll: 1, nLeft: 0 } };
    document.body.classList.add('review', 'drill');
    loadPast(rec); putDecs(rec.decs);
    if (ex.api_set_ndecs(K) >= 0) {
      S = readState();
      if (S.status === 1 || S.status === 2) {
        rv.mineT = rv.botT = -1; sel = -1; mode = null;
        rv.turn = S.players[rec.hs].river.length + (S.status === 1 ? 1 : 0);
        draw();
        info = { turn: rv.turn, ri: !!S.players[rec.hs].riichi, wind: '東南西'[(rec.hs - rec.d + 3) % 3], from: S.status === 2 ? `${seatName(S.pfrom)}の${tileLabel(S.ptile)}` : '', tile: {} };
        try { info.f = riFacts([rec.decs[K], rec.sugs[K]], rec.kd[K]); info.f.keep = riKeep(); info.ng = riNg(info.f); } catch (e) { info.f = null; }
        if (S.opts) S.opts.tiles.forEach((v) => { info.tile[v.t] = `${shText(v)}・${ukeText(v, true)}`; });
        out = document.querySelector('.app').cloneNode(true);
      }
    }
  } finally {
    rv = null;
    doraSig = ds;
    document.body.classList.remove('review', 'drill');
    restoreLive();
  }
  if (!out) return null;
  out.querySelectorAll('#info, #actions, #actl, #actr, .rvstrip, .callout, #menubtn, .rvexit').forEach((e) => e.remove());
  out.inert = true; out.setAttribute('aria-hidden', 'true');
  info.el = out;
  return info;
}
function yasGuard() {
  const v = YAS.v, t = performance.now();
  if (!v) return false;
  if (t - v.at < 450) { v.at = t; return false; }
  return true;
}
const yasBtn = (label, cls, fn) => btn(label, cls, () => { if (yasGuard()) fn(); });
function yasShow() {
  const v = YAS.v;
  if (!v) return;
  v.at = performance.now();
  const c = v.list[v.i];
  if (!c) { yasDraw(yasEnd(v)); return; }
  if (!v.shot || v.shot.id !== c.id) {
    const pr = v.pre.get(c.id); let s = pr && pr.z === vW() + 'x' + vH() ? pr.s : null;
    v.pre.delete(c.id);
    try { s = s || yasShot(c); } catch (e) { yasPut(c, { st: 'bad' }); yasClose(true); engGuard(e); return; }
    if (!s) { yasPut(c, { st: 'bad' }); v.list.splice(v.i, 1); yasShow(); return; }
    v.shot = { id: c.id, s };
  }
  const m = yasModel(c), x = yasItem(c.id);
  yasDraw(x.ans === undefined ? yasAsk(v, m) : yasAns(v, m, x.ans));
}
function yasDraw(kids) { $('yas').replaceChildren(...kids); $('yas').scrollTop = 0; yasFit(); }
function yasFit() {
  const f = document.querySelector('#yas .yshot');
  if (!f || !f.firstChild) return;
  const sy = document.querySelector('#yas .ysay.riyu'), y = $('yas');
  if (sy) { sy.classList.remove('tume1', 'tume2'); f.firstChild.style.display = 'none'; for (const c of ['tume1', 'tume2']) if (y.scrollHeight > y.clientHeight) sy.classList.add(c); f.firstChild.style.display = ''; }
  const a = f.firstChild; a.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const W = vW(), H = vH(), px = (n) => { const e = el('i'); e.style.cssText = `position:absolute;width:var(${n})`; f.appendChild(e); const w = e.offsetWidth; e.remove(); return w; };
  const l = px('--sal'), r = px('--sar'), b = isLand() ? Math.max(0, px('--sab') - 4) : 0, w = W - l - r, h = H - b, k = Math.min(f.clientWidth / w, f.clientHeight / h);
  a.style.cssText = `position:absolute;inset:auto;left:${(f.clientWidth - w * k) / 2 - l * k}px;top:0;width:${W}px;height:${H}px;margin:0;transform:scale(${k});transform-origin:0 0;pointer-events:none`;
}
function yasHead(v, m) {
  const h = el('div', 'yhead'), s = v.shot && v.shot.s;
  h.appendChild(el('b', '', m ? `ひと休み ${v.i + 1}／${v.list.length}` : 'ひと休み'));
  if (m) h.appendChild(jpSpan(`${m.hand}局目・${s.turn}巡目　${s.wind}家　${s.ri ? '自分はリーチ中' : 'リーチ者なし'}`));
  h.appendChild(btn('閉じる', 'pass yclose', () => yasClose()));
  return h;
}
function yasBoard(v) { const f = el('div', 'yshot'); f.appendChild(v.shot.s.el); return f; }
function yasSay(lines, mood) { const p = el('div', 'ysay'), t = el('div', 'yst'); p.appendChild(mioFace('', mood || '')); lines.forEach((x, i) => t.appendChild(el('p', i ? 'sub' : '')).appendChild(jpSpan(x))); p.appendChild(t); return p; }
const yasTile = (m) => tileLabel(m.code[0] % 1000);
function yasAsk(v, m) {
  const s = v.shot.s, q = el('div', 'yq'), pick = (a) => { const x = yasItem(m.c.id); if (x) { x.ans = a; yasSave(); } yasShow(); };
  q.appendChild(el('p', 'yqt')).append(jpSpan(m.same ? `${yasTile(m)}を切って、${s.tile[m.code[0] % 1000] || 'テンパイ'}。` : m.kind === 2 ? `${s.from}が出ました。` : 'あなたの番です。'), jpSpan('今なら、どちらですか。'));
  [0, 1].forEach((i) => q.appendChild(yasBtn(`${'AB'[i]}　${m.name[i]}`, 'yab', () => pick(i))));
  q.appendChild(yasBtn('迷う', 'yab ymayo', () => pick(2)));
  const w = el('div', 'ymain ask'); w.append(yasBoard(v), q);
  return [yasHead(v, m), w, yasSay(['ゆっくりで大丈夫です。', '前と同じ答えでなくても、かまいません。'], 'think')];
}
const yasPct = (x) => (x * 100).toFixed(1) + '%', yasM = (x) => (x === null ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1) + '枚');
function yasHaba(m, se) { const f = (x) => (x >= 0.05 ? '+' : x <= -0.05 ? '−' : '') + Math.abs(x).toFixed(1); return `${f(m - 2 * se)}〜${f(m + 2 * se)}枚`; }
function yasAns(v, m, ans) {
  const up = m.up, dn = 1 - up, AB = (i) => `${'AB'[i]} ${m.name[i]}`;
  const r = el('div', 'yr');
  const who = el('div', 'ywho'), tag = (a, b) => { const e = el('span', '', ''); e.append(el('small', '', a), el('b', '', b)); who.appendChild(e); };
  tag('前のあなた', AB(m.me)); tag('今の答え', ans === 2 ? '迷う' : AB(ans)); tag('ミオ', AB(1 - m.me));
  r.appendChild(who);
  const g = el('p', 'ygap'), hb = m.gap >= YAS_Z * m.se;
  if (hb) g.append(jpSpan(`${AB(up)} のほうが期待値が高い `), el('b', '', yasHaba(m.gap, m.se)), el('small', '', `（${m.n}回）`)); else g.append(el('b', '', 'どちらとも言えない'), el('small', '', `（${m.n}回）`));
  r.appendChild(g);
  if (m.side) {
    const t = el('table', 'ytab'), row = (h, a, b) => { const tr = el('tr'); tr.append(el('th', '', h), el('td', '', a), el('td', '', b)); t.appendChild(tr); };
    const hd = el('tr'); hd.append(el('th', '', ''), el('td', '', AB(0)), el('td', '', AB(1))); t.appendChild(hd);
    const S2 = m.side;
    row('和了率', yasPct(S2[0].win), yasPct(S2[1].win)); row('和了の平均', yasM(S2[0].winAvg), yasM(S2[1].winAvg));
    row('放銃率', yasPct(S2[0].deal), yasPct(S2[1].deal)); row('放銃の平均', yasM(S2[0].dealAvg), yasM(S2[1].dealAvg));
    r.appendChild(t);
    const r1 = (x) => Math.round(x * 10) / 10, a = r1(S2[up].winSum - S2[dn].winSum), b = r1(S2[up].dealSum - S2[dn].dealSum), c = r1(S2[up].tsumoSum - S2[dn].tsumoSum), o = r1(r1(m.gap) - a - b - c);
    r.appendChild(el('p', 'ywhy')).appendChild(jpSpan(`${'AB'[up]} が高い分の内わけ：和了 ${yasM(a)}・放銃 ${yasM(b)}・ツモられ ${yasM(c)}・ほか ${yasM(o)}`));
  }
  const nt = el('div', 'ynote');
  nt.appendChild(el('p')).append(el('b', '', 'この後を、3人ともコンピュータが打った時の値です。'), jpSpan('自分の手と見えている牌はこのまま、見えない牌は毎回作り直し、同じ並びで A と B を打ち比べました。平均は打点と祝儀の合計です。'));
  nt.appendChild(el('p')).append(el('b', '', 'どこまで確か：'), jpSpan(!hb ? '計算の揺れの方が大きいです。' : m.x.ep === 26 ? '枚数の幅は、計算の揺れの分です。この後の相手は、前の標準の相手に替えて数えました。ほかの相手だと分かりません。' : m.std ? '枚数の幅は、計算の揺れの分です。前の標準の相手での話です。ほかの相手だと分かりません。' : '枚数の幅は、計算の揺れの分です。この局の相手の型での話です。ほかの相手だと分かりません。'));
  const say = !hb ? ['この場面は、どちらが高いとも言えません。'] : [up === m.me ? `この場面では、あなたの${m.name[up]}のほうが高く出ました。` : `この場面では、${m.name[up]}のほうが高く出ました。`];
  const why = hb ? yasWhy(m, v.shot.s.f) : null;
  if (why) { say[0] = why.text; say[1] = (why.more || '') + (why.but ? why.but.text : ''); }
  else if (!hb) {   } else if (up === m.me) say.push('私が見落としているのかもしれません。');
  else if (ans === up) say.push(`今は${m.name[up]}なんですね。計算も同じ向きでした。`);
  if (v.i === v.list.length - 1) { const t = yasCount(v, !!why); if (why) say[2] = t; else say[1] = (say[1] || '') + t; }
  const last = v.i === v.list.length - 1, foot = el('div', 'yfoot');
  const sy = yasSay(say.filter(Boolean)); if (why) { sy.classList.add('riyu'); if (say[1]) sy.querySelectorAll('p')[1].classList.add('hosoku'); }
  foot.append(sy, yasBtn(last ? (S && S.status === 0 ? '卓に戻る' : '対局に戻る') : '次の場面へ', 'primary big', () => { yasSeen(v, m.c.id, last); if (last) yasClose(); else { v.i++; yasShow(); } }));
  const w = el('div', 'ymain ans'), lf = el('div', 'yl'); lf.append(yasBoard(v), nt); w.append(lf, r);
  return [yasHead(v, m), w, foot];
}
function yasSeen(v, id, last) {
  const x = yasItem(id); if (x) x.seen = Date.now();
  if (last) yasCands().forEach((c) => { const y = yasItem(c.id); if (y && !y.seen && y.at <= v.L.at0 && (y.st === 'gone' || y.st === 'ri')) y.seen = Date.now(); });
  yasSave();
}
function yasCount(v, mini) {
  const p = v.L.keep.length, q = v.L.gone, ko = (n) => n + (n > 9 ? '個' : 'つ');
  if (mini) return `${p + q ? `候補${ko(p + q)}のうち、残ったのは${ko(p)}` : ''}${v.L.ri ? `（リーチを受けた${v.L.ri}場面は検査中）` : ''}`;
  return (p + q ? `候補${ko(p + q)}のうち、残ったのは${ko(p)}です。` : '') + (v.L.ri ? `リーチを受けた${v.L.ri}場面は、検査中なので外しました。` : '');
}
function yasEnd(v) {
  const L = v.L, left = L.wait + L.left, say = [];
  if (BG.dead) say.push('計算が止まっています。アプリを開き直すと、もう一度試します。');
  else if (!L.hands) say.push('まだ見られる局がありません。', '何局か打ってから、また声を掛けてください。');
  else if (left) say.push('まだ計算の途中です。', `${L.hands}局のうち、${L.wait}局と候補${L.left}${L.left > 9 ? '個' : 'つ'}が残っています。`);
  else if (v.ng) say.push('言い切れる場面はありましたが、国士や北を残す手で、まだ正しく比べられません。', '今回は、出さずにおきます。');
  else say.push(L.seen ? '新しく見ておきたい場面は、ありません。' : `${L.hands}局見ました。言い切れる場面は、ありませんでした。`);
  if (!v.ng && (L.gone || L.ri)) say.push(yasCount(v));
  const w = el('div', 'ymain end'); w.append(yasSay(say), yasBtn(S && S.status === 0 ? '卓に戻る' : '対局に戻る', 'primary big', () => { yasSeen(v, '', true); yasClose(); }));
  return [yasHead(v, null), w];
}
function yasStat() {
  const v = Object.values(YAS.s.items).filter((x) => x && x.ms > 0), L = yasList();
  return `残り ${L.left}場面・確かめた ${v.length}場面${v.length ? `・1場面 ${(v.reduce((a, x) => a + x.ms, 0) / v.length / 1000).toFixed(1)}秒` : ''}`;
}
function bgAway() {
  if (BG.s.on !== 1 || !BG.loop) return;
  bgRestIn('aw');
  bgStore(); bgClose(); bgSave();
}
function bgYield() { if (BG.s.on === 1) { bgStore(); bgClose(); bgSave(); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') bgAway(); else { BG.rafAt = 0; BG.quiet = Date.now() + 500; bgKick(); } });
window.addEventListener('pagehide', bgAway);
window.addEventListener('pageshow', () => bgKick());
async function autoEv() { try { if (bgAuto()) return; await autoEv0(); } catch (e) { engGuard(e); } }
async function autoEv0() {
  if (ZANMODE || !S || S.status !== 0 || !ex || !ex.api_evcmp || engDown) return;
  const token = ++AUTO.token, hand = G.handNo, key = autoKey(), seed0 = (G.seed || []).slice();
  const decs = G.decs.slice(), sugs = G.sugs.slice(), kinds = G.kinds.slice(), turns = (G.turns || []).slice();
  const tv = trivLive();
  const list = diffIdx(decs, sugs, kinds).filter((k) => !tv.includes(k));
  const same = AUTO.key === key;
  const sent = same ? AUTO.big.slice() : [], neg0 = same ? AUTO.neg.slice() : [], res0 = same ? AUTO.res : {};
  AUTO = { hand, key, list, res: Object.assign({}, res0), big: sent, neg: neg0, running: true, done: false, token, prompted: same && AUTO.prompted, decs, sugs, kinds, turns };
  const seed = (Date.now() & 0x3fffffff) >>> 0;
  if (RESHOWN && RESHOWN.hand === hand && RESHOWN.s0 === seed0[0] && RESHOWN.s1 === seed0[1]) {
    const rec0 = aeRec(hand, seed0);
    for (const a of aeRows(rec0)) {
      const K = a[0];
      if (!list.includes(K) || AUTO.res[K]) continue;
      AUTO.res[K] = { m: +a[1], se: +a[2], n: a[3] };
      if (Math.abs(a[1]) >= AUTO_MIN && Math.abs(a[1]) >= AUTO_Z * a[2] && !AUTO.big.includes(K)) { AUTO.big.push(K); if (a[1] < 0) AUTO.neg.push(K); }
    }
    if (AUTO.big.length) drawAutoAlert(true);
  }
  let wk = list.some((K) => !AUTO.res[K]) ? await evwOpen(decs) : null;
  try {
  for (const K of list) {
    if (AUTO.res[K]) continue;
    const acc = { n: 0, sd: 0, sq: 0 };
    for (let c = 0; c < AUTO_N / EV_CHUNK; c++) {
      if (AUTO.token !== token || autoKey() !== key || rv || !S || S.status !== 0 || engDown) { if (AUTO.token === token) AUTO.running = false; return; }
      const sd = (seed + K * 7919 + c * 104729) >>> 0;
      let o = null;
      if (wk) {
        try { o = (await wk.ask({ t: 'ev', a: [K, decs[K], sugs[K], EV_CHUNK, sd] })).o; }
        catch (e) { wk.close(); wk = null; evwFail('ev', e); }
        if (AUTO.token !== token || autoKey() !== key || rv || !S || S.status !== 0 || engDown) { if (AUTO.token === token) AUTO.running = false; return; }
      }
      if (!o) {
        const p = evCmp(K, decs[K], sugs[K], EV_CHUNK, sd);
        o = new Int32Array(ex.memory.buffer, p, 6);
        acc.n += o[0]; acc.sd += o[3]; acc.sq += o[4];
        await sleep(0);
      } else { acc.n += o[0]; acc.sd += o[3]; acc.sq += o[4]; }
    }
    const m = acc.n ? acc.sd / acc.n : 0;
    const se = acc.n > 1 ? Math.sqrt(Math.max(0, acc.sq / acc.n - m * m) / (acc.n - 1)) : 99;
    AUTO.res[K] = { m, se, n: acc.n, sd: acc.sd, sq: acc.sq };
    aeStore(hand, seed0, K, m, se, acc.n);
    if (Math.abs(m) >= AUTO_MIN && Math.abs(m) >= AUTO_Z * se && !AUTO.big.includes(K)) {
      AUTO.big.push(K);
      if (m < 0) AUTO.neg.push(K);
      drawAutoAlert(true);
    }
  }
  } finally { if (wk) wk.close(); }
  AUTO.running = false;
  AUTO.done = true;
  aeFlush(hand, seed0);
  drawAutoAlert();
}
function autoOpenScene(K) {
  openReview('live', null, false, () => autoOpenScene(K));
  if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); }
}
function autoChoice(K) {
  const r = AUTO.res[K];
  if (!r || AUTO.key !== autoKey()) return;
  const kind = (AUTO.kinds || [])[K];
  askPanel('ミオと分かれた場面', (body) => {
    body.appendChild(el('p', '', `${G.handNo}局目・${autoTag(K)}`));
    body.appendChild(el('p', '', `あなた：${describe(AUTO.decs[K], kind)}　ミオ：${describe(AUTO.sugs[K], kind)}`));
    const lv = aeRec(G.handNo, G.seed), st = lv ? klState(lv, K) : null;
    body.appendChild(el('p', '', st ? klSay(st, lv, K) : '解析中'));
    const others = AUTO.big.filter((k) => k !== K);
    if (others.length) body.appendChild(el('p', 'small', `ほかに ${others.length}件あります（結果画面の「分かれた場面」の欄から選べます）。`));
    body.appendChild(el('p', 'small', AUTO_DEF));
    body.appendChild(el('p', 'small', '解説を見る：その場面と、ミオの解説を見ます（送りません）。質問する：場面を見ながら、ミオに質問を送ります。'));
  }, (ft) => {
    ft.style.justifyContent = 'flex-start';
    ft.appendChild(btn('解説を見る', 'primary big', () => { closeAsk(); autoOpenScene(K); }));
    ft.appendChild(btn('質問する', 'big', () => { closeAsk(); autoOpenScene(K); if (rv) openAsk(); }, !db));
    ft.appendChild(btn('あとで', 'big', closeAsk));
  });
}
const aeRec = (hand, seed) => liveRec(hand, seed);
function aeStore(hand, seed, K, m, se, n) {
  const rec = aeRec(hand, seed);
  if (!rec) return;
  const r1 = (x) => Math.round(x * 10) / 10;
  if (RESHOWN && RESHOWN.hand === hand && seed && RESHOWN.s0 === seed[0] && RESHOWN.s1 === seed[1] && aeRows(rec).some((a) => a[0] === K)) return;
  const ae = (rec.ae || []).filter((a) => a[0] !== K);
  ae.push(aeRow(rec, K, r1(m), r1(se), n));
  ae.sort((a, b) => a[0] - b[0]);
  rec.ae = ae;
  markDirty(rec.sid, rec.c, rec.o || '');
  saveArchive();
}
function aeFlush(hand, seed) {
  const rec = aeRec(hand, seed);
  if (rec && rec.o && rec.o === ownerOf(db) && sendOk(db) && isDirty(rec.sid, rec.c, rec.o)) writeChunk(rec.sid, rec.c);
}
async function autoSend(hand, K, m, se, n, decs, sugs, kinds, turns) {
  const d0 = db;
  if (!sendOk(d0)) return;
  const rec = liveRec(hand, G.seed);
  if (!rec || rec.o !== ownerOf(d0)) return;
  const base = askId(rec.sid || G.sid, rec.n, K);
  if (askOf(base, rec, K)) return;
  if (await askSameStored(d0, base, rec, K)) return;
  if (db !== d0) return;
  const id = `${base}-${askTag()}`;
  const r1 = (x) => Math.round(x * 100) / 100;
  const sg = m > 0 ? '+' : '−';
  const q = `（自動）ミオの選択（練習相手の計算が選んだ手）と、期待値の差が大きい選択です。あなたの選択 ${sg}${Math.abs(m).toFixed(1)}枚（±${se.toFixed(1)}、${n}回）。` +
    (m < 0 ? '期待値が低かった理由を確かめてください。' : 'ミオのミスかもしれません。');
  const body = {
    sid: rec.sid || G.sid, n: rec.n, k: K, t: new Date().toISOString(), turn: turns[K] || 0,
    mine: decs[K], bot: sugs[K], kind: kinds[K], ev: { m: r1(m), se: r1(se), n, e: ENGINE_VER }, q, status: 'open', auto: true,
    rec: { n: rec.n, t: rec.t || '', seed: rec.seed, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, mn: rec.mn | 0, pol: rec.pol, decs: rec.decs, sugs: rec.sugs || [], kd: rec.kd || [], delta: rec.delta || [], e: rec.e || ENGINE_VER },
  };
  if (!sendOk(d0)) return;
  try {
    await track(d0.doc('requests/' + id).set(Object.assign({ rule: RULE }, body)));
    if (db !== d0) return;
    askAdd(Object.assign({ id }, body));
    drawAskDot();
  } catch (err) {   }
}
function drawAutoAlert(fresh) {
  const body = $('sheetbody');
  if (!body || !$('sheet').classList.contains('on') || AUTO.key !== autoKey()) return;
  if (AUTO.done) klSoon();
  let box = $('autoalert');
  if (S.wins.length && !resLast()) { if (box) box.remove(); return; }
  { const st = body.querySelector('.rdst'); if (st) setText(st, resDiffStat()); }
  if (!AUTO.big.length) { if (box) { box.remove(); requestAnimationFrame(markLineMore); } return; }
  if (!box) {
    box = el('div', 'ralert');
    box.id = 'autoalert';
    const top = body.querySelector('.rtop'), host = body.querySelector('.rdiffbody');
    if (host) host.appendChild(box); else if (top && top.nextSibling) body.insertBefore(box, top.nextSibling); else body.prepend(box);
  }
  const links = el('div', 'ralinks'), lab = el('span', 'ralab', '分かれた場面');
  lab.appendChild(el('span', 'ralsub', '（タップすると、解説か質問かを選べます）'));
  box.replaceChildren(lab, links);
  AUTO.big.slice().sort((x, y) => x - y).forEach((K) => {
    if (!AUTO.res[K]) return;
    const b = el('button', 'ralink', autoTag(K));
    b.type = 'button';
    b.dataset.k = K;
    b.addEventListener('click', (e) => { e.stopPropagation(); autoChoice(K); });
    links.appendChild(b);
  });
  fitAlert();
  if (fresh) { box.classList.remove('flashin'); void box.offsetWidth; box.classList.add('flashin'); fitRes(); fitYaku(body); }
  requestAnimationFrame(markLineMore);
}
function autoWord(K) {
  const kd = (AUTO.kinds || [])[K];
  if (kd === 2) return '鳴き';
  if (kd === 3) return '和了';
  if (kd === 4) return '槓';
  const cs = [(AUTO.decs || [])[K], (AUTO.sugs || [])[K]];
  if (cs.some((c) => c >= 7000 && c < 9999)) return '抜き';
  if (cs.some((c) => c >= 5000 && c < 7000)) return '槓';
  return '打牌';
}
function autoTag(K) {
  const T = AUTO.turns || [], t = T[K], s = `${t || '?'}巡目`;
  if (!t) return s;
  const same = [...new Set((AUTO.list || []).concat(AUTO.big || []))].filter((k) => T[k] === t).sort((a, b) => a - b);
  if (same.length < 2) return s;
  const w = autoWord(K), sw = same.filter((k) => autoWord(k) === w);
  return `${s}・${w}${sw.length > 1 ? '①②③④⑤⑥⑦⑧⑨⑩'[sw.indexOf(K)] || '' : ''}`;
}
const ALERT_LEFT_MIN = 120;
function fitAlert() {
  const box = $('autoalert');
  if (!box || !box.getClientRects().length) return;
  const sh = $('sheet'), body = $('sheetbody'), lab = box.querySelector('.ralab'), links = box.querySelector('.ralinks');
  const chips = [...box.querySelectorAll('.ralink[data-k]')];
  let more = box.querySelector('.ramore');
  if (!links) return;
  const land = isLand() && sh.classList.contains('one');
  const rows = () => {
    const ys = [];
    (land ? [lab] : []).concat(chips.filter((c) => !c.hidden), more ? [more] : []).forEach((e) => {
      const q = vRect(e), y = (q.top + q.bottom) / 2;
      if (q.height && !ys.some((x) => Math.abs(x - y) < 6)) ys.push(y);
    });
    return ys.length;
  };
  let avail = Infinity;
  if (land) {
    const hand = body.querySelector('.rhand'), cs = getComputedStyle(body), gap = parseFloat(cs.rowGap) || 0;
    if (hand) avail = vRect(body).bottom - (parseFloat(cs.paddingBottom) || 0) - vRect(hand).bottom - 2 * gap;
  }
  const ok = () => { const n = rows(); return n <= 2 || (land && n <= 3 && avail - box.offsetHeight >= ALERT_LEFT_MIN); };
  chips.forEach((c) => { c.hidden = false; });
  if (more) { more.remove(); more = null; }
  if (ok()) return;
  more = el('button', 'ralink ramore', '');
  more.type = 'button';
  more.addEventListener('click', (e) => { e.stopPropagation(); autoList(); });
  links.appendChild(more);
  for (let n = chips.length - 1; n >= 0; n--) {
    chips.forEach((c, i) => { c.hidden = i >= n; });
    setText(more, n ? `ほかに${chips.length - n}件` : `一覧（${chips.length}件）`);
    if (ok()) return;
  }
}
function autoList() {
  if (AUTO.key !== autoKey()) return;
  askPanel('ミオと分かれた場面', (body) => {
    body.appendChild(el('p', '', `${G.handNo}局目・${AUTO.big.length}件`));
    body.appendChild(el('p', 'small', 'タップすると、解説か質問かを選べます。'));
    body.appendChild(el('p', 'small', AUTO_DEF));
    const ls = el('div', 'alist');
    AUTO.big.slice().sort((x, y) => x - y).forEach((K) => {
      if (!AUTO.res[K]) return;
      const kind = (AUTO.kinds || [])[K], b = el('button', '', autoTag(K));
      b.type = 'button';
      b.dataset.k = K;
      b.appendChild(el('small', '', `あなた：${describe(AUTO.decs[K], kind)}　ミオ：${describe(AUTO.sugs[K], kind)}`));
      b.addEventListener('click', () => autoChoice(K));
      ls.appendChild(b);
    });
    body.appendChild(ls);
  }, (ft) => { ft.appendChild(btn('閉じる', 'big', closeAsk)); });
}
function askId(sid, n, k) { return `${sid}-${n}-${k}`; }
function sceneSame(x, y, K) {
  return !!x && !!y && Array.isArray(x.seed) && Array.isArray(y.seed) && x.seed[0] === y.seed[0] && x.seed[1] === y.seed[1]
    && x.d === y.d && x.h === y.h && x.k === y.k && (x.hs | 0) === (y.hs | 0) && (x.mn | 0) === (y.mn | 0)
    && Array.isArray(x.pol) && Array.isArray(y.pol) && x.pol.join() === y.pol.join()
    && Array.isArray(x.decs) && Array.isArray(y.decs) && x.decs.length >= K && y.decs.length >= K && x.decs.slice(0, K).join(',') === y.decs.slice(0, K).join(',');
}
function askOf(id, rec, K) { return ASK.find((a) => !a.follow && (a.id === id || String(a.id).startsWith(id + '-')) && !!a.rec && sceneSame(a.rec, rec, K)) || null; }
function askTag() {
  let r = '';
  try {
    const a = new Uint32Array(2);
    crypto.getRandomValues(a);
    r = a[0].toString(36).padStart(7, '0') + a[1].toString(36).padStart(7, '0');
  } catch (e) { r = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10); }
  return Date.now().toString(36) + r;
}
async function askSameStored(d0, id, rec, K) {
  try {
    const d = await d0.doc('requests/' + id).get();
    if (!d.exists) return false;
    const v = d.data() || {};
    return !v.follow && !!v.rec && sceneSame(v.rec, rec, K);
  } catch (e) { return false; }
}
function reviewRec() {
  if (!rv) return null;
  const v = viewer(), mine = (x) => !!x && !!x.o && x.o === v;
  if (rv.src === 'past') return mine(rv.rec) ? rv.rec : null;
  const h = liveRec(G.handNo, G.seed);
  if (h) return mine(h) ? h : null;
  if (liveRecorded()) return null;
  if (!liveAskOk()) return null;
  return { sid: G.sid, n: G.handNo, t: new Date().toISOString(), seed: G.seed.slice(), d: curStart.d, h: curStart.h, k: curStart.k, hs: G.human, pol: curStart.pol.slice(),
    decs: G.decs.slice(), sugs: G.sugs.slice(), kd: G.kinds.slice(), mn: curStart.mn, e: ENGINE_VER, o: ID.o };
}
function reviewBase() { return !rv ? null : rv.src === 'past' ? rv.rec : liveRec(G.handNo, G.seed); }
let ASK_LOAD = 0, ASK_LOADED = 0;
async function loadAsks() {
  const d0 = db, mark = ASK_ADD, my = ++ASK_LOAD;
  if (!d0) return;
  try {
    const snap = await d0.collection('requests').get();
    if (db !== d0) return;
    if (my < ASK_LOADED) return;
    ASK_LOADED = my;
    const got = snap.docs.map((d) => Object.assign({ id: d.id }, d.data() || {})), ids = new Set(got.map((a) => a.id));
    const late = ASK.filter((a) => (ASK_ADDED.get(a.id) || 0) > mark && !ids.has(a.id));
    got.forEach((a) => { if (ASK_SEEN.has(a.id)) a.seen = true; });
    ASK = got.concat(late).sort((a, b) => String(b.t || '').localeCompare(String(a.t || '')));
  } catch (e) {   }
  if (db !== d0) return;
  drawAskDot();
  if ($('menu').classList.contains('on')) drawAskList();
}
function drawAskDot() { $('menubtn').classList.toggle('dot', ASK.some((a) => a.status === 'answered' && !a.seen)); }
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
  if (!db) { box.appendChild(el('p', 'small', 'ログインしていない（またはネットにつながっていない）ので、質問は送れません。')); return; }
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
    const lt = el('span', 'pastl', `${whenOf(a.t)}　${a.n}局目 ${a.turn || '?'}巡目`);
    const jd = answerJudge(a), md = jd ? jd.cls : '';
    if (ANS_CHIP[md]) lt.appendChild(el('span', 'askmood mood-' + md, ANS_CHIP[md]));
    b.appendChild(lt);
    const sx = a.status !== 'answered' ? '返事待ち' : fresh ? '返事あり（新着）' : wait ? '質問の返事待ち' : '返事あり';
    b.appendChild(el('span', fresh ? 'newmark' : '', fl.length ? `${sx}・質問${fl.length}` : sx));
    b.addEventListener('click', () => openAnswer(a));
    box.appendChild(b);
  });
  if (list.length > askShow) {
    const m = el('button', 'plain', `もっと見る（あと ${list.length - askShow}件）`);
    m.type = 'button';
    m.addEventListener('click', () => { askShow += 20; drawAskList(); });
    box.appendChild(m);
  }
}
let ASK_SEQ = 0;
function askPanel(title, build, foot) {
  ASK_SEQ++;
  blurTyping();
  const body = $('askbody'), ft = $('askfoot');
  body.replaceChildren();
  ft.replaceChildren();
  if (title) body.appendChild(el('h2', '', title));
  $('ask').classList.remove('ansmode');
  build(body);
  ft.style.justifyContent = '';
  foot(ft);
  kanaNw(body);
  $('ask').classList.add('on');
}
function closeAsk() { blurTyping(); $('ask').classList.remove('on'); }
function openAsk() {
  if (!rv) return;
  if (!db) { flash('ログインしていない（またはネットにつながっていない）ので、質問を送れません'); return; }
  const K = rv.list[rv.pos], rec = reviewRec();
  if (!rec) {
    const b = reviewBase();
    flash(b && !b.o ? 'この局は、まだ記録に入れていないので、質問を送れません（成績と設定の「記録」で入れられます）' : 'この局は、いまログインしている人の局ではないので、質問を送れません', 4000);
    return;
  }
  const id = askId(rec.sid || G.sid, rec.n, K), kind = rv.kinds[K];
  const picked = new Set();
  askPanel('この場面を質問する', (body) => {
    body.appendChild(el('p', '', `${rv.label}・${rv.turn}巡目`));
    body.appendChild(el('p', '', `あなた：${describe(rv.decs[K], kind)}　ミオ：${describe(rv.sugs[K], kind)}`));
    if (rv.diff.has(K)) body.appendChild(el('p', '', `ミオとの差（振り返りの計算）：${evSayE(rv.ev[K])}`));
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
    body.appendChild(el('p', 'small', '気になる点を書いてください（なくても送れます）。ミオが、相手の手牌が分からない条件での期待値や、差がつく理由を調べて返事を書きます。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = '例：受け入れが多いのに、なぜミオはそう選んだのか';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendAsk(id, rec, K, [...picked])));
    ft.appendChild(btn('やめる', 'big', closeAsk));
  });
}
function liveAskOk() {
  const K0 = idKey();
  if (!G.hown && G.decs.length) return false;
  return K0.startsWith('o:') && sendOk(db) && (G.hown ? G.hown === K0 : !switchNeeded(K0));
}
function openLiveAsk() {
  if (!S || (S.status !== 1 && S.status !== 2) || playing || rv) return;
  if (!db) { flash('ログインしていない（またはネットにつながっていない）ので、質問を送れません'); return; }
  if (!idGate()) return;
  if (!liveAskOk()) { flash('この局は、いまの記録の送り先の人の局ではないので、質問を送れません', 4000); return; }
  const K = G.decs.length, kind = S.status === 2 ? 2 : 1, me = S.players[G.human];
  const ctx = { d: db, o: ID.o, sid: G.sid, n: G.handNo, seed: G.seed.join(','), K, decs: G.decs.join() };
  const id = askId(G.sid, G.handNo, K), turn = me.river.length + 1;
  const picked = new Set();
  askPanel('この場面を質問する', (body) => {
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
    body.appendChild(el('p', 'small', '返事は、この局が終わってから書きます（対局中に相手の手牌の情報を見せないため）。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = kind === 2 ? '例：ポンしてスピードを取るか、門前で進めるか' : '例：受け入れは同じだけど、安全度と打点のどちらを取るべきか';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendLiveAsk(id, K, kind, turn, [...picked], ctx)));
    ft.appendChild(btn('やめる', 'big', closeAsk));
  });
}
async function sendLiveAsk(id, K, kind, turn, cands, ctx) {
  const d0 = db, seq = ASK_SEQ;
  if (!d0 || !S) return;
  const same = !ctx || (ctx.d === d0 && ctx.o === ID.o && ctx.sid === G.sid && ctx.n === G.handNo && ctx.seed === G.seed.join(',') && ctx.K === G.decs.length && ctx.decs === G.decs.join());
  if (!same || !liveAskOk() || SWITCH_WAIT) { flash('開いた後に、局か記録の送り先が替わったので、送りませんでした', 4000); closeAsk(); return; }
  const q = String(($('askq') || {}).value || '').slice(0, 1000);
  const body = {
    sid: G.sid, n: G.handNo, k: K, t: new Date().toISOString(), turn, mine: null, bot: null, kind, live: true, cands, q, status: 'open',
    rec: { n: G.handNo, t: '', seed: G.seed.slice(), d: G.dealer, h: G.honba, k: G.kyotaku, hs: G.human, mn: G.handMn | 0, pol: curStart.pol.slice(), decs: G.decs.slice(), sugs: G.sugs.slice(), kd: G.kinds.slice(), delta: [], e: ENGINE_VER },
  };
  id = `${id}-${askTag()}`;
  try {
    await track(d0.doc('requests/' + id).set(Object.assign({ rule: RULE }, body)));
  } catch (err) { if (db === d0) flash('送れませんでした。少し待ってから、もう一度押してください'); return; }
  if (askSentElsewhere(d0)) return;
  askAdd(Object.assign({ id }, body));
  if (ASK_SEQ === seq) closeAsk();
  flash('送りました。局が終わったあと、返事を「成績と設定」の「質問」に書きます');
}
function askSentElsewhere(d0) {
  if (db === d0) return false;
  flash('送っている間に記録の接続先が替わりました。質問は、送り始めた時の接続先に保存しました', 5000);
  return true;
}
async function sendAsk(id, rec, K, cands) {
  const d0 = db, seq = ASK_SEQ;
  if (!d0 || !rv || !canWrite()) return;
  if (!rec || !rec.o || rec.o !== ownerOf(d0) || !sendOk(d0) || ID.o !== rec.o) { flash('この局は、いまログインしている人の局ではないので、質問を送れません', 4000); return; }
  const e = rv.ev[K];
  const m = e && e.n ? e.sd / e.n : null;
  const se = m !== null && e.n > 1 ? Math.sqrt(Math.max(0, e.sq / e.n - m * m) / (e.n - 1)) : null;
  const q = String(($('askq') || {}).value || '').slice(0, 1000);
  const body = {
    sid: rec.sid || G.sid, n: rec.n, k: K, t: new Date().toISOString(), turn: rv.turn,
    mine: rv.decs[K], bot: rv.sugs[K], kind: rv.kinds[K], cands: cands || [],
    ev: m === null ? null : { m: Math.round(m * 100) / 100, se: se === null ? null : Math.round(se * 100) / 100, n: e.n, e: ENGINE_VER },
    q, status: 'open',
    rec: { n: rec.n, t: rec.t || '', seed: rec.seed, d: rec.d, h: rec.h, k: rec.k, hs: rec.hs, mn: rec.mn | 0, pol: rec.pol, decs: rec.decs, sugs: rec.sugs || [], kd: rec.kd || [], delta: rec.delta || [], e: rec.e || ENGINE_VER },
  };
  id = `${id}-${askTag()}`;
  try {
    await track(d0.doc('requests/' + id).set(Object.assign({ rule: RULE }, body)));
  } catch (err) { if (db === d0) flash('送れませんでした。少し待ってから、もう一度押してください'); return; }
  if (askSentElsewhere(d0)) return;
  askAdd(Object.assign({ id }, body));
  if (ASK_SEQ === seq) closeAsk();
  flash('送りました。返事は「成績と設定」の「質問」に出ます');
  if (rv) drawActions();
}
function openFollowAsk(a) {
  if (!db) { flash('ログインしていない（またはネットにつながっていない）ので、質問を送れません'); return; }
  const ctx = { d: db, st: ID.st, o: ID.o, id: a.id, sid: a.sid, n: a.n, k: a.k, rec: stableStr(a.rec || null) };
  askPanel('この解説について質問する', (body) => {
    body.appendChild(el('p', '', `${a.n}局目・${a.turn || '?'}巡目の解説への質問`));
    const v = answerJudge(a);
    if (v) body.appendChild(rich('p', 'small', `解説の結論：${v.main}${v.sub ? `（${v.sub}）` : ''}`));
    body.appendChild(el('p', 'small', '分からなかった所や、ほかの選択との比べ方など、なんでも書いてください。返事はミオが書きます（返事には少し時間がかかります）。'));
    const ta = el('textarea', 'askq');
    ta.id = 'askq';
    ta.maxLength = 1000;
    ta.placeholder = '例：受け入れが同じなら、どちらを切ってもいい？';
    body.appendChild(ta);
  }, (ft) => {
    ft.appendChild(btn('送る', 'primary big', () => sendFollowAsk(a, ctx)));
    ft.appendChild(btn('やめる', 'big', () => openAnswer(a)));
  });
}
async function sendFollowAsk(a, ctx) {
  const d0 = db, seq = ASK_SEQ;
  if (!d0) return;
  const cur = ASK.find((x) => x.id === a.id);
  const same = !!ctx && ctx.d === d0 && ctx.st === 'ok' && ID.st === 'ok' && ID.o === ctx.o && ctx.o === ownerOf(d0) && !!cur && cur.sid === ctx.sid && cur.n === ctx.n && cur.k === ctx.k && stableStr(cur.rec || null) === ctx.rec;
  if (!sendOk(d0) || !same) { flash('記録の送り先か質問が替わったので、送りませんでした', 4000); return; }
  a = cur;
  const q = String(($('askq') || {}).value || '').trim().slice(0, 1000);
  if (!q) { flash('質問を書いてから送ってください'); return; }
  const id = `${a.id}-q${askTag()}`;
  const body = { sid: a.sid, n: a.n, k: a.k, t: new Date().toISOString(), turn: a.turn || null, mine: a.mine === undefined ? null : a.mine, bot: a.bot === undefined ? null : a.bot,
    kind: a.kind, live: !!a.live, cands: a.cands || [], q, status: 'open', follow: a.id, rec: a.rec || null };
  try {
    await track(d0.doc('requests/' + id).set(Object.assign({ rule: RULE }, body)));
  } catch (err) { if (db === d0) flash('送れませんでした。少し待ってから、もう一度押してください'); return; }
  if (askSentElsewhere(d0)) return;
  askAdd(Object.assign({ id }, body));
  flash('送りました。返事はこの解説のページの下に出ます');
  if (ASK_SEQ === seq) openAnswer(a);
}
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
const JP_CLOSE = JT_CLOSE;
const JP_OPEN = '（「『【〔〈《';
const JP_LEAD = new RegExp(`^(?:[ 　]*[${jtCls(JP_CLOSE)}])+`, 'u');
function jpClass(ch) {
  if (!ch) return '';
  if ('ーゝゞヽヾ々〻'.includes(ch)) return 'X';
  if (JP_CLOSE.includes(ch)) return 'P';
  if (JP_OPEN.includes(ch)) return 'O';
  if (/\s/.test(ch)) return 'S';
  const c = ch.codePointAt(0);
  if (c >= 0x3040 && c <= 0x309f) return 'H';
  if ((c >= 0x30a0 && c <= 0x30ff) || (c >= 0xff66 && c <= 0xff9f)) return 'K';
  if ((c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf) || c === 0x3006) return 'J';
  return 'A';
}
function jpBreak(p, c) { return c !== 'X' && c !== 'P' && (p === 'P' || p === 'S' || (c === 'O' && p !== 'O' && p !== '') || (p === 'H' && (c === 'J' || c === 'K' || c === 'A'))); }
function jpChunks(s) {
  const out = [], cut = jpCutSet(s);
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const p = jpClass(s[i - 1]), c = jpClass(s[i]);
    let br = c !== 'X' && c !== 'P' && (p === 'P' || p === 'S' || (c === 'O' && p !== 'O' && p !== '') || (p === 'H' && cut.has(i)));
    if (br && c === 'S') { const q = jpClass(s.slice(i).replace(/^\s+/, '')[0]); if (q === 'P' || q === 'X') br = false; }
    if (cur && br) { out.push(cur); cur = ''; }
    cur += s[i];
  }
  if (cur) out.push(cur);
  return out;
}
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
function richText(node, s, tiles) {
  s = String(s === undefined || s === null ? '' : s);
  node.classList.add('jpw');
  const items = [];
  let lastCls = '';
  const pushText = (t) => jpChunks(t).forEach((c, i) => {
    const c0 = jpClass(c[0]), c1 = jpClass(c.replace(/^[ 　]+/, '')[0]);
    items.push({ t: c, brk: items.length > 0 && !(c0 === 'S' && (c1 === 'P' || c1 === 'X')) && (i > 0 || jpBreak(lastCls, c0) || c0 === 'S') });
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
  let run = [];
  const putText = (box, t) => box.appendChild(jpText(t));
  const flush = () => {
    if (!run.length) return;
    const hasTile = run.some((x) => x.g);
    const len = run.reduce((n, x) => n + (x.g ? x.g.length : [...x.t].length), 0);
    const boxed = hasTile || len <= 18;
    const box = boxed ? el('span', 'itw') : node;
    run.forEach((x, i) => {
      if (x.t !== undefined) { if (x.t) putText(box, x.t); return; }
      const nx = run[i + 1], tail = nx && nx.t !== undefined ? (nx.t.match(JP_LEAD) || [''])[0] : '';
      if (tail) nx.t = nx.t.slice(tail.length);
      const g = el('span', 'itl');
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', x.g.map((t) => tileLabel(t)).join(' '));
      const tile = (t) => { const e = tileEl(t, 'it'); e.removeAttribute('role'); e.removeAttribute('aria-label'); return e; };
      const long = x.g.length >= 5;
      if (long) g.classList.add('itlw');
      (long ? x.g.slice(0, -1) : x.g).forEach((t) => g.appendChild(tile(t)));
      if (!long && !tail) { box.appendChild(g); return; }
      const nw = el('span', 'nw');
      if (long) { box.appendChild(g); nw.appendChild(tile(x.g[x.g.length - 1])); } else nw.appendChild(g);
      if (tail) nw.appendChild(jtNode(tail));
      box.appendChild(nw);
    });
    if (boxed) {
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
function choiceNoun(code, kind) {
  if (!Number.isInteger(code) || code < 0 || tezCode(code)) return null;
  if (kind === 2) return code === 2 ? '大明槓' : code === 1 ? 'ポン' : code === 0 ? 'スルー' : null;
  if (kind === 3 || kind === 4) return code === 0 || code === 1 ? describe(code, kind) : null;
  if (kind !== 1) return null;
  if (code >= 7000) return code - 7000 < 116 && tileKind(code - 7000) === 23 ? '北抜き' : null;
  if (code >= 6000) return code - 6000 < 27 ? KIND_JA[code - 6000] + 'の加槓' : null;
  if (code >= 5000) return code - 5000 < 27 ? KIND_JA[code - 5000] + 'の暗槓' : null;
  const fl = Math.floor(code / 1000), t = code % 1000;
  if (fl > 2 || t >= 116) return null;
  const k = tileKind(t);
  if ((k === 23 && !northPlain()) || k > 26) return null;
  return tileLabel(t) + (fl === 2 ? '切りオープンリーチ' : fl === 1 ? '切りリーチ' : '切り');
}
function choiceText(x) {
  return String(x).trim().replace(/([1-9]+[mps](?:[1-9]+[mps])*)(紫|金)?/g, (all, tok, col) => {
    const ks = textKinds(tok);
    if (!ks || ks.length !== 1) return all;
    const k = ks[0];
    if (!col) return KIND_JA[k];
    return k === 4 || k === 13 ? KIND_JA[k] + (col === '紫' ? '（紫）' : '（金）') : all;
  });
}
function answerChoices(a) {
  const one = (x) => {
    if (!x || (x.kind !== 1 && x.kind !== 2)) return null;
    if (!Number.isInteger(x.mine) || !Number.isInteger(x.bot) || tezCode(x.mine) || tezCode(x.bot)) return null;
    if (sameChoice(x.mine, x.bot, x.kind)) return null;
    const me = choiceNoun(x.mine, x.kind), bot = choiceNoun(x.bot, x.kind);
    if (!me || !bot) return null;
    const r = x.rec;
    if (r && Array.isArray(r.decs)) {
      if (!Number.isInteger(x.k) || x.k < 0 || x.k >= r.decs.length) return null;
      if (r.decs[x.k] !== x.mine || !Array.isArray(r.sugs) || r.sugs[x.k] !== x.bot) return null;
      if (Array.isArray(r.kd) && r.kd.length > 0 && r.kd[x.k] !== x.kind) return null;
    }
    return { me, bot };
  };
  if (a && a.follow !== undefined && a.follow !== null) {
    const p = ASK.find((x) => x.id === a.follow);
    if (!p || p.follow || p.status !== 'answered' || typeof p.answer !== 'string' || !p.answer.trim() || p.mine !== a.mine || p.bot !== a.bot || p.kind !== a.kind || !one(p)) return null;
  }
  return one(a);
}
const ANS_HEADS = ['比べた結果', '結論', '結果'];
function answerJudge(a) {
  if (!a || a.status !== 'answered' || typeof a.answer !== 'string') return null;
  const secs = parseAnswer(a.answer);
  const exact = secs.find((x) => ANS_HEADS.includes(String(x.h || '').trim()));
  const s = exact || secs.find((x) => x.h && !/この局/.test(x.h)) || secs[0];
  if (!s) return null;
  const first = String(s.t).split(/。/)[0].trim();
  const plain = { cls: 'normal', main: plainNums(yobina(first)), sub: '', src: 'text' };
  if (!exact) return plain;
  const m = first.match(/^(.+?)\s*([+−\-])(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚（(試行|見えない牌を配り直して)?(\d{1,3}(?:,\d{3})+|\d+)回）$/);
  if (!m || !(+m[6].replace(/,/g, '') >= 2)) return plain;
  const ch = answerChoices(a);
  if (!ch || !m[1].endsWith('より')) return plain;
  const body = m[1].slice(0, -2);
  const who = (x) => {
    const t = x.trim();
    if (t.startsWith('あなたの')) return choiceText(t.slice(4)) === ch.me ? 'me' : null;
    const b = t.match(/^(?:bot|ミオ|私) ?の(.+)$/);
    return b && choiceText(b[1]) === ch.bot ? 'bot' : null;
  };
  const cuts = [];
  for (let i = body.indexOf('が'); i >= 0; i = body.indexOf('が', i + 1)) {
    const wa = who(body.slice(0, i)), wb = who(body.slice(i + 1));
    if (wa && wb && wa !== wb) cuts.push({ A: body.slice(0, i).trim(), B: body.slice(i + 1).trim(), aMe: wa === 'me' });
  }
  if (cuts.length !== 1) return plain;
  const { A, B, aMe } = cuts[0];
  const neg = m[2] !== '+', val = m[3], se = m[4];
  const w = evWord(neg ? -val : +val, +se);
  const meHigh = aMe !== neg;
  const cls = w === '確か' ? (meHigh ? 'good' : 'sad') : w === '傾向' ? 'normal' : 'think';
  const main = w === '確か' ? `${neg ? B : A}のほうが、期待値が ${val}枚高い`
    : w === '傾向' ? `${neg ? B : A}のほうが、期待値が ${val}枚高い傾向`
    : `${A}と${/^[A-Za-z]/.test(B) ? ' ' : ''}${B}の差は ${neg ? '−' : '+'}${val}枚で、誤差の範囲内`;
  return { cls, main: yobina(main), sub: `誤差 ±${se}枚・試行${m[6]}回`, src: 'num' };
}
function rvMioParts(a, land) {
  const v = answerJudge(a);
  if (!v) return null;
  const sub = v.sub || '', err = (sub.match(/±\s*[\d.]+枚/) || [])[0] || '', rest = err ? sub.replace(/^誤差\s*±\s*[\d.]+枚・?/, '') : sub;
  return {
    head: `${land ? 'ミオ' : 'ミオの解説'}：${v.main}`,
    paren: err ? `（${land ? '' : '誤差 '}${err}${land || !rest ? '' : '・' + rest}）` : sub ? `（${sub}）` : '',
    err: !!err,
    only: land && err && rest ? `（${rest}）` : '',
  };
}
function rvMioText(a, land) { const p = rvMioParts(a, land); return p ? p.head + p.paren : ''; }
function yobina(t, na) {
  return String(t).replace(/相手の ?bot ?/g, '相手').replace(/(^|[^A-Za-z_])( ?)bot(?![A-Za-z_])( ?)/g, (m, a, b, c, at, all) => {
    const mae = all.slice(0, at) + a, ato = all.slice(at + m.length);
    const te = !/(の|とも|相手[がはも]|全員|みんな)$/.test(mae) && (/^(の(手|切り|選[びん択]|打牌|推奨|おすすめ|答え|判断|基準|弱み|[^のが、。 ]{1,8}(?:切り|抜き)|(?:ポン|スルー|カン|大明槓)(?:$|より|のほう|が|と)|(?:リーチ|ダマ)(?:より|のほう))|より|との差|と(違う|同じ)手)/.test(ato) || /^(は|が|なら)(?!、?([0-9０-９一二三]人|相手|人|同士|どうし|全員|みんな|打[ちっつ]))/.test(ato));
    return a + (te ? na || 'ミオ' : 'コンピュータ');
  });
}
function plainNums(t) {
  return yobina(t, '私')
    .replace(/([+−\-]?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚\s*（(?:見えない牌を配り直して|試行)?\s*([\d,]+)\s*回(?:の打ち比べ)?）/g, '$1枚（誤差±$2・試行$3回）')
    .replace(/([+−\-]?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*枚/g, '$1枚（誤差±$2）')
    .replace(/見えない牌を配り直して/g, '相手の手と山を作り直して');
}
function sentences(t) {
  const out = [], s = String(t);
  let cur = '', depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    cur += ch;
    if ('（(「『【〔〈《'.includes(ch)) depth++;
    else if ('）)」』】〕〉》'.includes(ch) && depth > 0) depth--;
    else if (ch === '。' && depth === 0) {
      let k = i + 1;
      while (k < s.length && (/[ 　]/.test(s[k]) || JT_CLOSE.includes(s[k]))) k++;
      cur += s.slice(i + 1, k); i = k - 1;
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const ANS_CHIP = { good: 'あなたの選択が有利', sad: 'ミオの選択が有利', think: '誤差の範囲内' };
function ansChip(t) {
  return el('span', 'ans-chip', t.replace(/ /g, '\u00a0'));
}
const ANS_HELP = [
  '「期待値が○枚高い」：その選択をすると、この局の収支が平均でそれだけよくなる、という意味です。',
  '「誤差 ±0.2枚」：数字のぶれ幅の目安（標準誤差）です。差が誤差の2倍を超えれば確かな差、1〜2倍なら傾向、1倍以内なら誤差の範囲内（どちらが高いかは分からない）と見ます（振り返りの画面と同じ）。',
  '「試行8,000回」：あなたから見えない牌（相手の手牌と山）を、捨て牌や鳴きと合うように毎回作り直して、両方の選択で最後まで打った回数です。',
];
function askRecOf(a) {
  const q = a && a.rec;
  if (!q || !Array.isArray(q.decs) || !Array.isArray(q.seed) || q.seed.length !== 2 || !Array.isArray(q.pol)) return null;
  const K = a.k;
  if (!Number.isInteger(K) || K < 0 || K > q.decs.length) return null;
  const v = viewer();
  return ARCH.hands.find((h) => h.sid === a.sid && h.n === a.n && (!h.o || h.o === v) && sceneSame(h, q, K)) || Object.assign({ sid: a.sid }, q);
}
const ANS_SCENE = {};
function answerScene(a, rec) {
  if (!rec) return null;
  const K = a.k;
  const ck = [a.id, (rec.seed || []).join('.'), rec.d, rec.h, rec.k, rec.hs | 0, rec.mn | 0, (rec.pol || []).join('.'), K, (rec.decs || []).slice(0, K).join(',')].join('|');
  if (ck in ANS_SCENE) return ANS_SCENE[ck];
  if (rv || playing || ending || !ex || !S || engDown) return null;
  let out = null;
  try {
    if (!replayOk(rec, K)) throw new Error('replay');
    putDecs(rec.decs);
    ex.api_set_ndecs(K);
    const st = readState(), me = st.players[rec.hs | 0];
    out = { status: st.status, hand: me.hand.slice(), melds: me.melds.map((m) => m.tiles.slice()), drawn: st.status === 1 ? st.pdrawn : -1, ptile: st.status === 2 ? st.ptile : -1 };
  } catch (e) { out = null; }
  if (!engDown) restoreLive();
  ANS_SCENE[ck] = out;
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
  row.style.setProperty('--aw', nT >= 14 ? '18px' : '20px');
  hand.forEach((t) => row.appendChild(tile(t)));
  if (sc.drawn >= 0) { row.appendChild(el('span', 'ans-gap')); row.appendChild(tile(sc.drawn)); }
  sc.melds.forEach((m) => { row.appendChild(el('span', 'ans-gap')); m.forEach((t) => { const w = el('span', 'ans-t meld'); w.appendChild(tileEl(t, 'at')); row.appendChild(w); }); });
  box.appendChild(row);
  if (sc.status === 2 && sc.ptile >= 0) box.appendChild(el('p', 'ans-cap', `ポンするかの場面：鳴ける牌は ${tileLabel(sc.ptile)}`));
  return box;
}
function openAnswer(a) {
  const done = a.status === 'answered' && typeof a.answer === 'string';
  const text = done ? a.answer : '';
  const secs = done ? parseAnswer(text) : [];
  const jd = done ? answerJudge(a) : null, mood = jd ? jd.cls : 'normal';
  const rec = askRecOf(a);
  const sc = done ? answerScene(a, rec) : null;
  askPanel('', (body) => {
    body.replaceChildren();
    let page = el('div', 'ansv mood-' + mood);
    const top = el('div', 'ans-top');
    top.appendChild(el('span', 'ans-kick', typeof GUIDE !== 'undefined' ? `${GUIDE.short}の解説` : '質問の返事'));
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
      const v = jd;
      if (ANS_CHIP[mood]) bub.appendChild(ansChip(ANS_CHIP[mood]));
      if (v) { bub.appendChild(rich('span', 'ans-verdict', v.main)); if (v.sub) bub.appendChild(rich('span', 'ans-sub', v.sub)); }
      const say = mood === 'think' ? 'どちらの期待値が高いかは分かりません。' : '';
      if (say) bub.appendChild(rich('p', 'ans-say', say));
    } else {
      bub.appendChild(rich('span', 'ans-verdict', 'まだ調べています'));
      bub.appendChild(rich('p', 'ans-say', '返事には少し時間がかかります。ここに書くので、少し待ってね。'));
    }
    hero.appendChild(bub);
    page.appendChild(hero);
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
    secs.forEach((x) => {
      const card = el('section', 'ans-sec' + (/比べた結果|結論/.test(x.h) ? ' res' : /理由/.test(x.h) ? ' why' : ''));
      if (x.h) { const h = el('h3'); h.appendChild(jpSpan(x.h)); card.appendChild(h); }
      sentences(plainNums(x.t)).forEach((t) => card.appendChild(rich('p', 'ans-line', t)));
      page.appendChild(card);
    });
    const fl = ASK.filter((x) => x.follow === a.id).sort((x, y) => String(x.t || '').localeCompare(String(y.t || '')));
    if (fl.length) {
      const th = el('section', 'ans-thread');
      { const h = el('h3'); h.appendChild(jpSpan('この解説への質問')); th.appendChild(h); }
      fl.forEach((f) => {
        const q = el('div', 'ans-q');
        q.appendChild(el('span', 'ans-qlab', `あなたの質問　${whenOf(f.t)}`));
        q.appendChild(rich('p', '', String(f.q || '')));
        th.appendChild(q);
        const r = el('div', 'msay ans-fa');
        const ok = f.status === 'answered' && typeof f.answer === 'string';
        r.appendChild(mioFace('xs', ok ? (answerJudge(f) || { cls: 'normal' }).cls : 'think'));
        const bb = el('div', 'mbub');
        if (ok) sentences(plainNums(f.answer)).forEach((t) => bb.appendChild(rich('p', 'ans-line', t)));
        else bb.appendChild(rich('p', 'ans-line', 'まだ調べています。ここに書くので、少し待ってね。'));
        r.appendChild(bb);
        th.appendChild(r);
        if (ok && !f.seen && db) askSeen(f);
      });
      page.appendChild(th);
      drawAskDot();
    }
    if (done && db) page.appendChild(btn('この解説について、ミオに質問する', 'big ans-more', () => openFollowAsk(a)));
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
  fitWide($('ask'));
  if (a.status === 'answered' && !a.seen && db) {
    askSeen(a);
    drawAskDot();
    drawAskList();
  }
}
function openAskScene(rec, a) {
  if (playing || ending) { openLater(() => openAskScene(rec, a)); return; }
  const K = a.k, nd = (rec.decs || []).length;
  if (!replayOk(rec, K)) { restoreLive(); flash(noReplayMsg(rec), 5000); return; }
  const list = realDiffRec(rec).filter((k) => k < nd);
  if (!list.includes(K)) list.push(K);
  list.sort((x, y) => x - y);
  if (rv) { rv.stop = true; rv = null; }
  closeSheet();
  ['menu', 'lobby', 'mio'].forEach((id) => $(id).classList.remove('on'));
  const when = whenOf(rec.t || a.t);
  rv = { src: 'past', rec, decs: (rec.decs || []).slice(), sugs: (rec.sugs || []).slice(), kinds: (rec.kd || []).slice(), hs: rec.hs | 0, label: when ? `${when}の${rec.n}局目` : `${rec.n}局目`,
    list, pos: 0, ev: {}, seed: evSeed(rec.seed), back: a };
  document.body.classList.add('review');
  loadPast(rec);
  reviewShow(list.indexOf(K));
  evRun(rv);
}
function openReviewAt(rec, K) {
  openReview('past', rec, false, () => openReviewAt(rec, K));
  if (rv) { const i = rv.list.indexOf(K); if (i >= 0) reviewShow(i); }
}
const LOOK_MAX = 5;
function lookScenes(hands, sign) {
  const out = [];
  hands.forEach((h) => { aeRows(h).forEach((a) => {
    const K = a[0], m = +a[1], se = +a[2], n = a[3] | 0;
    if (!Number.isFinite(m) || !Number.isFinite(se) || !(m * sign >= AUTO_MIN) || !(Math.abs(m) >= AUTO_Z * se)) return;
    if ((h.decs || [])[K] === undefined || (h.sugs || [])[K] === undefined) return;
    out.push({ h, K, m, se, n });
  }); });
  out.sort((x, y) => Math.abs(y.m) - Math.abs(x.m));
  return out.slice(0, LOOK_MAX);
}
const lookCount = () => { const hs = viewHands().slice(-40); return lookScenes(hs, 1).length + lookScenes(hs, -1).length; };
function drawLookList(box, hands) {
  const sc = lookScenes(hands, 1).concat(lookScenes(hands, -1)).sort((x, y) => Date.parse(y.h.t) - Date.parse(x.h.t) || y.K - x.K), nae = hands.filter((h) => aeRows(h).length).length, old = hands.filter((h) => !aeRows(h).length && Array.isArray(h.ae) && h.ae.length).length;
  box.appendChild(el('p', 'small lookhead', 'ミオと分かれた場面'));
  const left = sc.filter((x) => !klState(x.h, x.K)).length, G0 = hands.length;
  box.appendChild(el('p', 'small looksay', sc.length ? `ミオ：直近${G0}局で、あなたと私の選択が大きく分かれた場面が${sc.length}つあります。${left ? '解析が終わった場面から、どちらの期待値が高いかをお話しします。' : 'どの場面も、解析は終わっています。押すと、理由をお話しします。'}`
    : nae ? `ミオ：直近${G0}局では、大きく分かれた場面は見つかっていません。場面を選び終えているのは${nae}局です。`
    : 'ミオ：まだ場面を選んでいません。局が終わると、分かれた場面を選んでおきます。'));
  if (old) box.appendChild(el('p', 'small looknote', `前の版で数えた ${old}局は、ここに出していません。相手の伏せた手が混じる場合があったためです。下の「すべての局」から開くと、解析し直します（この一覧には入りません）。`));
  sc.forEach((x) => {
    const kind = (x.h.kd || [])[x.K], b = el('button', 'pastitem lookitem'), st = klState(x.h, x.K);
    b.type = 'button';
    b.dataset.k = x.K; b.dataset.id = klId(x.h, x.K);
    b.appendChild(el('span', '', `${whenOf(x.h.t)}　${x.h.n}局目　あなた：${describe(x.h.decs[x.K], kind)}／ミオ：${describe(x.h.sugs[x.K], kind)}`));
    b.appendChild(el('span', 'lookval', st ? klSay(st, x.h, x.K) : '解析中'));
    b.addEventListener('click', () => openReviewAt(x.h, x.K));
    box.appendChild(b);
  });
  box.appendChild(el('p', 'small', 'すべての局'));
  klSoon();
}
function drawPastList() {
  const box = $('pastlist');
  if (!box) return;
  box.replaceChildren();
  const hands = viewHands().slice(-40).reverse();
  if (!hands.length) { box.appendChild(el('p', 'small', 'まだありません。')); return; }
  drawLookList(box, hands);
  hands.forEach((h) => {
    const nd = realDiffRec(h).length;
    const b = el('button', 'pastitem');
    b.type = 'button';
    b.appendChild(el('span', '', `${whenOf(h.t)}　${h.n}局目`));
    const d = h.delta ? h.delta[h.hs | 0] : 0;
    b.appendChild(el('span', d < 0 ? 'neg' : '', `${signed(d)}枚・ミオと違う選択 ${nd}`));
    b.addEventListener('click', () => openReview('past', h, true));
    box.appendChild(b);
  });
}
const MIO_KEY = 'rocket5_mio_read';
function mioRead() { try { return JSON.parse(localStorage.getItem(MIO_KEY) || '{}') || {}; } catch (e) { return {}; } }
function mioMark(i) { try { const r = mioRead(); r[i] = 1; localStorage.setItem(MIO_KEY, JSON.stringify(r)); } catch (e) {   } }
const MIOQ_KEY = 'rocket5_mio_quiz';
function mioQuiz() { try { return JSON.parse(localStorage.getItem(MIOQ_KEY) || '{}') || {}; } catch (e) { return {}; } }
function mioQuizSave(key, ok) { try { const r = mioQuiz(); if (!(key in r)) r[key] = ok ? 1 : 0; localStorage.setItem(MIOQ_KEY, JSON.stringify(r)); } catch (e) {   } }
function mioMigrate() {
  try {
    if (+(localStorage.getItem('rocket5_mio_v') || 0) >= 2) { mioReset(3, [1]); mioReset(4, [2]); mioReset(5, [3]); mioReset(6, [4]); mioReset(7, [0, 1, 2, 5, 6]); mioDropQuiz(8, ['5-2']); return; }
    const r = mioRead(), nr = {};
    Object.keys(r).forEach((k) => { const i = +k; if (i === 0) return; nr[i === 5 ? 6 : i] = r[k]; });
    localStorage.setItem(MIO_KEY, JSON.stringify(nr));
    const q = mioQuiz(), nq = {};
    Object.keys(q).forEach((k) => { const [ci, qi] = k.split('-').map(Number); if (ci === 0) return; nq[`${ci === 5 ? 6 : ci}-${qi}`] = q[k]; });
    localStorage.setItem(MIOQ_KEY, JSON.stringify(nq));
    localStorage.setItem('rocket5_mio_v', '2');
  } catch (e) {   }
  mioReset(3, [1]);
  mioReset(4, [2]);
  mioReset(5, [3]);
  mioReset(6, [4]);
  mioReset(7, [0, 1, 2, 5, 6]);
  mioDropQuiz(8, ['5-2']);
}
function mioDropQuiz(ver, keys) {
  try {
    const cur = +(localStorage.getItem('rocket5_mio_v') || 0);
    if (cur >= ver) return;
    const q = mioQuiz();
    keys.forEach((k) => { delete q[k]; });
    localStorage.setItem(MIOQ_KEY, JSON.stringify(q));
    localStorage.setItem('rocket5_mio_v', String(ver));
  } catch (e) {   }
}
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
  } catch (e) {   }
}
function mioQuizEl(ci, quiz) {
  const sec = el('section', 'mquiz');
  sec.appendChild(el('h3', '', '確認問題'));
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
        [...chs.children].forEach((x, j) => { x.disabled = true; if (j === q.ans) x.classList.add('right'); else if (j === k) x.classList.add('wrong'); });
        const tx = el('p', 'mqrt');
        tx.append(el('b', ok ? 'ok' : 'ng', ok ? '正解！' : 'ざんねん'), richText(el('span'), `　${q.why}`));
        res.replaceChildren(mioFace('xs', ok ? 'good' : 'sad'), tx);
        kanaNw(res);
      });
      chs.appendChild(b);
    });
    card.appendChild(chs);
    card.appendChild(res);
    sec.appendChild(card);
  });
  return sec;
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
function autoPhr(text) {
  return String(text).replace(/([^ぁ-ゖ|])([はがをにでともの]、?)(?=[^ぁ-ゖ、。）」|])/g, '$1$2|').replace(/、(?=[^|])/g, '、|');
}
const KANA_KANJI = /([ァ-ヺー]{2,})(?=[一-龯々][一-龯々ぁ-ゖ]+)|([一-龯々]{2,})(?=[0-9０-９]*[ァ-ヺー]{2,})/g;
function jaWords(s) {
  const f = document.createDocumentFragment();
  String(s).replace(/([、。・：！？])/g, '$1\u0001').split('\u0001').forEach((w) => jaCut(w).flatMap((x) => x.replace(KANA_KANJI, '$1$2\u0001').split('\u0001')).forEach((x) => {
    const m = x.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (m[1]) f.append(m[1]);
    if (m[2]) f.appendChild(jpPh(m[2]));
    if (m[3]) f.append(m[3]);
  }));
  return f;
}
function kanaNw(root) { jpFix(root); }
function phr(text) {
  const f = document.createDocumentFragment();
  String(text).split('|').forEach((w) => { if (w) f.appendChild(el('span', 'phr', w)); });
  return f;
}
function lobbyCard(title, sub, note, fn, cls) {
  const b = el('button', 'lcard' + (cls ? ' ' + cls : ''));
  b.type = 'button';
  const tt = el('b', 'ltitle');
  tt.appendChild(phr(title));
  b.appendChild(tt);
  if (sub) { const x = el('span', 'lsub'); x.appendChild(phr(sub)); b.appendChild(x); }
  if (note) { const x = el('span', 'lnote'); x.appendChild(phr(note)); b.appendChild(x); }
  if (fn) b.addEventListener('click', fn); else b.disabled = true;
  return b;
}
function openLobby() { if (ZANMODE) { zanMenu(); return; } swIn = false; drawLobby(); $('lobby').classList.add('on'); }
const UKE_KEY = 'tsuki_uke', UKE_EVERY = 3, UKE_OUT_MS = 300;
const ukeLoad = () => { try { const o = JSON.parse(localStorage.getItem(UKE_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
const ukeSave = (o) => { try { localStorage.setItem(UKE_KEY, JSON.stringify(o)); } catch (e) {   } };
const ukeMode = () => { const m = ukeLoad().mode; return m === 'always' || m === 'off' ? m : 'auto'; };
const ukeN = () => { const n = ukeLoad().n; return Number.isSafeInteger(n) && n > 0 && n < 1e9 ? n : 0; };
const ukeVisit = () => { const o = ukeLoad(), t = new Date(); o.n = ukeN() + 1; o.d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; ukeSave(o); };
const UKE_LINES = [
  { min: 1, line: '初めての方かしら。どうぞ。' },
  { min: 2, line: '席、空いてるわよ。' },
];
const ukeLine = (v) => (UKE_LINES.filter((x) => v >= x.min).pop() || UKE_LINES[0]).line;
function uketsukeBoot(midHand) {
  const mode = ukeMode(), n = ukeN();
  if (midHand) return;
  if (mode === 'always' || (mode === 'auto' && (n === 0 || n % UKE_EVERY === 0))) openUketsuke(n + 1);
  else ukeVisit();
}
function openUketsuke(visit) {
  let p = $('uketsuke');
  if (!p) { p = el('div', 'panel'); p.id = 'uketsuke'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '受付'); $('lobby').after(p); }
  p.replaceChildren();
  p.classList.remove('out');
  const img = (cls, src, alt) => { const i = el('img', cls); i.alt = alt; i.draggable = false; i.addEventListener('error', () => i.remove()); i.src = src; return i; };
  const fuda = el('div', 'ukfuda');
  fuda.appendChild(el('span', 'ukshop', '麻雀 月待'));
  const say = el('p', 'uksay');
  say.appendChild(el('span', 'ukwho', 'レイ'));
  say.appendChild(el('span', 'ukline', ukeLine(visit)));
  fuda.appendChild(say);
  const go = el('button', 'ukgo', '卓へ');
  go.type = 'button';
  let gone = false;
  go.addEventListener('click', () => {
    if (gone) return;
    gone = true;
    ukeVisit();
    p.classList.add('out');
    setTimeout(() => { p.classList.remove('on', 'out'); p.replaceChildren(); }, UKE_OUT_MS);
  });
  fuda.appendChild(go);
  p.append(img('ukbg', 'bg_uketsuke.webp', ''), img('ukrei', 'rei_welcome.webp', '黒瀬 レイ'), fuda);
  p.classList.add('on');
}
function drawLobby() {
  const box = $('lobbybody');
  box.replaceChildren();
  box.className = 'inner lobby2';
  const art = el('div', 'lart');
  if (typeof GUIDE !== 'undefined') art.innerHTML = charaSvgOf(GUIDE, false);
  box.appendChild(art);
  const main = el('div', 'lmain');
  const B = window.MIO_BOOK, n = B ? B.chapters.length : 0, rd = mioRead();
  const nr = B ? B.chapters.filter((c, i) => rd[i]).length : 0;
  const live = S && S.status > 0;
  const tot = G.totals ? G.totals[G.human] | 0 : 0;
  const say = el('div', 'lsay');
  say.appendChild(mioBust(''));
  const bub = el('div', 'lbub');
  const only = !!window.PSET_ONLY;
  const psReady = !!window.PSET && typeof psetOpen === 'function';
  const hi = el('b', ''); hi.appendChild(phr(only ? 'ミオの問題集|（見本）だよ。' : '月待へ|ようこそ。')); bub.appendChild(hi);
  if (only) bub.appendChild(phr(psReady ? 'テーマを選んで、|少しずつ|解いてみてね。' : '問題集を|読み込んでいます。|しばらくしても|出ない時は、|開き直してください。'));
  else bub.appendChild(phr(live ? `${G.handNo}局目の|つづきから|打てるよ。` : '相手2人と|三麻が|打てるよ|（1局ごとに精算）。'));
  if (only) {   }
  else if (n && nr === 0) bub.appendChild(phr('「教えて！ミオ先生」の|第一章から|読んでみてね。'));
  else if (n && nr < n) bub.appendChild(phr(`「教えて！ミオ先生」の|${n}章のうち、|${nr}章まで|読んだね。|迷ったら|期待値で|考えよう。`));
  else bub.appendChild(phr('迷った場面は、|期待値で|考えましょう。'));
  say.appendChild(bub);
  main.appendChild(say);
  const hd = el('div', 'lhead');
  hd.appendChild(el('h2', '', 'ロビー'));
  hd.appendChild(el('p', 'small', 'メニューを選んでください。'));
  const fl = el('button', 'lflip');
  fl.type = 'button';
  fl.addEventListener('click', lobbyFlip);
  lflipSet(fl);
  hd.appendChild(fl);
  main.appendChild(hd);
  if (REC_OFF && !only) main.appendChild(el('p', 'small', 'このブラウザでは記録を残せません（打つ事はできます）'));
  const grid = el('div', 'lgrid');
  if (!only) grid.appendChild(lobbyCard('月待', 'ロケット5等3麻', `${live ? `${G.handNo}局目の|つづき` : 'はじめる'}・|通算 ${signed(tot)}枚`, () => { $('lobby').classList.remove('on'); if (rv) reviewClose(false); else if (S) draw(); }, 'main'));
  const mc = lobbyCard('教えて！|ミオ先生', '打ち方の|要点', n ? `読んだ章 ${nr}／${n}` : '準備中', n ? () => { $('lobby').classList.remove('on'); openMio(-1); } : null, 'mio');
  mc.prepend(mioFace('sm'));
  if (!only) grid.appendChild(mc);
  if (psReady) {
    const ids = psetAll().map((x) => x.it.id), lg = psetLog(), pn = ids.length, pd = ids.filter((id) => (lg[id] || []).length).length;
    grid.appendChild(lobbyCard('ミオの問題集|（試作）', '実際の局面を|卓で解く', `${pn}問・|解いた ${pd}問`, psetOpen, only ? 'main' : 'sub'));
  }
  if (only) { const sc0 = el('div', 'lscroll'); sc0.appendChild(grid); main.appendChild(sc0); box.appendChild(main); return; }
  const nd = drillCands().length, dn = drillDone();
  const nleft = drillCands().filter((c) => !(drillIdOf(c) in dn)).length;
  grid.appendChild(lobbyCard('自分の牌譜から|何切る', 'ミオと選択が|分かれた場面', nd ? `${nd}問・|まだ解いていない ${nleft}問` : 'まだ問題は|ありません', nd ? drillStart : null, 'sub'));
  const nNew = ASK.filter((a) => !a.follow && a.status === 'answered' && !a.seen).length;
  const nLook = nNew ? 0 : lookCount();
  grid.appendChild(lobbyCard('成績と設定', '', nNew ? `質問の返事が|${nNew}件|来ています` : nLook ? `質問・|振り返り・|分かれた場面 ${nLook}` : '質問・|振り返り・|相手の打ち方', () => { $('lobby').classList.remove('on'); openMenu(); if (nLook) menuTab('past'); }, 'sub' + (nNew ? ' hasnew' : '')));
  if (yasOn()) { const yn = yasList(), k = yn.keep.length; grid.appendChild(lobbyCard('ひと休み', 'ミオと|場面を見る', k ? `見ておきたい場面 ${k}つ` : yn.wait + yn.left ? '計算の|途中です' : '今は|ありません', () => { $('lobby').classList.remove('on'); yasOpen(); }, 'sub')); }
  grid.appendChild(zanTry() ? lobbyCard('ザン|（試し）', '東南戦の半荘', '点と着順で|打つ', (e) => zanGo(true, e), 'sub') : lobbyCard('ほかのルール', '', '準備中', null, 'sub soon'));
  const sc = el('div', 'lscroll');
  sc.appendChild(grid);
  main.appendChild(sc);
  box.appendChild(main);
}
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
function mioBlock(b) {
  const [kind, a, c] = b;
  if (kind === 'p') return rich('p', 'mp', a);
  if (kind === 'say') {
    const d = el('div', 'msay');
    d.appendChild(mioFace('sm', c));
    d.appendChild(rich('p', 'mbub', a));
    return d;
  }
  if (kind === 'mio') {
    const d = el('div', 'mmio');
    d.appendChild(mioBust(c));
    d.appendChild(rich('p', 'mbub', a));
    return d;
  }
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
    a.forEach((h) => { const th = el('th'); th.appendChild(jaWords(h)); hr.appendChild(th); });
    t.appendChild(hr);
    c.forEach((r) => { const tr = el('tr'); r.forEach((x) => tr.appendChild(el('td', 'jt', x))); t.appendChild(tr); });
    w.appendChild(t);
    return w;
  }
  if (kind === 'tiles') {
    const d = el('div', 'mtiles'), row = el('div', 'mtrow');
    mioTiles(a).forEach((t) => row.appendChild(t < 0 ? el('span', 'mgap') : tileEl(t, 'mt')));
    d.appendChild(row);
    if (c) d.appendChild(rich('p', 'mcap', c));
    return d;
  }
  return el('p', 'mp', String(a || ''));
}
function openMio(ci) { drawMio(ci); $('mio').classList.add('on'); }
function drawMio(ci) {
  const B = window.MIO_BOOK, box = $('miobody');
  box.replaceChildren();
  box.scrollTop = 0;
  if (!B) { box.appendChild(el('p', 'small', '読み込めませんでした。ページを開き直してください。')); return; }
  const rd = mioRead();
  if (ci < 0 || ci >= B.chapters.length) {
    const hd = el('div', 'mhead');
    hd.appendChild(mioFace('lg'));
    const tx = el('div', 'mhtext');
    tx.appendChild(el('h2', '', '教えて！ミオ先生'));
    tx.appendChild(rich('p', 'mbub', 'ロケット5等3麻で勝つための要点を、7つの章にまとめたよ。数字は、数十万局の試し打ちの「1回あたりの得（枚）」です（人の卓では未確認）。'));
    hd.appendChild(tx);
    box.appendChild(hd);
    const list = el('div', 'mchaps');
    B.chapters.forEach((c, i) => {
      const b = el('button', 'mchap' + (rd[i] ? ' read' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'mno', c.no));
      const t = el('span', 'mct');
      const tb = el('b'), ts = el('span', 'msub');
      tb.appendChild(jaWords(c.title));
      ts.appendChild(jaWords(c.sub));
      t.append(tb, ts);
      b.appendChild(t);
      const qz = mioQuiz(), nq = c.quiz ? c.quiz.length : 0;
      const nok = c.quiz ? c.quiz.filter((q, qi) => qz[`${i}-${qi}`] === 1).length : 0, nans = c.quiz ? c.quiz.filter((q, qi) => `${i}-${qi}` in qz).length : 0;
      b.appendChild(el('span', 'mmark', (rd[i] ? '読んだ' : '') + (nans ? `${rd[i] ? '・' : ''}問題 ${nok}／${nq}` : '')));
      b.addEventListener('click', () => drawMio(i));
      list.appendChild(b);
    });
    box.appendChild(list);
    return;
  }
  const c = B.chapters[ci];
  mioMark(ci);
  const top = el('div', 'mtop');
  const back = el('button', 'plain mback', '← 章の一覧');
  back.type = 'button';
  back.addEventListener('click', () => drawMio(-1));
  top.appendChild(back);
  top.appendChild(el('span', 'mno', c.no));
  box.appendChild(top);
  const board = el('div', 'mboard');
  const bt = el('div', 'mbtext');
  bt.appendChild(el('span', 'mbno', c.no));
  bt.appendChild(rich('h2', 'mbtitle', c.title));
  if (c.sub) bt.appendChild(rich('p', 'mbsub', c.sub));
  board.appendChild(bt);
  board.appendChild(mioBust(c.mood || 'normal'));
  box.appendChild(board);
  if (MIO_BOOK.note) box.appendChild(rich('p', 'mp mnote', MIO_BOOK.note));
  box.appendChild(mioBlock(['say', c.intro, c.mood || 'normal']));
  c.lessons.forEach((l, j) => {
    const sec = el('section', 'mles');
    const h3 = el('h3');
    h3.appendChild(jaWords(`${j + 1}．${l.t}`));
    sec.appendChild(h3);
    l.b.forEach((b) => sec.appendChild(mioBlock(b)));
    box.appendChild(sec);
  });
  const pts = el('div', 'mpts');
  pts.appendChild(el('b', '', 'この章のポイント'));
  const u = el('ol');
  c.pts.forEach((x) => u.appendChild(el('li', '', x)));
  pts.appendChild(u);
  box.appendChild(pts);
  if (c.quiz && c.quiz.length) box.appendChild(mioQuizEl(ci, c.quiz));
  const nav = el('div', 'mnav');
  if (ci > 0) { const b = el('button', 'act pass', `← ${B.chapters[ci - 1].no}`); b.type = 'button'; b.addEventListener('click', () => drawMio(ci - 1)); nav.appendChild(b); }
  else nav.appendChild(el('span'));
  if (ci + 1 < B.chapters.length) { const b = el('button', 'act call', `${B.chapters[ci + 1].no} →`); b.type = 'button'; b.addEventListener('click', () => drawMio(ci + 1)); nav.appendChild(b); }
  else { const b = el('button', 'act call', '章の一覧'); b.type = 'button'; b.addEventListener('click', () => drawMio(-1)); nav.appendChild(b); }
  box.appendChild(nav);
  kanaNw(box);
}
async function main() {
  mioMigrate();
  setup();
  if (window.PSET_ONLY) { REC_OFF = true; }
  else {
    tabModeInit();
    let force = false;
    try { force = !!sessionStorage.getItem('rocket5.take'); sessionStorage.removeItem('rocket5.take'); } catch (e) { force = false; }
    const got = await claimWriter(force);
    if (got === 'off') REC_OFF = true;
    else if (!got) { tabShow('busy'); return; }
  }
  await mainRest();
}
let MAIN_DONE = false;
async function mainRest() {
  if (MAIN_DONE) return;
  MAIN_DONE = true;
  if (!REC_OFF && !ZANMODE) loadArchive();
  try { await loadEngine(); } catch (e) { setText($('info'), '卓を整えられませんでした。ページを開き直してください。'); return; }
  if (ZANMODE) { zanBoot(); return; }
  const v = REC_OFF ? null : loadLocal();
  LOADED = true;
  if (!LOCAL_READ_OK || !ARCH_READ_OK) flash('この端末の記録の一部を読めませんでした。このページでは、その記録を書き換えません', 8000);
  if (v) {
    const old = !(v.cv >= 3);
    Object.assign(G, { pol: v.pol || [23, 23, 23], polv: v.polv | 0, hint: !!v.hint, speed: Number.isFinite(v.speed) ? v.speed : 400, mn: !!v.mn, swk: !!v.swk, swo: !!v.swo, decl: v.decl !== false, oadv: v.oadv !== false, tp: !!v.tp });
    if (!(v.cv >= 2) && Array.isArray(v.chunk)) v.chunk.forEach((rec) => { if (rec && typeof rec === 'object' && !rec.o) rec.u = 1; });
    applyGame(Object.assign({}, v, old ? { hown: '', gown: inferGown(v.chunk), inHand: false } : {}));
    HELD = !old && v.held && typeof v.held === 'object' && !Array.isArray(v.held) ? v.held : {};
    syncAllChunks();
    saveArchive();
    try { if (old) resumeOld(); else resumeGame(gameSnap()); } catch (e) { if (!(e instanceof WebAssembly.RuntimeError)) throw e; }
  } else {
    G.sid = newSid();
    try { startHand(false); } catch (e) { if (!(e instanceof WebAssembly.RuntimeError)) throw e; }
  }
  GAME_READY = true;
  bgBoot();
  openLobby();
  try { uketsukeBoot(!!v && (G.decs || []).length > 0); } catch (e) {   }
  if (REC_OFF) { dbState = 'none'; drawSync(); } else connectDb();
  setTimeout(() => { if (window.EN) EN.yomu(); }, 1200);   // 掛け声の絵を先に読む
  setTimeout(() => { if (typeof ART_IMG !== 'undefined') ['rei_good', 'koko_good', 'koko_cutin', 'rei_riichi', 'koko_riichi'].forEach((k) => { if (ART_IMG[k]) { const im = new Image(); im.src = artSrc(ART_IMG[k]); } }); }, 2500);
}
main();
window.addEventListener('mjorient', () => { relayout(); if (S) draw(); if (YAS.v) { YAS.v.shot = null; yasShow(); } resRedraw(); refit(); syncSegs(); if ($('edgeov')) edgeShow(true); });
function refit() {
  const sh = $('sheet');
  if (sh && sh.classList.contains('on')) { if (sh.classList.contains('res')) { fitRes(); markLineMore(); } fitYaku(sh); }
  reOut(); nwFit($('info')); nwFit(document.querySelector('#psb .psbtx')); faceFit();
  fitWide($('ask'));
}
function resRedraw() {
  const sh = $('sheet');
  if (!sh || !S || S.status !== 0 || !sh.classList.contains('on') || !sh.classList.contains('res')) return;
  declShownFor = G.handNo;
  showResult();
  sh.querySelectorAll('.rkind, .rart').forEach((e) => { e.style.animation = 'none'; });
}
let lastCs = 0;
window.addEventListener('resize', () => {
  refit();
  if ($('edgeov')) edgeShow(true);
  const cs = isLand() ? $('center').offsetWidth : 0;
  if (cs !== lastCs) { lastCs = cs; if (S && !playing) draw(); }
  else if ($('hand')) fitOlab($('hand'));
});
function onResume(e) {
  if (document.visibilityState === 'hidden') return;
  try {
    if (window.mjOrientUpdate) mjOrientUpdate();
    window.scrollTo(0, 0);
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
    document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    relayout();
    if ((playing || ending) && e && e.type !== 'focus') skip = true;
    if (S && !playing) draw();
  } catch (err) { console.error('resume', err); }
}
document.addEventListener('visibilitychange', onResume);
window.addEventListener('pageshow', onResume);
window.addEventListener('focus', onResume);
const typing = () => { const a = document.activeElement; return !!a && !a.readOnly && (a.tagName === 'TEXTAREA' || a.isContentEditable || (a.tagName === 'INPUT' && /^(text|email|password|search|tel|url|number)$/.test(a.type || 'text'))); };
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { if (isLand() && !typing()) { window.scrollTo(0, 0); } kbdSync(); });
function kbdSync() {
  const h = document.documentElement, on = typing();
  if (on === h.classList.contains('kbd')) return;
  if (on && !h.classList.contains('rot')) return;
  h.classList.toggle('kbd', on);
  if (window.mjOrientUpdate) mjOrientUpdate();
  if (on) requestAnimationFrame(() => { const a = document.activeElement; if (a && a.scrollIntoView) a.scrollIntoView({ block: 'center' }); });
  else { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }
}
function blurTyping() { if (typing()) document.activeElement.blur(); }
let ptrDown = false;
document.addEventListener('pointerdown', () => { ptrDown = true; }, true);
const ptrUp = () => { if (!ptrDown) return; ptrDown = false; setTimeout(kbdSync, 0); };
document.addEventListener('pointerup', ptrUp, true);
document.addEventListener('pointercancel', ptrUp, true);
document.addEventListener('focusin', () => { if (typing()) kbdSync(); else if (!ptrDown) setTimeout(kbdSync, 0); });
document.addEventListener('focusout', () => { if (!ptrDown) setTimeout(kbdSync, 0); });
jpFix(document.body);
