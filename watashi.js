// 五等の「受け渡し」の段：和了で誰から誰へ何枚渡すかを、1・5・10・50 のチップで見せる
//   枚数は呼ぶ側（app.js の wataMeisai）が、払う人ごとの明細から渡す。ここでは額面に分けるだけ
//   受け渡しの枠（.rflow）に chips（{ a, b, n }＝出す人の札・もらう人の札・枚数）が付いている時だけ働く。付いていなければ、前からの動き（yamaba.js）のまま
window.WATASHI = (() => {
  const GAKU = [50, 10, 5, 1], moto = YAMA.chip, shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wakeru = (n) => GAKU.map((g) => { const k = Math.floor(n / g); n -= k * g; return [g, k]; }).filter((x) => x[1]);
  const E = (c, x) => { const e = document.createElement('i'); e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const R = (e, B) => { const r = e.getBoundingClientRect(); return { l: r.left - B.left, t: r.top - B.top, r: r.right - B.left, b: r.bottom - B.top }; };
  const ji = (e, B) => { const g = document.createRange(); g.selectNodeContents(e); return R(g, B); };   // 字そのものの幅
  const kasa = (p, q, m) => p.l < q.r + m && q.l < p.r + m && p.t < q.b + m && q.t < p.b + m;
  // 線（s→t）が四角に掛かるか
  const sen = ([x, y], [u, v], q, m) => { for (let i = 0; i <= 40; i++) { const a = x + (u - x) * i / 40, b = y + (v - y) * i / 40; if (a > q.l - m && a < q.r + m && b > q.t - m && b < q.b + m) return true; } return false; };
  // 渡した枚数のチップを、矢印の枚数の近くの空いている所へ置く。どこにも空きが無ければ置かない（枚数の字は、いつも矢印に付いている）
  function oku(box) {
    box.querySelectorAll('.wtc').forEach((e) => e.remove()); const na = [...box.querySelectorAll('.obyn')]; if (!box.offsetWidth || !box.chips || na.length !== box.chips.length) return;
    const B = box.getBoundingClientRect(), W = B.width, H = B.height, path = [...box.querySelectorAll('.obya path')].map((p) => { const L = p.getTotalLength(), m = /^M([-\d.e]+) ([-\d.e]+)L([-\d.e]+) ([-\d.e]+)/.exec(p.getAttribute('d')); return L && m ? [[+m[1], +m[2]], [+m[3], +m[4]]] : null; }).filter(Boolean);
    const hito = [...box.querySelectorAll('.rfc')].flatMap((c) => [...(c.querySelector('.fc') ? [R(c.querySelector('.fc'), B)] : []), ji(c.querySelector('.nm'), B), ji(c.querySelector('.v'), B)]), yw = H < 120 ? 3 : 5;
    // 狭い縦の画面で、左右の人の間に枚数の字が入らない時は、字を顔の下へ降ろす
    na.forEach((e) => { const q = R(e, B), a = hito.filter((s) => kasa(q, s, 0)); if (a.length) e.style.top = Math.max(...a.map((s) => s.b)) + 3 + (q.b - q.t) / 2 + 'px'; });
    const saku = [...na.map((e) => R(e, B)), ...hito], naka = na.map((e) => { const q = R(e, B); return [(q.l + q.r) / 2, (q.t + q.b) / 2]; });
    box.chips.forEach(({ n }, i) => {
      const e = E('wtc' + (H >= 150 ? ' dai' : '')); e.setAttribute('aria-hidden', 'true'); wakeru(n).forEach(([g, k]) => { const u = E('wtg'); u.append(E('wt1 g' + g)); if (k > 1) u.append(E('wtk', '×' + k)); e.append(u); }); box.append(e);
      let at; for (const futa of [false, true]) {   // 1列で入らなければ、2つずつの2段にする
      e.classList.toggle('futa', futa); const w = e.offsetWidth, h = e.offsetHeight, q = R(na[i], B), cx = (q.l + q.r) / 2, soto = cx < W / 2 - 1 ? -1 : 1, K = [];
      for (const s of [soto, 0, -soto]) for (const d of [.5, .7, .9, 1.1]) for (const t of [q.b + yw, q.t - yw - h, (q.t + q.b - h) / 2]) K.push([cx + s * d * w - w / 2 + (s ? s * (q.r - q.l) / 4 : 0), t]);
      const kao2 = hito.filter((r) => r.t < q.b && r.b > q.t).map((r) => r.b); if (kao2.length) for (const d of [0, -.3, .3]) K.push([cx + d * w - w / 2, Math.max(...kao2) + 4]);   // 横の矢印：顔と枚数の字の下
      K.push([q.r + 6, (q.t + q.b - h) / 2], [q.l - 6 - w, (q.t + q.b - h) / 2], [q.r + 6, q.b - 4], [q.l - 6 - w, q.b - 4]);
      at = K.map(([l, t]) => ({ l, t, r: l + w, b: t + h })).filter((p) => p.l >= 4 && p.t >= 2 && p.r <= W - 4 && p.b <= H - 2 && !saku.some((s) => kasa(p, s, 2)) && !path.some(([a, b]) => sen(a, b, p, 3)) && naka.every(([x, y], j) => j === i || Math.hypot(x - (p.l + p.r) / 2, y - (p.t + p.b) / 2) > Math.hypot(naka[i][0] - (p.l + p.r) / 2, naka[i][1] - (p.t + p.b) / 2)))   // ほかの矢印の枚数に近い所は、どちらのチップか迷うので使わない
       
        .sort((a, b) => Math.hypot((a.l + a.r) / 2 - cx, (a.t + a.b) / 2 - (q.t + q.b) / 2) - Math.hypot((b.l + b.r) / 2 - cx, (b.t + b.b) / 2 - (q.t + q.b) / 2))[0];
      if (at) break; }
      if (!at) { e.remove(); return; } e.style.left = at.l + 'px'; e.style.top = at.t + 'px'; saku.push(at);
    });
  }
  // 渡す：大きい額面から順に、出す人の顔から、もらう人へ。道すじ・時間・音は前からのチップと同じ
  function chip(box, flows, fuda) {
    if (!box.chips) { moto(box, flows, fuda); return; }
    const kimeru = () => fuda.forEach(([e, n, f]) => { e.textContent = f(n); }); if (shizuka() || !flows.length) return;
    const B = box.getBoundingClientRect(), C = (r) => [(r.l + r.r) / 2, (r.t + r.b) / 2], kao = (e) => e.querySelector('.fc'), hashi = (e, o) => { const f = kao(e); if (f) return C(R(f, B)); const r = ji(e.querySelector('.v'), B), l = C(R(kao(o) || o, B))[0] < C(r)[0]; return [l ? r.l - 30 : r.r + 30, C(r)[1]]; };
    const shita = (e) => { const f = kao(e); if (!f) return null; const r = R(f, B); return [C(r)[0], r.b + 14]; }, tama = (n) => wakeru(n).flatMap(([g, k]) => Array(Math.min(k, 6)).fill(g));   // 同じ額面が7個より多い時は、飛ばすのは6個まで（枚数の字と「×」は本当の数）
    const S = flows.map(([a, b, n]) => [hashi(a, b), shita(a), shita(b), hashi(b, a), tama(n)]); let owari = 0; box.classList.add('ymugo'); if (window.OTO_ON && OTO.chip) OTO.chip(Math.max(...S.map((s) => s[4].length)), .77, .07);
    S.forEach(([p, s1, s2, q, T]) => T.forEach((g, i) => {
      const c = E('ymc wt1 g' + g), o = 180 + i * 70, yo = i * 37 % 9 - 4, ta = i * 23 % 7 - 3, [x, y] = p; c.style.left = x - 11 + 'px'; c.style.top = y - 11 + 'px'; box.append(c);
      const an = c.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, ...[s1, s2].filter(Boolean).map(([u, v]) => ({ transform: `translate(${u - x + ta}px,${v - y + yo}px) scale(1)`, opacity: 1 })), { transform: `translate(${q[0] - x + ta}px,${q[1] - y}px) scale(.9)`, opacity: 1, offset: .92 }, { transform: `translate(${q[0] - x}px,${q[1] - y}px) scale(.6)`, opacity: 0 }], { duration: 640, delay: o, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'both' });
      an.onfinish = () => c.remove(); setTimeout(() => c.remove(), o + 900); owari = Math.max(owari, o + 640);
    }));
    const t0 = performance.now(), mae = 420, f = () => { const p = Math.min(1, Math.max(0, (performance.now() - t0 - mae) / Math.max(1, owari - mae))), kieta = !box.getClientRects().length; if (p >= 1 || kieta) { if (kieta && window.OTO_ON && OTO.chipTome) OTO.chipTome(); kimeru(); box.classList.remove('ymugo'); return; } fuda.forEach(([e, n, g]) => { e.textContent = g(Math.round(n * p)); }); requestAnimationFrame(f); };
    f(); setTimeout(() => { kimeru(); box.classList.remove('ymugo'); }, owari + 200);
  }
  YAMA.chip = chip;
  // 矢印は、画面の大きさが替わるたびに引き直される（obi.js）。引き直されたら、チップも置き直す
  function miru(box) { let k = ''; new MutationObserver(() => { const s = [...box.querySelectorAll('.obyn')].map((e) => e.style.left + e.style.top + e.textContent).join() + box.offsetWidth + '/' + box.offsetHeight; if (s !== k) { k = s; oku(box); } }).observe(box, { childList: true }); }
  // 足元：ふだんは hoka（矢印の外で動いた分）の1行。uchi（和了した人の内訳）があれば「内訳」を押して入れ替える
  function ashi(hoka, uchi) {
    const N = (t, c, x) => { const e = document.createElement(t); e.className = c; if (x) e.textContent = x; return e; }, e = N('div', 'rfashi'), h = N('div', 'rfhoka'), u = N('div', 'rfuchi'); hoka.forEach((t) => h.append(N('span', 'nw', t))); u.append(...uchi); e.append(h);
    if (uchi.length) { const b = N('button', 'rfbtn', '内訳'); b.type = 'button'; b.setAttribute('aria-expanded', 'false'); u.hidden = true; b.addEventListener('click', (ev) => { ev.stopPropagation(); const a = u.hidden; u.hidden = !a; h.hidden = a; b.textContent = a ? '戻す' : '内訳'; b.setAttribute('aria-expanded', String(a)); }); e.append(u, b); }
    return e;
  }
  return { wakeru, miru, oku, ashi };
})();
