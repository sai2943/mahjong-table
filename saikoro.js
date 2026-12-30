// サイコロ器：ガラスのドームの中で、2つのサイコロが跳ねる。絵は saikoro_ki.webp（器）と saikoro_me.webp（1〜6の面を横に6つ）
//   出目は呼ぶ側が渡す。ここでは決めない。動きは決めた道筋で、天井に2回、ガラスの横に1回当たる。出目に合わせて替えるのは、どの面を上にして置くかだけ
window.SAIKI = (() => {
  const { sin, cos, min, max, abs, sqrt, PI } = Math, tau = 2 * PI, half = 54, rise = .316, side = sqrt(1 - rise * rise);
  const add = (a, b) => a.map((x, i) => x + b[i]), kake = (a, s) => a.map((x) => x * s), proj = ([x, y, z]) => [835 + x, 536 + rise * z - side * y], oku = ([, y, z]) => side * z + rise * y;
  const e = (t, c) => { const q = document.createElement(t); q.className = c; return q; };
  let ki = null, me = null, dekita = false;
  function junbi() { if (ki) return; ki = new Image(); me = new Image(); ki.src = 'saikoro_ki.webp'; me.src = 'saikoro_me.webp'; Promise.all([ki.decode(), me.decode()]).then(() => { dekita = true; }, () => { ki = me = null; }); }   // 届かない時は、前の形で振る
  // ---- 道筋（絵の中の長さと、ふつうの速さのミリ秒）：[時刻, 中心の横, 中心の奥行き, 当たる所, 回った量×3] ----
  const R = 282, KABE = 235, YANE = 208, OCHI = .0169, NAGA = 1190;
  const MICHI = [
    [[48, null, null, 'yuka', 0, 0, 0], [160, -123, -69, 'ten', .46, .24, -.26], [288, 55, 124, 'yuka', .84, .41, -.65], [432, 114, -67, 'ten', 1.23, .68, -.91], [528, 1, -21, 'yoko', 1.55, .81, -1.21], [576, 148, 34, 'yuka', 1.68, .9, -1.32], [813, -34, 138, 'yuka', 1.96, 1.48, -1.72], [981, -104, 54, 'yuka', 2.06, 1.83, -1.95], [1094, -120, -39, 'yuka', 1.985, 1.965, -2.014], [1160, -115, -30, 'yuka', 2.004, 1.995, -1.999], [1190, null, null, 'yuka', 2, 2, -2]],
    [[79, null, null, 'yuka', 0, 0, 0], [224, 141, -68, 'ten', -.46, .3, .62], [352, -61, -131, 'yuka', -.79, .58, 1.06], [496, -104, -59, 'ten', -1.12, .9, 1.6], [592, -1, -16, 'yoko', -1.37, .88, 1.85], [640, -145, -43, 'yuka', -1.45, .95, 1.95], [850, 44, -142, 'yuka', -1.78, 1.47, 2.58], [1003, 100, -69, 'yuka', -1.97, 1.81, 2.95], [1102, 120, 23, 'yuka', -2.017, 1.97, 3.01], [1166, null, null, 'yuka', -2, 2, 3]]];
  function mawasu([a, b, c], X, Y, Z) { const h = b * cos(X) - c * sin(X), j = b * sin(X) + c * cos(X), k = a * cos(Z) - h * sin(Z), l = a * sin(Z) + h * cos(Z); return [k * cos(Y) + j * sin(Y), l, -k * sin(Y) + j * cos(Y)]; }
  const jiku = (i, a, b, c) => [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => mawasu(v, (i ? PI : 0) + a * tau, (i ? 1.06 : -2.025) + b * tau, c * tau));
  const kado = (J) => Array.from({ length: 8 }, (_, k) => J.reduce((v, a, j) => add(v, kake(a, k >> j & 1 ? half : -half)), [0, 0, 0]));
  function oku0(i) { const f = i ? .17 : PI + .21, r = i ? 118 : 116; return { p: [r * cos(f), half, r * sin(f) - 4], J: jiku(i, 0, 0, 0), alt: 0 }; }   // 止まっている時
  const tobi = (a, b, t) => { const d = b.t - a.t, f = t - a.t; return a.y + (b.y - a.y) * f / d + .5 * OCHI * f * (d - f); };
  const michi = MICHI.map((m, i) => {
    const b0 = oku0(i).p, s = m.map(([t, x, z, k, a, b, c]) => { x = x ?? b0[0]; z = z ?? b0[2]; const K = kado(jiku(i, a, b, c)); return { t, x, z, k, a, b, c, y: k === 'ten' ? min(...K.map(([p, q, r]) => KABE + YANE * sqrt(1 - ((x + p) ** 2 + (z + r) ** 2) / R ** 2) - q)) : max(...K.map((q) => -q[1])) }; });
    s.forEach((o, k) => { if (o.k !== 'yoko') return; o.y = tobi(s[k - 1], s[k + 1], o.t); const m2 = o.x; o.x = m2 * min(...kado(jiku(i, o.a, o.b, o.c)).map(([p, q, r]) => sqrt(R ** 2 * (1 - (max(0, o.y + q - KABE) / YANE) ** 2) - (o.z + r) ** 2) - m2 * p)); });
    return s;
  });
  function sugata(t, i) {
    const s = michi[i]; if (t <= s[0].t || t >= s[s.length - 1].t) return oku0(i);
    let j = 1; while (t > s[j].t) j++; const a = s[j - 1], b = s[j], u = (t - a.t) / (b.t - a.t), L = (k) => a[k] + (b[k] - a[k]) * u, J = jiku(i, L('a'), L('b'), L('c')), y = tobi(a, b, t);
    return { p: [L('x'), y, L('z')], J, alt: y - J.reduce((n, q) => n + abs(q[1]) * half, 0) };
  }
  // ---- どの面を上にするか：立方体の24通りの向きから、出目 n の面が上に来る物を選ぶ ----
  const MEN = [[3, 1, -2], [1, -3, -2], [2, 1, 3], [-2, 1, -3], [-1, 3, -2], [-3, -1, -2]];   // 1〜6の面：[外向き, 絵の横, 絵の縦]（±1〜3＝軸）
  const MUKI = []; [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].forEach((P, k) => { for (let m = 0; m < 8; m++) { const g = [0, 1, 2].map((j) => (m >> j & 1 ? -1 : 1)); if (g[0] * g[1] * g[2] * [1, -1, -1, 1, 1, -1][k] > 0) MUKI.push(P.map((x, j) => [x, g[j]])); } });
  const erabu = (i, n) => { const [q] = MEN[n - 1], k = abs(q) - 1, h = q < 0 ? -1 : 1; return MUKI.find((M) => M[k][0] === 1 && M[k][1] * h === (i ? -1 : 1)); };
  const muku = (o, M) => ({ ...o, J: M.map(([x, g]) => kake(o.J[x], g)) });
  const kagami = (o) => ({ ...o, p: [-o.p[0], o.p[1], o.p[2]], J: o.J.map(([x, y, z], j) => (j ? [-x, y, z] : [x, -y, -z])) });   // 左右を裏返す（右手の向きを保つため、1本めの軸も裏返す）
  // ---- 描く ----
  function kage(c, o) {
    const [a, b] = proj([o.p[0], 0, o.p[2]]), f = max(0, o.alt) / (155 + .55 * max(0, o.alt - 155)); c.save(); c.beginPath(); c.ellipse(835, 536, 271, 70, 0, 0, tau); c.clip();
    const ike = (x, y, r, h, k) => { c.save(); c.translate(x, y); c.scale(r, h); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(2,9,7,${k})`); g.addColorStop(.56, `rgba(2,9,7,${k * .72})`); g.addColorStop(1, 'rgba(2,9,7,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    ike(a + 26 + f * 29, b + 4, 109 + 25 * f, 29 + f * 10, .75 - f * .39); ike(a, b, 81, 24, .88 / (1 + o.alt * .06)); c.restore();
  }
  function kakomi(c, o) {   // 角の丸い外形
    const D = Array.from({ length: 8 }, (_, i) => proj(o.J.reduce((p, a, j) => add(p, kake(a, (i >> j & 1 ? 1 : -1) * (half - 8.6))), o.p))).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const han = (A) => { const h = []; for (const p of A) { while (h.length >= 2) { const v = h[h.length - 1], u = h[h.length - 2]; if ((v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]) > 0) break; h.pop(); } h.push(p); } h.pop(); return h; };
    const H = han(D).concat(han(D.reverse())), [x, y] = proj(o.p), g = c.createLinearGradient(x - 36, y - 52, x + 45, y + 56); c.beginPath(); H.forEach((p) => c.lineTo(...p)); c.closePath();
    g.addColorStop(0, '#ffeecc'); g.addColorStop(.46, '#d6ab77'); g.addColorStop(1, '#835636'); c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = c.fillStyle = g; c.stroke(); c.fill(); return H;
  }
  function hako(c, o) {
    const H = kakomi(c, o), ax = (n) => kake(o.J[abs(n) - 1], n < 0 ? -1 : 1), w = half - .6;
    MEN.map(([n, u, v], j) => ({ n: ax(n), u: ax(u), v: ax(v), j })).filter((f) => oku(f.n) > .003).sort((a, b) => oku(a.n) - oku(b.n)).forEach(({ n, u, v, j }) => {
      const at = add(o.p, kake(n, half - .8)), T = (p, q) => proj(add(add(at, kake(u, p)), kake(v, q))), k = w * 2 / 240, a = T(-w, -w), b = T(-w + k, -w), d = T(-w, -w + k), hi = min(.64, max(.01, .55 - .65 * (-n[0] * .41 + n[1] * .88 + n[2] * .2)));
      c.save(); c.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]); c.drawImage(me, j * 128, 0, 128, 128, -8, -8, 256, 256);
      c.beginPath(); if (c.roundRect) c.roundRect(0, 0, 240, 240, 25); else c.rect(0, 0, 240, 240); c.clip(); const g = c.createLinearGradient(0, n[1] > .8 ? 130 : 0, 64, 240); g.addColorStop(0, `rgba(91,43,11,${hi * .88})`); g.addColorStop(1, `rgba(44,25,14,${hi * 1.16})`); c.fillStyle = g; c.fillRect(0, 0, 240, 240);
      if (n[1] > .78) { c.lineWidth = 5; c.strokeStyle = `rgba(255,244,196,${(n[1] - .78) * 3})`; c.stroke(); } c.restore();
    });
    const [x, y] = proj(o.p), g = c.createLinearGradient(x - 12, y - 67, x + 8, y + 73); c.save(); g.addColorStop(0, 'rgba(255,228,170,.1)'); g.addColorStop(.49, 'rgba(240,166,110,0)'); g.addColorStop(1, 'rgba(27,13,5,.19)'); c.fillStyle = g; c.beginPath(); H.forEach((q) => c.lineTo(...q)); c.closePath(); c.fill();
    if (o.alt > 0) {   // 手前のガラスに映る、明かりの筋
      c.clip(); const g2 = c.createLinearGradient(574, 0, 1096, 0); [[0, 0], [20, .1], [29, .34], [35, .08], [62, .04], [72, .28], [110, .02], [145, 0], [397, 0], [430, .06], [449, .22], [467, .36], [478, .03], [511, .12], [522, 0]].forEach(([a, b]) => g2.addColorStop(a / 522, `rgba(255,195,118,${b})`));
      c.globalAlpha = min(1, o.alt / 115) * .7; c.fillStyle = g2; c.fillRect(574, 100, 522, 421); const s = ki.naturalWidth / 1672; c.globalAlpha = .24 * min(1, o.alt / 168); c.globalCompositeOperation = 'screen'; c.drawImage(ki, 548 * s, 95 * s, 574 * s, 424 * s, 548, 95, 574, 424);
    } c.restore();
  }
  // ---- 器を1つ作る。egaku(t, [左, 右], 前の目, 裏返すか)：t＝0〜1。前の目は、宙に浮いて回っている間に、今の目と入れ替わる ----
  function tsukuru() {
    if (!dekita) return null; const z = e('div', 'ski'), p = e('div', 'skp'), a = ki.cloneNode(), c = e('canvas', 'skc'), b = e('i', 'skb'), x = c.getContext('2d'); if (!x) return null;
    z.setAttribute('aria-hidden', 'true'); a.alt = ''; a.draggable = false; c.width = 632; c.height = 560; p.append(a, c, b); z.append(p);
    // 絵を描けない時は、器の絵だけを隠して先へ進む（出目は右の大きいサイコロと字で分かる）
    z.egaku = (...a) => { try { egaku(...a); } catch (e) { z.style.visibility = 'hidden'; } };
    const egaku = (t, [l, r], mae, ura) => {
      const ms = t * NAGA, [L, M] = mae && ms < 190 ? mae : [l, r]; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 632, 560); x.setTransform(1, 0, 0, 1, -520, -84); x.imageSmoothingQuality = 'high';
      const o = [0, 1].map((i) => { const n = (i === 0) === !ura ? L : M, q = sugata(ms, i); return muku(ura ? kagami(q) : q, erabu(i, n)); }).sort((q, w) => oku(q.p) - oku(w.p)); o.forEach((q) => kage(x, q)); o.forEach((q) => hako(x, q));
    };
    return z;
  }
  return { junbi, tsukuru, NAGA };
})();
