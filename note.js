// 「ミオのノート」：ミオが自分で調べている事を書いた帳面。1ページ＝1つの問い、古い順。文は notebun.js、見た目は note.css
// 字は1つずつ、ほんの少しだけ傾きと高さを替える。同じページは、いつ開いても同じ字になる（でたらめは、ページと行の名前から作る）
(() => {
  const B = window.NOTE_BUN || [], E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const furu = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; };
  const ATO = /[　、。，．）」』？！ーっゃゅょぁぃぅぇぉッャュョァィゥェォ＝％]/, MAE = /[（「『]/, SU = /[0-9０-９]/, KANA = /[ぁ-んァ-ヶー]/;
  // 1行に折る時に離さない組（句読点・小さい字・数字と助数詞）
  function kumi(t) {
    const r = [];
    for (const c of t) { const m = r[r.length - 1]; if (m && (ATO.test(c) || MAE.test(m[m.length - 1]) || SU.test(m[m.length - 1]))) r[r.length - 1] += c; else r.push(c); }
    return r;
  }
  function kaku(tag, cls, t, tane) {
    const p = E(tag, cls), rnd = furu(tane + t), w = E('span', 'nte'); w.setAttribute('aria-hidden', 'true');
    for (const k of kumi(t)) {
      const u = E('span', 'nku');
      for (const c of k) { const s = E('span', 'nji', c), a = (rnd() - .5) * 3.4, y = (rnd() - .5) * 1.5, z = (KANA.test(c) ? .95 : 1.01) + (rnd() - .5) * .05; if (!/[、。]/.test(c)) s.style.transform = `translateY(${y.toFixed(2)}px) rotate(${a.toFixed(2)}deg) scale(${z.toFixed(3)})`; s.style.opacity = (.86 + rnd() * .14).toFixed(2); u.append(s); }
      w.append(u);
    }
    p.append(E('span', 'nyomi', t), w); return p;
  }
  // 消し線・下線：折れた行ごとに1本
  const GYO = new Set(['一', 'ー', '－', '−', '二', '三']);
  function hiku(p, na) {
    p.querySelectorAll('.nsen').forEach((e) => e.remove());
    const gyo = new Map();
    p.querySelectorAll('.nku').forEach((u) => { const y = u.offsetTop, k = [...gyo.keys()].find((v) => Math.abs(v - y) < 8); if (k === undefined) gyo.set(y, [u]); else gyo.get(k).push(u); });
    const L = [...gyo.values()];
    L.forEach((us, i) => {
      if (na === 'shita' && i !== L.length - 1) return;
      const a = us[0], z = us[us.length - 1], x = a.offsetLeft, w = z.offsetLeft + z.offsetWidth - x, h = a.offsetHeight, s = E('i', 'nsen');
      let v = na;
      if (na === 'kesu') {   // 「一」や「ー」の横棒と重ならない線を選ぶ。線の高さは、行の高さに対する始まりと終わり
        const yoko = []; us.forEach((u) => u.querySelectorAll('.nji').forEach((c) => { if (GYO.has(c.textContent)) yoko.push((u.offsetLeft + c.offsetLeft + c.offsetWidth / 2 - x) / w); }));
        const kyori = ([p0, p1]) => Math.min(1, ...yoko.map((t) => Math.abs(p0 + (p1 - p0) * t - .5)));
        const S = [[.76, .29], [.24, .71], [.71, .62]].map(kyori); v = 'kesu' + (S.indexOf(Math.max(...S)) + 1);
      }
      s.classList.add(v); s.style.cssText = na === 'kesu' ? `left:${x - 3}px;top:${a.offsetTop}px;width:${w + 6}px;height:${h}px` : `left:${x - 2}px;top:${a.offsetTop + h - 6}px;width:${w + 4}px;height:8px`;
      p.append(s);
    });
  }
  // 考えている途中の書きつけ：手牌と、丸で囲んだ待ち、枚数。線は、まっすぐに引かない
  // 手牌は卓と同じ牌の絵（tileEl）。その上に、赤い丸と書きつけを重ねる。幅300の升目で並べ、紙の幅に合わせて伸び縮みする
  function zu(q, tane) {
    const NS = 'http://www.w3.org/2000/svg', r = furu(tane + 'zu'), y = (n) => (r() - .5) * n, T = (k, a, x) => { const e = document.createElementNS(NS, k); for (const i in a) e.setAttribute(i, a[i]); if (x) e.textContent = x; return e; }, f = (n) => n.toFixed(1);
    const b = E('div', 'nzu'), s = T('svg', { viewBox: '0 0 300 66' }), G = 7, W = (300 - G * (q.te.length - 1)) / q.te.join(' ').split(' ').length, H = W * 4 / 3; b.setAttribute('role', 'img');
    b.setAttribute('aria-label', `手牌は、${q.te.map((g) => g.replace(/ /g, '').replace('ポ', '白ポッチ')).join('、')}。待ちは${q.te[q.maru]}、${q.maruji}。${q.kaki}。${q.kime || ''}`); b.style.setProperty('--nw', W / 3);
    const zan = q.rule === 'ザン' && document.documentElement.classList.contains('pai'), pai = (h) => h === 'ポ' ? 99 : (zan && h[0] === '5' ? 3 : 0) + 4 * (h[1] === '筒' ? h[0] - 1 : h[1] === '索' ? +h[0] + 8 : 20 + '東南西北白發中'.indexOf(h));
    if (zan) b.classList.add('nzan');   // ザンの手は、どこから開いてもザンの牌の絵で（5筒・5索は全部赤）
    let x = 0, mx = 0;
    q.te.forEach((g, i) => { g.split(' ').forEach((h) => { const e = tileEl(pai(h), 'nh'); e.setAttribute('aria-hidden', 'true'); e.style.left = f(x / 3) + '%'; b.append(e); if (i === q.maru) mx = x + W / 2; x += W; }); x += G; });
    // 丸は1周と少し。下へ線を引いて、残りの枚数。丸が右の方なら、書きつけは左の空いた所へ
    const migi = mx > 150, k = migi ? 1 : -1, cy = H / 2 + 1, a = W * .74, c = H * .66, P = (u, v) => `${f(mx + u * a)} ${f(cy + v * c)}`;
    s.append(T('path', { class: 'nzm', d: `M${P(-.6, -.72)}C${P(.3, -1.12)} ${P(1.12, -.5)} ${P(1, .12)}C${P(.9, 1.02)} ${P(-.76, 1.14)} ${P(-.97, .2)}C${P(-1.12, -.5)} ${P(-.5, -1.06)} ${P(.36, -.95)}M${P(.28 * k, .92)}Q${P(.36 * k, 1.12)} ${f(mx + (migi ? 16 : -11))} ${f(H + 9)}` }));
    const jx = migi ? mx + 38 : Math.max(24, mx - 22), kx = migi ? 3 : jx + 32, ty = H + 22, ji = (x, y, t, c, o, d) => s.append(T('text', { x: f(x), y: f(y), class: c, 'font-size': o, transform: `rotate(${f(d)} ${f(x)} ${f(y)})` }, t));
    ji(jx, ty - 2, q.maruji, 'nzr', 13.5, y(3)); ji(kx, ty, q.kaki + (q.kime ? ' →' : ''), 'nzk', 13.5, -1.2); if (q.kime) ji(kx + 13.5 * (q.kaki.length - .6) + 17, ty - 4, q.kime, 'nzr l', 15, 0);
    b.append(s); return b;
  }
  const hiduke = (h) => { const [, m, d] = h.split('-'); return `${+m}月${+d}日`; };
  let ura = [], ima = 0, box = null, ugoki = 0, kai = 0;   // ima＝0 は「もくじ」、1から先が各ページ。kai＝何度めに開いたか（閉じる前にめくり始めた紙が、開き直した後に効かないように）
  function hidari(p) {
    const f = document.createDocumentFragment(), h = E('div', 'nhi'); const n = E('span', 'nna2'); n.append(kaku('span', '', hiduke(p.hi), p.id), kaku('span', '', `${p.rule}・${p.bunya}`, p.id)); h.append(n); if (p.shirushi) h.append(kaku('span', 'nin', p.shirushi, p.id));
    f.append(h, kaku('h2', 'ntoi', p.toi, p.id), kaku('p', '', p.kininatta, p.id));
    const m = E('div', 'nmae'); m.append(kaku('b', 'nna', '前は', p.id));
    if (p.mae_nokosu) m.append(kaku('p', '', p.mae_nokosu, p.id));
    (p.mae_kesu || []).forEach((t) => m.append(kaku('del', 'nkesu', t, p.id)));
    f.append(m); const s = E('div', 'nshi'); s.append(kaku('b', 'nna', '調べた', p.id), kaku('p', '', p.shirabeta, p.id)); f.append(s); if (p.zu && p.zu.hidari) f.append(zu({ ...p.zu, rule: p.rule }, p.id)); return f;
  }
  function migi(p) {
    const f = document.createDocumentFragment();
    p.kakinaoshi.forEach((t, i) => f.append(kaku('p', i ? 'nao' : 'nao ichi', t, p.id)));
    if (p.yohaku) f.append(kaku('p', 'nyo', p.yohaku, p.id));
    if (p.zu && !p.zu.hidari) f.append(zu({ ...p.zu, rule: p.rule }, p.id));
    const m = E('div', 'nmada'); m.append(kaku('p', '', `宿題　${p.mada}`, p.id)); f.append(m);
    if (p.ato) { const a = E('div', 'nato'); a.append(kaku('b', 'nna', hiduke(p.ato.hi), p.id), kaku('p', '', p.ato.bun, p.id)); f.append(a); }
    return f;
  }
  function mokuji(i0, i1) {
    const f = document.createDocumentFragment(); if (!i0) f.append(kaku('h2', 'ntoi', 'ミオのノート', 'moku'));
    B.slice(i0, i1).forEach((p, k) => { const b = E('button', 'nmo'); b.type = 'button'; b.append(kaku('span', 'nna', `${hiduke(p.hi)}　${p.rule}`, p.id + 'm'), kaku('strong', '', p.toi, p.id + 'm')); b.addEventListener('click', () => mekuru(i0 + k + 1)); f.append(b); });
    return f;
  }
  function egaku() {
    if (!box) return;   // めくる途中で閉じた時
    const [l, r] = box.querySelectorAll('.nmen'), h = Math.ceil(B.length / 2), p = B[ima - 1];
    l.replaceChildren(p ? hidari(p) : mokuji(0, h)); r.replaceChildren(p ? migi(p) : mokuji(h, B.length)); box.querySelector('.nmi').scrollTop = 0; l.scrollTop = r.scrollTop = 0;
    box.querySelector('.nmaeh').disabled = ima <= 0; box.querySelector('.ntsugi').disabled = ima >= B.length; box.querySelector('.nshio').disabled = !ima;
    box.querySelector('.nmi').setAttribute('aria-label', p ? `${ima}ページめ、全${B.length}ページ` : 'もくじ'); sen();
  }
  const sen = () => { if (!box) return; box.querySelectorAll('.nkesu').forEach((e) => hiku(e, 'kesu')); box.querySelectorAll('.ichi').forEach((e) => hiku(e, 'shita')); };
  // めくる。紙が1枚、綴じ目を軸に回る間に、中身を入れ替える
  function mekuru(n) {
    if (n < 0 || n > B.length || n === ima || ugoki) return;
    const mae = n < ima, k = box.querySelector('.nmekuri'); ima = n;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { egaku(); return; }
    ugoki = 1; k.className = 'nmekuri ' + (mae ? 'mae' : 'tsugi'); const n0 = kai, mada = (f) => () => { if (n0 === kai) f(); }; setTimeout(mada(egaku), 170); setTimeout(mada(() => { k.className = 'nmekuri'; ugoki = 0; }), 360);
  }
  // 閉じた直後の 0.6 秒は、後ろの画面が押されないように、見えない覆いで受ける。押されている間は数え直す（続けて何回押しても、来た所で止まる）
  function tojiru() {
    if (!box) return; ura.forEach((e) => { e.inert = false; }); ura = []; box.remove(); box = null; ugoki = 0; kai++; removeEventListener('resize', sen); removeEventListener('keydown', kagi, true);
    const o = E('div', 'nooi'); let t = 0; const machi = () => { clearTimeout(t); t = setTimeout(() => o.remove(), 600); }; o.addEventListener('pointerdown', machi); document.body.append(o); machi();
  }
  const kagi = (e) => { const f = { Escape: tojiru, ArrowRight: () => mekuru(ima + 1), ArrowLeft: () => mekuru(ima - 1) }[e.key]; if (f) { e.preventDefault(); e.stopPropagation(); f(); } };   // 後ろの画面には渡さない
  // rule（例：'ザン'）を渡すと、そのルールのいちばん新しいページから開く
  // kara＝来た所の名（受付・習う・教本）。閉じる釦の字に使う。閉じれば、下にある元の画面がそのまま出る。渡さない時は、受付が見えていれば受付、ほかは習う
  function hiraku(rule, kara) {
    if (box || !B.length) return;
    const on = (id) => { const e = document.getElementById(id); return !!e && e.classList.contains('on'); }, he = (kara || (on('lobby') && !on('mio') ? (document.querySelector('#lobby .mioseki') ? 'ミオの席' : document.querySelector('#lobby .machi') ? '待ち席' : '受付') : document.getElementById('mioshita') ? '教本' : '五等の入口')) + 'へ', moto = document.activeElement;
    box = E('div', 'mionote'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'ミオのノート');
    const bt = (c, na, fn) => { const b = E('button', c); b.type = 'button'; b.setAttribute('aria-label', na); b.addEventListener('click', fn); return b; };
    const mi = E('div', 'nmi'), hon = E('div', 'nbook'), sh = bt('nshio', 'もくじを開く', () => mekuru(0));
    hon.append(E('div', 'nmen hida'), E('div', 'nmen migi'), sh, E('div', 'nmekuri')); mi.append(hon);
    const m = bt('nclose', he + '戻る', () => { tojiru(); if (moto && moto.isConnected && moto !== document.body) moto.focus({ preventScroll: true }); }); m.append(...he.split('').map((t) => E('span', '', t)));
    box.append(m, mi, bt('nmaeh', '前のページ', () => mekuru(ima - 1)), bt('ntsugi', '次のページ', () => mekuru(ima + 1)));
    let x0 = null, y0 = 0; mi.addEventListener('touchstart', (e) => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    mi.addEventListener('touchend', (e) => { if (x0 === null) return; let d = e.changedTouches[0].clientX - x0, v = e.changedTouches[0].clientY - y0; x0 = null; const c = document.documentElement.classList; if (c.contains('rot')) [d, v] = c.contains('rotR') ? [v, -d] : [-v, d];  if (Math.abs(d) > 46 && Math.abs(d) > 1.8 * Math.abs(v)) mekuru(ima + (d < 0 ? 1 : -1)); }, { passive: true });
    ura = [...document.body.children].filter((e) => !e.inert); ura.forEach((e) => { e.inert = true; }); document.body.append(box); ima = 1 + B.map((p) => p.rule).lastIndexOf(rule) || B.length; addEventListener('resize', sen); addEventListener('keydown', kagi, true); box.classList.add('matsu');
    // 書体が届いてから見せる。届かない時も3秒で開く
    const ok = () => { if (box && box.classList.contains('matsu')) { box.classList.remove('matsu'); egaku(); } };
    Promise.race([document.fonts ? document.fonts.load('17px "Mio Klee"', 'ミオのノート') : 0, new Promise((r) => setTimeout(r, 3000))]).then(ok, ok);
  }
  window.NOTE = { hiraku, tojiru, kazu: B.length, hi: B.length ? hiduke(B[B.length - 1].hi) : '' };
})();
