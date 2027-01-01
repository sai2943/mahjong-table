
const zanGamen = (() => {
  const E = (cls, text, tag) => { const e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = String(text); return e; };
  const ten = (n) => Math.abs(n).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2');
  const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + ten(n);
  const iro = (n) => (n > 0 ? 'pl' : n < 0 ? 'mi' : 'ze');
  const relOf = (v, i) => (i - v.jibun + 3) % 3;
  function kao(v, i, mood) { const r = relOf(v, i), f = E('fc'); if (!r) { f.classList.add('no'); f.textContent = '自'; return f; } f.style.setProperty('--c', CHARS[r].color); f.innerHTML = charaSvg(r, true, mood); return f; }
  let deta = 0, sawari = [0, 0];   // sawari＝画面に触れた時刻（1つ前と、今）
  addEventListener('pointerdown', () => { sawari = [sawari[1], performance.now()]; }, { capture: true, passive: true });
  const eraberu = () => performance.now() - Math.max(deta, sawari[0]) > 700;   // 画面が出てからも、1つ前に触れてからも、0.7秒たったか
  function btn(t, fn, main) { const b = E('zbtn' + (main ? ' main' : ''), t, 'button'); b.type = 'button'; b.addEventListener('click', (e) => { const z = b.closest('.zg'); if (!z || z.dataset.osu || performance.now() - deta < 400) return; if (b.closest('.erabu') && !eraberu()) return; if ((main || b.dataset.id === 'yameru') && window.ZYAMA && ZYAMA.osu(z)) return; z.dataset.osu = '1'; if (window.AKOE && z.classList.contains('kyo')) AKOE.tome(); if (main && typeof renStart === 'function') renStart(e); if (fn) fn(); }); return b; }
  addEventListener('resize', () => requestAnimationFrame(() => { const z = document.querySelector('.zg'); if (z && z.isConnected && z.clientWidth) fit(z); }));   // 向きや大きさが替わったら、字の大きさを合わせ直す
  const jun = (v, t) => [0, 1, 2].sort((a, b) => t[b] - t[a] || (v.kiya === undefined ? a - b : (a - v.kiya + 3) % 3 - (b - v.kiya + 3) % 3));
  // 申告の画面：上の3段（帯・手牌・ドラ）は画面の高さから決め、役と申告は、残った欄に入る一番大きい字にする
  const takasa = (z) => { const c = getComputedStyle(z); return Math.max(.7, Math.min(1.2, (z.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / 350)); };
  // 名前と申告の字が立ち絵の顔に掛かる時は、絵を右へ寄せ、足りなければ少し小さくする。顔の場所は、どの人の絵もほぼ同じ（幅の33〜63%、高さの15〜35%）
  function yokeru(z, s, y, x0, y1) {
    const g = s.querySelector('svg'), m = z.querySelector('.mei'), sin = z.querySelector('.sin'), Z = parseFloat(s.style.getPropertyValue('--zh')), L = [];
    s.style.right = g.style.right = ''; m.style.width = 'max-content'; const mw = m.offsetWidth; m.style.width = '';
    const gyo = (e, w, f) => L.push([x0 + e.offsetLeft + w, y1 + e.offsetTop + e.offsetHeight / 2 - f * .46 - y, f * .92]); gyo(m, mw, parseFloat(getComputedStyle(m).fontSize));
    (sin.classList.contains('ori') ? sin.querySelectorAll('.sa, .sc') : [sin.firstChild]).forEach((e) => gyo(e, e.offsetWidth, parseFloat(getComputedStyle(sin).fontSize) * .84));
    // 寄せる幅と縮める割合の合計が一番小さい形を採る（どちらでも外せない時は、掛かりが一番少ない形）
    let yoi = null; const migi = s.offsetLeft + s.offsetWidth;
    for (let q = 1; q > .7; q -= .03) { const h = Z * q, w = h * .8, x = Math.max(0, ...L.filter((r) => r[1] < h * .414 && r[1] + r[2] > h * .18).map((r) => r[0] + 6 - (migi - w * .67))), n = Math.max(0, x - w * .3); const c = n * 9 + x / w + (1 - q) * 3; if (!yoi || c < yoi[3]) yoi = [h, Math.min(x, w * .3), n, c]; }
    s.style.setProperty('--zh', yoi[0] + 'px'); if (yoi[1]) { s.style.right = 'var(--sar)'; g.style.right = Math.min(0, 4 - yoi[1]) + 'px'; } s.dataset.yoke = [Math.round(yoi[0] / Z * 100), Math.round(yoi[1]), Math.round(yoi[2])];
  }
  function fitKyo(z) {
    const h = z.querySelector('.hai'), afure = (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1;
    for (let k = takasa(z); k > .5; k -= .04) {
      z.style.setProperty('--k', k.toFixed(2));
      if (h && h.dataset.n) { const n = +h.dataset.n, g = +h.dataset.g, w = Math.min(38 * k, (h.clientWidth - 2 - n - g * 9) / n).toFixed(2) + 'px'; ['--hw', '--rsw', '--sw'].forEach((x) => h.style.setProperty(x, w)); }
      if (![...z.querySelectorAll('.ztop, .dor')].some(afure)) break;
    }
    const awase = (e, q) => { for (; q >= .5; q -= .03) { e.style.setProperty('--k', q.toFixed(2)); if (!afure(e) && [...e.children].reduce((n, x) => n + x.offsetHeight, 10) <= e.clientHeight && ![...e.querySelectorAll('li, .mei, .sin')].some((x) => x.scrollWidth > x.clientWidth + 1)) break; } };
    const y0 = z.querySelector('.yk'), t0 = z.querySelector('.tn'), sin = t0.querySelector('.sin'), px = (e) => parseFloat(getComputedStyle(e).fontSize);
    if (y0) { const n = y0.querySelectorAll('li').length; awase(y0, n < 3 ? 1.6 : n < 5 ? 1.42 : 1.34); }
    sin.classList.remove('ori'); awase(t0, 1.2); const s1 = px(sin);
    if (sin.querySelector('.sc') && s1 < 50 * takasa(z)) { sin.classList.add('ori'); awase(t0, 1.2); if (px(sin) < s1 * 1.12 || px(t0.querySelector('.mei')) < 34) { sin.classList.remove('ori'); awase(t0, 1.2); } }
    const s = z.querySelector('.sgt'), d = h || z.querySelector('.ztop'), y = d.offsetTop + d.offsetHeight; s.style.top = y + 'px'; s.style.setProperty('--zh', Math.min(z.clientHeight, (z.clientHeight - y) * 1.4) + 'px'); const x0 = sin.offsetParent === t0 ? t0.offsetLeft : 0, y1 = sin.offsetParent === t0 ? t0.offsetTop : 0; if (x0 + sin.offsetLeft + sin.firstChild.offsetWidth > s.offsetLeft + s.offsetWidth * .08) s.style.setProperty('--ty', y1 + sin.offsetTop - y + 'px'); else s.style.removeProperty('--ty');   // --ty＝申告の1行の高さ。月に字が重なる時は、そこから下だけ暗くする
    if (!s.classList.contains('tk')) yokeru(z, s, y, x0, y1);
  }
  function fit(z) {
    const T = z.clientHeight > z.clientWidth; z.classList.toggle('tate', T); if (T && z.querySelector('.sin')) z.querySelector('.sin').classList.remove('ori');
    const over = () => z.scrollHeight > z.clientHeight || (T && z.lastElementChild.getBoundingClientRect().bottom > z.getBoundingClientRect().bottom - parseFloat(getComputedStyle(z).paddingBottom) + 1) || z.scrollWidth > z.clientWidth + 1 || [...z.querySelectorAll('.hako, .s, .jr, li, .sin, .ztop, .dor, .m, .su, .pt, .ut, .tp, .cp' + (T || z.classList.contains('ugo') ? ', .ashi, .n, .p, .na' : ''))].some((e) => e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth + 1) || (!T && kasanaru());
    if (z.classList.contains('kyo') && !T) { fitKyo(z); return; }
    if (z.classList.contains('ugo') && !T) z.querySelector('.ztop').style.setProperty('--k', takasa(z).toFixed(2));   // 上の帯は、1枚目と同じ大きさ・同じ場所
    // 流局の3人の行は、真ん中寄せで上下へあふれる。上の釦・「次へ」に重なるかを見る（縦に持つと画面ごと90度回るので、getBoundingClientRect は使わない）
    const kasanaru = () => { if (!z.classList.contains('ryu') || z.classList.contains('ugo')) return false; const s = z.querySelector('.sk'), b = z.querySelector('.btn'), u = z.querySelector('.ztop'), sb = s.offsetTop + s.offsetHeight, p = z.clientHeight - parseFloat(getComputedStyle(z).paddingBottom); return s.offsetTop < u.offsetTop + u.offsetHeight - 3 || sb > p + 1 || (s.offsetLeft + s.offsetWidth > b.offsetLeft && sb > b.offsetTop + 1); };
    const h = z.querySelector('.hai');
    for (let k = z.classList.contains('ugo') ? 1.6 : T ? 1.32 : 1.12; k >= .72; k -= .04) {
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
    const y = E('yk'), ul = E('', undefined, 'ul'), d = w.dora, L = w.yaku.map((q) => [q.name, q.han, '']);
    if (!w.yakuman) [['ドラ', d.omote], ['赤', d.aka], ['金', d.kin], ['青', d.ao], ['ウサギ', d.hana], ['裏ドラ', d.ura]].forEach(([n, k]) => { if (k) L.push([n, k, 'd']); });
    L.forEach(([n, k, c]) => { const li = E(c, undefined, 'li'); li.append(jie(E('', n, 'span'))); if (k) li.append(E('', k, 'b'), E('', '翻', 'i')); ul.append(li); });
    if (L.length > 8) ul.classList.add('ni'); if (w.yakuman) ul.classList.add('ym'); y.append(ul); return y;
  }
  const TSUMO = { oya: { 2000: 1000, 3000: 2000, 6000: 3000, 12000: 6000, 18000: 9000, 24000: 12000, 36000: 18000, 48000: 24000 }, ko: { 1000: [1000, 1000], 2000: [1000, 1000], 4000: [1000, 3000], 8000: [3000, 5000], 12000: [4000, 8000], 16000: [6000, 10000], 24000: [8000, 16000], 32000: [12000, 20000] } };
  function uke(v, w) {
    const bai = Math.max(1, w.yakuman), hon = v.honba * (w.tsumo ? 2000 : 1000), oya = v.oya === w.seki, q0 = w.tsumo ? TSUMO[oya ? 'oya' : 'ko'][w.ten / bai] : null, q = !q0 ? null : oya ? q0 * bai : q0.map((n) => n * bai);
    const daten = !q ? w.ten : oya ? q * 2 : q[0] + q[1], ji = !q ? ten(w.ten) : oya ? ten(q) + 'オール' : q[0] === q[1] ? ten(q[0]) + 'オール' : `${ten(q[0])}・${ten(q[1])}`;
    // 申告の点：払う人から見た点。moto＝本場の前、mou＝本場も足した後（1本場につき、ロンは1,000、ツモは1人1,000）。oru＝2人とも同じ点
    const h = hon / 2, seki = !!q && w.sekinin >= 0, waru = !!q && !(seki && (w.zengaku || w.kan >= 0)), moto = !q || seki ? [daten] : oya ? [q] : q[0] === q[1] ? [q[0]] : q, mou = seki && w.harau ? [Math.max(...w.harau)] : moto.map((x) => x + (waru ? h : hon));   // waru＝本場を2人で払う（パオのツモも。大明槓の嶺上開花は1人で）。責任払いのツモは、いちばん多く払う人の点を言う
    return { hon, daten, ji, moto, mou, waru, oru: !!q && !(w.sekinin >= 0) && mou.length < 2, kei: daten + hon + w.kyotaku };
  }
  // 祝儀は1人が払う数で書く。払う人の側から数える（華牌4枚は、払う側では役満に入っている）。戻り値＝払う人ごとの数
  const harau = (v, w, f) => [0, 1, 2].filter((i) => i !== w.seki).map((i) => -v.chipUchi[i].reduce((x, q) => x + (f(q.name) ? q.n : 0), 0)).filter((n) => n);
  const tobi = (x) => x === '飛び賞';
  // 申告の札：卓で口に出す1行（6,000オールの3枚 ／ 3,000・5,000の9枚 ／ 12,000の4枚。本場は足した後の点で言い、下に小さく「1本場 +1,000」）と、祝儀の内訳。枚数はどれも1人ぶん。飛び賞は混ぜず、次の画面に出す
  // 申告の1行に並べる名前。満貫に届かない手は、翻の数を名前の所に出す
  const mei = (w) => (w.yakuman > 1 ? kasaneYm(w.yakuman) : w.yakuman ? '役満' : w.han >= 13 ? '数え役満' : w.rank || `${w.han}翻`);
  // 名前・申告・役の字は、後から絵に差し替えられる：window.JIE に { 満貫: 絵の場所, 0: …, オール: … } を置くと、その絵を同じ場所に重ねる。無い字は今の書体のまま。元の字は消さない（読み上げ・数え上げに使う）
  function jie(e) {
    e.kaku = () => {
      const x = e.firstChild.data, D = window.JIE || {}, L = D[x] ? [x] : [...x]; let o = e.querySelector('.je'); if (!L.some((c) => D[c])) { if (o) o.remove(); return; }
      if (!o) { o = E('je', undefined, 'span'); o.setAttribute('aria-hidden', 'true'); e.append(o); }
      o.replaceChildren(...L.map((c) => { const s = E(D[c] ? 'on' : '', c, 'span'); if (D[c]) s.style.backgroundImage = `url("${D[c]}")`; return s; }));
    };
    e.kaku(); return e;
  }
  // レイの絵は、牌を持たない控えめな笑み（chara.js の rei_good）。筆の字とこの絵は、最初のアガリより前に読んでおく
  const TEBURA = '../rei_tebura.webp';
  addEventListener('load', () => setTimeout(() => { if (document.fonts) document.fonts.load('66px "Tsuki Fude"', '満貫').catch(() => {}); new Image().src = TEBURA; }, 1500));
  // アガった人の姿。相手は立ち絵、自分は手の高さの月。字の後ろに沈める
  const DAN = { 満貫: 1, 跳満: 2, 倍満: 3, 三倍満: 4 };
  function sugata(v, w) {
    const r = relOf(v, w.seki), e = E('sgt' + (r ? '' : ' tk')); e.setAttribute('aria-hidden', 'true');
    if (r) { e.innerHTML = charaSvg(r, false, 'good'); } else if (window.YAMA && YAMA.tsuki) e.append(YAMA.tsuki(YAMA.MICHI[w.yakuman || w.han >= 13 ? 5 : DAN[w.rank] || 0]));
    return e;
  }
  function tensu(v, w) {
    const t = E('tn'), sin = E('sin'), ul = E('sg', undefined, 'ul'), u = uke(v, w), S = (c, x) => E(c, x, 'span'), L = v.chipUchi[w.seki].filter((q) => !tobi(q.name)), G = S('si'), A = S('sa'), C = S('sc'), haba = (g) => [...g.children].reduce((a, e) => a + (e.className === 'sj' ? .54 : 1) * [...e.textContent].reduce((b, c) => b + (c === ',' ? .3 : /\d/.test(c) ? .64 : c === '・' ? .58 : 1.04), 0), 0);
    // ダブロンの祝儀は、もう1人のアガった人とも動くので、受け取る側の数を使う
    const n = w.tsumo ? Math.max(...harau(v, w, (x) => !tobi(x)), 0) : L.reduce((a, q) => a + q.n, 0);
    u.mou.forEach((x, i) => { if (i) A.append(S('sk2', '・')); A.append(S('sn', ten(x))); }); if (u.oru) A.append(S('sj', 'オール')); G.append(A); if (n) { C.append(S('sj', 'の'), S('sm', String(n)), S('sj', '枚')); G.append(C); } sin.append(G);
    sin.style.setProperty('--len', (haba(A) + haba(C) + .1).toFixed(2)); sin.style.setProperty('--len2', (haba(A) + .1).toFixed(2));
    if (u.hon) { const li = E('hb', undefined, 'li'); li.append(E('', `${v.honba}本場 +${ten(u.hon / (u.waru ? 2 : 1))}`, 'span')); ul.append(li); }
    // ツモの内訳は、いちばん多く払う人の枚数（上の1行と同じ人）。責任払いで2人の払いが違う時に、平均を書かない。華牌4枚の役満がある時は、払う側で役満に混ざるので割った数のまま
    const oya = w.tsumo ? [0, 1, 2].filter((i) => i !== w.seki).map((i) => (x) => v.chipUchi[i].reduce((a, q) => a - (x(q.name) ? q.n : 0), 0)).sort((a, b) => b((x) => !tobi(x)) - a((x) => !tobi(x)))[0] : null, hana = L.some((q) => q.name === '華牌4枚');
    const maisu = (q) => { if (!w.tsumo) return q.n; const h = harau(v, w, (x) => x === (q.name === '華牌4枚' ? '役満' : q.name)); return hana || !h.length ? q.n / (h.length || 1) : oya((x) => x === q.name) || Math.max(...h); };
    L.forEach((q) => { const li = E('', undefined, 'li'), e = E('', w.nagashi && q.name === '色の牌' ? '抜いた牌' : q.name, 'span'), iro = `${q.name === '色の牌' && w.iro.length && v.wins.length < 2 ? `（${w.iro.map((x) => x[0] + x[1]).join('・')}）` : ''}`; if (iro) e.append(E('', iro, 'small')); li.append(e, E('', maisu(q), 'b'), E('', '枚', 'i')); ul.append(li); });
    const na = mei(w); G.querySelectorAll('.sn, .sj, .sm').forEach(jie); const ka = /^(ダブル|トリプル)(役満)$/.exec(na), me = E('mei' + (na.length > 3 ? ' naga' : ''), ka ? undefined : na); if (ka) me.append(E('kana', ka[1], 'span'), ka[2]); else jie(me); t.append(me, sin, ul); return t;
  }
  // 責任払いの文。役満が重なった時は、確定させた分だけと分かるように書く
  function sekininBun(v, w) {
    const P = [w.sekinin, w.sekinin2].filter((i) => i >= 0 && i !== w.from), n = P.map((i) => v.seki[i]), k = v.seki[w.kan], bun = w.yakuman > 1 ? '確定させた役満の分は' : '役満の分は';
    if (w.zengaku || !w.yakuman) return `責任払い：${v.seki[w.sekinin]}が全部`;
    if (w.kan >= 0) return `責任払い：${bun}${n[0]}と${k}で半分ずつ、ほかは${k}`;
    if (w.tsumo) return n.length > 1 ? `責任払い：確定させた役満を${n.join('と')}で1つずつ` : `責任払い：${bun}${n[0]}`;
    return n.length ? `責任払い：${bun}${n[0]}と半分ずつ` : '責任払い';
  }
  // 点とチップの動きの画面の、下の1行：受け取った合計と、その中身
  function uchiwake(v, w) {
    const d = E('ukw'), u = uke(v, w), nw = (x, c) => d.append(E(c || 'nw', x)), c = v.chip[w.seki], P = [0, 1, 2].filter((i) => i !== w.seki && v.chipUchi[i].some((x) => tobi(x.name) && x.n < 0)), q = v.chipUchi[w.seki].find((x) => tobi(x.name));
    nw(`${v.wins.length > 1 ? v.seki[w.seki] + '　' : ''}受け取り ${sgn(u.kei)}点${c ? `　${sgn(c)}枚` : ''}`, 'nw uk'); if (u.hon || w.kyotaku) nw(`打点 ${u.ji}`); if (u.hon) nw(`${v.honba}本場 ${ten(u.hon)}`); if (w.kyotaku) nw(`供託 ${ten(w.kyotaku)}${w.riichi ? '（うち自分1000）' : ''}`);
    if (w.sekinin >= 0) nw(sekininBun(v, w)); if (q && q.n) nw(`飛び賞 ${P.length === 1 ? v.seki[P[0]] + 'から' : P.length ? '2人から' : ''}${P.length > 1 ? q.n / P.length : q.n}枚${P.length > 1 ? 'ずつ' : ''}`, 'nw tb');
    return d;
  }
  const SAKI = { lobby: 0, yameru: 1, tsuzuku: 2, tsugi: 3, owaru: 4 };
  function botan(bs, act) { (act || []).filter((a) => !UE.includes(a.id)).sort((a, b) => SAKI[a.id] - SAKI[b.id]).forEach((a) => { const b = btn(a.text, a.go, a.id === 'owaru' || (!act.some((q) => q.id === 'owaru') && (a.id === 'tsugi' || a.id === 'tsuzuku'))); b.dataset.id = a.id; bs.append(b); }); if ((act || []).some((a) => a.id === 'yameru')) { bs.classList.add('erabu'); bs.querySelectorAll('.main').forEach((b) => b.classList.remove('main')); } }
  const UE = ['furikaeri', 'last', 'taku'];
  function taku(z, act) { UE.forEach((id) => { const a = (act || []).find((q) => q.id === id); if (!a) return; const b = btn(a.text, a.go); b.classList.add('ko'); if (a.on) b.classList.add('on'); b.dataset.id = id; z.querySelector('.ztop').append(b); }); }
  // 流し役満の点の札に渡す中身。手牌と役が無いだけで、ほかは役満のツモと同じ
  const nagare = (v) => (v.nagashi >= 0 && v.nagare ? { seki: v.nagashi, tsumo: true, from: -1, han: 0, rank: '', yakuman: 1, iro: [], sekinin: -1, nagashi: true, ...v.nagare } : null);
  // 和了は2枚：申告（手牌・役・申告の1行）→ 点とチップの動き。ダブロンは、申告が2枚続いてから、動きをまとめて1枚。流局は1枚
  let mihiraki = { k: '', p: 0 };   // 「卓を見る」から戻った時に、見ていた方の画面を出す
  function zanResult(hako, v, act, page) {
    const nw = nagare(v), A = v.wins.length ? v.wins : nw ? [nw] : [], kagi = [v.name, v.honba, v.ato.join(), v.kiya].join('/'), uteru = (act || []).some((a) => a.id === 'last');
    if (page === undefined) page = uteru && mihiraki.k === kagi ? mihiraki.p : 0; if (uteru) mihiraki = { k: kagi, p: page };
    const z = E('zg'), w = A[page], ugo = A.length && !w, bs = E('zbtns btn'), tsugi = () => { if (window.AKOE) AKOE.tome(); zanResult(hako, v, act, page + 1); }, midashi = (q, s) => top(v, q.seki, q.nagashi ? '流し役満' : q.tsumo ? 'ツモ' : 'ロン', s);
    const obi = (q, s) => { const t = midashi(q, s), f = t.querySelector('.fc'); if (f) f.remove(); if (w && !q.yakuman && q.rank) t.querySelector('.shu').after(E('hr', `${q.han}翻`)); return t; };
    if (w) {   // 申告の画面は、釦でない所を押しても次へ進む。出し終わる前なら、全部出すだけ
      bs.append(btn('次へ', tsugi, true));
      z.addEventListener('click', (e) => { if (e.target.closest('button') || z.dataset.osu || performance.now() - deta < 400 || (window.ZYAMA && ZYAMA.osu(z))) return; z.dataset.osu = '1'; tsugi(); });
    } else { botan(bs, act); bs.addEventListener('click', () => { mihiraki = { k: '', p: 0 }; }); }
    if (w && w.nagashi) { z.classList.add('kyo', 'nag'); z.append(sugata(v, w), obi(w, '捨て牌が全部、一九字牌'), tensu(v, w), bs); }   // 役満のツモと同じ精算なので、同じ札を出す
    else if (w) {
      z.classList.add('kyo'); const from = w.from >= 0 ? `${v.seki[w.from]}から` : '', dr = E('dor'), g = (n, ts) => { if (!ts || !ts.length) return; const q = E('g', undefined, 'span'); q.append(E('', n, 'b'), ...ts.map((t) => tileEl(t, ''))); dr.append(q); };
      g('ドラ表示', v.dora); if (w.riichi) g('裏ドラ表示', v.ura); g('ウサギ', w.hana);
      if (w.pocchi && w.pocchiKind >= 0) { const q = E('g', undefined, 'span'); q.append(E('', (w.hai === 98 ? '緑ぽっちを' : '白ぽっちを'), 'b'), tileEl(w.pocchiKind * 4, ''), E('', 'として', 'span')); dr.append(q); }
      z.append(sugata(v, w), obi(w, [from, v.tez >= 0 ? `手詰まり放銃：${v.seki[v.tez]}へも役満払い` : '', v.wins.length > 1 ? `${page + 1}人め／${v.wins.length}人` : ''].filter(Boolean).join('　')), w.hand ? tehai(w) : E('hai'), dr, yaku(w), tensu(v, w), bs);
    } else if (ugo) {
      const h = E('uks'); h.append(...A.map((q) => uchiwake(v, q))); z.classList.add('ryu', 'ugo'); z.append(A.length > 1 ? top(v, null, 'ダブロン', '点とチップの動き') : obi(A[0], '点とチップの動き'), seki(v, true), h, bs);
    } else {
      z.classList.add('ryu'); const te = v.shurui === '手詰まり'; if (!te && v.te) z.classList.add('retsu');
      z.append(top(v, null, te ? '手詰まり放銃' : '流局', te ? `${v.seki[v.houju]}が${v.seki[v.tez]}へ役満払い` : ''), seki(v, true), bs);
    }
    taku(z, act); if (window.ZYAMA) ZYAMA.tsukuru(z, v, w); hako.replaceChildren(z); fit(z); deta = performance.now(); if (window.ZYAMA) ZYAMA.kyoku(z, v, w, page, !w); if (!w && typeof zanMise === 'function') zanMise(); return z;
  }
  function zanOwari(hako, v, act) {
    const z = E('zg han'), t = E('ztop'), J = E('jun'), bs = E('zbtns btn');
    t.append(E('shu', '半荘終了'), E('sub', (v.hi ? v.hi + '　' : '') + ({ 飛び: '飛びで終わり', やめ: '親が和了・聴牌でやめ' }[v.riyu] || v.riyu + 'まで')), E('ba', `全${v.kyoku.length}局`));
    v.juni.forEach((i, r) => {
      const e = E(`jr i${r + 1}` + (relOf(v, i) ? '' : ' me')), c = E('c', r + 1), t0 = (v.tenMae || v.ten)[i], p = E('pt', (t0 < 0 ? '−' : '') + ten(t0)), sb = window.ZYAMA ? ZYAMA.seisan(v, i, ten) : [], u = E('ut'), s = E('su ' + iro(v.shushi[i]), sgn(v.shushi[i]));
      c.append(E('', '着', 'small')); p.append(E('', '点', 'small')); if (sb.length) { const m = E('mae'); sb.forEach((x) => m.append(E('', x, 'span'))); p.append(m); } 
      u.append(E('', '点と着順', 'span'), E(iro(v.score[i]), sgn(v.score[i]), 'b'), E('', `祝儀 ${sgn(v.chip[i])}枚`, 'span'), E(iro(v.chip[i]), sgn(v.chip[i] * v.mai), 'b'));
      e.append(c, kao(v, i, r === 0 ? 'good' : r === 2 ? 'sad' : undefined), E('na', v.seki[i]), p, u, s); J.append(e);
    });
    botan(bs, act);
    z.append(t, J, bs); taku(z, act); if (window.ZYAMA) ZYAMA.tsukuruHan(z, v); hako.replaceChildren(z); fit(z); deta = performance.now(); if (window.ZYAMA) ZYAMA.han(z, v); return z;
  }
  return { zanResult, zanOwari, uke };
})();
window.zanResult = zanGamen.zanResult; window.zanOwari = zanGamen.zanOwari;
