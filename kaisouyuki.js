'use strict';
// ---- 夜話「お届け先は二階」の回想：場面の割りと、この話だけの場面（ノート・待ち席・窓・雪の夜）。進め方と字は kaisou.js ----
//   L の書き方は kaisou.js と同じ。この話だけの物：ao・tsu＝あおいとツバメの顔。X＝寄り。kaku＝ノートに描けている所まで（1 頭 2 胴 3 目 4 腕 5 バケツ 6 二つめの頭）
if (window.KAISOU && KAISOU.tasu) (() => {
  const A = { futsu: 'aoi', good: 'aoi_good', riichi: 'aoi_riichi', sad: 'aoi_sad', think: 'aoi_think' }, B = { futsu: 'futsu', good: 'good', riichi: 'riichi', sad: 'sad' };   // B は kaisou.js にある名前のまま
  const MADO = [[1119, 337], [1420, 349], [1401, 601], [1365, 598], [1363, 560], [1345, 558], [1268, 576], [1172, 554], [1172, 498], [1144, 488], [1138, 500], [1134, 518], [1112, 520]];   // 待ち席の絵（1536×1024）の、窓の硝子の形。前の椅子は抜いてある
  // 絵の x0〜x1 を画面の幅いっぱいに、y0 を上の端に合わせる
  const awase = (s, x0, x1, y0) => { const w = s.T ? s.w : Math.max(s.w, 912 * s.u), k = w / (x1 - x0); return { k, x: s.cx - w / 2 - x0 * k, y: -y0 * k }; };

  // 雪。1粒の絵を先に作っておき、置く所だけを替える。動きを減らす設定では、止めた絵を1度だけ描く
  function yuki(K, o) {
    const c = K.mk('canvas'), x = c.getContext('2d'), tubu = K.mk('canvas'), g = tubu.getContext('2d'); c.style.position = 'absolute'; tubu.width = tubu.height = 64;
    const e = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, '#dee8f8ff'], [o.kata || .15, '#d2e0f5b3'], [1, '#c8daf400']].forEach(([t, i]) => e.addColorStop(t, i)); g.fillStyle = e; g.fillRect(0, 0, 64, 64);
    let P = [], w = 0, h = 0, u = 1, id = 0, mae = 0, s = o.tane || 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
    const kaku = (t) => { x.clearRect(0, 0, w, h); for (const p of P) { const d = o.r * u * (.45 + p.z * .9), y = (p.y + t * (.035 + .05 * p.z) * 420 * u / h) % 1 * (h + 2 * d) - d, X = p.x * w + Math.sin(t * .5 + p.f) * 11 * u; x.globalAlpha = o.a * (.35 + .65 * p.z); x.drawImage(tubu, X - d, y - d, 2 * d, 2 * d); } };
    const mawaru = (t) => { if (!c.isConnected && mae) { id = 0; return; } id = requestAnimationFrame(mawaru); if (t - mae < 30) return; mae = t; kaku(t / 1000); };
    return { c, oku(bx, by, bw, bh, un, kata) { const r = Math.min(devicePixelRatio || 1, 2); w = bw; h = bh; u = un; K.oku(c, bx, by, w, h); c.width = w * r; c.height = h * r; x.scale(r, r); c.style.clipPath = kata || ''; const n = Math.max(4, Math.round(o.n * w * h / (912 * 420 * u * u))); s = o.tane || 7; P = Array.from({ length: n }, () => ({ x: R(), y: R(), z: R(), f: R() * 6.3 })); kaku(5); if (!id && !K.shizuka()) id = requestAnimationFrame(mawaru); }, owari() { cancelAnimationFrame(id); id = 0; } };
  }
  // 人。顔は重ねておき、替わる時だけ出し入れする
  const hito = (K, kao) => { const e = K.mk('div', 'kshito tsu'); for (const k in kao) { const i = K.img(kao[k]); i.dataset.f = k; e.append(i); } return e; };
  function tatsu(K, e, f, x, y, h, k, kage) { K.oku(e, 0, 0, h / 1.5, h); e.style.transform = `translate(${x - h * k / 3}px, ${y}px) scale(${k})`; e.classList.toggle('kage', kage); if (f) for (const i of e.children) i.classList.toggle('on', i.dataset.f === f); }
  const sugu = (g, f) => { g.classList.add('sugu'); f(); void g.offsetWidth; g.classList.remove('sugu'); };
  const ojigi = (e) => { for (const i of e.children) i.animate([{ transform: 'none' }, { transform: 'translateY(5.5%)', offset: .38 }, { transform: 'translateY(5.5%)', offset: .62 }, { transform: 'none' }], { duration: 1250, easing: 'ease-in-out' }); };

  // 待ち席（yori＝窓の寄り）
  function machi(K, yori) {
    const g = K.mk('div'), e = K.img('taku'), y = yuki(K, yori ? { n: 150, r: 9, a: .5 } : { n: 170, r: 4.5, a: .5 }), ao = !yori && hito(K, A), tsu = !yori && hito(K, B); e.style.filter = `brightness(${yori ? 1.12 : .86})`; e.style.transition = 'filter .75s'; g.append(e, y.c); if (!yori) g.append(ao, tsu);
    g.oku = (x, ima) => {
      const s = K.sun(), { w, hh, T, u, S, cx } = s, b = yori ? (T ? awase(s, 1150, 1400, 240) : awase(s, 1060, 1500, 326)) : T ? awase(s, 1010, 1480, 215) : awase(s, 900, 1536, 318);
      K.oku(e, b.x, b.y, 1536 * b.k);
      if (ima || !g.oita) { const L = MADO.map(([p, q]) => [b.x + p * b.k, b.y + q * b.k]), X = L.map((p) => p[0]), Y = L.map((p) => p[1]), l = Math.min(...X), t = Math.min(...Y), W = Math.max(...X) - l, H = Math.max(...Y) - t; y.oku(l, t, W, H, u, `polygon(${L.map(([p, q]) => `${(p - l).toFixed(1)}px ${(q - t).toFixed(1)}px`).join()})`); g.oita = true; }
      if (yori) return;
      e.style.filter = `brightness(${x.X ? .7 : .86})`; const top = T ? hh * .17 : 0, h = 620 * S, a = 590 * S;
      const oku = () => {
        tatsu(K, ao, x.ao, !x.ao ? -230 * u : x.X ? cx - (T ? 0 : 60 * u) : cx - (T ? 94 : 235) * u, top + (x.X ? 14 : 66) * S, a, x.X && x.ao ? 840 / 590 : 1, x.na === 'ツバメ');
        tatsu(K, tsu, x.tsu, !x.tsu ? w + 230 * u : x.X ? cx + (T ? 0 : 70 * u) : cx + (T ? 92 : 225) * u, top + (x.X ? 12 : 54) * S, h, x.X && x.tsu ? 860 / 620 : 1, x.na === 'あおい');
      };
      if (ima) sugu(g, oku); else oku();
    };
    g.ugoki = (n) => { if (yori) return; if (n === 'tsu-ojigi') ojigi(tsu); if (n === 'ao-mayou') for (const i of ao.children) i.animate([{ transform: 'none' }, { transform: 'translateX(4%)', offset: .25 }, { transform: 'translateX(4%)', offset: .42 }, { transform: 'translateX(-4%)', offset: .7 }, { transform: 'translateX(-4%)', offset: .84 }, { transform: 'none' }], { duration: 1900, easing: 'ease-in-out' }); };
    g.owari = y.owari; return g;
  }

  // 雪の夜。後ろは、窓の硝子の色を小さく写して引き伸ばす（大きな絵をぼかすより軽い）
  function yoru(K) {
    const g = K.mk('div'), i = K.img('taku'), c = K.mk('canvas'), oku = yuki(K, { n: 60, r: 9, a: .32, tane: 11 }), tsu = hito(K, B), mae = yuki(K, { n: 26, r: 5.5, a: .66, tane: 23, kata: .4 }), hi = K.mk('i');
    c.width = 48; c.height = 32; c.style.cssText = 'position:absolute;filter:blur(12px) brightness(.62) saturate(1.1)'; hi.style.cssText = 'position:absolute;inset:0;opacity:0;background:radial-gradient(circle at 60% 78%,#eef4ffcc,#dfe9fb55 42%,transparent 76%)'; tsu.style.opacity = '1'; g.append(c, oku.c, tsu, mae.c, hi);
    const nuru = () => { try { c.getContext('2d').drawImage(i, 1190, 372, 180, 120, 0, 0, 48, 32); } catch (_) {} }; i.complete && i.naturalWidth ? nuru() : i.addEventListener('load', nuru);
    g.oku = (x, ima) => {
      const { w, hh, T, u, S, cx } = K.sun(), m = 30 * u; K.oku(c, -m, -m, w + 2 * m, hh + 2 * m);
      if (ima || !g.oita) { oku.oku(0, 0, w, hh, u); mae.oku(0, 0, w, hh, u); g.oita = true; }
      const f = () => { tatsu(K, tsu, x.tsu, cx + (T ? 0 : 150 * u), (T ? hh * .17 : 0) + 34 * S, 700 * S, 1, false); tsu.style.filter = 'brightness(.84) saturate(.92) hue-rotate(-4deg)'; }; if (ima) sugu(g, f); else f();
    };
    g.ugoki = (n) => { if (n === 'hikaru') hi.animate([{ opacity: 0 }, { opacity: .55, offset: .12 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); };
    g.owari = () => { oku.owari(); mae.owari(); }; return g;
  }

  // ノートの寄り。右の頁に、文に合わせて鉛筆の線を引く。線は紙の座標（100×130）で書き、頁の四隅へ写す
  function nooto(K) {
    const g = K.mk('div'), e = K.img('nooto'), N = 'http://www.w3.org/2000/svg', v = document.createElementNS(N, 'svg'), SUMI = [[602, 722], [752, 722], [806, 828], [606, 842]]; v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; g.append(e, v); let made = 0, S = [];
    const maru = (x, y, r, q) => Array.from({ length: 31 }, (_, i) => { const a = -1.7 + i * .22; return [x + Math.cos(a) * r * (1 + .02 * Math.sin(3 * a)), y + Math.sin(a) * q]; }), X = 31;
    // [何番めの物か, 点の並び, 太さ, 引く長さ（秒）]
    const SEN = [[1, maru(X, 40, 14, 15), 1, .95], [2, maru(X, 77, 21, 23), 1, 1.15], [3, [[X - 5, 38], [X - 4.6, 40.5]], 2.2, .12], [3, [[X + 5, 38], [X + 5.4, 40.5]], 2.2, .12], [4, [[X - 20, 70], [X - 29, 58]], 1, .24], [4, [[X - 25, 63.5], [X - 30, 64]], 1, .14], [4, [[X + 20, 70], [X + 30, 56]], 1, .24], [4, [[X + 26, 61.5], [X + 31, 61]], 1, .14], [5, [[X - 9, 27], [X - 6.5, 12], [X + 6.5, 12], [X + 9, 27], [X - 9, 27]], 1, .8], [5, [[X - 8.4, 23], [X + 8.4, 23]], 1, .22], [6, maru(76, 42, 13.5, 14.5), 1, 1.1]];
    function hiku(b) {
      const pt = (x, y) => { const a = x / 100, c = y / 130, q = [(1 - a) * (1 - c), a * (1 - c), a * c, (1 - a) * c]; return [0, 1].map((j) => (j ? b.y : b.x) + SUMI.reduce((t, p, i) => t + p[j] * q[i], 0) * b.k); }, z = (p) => p.map((n) => n.toFixed(1)).join(' ');
      let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
      v.innerHTML = '<filter id="kyen" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 2.15"/><feComposite in="SourceGraphic" operator="in"/></filter>';   // 紙の目で、線をかすれさせる
      const G = document.createElementNS(N, 'g'); G.setAttribute('filter', 'url(#kyen)'); v.append(G);
      S = SEN.map(([k, L, f, byou]) => ({ k, byou, e: [0, 1].map((j) => {   // 同じ線を2度なぞる
        const r = R() * 6, y = j ? .9 : .35, D = L.map(([x, w], i) => pt(x + Math.sin(i * .45 + r) * y, w + Math.cos(i * .38 + r) * y)); let d = 'M' + z(D[0]);
        for (let i = 1; i < D.length - 1; i++) d += D.length > 8 ? `Q${z(D[i])} ${z([(D[i][0] + D[i + 1][0]) / 2, (D[i][1] + D[i + 1][1]) / 2])}` : 'L' + z(D[i]);
        const p = document.createElementNS(N, 'path'), o = j ? .3 : .62; for (const [n, w] of Object.entries({ d: d + 'L' + z(D.at(-1)), fill: 'none', stroke: '#4d4238', 'stroke-width': (j ? .6 : 1.05) * f * b.k, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: o, pathLength: 1, 'stroke-dasharray': '1.02 2' })) p.setAttribute(n, w); p.dataset.o = o; G.append(p); return p;
      }) }));
    }
    g.oku = (x, ima) => {
      const s = K.sun(), b = s.T ? awase(s, 480, 860, 560) : awase(s, 360, 900, 668), k = x.kaku || 0; if (ima || !S.length) { K.oku(e, b.x, b.y, 1536 * b.k); e.style.webkitMaskImage = e.style.maskImage = s.T ? 'linear-gradient(#000 84%, transparent)' : ''; hiku(b); ima = true; }
      let t = .5; for (const l of S) { const mieru = l.k <= k, atarashi = mieru && l.k > made && !ima && !K.shizuka(); l.e.forEach((p, j) => { p.getAnimations().forEach((a) => a.cancel()); p.style.visibility = mieru ? '' : 'hidden'; if (atarashi) p.animate([{ strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: .98, opacity: p.dataset.o, offset: .02 }, { strokeDashoffset: 0, opacity: p.dataset.o }], { duration: l.byou * 1000, delay: (t + j * .06) * 1000, fill: 'backwards', easing: 'ease-in-out' }); }); if (atarashi) t += l.byou + (l.byou > .5 ? .22 : .1); }
      made = k;
    };
    return g;
  }

  // 待ち席のテーブルに立ててある、三枚目の写真。白い縁の小さな焼き増し。場所はテーブルの絵（1536×1024）の画素
  function tsukue(K) {
    const g = K.mk('div'), e = K.img('taku'), kage = K.mk('i'), s = K.mk('div'), i = K.img('yukidaruma'); e.style.filter = 'brightness(1.12)'; kage.style.cssText = 'position:absolute;background:radial-gradient(closest-side,#0a0402d9,#0a040266 60%,transparent)';
    s.style.cssText = 'position:absolute;box-sizing:border-box;background:#e9dcc6;transform-origin:50% 100%;transform:perspective(400px) rotateX(9deg) rotateY(-10deg) rotate(1.5deg);box-shadow:inset 0 -1px 0 #8a6f50'; i.style.cssText = 'position:absolute;left:5%;top:7%;width:90%;height:86%;object-fit:cover;filter:brightness(.86) sepia(.14)'; s.append(i); g.append(e, kage, s);
    g.oku = () => { const t = K.sun(), b = t.T ? awase(t, 960, 1330, 430) : awase(t, 930, 1450, 632), k = b.k, w = 92, h = 63, X = 1078, Y = 744; K.oku(e, b.x, b.y, 1536 * k); K.oku(s, b.x + (X - w / 2) * k, b.y + (Y - h) * k, w * k, h * k); K.oku(kage, b.x + (X - w * .56) * k, b.y + (Y - 9) * k, w * 1.2 * k, 20 * k); };
    return g;
  }

  const Z = (n) => [`zan/${n}.webp`, 683, 1024];
  KAISOU.tasu('お届け先は二階', {
    dare: ['ツバメ', 'あおい', 'ツバメ', 'あおい', 'ツバメ', 'あおい', 'ツバメ', 'ツバメ', 'あおい', 'あおい', 'ツバメ', 'あおい', 'ツバメ', 'あおい', 'ツバメ', 'あおい', 'ツバメ'], gawa: { あおい: 'hidari', ツバメ: 'migi' },
    e: { yukidaruma: ['yukidaruma.webp', 1536, 1024, { ue: .2, tate: [.12, .86] }], nooto: ['nooto.webp', 1536, 1024], taku: ['robi_taku_erabi.webp', 1536, 1024], soto: ['robi_iriguchi.webp', 1536, 1024], aoi: Z('aoi'), aoi_good: Z('aoi_good'), aoi_riichi: Z('aoi_riichi'), aoi_sad: Z('aoi_sad'), aoi_think: Z('aoi_think'), futsu: Z('tsubame'), good: Z('tsubame_good'), riichi: Z('tsubame_riichi'), sad: Z('tsubame_sad') },
    ba: { nooto, machi: (K) => machi(K), mado: (K) => machi(K, true), yoru, tsukue },
    L: [
      { n: 0, ba: 'nooto', kaku: 0, kiri: 'akari', ma: .5 },
      { n: 1, ba: 'nooto', kaku: 5 },
      { n: 2, ba: 'nooto', kaku: 6 },
      { n: 3, ba: 'machi', ao: 'futsu', tsu: 'futsu', kiri: 'kasaneru' },
      { n: 4, ba: 'machi', ao: 'think', tsu: 'futsu' },
      { n: 5, ba: 'machi', ao: 'think', tsu: 'good' },
      { n: 6, ba: 'machi', ao: 'good', tsu: 'futsu' },
      { n: 7, bu: 0, ba: 'mado', kiri: 'kasaneru', ma: .8 },
      { n: 7, bu: 1, ba: 'mado' },
      { n: 8, ba: 'machi', ao: 'futsu', tsu: 'futsu', kiri: 'kasaneru' },
      { n: 9, ba: 'machi', ao: 'futsu', tsu: 'futsu' },
      { n: 10, ba: 'machi', ao: 'good', tsu: 'futsu' },
      { n: 11, ba: 'machi', ao: 'good', tsu: 'good' },
      { n: 12, ba: 'machi', tsu: 'futsu', X: 1, kiri: 'yoru' },
      { n: 13, ba: 'machi', tsu: 'futsu', X: 1, gawa: 'hitori' },
      { n: 14, ba: 'machi', ao: 'riichi', tsu: 'futsu', kiri: 'hiku' },
      { n: 15, ba: 'machi', ao: 'think', tsu: 'futsu' },
      { n: 16, ba: 'machi', ao: 'sad', tsu: 'futsu', ugoki: 'ao-mayou' },
      { n: 17, ba: 'machi', ao: 'sad', tsu: 'futsu' },
      { n: 18, ba: 'machi', ao: 'sad', tsu: 'good', ma: .4 },
      { n: 19, ba: 'machi', ao: 'sad', tsu: 'riichi', ugoki: 'tsu-ojigi' },
      { n: 20, ba: 'machi', ao: 'think', tsu: 'riichi' },
      { n: 21, ba: 'machi', ao: 'think', tsu: 'good', ato: 'deru' },
      { n: 22, ba: 'kuro', kiri: 'toki', ma: 1.2 },
      { n: 23, bu: 0, ba: 'soto', kiri: 'akari', ma: .6 },
      { n: 23, bu: 1, ba: 'soto' },
      { n: 24, ba: 'soto' },
      { n: 25, ba: 'yoru', tsu: 'futsu', kiri: 'kasaneru', ma: .6 },
      { n: 26, ba: 'yoru', tsu: 'good', ugoki: 'hikaru' },
      { n: 27, ba: 'yoru', tsu: 'good', ugoki: 'hikaru' },
      { n: 28, ba: 'yoru', tsu: 'sad' },
      { n: 29, ba: 'yoru', tsu: 'futsu' },
      { n: 30, ba: 'yoru', tsu: 'sad' },
      { n: 31, ba: 'yoru', tsu: 'futsu', ma: .6 },
      { n: 32, ba: 'machi', ao: 'futsu', tsu: 'futsu', kiri: 'toki', ma: .8 },
      { n: 33, ba: 'machi', ao: 'good', X: 1, kiri: 'yoru' },
      { n: 34, ba: 'machi', ao: 'good', tsu: 'futsu', kiri: 'hiku' },
      { n: 35, ba: 'machi', ao: 'good', tsu: 'futsu' },
      { n: 36, ba: 'machi', ao: 'futsu', tsu: 'futsu' },
      { n: 37, ba: 'machi', ao: 'good', tsu: 'futsu' },
      { n: 38, ba: 'machi', ao: 'good', tsu: 'futsu' },
      { n: 39, ba: 'machi', ao: 'good', tsu: 'good' },
      { n: 40, ba: 'kuro', kiri: 'kurayami', ma: .5 },
      { n: 41, ba: 'yukidaruma', kiri: 'kasaneru', ma: 1.8 }
    ],
    ato: { 20270129: [{ ba: 'tsukue', kiri: 'kasaneru', ma: 1 }, { ba: 'machi', na: 'あおい', ao: 'good', tsu: 'futsu', kiri: 'watasu' }, { ba: 'machi', na: 'ツバメ', ao: 'good', tsu: 'good' }] }
  });
})();
