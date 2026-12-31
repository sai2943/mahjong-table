'use strict';
// 配牌を、打つ画面のまま配る。伏せた手牌が、三席とも卓の縁から一緒に入り、並べ終えた形でそろって起きて、そのまま1打目に入る
//   場面は切り替えない：打つ画面の牌と同じ場所・同じ絵を、1枚の canvas に描き、終わった時に下の本物と入れ替わる（最後のこまと本物は同じ絵）
//   自分の牌は、手牌の絵と同じ見下ろしの角度（28度）で置いた箱として描く。回るのは左右の軸だけなので、見える面はいつも長方形になる
//   伏せている間は背だけを描き、表の絵は起こして見える面にだけ使う。画面を触ると、その場で終わる。触った指は、下の牌や釦に渡さない
window.KUBARU = (() => {
  const P = 28 * Math.PI / 180, SP = Math.sin(P), CP = Math.cos(P), PI = Math.PI;
  // 時間割り（ミリ秒）。配るのは1局目だけ。2局目からは、すぐ手牌が出る
  const J = { hairu: 60, hairuN: 520, okosu: 620, okosuMa: 2, okosuN: 270, dora: 640, doraN: 300 };
  const cut = (v) => Math.max(0, Math.min(1, v)), iv = (t, a, n) => cut((t - a) / n), io = (u) => (u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2), mix = (a, b, u) => a + (b - a) * u;
  const st = document.createElement('style');
  st.textContent = 'html.kubaru :is(#hand, .ehand, #dora) { visibility: hidden; } #kubaru { position: absolute; left: 0; top: 0; z-index: 60; touch-action: none; pointer-events: none; }';
  document.head.append(st);
  const E = {};
  const yomu = (u) => E[u] || (E[u] = new Promise((ok, ng) => { const m = new Image(); m.onload = () => ok(m); m.onerror = ng; m.src = u; }));
  // 画面の牌（背景の絵を重ねた物）を、同じ見た目の1枚の絵にする
  async function utsusu(e, d) {
    const s = getComputedStyle(e), { width: w, height: h } = vRect(e), v = document.createElement('canvas'), c = v.getContext('2d'); v.width = Math.round(w * d); v.height = Math.round(h * d); c.scale(v.width / w, v.height / h);
    const r = parseFloat(s.borderTopLeftRadius) || 0; c.beginPath(); if (r && c.roundRect) c.roundRect(0, 0, w, h, r); else c.rect(0, 0, w, h); c.clip();
    const U = s.backgroundImage.match(/url\("[^"]+"\)|[a-z-]+gradient\((?:[^()]|\([^()]*\))*\)|none/g) || [], Z = s.backgroundSize.split(', '), O = s.backgroundPosition.split(', ');
    const nagasa = (x, a, b) => (/%$/.test(x) ? parseFloat(x) / 100 * a : x === 'auto' ? b : parseFloat(x));
    for (let i = U.length - 1; i >= 0; i--) {
      if (!U[i].startsWith('url')) continue; const m = await yomu(U[i].slice(5, -2)), z = Z[i % Z.length].split(' '), W = nagasa(z[0], w, m.width), H = nagasa(z[1] || 'auto', h, m.height * W / m.width), o = O[i % O.length].split(' ');
      const X = /%$/.test(o[0]) ? (w - W) * parseFloat(o[0]) / 100 : parseFloat(o[0]), Y = /%$/.test(o[1]) ? (h - H) * parseFloat(o[1]) / 100 : parseFloat(o[1]); c.drawImage(m, X, Y, W, H);
    }
    const n = e.querySelector('.hana'), q = n && getComputedStyle(n); if (n && n.getClientRects().length && q.visibility !== 'hidden' && q.opacity !== '0' && q.color !== 'rgba(0, 0, 0, 0)' && parseFloat(q.fontSize)) { c.font = `${q.fontWeight} ${q.fontSize} ${q.fontFamily}`; c.fillStyle = q.color; c.textAlign = 'center'; c.textBaseline = 'middle'; const a = vRect(e), b = vRect(n); c.fillText(n.textContent, (b.left + b.right) / 2 - a.left, (b.top + b.bottom) / 2 - a.top + parseFloat(q.fontSize) * .04); }
    return v;
  }
  let kage = null;   // ぼかした影の型
  function kageE() { if (kage) return kage; kage = document.createElement('canvas'); kage.width = kage.height = 96; const c = kage.getContext('2d'); c.shadowColor = '#000'; c.shadowBlur = 20; c.shadowOffsetX = 200; c.fillStyle = '#000'; c.fillRect(-200 + 20, 20, 56, 56); return kage; }
  const oto = (k, r, i) => { if (window.OTO_ON && OTO.haipai) try { OTO.haipai(k, r, i); } catch (e) { /* 鳴らせなくても続ける */ } };
  let ima = null;
  const yame = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden || !document.documentElement.classList.contains('land');
  // o = { te: 自分の牌（枚数を確かめるだけ）, oya: 親の席（0自分 1下家 2上家） }。終わると解ける
  async function hajimeru(o) {
    if (ima) ima.owaru(); if (yame()) return; const H = document.documentElement, hand = document.getElementById('hand');
    let owatta = false, toku; const machi = new Promise((r) => { toku = r; });
    const v = document.createElement('canvas'); v.id = 'kubaru'; v.style.background = '#081017'; H.classList.add('kubaru');   // 絵の支度の間も暗いまま（明るい空の卓を見せない）
     document.body.append(v);
    const shimau = () => { if (owatta) return; owatta = true; cancelAnimationFrame(raf); removeEventListener('resize', shimau); ima = null; H.classList.remove('kubaru'); c.clearRect(0, 0, v.width, v.height); v.remove(); mihari = true; toku(); };
    // 最後のこまの下に本物を出し、0.11秒で溶かす（影と、ドラの明かりの違いを見せない）
    const nokosu = () => { H.classList.remove('kubaru'); const a = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }); a.onfinish = shimau; };
    let raf = 0; const c = v.getContext('2d'), me = { owaru: shimau }; ima = me; addEventListener('resize', shimau);
    try {
      const d = Math.min(3, devicePixelRatio || 1), BW = document.body.offsetWidth, BH = document.body.offsetHeight; v.width = Math.round(BW * d); v.height = Math.round(BH * d); v.style.width = BW + 'px'; v.style.height = BH + 'px';
      const B = [...hand.querySelectorAll('.tilebtn:not(.ghostslot) > .t')], N = B.length; if (!N || N !== o.te.length) { shimau(); return machi; }
      const R = B.map(vRect), { width: w, height: h } = R[0];
      const omote = await Promise.all(B.map((e) => utsusu(e, d))), ura = await yomu(new URL('pai_ura.png', document.baseURI).href), dz = document.querySelector('#dora .t'), de = dz && await utsusu(dz, d), dr = dz && vRect(dz);
      const waki = await Promise.all([1, 2].map(async (r) => { const L = [...document.querySelectorAll(`#${r === 1 ? 'edgeR' : 'edgeL'} .ehand > *`)]; if (r === 1) L.reverse(); return { r, e: L[0] && await utsusu(L[0], d), q: L.map(vRect) }; }));
      const mid = document.getElementById('center'), C = mid && vRect(mid), tb = document.getElementById('table'), TB = tb && vRect(tb);
      if (owatta) return machi;
      const sf = h - 1.174 * w, D = sf / SP, HH = (h - sf) / CP, X = R.map((q) => q.left), yb = R[0].top + h, naru = new Set();
      const narasu = (t, ji, k, r, i) => { const n = k + r + '-' + i; if (t >= ji && !naru.has(n)) { naru.add(n); oto(k, r, i); } };
      const hikari = (n) => .62 + .5 * Math.max(0, n[0] * .8 + n[1] * .6);
      const kagu = (x, y, W, h2, a) => { if (a > .01) { c.globalAlpha = a; c.drawImage(kageE(), x - W * .36, y - h2 * .36, W * 1.72, h2 * 1.72); c.globalAlpha = 1; } };
      const nuri = (x, y, W, h2, k) => { if (Math.abs(k - 1) < .012) return; c.fillStyle = k < 1 ? `rgba(8,16,24,${Math.min(.8, (1 - k) * .9)})` : `rgba(255,255,250,${Math.min(.5, (k - 1) * .8)})`; c.fillRect(x, y, W, h2); };
      // 伏せた牌の背：1枚ずつ、角の丸み・つなぎ目の影・縁の光。yoko＝相手の、横に並ぶ牌（左右に並ばず上下に並ぶ）
      function senaka(x, y, W, h2, yoko) {
        const r = Math.min(W, h2) * .16; c.save(); c.fillStyle = '#0c2a25'; c.fillRect(x, y, W, h2); c.beginPath(); if (c.roundRect) c.roundRect(x + (yoko ? 0 : .35), y + (yoko ? .35 : 0), W - (yoko ? 0 : .7), h2 - (yoko ? .7 : 0), yoko ? r : [r, r, r * .3, r * .3]); else c.rect(x, y, W, h2); c.clip();
        c.drawImage(ura, 3, 10, ura.width - 6, ura.height - 34, x, y, W, h2); let g = yoko ? c.createLinearGradient(0, y, 0, y + h2) : c.createLinearGradient(x, 0, x + W, 0); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.12, 'rgba(255,255,255,.07)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(.9, 'rgba(0,12,10,.12)'); g.addColorStop(1, 'rgba(0,12,10,.42)'); c.fillStyle = g; c.fillRect(x, y, W, h2);
        if (!yoko && h2 > 3) { c.fillStyle = 'rgba(226,255,244,.34)'; c.fillRect(x, y, W, 1); } c.restore();
      }
      // 自分の牌1枚：x 左端、f 伏せ（1）〜起きた（0）
      function pai(e, x, f) {   // 手前の下の辺は、いつも卓に着いたまま（見える一番下を、手牌の下の端に合わせる）
        const a = f * PI / 2, s = Math.sin(a), k = Math.cos(a), hiku = (Y, Z) => (Y * s + Z * k) * SP - (Y * k - Z * s) * CP, zz = -Math.max(hiku(0, 0), hiku(HH, 0)) / SP, sy = (Y, Z) => yb - (Y * k - Z * s) * CP + (Y * s + Z * k + zz) * SP;   // Y＝牌の下から上、Z＝表が0・背が-D
        const t0 = sy(HH, -D), t1 = sy(HH, 0);
        if (Math.cos(a + P) > 0) { const b = sy(0, 0); if (b - t1 > .4) { c.drawImage(e, 0, sf * d, e.width, e.height - sf * d, x, t1, w, b - t1); } }
        else { const b = sy(0, -D); if (t0 - b > .4) { senaka(x, b, w, t0 - b, 0); nuri(x, b, w, t0 - b, (.72 + .34 * hikari([s, -k]))); const g = c.createLinearGradient(0, b, 0, t0); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.1)'); c.fillStyle = g; c.fillRect(x, b, w, t0 - b); } }
        if (t1 - t0 > .4) { if (f > .02) { const g = c.createLinearGradient(0, t0, 0, t1); g.addColorStop(0, '#5a9a86'); g.addColorStop(.2, '#4a8573'); g.addColorStop(.245, '#3d7364'); g.addColorStop(.25, '#f1f0eb'); g.addColorStop(1, '#dcdad3'); c.fillStyle = g; c.fillRect(x, t0, w, t1 - t0); } if (f < .4) { c.globalAlpha = 1 - f / .4; c.drawImage(e, 0, 0, e.width, sf * d, x, t0, w, t1 - t0); c.globalAlpha = 1; } if (f > .02) { c.fillStyle = `rgba(20,30,30,${.42 * f})`; c.fillRect(x, t0, .7, t1 - t0); c.fillStyle = `rgba(20,30,30,${.2 * f})`; c.fillRect(x + w - 2, t0, 2, t1 - t0); c.fillStyle = `rgba(255,255,255,${.5 * f})`; c.fillRect(x + .8, t0, 1, t1 - t0); c.fillRect(x, t1 - 1.6, w, 1.6); } }
      }
      const hairu = (t) => { const u = iv(t, J.hairu, J.hairuN); return (1 - u) ** 3; };   // 1（画面の縁の外）〜0（手牌の場所）。初めは速く、止まる所はやわらかく
      const owari = Math.max(J.okosu + (N - 1) * J.okosuMa + J.okosuN, J.dora + J.doraN) + 40; let tm = 0, mae2 = 0;
      function waku(t) {
        c.setTransform(v.width / BW, 0, 0, v.height / BH, 0, 0); c.clearRect(0, 0, BW, BH); if (t < 220) { c.globalAlpha = 1 - io(t / 220); c.fillStyle = '#081017'; c.fillRect(0, 0, BW, BH); c.globalAlpha = 1; } v.style.background = '';   // 前の画面からのつなぎ：暗がりから0.2秒で卓が出る
        const hz = hairu(t); if (hz === 0) narasu(t, 0, 'oku', 0, 0);
        // 相手2人
        waki.forEach((S2) => {
          if (!S2.e) return; const { r, q } = S2, n = q.length, W = q[0].width, p = q[0].height, fw = p * 4 / 3, soto = r === 1, ox = soto ? q[0].right : q[0].left;
          q.forEach((z, i) => {
            const kura = 1, dx = (soto ? BW - ox + fw + 6 : -(ox + fw + 6)) * hz;
            const f = 1 - io(iv(t, J.okosu, J.okosuN)), wa = W * Math.cos(f * PI / 2), wb = fw * Math.sin(f * PI / 2), x0 = soto ? ox - wa : ox, xb = soto ? ox - wa - wb : ox + wa, cx = soto ? ox - (wa + wb) / 2 : ox + (wa + wb) / 2;
            c.save();
            c.translate(dx, 0); if (f > 0) kagu(cx - (wa + wb) / 2 + 1, z.top + 2, wa + wb, p, .32);
            if (wb > .4) { senaka(xb, z.top, wb, p, 1); nuri(xb, z.top, wb, p, kura * (.82 + .2 * f)); }
            if (wa > .4) { c.drawImage(S2.e, x0, z.top, wa, p); nuri(x0, z.top, wa, p, kura * (1 - .25 * f)); }
            c.restore();
          });
        });
        // 自分
        c.save(); c.translate(0, (BH - R[0].top + 8) * hz);
        const F = X.map((_, i) => 1 - io(iv(t, J.okosu + i * J.okosuMa, J.okosuN)));   // 伏せたまま並べ終えてあるので、起きた時にはもう整っている
        F.forEach((f, i) => { const dp = mix(D, HH, f) * SP; kagu(X[i] + 1, yb - dp, w, dp, .3); });
        F.forEach((f, i) => pai(omote[i], X[i], f)); c.restore();
        narasu(t, J.okosu + J.okosuN * .62, 'okosu', 0, 90);   // そろって立つ所で、短く1度
        // ドラ表示牌：伏せて置いてあり、手前へ返る
        if (de) { const u = iv(t, J.dora, J.doraN), a = io(u) * PI, k = Math.cos(a), dw = dr.right - dr.left, dh = dr.bottom - dr.top, z = 1 + .22 * Math.sin(a), hh = Math.abs(k) * dh * z, at = Math.sin(a) * dh * .42, W = dw * z, x = (dr.left + dr.right - W) / 2, cy = (dr.top + dr.bottom) / 2 - Math.sin(a) * dh * .12, mi = iv(t, 0, 160);
          c.globalAlpha = mi; kagu(dr.left + 1, dr.top + 2, dw, dh, .3 * mi); c.globalAlpha = mi; const y0 = cy - (hh + at) / 2;
          if (at > .5) { c.fillStyle = '#d8d6cf'; c.fillRect(x, k > 0 ? y0 : y0 + hh, W, at); c.fillStyle = '#4b8675'; c.fillRect(x, k > 0 ? y0 : y0 + hh + at * .74, W, at * .26); }
          const ats = dw * .2, yy = (k > 0 ? y0 + at : y0) + hh; if (at < ats) { const v2 = ats - at, m2 = k > 0 ? ['#4b8675', '#c9c6be', .3] : ['#c9c6be', '#4b8675', .7]; c.fillStyle = m2[0]; c.fillRect(x, yy - 2, W, v2 * m2[2] + 2); c.fillStyle = m2[1]; c.fillRect(x, yy + v2 * m2[2], W, v2 * (1 - m2[2])); }
          c.drawImage(k > 0 ? ura : de, x, k > 0 ? y0 + at : y0, W, hh); nuri(x, k > 0 ? y0 + at : y0, W, hh, k > 0 ? .8 + .2 * k : .75 - .25 * k); c.globalAlpha = 1; if (u === 1) narasu(t, 0, 'dora', 0, 0); }
      }
      const koma = (n) => { if (owatta) return; if (hoka()) { shimau(); return; } tm += Math.min(40, mae2 ? n - mae2 : 0) * (window.KUBARU_HAYASA || 1); mae2 = n; const t = tm;   // こまが落ちても、動きは飛ばさない
        if (t >= owari) { nokosu(); return; } try { waku(t); } catch (e) { console.error('kubaru', e); shimau(); return; } raf = requestAnimationFrame(koma); };
      me.waku = waku; me.owari = owari; if (window.KUBARU_TOMERU) { waku(0); return machi; } raf = requestAnimationFrame(koma);
    } catch (e) { console.error('kubaru', e); shimau(); }
    return machi;
  }
  // 卓の側（ザン・DUO・五等で共通。S・G・ex などは app.js の物）。配り終えた時（だれも切っていない、抜いてもいない時）の盤を作って見せ、終わったら owari へ進む。先の打牌・抜き・点の動きは、配っている間は出さない
  function taku(pts, owari) {
    const kagi = () => [G.sid, G.handNo, G.seed].join(':'), saki = S, k = kagi(), V = saki.ev ? (ex.api_view(1), readState()) : JSON.parse(JSON.stringify(saki)), mi = V.players[G.human];
    if (saki.ev) ex.api_refresh();
    if (mi.pulled.length) mi.hand = mi.hand.slice(0, -1).concat(mi.pulled);   // 1つめの出来事が自分の抜きなら、代わりに来た1枚（最後）を返し、抜いた牌を戻す
    const te = mi.hand.slice();
    V.players.forEach((q, i) => { const n = q.hand.length || q.nHand ? (i === V.dealer ? 14 : 13) : 0; Object.assign(q, { riichi: false, dbl: false, open: false, visible: false, furiten: false, melds: [], pulled: [], river: [], rflag: [], nHand: n, nNorth: 0, nFlower: 0 }); if (i !== G.human) q.hand = Array(n).fill(-1); });
    Object.assign(V, { status: 9, pdrawn: -1, kyotaku: G.kyotaku, opts: null, wins: [], ptile: -1, lastWho: -1 }); if (V.ten && pts) V.ten.pts = pts.slice();
    S = V; playing = true; const seq = ++mise; draw();
    K.hajimeru({ te, oya: rel(V.dealer) }).then(() => { if (seq !== mise || k !== kagi() || G.decs.length) return; playing = false; S = saki; owari(); });
  }
  // 押した指の扱い：配っている間に触ると、その場で終わる（その指は、下の牌や釦に渡さない）。続けて同じ所を押している間（0.55秒より近い、40px の中）は、配り終えた後も受け止める。
  // 別の所を触った時、間があいた時は、待たせずに、そのまま下の牌や釦へ通す
  let mae = null, mihari = false, tomete = false, haya = false;   // haya＝0.35秒より近い連打。入った所でなくても、そこへ守りを移す（ゆっくりなら、牌を選んで切る2回押しと見分けられないので移さない）
  const hoka = () => !!document.querySelector('.panel.on');
  const tsuzuki = (e) => { const n = typeof itsu === 'function' ? itsu(e) : performance.now(), z = !!mae && n - mae.t < 550 && Math.hypot(e.clientX - mae.x, e.clientY - mae.y) < 40; haya = z && n - mae.t < 350; mae = { x: e.clientX, y: e.clientY, t: n }; return z; };
  addEventListener('pointerdown', (e) => {
    const z = tsuzuki(e); tomete = false; if (hoka()) { mihari = false; if (ima) ima.owaru(); mihari = false; return; }   // 卓の上に、受付などの別の画面が出ている時は、押しを受け止めない
    if (ima) { tomete = true; if (!z) { oto('tomeru'); ima.owaru(); } } else if (mihari) { mihari = false; if (z) { if (typeof renda === 'function') renda(e, haya ? 2 : true); else tomete = true; } }   // 配り終えた後は、卓の側の連打の守りへ引き継ぐ（選ぶのは通り、切るのは止まる）
    if (tomete) { if (typeof renda === 'function') renda(e, haya ? 2 : true); e.stopImmediatePropagation(); e.preventDefault(); }   // 受け止めた押しも、卓に入る釦の連打に数える
  }, true);
  for (const k of ['pointerup', 'click', 'mousedown', 'mouseup', 'touchstart', 'touchend']) addEventListener(k, (e) => { if (tomete) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (k === 'click') tomete = false; } }, { capture: true, passive: false });
  const K = { hajimeru, taku, get ima() { return ima; } }; return K;
})();
