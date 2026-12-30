// アガった後の見せ場。サイコロを振る所と、合計を言う所を、冬をめくる場面と同じ場所に出す（出す場所は1つだけ）。最後の画面では、チップが人から人へ動く。
//   数字は全部、呼ぶ側（app.js）が渡す。ここでは足し算も判定もしない。五等のほかの卓からも、同じ形で呼べる
//   大きさは3つ：0＝ふつう（場面を出さず、合計だけ）、1＝満貫から、2＝三倍満・役満・大きい合計。月は、アガリが大きいほど満ちる
window.YAMA = (() => {
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const nemu = (ms) => new Promise((r) => setTimeout(r, ms)), shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches, koma = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });   // koma＝次の1コマ。画面が裏に回っても止まらない
  const oto = (k, ...a) => { if (!window.OTO_ON || !OTO[k]) return false; OTO[k](...a); return true; };   // 音（oto.js）。古い oto.js と混ざった時は偽
  let ima = null;   // いま出している場面 { z, tobu：押したら進む, machi：振るのを待っている }
  // ---- 月：f＝光っている割合（0〜1）。右から満ちる ----
  const NS = 'http://www.w3.org/2000/svg'; let ban = 0;
  function tsuki(f) {
    const s = document.createElementNS(NS, 'svg'), id = 'ymt' + ++ban, k = f >= 1 ? 'M0 0H100V100H0Z' : `M50 0A50 50 0 0 1 50 100A${Math.abs(1 - 2 * f) * 50} 50 0 0 ${f < .5 ? 0 : 1} 50 0Z`;
    s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'ymt'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<clipPath id="${id}"><path d="${k}"/></clipPath><image href="tsuki_kurai.webp" width="100" height="100"/><image href="tsuki_akarui.webp" width="100" height="100" clip-path="url(#${id})"/>`;
    return s;
  }
  const MICHI = [.2, .28, .5, .74, .9, 1];   // 満貫未満・満貫・跳満・倍満・三倍満・役満から
  //   相手の満貫・跳満は、場面を出さない（10回に9回近くが場面つきになって、特別に見えないため）
  const ookisa = ({ rank, goukei, me }) => (!me && rank < 3 && goukei < 40 ? 0 : rank >= 4 || goukei >= 40 ? 2 : rank >= 1 || goukei >= 15 ? 1 : 0);
  // ---- 場面を出す・しまう ----
  function dasu(s, cls, oku) { const z = E('div', 'yma ' + cls); s.append(z); s.classList.add('ymon'); ima = { z, s }; oku(); return z; }
  function shimau(z) { if (!ima || (z && ima.z !== z)) return; oto('korobiTome'); ima.s.classList.remove('ymon'); ima.z.remove(); ima = null; }
  // 待つ。ctl.iru()＝まだこの画面か、ctl.tobu()＝残りを全部出すと決めた。押すと早く終わる
  async function matsu(c, ms) { const t0 = Date.now(); ima.osi = false; while (c.iru() && !c.tobu() && ima && !ima.osi && Date.now() - t0 < ms) await nemu(20); return c.iru() && !c.tobu() && !!ima; }
  // 「次へ」を押した時。真を返したら、この場面のために使った
  function osu() { if (!ima) return false; const n = Date.now(); if (n < (ima.uke || 0)) return true; ima.uke = n + 350; if (ima.furu) { ima.furu = false; return true; } ima.osi = true; return true; }
  const botan = () => (ima && ima.furu ? ima.furu : '');   // ボタンに出す言葉。空なら元の言葉のまま
  //   出た目と合計が決まった直後は、少しの間だけ受けない（連打でも、目と合計は必ず見える）
  // ---- サイコロ ----
  const ME = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  function sai(n) { const d = E('span', 'yms' + (n === 1 ? ' pin' : '')); d.dataset.n = n; ME[n].forEach((k) => { const p = E('i'); p.style.gridArea = `${Math.ceil(k / 3)} / ${(k - 1) % 3 + 1}`; d.append(p); }); return d; }
  // q：{ wake：[要素]（振れる理由）, rolls：[[目, 目, 枚数]], goukei：合計の枚数, waki：脇の言葉, jibun：自分で振るか }
  async function saikoro(s, q, c) {
    const K = window.SAIKI && SAIKI.tsukuru(), z = dasu(s, 'saiba' + (K ? ' kiba' : ''), c.oku), L = E('div', 'yml'), M = E('div', 'ymm'), R = E('div', 'ymr'), kiroku = E('div', 'ymk'), num = E('b', '', '0'), kai = q.rolls.length;
    L.append(E('b', 'ymh', 'サイコロ'), ...q.wake, kiroku); R.append(num, E('span', '', '枚')); z.append(L, M, R); let t = 0;
    ima.uke = Date.now() + 400; M.classList.add('mada'); let mae = [1, 6];
    const D = K ? E('div', 'ymd') : M, me = (...a) => D.replaceChildren(...a.map(sai)); if (K) { M.append(K); R.prepend(D); K.egaku(0, mae); } me(...mae);
    for (let i = 0; i < kai; i++) {
      const [a, b, v] = q.rolls[i], zoro = a === b;
      if (q.jibun) { ima.furu = i ? 'もう1回 ▶' : '振る ▶'; M.classList.add('osu'); c.kaku(); while (c.iru() && !c.tobu() && ima && ima.furu) await nemu(20); if (!c.iru()) { shimau(z); return false; } if (c.tobu()) break; c.kaku(); }
      else if (!await matsu(c, i ? 250 : 500)) break;
      M.classList.remove('mada', 'osu', 'zoro'); M.classList.add('mawaru');
      const t0 = Date.now(), naga = shizuka() ? 0 : !K ? 620 : c.hayai ? 560 : SAIKI.NAGA, nokori = () => naga - (Date.now() - t0); ima.osi = false; let k = 0; if (naga) oto('korogaru');
      if (K) { while (c.iru() && !c.tobu() && !ima.osi && nokori() > 0) { K.egaku(1 - nokori() / naga, [a, b], mae, i % 2); if (!k && nokori() < naga - 560) { k = 1; oto('korogaru'); } await koma(); } if (c.iru()) K.egaku(1, [a, b], null, i % 2); mae = [a, b]; }
      else while (c.iru() && !c.tobu() && !ima.osi && nokori() > 0) { me(1 + (k * 2 + i) % 6, 1 + (k * 5 + 3) % 6); k++; await nemu(70); }
      if (!c.iru()) { shimau(z); return false; }
      M.classList.remove('mawaru'); me(a, b); M.classList.toggle('zoro', zoro); if (!oto('tomaru', zoro)) c.oto(zoro); t += v; num.textContent = String(t); ima.osi = false; ima.uke = Date.now() + 450; kiroku.append(E('span', zoro ? 'zo' : '', a === 1 && b === 1 ? `ピンゾロ ${v}` : `${a}と${b}で${v}`));
      if (zoro && i < kai - 1) R.dataset.mo = 'もう1回'; else delete R.dataset.mo;
      if (!await matsu(c, i < kai - 1 ? 700 : 1100)) break;
    }
    const iru = c.iru(); shimau(z); c.kaku(); return iru;
  }
  // ---- 合計 ----
  // q：{ na：満貫などの名, rank, v：枚数, side：脇の枚数, kara：だれから, me：自分のアガリか, dai：大きさ }
  async function goukei(s, q, c) {
    const z = dasu(s, `gouba dai${q.dai}` + (q.me ? ' me' : ''), c.oku), M = E('div', 'ymm'), num = E('b', '', '0'), big = E('div', 'ymb');
    ima.uke = Date.now() + 400; big.append(num, E('span', '', '枚'), ...(q.ato ? [E('span', 'ato', q.ato)] : []));
    M.append(E('div', 'ymw', q.kara), big); if (q.side) M.append(E('div', 'ymw', `脇から${q.side}枚`)); z.append(tsuki(MICHI[Math.min(5, q.rank)])); if (q.na) z.append(E('b', 'ymn' + (q.na.length > 3 ? ' naga' : ''), q.na)); z.append(M);
    const naga = shizuka() ? 0 : q.dai > 1 ? 900 : 520, t0 = Date.now(); let p = 0;
    ima.osi = false; while (c.iru() && !c.tobu() && !ima.osi && (p = naga ? Math.min(1, (Date.now() - t0) / naga) : 1) < 1) { num.textContent = String(Math.round(q.v * (1 - (1 - p) ** 3))); await nemu(25); }
    if (!c.iru()) { shimau(z); return false; }
    num.textContent = String(q.v); z.classList.add('kimari'); oto('goukei', q.me); ima.osi = false; ima.uke = Date.now() + 350; await matsu(c, (q.dai > 1 ? 1500 : 800) * (q.me ? 1 : .75));
    const iru = c.iru(); shimau(z); return iru;
  }
  // ---- チップの受け渡し：box＝受け渡しの枠、flows＝[[出す人の札, もらう人の札, 枚数]]、fuda＝[[枚数の字の要素, 数, 出し方]] ----
  //   字は、動いている間だけ数え上げる。画面を閉じても、動きを減らす設定でも、最後の数はいつも正しい
  function chip(box, flows, fuda) {
    const kimeru = () => fuda.forEach(([e, n, f]) => { e.textContent = f(n); }); if (shizuka() || !flows.length) return;
    // 通り道：横の人は顔から、あなたは枚数のすぐ横から。顔の下へ一度降ろして、名前と枚数の字に重ねない。矢印と枚数は、着くまで出さない（.ymugo）
    const B = box.getBoundingClientRect(), Q = (e) => e.getBoundingClientRect(), kao = (e) => e.querySelector('.fc'), mx = (r) => r.left + r.width / 2 - B.left, my = (r) => r.top + r.height / 2 - B.top;
    const ji = (e) => { const g = document.createRange(); g.selectNodeContents(e.querySelector('.v')); return g.getBoundingClientRect(); };   // 枚数の字そのものの幅
    const ten = (e, o) => { const f = kao(e); if (f) return [mx(Q(f)), my(Q(f))]; const r = ji(e), l = mx(Q(kao(o) || o)) < mx(r); return [(l ? r.left - 30 : r.right + 30) - B.left, my(r)]; };
    const shita = (e) => { const f = kao(e); return f ? [mx(Q(f)), Q(f).bottom - B.top + 14] : null; };
    const maisu = (n) => Math.min(14, Math.max(1, Math.round(n <= 6 ? n : 6 + (n - 6) / 5)));
    let owari = 0; box.classList.add('ymugo'); oto('chip', Math.max(...flows.map((f) => maisu(f[2]))), .77, .055);   // 着く時刻：下の 180＋640×0.92
    flows.forEach(([a, b, n]) => { const [x, y] = ten(a, b), [u, w] = ten(b, a), P = [[x, y], shita(a), shita(b), [u, w]].filter(Boolean), k = maisu(n);
      for (let i = 0; i < k; i++) { const c = E('i', 'ymc'), o = 180 + i * 55, yo = ((i * 37) % 9) - 4, ta = ((i * 23) % 7) - 3; c.style.left = x - 9 + 'px'; c.style.top = y - 9 + 'px'; box.append(c);
        const an = c.animate([{ transform: 'translate(0,0) scale(.6)', opacity: 0 }, ...P.slice(1, -1).map(([p, q]) => ({ transform: `translate(${p - x + ta}px,${q - y + yo}px) scale(1)`, opacity: 1 })), { transform: `translate(${u - x + ta}px,${w - y}px) scale(.9)`, opacity: 1, offset: .92 }, { transform: `translate(${u - x}px,${w - y}px) scale(.6)`, opacity: 0 }], { duration: 640, delay: o, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'both' }); an.onfinish = () => c.remove(); setTimeout(() => c.remove(), o + 900); owari = Math.max(owari, o + 640); } });
    const t0 = performance.now(), mae = 420; const f = () => { const p = Math.min(1, Math.max(0, (performance.now() - t0 - mae) / Math.max(1, owari - mae))); const kieta = !box.getClientRects().length; if (p >= 1 || kieta) { if (kieta) oto('chipTome'); kimeru(); box.classList.remove('ymugo'); return; } fuda.forEach(([e, n, g]) => { e.textContent = g(Math.round(n * p)); }); requestAnimationFrame(f); };
    f(); setTimeout(() => { kimeru(); box.classList.remove('ymugo'); }, owari + 200);
  }
  return { sai, tsuki, MICHI, ookisa, saikoro, goukei, chip, osu, botan, shimau, deteru: () => !!ima };
})();
