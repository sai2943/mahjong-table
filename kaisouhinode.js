'use strict';
// ---- 夜話「七つめの日の出」の回想：受付の丸い灯りを手で隠して、日の出に見立てる。進め方と字は kaisou.js ----
//   L の re・ko＝レイ・ココの顔。ba の oku＝レイが台の向こう、mae＝ふたりとも台の手前（yo＝肩がくっつく）、hi＝灯りを見る目（te＝手の高さ、me＝どこを見るか、dare＝誰の手か）
if (window.KAISOU && KAISOU.tasu) (() => {
  const EW = 1380, EH = 920, HI = [704, 492];   // 受付の絵の大きさと、丸い灯りの真ん中
  const tatsu = (e, x, y, h, w, kage) => { e.style.width = h * w + 'px'; e.style.height = h + 'px'; e.style.transform = `translate(${x - h * w / 2}px, ${y}px)`; e.classList.toggle('kage', kage); };
  const hito = (K, kao) => { const d = K.mk('div', 'kshito tsu'); kao.forEach((k) => d.append(K.img(k))); return d; }, kao = (d, k) => { if (k) for (const i of d.children) i.classList.toggle('on', i.dataset.k === k); };
  const RE = ['tebura', 'warau'], KO = ['ko', 'ko_akarui', 'ko_good', 'ko_odoroki', 'ko_think'];

  // ふたりのいる受付。mae なら、レイも台の手前へ
  const futari = (mae) => (K) => {
    const g = K.mk('div'), e = K.img(mae === 2 ? 'ukeru' : 'shogatsu'), a = hito(K, RE), b = hito(K, KO), dai = K.img(mae === 2 ? 'ukeru' : 'shogatsu'); dai.style.zIndex = 1; b.style.zIndex = 2; a.style.zIndex = mae === 1 ? 2 : 0; if (mae === 1) e.style.filter = dai.style.filter = 'blur(1.5px) brightness(.82)'; const kage = K.mk('i'); Object.assign(kage.style, { position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' }); g.append(e, a, dai, b, kage); let deta = 0;
    g.oku = (x, ima) => {
      const s = K.sun(), { w, T, u, S, cx, ct } = s, haba = s.bw * (mae === 1 ? 1.12 : 1), y0 = mae === 1 ? s.y0 * 1.3 : s.y0, c = y0 + haba * .4245; for (const i of [e, dai]) { K.oku(i, cx - haba / 2, y0, haba); } dai.style.clipPath = `inset(${haba * .4245}px 0 0 0)`;
      const oku = (koko) => {
        kage.style.background = T ? '' : 'linear-gradient(transparent 60%, #070910b8 80%, #070910e6)'; for (const d of [a, b]) d.style.webkitMaskImage = d.style.maskImage = T && (d === b || mae === 1) ? 'linear-gradient(#000 58%, transparent 80%)' : ''; const yo = x.yo, rh = (mae === 1 ? 640 : 560) * S, kh = (mae === 1 ? 610 : 580) * S;
        tatsu(a, x.re ? cx - (mae === 1 ? (T ? (yo ? 70 : 98) : yo ? 118 : 205) : T ? 92 : 235) * u : mae === 1 ? -240 * u : cx - (T ? 92 : 235) * u, mae === 1 ? (T ? ct - 330 * S : 26 * u) : T ? ct - 296 * S : 26 * u, rh, 2 / 3, x.na === 'ココ'); a.style.opacity = x.re || mae === 1 ? '' : 0;
        tatsu(b, koko ? cx + (mae === 1 ? (T ? (yo ? 80 : 98) : yo ? 118 : 205) : T ? 92 : 225) * u : w + 240 * u, mae === 1 ? (T ? ct - 285 * S : 62 * u) : T ? ct - 250 * S : 66 * u, kh, 683 / 1024, x.na === 'レイ'); kao(a, x.re); kao(b, x.ko);
      };
      if (!ima) return oku(!!x.ko);
      const hairu = x.kiri === 'hairu' && !deta && !K.shizuka(); deta = 1; g.classList.add('sugu'); oku(!hairu && !!x.ko); void g.offsetWidth; g.classList.remove('sugu'); if (hairu) setTimeout(() => { if (g.isConnected) oku(!!x.ko); }, 500);
    };
    return g;
  };

  // 灯りを見る目。手は目のすぐ前なので、ぼけた影になる。手が下がるほど、日が昇り、部屋が明るむ
  const TE = { nai: 330, kakure: -92, tama: -62, han: -2, suke: -2, nobotta: 470 };   // 手の上の縁の、灯りの真ん中からの高さ（絵の画素）。suke＝半分出て、指のふちが透ける
  const ME = { chikaku: [1.62, 0, .47, 1.5, .34], hiki: [.68, 0, .69, .92, .5], shime: [2.5, -352, .42, 1.75, .3, -62], te: [1.62, 0, .47, 1.12, .36], hinode: [.76, 0, .735, 1.04, .52, 0, -84], asahi: [1.9, 0, .43, 1.5, .36], mi: [2.7, 116, .5, 2.3, .34] };   // [横の倍率, 灯りから見る所までの高さ, 画面の上からの比, 縦の倍率, 縦の比, 横のずれ（縦の時、横の時）]
  const hi = (na) => (K) => {
    const g = K.mk('div'), e = K.mk('div'), i = K.img(na), yami = K.mk('i'), te = K.mk('div'), hikari = K.mk('i'), asa = K.mk('i'), F = (o, t) => Object.assign(o.style, { position: 'absolute' }, t);
    F(e, { left: 0, top: 0, width: EW + 'px', height: EH + 'px', transformOrigin: '0 0' }); F(i, { left: 0, top: 0, width: EW + 'px' });
    F(yami, { inset: '-600px', background: `radial-gradient(circle at ${HI[0] + 600}px ${HI[1] + 600}px, #0403028c, #020308c7 420px)`, opacity: 0 }); F(hikari, { left: HI[0] - 330 + 'px', top: HI[1] - 330 + 'px', width: '660px', height: '660px', background: 'radial-gradient(closest-side, #ffcf7a8c, #ff9d3c3d 30%, #ff8a2a14 58%, transparent)', mixBlendMode: 'screen', opacity: 0 });
    F(asa, { inset: '-600px', background: `radial-gradient(circle at ${HI[0] + 600}px ${HI[1] + 600}px, #ff7a58c0 0 47px, #ffa04c86 61px, #ff9f4c80 90px, #ee9c4a70 210px, #c67c305e 440px, #8a56205c 800px)`, mixBlendMode: 'hard-light', opacity: 0 });
    F(te, { left: 0, top: 0, width: EW + 'px', height: EH + 'px' });
    // 右手（指先は左）。上の縁は人差し指。縁だけ、灯りの近くが金色に透ける
    te.innerHTML = `<svg viewBox="0 0 ${EW} ${EH}" width="${EW}" height="${EH}" style="position:absolute;overflow:visible" aria-hidden="true"><defs><radialGradient id="kshg" gradientUnits="userSpaceOnUse" cx="${HI[0]}" cy="0" r="120"><stop offset="0" stop-color="#ffd58a"/><stop offset=".55" stop-color="#e58a35" stop-opacity=".75"/><stop offset="1" stop-color="#a04a18" stop-opacity="0"/></radialGradient><linearGradient id="kshh" gradientUnits="userSpaceOnUse" x1="0" y1="-14" x2="0" y2="230"><stop offset="0" stop-color="#35160d"/><stop offset=".3" stop-color="#1c0b07"/><stop offset="1" stop-color="#0c0504"/></linearGradient></defs><g style="filter:blur(1.8px)"><path fill="url(#kshh)" d="M628 0C660-3 712 1 762-1C792-3 812-12 834-14C864-14 886 0 906 22C960 76 1030 160 1110 250L1500 640L1500 940L1190 940C1100 640 1010 330 930 222C902 188 868 172 836 164L806 158Z"/><path fill="url(#kshh)" d="M604 19C602 7 614-1 632 0L812-4L812 40L648 39C624 38 607 33 604 19Z"/><path fill="url(#kshh)" d="M560 61C559 48 571 40 590 40L820 38L820 82L600 82C577 81 561 75 560 61Z"/><path fill="url(#kshh)" d="M588 103C587 90 598 83 616 83L820 80L820 124L628 124C606 123 589 116 588 103Z"/><path fill="url(#kshh)" d="M640 143C639 131 650 125 666 125L820 122L834 166L682 161C657 159 641 154 640 143Z"/><path fill="none" stroke="#050201" stroke-width="3.4" stroke-linecap="round" opacity=".7" d="M622 39.500C680 41 750 40 800 35M606 82C670 84 750 83 804 78M652 124.500C700 126 750 125 806 120"/></g><g class="fuchi" style="filter:blur(1.6px);mix-blend-mode:screen"><path fill="none" stroke="url(#kshg)" stroke-width="5.5" stroke-linecap="round" d="M611 6C618 0 624 0 640 0C680 0 720 1 762 0C792-2 812-11 834-13"/><path fill="none" stroke="url(#kshg)" stroke-width="3" opacity=".75" d="M622 41C680 42 740 41 796 38"/></g><g class="suke" style="filter:blur(4px);mix-blend-mode:screen;opacity:0"><path fill="none" stroke="url(#kshg)" stroke-width="17" stroke-linecap="round" d="M612 9C640 7 720 8 762 6C792 4 812-3 834-5"/><path fill="none" stroke="#fff0c0" stroke-width="3.4" stroke-linecap="round" d="M652 1C690 0 730 1 758 0"/><path fill="none" stroke="url(#kshg)" stroke-width="7" d="M612 41C680 43 740 42 796 38"/></g></svg>`;
    const fuchi = te.querySelector('.fuchi'), suke = te.querySelector('.suke'); e.append(i, yami, hikari, asa, te); g.append(e); let ima = null;
    g.oku = (x, sugu) => {
      const { w, hh, T, u, S, cx } = K.sun(), m = ME[x.me || 'chikaku'], k = Math.max((T ? m[3] : m[0]) * u, T ? 0 : w / EW), t = x.te || 'nai', y = TE[t], b = sugu || K.shizuka() ? 0 : x.byou || 2.6;
      const ty = Math.min(0, hh * (T ? m[4] : m[2]) - (HI[1] + m[1]) * k); for (const o of [e, te]) o.style.transition = b ? `transform ${b}s cubic-bezier(.45, 0, .3, 1)` : 'none'; for (const o of [yami, hikari, fuchi, suke, asa]) o.style.transition = b ? `opacity ${b}s ease-in-out` : 'none';
      e.style.transform = `translate(${cx - (HI[0] + (m[T ? 5 : 6] || 0)) * k}px, ${ty}px) scale(${k})`; te.style.transform = `translate(${x.dare === 'rei' ? -10 : 0}px, ${HI[1] + y}px)`; te.style.opacity = t === 'nai' && !ima ? 0 : 1;
      yami.style.opacity = { nai: 0, kakure: 1, tama: .86, han: .5, suke: .42, nobotta: 0 }[t]; hikari.style.opacity = { nai: 0, kakure: 0, tama: .1, han: .75, suke: .95, nobotta: .6 }[t]; fuchi.style.opacity = { nai: 0, kakure: .28, tama: .6, han: .8, suke: 1, nobotta: .7 }[t]; suke.style.opacity = t === 'suke' ? 1 : 0; asa.style.opacity = t === 'nobotta' ? 1 : t === 'suke' ? .22 : 0; ima = t; e.classList.toggle('nobotta', t === 'nobotta'); if (sugu) void e.offsetWidth; if (x.saki) setTimeout(() => { if (g.isConnected) g.oku({ ...x, te: x.saki, saki: '', byou: 3.6 }); }, 1500);
      if (T) g.style.webkitMaskImage = g.style.maskImage = 'linear-gradient(#000 66%, transparent 88%)'; else g.style.webkitMaskImage = g.style.maskImage = '';
    };
    // 半分まで出た所で、1度だけ震える
    g.ugoki = (y) => { if (y === 'puru') te.querySelector('svg').animate([{ transform: 'none' }, { transform: 'translate(2px, -5px)' }, { transform: 'translate(-2px, 4px)' }, { transform: 'translate(2px, -3px)' }, { transform: 'translate(-1px, 2px)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' }); };
    return g;
  };

  const J = (n) => [n + '.webp', 683, 1024];
  KAISOU.tasu('七つめの日の出', {
    dare: ['ココ', 'レイ', 'ココ', 'レイ', 'ココ', 'レイ', 'ココ', 'ココ', 'レイ', 'ココ', 'ココ', 'レイ', 'ココ', 'レイ', 'ココ', 'レイ', 'レイ', 'ココ', 'レイ', 'ココ', 'レイ', 'ココ', 'レイ'],
    gawa: { レイ: 'hidari', ココ: 'migi' },
    e: { shogatsu: ['robi_shogatsu.webp', EW, EH], ukeru: ['robi_uketsuke.webp', EW, EH], mi: ['mono_mi.webp', EW, EH], tebura: ['rei_tebura.webp', 1024, 1536], warau: ['rei_warau.webp', 1024, 1536], ko: J('koko'), ko_akarui: J('koko_akarui'), ko_good: J('koko_good'), ko_odoroki: J('koko_surprise'), ko_think: J('koko_think') },
    ba: { oku: futari(0), mae: futari(1), ato: futari(2), hi: hi('shogatsu'), mi: (K) => { const g = hi('ukeru')(K), m = K.img('mi'); Object.assign(m.style, { left: 0, top: 0, width: EW + 'px' }); g.firstChild.insertBefore(m, g.firstChild.children[1]); return g; } },
    L: [
      { n: 0, ba: 'kuro', kiri: 'kurayami', gawa: 'hitori', ma: .6 },
      { n: 1, ba: 'oku', re: 'tebura', kiri: 'akari', ma: .5 },
      { n: 2, ba: 'oku', re: 'tebura', ko: 'ko_odoroki', kiri: 'hairu' },
      { n: 3, ba: 'oku', re: 'tebura', ko: 'ko_odoroki' },
      { n: 4, ba: 'oku', re: 'tebura', ko: 'ko' },
      { n: 5, ba: 'oku', re: 'warau', ko: 'ko' },
      { n: 6, ba: 'oku', re: 'warau', ko: 'ko_good' },
      { n: 7, ba: 'oku', re: 'tebura', ko: 'ko_good' },
      { n: 8, ba: 'oku', re: 'tebura', ko: 'ko_akarui' },
      { n: 9, ba: 'oku', re: 'warau', ko: 'ko_think', ma: .3 },
      { n: 10, ba: 'oku', re: 'tebura', ko: 'ko_think' },
      { n: 11, ba: 'oku', re: 'tebura', ko: 'ko_think' },
      { n: 12, bu: 0, ba: 'hi', me: 'chikaku', kiri: 'watasu', ma: .4 },
      { n: 12, bu: 1, ba: 'hi', me: 'shime', ma: 1.6 },
      { n: 12, bu: 2, ba: 'hi', me: 'shime' },
      { n: 13, ba: 'oku', re: 'tebura', ko: 'ko_akarui', kiri: 'watasu' },
      { n: 14, ba: 'oku', kiri: 'toki', ma: 1.6 },
      { n: 15, ba: 'hi', me: 'hiki', kiri: 'toki', ma: .5 },
      { n: 16, bu: 0, ba: 'hi', me: 'te', ma: .3 },
      { n: 16, bu: 1, ba: 'hi', me: 'te', te: 'han', saki: 'kakure', ma: .5 },
      { n: 17, ba: 'mae', re: 'tebura', ko: 'ko_akarui', kiri: 'watasu' },
      { n: 18, ba: 'mae', re: 'tebura', ko: 'ko_akarui' },
      { n: 19, ba: 'mae', re: 'tebura', ko: 'ko_akarui' },
      { n: 20, ba: 'mae', re: 'warau', ko: 'ko_akarui' },
      { n: 21, ba: 'mae', re: 'warau', ko: 'ko_akarui', yo: 1, ma: .7 },
      { n: 22, ba: 'hi', me: 'te', te: 'kakure', kiri: 'kasaneru', gawa: 'hitori', ma: .7 },
      { n: 23, bu: 0, ba: 'hi', me: 'te', te: 'tama', byou: 3.4, ma: .4 },
      { n: 23, bu: 1, ba: 'hi', me: 'te', te: 'tama', ma: .4 },
      { n: 24, ba: 'hi', me: 'te', te: 'tama' },
      { n: 25, ba: 'mae', re: 'tebura', ko: 'ko_akarui', yo: 1, kiri: 'watasu' },
      { n: 26, ba: 'hi', me: 'te', te: 'tama', kiri: 'kasaneru', ma: .8 },
      { n: 27, ba: 'hi', me: 'te', te: 'tama', ma: .3 },
      { n: 28, ba: 'mae', ko: 'ko_think', kiri: 'watasu', ma: .3 },
      { n: 29, ba: 'mae', re: 'tebura', ko: 'ko_think', ma: .3 },
      { n: 30, ba: 'mae', re: 'tebura', ko: 'ko_akarui' },
      { n: 31, bu: 0, ba: 'mae', re: 'tebura', ko: 'ko_akarui', yo: 1, ma: .5 },
      { n: 31, bu: 1, ba: 'mae', re: 'warau', ko: 'ko_akarui', yo: 1 },
      { n: 32, bu: 0, ba: 'hi', me: 'te', te: 'suke', kiri: 'kasaneru', ma: 1 },
      { n: 32, bu: 1, ba: 'hi', me: 'te', te: 'suke', ugoki: 'puru', okure: 1.4 },
      { n: 33, ba: 'hi', me: 'hinode', te: 'nobotta', byou: 4, ma: 2.6 },
      { n: 34, ba: 'hi', me: 'asahi', te: 'nobotta', byou: 3.6, gawa: 'hitori', ma: .5 },
      { n: 35, ba: 'hi', me: 'asahi', te: 'nobotta', gawa: 'hitori' },
      { n: 36, ba: 'mae', re: 'warau', ko: 'ko_akarui', yo: 1, kiri: 'watasu', ma: .3 },
      { n: 37, ba: 'mae', re: 'warau', ko: 'ko_good', yo: 1 },
      { n: 38, ba: 'mae', re: 'tebura', ko: 'ko_akarui', yo: 1, ma: .5 },
      { n: 39, ba: 'mae', re: 'tebura', ko: 'ko_akarui', yo: 1, ma: .6 },
      { n: 40, ba: 'mae', re: 'warau', ko: 'ko_akarui', yo: 1, ma: .6 },
      { n: 41, ba: 'hi', me: 'te', te: 'han', saki: 'kakure', dare: 'rei', kiri: 'kasaneru', ma: .8 }
    ],
    ato: { 20270104: [{ ba: 'mi', me: 'hiki', kiri: 'kasaneru', ma: .6 }, { ba: 'mi', me: 'mi', ma: 1.6 }, { ba: 'ato', na: 'レイ', re: 'tebura', ko: 'ko', kiri: 'watasu' }, { ba: 'ato', na: 'ココ', re: 'tebura', ko: 'ko_akarui' }, { ba: 'mi', me: 'mi', kiri: 'watasu', ma: .4 }] }
  });
})();
