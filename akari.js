'use strict';
// 牌を長く押すと、卓の灯りが落ちて、同じ牌にだけ灯りが残る（五等・ザン・DUO の3つのページが読む）
//   出すのは場所だけ。数は言わない。金・紫・赤の牌も、同じ種類なら同じ牌として灯す
//   灯すのは、いま画面で表になっている牌だけ（画面の牌の札から探す。エンジンには聞かないので、伏せた牌は出しようが無い）
//   牌や卓の中身には触らない。上に1枚、押しを通す幕を置き、灯す牌の所だけ幕を抜いて、牌の外に細い灯りを置く。ほかの牌は少しだけ落とす（手出しとツモ切りの差を残すため。布と同じ濃さにすると、灯ったツモ切りが読みにくい）。手出し・ツモ切りの明るさと、新しい牌の青い光は、下の物がそのまま見える
//   長く押した指は、離しても選ぶ・切る・早送りにならない。指で隠れた牌も見えるように、離した後も少しの間だけ残す。次に触れたら、すぐ消える
window.AKARI = (() => {
  // ここの値だけで、手ざわりと暗さが替わる（長さはミリ秒）
  const NAGA = 500,        // 押してから灯るまで（iPhone の長押しの標準と同じ。ゆっくりの押しは、ふつうの押しのまま通す）
    TOMORU = 160,          // 卓の灯りが落ちる長さ
    NOKORI = 200,          // 離した後に残す長さ（手牌を押す時は、同じ牌が指に隠れないので短くてよい。215回で0回）
    KIERU = 260,           // 元の明るさへ戻る長さ
    KURASA = .62,          // 卓の布を落とす濃さ（0＝そのまま、1＝真っ暗）
    HOKA = .36,            // ほかの牌を落とす濃さ（0＝牌の明るさは替えない）
    FUCHI = 2,             // 同じ牌の外に置く細い灯りの太さ（px、0＝置かない）
    SOME = 0;            // 同じ牌の面に足す灯りの色（0＝足さない）
  const ZURE = 10, MIHARI = 80;   // 灯る前に指が動いてよい幅（px）／並びを見直す間
  const ARU = ['#table .river .t', '#table .edge .t', '#table .pullcol .t', '#mypull .t', '#mymeld .t', '#hand .t', '#dora .t'].join();   // 卓にある本物の牌
  const OSU = ARU + ', #center .cwait .t, .jmachi .t, #info .kikuhai';   // 押せる牌。待ちの札と、聞かれている牌も押せる（札そのものは牌ではないので、灯さない）
  const st = document.createElement('style');
  st.textContent = `#table, #handrow, #dora, #info { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
#akari { position: fixed; left: 0; top: 0; z-index: 6; pointer-events: none; opacity: 0; transition: opacity ${KIERU}ms ease-out; }
#akari.on { opacity: 1; transition: opacity ${TOMORU}ms ease-out; }
@media (prefers-reduced-motion: reduce) { #akari, #akari.on { transition: none; } }
html.akarichu.akarichu.land.pai :is(#hand .tilebtn.dora > .t, .dm > .t, .t.dm) { --d0: 101%; } html.akarichu.akarichu.land.pai :is(#hand .tilebtn.dora > .t, .cell.dm, .t.dm, .pxc.dm:not(.cell))::after { box-shadow: none; }`;   // 灯している間だけ、ドラの光を休ませる（同じ暖かい色で、同じ牌に見えるため）
  document.head.appendChild(st);
  const YORU = `rgba(7, 11, 20, ${KURASA})`, YORU2 = `rgba(7, 11, 20, ${HOKA})`;   // 灯りを落とした時の幕
  let osi = null, maku = null, kind = -1, kata = '', ban = 0, kesi = 0, nomu = false, toi = '';
  const mieru = (e) => e.hai >= 0 && e.offsetWidth > 0 && !e.closest('.ghostslot, .pgh, .hkz, .gone') && getComputedStyle(e).visibility !== 'hidden';
  const pai = (x, y) => { const e = document.elementFromPoint(x, y), c = e && e.closest('.t, .tilebtn, .cell'), t = c && (c.matches('.t') ? c : c.querySelector('.t')); return t && t.matches(OSU) && mieru(t) ? t : null; };
  const ima = () => !!(typeof S !== 'undefined' && S && S.players && S.status !== 0 && !ending && !(window.KUBARU && KUBARU.ima));
  const kiku = () => S.status === 2 || S.status === 3 || S.status === 4 ? G.decs.length + ':' + S.status : '';   // 鳴き・和了・カンを聞かれている問い

  const onaji = (k) => [...document.querySelectorAll(ARU)].filter((e) => mieru(e) && tileKind(e.hai) === k);
  function egaku() {
    const hoka = [...document.querySelectorAll('#table .t, #hand .t, #mymeld .t, #dora .t')].filter((e) => e.offsetWidth && !(mieru(e) && tileKind(e.hai) === kind)).map((e) => e.getBoundingClientRect());
    const L = onaji(kind).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height, e.matches('.river .last') ? 1 : 0]; });   // 5つ目＝いちばん新しい捨て牌
    // 鳴き・和了・カンを聞かれている間は、問いの文と釦を暗くしない（見ながら、すぐ押せる）
    const toiL = kiku() ? [...document.querySelectorAll('#actl button, #actr button, #info')].filter((e) => e.offsetWidth).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }) : [];
    const W = innerWidth, H = innerHeight, maru = (A) => A.map((r) => r.map((v) => Math.round(v * 2))), k = JSON.stringify([kind, W, H, maru(L), maru(toiL)]);
    if (k === kata) return; kata = k;
    const d = Math.min(2, devicePixelRatio || 1), g = maku.getContext('2d');
    maku.width = W * d; maku.height = H * d; maku.style.width = W + 'px'; maku.style.height = H + 'px';
    g.scale(d, d); g.fillStyle = YORU; g.fillRect(0, 0, W, H);
    const kaku = (r, p) => { const R = Math.min(r[2], r[3]) * .12 + p; g.beginPath(); g.roundRect ? g.roundRect(r[0] - p, r[1] - p, r[2] + 2 * p, r[3] + 2 * p, R) : g.rect(r[0] - p, r[1] - p, r[2] + 2 * p, r[3] + 2 * p); };
    // 舞台の灯りの考え方：人の目は、いちばん差の大きい所へ行く。だから灯す牌を派手にせず、まわりの差を落とす（明るさの比は 1:5 より大きく）。
    //   1つを切り出す時は縁をはっきりさせる。にじみは卓の地にだけ落とし、ほかの牌には掛けない（隣の手出しの牌が、灯ったツモ切りの牌と同じ明るさに見えないように）。影は黒でなく、卓の夜の色
    const nijimi = (c0, c1) => L.filter((r) => !r[4]).forEach((r) => { const x = r[0] + r[2] / 2, y = r[1] + r[3] / 2, q = Math.hypot(r[2], r[3]) / 2 + 11, a = g.createRadialGradient(x, y, q * .45, x, y, q); a.addColorStop(0, c0); a.addColorStop(1, c1); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); });
    g.globalCompositeOperation = 'destination-out'; nijimi('rgba(0,0,0,.34)', 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'source-over'; nijimi('rgba(255,190,104,.18)', 'rgba(255,190,104,0)'); g.fillStyle = YORU2; hoka.forEach((q) => { g.clearRect(q.left, q.top, q.width, q.height); g.fillRect(q.left, q.top, q.width, q.height); });
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; L.concat(toiL).forEach((r) => { kaku(r, .5); g.fill(); });
    g.globalCompositeOperation = 'source-over'; if (SOME) { g.fillStyle = `rgba(255,206,132,${SOME})`; L.forEach((r) => { kaku(r, .5); g.fill(); }); }
    if (FUCHI) { g.lineWidth = FUCHI; g.strokeStyle = 'rgba(255,212,138,.95)'; L.forEach((r) => { g.shadowColor = r[4] ? '#5dbcff' : 'rgba(255,184,92,.95)'; g.shadowBlur = (r[4] ? 9 : 7) * d; kaku(r, .5 + FUCHI / 2); g.stroke(); if (r[4]) g.stroke(); });   // いちばん新しい牌は、外の光を青のまま残す
      g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; L.forEach((r) => { kaku(r, .5); g.fill(); }); }
  }
  function tomosu(t) {
    clearTimeout(kesi); kind = tileKind(t.hai); toi = kiku();
    if (!maku) { maku = document.createElement('canvas'); maku.id = 'akari'; maku.setAttribute('aria-hidden', 'true'); document.documentElement.appendChild(maku); kata = ''; }
    egaku(); maku.getBoundingClientRect(); maku.classList.add('on'); document.documentElement.classList.add('akarichu');
    clearInterval(ban); ban = setInterval(() => { const k = ima() ? kiku() : '-'; if (k && k !== toi) { kesu(); return; } egaku(); }, MIHARI);   // 相手が打って並びが替わったら付いて行く。問いが出たら、卓を元の明るさへ返す
  }
  function kesu(sugu) {
    clearTimeout(kesi); clearInterval(ban); ban = 0; kind = -1; document.documentElement.classList.remove('akarichu');
    const m = maku; maku = null; if (!m) return;
    m.classList.remove('on'); if (sugu) m.remove(); else setTimeout(() => m.remove(), KIERU + 40);
  }
  function hanasu() {
    const o = osi; osi = null; if (!o) return; clearTimeout(o.t);
    nomu = o.tomo;   // 離した時に来る「押した」は、下の click で飲む。届くのが遅れて、次に触れた後になる事もあるので、次の指が離れるまで覚えておく
    if (o.tomo) { clearTimeout(kesi); kesi = setTimeout(kesu, NOKORI); }
  }
  addEventListener('pointerdown', (e) => {
    if (osi && !e.isPrimary) { const o = osi; clearTimeout(o.t); if (o.tomo) return; osi = null; return; }   // 2本目の指では始めない
    if (!e.isPrimary) return;
    hanasu(); kesu(true);
    if (e.button || !ima()) return;
    const t = pai(e.clientX, e.clientY); if (!t) return;
    const o = osi = { id: e.pointerId, x: e.clientX, y: e.clientY, tomo: false };
    o.t = setTimeout(() => { if (osi !== o || !ima()) return; const q = pai(o.x, o.y); if (!q) return; o.tomo = true; tomosu(q); }, NAGA);
    // 押している間に手牌が描き直されると、指の知らせは消えた牌にだけ届く。その牌でも、離した事を聞いておく
    if (e.target.addEventListener) ['touchend', 'touchcancel'].forEach((n) => e.target.addEventListener(n, () => { if (osi === o) hanasu(); }, { once: true, passive: true }));
  }, { capture: true, passive: true });
  addEventListener('pointermove', (e) => {
    const o = osi; if (!o || e.pointerId !== o.id) return;
    if (!o.tomo) { if (Math.hypot(e.clientX - o.x, e.clientY - o.y) > ZURE) { clearTimeout(o.t); osi = null; } return; }
    const q = pai(e.clientX, e.clientY); if (q && tileKind(q.hai) !== kind && ima()) tomosu(q);   // 灯したまま指を滑らせると、次の牌へ移る
  }, { capture: true, passive: true });
  ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, (e) => { if (osi && e.pointerId === osi.id) hanasu(); else if (e.isPrimary) nomu = false; }, { capture: true, passive: true }));
  addEventListener('touchmove', (e) => { if (osi && osi.tomo && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
  addEventListener('click', (e) => { if (!nomu || !e.detail) return; nomu = false; e.stopImmediatePropagation(); e.preventDefault(); }, true);
  addEventListener('contextmenu', (e) => { if (osi || (e.target.closest && e.target.closest('#table, #handrow, #dora'))) e.preventDefault(); }, true);
  // 牌の釦も、押すと blur が来る。窓そのものが離れた時だけ消す
  ['blur', 'pagehide', 'resize', 'keydown'].forEach((n) => addEventListener(n, (e) => { if (n === 'blur' && e.target !== window) return; hanasu(); kesu(true); }, { capture: true, passive: true }));
  return { kesu, onaji, ima: () => (maku ? { kind, kazu: JSON.parse(kata)[3].length } : null) };
})();
