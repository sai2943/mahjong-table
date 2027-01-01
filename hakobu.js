'use strict';
// 牌と棒が、出した人の所から動いて届く（五等・ザン・DUO の3つのページが読む）。待ち時間は足さない：1手の間（ふつう0.4秒）の中で動き終える
//   相手の打牌：手の横に1枚引く → ツモ切りはその牌が、手出しは手の中から別の牌が河へ出て、引いた牌が空いた所へ入る
//     手の中のどこから出たかは、本当の場所を使わない（並びから手が読めてしまうため）。席と巡目だけで決める
//   自分の打牌・鳴かれた牌：元の場所から河・鳴いた人の前へ。リーチ：棒が、宣言した人の前から供託の所へ。局の始まり：積んである本場と供託を1度だけ起こす
//   呼ぶ所：settle（mae → draw → ugoku）、draw の終わり（hajimari・nokori）。押して飛ばした時・動きを減らす設定・振り返りの盤では何もしない
window.HAKOBU = (() => {
  const HIKI = 110, TOBI = 170, ED = ['hand', 'edgeR', 'edgeL'], KW = ['riverM', 'riverR', 'riverL'];
  const st = document.createElement('style');
  st.textContent = '.hk-bou { position: absolute; z-index: 8; pointer-events: none; margin: 0 !important; } html.land.pai .edge .ehand > .hk-hiki { position: absolute; margin: 0; z-index: 2; } .river .cell.hk-tobu { z-index: 6; }';
  document.head.append(st);
  const yame = () => matchMedia('(prefers-reduced-motion: reduce)').matches || (typeof rv !== 'undefined' && rv) || !document.documentElement.classList.contains('land');
  const naka = (q) => [(q.left + q.right) / 2, (q.top + q.bottom) / 2];
  const saigo = (r) => [...document.querySelectorAll(`#${KW[r]} .cell > .t`)].pop();
  // 棒を送る時か。棒受けのある卓（ザン）では、宣言した牌が通って、棒が受けに入る時。ほかは宣言した時
  const seiritsu = (a, b, i) => window.TAKUNAKA && document.documentElement.classList.contains('tnk') ? b.status !== 0 && b.players[i].riichi && !a.delta[i] && b.delta[i] : b.players[i].riichi && !a.players[i].riichi;
  let ima = [];
  // 局を始めた時（settle(0, null)）の印と、いちばん後に見せた場面。打ちかけの続きは settle(S.ev, S) から入るので、局の始まりとは見ない
  let hajime = '', maeno = null, mita = false; const ban = () => G.sid + ':' + G.handNo;
  const tsunagu = () => { const moto = settle; settle = function (e, kara, ...x) { if (!e && !kara) hajime = ban(); maeno = !(G.speed > 0) || !kara ? null : maeno && !(mita && skip) ? maeno : kara; mita = !!x[0]; return moto(e, kara, ...x); }; };   // maeno が残っている＝描く前に、自動の答えで次へ進んだ
  if (typeof settle === 'function') tsunagu(); else addEventListener('DOMContentLoaded', tsunagu);   // 五等のページは、app.js より先にこの部品を読む
  const tomeru = () => { ima.forEach((f) => { try { f(); } catch (e) { /* もう無い */ } }); ima = []; };
  // 着いた時に鳴らす音（oto.js が預ける。関数が無ければ何もしない）。途中で止めた時も鳴らす。1回しか鳴らない
  const azu = (k) => { const f = window.OTO_ON && OTO.azukaru ? OTO.azukaru(k) : null; if (!f) return () => {}; let z = false; const g = () => { if (!z) { z = true; f(); } }; ima.push(g); return g; };
  const chi = (na, x) => { if (window.OTO_ON && OTO[na]) OTO[na](x); };
  // 描き直す前に、何が動くかと、元の場所を取る
  function mae(a, b) {
    tomeru(); if (yame() || !a || !b || !a.players[0].river || document.hidden) return null; const o = {}, z = maeno || a; if (playing) { maeno = b; mita = true; }
    for (let i = 0; i < 3; i++) {
      const p = a.players[i], q = b.players[i], r = rel(i);
      if (q.river.length > p.river.length) { const n = q.river.length - 1; o.da = { i, r, t: q.river[n], giri: !!(q.rflag[n] & 1), n }; if (!r) { const e = [...document.querySelectorAll('#hand .t')].find((x) => x.hai === o.da.t); if (e && e.offsetWidth) o.da.kara = vRect(e); } }
      if (q.melds.length > p.melds.length) { const m = q.melds[q.melds.length - 1]; if (m.from >= 0 && m.from !== i) { const e = saigo(rel(m.from)); if (e) o.naki = { r, t: e.hai, kara: vRect(e) }; } }
      if (seiritsu(z, b, i)) o.bou = { i, r };
    }
    return o;
  }
  // dx, dy だけ離れた所から、いまの場所へ
  function yose(e, kara, ms, ato, saki) {
    const [x, y] = naka(kara), [X, Y] = naka(vRect(e)); const c = e.closest('.cell') || e; c.classList.add('hk-tobu');
    const w = c.animate([{ transform: `translate(${x - X}px, ${y - Y}px)`, opacity: 1 }, { transform: `translate(${(x - X) * .06}px, ${(y - Y) * .06}px)`, opacity: 1, offset: .82 }, { transform: 'none', opacity: 1 }], { duration: ms, delay: ato, easing: 'cubic-bezier(.3,.1,.3,1)' });
    if (ato) { const k = c.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ato }); ima.push(() => k.cancel()); }
    const owari = () => c.classList.remove('hk-tobu'); w.onfinish = () => { owari(); if (saki) saki(); }; ima.push(() => { w.cancel(); owari(); });
  }
  function ugoku(o, ma) {
    if (!o || !(ma > 0)) return; const k = Math.min(1, ma / 400), haya = ma < 200;
    if (o.da) {
      const e = saigo(o.da.r); if (e && e.hai === o.da.t) {
        if (!o.da.r) { if (o.da.kara) yose(e, o.da.kara, Math.round(130 * Math.max(.7, k)), 0, azu('dahai')); }
        else {
          const h = document.querySelector(`#${ED[o.da.r]} .ehand`), A0 = h ? [...h.children] : [], B0 = A0.filter((c) => c.classList.contains('bk')), L = B0.length > 1 ? B0 : A0, ura = L === B0;
          if (L.length) { const oto = azu('dahai');
            if (haya || L.length < 2 || !ura) yose(e, vRect(L[L.length >> 1]), haya ? 90 : Math.round(TOBI * k), 0, oto);   // 開いた手（オープン）は、引く所を見せない
            else {
              const migi = o.da.r === 1, owa = migi ? L[0] : L[L.length - 1], q = vRect(owa), H = vRect(h), t = q.bottom - q.top, s = migi ? -1.42 : 1.62;   // 引いた牌は、その人の右手の側に離して置く
              const g = owa.cloneNode(true); g.classList.add('hk-hiki'); g.style.cssText = `position:absolute;left:${q.left - H.left}px;top:${q.top - H.top + s * t}px;width:${q.right - q.left}px;height:${t}px`; h.prepend(g); ima.push(() => g.remove());
              const hi = Math.round(HIKI * k), to = Math.round(TOBI * k), A = g.animate([{ transform: `translateX(${migi ? -20 : 20}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: Math.round(hi * .8), easing: 'ease-out' }); ima.push(() => A.cancel());
              if (o.da.giri) { yose(e, vRect(g), to, hi, oto); const T = setTimeout(() => g.remove(), hi); ima.push(() => clearTimeout(T)); }
              else {
                const n = 1 + (o.da.n * 5 + o.da.i * 3) % Math.max(1, L.length - 2), c = L[migi ? L.length - 1 - n : n], z = vRect(c); yose(e, z, to, hi, oto);
                const B = c.animate([{ opacity: 0 }, { opacity: 0 }], { duration: to + 60, delay: hi }); ima.push(() => B.cancel());
                const G = g.animate([{ transform: 'none' }, { transform: `translateY(${z.top - q.top - s * t}px)` }], { duration: 90, delay: hi + to - 40, easing: 'ease-in-out', fill: 'forwards' }); G.onfinish = () => { g.remove(); chi('ireru', o.da.r); }; ima.push(() => G.cancel());
              }
            }
          }
        }
      }
    }
    if (o.naki) { const e = [...document.querySelectorAll(o.naki.r ? `#${ED[o.naki.r]} .emelds .t` : '#mymeld .t')].filter((x) => x.hai === o.naki.t && x.offsetWidth).pop(); if (e) yose(e, o.naki.kara, Math.round(200 * k), 0); }
    if (o.bou) bou(o.bou, k);
  }
  const kyo = () => [...document.querySelectorAll('.cten')].find((e) => e.offsetWidth);
  // 供託の印（棒の卓は棒、五等はチップ）と同じ物を、宣言した人の前から送る
  function bou(b, k) {
    const u = window.TAKUNAKA && TAKUNAKA.bou(b.r), e = u || kyo(), tb = document.getElementById('table'), h = document.getElementById(ED[b.r]); if (!e || !tb || !h) return;   // u＝盤に棒受けがある卓（ザン）では、その席の受け
    const T = vRect(tb), q = vRect(e), s = saigo(b.r), [sx, sy] = naka(s ? vRect(s) : vRect(h)), [hx, hy] = naka(vRect(h)), m = b.r ? .22 : .34, x = sx + (b.r ? (hx - sx) * m : 0), y = sy + (b.r ? 0 : (hy - sy) * m), [X, Y] = naka(q), c = getComputedStyle(e), g = document.createElement('i'), ato = Math.round(300 * k), W = q.right - q.left, H = q.bottom - q.top;
    g.className = 'hk-bou'; g.style.cssText = `left:${q.left - T.left}px;top:${q.top - T.top}px;width:${W}px;height:${H}px;background:${c.background};border-radius:${c.borderRadius}`; tb.append(g); ima.push(() => g.remove());
    const oto = azu('riichi');
    const A = g.animate([{ transform: `translate(${x - X}px, ${y - Y}px) scale(2.6)`, opacity: 0 }, { transform: `translate(${x - X}px, ${y - Y}px) scale(2.6)`, opacity: 1, offset: .15 }, { transform: `translate(${x - X}px, ${y - Y}px) scale(2.6)`, opacity: 1, offset: .4 }, { transform: 'none', opacity: 1 }], { duration: Math.round(560 * k), delay: ato, easing: 'ease-in-out', fill: 'both' });
    if (u) { const B = u.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ato + Math.round(560 * k) }); ima.push(() => B.cancel()); }   // 着くまでは、受けを空けておく
    A.onfinish = () => { oto(); g.remove(); if (!u) okosu(e.parentElement, 0); };
  }
  function okosu(e, ato) { if (e) e.animate([{ transform: 'none', filter: 'none' }, { transform: 'scale(1.1)', filter: 'brightness(1.5) drop-shadow(0 0 5px #ffd98a)', offset: .3 }, { transform: 'none', filter: 'none' }], { duration: 620, delay: ato, easing: 'ease-out' }); }
  // 左の人の宣言牌が通ると、次は自分の番。その間に見せる場面が無いので、最後に描いた所で、まだ送っていない棒を送る
  function nokori() {
    if (!maeno || playing) return; const a = maeno; maeno = null; if (!S || !(S.status > 0) || (mita && skip) || yame() || document.hidden || !a.players[0].river) return;
    const i = [0, 1, 2].find((j) => seiritsu(a, S, j)); if (i !== undefined) bou({ i, r: rel(i) }, Math.min(1, (S.players[G.human].riichi ? Math.min(G.speed, 130) : G.speed) / 400));
  }
  // 局の始まり：本場の棒（百点棒）が親の前に、供託の棒（五等はチップ）が供託の所に置かれる。1局に1度だけ、局を本当に始めた時だけ（打ちかけの続きでは出さない）。供託は持ち越しの分だけ（この局のリーチは、その人の前から送る）。打ち始めは待たせない
  let kyoku = '', kieru = [];
  function hajimari() {
    nokori(); if (typeof S === 'undefined' || !S || !(S.status > 0)) return; const lob = document.getElementById('lobby'); if (lob && lob.classList.contains('on')) return;   // 受付の後ろで配られた局は、卓に入ってから
    const k = ban(), kyo0 = curStart.k; if (kyoku === k) return; kyoku = k; kieru.forEach((e) => e.remove()); kieru = []; if (k !== hajime || yame() || document.hidden || !(S.honba > 0 || kyo0 > 0)) return;
    const tb = document.getElementById('table'), mid = document.getElementById('center'), hb = [...document.querySelectorAll('.csticks .sk')].find((e) => /本場/.test(e.textContent) && e.offsetWidth), ky = kyo(), TN = window.TAKUNAKA, hi = (TN && TN.hi()) || hb, mo = (TN && TN.mochi()) || ky; if (!tb || !mid) return;
    const T = vRect(tb), C = vRect(mid), put = (css, x, y, X, Y, ato, i, saki, sq) => {   // x, y＝置く所。X, Y＝しまう所
      const g = document.createElement('i'); g.className = 'hk-bou'; g.style.cssText = css; g.style.left = x - T.left - parseFloat(g.style.width) / 2 + 'px'; g.style.top = y - T.top - parseFloat(g.style.height) / 2 + 'px'; tb.append(g); kieru.push(g);
      const A = g.animate([{ transform: 'translateY(-16px) scale(1.5)', opacity: 0, easing: 'ease-in' }, { transform: 'none', opacity: 1, offset: .13 }, { transform: 'none', opacity: 1, offset: .72, easing: 'ease-in-out' }, { transform: `translate(${X - x}px, ${Y - y}px) scale(${sq})`, opacity: 1, offset: .97 }, { transform: `translate(${X - x}px, ${Y - y}px) scale(${sq})`, opacity: 0 }], { duration: 1150, delay: ato, fill: 'both' });
      setTimeout(() => { if (g.isConnected) chi('oku', i); }, ato + 150); A.onfinish = () => { g.remove(); if (saki) saki(); };
    };
    const n = Math.min(5, S.honba), r = rel(S.dealer), m = Math.min(5, S.ten ? Math.round(kyo0 / 1000) : kyo0); let ato = 120;
    if (n && hb) {
      const q = vRect(hi), [X, Y] = naka(q), hx = naka(vRect(document.getElementById(ED[r])))[0], hy = vRect(document.getElementById('hand')).top, cx = naka(C)[0], cy = naka(C)[1];
      const x0 = r === 0 ? cx + (C.right - C.left) * .62 : r === 1 ? C.right + (hx - C.right) * .5 : C.left + (hx - C.left) * .5, y0 = r === 0 ? C.bottom + (hy - C.bottom) * .55 : cy + (r === 1 ? -1 : 1) * (C.bottom - C.top) * .36;   // 親の右手の側。河と顔を避ける
      for (let i = 0; i < n; i++) put('width:52px;height:6px;border-radius:2px;background:radial-gradient(circle, #1f2a33 0 1px, transparent 1.5px) 50% 50% / 5px 3px content-box, linear-gradient(#fffdf4, #ddd2b4);padding:0 14px;box-sizing:border-box;box-shadow:0 1px 2px rgba(0,0,0,.6)', x0, y0 + i * 9, X, Y, ato + i * 90, i, i === n - 1 ? () => { if (hi === hb) okosu(hb, 0); } : null, .5);
      ato += n * 90 + 60;
    }
    if (m && ky) {
      const q = vRect(ky), [X, Y] = naka(vRect(mo)), c = getComputedStyle(ky), w = q.right - q.left, h = q.bottom - q.top, ue = mo === ky && Y < C.top;   // 五等の供託は上の帯にある
      const y0 = ue ? q.bottom + 22 : C.bottom - (C.bottom - C.top) * .5;
      for (let i = 0; i < m; i++) { const z = w > h * 1.6 ? 2.6 : 1.5; put(`width:${w * z}px;height:${h * z}px;border-radius:${c.borderRadius};background:${c.background};background-size:${w > h * 1.6 ? c.backgroundSize : '100% 100%'};box-shadow:0 1px 2px rgba(0,0,0,.6)`, ue ? X + (i - (m - 1) / 2) * (w * z + 3) : naka(C)[0], ue ? y0 : y0 + (i - (m - 1) / 2) * (h * z + 4), X, Y, ato + i * 90, i, i === m - 1 ? () => okosu(mo === ky ? ky.parentElement : mo, 0) : null, 1 / z); }
    }
  }
  return { mae, ugoku, hajimari, tomeru };
})();
