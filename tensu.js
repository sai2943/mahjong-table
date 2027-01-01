// 点数の帯（ザン・DUO の横の卓）。app.js の drawTen・bandSay から呼ぶ。五等は持ち点が無いので使わない
//   三人の持ち点を上の帯に横一列（左の人・自分・右の人）で出し、局名・本場・供託は月のまわりへ下ろす。帯に入らない画面では dasu が false を返し、前と同じく盤の中に出す
const TENOBI = (() => {
  const H = document.documentElement, DORA = 5, SUKI = 8;   // DORA＝表示牌の一番多い枚数（はじめの1枚と、槓4つ）。局の途中でドラが増えても点の場所が動かないように、いつも5枚分を空ける
  const top = () => document.querySelector('.app > .top');
  // 帯の中の置き場。[左, 幅の形]。入らなければ null
  function basho(t) {
    const ds = [...t.querySelectorAll('#dora > .t')]; if (!ds.length || !t.offsetHeight) return null;
    const a = vRect(t), d = ds.map(vRect), w = d.length > 1 ? d[1].left - d[0].left : d[0].width + (parseFloat(getComputedStyle(ds[0].parentNode).columnGap) || 0);
    const migi = [...t.children].filter((e) => !['tmid', 'tenobi'].includes(e.id) && !e.classList.contains('dorabox') && !e.classList.contains('bandsay') && e.offsetWidth && vRect(e).left > d[0].left).map((e) => vRect(e).left);
    const lo = Math.max(d[0].left + w * DORA, d[d.length - 1].right) + SUKI - a.left, hi = Math.min(a.right - (parseFloat(getComputedStyle(t).paddingRight) || 0), ...migi) - SUKI - a.left, c = vRect($('center')), cx = (c.left + c.right) / 2 - a.left;
    for (const [W, hiroi] of [[401, 'hiro'], [293, 'semai'], [246, 'goku']]) if (hi - lo >= W) return [Math.round(Math.min(hi - W, Math.max(lo, cx - W / 2))), hiroi];
    return null;
  }
  function kesu() { H.classList.remove('tenobi'); const o = $('tenobi'); if (o) o.remove(); document.querySelectorAll('.ban > :is(.utuwa, .wa, .cmid)').forEach((e) => e.remove()); }
  function jun(i, kiya, hiroi) {
    const p = S.ten.pts, r = tenRank(i) + '着'; if (!p.some((x, j) => j !== i && x === p[i])) return r;
    return S.ten.kyoku[0] === '東' ? '同点' : hiroi || !kiya ? '同点・' + r : r;   // 南場は、このまま終わった時の着順も添える
  }
  // b＝盤（.ban）。出せたら true
  function dasu(b) {
    const t = top(), at = t && newSeat() ? basho(t) : null; if (!at) { const mid = b.querySelector(':scope > .cmid'); if (mid && $('tmid')) $('tmid').replaceChildren(mid); kesu(); return false; }
    H.classList.add('tenobi');
    if (!b.querySelector(':scope > .utuwa')) b.prepend(el('div', 'utuwa'), el('div', 'wa'));
    const mid = document.querySelector('#tmid > .cmid'); if (mid) { b.querySelectorAll(':scope > .cmid').forEach((e) => e.remove()); b.appendChild(mid); }
    let o = $('tenobi'); if (!o) { o = el('button'); o.id = 'tenobi'; o.type = 'button'; o.addEventListener('click', (e) => { e.stopPropagation(); tenOsu(); }); }
    if (o.parentNode !== t) t.appendChild(o);
    o.className = at[1]; o.style.left = at[0] + 'px'; o.style.setProperty('--bh', t.clientHeight + 'px'); o.setAttribute('aria-pressed', String(tenSa));
    const yomi = [], ten = S.ten, me = G.human;
    o.replaceChildren(...['left', 'bottom', 'right'].map((pos) => {
      const i = [0, 1, 2].find((k) => ['bottom', 'right', 'left'][rel(k)] === pos), d = tenSa && i !== me, v = d ? ten.pts[i] - ten.pts[me] : ten.pts[i], x = (v < 0 ? '−' : d ? (v > 0 ? '+' : '±') : '') + Math.abs(v).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), kiya = i === (ten.kiya | 0);
      const e = el('span', 'to ' + { left: 'tl', bottom: 'tm', right: 'tr' }[pos] + (i === S.dealer ? ' oy' : '') + (v < 0 ? ' m' : d && v > 0 ? ' p' : '')), u = el('span', 'tu');
      u.append(el('i', '', windOf(i)), i === me ? el('span', 'tj', jun(i, kiya, at[1] === 'hiro')) : el('span', 'tn', seatName(i)));
      if (kiya) { const k = el('span', 'tk'), s = el('small'); s.append(el('span', '', '起'), el('span', '', '家')); k.append(s, el('span', '', ten.kyoku[0] === '南' ? '南' : '東')); u.append(k); }
      e.append(u, el('b', '', x)); yomi.push(`${seatName(i)} ${windOf(i)}${kiya ? '・起家' : ''} ${d ? '点差 ' : ''}${x}点`); return e;
    }));
    o.setAttribute('aria-label', yomi.join('、') + (tenSa ? '。押すと持ち点に戻ります' : '。押すと点差が出ます'));
    return true;
  }
  const aru = () => H.classList.contains('tenobi');
  // 相手の一言。顔の近くの空きに出す。入らなければ短い言い方、それも無理なら出さない（リーチの札や牌を優先する）。出せたら true
  function iu(r, text, ms) {
    document.querySelectorAll('#table > .bubble').forEach((x) => x.remove());   // 続けて話した時は、後の人の言葉にする
    const pos = r === 1 ? 'right' : 'left', b = el('div', 'bubble kao bandsay ' + pos); b.dataset.say = text; $('table').appendChild(b);
    if (window.EN && EN.oku) EN.oku();
    oku(b, pos); if (b.hidden) { b.remove(); return false; }
    outSoon(); setTimeout(() => b.remove(), ms || 1900); return true;
  }
  function oku(b, pos) {
    const R = vRect, mig = pos === 'right', t = R($('table')), cr = R($('center')), app = document.querySelector('.app'), a = R(app), cs = getComputedStyle(app), fi = document.querySelector('#center .ficon.' + pos), hr = R($('handrow')), tb = R(top());
    b.hidden = !fi; if (!fi) return;
    const ed = [...document.querySelectorAll(mig ? '#edgeR > *' : '#edgeL > *')].filter((e) => e.offsetWidth).map(R), er = ed.length ? { left: Math.min(...ed.map((q) => q.left)), right: Math.max(...ed.map((q) => q.right)) } : null;   // 横の人の手牌の列。白い字なので、牌の上には出さない
    const x0 = mig ? cr.right + 4 : Math.max(a.left + (parseFloat(cs.paddingLeft) || 0), er ? er.right : 0) + 4, x1 = mig ? Math.min(a.right - (parseFloat(cs.paddingRight) || 0), er ? er.left : Infinity) - 4 : cr.left - 4, y0 = tb.bottom + 5, y1 = Math.min(hr.top, vH()) - 3, hard = [];
    const add = (q, z) => { if (q.width && q.right > x0 - 4 && q.left < x1 + 4) hard.push(z ? { left: q.left - q.width * z, right: q.right + q.width * z, top: q.top - q.height * z, bottom: q.bottom + q.height * z } : q); };
    document.querySelectorAll('#table .t, #handrow .t, #table .hnum, #center .cwait > *, #center .ficon, #center .ficon .fc, #tsw button, :is(#bandL, #bandR) :is(button, .t, .lbl, .ibox, .rvstrip)').forEach((e) => { if (e.offsetWidth && getComputedStyle(e).visibility !== 'hidden') add(R(e)); });
    document.querySelectorAll('#table > .callout').forEach((e) => { if (!e.hidden) add(R(e), e.classList.contains('koe') ? 0 : .075); });
    const f = R(fi.querySelector('.fc') || fi), fr = R(fi), e0 = document.querySelector('#table > .callout.' + pos), e1 = e0 && !e0.hidden && e0.offsetWidth ? R(e0) : null, full = b.dataset.say, short = sayShort(full); let g = null, bun = ''; const pc = getComputedStyle(b), yo = parseFloat(pc.paddingLeft) + parseFloat(pc.paddingRight) + 1;
    if (!b.moto) b.moto = e1 || { left: Math.min(f.left, fr.left), right: Math.max(f.right, fr.right), bottom: fr.bottom }; const mt = b.moto;   // 掛け声の絵の下。絵が無い時は顔と名前の下。絵が消えても動かさない
    const ku = (s) => s.replace(/([、。！？!?…]+)(?=[^、。！？!?…）」』\s])/g, '$1\u200b');   // 折るのは句読点の所だけ。それで入らない時に、言葉の切れ目でも折る
    [ku(full), ku(short), sayText(full), sayText(short)].filter((s, i, L) => s && L.indexOf(s) === i).forEach((s) => {
      if (g) return; setText(b, s); b.style.width = ''; b.style.overflowWrap = 'normal'; bun = s;
      for (let mw = Math.min(220, Math.floor(x1 - x0)); mw >= 56;) {
        b.style.width = ''; b.style.maxWidth = mw + 'px'; const rg = document.createRange(); rg.selectNodeContents(b); const bq = rg.getBoundingClientRect(), hb = Math.ceil(H.classList.contains('rot') ? bq.height : bq.width) + yo; b.style.width = hb + 'px'; const W = b.offsetWidth, h = b.offsetHeight; if (b.scrollWidth > b.clientWidth + 1) break;
        const p = spotFind(W, h, { x0, x1, y0, y1, hard, xP: Math.max(x0, Math.min(x1 - W, (mt.left + mt.right - W) / 2)), yP: mt.bottom + 4 });
        if (p && p.sc < 130 && (!g || p.sc + h * .3 < g.sc)) g = { p: p.p, sc: p.sc + h * .3, mw, W };
        mw = Math.min(mw, W) - 10;
      }
    });
    if (!g) { b.hidden = true; return; }
    setText(b, bun); b.style.maxWidth = g.mw + 'px'; b.style.width = g.W + 'px'; spotPut(b, g.p, t);
  }
  return { dasu, kesu, aru, iu, oku };
})();
