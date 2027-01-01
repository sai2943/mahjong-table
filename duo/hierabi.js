'use strict';
// DUO の日を選ぶ画面の大きさ合わせ（縦に持つと頁ごと回るので、長さは回す前の offset で測る）。横は4枚を1列、狭い・低い・字が大きい時は2列か1列。入りきらない分は縦に送る。中身を作るのは zan.js の duoErabu
const HIE = (() => {
  let mado = null, mimamoru = null, machi = 0;
  const fit = (v, a, b) => Math.min(b, Math.max(a, v));
  function put() {
    if (!mado || !mado.isConnected || mado.hidden) return;
    const $1 = (s) => mado.querySelector(s), frame = $1('.hi-e'), view = $1('.hi-flow'), px = (o) => { for (const [k, v] of Object.entries(o)) frame.style.setProperty('--' + k, v + 'px'); };
    px({ side: 0 });
    const w = frame.offsetWidth, h = frame.clientHeight, q = fit((parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16, 1, 1.5);
    if (!w || !h) return;
    const pad = w < 590 ? 10 : Math.round(w * .025), gap = w < 590 ? 4 : Math.round(w * .0105), wide = w >= 755, mid = w >= 604;
    const tag = (wide ? 15 : mid ? 14 : 13) * q, op = (wide ? 16 : mid ? 14 : 13) * q, title = (wide ? 24 : mid ? 21 : 17) * q, home = mid ? 100 : 76;
    let head = h < 350 ? Math.max(46, Math.ceil(title * 1.3 + 2)) : 54;
    frame.className = 'hi-e'; px({ pad, gap, op, title, home, head, tag });
    // 見出し：入らなければ短くし、それでも入らなければ2段にする
    const kami = $1('header'), mi = $1('h1'), kado = $1('.hi-home'), sen = $1('header i');
    const afure = () => kado.offsetLeft + kado.offsetWidth > frame.offsetWidth - 5 || kami.scrollWidth > kami.clientWidth;
    mi.textContent = 'どの DUO で打ちますか';
    if (afure() || sen.offsetWidth < 6) mi.textContent = 'DUO の日選び';
    if (afure()) frame.classList.add('tight');
    if (afure() || sen.offsetWidth < 4) mi.textContent = 'DUOの日';
    if (afure()) { mi.textContent = 'DUO の日選び'; frame.classList.add('split'); head = 44 + Math.ceil(op * 1.5); px({ head }); }
    const H = h - head, bar = Math.ceil(tag * 1.71) + 3, avail = H - bar, pay = (wide ? 16 : mid ? 15 : 13) * q, name = (wide ? 20 : mid ? 17 : 14) * q, tg = w < 590 ? 1 : w < 755 ? 1.5 : 2, cw = (w - 2 * pad - 3 * gap) / 4;
    const tile = Math.floor((cw * .872 - 5 * tg) / 6), art = cw * .75, hem = h < 325 ? 11 : 15, lap = Math.round(cw * .195), lead0 = pay * 1.22, base = name * 1.22 + tile * 4 / 3 + 4 * lead0 + hem + 6, need = art + base;
    px({ art, lap, hem, top: 1, tile, tg, pay, name, foot: 3, lead: lead0, ih: lead0 * 4, bar });
    frame.style.setProperty('--ls', name * 7 > cw * .83 ? '0em' : '.045em'); frame.style.setProperty('--pl', '0em');
    if (cw >= 115 && q <= 1.05 && cw * .949 > name * 6.2 + 9 && cw * .949 > pay * 7 + 11 && need <= H - 3) {      // 4枚を1列
      const vh = need + 3 > avail + .15 ? H : avail;
      frame.classList.add('slim'); px({ lower: vh - 3 - art, vh });
    } else {
      const rgap = h < 350 ? 5 : 7, foot = 4, rh2 = (H - foot - rgap) / 2, cell = (w - 2 * pad - gap) / 2, minR = Math.ceil(Math.max(7 * pay + 11, 16 * 6 + 5 * tg + 14)), minH = Math.ceil(17 * 4 / 3 + 4 * pay * 1.08 + 16);
      let col = Math.ceil(name * 4.04 + 15); const single = cell < col + minR + 5 || rh2 < minH - 3 || w < 424, slot = single ? w - 2 * pad : cell;
      if (single) col = Math.min(Math.max(col, Math.ceil(name * 6.08 + 14), slot * .39), slot - minR - 9);
      if (single && col < name * 6.08 + 10) {      // 1枚ずつ縦に
        const card = Math.min(slot, Math.max(180, name * 7.3 + 12)), hai = Math.floor((card * .866 - 5 * tg) / 6);
        frame.classList.add('vert'); px({ art: card * .75, tile: hai, card, lower: Math.ceil(name * 1.3 + hai * 4 / 3 + 4 * lead0 + 32), hem: 14, lap: 24, top: 2, foot: 10 });
      } else {      // 絵を左、字を右に
        frame.classList.add('stack'); frame.classList.toggle('single', single);
        const rh = single ? Math.max(132, Math.ceil(87 + pay * 4.3)) : ((avail - foot - rgap) / 2 >= minH ? (avail - foot - rgap) / 2 : rh2);
        const aw = fit(Math.floor(Math.min((rh - name * (single ? 1.1 : 2.2) - 11) / .75, (slot - minR) / 1.03, single ? slot * .46 : slot * .44)), 66, single ? Math.min(177, slot * .43) : 162);
        col = Math.min(Math.max(col, aw * .95), slot - minR - aw * .05);
        const inside = slot - col - aw * .05, lead = pay * (single ? 1.24 : Math.max(1.08, Math.min(1.23, (rh - 16 - aw * .052 - 22) / (4 * pay))));
        const hai = Math.floor(Math.min((inside - 12 - 5 * tg) / 6, Math.max(16, (rh - 4 * lead - aw * .052 - 13) * .75), single ? 32 : 30));
        px({ aw, col, tile: hai, rgap, rh, foot, inner: fit((rh - aw * .052 - 4 * lead - hai * 4 / 3 - 10) * .48, 1, 6), lead, ih: lead * 4, vh: single ? rh * 4 + rgap * 3 + foot : rh * 2 + rgap + foot });
        frame.style.setProperty('--ls', '0em'); frame.style.setProperty('--pl', inside < 7 * pay + 17 ? '-.018em' : '0em');
      }
    }
    shirushi(view);
  }
  const shirushi = (v) => { const e = mado && mado.querySelector('.hi-hint'); if (e) e.hidden = v.scrollHeight - v.scrollTop - v.clientHeight < 1; };      // 下に続く時だけ、右に細い印
  const yoyaku = () => { if (!machi) machi = requestAnimationFrame(() => { machi = 0; put(); }); };
  function awase(m) {
    yame(); mado = m; const v = m.querySelector('.hi-flow'); v.addEventListener('scroll', () => shirushi(v), { passive: true });
    put(); mimamoru = new ResizeObserver(yoyaku); mimamoru.observe(m); mimamoru.observe(m.querySelector('.hi-e'));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(yoyaku);
  }
  function yame() { if (mimamoru) mimamoru.disconnect(); mimamoru = null; mado = null; }
  return { awase, yame };
})();
