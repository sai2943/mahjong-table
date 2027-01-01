'use strict';
// ---- 短い夜話2つの回想：「ひとりずつ」（待ち席のソファ、あおいと宗一郎）と「それなら、もう一手」（雨の晩の卓、迅とミオ）。進め方と字は kaisou.js ----
//   L の bu＝1つの行を文ごとに分けて出す時の、何文めか（0から）。hi・mi＝左の人・右の人の顔。me＝一枚絵のどこを見せるか（下の ME の名前）
if (window.KAISOU && KAISOU.tasu) (() => {
  const sugu = (g, f) => { g.classList.add('sugu'); f(); void g.offsetWidth; g.classList.remove('sugu'); };
  const tatsu = (e, x, y, h, kage) => { e.style.width = h / 1.5 + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${x - h / 3}px, ${y}px)`; e.classList.toggle('kage', kage); };
  // ふたりの立ち絵。ushiro＝[絵, 横の x0, x1, y0, 縦の x0, x1, y0, ぼかし, 明るさ]。A・B＝左・右の { na, kao:[絵の名前], h 背の高さ, y 下げ, kie 縦の画面で下を消し始める所（%） }
  const futari = (ushiro, A, B) => (K) => {
    const g = K.mk('div'), e = K.img(ushiro[0]), hito = (o) => { const d = K.mk('div', 'kshito tsu'); o.kao.forEach((k) => { const i = K.img(k); i.style.objectFit = 'contain'; i.style.objectPosition = '50% 0'; d.append(i); }); return d; }, a = hito(A), b = hito(B); e.style.filter = `blur(${ushiro[7]}px) brightness(${ushiro[8]})`; g.append(e, a, b); let deta = '';
    g.oku = (x, ima) => {
      const s = K.sun(), { w, hh, T, u, S, cx } = s, [x0, x1, y0] = ushiro.slice(T ? 4 : 1, T ? 7 : 4), W = T ? w : Math.max(w, 912 * u), k = W / (x1 - x0), top = T ? hh * .17 : 0; K.oku(e, s.cx - W / 2 - x0 * k, -y0 * k, (ushiro[9] || 1536) * k);
      const oku = (mieruB) => { tatsu(a, x.hi ? cx - (T ? 94 : 235) * u : -230 * u, top + A.y * S, A.h * S, x.na === B.na); tatsu(b, mieruB ? cx + (T ? 92 : 225) * u : w + 230 * u, top + B.y * S, B.h * S, x.na === A.na); for (const [d, f] of [[a, x.hi], [b, x.mi]]) if (f) for (const i of d.children) i.classList.toggle('on', i.dataset.k === f); for (const [d, o] of [[a, A], [b, B]]) d.style.webkitMaskImage = d.style.maskImage = T ? `linear-gradient(#000 ${o.kie || 72}%, transparent ${(o.kie || 72) + 16}%)` : ''; };
      if (!ima) return oku(!!x.mi);
      const hairu = x.kiri === 'hairu' && !deta && !K.shizuka(); deta = '1'; sugu(g, () => oku(!hairu && !!x.mi)); if (hairu) setTimeout(() => { if (g.isConnected) oku(!!x.mi); }, 700);   // 右から入ってくる
    };
    g.ugoki = (n) => { const d = { 'hi-ojigi': a, 'mi-ojigi': b }[n]; if (d) for (const i of d.children) i.animate([{ transform: 'none' }, { transform: 'translateY(5.5%)', offset: .38 }, { transform: 'translateY(5.5%)', offset: .62 }, { transform: 'none' }], { duration: 1250, easing: 'ease-in-out' }); };   // 会釈
    return g;
  };
  // 窓を、雨粒がひと筋つたう（一枚絵の上。場所は絵の画素）。w・h の細い所だけを描き、下の絵の色を水の玉ごしに少しゆがめて写す
  function shizuku(K, e, michi) {
    const w = 32, h = 200, c = K.mk('canvas'), x = c.getContext('2d'), m = K.mk('canvas'), r = m.getContext('2d', { willReadFrequently: true }), P = x.createImageData(w, h), ha = (v) => Math.max(0, Math.min(1, v)), na = (v) => (v = ha(v), v * v * (3 - 2 * v)), mz = (a, b, t) => a + (b - a) * t; c.width = m.width = w; c.height = m.height = h; c.style.position = 'absolute';
    let i = 0, t0 = 0, mae = 0, ita = false, moto = null, nagasa = 4000; const AO = [120, 146, 178], HI = [232, 246, 255];
    const hajime = () => { const [X, Y] = michi[i % michi.length]; Object.assign(c.style, { left: X - w / 2 + 'px', top: Y - 11 + 'px', width: w + 'px', height: h + 'px' }); try { r.drawImage(e, X - w / 2, Y - 11, w, h, 0, 0, w, h); moto = r.getImageData(0, 0, w, h).data; } catch (z) { moto = null; } nagasa = 3500 + (i % 3) * 350; };
    const kaku = (now) => {
      if (!c.isConnected) { if (ita) return; } else ita = true; requestAnimationFrame(kaku); if (now - mae < 40 || !e.complete || !ita) return; mae = now; if (!t0) { t0 = now + 1100; hajime(); }
      const t = (now - t0) / nagasa; if (t < 0) return; if (t >= 1 || !moto) { x.clearRect(0, 0, w, h); i++; hajime(); t0 = now + 2600 + (i * 1700) % 3000; return; }
      const [, , nagare, katamuki] = michi[i % michi.length], p = .05 * na(t / .23) + .34 * na((t - .14) / .27) + .61 * na((t - .38) / .51), atama = 11 + nagare * p, o = Math.min(atama - 8, 42 + 26 * Math.sin(Math.PI * p)), usu = na(t / .155) * (1 - na((t - .825) / .175)), D = P.data; D.fill(0);
      for (let j = Math.max(0, Math.floor(atama - o)); j < Math.min(h, atama + 8); j++) for (let q = 2; q < w - 2; q++) {
        const y = j + .5 - atama, v0 = j - 11, s = w / 2 + katamuki * v0 / nagare + .5 * Math.sin(v0 * .085), dx = q + .5 - s, u = dx / 4.7, v = y / (y < 0 ? 9.6 : 6), k2 = u * u + v * v, tama = 1 - na((k2 - .69) / .5), ito = y < 0 ? (.3 + .05 * Math.sin(j * .57)) * (1 - na(-y / o)) * (1 - na((Math.abs(dx) - .6) / 1.7)) : 0; if (tama + ito < .003) continue;
        const a = (j * w + q) * 4, sx = Math.max(0, Math.min(w - 1, Math.round(s - dx * 2.1))), sy = Math.max(0, Math.min(h - 1, Math.round(j - y * 2.7))), b = (sy * w + sx) * 4, hi = .9 * Math.exp(-((u + .26) ** 2 * 3.55 + (v - .37) ** 2 * 5.3)), fu = .3 * Math.exp(-((k2 - .68) ** 2) * 21) * ha(.72 - u);
        for (let z = 0; z < 3; z++) D[a + z] = mz(mz(moto[a + z], AO[z], .82), mz(mz(moto[b + z] * .72, AO[z], .14 + fu), HI[z], hi), tama); D[a + 3] = 255 * usu * (ito * (1 - tama) + .9 * tama);
      }
      x.putImageData(P, 0, 0);
    };
    if (!K.shizuka()) requestAnimationFrame(kaku); return c;
  }
  // 一枚絵。me ごとに、見せる所をゆっくり替える。ME＝{ 名前: [横の x0, x1, y0, 縦の x0, x1, 縦の上の端（画面の高さの比）] }
  const ichimai = (na, ME, byou, ew = 1672, eh = 941, ame) => (K) => {
    const g = K.mk('div'), i = K.img(na), e = ame ? K.mk('div') : i; if (ame) { i.style.cssText = 'position:absolute;left:0;top:0;width:100%'; e.style.position = 'absolute'; e.style.height = eh + 'px'; e.append(i, shizuku(K, i, ame)); } e.style.transformOrigin = '0 0'; e.style.left = e.style.top = '0'; e.style.width = ew + 'px'; g.append(e);
    g.oku = (x, ima) => {
      const { w, hh, T, u } = K.sun(), m = ME[x.me], [x0, x1, y0] = T ? [m[3], m[4], 0] : m, W = Math.max(w, 912 * u), k = (T ? w : W) / (x1 - x0), y = T ? hh * m[5] : Math.min(0, Math.max(hh - eh * k, -y0 * k));
      e.style.webkitMaskImage = e.style.maskImage = T ? `linear-gradient(${m[5] > .02 ? 'transparent, #000 12%' : '#000'} 84%, transparent)` : ''; const f = () => { e.style.transform = `translate(${T ? -x0 * k : (w - W) / 2 - x0 * k}px, ${y}px) scale(${k})`; };
      e.style.transition = ima || K.shizuka() ? 'none' : `transform ${x.byou || byou}s cubic-bezier(.4, 0, .3, 1)`; f(); if (ima) void e.offsetWidth;
    };
    return g;
  };
  Object.assign(KAISOU, { futari, ichimai });   // ほかの話でも使う（kaisoufuku.js など）
  const Z = (n) => [`zan/${n}.webp`, 683, 1024], J = (n) => [`${n}.webp`, 683, 1024];

  KAISOU.tasu('ひとりずつ', {
    gawa: { あおい: 'hidari', 透: 'hidari', 宗一郎: 'migi' },
    e: { sofa: ['kai_sofa.webp', 1672, 941], taku: ['robi_taku_erabi.webp', 1536, 1024], aoi_sad: Z('aoi_sad'), so: J('soichiro'), so_good: J('soichiro_good'), toru: Z('toru') },
    ba: {
      hitori: ichimai('sofa', { kao: [10, 850, 40, 250, 850, .02], nooto: [10, 850, 330, 250, 850, .02] }, 2.6),
      futari: futari(['taku', 900, 1536, 318, 1010, 1480, 215, 1.5, .8], { na: 'あおい', kao: ['aoi_sad'], h: 590, y: 66 }, { na: '宗一郎', kao: ['so', 'so_good'], h: 640, y: 40 }),
      sofa: ichimai('sofa', { zentai: [0, 1672, 40, 215, 1470, .16], nooto: [10, 850, 330, 250, 850, .02], hon: [835, 1525, 470, 900, 1420, .02], sokao: [790, 1630, 20, 980, 1310, .02] }, 2.6),
      toruto: futari(['taku', 900, 1536, 318, 1010, 1480, 215, 1.5, .8], { na: '透', kao: ['toru'], h: 640, y: 40 }, { na: '宗一郎', kao: ['so', 'so_good'], h: 640, y: 40 })
    },
    L: [
      { n: 0, bu: 0, ba: 'hitori', me: 'kao', kiri: 'akari', ma: .6 },
      { n: 0, bu: 1, ba: 'hitori', me: 'nooto', ma: 1.4 },
      { n: 0, bu: 2, ba: 'futari', hi: 'aoi_sad', mi: 'so', kiri: 'hairu', ma: .6 },
      { n: 1, ba: 'futari', hi: 'aoi_sad', mi: 'so', ma: .2 },
      { n: 2, bu: 0, ba: 'futari', hi: 'aoi_sad', mi: 'so' },
      { n: 2, bu: 1, ba: 'futari', hi: 'aoi_sad', mi: 'so', ma: .6 },
      { n: 3, ba: 'futari', hi: 'aoi_sad', mi: 'so_good', ma: .4 },
      { n: 4, ba: 'sofa', me: 'zentai', kiri: 'kuragari', ma: 1.2 }
    ],
    ato: {
      20270115: [{ ba: 'sofa', me: 'zentai', kiri: 'kasaneru', ma: .6 }, { ba: 'sofa', me: 'nooto', ma: 1.6 }, { ba: 'sofa', me: 'sokao', ma: 1.6 }],
      20270226: [{ ba: 'sofa', me: 'hon', kiri: 'kasaneru', ma: .6 }, { bu: 0, ba: 'toruto', mi: 'so', kiri: 'kasaneru', ma: .3 }, { bu: 1, ba: 'toruto', hi: 'toru', mi: 'so', ma: .5 }, { ba: 'toruto', hi: 'toru', mi: 'so' }, { ba: 'toruto', hi: 'toru', mi: 'so_good', ma: .3 }]
    } });

  KAISOU.tasu('それなら、もう一手', {
    gawa: { 迅: 'hidari', ミオ: 'migi' },
    e: { mouitte: ['kai_mouitte.webp', 1672, 941], ame: ['mado_ame.webp', 1536, 1024], jin: J('jin'), jin_sad: J('jin_sad'), jin_think: J('jin_think'), mio_think: ['mio_think.webp', 934, 1024], mio_sad: ['mio_sad.webp', 933, 1024] },
    ba: {
      taku: ichimai('mouitte', { zentai: [0, 1672, 60, 300, 1400, .16], yori: [230, 1430, 130, 300, 1400, .16], fu: [560, 1260, 440, 560, 1260, .16] }, 5, 1672, 941, [[722, 150, 172, 1.6], [955, 196, 150, -1.4], [1046, 138, 178, 1.2], [690, 176, 160, -1]]),
      futari: futari(['ame', 150, 1386, 40, 420, 1160, 0, 5, .62], { na: '迅', kao: ['jin', 'jin_sad', 'jin_think'], h: 630, y: 40 }, { na: 'ミオ', kao: ['mio_think', 'mio_sad'], h: 700, y: 60, kie: 56 })
    },
    L: [
      { n: 0, ba: 'taku', me: 'zentai', kiri: 'akari', ma: .6 },
      { n: 1, ba: 'futari', hi: 'jin', mi: 'mio_think', kiri: 'kasaneru' },
      { n: 2, bu: 0, ba: 'futari', hi: 'jin', mi: 'mio_think', ma: .2 },
      { n: 2, bu: 1, ba: 'futari', hi: 'jin', mi: 'mio_sad', ma: .5 },
      { n: 3, bu: 0, ba: 'taku', me: 'fu', kiri: 'kasaneru', ma: .2 },
      { n: 3, bu: 1, ba: 'futari', hi: 'jin_sad', mi: 'mio_think', kiri: 'kasaneru' },
      { n: 4, ba: 'futari', hi: 'jin_think', mi: 'mio_think', ma: .3 },
      { n: 5, ba: 'taku', me: 'yori', kiri: 'kasaneru', ma: 1.2 }
    ] });
})();
