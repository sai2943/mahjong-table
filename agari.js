'use strict';
// アガりが、誰の牌だったのかを、字を読まなくても分かるように見せる（五等・ザン・DUO の3つのページが読む）
//   ロン：当たった牌と、アガった人の手元（引いた牌を置く所）に、同じ灯りをともす。道は描かない。当たった牌は少し浮かせ、先に灯す。手元はすぐ後。
//     ほかの牌の面には掛けない（にじみは卓の地だけ）。放銃した人には何も足さない。
//     始まりは局ごとに1度だけ決め（hajime）、描き直しや画面の向きの替わりでは、場所だけを数え直して途中から続ける
//   ツモ：相手の時は、伏せた手の横に1枚引くのを見せてから（MA ミリ秒）手を開き、引いた牌を手から離して月の色の縁で囲む。河の牌は光らせない
//   呼ぶ所：drawEdge（tsumo・fuse）、draw の終わり（nao）、endOfHand（hiku）、callout（iro）。振り返りの盤・手詰まり・流し役満・流局では何もしない
window.AGARI = (() => {
  const MA = 280, NS = 'http://www.w3.org/2000/svg';
  let fuseru = false, hajime = { k: '', t: 0 };   // hajime＝ロンの灯りを始めた局と、その時刻
  const st = document.createElement('style');
  st.textContent = `
#agari { position: absolute; inset: 0; z-index: 7; overflow: visible; pointer-events: none; }
#agari i { position: absolute; box-sizing: border-box; border-radius: 5px; }
#agari i.ron { border-radius: 5px; box-shadow: inset 0 0 0 1px #ffe3a0, 0 0 0 2.5px #fff6dc; }
#agari i.te { border-radius: 2px; background: #ffe9b4; }
#agari i.ron, #agari i.te, #agari b { animation: agari-tomoru .26s ease-out both; animation-delay: var(--ma, 0s); }
#agari b.ato { box-shadow: 0 0 14px 9px #ffe08ae8, 0 0 34px 18px #ffcf7090; }
html.ronchu.ronchu.land.pai :is(#hand .tilebtn.dora > .t, .dm > .t, .t.dm) { --d0: 101%; } html.ronchu.ronchu.land.pai :is(#hand .tilebtn.dora > .t, .cell.dm, .t.dm, .pxc.dm:not(.cell))::after { box-shadow: none; }
#agari u { position: absolute; inset: 0; } #agari b { position: absolute; border-radius: 6px; box-shadow: 0 0 9px 5px #ffdd90d0, 0 0 22px 10px #ffcf7070; }
#agari i.tsu { border: 2.5px solid #ffe694; box-shadow: 0 0 0 1px #4a3a12, 0 0 12px 3px #ffe08aa8; animation: agari-de .2s ease-out both; }
.cell.agr { z-index: 3; transform: scale(1.16); filter: drop-shadow(0 5px 5px #000a); } html .river .cell.agr > .t.rv, html.land.pai .river .cell.agr:has(> .tsumogiri)::before { filter: none; }
.cell.agp { z-index: 1; }
.edge.right .cell.agp { margin-bottom: calc(var(--cw) * .42); } .edge.left .cell.agp { margin-top: calc(var(--cw) * .42); }
.cell.agp.hiku { animation: agari-hiku .2s ease-out both; }
.edge.left .cell.agp.hiku { --hx0: 26px; } .edge.right .cell.agp.hiku { --hx0: -26px; }
.callout.koe.koe.koe.agron .kao img { filter: drop-shadow(0 0 2px #ff4b2e) drop-shadow(0 0 7px #ff3a1c) drop-shadow(0 0 12px #ff3a1c); }
.callout.koe.koe.koe.agtsu .kao img { filter: drop-shadow(0 0 2px #fff2b8) drop-shadow(0 0 8px #ffe694a0); }
.koe.win.agron .moji { --a: #fff; --b: #ffd9cc; --f: #c4210c; } .koe.win.agtsu .moji { --a: #fffdf0; --b: #ffe694; --f: #4a3a12; }
@keyframes agari-de { from { opacity: 0; transform: scale(1.7); } }
@keyframes agari-hiku { from { opacity: 0; transform: translateX(var(--hx0)); } }
@keyframes agari-tomoru { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #agari i.tsu, .cell.agp.hiku { animation: none; } }`;
  document.head.append(st);
  const owari = () => typeof S !== 'undefined' && !!S && S.status === 0 && !rv && !S.tezumari && !S.nagashi && S.wins.length > 0;
  const tsumoW = () => (owari() && S.wins.length === 1 && S.wins[0].tsumo && S.wins[0].tile >= 0 ? S.wins[0] : null);
  const tsumo = (i) => { const w = tsumoW(); return w && w.who === i && S.players[i].hand.includes(w.tile) ? w.tile : -1; };   // その席の、手から離して置く牌（無ければ −1）
  const fuse = () => fuseru;
  const kesu = () => { const o = document.getElementById('agari'); if (o) o.remove(); };
  const EDGE = ['', 'edgeR', 'edgeL'];
  // 当たった牌：捨てた人の河の最後。河に無い時は、その人の鳴いた牌（槍槓）か、抜いた牌
  function ronHai(t, i) {
    const r = rel(i), L = (q) => [...document.querySelectorAll(q)].filter((e) => e.hai === t && e.offsetWidth);
    const kawa = L(['#riverM', '#riverR', '#riverL'][r] + ' .t'); if (kawa.length) return kawa[kawa.length - 1];
    const hoka = L(r ? `#${EDGE[r]} .t` : '#mymeld .t'); if (hoka.length) return hoka[hoka.length - 1];
    return [...document.querySelectorAll(r ? `#${['', 'pullR', 'pullL'][r]} .t` : '#mypull .t')].filter((e) => e.offsetWidth && e.hai >= 0 && tileName(e.hai) === tileName(t)).pop() || null;   // 抜いた牌は、同じ絵の1枚にまとめて出ている
  }
  // アガった人の手元：倒した手の、卓の内側に沿った細い帯（牌には掛けない）
  function temoto(r) {
    const C = [...document.querySelectorAll(r ? `#${EDGE[r]} .ehand .cell` : '#hand .t')].filter((e) => e.offsetWidth && !e.closest('.ghostslot')).map(vRect); if (!C.length) return null;
    const l = Math.min(...C.map((e) => e.left)), R = Math.max(...C.map((e) => e.right)), t = Math.min(...C.map((e) => e.top)), b = Math.max(...C.map((e) => e.bottom));
    return r === 0 ? { left: l + 2, right: R - 2, top: t - 7, bottom: t - 4 } : r === 1 ? { left: l - 7, right: l - 4, top: t + 2, bottom: b - 2 } : { left: R + 4, right: R + 7, top: t + 2, bottom: b - 2 };
  }
  function nao() {
    kesu(); document.querySelectorAll('.cell.agr').forEach((e) => e.classList.remove('agr'));
    if (!owari()) hajime.k = '';
    document.documentElement.classList.toggle('ronchu', owari() && !fuseru && S.loser >= 0 && !S.wins[0].tsumo);   // ロンの灯りの間だけ、ドラの光を休ませる
    if (!owari() || fuseru) return;
    const tb = document.getElementById('table'), T = vRect(tb), o = document.createElement('div'); o.id = 'agari'; o.setAttribute('aria-hidden', 'true');
    const waku = (e, cls, m) => { const q = vRect(e), k = document.createElement('i'); k.className = cls; k.style.cssText = `left:${q.left - T.left - m}px;top:${q.top - T.top - m}px;width:${q.right - q.left + m * 2}px;height:${q.bottom - q.top + m * 2}px`; o.append(k); return q; };
    const w = tsumoW();
    if (w) { const e = w.who === G.human ? document.querySelector('#hand .drawn:not(.ghostslot) > .t') : document.querySelector(`#${EDGE[rel(w.who)]} .cell.agp > .t`); if (e) waku(e, 'tsu', 3); }
    else if (S.loser >= 0) {
      const e = ronHai(S.wins[0].tile, S.loser); if (!e) return;
      const c = e.closest('.river .cell'); if (c) c.classList.add('agr');
      const k = G.sid + ':' + G.handNo; if (hajime.k !== k) hajime = { k, t: performance.now() };
      const onaji = matchMedia('(prefers-reduced-motion: reduce)').matches, hi = (x, ms) => { x.style.setProperty('--ma', `${Math.round((onaji ? 0 : ms) - (performance.now() - hajime.t))}ms`); return x; };   // 始まりからの時刻で灯す。描き直した時は、その続きから
      const q = waku(e, 'ron' + (S.loser === G.human ? ' jibun' : ''), 0); hi(o.lastChild, 0);
      const jama = [...document.querySelectorAll('.app .t, .app .cell:not(:has(.t)), .app button:not(:has(.t)):not(.t, .ficon), .ficon .fc, #center')].filter((x) => x.offsetWidth && !x.closest('.ghostslot') && !(x.checkVisibility && !x.checkVisibility({ opacityProperty: true, visibilityProperty: true }))).map((x) => { const { left, right, top, bottom } = vRect(x); return { left, right, top, bottom, maru: x.matches('.fc') }; }), kasa = (z, j, m) => Math.min(j.right, z.right) - Math.max(j.left, z.left) > m && Math.min(j.bottom, z.bottom) - Math.max(j.top, z.top) > m;
      const ji = document.createElement('u'), D = [], oku = (c, z, ms, d = o) => { const x = document.createElement(c ? 'i' : 'b'); x.className = c; x.style.cssText = `left:${z.left - T.left}px;top:${z.top - T.top}px;width:${z.right - z.left}px;height:${z.bottom - z.top}px`; d.append(hi(x, ms)); if (!c) D.push(z); return x; };
      oku('', q, 0, ji).className = 'ato';
      S.wins.forEach((a) => {
        const r0 = rel(a.who), z = temoto(r0); if (!z) return; oku('te', z, 180, ji); oku('', z, 180, ji);
      });
      // にじみは卓の地だけ。近くの牌・釦・真ん中の形に抜く（顔は丸く抜く）
      const P = (z) => z.maru ? `M${z.left - T.left} ${(z.top + z.bottom) / 2 - T.top}a${(z.right - z.left) / 2} ${(z.bottom - z.top) / 2} 0 1 0 ${z.right - z.left} 0a${(z.right - z.left) / 2} ${(z.bottom - z.top) / 2} 0 1 0 ${z.left - z.right} 0Z` : `M${z.left - T.left + .5} ${z.top - T.top + .5}H${z.right - T.left - .5}V${z.bottom - T.top - .5}H${z.left - T.left + .5}Z`, mi = {}, nuku = jama.filter((j) => D.some((z) => kasa({ left: z.left - 34, right: z.right + 34, top: z.top - 34, bottom: z.bottom + 34 }, j, 0))).filter((j) => { const k = [j.left, j.top, j.right, j.bottom].map(Math.round).join(); return !mi[k] && (mi[k] = 1); }).map((j) => {   // 浮かせた牌に少し隠れる隣の牌は、隠れた分を除いてから抜く
        const x = Math.min(j.right, q.right) - Math.max(j.left, q.left), y = Math.min(j.bottom, q.bottom) - Math.max(j.top, q.top); if (x <= 0 || y <= 0 || (Math.abs(j.left - q.left) < 1 && Math.abs(j.top - q.top) < 1)) return j;
        return x < y ? (j.left < q.left ? { top: j.top, bottom: j.bottom, left: j.left, right: q.left } : { top: j.top, bottom: j.bottom, left: q.right, right: j.right }) : j.top < q.top ? { left: j.left, right: j.right, top: j.top, bottom: q.top } : { left: j.left, right: j.right, top: q.bottom, bottom: j.bottom };
      });
      ji.style.clipPath = `path(evenodd, "M-2000 -2000H4000V4000H-2000Z${nuku.map(P).join('')}")`; o.prepend(ji);
    }
    if (o.childNodes.length) tb.append(o);
  }
  // 相手のツモ：伏せた手の横に1枚引いて、少し待つ。draw と待ち方は呼ぶ側から。待たなかった時は false
  async function hiku() {
    const w = tsumoW(); if (!w || w.who === G.human || !(G.speed > 0) || tsumo(w.who) < 0) return false;
    fuseru = true; try { draw(); await new Promise((r) => setTimeout(r, MA)); } finally { fuseru = false; } return true;
  }
  const iro = (c, text) => { if (text === 'ロン') c.classList.add('agron'); else if (text === 'ツモ') c.classList.add('agtsu'); };
  // 画面の大きさや向きが替わって描き直しが無い時も、灯りを正しい場所へ（始まりの時刻は替えない）
  addEventListener('resize', () => requestAnimationFrame(() => requestAnimationFrame(() => { if (document.getElementById('agari')) nao(); })));
  return { tsumo, fuse, nao, hiku, iro, owari };
})();
