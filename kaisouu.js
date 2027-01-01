'use strict';
// ---- 夜話「『う』の置き場所」（バレンタインの前、待ち席のソファのあおいと志津）の回想。進め方と字は kaisou.js、立ち絵と一枚絵の出し方は kaisoumijikai.js ----
if (window.KAISOU && KAISOU.tasu && KAISOU.futari) (() => {
  const Z = (n) => [`zan/${n}.webp`, 683, 1024], J = (n) => [`${n}.webp`, 683, 1024], { futari, ichimai } = KAISOU, heya = ['taku', 900, 1536, 318, 1010, 1480, 215, 1.5, .8];
  const AO = { na: 'あおい', kao: ['aoi', 'aoi_good', 'aoi_think', 'aoi_riichi', 'aoi_sad'], h: 590, y: 66 }, SHI = { na: '志津', kao: ['shizu', 'shizu_good'], h: 630, y: 46 };
  const st = document.createElement('style'); st.textContent = `.ksjimen { position: absolute; left: 0; top: 0; width: 400px; height: 520px; transform-origin: 0 0; font: 400 40px/1 "Mio Klee", "Klee", cursive; color: #4a3f36; mix-blend-mode: multiply; } .ksjimen > div { position: absolute; inset: 0; } .ksjimen i { position: absolute; box-sizing: border-box; border: 2.4px solid #6b5d50c0; border-radius: 3px; } .ksjimen span { position: absolute; white-space: nowrap; transition: opacity .5s; opacity: 0; } .ksjimen .mi { opacity: .86; } .ksjimen b { display: inline-block; font-weight: 400; } .ksjimen .kire { border: 0; box-shadow: 0 0 0 1.5px #a08c7460, 5px 8px 12px #3a241580; } .ksjimen > div { transition: opacity .5s; }`; document.head.append(st);
  // ノートの寄り。右の頁に、鉛筆の字。kaku＝1 枠だけ／2「ありがと」／3 枠の外の「う」／4 次の頁の小さな「あ」／5 だんだん大きく「りがと」。頁は 400×520 で書き、絵の頁の四隅へ写す
  const SUMI = [[602, 722], [752, 722], [806, 828], [606, 842]];
  function jimen(K) {
    const g = K.mk('div'), e = K.img('nooto'), v = K.mk('div', 'ksjimen'), p1 = K.mk('div'), p2 = K.mk('div'), p3 = K.mk('div'), S = []; g.append(e, v); v.append(p1, p2, p3); let tane = 7; const yure = (a) => { tane = tane * 16807 % 2147483647; return (tane / 2147483647 - .5) * 2 * a; };   // yure＝手書きの揺れ（いつも同じ並び）
    const ji = (p, t, x, y, h, k) => { const s = K.mk('span'); for (const c of t) { const b = K.mk('b', '', c); if (k < 4) b.style.transform = `translate(${yure(1.2)}px, ${yure(2.6)}px) rotate(${yure(7)}deg) scale(${1 + yure(.13)})`; s.append(b); } if (k < 4) s.style.transform = `rotate(${yure(2.6)}deg)`; s.style.cssText = `left:${x}px;top:${y}px;font-size:${h}px`; s.dataset.k = k; S.push(s); p.append(s); return s; };
    const waku = (p, x, y, w, h) => {   // 手で引いた枠：4本を別々に、角を少しはみ出させる
      const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), z = (a, b, c, d) => { const u = Math.hypot(c - a, d - b), o = 3 / u + (yure(1) + 1) * 2.4 / u, X = (t) => a + (c - a) * t + yure(1.5), Y = (t) => b + (d - b) * t + yure(1.5); return `M${X(-o)} ${Y(-o)}Q${X(.3) + yure(1.4)} ${Y(.3) + yure(1.4)} ${X(.55)} ${Y(.55)}T${X(1 + o)} ${Y(1 + o)}`; };
      v.setAttribute('viewBox', `-12 -12 ${w + 24} ${h + 24}`); v.style.cssText = `position:absolute;left:${x - 12}px;top:${y - 12}px;width:${w + 24}px;height:${h + 24}px`; v.innerHTML = `<path d="${z(0, 0, w, 0)}${z(w, 0, w, h)}${z(w, h, 0, h)}${z(0, h, 0, 0)}" fill="none" stroke="#6b5d50" stroke-opacity=".78" stroke-width="2.3" stroke-linecap="round"/>`; p.append(v);
    };
    for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) { const x = 22 + c * 186 + (r % 2) * 3, y = 38 + r * 94 + c * 4; waku(p1, x, y, 136, 50); const h = 31 + yure(2); ji(p1, 'ありがと', x + 5 + yure(3), y + 10 + yure(3), h, 2); ji(p1, 'う', x + 143 + yure(3), y + 10 + yure(6), 32 + yure(2), 3); }
    waku(p2, 60, 200, 280, 104); [['あ', 68, 262, 26], ['り', 103, 249, 40], ['が', 154, 227, 64], ['と', 234, 198, 98]].forEach(([t, x, y, h], i) => ji(p2, t, x, y, h, i ? 5 : 4));
    { const i = K.mk('i', 'kire'); i.style.cssText = 'left:46px;top:170px;width:308px;height:150px;transform:rotate(-2deg)'; p3.append(i); } [['あ', 78, 214, 64, -3], ['り', 143, 211, 62, 2], ['が', 204, 208, 66, -2], ['と', 270, 200, 66, -14]].forEach(([t, x, y, h, r]) => { ji(p3, t, x, y, h, 6).style.transform = `rotate(${r}deg)`; });
    g.oku = (x, ima) => {
      const s = K.sun(), [x0, x1, y0] = s.T ? [480, 860, 560] : [400, 900, 672], w = s.T ? s.w : Math.max(s.w, 912 * s.u), k = w / (x1 - x0), X = s.cx - w / 2 - x0 * k, Y = -y0 * k; K.oku(e, X, Y, 1536 * k); e.style.webkitMaskImage = e.style.maskImage = s.T ? 'linear-gradient(#000 84%, transparent)' : '';
      // 四角を四隅へ写す（射影）
      const [a, b, c, d] = SUMI.map(([p, q]) => [X + p * k, Y + q * k]), dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], D = dx1 * dy2 - dx2 * dy1, m = (dx3 * dy2 - dx2 * dy3) / D, n = (dx1 * dy3 - dx3 * dy1) / D, A = 400, H = 520;
      v.style.transform = `matrix3d(${[(b[0] - a[0] + m * b[0]) / A, (b[1] - a[1] + m * b[1]) / A, 0, m / A, (d[0] - a[0] + n * d[0]) / H, (d[1] - a[1] + n * d[1]) / H, 0, n / H, 0, 0, 1, 0, a[0], a[1], 0, 1].join()})`;
      p1.style.opacity = x.kaku < 4 ? 1 : 0; p2.style.opacity = x.kaku > 3 && x.kaku < 6 ? 1 : 0; p3.style.opacity = x.kaku > 5 ? 1 : 0; S.forEach((t, i) => { t.style.transitionDelay = ima || K.shizuka() ? '0s' : `${(i % 10) * .07}s`; t.classList.toggle('mi', +t.dataset.k <= x.kaku); });
    };
    return g;
  }
  // 湯のみの隣に、丸いチョコがひとつ
  const yunomi = (K) => { const g = K.mk('div'), e = K.img('nooto'), c = K.img('choko'); g.append(e, c); g.oku = () => { const s = K.sun(), [x0, x1, y0] = s.T ? [700, 1080, 520] : [690, 1250, 610], w = s.T ? s.w : Math.max(s.w, 912 * s.u), k = w / (x1 - x0); for (const i of [e, c]) K.oku(i, s.cx - w / 2 - x0 * k, -y0 * k, 1536 * k); }; return g; };
  KAISOU.tasu('「う」の置き場所', {
    dare: ['あおい', '志津', '志津', 'あおい', '志津', '志津', 'あおい', 'あおい', 'あおい', '志津', 'あおい', 'あおい', 'あおい', 'あおい', '志津', 'あおい', 'あおい', '志津', 'あおい', 'あおい', '志津', '志津', 'あおい', '志津', 'あおい', '志津', 'あおい', 'あおい'], gawa: { あおい: 'hidari', 志津: 'migi' },
    e: { u: ['kai_u.webp', 1672, 941], nooto: ['nooto.webp', 1536, 1024], choko: ['choko.webp', 1536, 1024], taku: ['robi_taku_erabi.webp', 1536, 1024], aoi: Z('aoi'), aoi_good: Z('aoi_good'), aoi_think: Z('aoi_think'), aoi_riichi: Z('aoi_riichi'), aoi_sad: Z('aoi_sad'), shizu: J('shizu'), shizu_good: J('shizu_good') },
    ba: {
      seki: futari(heya, AO, SHI), aoiyori: futari(heya, { ...AO, h: 820, y: 14 }, SHI), shizuyori: futari(heya, AO, { ...SHI, h: 860, y: 12 }), jimen, yunomi,
      heya: ichimai('taku', { mado: [1000, 1500, 300, 1040, 1480, .1], taku: [500, 1536, 330, 900, 1500, .1] }, 6, 1536, 1024),
      owari: ichimai('u', { yori: [470, 1230, 440, 520, 1180, .1], zentai: [0, 1672, 90, 330, 1300, .06] }, 4)
    },
    L: [
      { n: 0, ba: 'seki', hi: 'aoi_good', kiri: 'akari', ma: .6 },
      { n: 1, bu: 0, ba: 'seki', hi: 'aoi', mi: 'shizu', ma: .3 },
      { n: 1, bu: 1, ba: 'seki', hi: 'aoi', mi: 'shizu_good' },
      { n: 2, ba: 'seki', hi: 'aoi_sad', mi: 'shizu_good' },
      { n: 3, bu: 0, ba: 'seki', hi: 'aoi_sad', mi: 'shizu' },
      { n: 3, bu: 1, ba: 'seki', hi: 'aoi_sad', mi: 'shizu_good' },
      { n: 4, bu: 0, ba: 'shizuyori', mi: 'shizu', kiri: 'kasaneru', ma: .3 },
      { n: 4, bu: 1, ba: 'shizuyori', mi: 'shizu_good' },
      { n: 5, bu: 0, ba: 'heya', me: 'mado', kiri: 'kasaneru', ma: .5 },
      { n: 5, bu: 1, ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kasaneru' },
      { n: 5, bu: 2, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 6, bu: 0, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 6, bu: 1, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 7, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 8, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 9, ba: 'jimen', kaku: 1, kiri: 'kasaneru', ma: .5 },
      { n: 10, ba: 'jimen', kaku: 2, ma: .3 },
      { n: 11, ba: 'jimen', kaku: 3, ma: .6 },
      { n: 12, ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kasaneru' },
      { n: 13, ba: 'seki', hi: 'aoi_think', mi: 'shizu' },
      { n: 14, bu: 0, ba: 'jimen', kaku: 4, kiri: 'kasaneru', ma: .5 },
      { n: 14, bu: 1, ba: 'jimen', kaku: 5, ma: .3 },
      { n: 15, bu: 0, ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kasaneru' },
      { n: 15, bu: 1, ba: 'seki', hi: 'aoi_sad', mi: 'shizu' },
      { n: 16, ba: 'seki', hi: 'aoi_sad', mi: 'shizu' },
      { n: 17, ba: 'seki', hi: 'aoi_sad', mi: 'shizu', ma: .4 },
      { n: 18, ba: 'seki', hi: 'aoi_sad', mi: 'shizu', ma: .4 },
      { n: 19, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 20, bu: 0, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 20, bu: 1, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 21, ba: 'seki', hi: 'aoi_good', mi: 'shizu' },
      { n: 22, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 23, ba: 'seki', hi: 'aoi', mi: 'shizu' },
      { n: 24, ba: 'seki', hi: 'aoi', mi: 'shizu', ma: .4 },
      { n: 25, ba: 'seki', hi: 'aoi_sad', mi: 'shizu', ma: .3 },
      { n: 26, ba: 'aoiyori', hi: 'aoi_sad', kiri: 'kasaneru', ma: .6 },
      { n: 27, bu: 0, ba: 'seki', hi: 'aoi_sad', mi: 'shizu', kiri: 'kasaneru', ma: .6 },
      { n: 27, bu: 1, ba: 'seki', hi: 'aoi_good', mi: 'shizu_good' },
      { n: 28, ba: 'heya', me: 'taku', kiri: 'toki', ma: 1.6 },
      { n: 29, ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kuragari', ma: .6 },
      { n: 30, ba: 'seki', hi: 'aoi_riichi', mi: 'shizu' },
      { n: 31, bu: 0, ba: 'jimen', kaku: 6, kiri: 'kasaneru', ma: .4 },
      { n: 31, bu: 1, ba: 'jimen', kaku: 6 },
      { n: 32, ba: 'seki', hi: 'aoi_riichi', mi: 'shizu_good', kiri: 'kasaneru' },
      { n: 33, ba: 'seki', hi: 'aoi', mi: 'shizu_good' },
      { n: 34, ba: 'owari', me: 'yori', kiri: 'kasaneru', ma: .4 },
      { n: 35, ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kasaneru' },
      { n: 36, ba: 'seki', hi: 'aoi_good', mi: 'shizu' },
      { n: 37, ba: 'owari', me: 'yori', kiri: 'kasaneru', ma: .8 },
      { n: 38, ba: 'owari', me: 'zentai', ma: .4 }
    ],
    ato: { 20270214: [
      { ba: 'yunomi', me: 'choko', kiri: 'kasaneru', ma: .6 },
      { na: 'あおい', ba: 'seki', hi: 'aoi', mi: 'shizu', kiri: 'kasaneru' },
      { ba: 'seki', hi: 'aoi', mi: 'shizu', ma: .8 },
      { na: '志津', ba: 'seki', hi: 'aoi_good', mi: 'shizu_good', ma: .4 }
    ] } });
})();
