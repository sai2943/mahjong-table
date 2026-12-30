'use strict';
// 自分の河を押した時だけ、いまロンできない訳を見せる（五等・ザン・DUO の3つのページが読む）。普段は何も出さない
//   河に、訳になった牌だけを明るく残し、盤に言葉を出す。どちらも一緒に消える。ロンできる時や、聴牌していない時は、何も起きない
//   訳は2つ。自分で切った牌（抜いた北も）に待ちがある時は、その牌。自分の番に選んでいる牌も、切った物として数える。見逃した時は、見逃した牌（リーチの後は、見逃した全部）
//   牌や盤の中身には触らず、見た目の決まりを1つ足して、消す時に外す。だから、途中で卓が描き直されても続く
window.KAWA = (() => {
  const NAGASA = 1900, TSUZUKE = 500;   // 見せる長さ。ほかの所を押した続きの指が、河に当たっただけの時は受けない
  let hoka = -1e9, ima = null;
  const jibun = (s) => s.players[G.human], ari = (w, t) => t >= 0 && tileKind(t) < 27 && ((w >>> tileKind(t)) & 1) === 1;
  // いまの待ち。自分の番は、選んだ牌（選んでいなければ、引いた牌）を切った後の待ち
  const kiru = () => S.status === 1 && S.opts ? S.opts.tiles.find((o) => o.t === (erabi() >= 0 ? sel : S.pafter ? -1 : S.pdrawn)) : null, erabi = () => S.status === 1 && !(rv && !rv.quiz) ? sel : -1;
  function machi() {
    if (S.status !== 1) return nokoru(jibun(S).tenpai, -1);
    const x = kiru(); return x && x.shanten === 0 ? nokoru(x.waits, x.t) : 0;
  }
  // 待ちから、自分の手と鳴いた牌で4枚とも使っている牌を外す。残りが無ければ、聴牌していない
  function nokoru(w, t) {
    const me = jibun(S), n = new Array(27).fill(0);
    me.hand.filter((q) => q !== t).concat(...me.melds.map((m) => m.tiles)).forEach((q) => { const k = tileKind(q); if (k >= 0 && k < 27) n[k]++; });
    n.forEach((c, k) => { if (c >= 4) w &= ~(1 << k); });
    return w >>> 0;
  }
  // この出来事で、相手が出した牌
  function deta(a, b) {
    for (let i = 0; i < 3; i++) {
      if (i === G.human) continue; const q = b.players[i], p = a ? a.players[i] : { river: [], pulled: [], melds: [] };
      if (q.river.length > p.river.length) return q.river[q.river.length - 1];
      if (q.pulled.length > p.pulled.length) return q.pulled[q.pulled.length - 1];
      const m = q.melds.find((x, j) => x.tiles.length === 4 && (!p.melds[j] || p.melds[j].type !== x.type)); if (m) return m.tiles[3];
    }
    return -1;
  }
  // 見逃した牌を、いまの場面から前へ戻りながら探す。見終わったら、エンジンを今の場面へ戻す
  function minogashi() {
    const L = [], ri = jibun(S).riichi, naki = (a, b) => jibun(b).melds.length > jibun(a).melds.length && jibun(b).melds[jibun(b).melds.length - 1].type < 2;
    try {
      const miru = (e) => { if (e < 1 || ex.api_view(e) !== 9) return null; const s = readState(); return s; };
      let e = S.ev, b = miru(e), w = machi() || (b ? jibun(b).tenpai : 0);
      if (S.status === 1 && !S.pafter && !ri) { const a = miru(e - 1); if (!a || !b || !naki(a, b)) return L; }   // 自分が引いた後は、前の見逃しは消えている（人の牌をカンした後の1枚だけは、引いた事にならない）
      while (b && e > 0) {
        const a = miru(e - 1); if (!w && a) w = jibun(a).tenpai;
        const t = deta(a, b); if (ari((a && jibun(a).tenpai) || (ri ? w : 0), t)) L.push(t);
        if (!a || (ri && jibun(b).riichi && !jibun(a).riichi)) break;
        if (!ri && jibun(b).river.length > jibun(a).river.length) { const z = miru(e - 2); if (!z || !naki(z, a)) break; }   // 自分が引いた所まで。鳴いた後の打牌は、引いていないので、まだ前へ
        b = a; e--;
      }
    } finally { ex.api_refresh(); }
    return L;
  }
  function wake() {
    if (!S || !S.players || S.status === 0 || ending || (rv && rv.set)) return null;
    const me = jibun(S), w = machi(), L = me.river.concat(me.pulled, erabi()).filter((t) => ari(w, t));
    if (L.length) return L;
    if (!w && (S.status === 1 || me.tenpai || !me.riichi)) return null;   // 聴牌していない（切ると崩れる時、鳴いた後でまだ何も選んでいない時、待ちを4枚とも自分で使っている時も）
    const M = me.furiten ? minogashi() : []; return M.length ? M : null;
  }
  // 牌の場所を、決まりに書ける形にする
  function basho(e) { const L = []; for (; !e.id; e = e.parentElement) L.unshift(`:nth-child(${[...e.parentElement.children].indexOf(e) + 1})`); return '#' + [e.id, ...L].join(' > '); }
  function miseru(L, t1) {   // t1＝見せ始めた時刻（途中で並べ直す時）
    const T = [...document.querySelectorAll('#table .river .t, #table .emelds .t, #table .pullcol .t, #mypull .t, #mymeld .t')].filter((e) => L.includes(e.hai) && e.offsetWidth), A = T.map(basho);
    const D = ['#table .river', '#table .emelds', '#table .pullcol', '#table #mypull', '#handrow #mymeld'];   // 河・鳴き・抜いた牌を全部沈めて、訳の牌だけを残す
    const bun = 'ロンはできない' + (jibun(S).menzen ? '\\A ツモなら和了れる' : '');   // 鳴いた手は、役が無くてツモでも和了れない事があるので、後ろは言わない
    kesu();
    const s = document.createElement('style'), app = (p) => (p.startsWith('#mymeld') ? ':is(#handrow, #handrow#handrow#handrow) ' : ':is(#table, #table#table#table) ') + p;
    s.textContent = (L.length ? `${D.flatMap((d) => [d + ' .t', d + ' .hnum', d + ' .cell::before']).join(', ')} { filter: brightness(.5) !important; }
${A.length ? `${A.map(app).join(', ')} { filter: brightness(1.1) !important; }
${A.map((p) => app(p.replace(/ > [^>]*$/, '::before'))).join(', ')} { filter: none !important; }` : ''}
` : '') + `#center > :not(.ban, .ficon, .cwait), #center > .ban > :not(svg, .utuwa) { visibility: hidden !important; } #center > .ban > svg { opacity: .3; }
#center::after { content: '${bun}'; position: absolute; inset: 0; z-index: 5; display: flex; align-items: center; justify-content: center; white-space: pre; text-align: center; pointer-events: none; color: #fbf4e2; font-size: clamp(10px, calc(var(--rw) * .6), 15px); font-weight: 700; line-height: 1.75; letter-spacing: -.02em; text-shadow: 0 0 3px rgba(12, 22, 38, .85), 0 1px 2px rgba(12, 22, 38, .7); }`;
    document.head.appendChild(s);
    const k = G.sid + ':' + G.handNo, r = rv && rv.pos, t0 = t1 || performance.now(), te = () => [S.ev, S.status, G.decs.length].join(), k1 = te();
    ima = { s, L, n: T.length, i: setInterval(() => { if (performance.now() - t0 > NAGASA || !S || S.status === 0 || ending || G.sid + ':' + G.handNo !== k || (rv && rv.pos) !== r) kesu();
      else if (te() !== k1) { let N = null; try { N = wake(); } catch (e) {} if (N) miseru(N, t0); else kesu(); } }, 60) };   // 手が進んだら、訳を見直す。ロンできるようになったら消し、牌の並びが替わったら、光らせる所を取り直す
  }
  function kesu() { if (!ima) return; clearInterval(ima.i); ima.s.remove(); ima = null; }
  const kawa = document.getElementById('riverM');
  document.addEventListener('pointerdown', (e) => { if (!kawa.contains(e.target)) { hoka = performance.now(); kesu(); } }, { capture: true, passive: true });
  kawa.addEventListener('click', (e) => {
    if (performance.now() - hoka < TSUZUKE) return;
    let L = null; try { L = wake(); } catch (err) { console.error('kawa', err); }
    if (!L) return;
    e.stopPropagation(); miseru(L);   // 早送りの合図にはしない
  });
  return { wake, ima: () => ima, kesu };
})();
