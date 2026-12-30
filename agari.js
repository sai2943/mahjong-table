'use strict';
// アガりが、誰の牌だったのかを、字を読まなくても分かるように見せる（五等・ザン・DUO の3つのページが読む）
//   ロン：当たった牌を河で大きくして朱の縁で囲み、その牌からアガった人の手まで、朱の筋を1度引く
//   ツモ：相手の時は、伏せた手の横に1枚引くのを見せてから（MA ミリ秒）手を開き、引いた牌を手から離して月の色の縁で囲む。河の牌は光らせない
//   呼ぶ所：drawEdge（tsumo・fuse）、draw の終わり（nao）、endOfHand（hiku）、callout（iro）。振り返りの盤・手詰まり・流し役満・流局では何もしない
window.AGARI = (() => {
  const MA = 280, NS = 'http://www.w3.org/2000/svg';
  let fuseru = false, sujiK = '';   // sujiK＝もう筋を引いた局
  const st = document.createElement('style');
  st.textContent = `
#agari { position: absolute; inset: 0; z-index: 7; overflow: visible; pointer-events: none; }
#agari i { position: absolute; box-sizing: border-box; border-radius: 5px; }
#agari i.ron { border: 3px solid #ff4b2e; box-shadow: 0 0 0 1px #fff0e4, 0 0 12px 3px #ff3a1cb0; animation: agari-de .2s ease-out both; }
#agari i.ron.jibun { border-width: 4px; box-shadow: 0 0 0 1.5px #fff0e4, 0 0 20px 7px #ff3a1cd0; }
#agari i.tsu { border: 2.5px solid #ffe694; box-shadow: 0 0 0 1px #4a3a12, 0 0 12px 3px #ffe08aa8; animation: agari-de .2s ease-out both; }
#agari svg { position: absolute; left: 0; top: 0; width: 1px; height: 1px; overflow: visible; }
#agari path { fill: none; stroke: #ff5a3a; stroke-width: 4; stroke-linecap: round; stroke-dasharray: 1 1; filter: drop-shadow(0 0 4px #ff3a1c); animation: agari-suji .95s ease-out both; }
.cell.agr { z-index: 3; transform: scale(1.3); } html .river .cell.agr > .t.rv, html.land.pai .river .cell.agr:has(> .tsumogiri)::before { filter: none; }
.cell.agp { z-index: 1; }
.edge.right .cell.agp { margin-bottom: calc(var(--cw) * .42); } .edge.left .cell.agp { margin-top: calc(var(--cw) * .42); }
.cell.agp.hiku { animation: agari-hiku .2s ease-out both; }
.edge.left .cell.agp.hiku { --hx0: 26px; } .edge.right .cell.agp.hiku { --hx0: -26px; }
.callout.koe.koe.koe.agron .kao img { filter: drop-shadow(0 0 2px #ff4b2e) drop-shadow(0 0 7px #ff3a1c) drop-shadow(0 0 12px #ff3a1c); }
.callout.koe.koe.koe.agtsu .kao img { filter: drop-shadow(0 0 2px #fff2b8) drop-shadow(0 0 8px #ffe694a0); }
.koe.win.agron .moji { --a: #fff; --b: #ffd9cc; --f: #c4210c; } .koe.win.agtsu .moji { --a: #fffdf0; --b: #ffe694; --f: #4a3a12; }
@keyframes agari-de { from { opacity: 0; transform: scale(1.7); } }
@keyframes agari-hiku { from { opacity: 0; transform: translateX(var(--hx0)); } }
@keyframes agari-suji { 0% { stroke-dashoffset: 1; opacity: 1; } 32%, 70% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@media (prefers-reduced-motion: reduce) { #agari i, .cell.agp.hiku { animation: none; } #agari path { animation: none; opacity: .8; } }`;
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
  function nao() {
    kesu(); document.querySelectorAll('.cell.agr').forEach((e) => e.classList.remove('agr'));
    if (!owari()) { sujiK = ''; clearTimeout(nao.t); }
    if (!owari() || fuseru) return;
    const tb = document.getElementById('table'), T = vRect(tb), o = document.createElement('div'); o.id = 'agari'; o.setAttribute('aria-hidden', 'true');
    const waku = (e, cls, m) => { const q = vRect(e), k = document.createElement('i'); k.className = cls; k.style.cssText = `left:${q.left - T.left - m}px;top:${q.top - T.top - m}px;width:${q.right - q.left + m * 2}px;height:${q.bottom - q.top + m * 2}px`; o.append(k); return q; };
    const w = tsumoW();
    if (w) { const e = w.who === G.human ? document.querySelector('#hand .drawn:not(.ghostslot) > .t') : document.querySelector(`#${EDGE[rel(w.who)]} .cell.agp > .t`); if (e) waku(e, 'tsu', 3); }
    else if (S.loser >= 0) {
      const e = ronHai(S.wins[0].tile, S.loser); if (!e) return;
      const c = e.closest('.river .cell'); if (c) c.classList.add('agr');
      const q = waku(e, 'ron' + (S.loser === G.human ? ' jibun' : ''), 3), k = G.sid + ':' + G.handNo;
      if (sujiK !== k) {   // 筋は、1局に1度だけ
        const v = document.createElementNS(NS, 'svg'), x = (q.left + q.right) / 2 - T.left, y = (q.top + q.bottom) / 2 - T.top;
        S.wins.forEach((a) => {
          const h = document.querySelector(rel(a.who) ? `#${EDGE[rel(a.who)]} .ehand` : '#hand'); if (!h) return; const z = vRect(h);
          const X = rel(a.who) === 0 ? (z.left + z.right) / 2 : rel(a.who) === 1 ? z.left - 3 : z.right + 3, Y = rel(a.who) ? (z.top + z.bottom) / 2 : z.top - 3;
          const dx = X - T.left - x, dy = Y - T.top - y, d = Math.hypot(dx, dy) || 1, r = Math.max(q.right - q.left, q.bottom - q.top) / 2 + 5, p = document.createElementNS(NS, 'path');
          p.setAttribute('pathLength', '1'); p.setAttribute('d', `M${x + dx / d * r} ${y + dy / d * r}L${x + dx} ${y + dy}`); v.append(p);
        });
        o.append(v); clearTimeout(nao.t); nao.t = setTimeout(() => { sujiK = k; v.remove(); }, 1000);
      }
    }
    if (o.childNodes.length) tb.append(o);
  }
  // 相手のツモ：伏せた手の横に1枚引いて、少し待つ。draw と待ち方は呼ぶ側から。待たなかった時は false
  async function hiku() {
    const w = tsumoW(); if (!w || w.who === G.human || !(G.speed > 0) || tsumo(w.who) < 0) return false;
    fuseru = true; try { draw(); await new Promise((r) => setTimeout(r, MA)); } finally { fuseru = false; } return true;
  }
  const iro = (c, text) => { if (text === 'ロン') c.classList.add('agron'); else if (text === 'ツモ') c.classList.add('agtsu'); };
  return { tsumo, fuse, nao, hiku, iro, owari };
})();
