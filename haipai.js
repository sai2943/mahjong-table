// 卓に着いた時の、配牌の場面。四方の山と、三席の伏せた手牌が一緒に上がり、親が2枚・子が1枚ずつ取って、ドラ表示牌を開く（約1.8秒）。どこを押しても終わる
//   形だけの絵で、局には触らない。見せる牌は、もう決まっているドラ表示牌だけ。手牌は最後まで伏せたまま。数（全部の枚数・山の分け方・ドラ）は呼ぶ側が渡す
window.HAIPAI = (() => {
  const PI = Math.PI, ky = .765, kz = Math.sqrt(1 - ky * ky), Y = (y, h = 0) => y * ky - h * kz, mix = (a, b, u) => a + (b - a) * u, cut = (t) => Math.max(0, Math.min(1, t)), ease = (t) => t * t * (3 - 2 * t), iv = (t, a, b) => ease(cut((t - a) / (b - a)));
  const W = 22.5, AKI = 2;   // AKI＝空いている席の側（0 手前、1 右、2 奥、3 左）
  // 場面の時計。[見せる時（ミリ秒）, 動きの目盛り]
  const T = [[0, .18], [280, 1.13], [300, 1.2], [465, 1.77], [480, 1.84], [580, 2.25], [600, 2.35], [900, 3.34], [960, 3.62], [1140, 4.18], [1330, 4.77], [1520, 5.37], [1540, 5.69], [1700, 6.34], [1800, 7.32]], OWARI = 1800;
  const me = (ms) => { for (let i = 1; i < T.length; i++) if (ms <= T[i][0]) return mix(T[i - 1][1], T[i][1], cut((ms - T[i - 1][0]) / (T[i][0] - T[i - 1][0]))); return T[T.length - 1][1]; };
  const soto = (s, a, o) => (s === 0 ? [a, o] : s === 1 ? [o, -a] : s === 2 ? [-a, -o] : [-o, a]);   // その側に座った人から見た「右へ a、手前へ o」を、卓の上の場所に
  const MUKI = [0, -PI / 2, PI, PI / 2];
  let c, dai = null;   // dai＝描き置きした卓

  function grad(x, y, X, Z, L) { const f = c.createLinearGradient(x, y, X, Z); L.forEach((v, i) => f.addColorStop(i / (L.length - 1), v)); return f; }
  function hako(x, y, w, h, r, col, s, l = 1) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); if (col) { c.fillStyle = col; c.fill(); } if (s) { c.lineWidth = l; c.strokeStyle = s; c.stroke(); } }
  function maru(x, y, r, q, col, s, l = 1) { c.beginPath(); c.ellipse(x, y, r, q, 0, 0, PI * 2); if (col) { c.fillStyle = col; c.fill(); } if (s) { c.lineWidth = l; c.strokeStyle = s; c.stroke(); } }
  function sen(x, y, X, Z, col, w = 1) { c.beginPath(); c.moveTo(x, y); c.lineTo(X, Z); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  function taku(k) {
    if (dai && dai.k === k) return dai;
    const v = document.createElement('canvas'); v.width = Math.round(1080 * k); v.height = Math.round(900 * k); c = v.getContext('2d'); c.setTransform(k, 0, 0, k, 540 * k, 439 * k);
    c.save(); c.scale(1, ky); c.shadowColor = '#000b'; c.shadowBlur = 26 * k; c.shadowOffsetY = 14 * k; hako(-500, -478, 1000, 1000, 44, '#2d1d19'); c.restore();
    c.save(); c.scale(1, ky); hako(-500, -500, 1000, 1000, 44, grad(0, -500, 0, 500, ['#522f20', '#8d5637', '#462618', '#ac6a3f', '#50311f']), '#b17f51', 2);
    c.save(); c.clip();
    for (let n = -510; n < 510; n += 2.6) { c.beginPath(); for (let x = -504; x <= 528; x += 36) c.lineTo(x, n + 2.4 * Math.sin(n * .019 + x * .015) + 3.2 * Math.cos(n * .031 + x * .009)); c.strokeStyle = `rgba(255,189,105,${.068 + .053 * Math.sin(n * 37.13)})`; c.lineWidth = .7 + Math.abs(Math.cos(n * 13.8)); c.stroke(); }
    c.restore(); hako(-493, -493, 986, 986, 39, null, '#d7ac75a6', 1.4);
    hako(-444, -444, 888, 888, 30, grad(-444, 0, 444, 0, ['#996131', '#ecc888', '#895129', '#f8d795', '#8c532f']), '#3e2218', 3);
    const nuno = c.createRadialGradient(-95, -90, 20, 0, 0, 670); nuno.addColorStop(0, '#27596a'); nuno.addColorStop(.68, '#133a4d'); nuno.addColorStop(1, '#0c293c');
    hako(-436, -436, 872, 872, 25, nuno, '#07283a', 3); c.save(); c.clip(); for (let y = -440; y < 437; y += 3.1) sen(-438, y, 440, y - .65, '#9ad5d70a', .8); c.restore();
    for (let i = 0; i < 4; i++) {   // 牌の上がってくる口。空いた席の側には、手牌の口が無い
      c.save(); c.rotate(i * PI / 2);
      for (const [w, h, b] of [[240, 34.8, 334.5], ...(i === AKI ? [] : [[324, 34.8, 393]])]) { hako(-w / 2 - 2, b - h / 2 - 2, w + 4, h + 4, 4, '#73979a'); hako(-w / 2, b - h / 2, w, h, 3, '#051622'); hako(-w / 2 + 2, b - h / 2 + 3, w - 4, h - 5, 2, '#143342'); }
      c.restore();
    }
    maru(0, 4, 85, 85, '#051d27'); maru(0, 0, 83, 83, grad(-80, -72, 80, 62, ['#a16b33', '#f9df99', '#9a6024', '#eec578', '#9b6b39']), '#583c20', 1); maru(0, 0, 75, 75, null, '#7b4920', 2); maru(0, 0, 68, 68, '#0d2a3a', '#ffdf95', 1.6);
    const naka = c.createRadialGradient(-15, -18, 0, 0, 0, 54); naka.addColorStop(0, '#265160'); naka.addColorStop(1, '#0a202e'); maru(0, 0, 52, 52, naka, '#d7b476', 2.4);
    for (let i = 0; i < 4; i++) { sen(0, -57, 0, -64, '#dbb879', 3); c.rotate(PI / 2); }
    c.restore(); v.k = k; return (dai = v);
  }
  // 空いた席の山を、前へ押し出す台
  function oshidai(t) {
    const yy = -350 + 80 * (iv(t, 1.2, 1.77) - iv(t, 1.84, 2.25));
    hako(-112.5, Y(-362, 56), 225, 56 * kz + 4, 6, '#0c2529'); hako(-112.5, Y(-485, 56), 225, 123 * ky, 12, grad(-112, -450, 112, -280, ['#63877e', '#355753', '#203b3e']), '#bd9a60', 2); hako(-105, Y(-485, 56) + 6, 210, 123 * ky - 12, 9, null, '#bbe1c038', 2);
    for (const x of [-69, 69]) hako(x - 5, Y(-362, 27), 10, Math.max(0, Y(yy, 27) - Y(-362, 27)), 2, '#8c9890', '#27383a');
    hako(-122.5, Y(yy, 39), 245, 39 * kz, 2, '#253938', '#051519'); hako(-122.5, Y(yy - 8.8, 39), 245, 8.8 * ky, 2, grad(-122, 0, 122, 0, ['#c9ad75', '#93b3a4', '#487065']));
  }
  // 卓ごとの、配った後の山の形。どれも、その山の席に座った人から見た「右から何幢目（0が右端）」で書く。形が違っていたら、ここだけを直す
  //   yama＝[親の前, 親の右, 親の向かい, 親の左] の幢の数。dora＝親の前の山の、表示牌の場所。toru＝[どの山（0 親の前、3 親の左）, 右から何幢目から2幢]：上の2枚を親、下を子が1枚ずつ
  //   五等：表示牌は右端の2幢。親の左の山の右端から取る。ザン：親の前の山は9幢で、表示牌はまん中（右からも左からも5幢目）、左の4幢が嶺上牌。親の左の山の右端から取る。DUO：表示牌は右端、その左の4幢が嶺上牌、そのすぐ左から取る
  const KATACHI = { go5: { yama: [10, 10, 10, 10], dora: [1, 0], toru: [3, 0] }, zan: { yama: [9, 10, 9, 10], dora: [4], toru: [3, 0] }, duo: { yama: [10, 9, 9, 10], dora: [0], toru: [0, 5] } };
  // その時の、全部の牌の場所。o＝{ taku 卓（KATACHI の名前）, oya 親の側, te 1席の枚数, dora [牌の番号] }
  function basho(t, o) {
    const L = [], agari = iv(t, .18, 1.13), oshi = iv(t, 1.2, 1.77), kt = KATACHI[o.taku], hi = (o.oya + kt.toru[0]) % 4, seki = [0, 1, 2, 3].map((i) => (o.oya + i) % 4).filter((s) => s !== AKI), toki = [iv(t, 2.4, 2.96), iv(t, 3.72, 4.24), iv(t, 4.33, 4.81)];   // hi＝親と子が取る山
    const oku = (id, x, y, z, a, kao = -1, tobu = false, f = 0) => L.push({ id, x, y, z: agari < 1 ? z - (1 - agari) * (id[0] === 'h' ? 18.6 : 37.2) : z, a, kao, tobu, f });
    seki.forEach((s, q) => { for (let i = 0; i < o.te; i++) { const [x, y] = soto(s, (i - (o.te - 1) / 2) * W + (q ? W / 2 : W) * toki[q], 393); oku(`h${s}-${i}`, x, y, 9.3, s % 2 * PI / 2); } });
    for (let s = 0; s < 4; s++) for (let i = 0; i < kt.yama[(s - o.oya + 4) % 4]; i++) for (let l = 0; l < 2; l++) {
      const n = kt.yama[(s - o.oya + 4) % 4], de = 334.5 - (s === AKI ? 80 * oshi : 0), [x, y] = soto(s, (i - (n - 1) / 2) * W, de), a = s % 2 * PI / 2, hashi = n - 1 - i, j = hashi - kt.toru[1], z = 9.3 + 18.6 * l;
      if (s === hi && j >= 0 && j < 2) {   // 取る2幢：上の2枚は親、下の右は次の人、その左は最後の人
        const q = l ? 0 : j ? 2 : 1, st = [2.35, 3.62, 4.18][q], en = [3.34, 4.77, 5.37][q], p = cut((t - st) / (en - st));
        if (p > 0) { const u = iv(p, .14, .87), m = iv(p, .24, .79), k = seki[q], [X, Z] = soto(k, q ? -(o.te - 1) / 2 * W - W / 2 : -(o.te - 1) / 2 * W - (j ? W : 0) , 393), b = 1 - .16 * Math.sin(PI * u); oku(`m${s}-${i}-${l}`, mix(x, X, u) * b, mix(y, Z, u) * b, mix(z, 9.3, m) + 87 * iv(p, 0, .26) * (1 - iv(p, .72, 1)), mix(a, k % 2 * PI / 2, m), -1, p < 1); continue; }
      }
      const d = s === o.oya && l ? kt.dora.indexOf(hashi) : -1, f = d >= 0 && o.dora[d] >= 0 && o.zu() ? iv(t, 5.69, 6.34) : 0;   // 親の前の山の、ドラ表示牌
      oku(`m${s}-${i}-${l}`, x, y, z + 24 * Math.sin(f * PI), f > .5 ? MUKI[s] : a, f > .5 ? o.dora[d] : -1, f > 0 && f < 1, f * PI);
    }
    return L;
  }
  function men(p, u, v, w, h, kao, ue, o) {
    if (Math.abs(u[0] * v[1] - u[1] * v[0]) < .012) return;
    c.save(); c.transform(u[0], u[1], v[0], v[1], p[0], p[1]);
    if (ue) {
      hako(-w / 2, -h / 2, w, h, 1.9, kao >= 0 ? '#faf0d6' : grad(-w / 2, -h / 2, w / 2, h / 2, ['#78b69f', '#4e9286', '#307063']), kao >= 0 ? '#b69862' : '#153e3b', 1.12);
      if (kao >= 0 && o.zu) { const g = o.zu(), [x, y] = o.masu(kao), s = g.naturalWidth / 8; c.drawImage(g, x * s, y * s * 4 / 3, s, s * 4 / 3, -w * .46, -h * .47, w * .92, h * .94); }
    } else { hako(-w / 2, -h / 2, w, h, 1.2, '#d3ccb4', '#273533', 1); hako(-w / 2, -h / 2, w, Math.min(h, 5.6), 1, '#467c6d'); }
    c.restore();
  }
  function hai(e, o) {
    const { x, y, a, kao, f } = e, w = 21.9, h = 31, co = Math.cos(a), si = Math.sin(a), cf = Math.cos(f), sf = Math.sin(f); let z = e.z, d = 18.6;
    if (z < 9.3) { if (z <= -9.3 + 1e-7) return; d = z + 9.3; z = d / 2; }   // 卓の面より下は見えない
    const u = [co, si * ky], v = [-si * cf, co * cf * ky - sf * kz], n = [si * sf, -co * sf * ky - cf * kz], at = (p, l) => [x + l * p[0], Y(y, z) + l * p[1]], ura = (p) => [-p[0], -p[1]];
    const vu = si * kz, vv = co * cf * kz + sf * ky, vz = -co * sf * kz + cf * ky;
    if (Math.abs(vu) > .001) men(at(u, Math.sign(vu) * w / 2), v, ura(n), h, d, -1, false, o);
    if (Math.abs(vv) > .001) men(at(v, Math.sign(vv) * h / 2), u, ura(n), w, d, -1, false, o);
    if (Math.abs(vz) > .001) men(at(n, Math.sign(vz) * d / 2), u, vz < 0 ? ura(v) : v, w, h, kao, true, o);
  }
  function egaku(cv, k, ms, o) {
    const t = me(ms), b = taku(k); c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(b, 0, 0); c.setTransform(k, 0, 0, k, 540 * k, 439 * k);
    oshidai(t); const L = basho(t, o), g = iv(t, .18, 1.13); if (g < 1) c.globalAlpha = .16 + .84 * iv(g, 0, .54);
    if (g >= .5) for (const e of L) { if (e.tobu) maru(e.x, Y(e.y) + 4, 16, 9, '#02182066'); else if (!e.id.endsWith('-1') || e.id[0] === 'h') { const q = Math.abs(Math.sin(e.a)) > .7; hako(e.x - (q ? 17 : 12), Y(e.y) + 2 - (q ? 10 : 13), q ? 34 : 24, q ? 22 : 28, 2, '#0616258f'); } }
    const fukasa = (e) => (e.tobu ? 1000 + e.z : e.y * kz + e.z * ky); L.sort((p, q) => fukasa(p) - fukasa(q)); for (const e of L) { if (e.tobu) c.globalAlpha = 1; hai(e, o); } c.globalAlpha = 1;
  }
  let ima = null;
  const KATA = '#haipai { position: fixed; inset: 0; z-index: 80; display: flex; align-items: center; justify-content: center; overflow: hidden; background: radial-gradient(circle at 48% 43%, #274350 0, #132838 45%, #071522 75%, #030a13); color: #f3e5c1; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; cursor: pointer; opacity: 1; transition: opacity .22s ease-out; } #haipai.kie { opacity: 0; } #haipai > canvas { display: block; aspect-ratio: 6 / 5; height: 100%; max-width: 100%; object-fit: contain; } #haipai > p { position: absolute; margin: 0; top: calc(12px + var(--sat, env(safe-area-inset-top, 0px))); left: calc(18px + var(--sal, env(safe-area-inset-left, 0px))); font-size: 13px; line-height: 1.5; } #haipai > p b { display: block; font-size: 17px; letter-spacing: .12em; color: #f0c981; } #haipai > span { position: absolute; right: calc(18px + var(--sar, env(safe-area-inset-right, 0px))); bottom: calc(12px + var(--sab, env(safe-area-inset-bottom, 0px))); font-size: 14px; opacity: .8; }';
  // 出す。終わったら（押して飛ばしても）解ける約束を返す。出せない時は、すぐ解ける
  //   押した指は、覆いが受け切る：離してから少しの間も覆いを残し、後ろの卓には渡さない
  function dasu(o) {
    if (ima || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(false);
    return new Promise((toku) => {
      const z = document.createElement('div'), cv = document.createElement('canvas'), na = document.createElement('p'), to = document.createElement('span');
      if (!document.getElementById('haipaikata')) { const st = document.createElement('style'); st.id = 'haipaikata'; st.textContent = KATA; document.head.append(st); }   // 形はここに持つ（別のファイルにすると、公開の直後に前の物と混ざった時に崩れる）
      z.id = 'haipai'; z.setAttribute('role', 'button'); z.setAttribute('aria-label', '配牌。押すと飛ばします'); na.innerHTML = '<b>月待</b>'; na.append(o.na || ''); to.textContent = 'とばす'; z.append(na, cv, to); document.body.append(z);
      const w = cv.clientWidth || 480, k = Math.min(2, Math.max(.5, w * Math.min(devicePixelRatio || 1, 2.5) / 1080)); cv.width = Math.round(1080 * k); cv.height = Math.round(900 * k);
      const mae = document.querySelector('.noren') ? 450 : 0;   // のれんが開くのに合わせて、牌を上げる
      let hajime = 0, sumi = false, yubi = 0, kesi = 0, raf = 0;
      const kesu = () => { if (yubi > 0 || !sumi) return; clearTimeout(kesi); kesi = setTimeout(() => { z.remove(); ['pointerup', 'pointercancel'].forEach((n) => removeEventListener(n, hanasu, true)); removeEventListener('keydown', kagi, true); if (ima === mono) ima = null; }, 380); };
      const owari = () => { if (sumi) return; sumi = true; cancelAnimationFrame(raf); clearTimeout(mamori); document.removeEventListener('visibilitychange', owari); try { egaku(cv, k, OWARI, o); } catch (e) { /* 絵が描けなくても、卓へ進む */ } z.classList.add('kie'); toku(true); kesu(); setTimeout(() => { yubi = 0; kesu(); }, 3000); };   // 指を離した知らせが届かない時も、3秒で覆いを外す
      const hanasu = () => { yubi = Math.max(0, yubi - 1); kesu(); };
      const kagi = (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) owari(); };
      const deta = performance.now(), osu = (e) => { e.stopPropagation(); yubi++; if (performance.now() - deta > 350) owari(); };   // 出てすぐの押しは、「打つ」の二度押し。受けるだけ
      const koma = (n) => { if (sumi) return; if (!hajime) hajime = n + mae; if (n - hajime >= OWARI) { owari(); return; } try { egaku(cv, k, Math.max(0, n - hajime), o); } catch (e) { owari(); return; } raf = requestAnimationFrame(koma); };
      const mamori = setTimeout(owari, OWARI + mae + 1500), mono = { owari };   // 画面の更新が止まっても、必ず終わる
      ima = mono; z.addEventListener('pointerdown', osu); ['click', 'touchstart', 'touchend', 'mousedown', 'mouseup'].forEach((n) => z.addEventListener(n, (e) => { e.stopPropagation(); if (n === 'click' && !e.detail) owari(); }));   // 読み上げの操作（指でない押し）
      ['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, hanasu, true)); addEventListener('keydown', kagi, true); document.addEventListener('visibilitychange', owari);
      raf = requestAnimationFrame(koma);
    });
  }
  return { dasu, KATACHI, basho: (ms, o) => basho(me(ms), o), OWARI, deteru: () => !!ima };
})();
