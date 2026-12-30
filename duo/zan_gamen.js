
const zanGamen = (() => {
  const E = (cls, text, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); return e; };
  const ten = (n) => Math.abs(n).toLocaleString('en-US');
  const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + ten(n);
  const iro = (n) => (n > 0 ? 'pl' : n < 0 ? 'mi' : 'ze');
  const relOf = (v, i) => (i - v.jibun + 3) % 3;
  function kao(v, i, mood) { const r = relOf(v, i), f = E('fc'); if (!r) { f.classList.add('no'); f.textContent = '自'; return f; } f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, mood); return f; }
  let deta = 0;
  function btn(t, fn, main) { const b = E('zbtn' + (main ? ' main' : ''), t, 'button'); b.type = 'button'; b.addEventListener('click', (e) => { const z = b.closest('.zg'); if (!z || z.dataset.osu || performance.now() - deta < 400) return; if ((main || b.dataset.id === 'yameru') && window.ZYAMA && ZYAMA.osu(z)) return; z.dataset.osu = '1'; if (main && typeof renStart === 'function') renStart(e); if (fn) fn(); }); return b; }
  const jun = (v, t) => [0, 1, 2].sort((a, b) => t[b] - t[a] || (v.kiya === undefined ? a - b : (a - v.kiya + 3) % 3 - (b - v.kiya + 3) % 3));
  function fit(z) {
    const T = z.clientHeight > z.clientWidth; z.classList.toggle('tate', T);
    const over = () => z.scrollHeight > z.clientHeight || (T && z.lastElementChild.getBoundingClientRect().bottom > z.getBoundingClientRect().bottom - parseFloat(getComputedStyle(z).paddingBottom) + 1) || z.scrollWidth > z.clientWidth + 1 || [...z.querySelectorAll('.hako, .s, .jr, .yk li, .ztop, .dor, .m, .su, .pt, .ut, .tp, .cp' + (T ? ', .ashi, .n, .p, .na' : ''))].some((e) => e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth + 1);
    const h = z.querySelector('.hai');
    for (let k = T ? 1.32 : 1.12; k >= .72; k -= .04) {
      z.style.setProperty('--k', k.toFixed(2));
      if (h) { const n = +h.dataset.n, g = +h.dataset.g; h.style.setProperty('--hw', Math.min(44 * k, (h.clientWidth - 18 - n - g * 9) / n).toFixed(2) + 'px'); ['--rsw', '--sw'].forEach((x) => h.style.setProperty(x, h.style.getPropertyValue('--hw'))); }
      if (!over()) return k;
    }
    return 0;
  }
  function top(v, w, shu, sub) {
    const t = E('ztop'); if (w !== null) { if (relOf(v, w)) t.append(kao(v, w, 'good')); t.append(E('na', v.seki[w])); }
    t.append(E('shu', shu)); if (sub) t.append(E('sub', sub)); t.append(E('ba', v.name + (v.honba ? ` ${v.honba}本場` : ''))); return t;
  }
  function seki(v, ryu) {
    const o = E('sk'), j = jun(v, v.ato);
    [0, 1, 2].map((d) => (v.jibun + d) % 3).forEach((i) => {
      const s = E('s' + (v.ugoki[i] > 0 ? ' up' : '')), n = E('n'), m = E('m');
      if (ryu) n.append(kao(v, i));
      n.append(E('j', `${j.indexOf(i) + 1}着`), E('', v.seki[i])); if (v.oya === i) n.append(E('oy', '親'));
      s.append(n);
      if (ryu && v.shurui === '流局') { const p = E('tp' + (v.tenpai[i] ? ' on' : '')), mc = v.machi && v.machi[i]; p.append(E('', v.tenpai[i] ? '聴牌' : 'ノーテン', 'b')); if (v.tenpai[i] && v.te && v.te[i]) { const h = E('te', undefined, 'span'); v.te[i].hand.slice().sort((a, b) => a - b).forEach((t) => h.append(tileEl(t, ''))); v.te[i].melds.forEach((d) => h.append(meldEl(d, 'rs', i))); p.append(h); } if (v.tenpai[i] && mc && mc.length) { const c = E('mc', undefined, 'span'); c.append(E('', '待ち', 'i'), ...mc.slice(0, 6).map((k) => tileEl(k * 4, ''))); p.append(c); } s.append(p); }
      s.append(E('p', (v.ato[i] < 0 ? '−' : '') + ten(v.ato[i])));
      m.append(E(iro(v.ugoki[i]), sgn(v.ugoki[i]))); if (v.chip[i]) m.append(E(iro(v.chip[i]), `${sgn(v.chip[i])}枚`)); s.append(m); o.append(s);
    }); return o;
  }
  function tehai(w) {
    const h = E('hai'); let n = 0, g = 0; const put = (e, k) => { h.append(e); n += k; };
    w.hand.slice().sort((a, b) => a - b).forEach((t) => put(tileEl(t, ''), 1));
    const a = E('grp', undefined, 'span'); a.append(tileEl(w.hai, '')); put(a, 1); g++;
    (w.melds || []).forEach((m) => { put(meldEl(m, 'rs', w.seki), m.type === 2 ? 4 : m.type === 1 ? 4.34 : 3.34); g++; });
    h.dataset.n = n; h.dataset.g = g; return h;
  }
  function yaku(w) {
    const y = E('yk hako'), hd = E('hd'), ul = E('', undefined, 'ul'), d = w.dora, L = w.yaku.map((q) => [q.name, q.han, '']);
    if (!w.yakuman) [['ドラ', d.omote], ['赤', d.aka], ['金', d.kin], ['青', d.ao], ['ウサギ', d.hana], ['裏ドラ', d.ura]].forEach(([n, k]) => { if (k) L.push([n, k, 'd']); });
    hd.append(E('cap', '役'), E('hr', w.yakuman ? (w.yakuman > 1 ? `役満×${w.yakuman}` : '役満') : `${w.han}翻${w.rank ? ' ' + (w.han >= 13 ? '数え役満' : w.rank) : ''}`));
    L.forEach(([n, k, c]) => { const li = E(c, undefined, 'li'); li.append(E('', n, 'span')); if (k) li.append(E('', k, 'b'), E('', '翻', 'i')); ul.append(li); });
    if (L.length > 8) ul.classList.add('mitsu'); y.append(hd, ul); return y;
  }
  const TSUMO = { oya: { 2000: 1000, 3000: 2000, 6000: 3000, 12000: 6000, 18000: 9000, 24000: 12000, 36000: 18000, 48000: 24000 }, ko: { 1000: [1000, 1000], 2000: [1000, 1000], 4000: [1000, 3000], 8000: [3000, 5000], 12000: [4000, 8000], 16000: [6000, 10000], 24000: [8000, 16000], 32000: [12000, 20000] } };
  function uke(v, w) {
    const bai = Math.max(1, w.yakuman), hon = v.honba * (w.tsumo ? 2000 : 1000), oya = v.oya === w.seki, q0 = w.tsumo ? TSUMO[oya ? 'oya' : 'ko'][w.ten / bai] : null, q = !q0 ? null : oya ? q0 * bai : q0.map((n) => n * bai);
    const daten = !q ? w.ten : oya ? q * 2 : q[0] + q[1], ji = !q ? ten(w.ten) : oya ? ten(q) + 'オール' : q[0] === q[1] ? ten(q[0]) + 'オール' : `${ten(q[0])}・${ten(q[1])}`;
    return { hon, daten, ji, kei: daten + hon + w.kyotaku };
  }
  function tensu(v, w, last) {
    const t = E('tn hako'), big = E('big'), uc = E('uc'), cp = E('cp'), li = E('li'), u = uke(v, w), hon = u.hon;
    big.append(E('cap', '点'), E('num', '+' + ten(u.kei)), E('u', '点'));
    uc.append(E('nw', `打点 ${u.ji}`)); if (hon) uc.append(E('nw', `本場 ${ten(hon)}`)); if (w.sekinin >= 0) uc.append(E('nw', w.tsumo ? `責任払い：${v.seki[w.sekinin]}が全部` : w.sekinin === w.from ? '責任払い' : `責任払い：${v.seki[w.sekinin]}と半分ずつ`)); if (w.kyotaku) uc.append(E('nw', `供託 ${ten(w.kyotaku)}${w.riichi ? '（うち自分1,000）' : ''}`));
    const c = v.chip[w.seki]; cp.append(E('cap', '祝儀'));
    v.chipUchi[w.seki].forEach((q) => li.append(E('nw', `${w.nagashi && q.name === '色の牌' ? '抜いた牌' : q.name}${q.name === '色の牌' && w.iro.length && v.wins.length < 2 ? `（${w.iro.map((x) => x[0] + x[1]).join('・')}）` : ''} ${sgn(q.n)}`))); if (!li.childElementCount) li.append(E('ze', 'なし'));
    cp.append(li); if (c) cp.append(E('go ' + iro(c), `${sgn(c)}枚`)); const a = E(''); a.append(big, uc); t.append(a, cp); return t;
  }
  const SAKI = { lobby: 0, yameru: 1, tsuzuku: 2, tsugi: 3, owaru: 4 };
  function botan(bs, act) { (act || []).filter((a) => !UE.includes(a.id)).sort((a, b) => SAKI[a.id] - SAKI[b.id]).forEach((a) => { const b = btn(a.text, a.go, a.id === 'owaru' || (!act.some((q) => q.id === 'owaru') && (a.id === 'tsugi' || a.id === 'tsuzuku'))); b.dataset.id = a.id; bs.append(b); }); }
  const UE = ['furikaeri', 'last', 'taku'];
  function taku(z, act) { UE.forEach((id) => { const a = (act || []).find((q) => q.id === id); if (!a) return; const b = btn(a.text, a.go); b.classList.add('ko'); if (a.on) b.classList.add('on'); b.dataset.id = id; z.querySelector('.ztop').append(b); }); }
  // 流し役満の点の札に渡す中身。手牌と役が無いだけで、ほかは役満のツモと同じ
  const nagare = (v) => (v.nagashi >= 0 && v.nagare ? { seki: v.nagashi, tsumo: true, from: -1, han: 0, rank: '', yakuman: 1, iro: [], sekinin: -1, nagashi: true, ...v.nagare } : null);
  function zanResult(hako, v, act, page) {
    page = page || 0; const z = E('zg'), w = v.wins[page], nw = nagare(v), ato = page + 1 < v.wins.length, bs = E('zbtns btn');
    if (ato) bs.append(btn('次の和了へ', () => zanResult(hako, v, act, page + 1), true)); else botan(bs, act);
    if (w) {
      z.classList.add('kyo'); const from = w.from >= 0 ? `${v.seki[w.from]}から` : '', dr = E('dor'), g = (n, ts) => { if (!ts || !ts.length) return; const q = E('g', undefined, 'span'); q.append(E('', n, 'b'), ...ts.map((t) => tileEl(t, ''))); dr.append(q); };
      g('ドラ表示', v.dora); if (w.riichi) g('裏ドラ表示', v.ura); g('ウサギ', w.hana);
      if (w.pocchi && w.pocchiKind >= 0) { const q = E('g', undefined, 'span'); q.append(E('', (w.hai === 98 ? '緑ぽっちを' : '白ぽっちを'), 'b'), tileEl(w.pocchiKind * 4, ''), E('', 'として', 'span')); dr.append(q); }
      z.append(top(v, w.seki, w.tsumo ? 'ツモ' : 'ロン', [from, v.tez >= 0 ? `手詰まり放銃：${v.seki[v.tez]}へも役満払い` : '', v.wins.length > 1 ? `${page + 1}人め／${v.wins.length}人` : ''].filter(Boolean).join('　')), w.hand ? tehai(w) : E('hai'), dr, yaku(w), tensu(v, w, !ato));
    } else {
      z.classList.add('ryu'); const te = v.shurui === '手詰まり', na = v.nagashi >= 0;
      if (!na && !te && v.te) z.classList.add('retsu');
      if (na) { z.classList.add('nag'); z.append(top(v, v.nagashi, '流し役満', '捨て牌が全部、一九字牌'), tensu(v, nw, true)); }   // 役満のツモと同じ精算なので、点の札も同じ物を出す
      else z.append(top(v, null, te ? '手詰まり放銃' : '流局', te ? `${v.seki[v.houju]}が${v.seki[v.tez]}へ役満払い` : ''));
    }
    if (w) { const a = E('ashi'); a.append(seki(v), bs); z.append(a); } else z.append(seki(v, true), bs); taku(z, act); if (window.ZYAMA) ZYAMA.tsukuru(z, v, w || nw); hako.replaceChildren(z); fit(z); deta = performance.now(); if (window.ZYAMA) ZYAMA.kyoku(z, v, w || nw, page, !ato); if (!ato && typeof zanMise === 'function') zanMise(); return z;
  }
  function zanOwari(hako, v, act) {
    const z = E('zg han'), t = E('ztop'), J = E('jun'), bs = E('zbtns btn');
    t.append(E('shu', '半荘終了'), E('sub', (v.hi ? v.hi + '　' : '') + ({ 飛び: '飛びで終わり', やめ: '親が和了・聴牌でやめ' }[v.riyu] || v.riyu + 'まで')), E('ba', `全${v.kyoku.length}局`));
    v.juni.forEach((i, r) => {
      const e = E(`jr i${r + 1}` + (relOf(v, i) ? '' : ' me')), c = E('c', r + 1), p = E('pt', ten(v.ten[i])), u = E('ut'), s = E('su ' + iro(v.shushi[i]), sgn(v.shushi[i]));
      c.append(E('', '着', 'small')); p.append(E('', '点', 'small')); if (v.tenMae && v.tenMae[i] !== v.ten[i]) p.append(E('mae', `精算前 ${v.tenMae[i] < 0 ? '−' : ''}${ten(v.tenMae[i])}`)); 
      u.append(E('', '点と着順', 'span'), E(iro(v.score[i]), sgn(v.score[i]), 'b'), E('', `祝儀 ${sgn(v.chip[i])}枚`, 'span'), E(iro(v.chip[i]), sgn(v.chip[i] * v.mai), 'b'));
      e.append(c, kao(v, i, r === 0 ? 'good' : r === 2 ? 'sad' : undefined), E('na', v.seki[i]), p, u, s); J.append(e);
    });
    botan(bs, act);
    z.append(t, J, bs); taku(z, act); if (window.ZYAMA) ZYAMA.tsukuruHan(z, v); hako.replaceChildren(z); fit(z); deta = performance.now(); if (window.ZYAMA) ZYAMA.han(z, v); return z;
  }
  return { zanResult, zanOwari, uke };
})();
window.zanResult = zanGamen.zanResult; window.zanOwari = zanGamen.zanOwari;
