'use strict';
// 卓の中央（ザンだけ。形は takunaka.css、絵はブラウンの v1.4.1 の関数をそのまま移した）
//   棒受け＝この局で成立したリーチだけ。上の帯の「持越供託」＝局の始まりの供託。本場＝赤い菱が5、丸が1つずつ（0は消灯、10からは満灯と「10+」）。点差を出している間は、灯を消して局と本場を字で出す
//   出すのは、エンジンの値が全部つじつまの合う時と、持ち越しの字を置く所がある時だけ。1つでも合わなければ、前の形のまま
//   値は合うのに置く所が無い小さい画面（534×300 など）では、前の形に、起家の小札と、点差を出している間の「持越・今局」の内訳と、読み上げを足す（kyu）。大きさや場所は何も動かさない
window.TAKUNAKA = (() => {
  const H = document.documentElement, zero = (n) => Number.isSafeInteger(n) && n >= 0;
  let ato = null;   // { k, naka, mochi, bou, hb }
  // この局の控え。{ mochi＝持ち越しの本数, bou＝棒を出した席, ... }。合わなければ null
  function daichou(s, c) {
    if (!s || !c || !s.ten || !Array.isArray(s.players) || s.players.length !== 3 || ![c.h, c.k, c.ky].every(zero) || c.k % 1000 || ![0, 1, 2].includes(c.d) || s.dealer !== c.d || s.honba !== c.h) return null;
    const t = s.ten, ki = t.kiya; if (![0, 1, 2].includes(ki) || t.kyoku !== ZAN_KYOKU[c.ky] || s.dealer !== (ki + c.ky) % 3) return null;
    const bou = [];
    for (let i = 0; i < 3; i++) {
      const r = s.players[i].riichi;
      if (s.status === 0) { if (r && (s.winner.slice(0, s.nwin).includes(i) || (s.cat[i] && s.cat[i][10] < 0))) bou.push(i); continue; }   // 局の終わりは精算の後。和了した人は必ず成立、ほかの人は供託の内訳に1本ある時
      if (![0, -1000].includes(s.delta[i]) || (!r && s.delta[i]) || t.pts[i] !== c.pts[i] + s.delta[i]) return null;
      if (s.delta[i]) bou.push(i);   // 宣言した牌が通るまでは、まだ出していない
    }
    if (s.status !== 0 && s.kyotaku !== c.k + bou.length * 1000) return null;
    return { mochi: c.k / 1000, bou, kiya: ki, kyoku: t.kyoku, honba: s.honba, oya: s.dealer };
  }
  // 「持越供託」を置く所。点の帯と「メニュー」の間、無ければドラの左。上の帯の中の左からの px
  function basho(t, o) {
    const m = document.getElementById('menubtn'), d = t.querySelector('.dorabox'); if (!m || !d) return null;
    const a = vRect(t), W = 52, hoka = [...document.querySelectorAll('.top > .dorabox, .top > button, .top .bandsay, #tsw button')].filter((e) => e.offsetWidth).map(vRect);
    for (const [x0, x1] of [[vRect(o).right, vRect(m).left], [a.left, vRect(d).left]]) {
      const x = (x0 + x1 - W) / 2; if (x1 - x0 < W || hoka.some((q) => q.top < a.bottom && q.bottom > a.top && q.right > x && q.left < x + W)) continue;
      return x - a.left;
    }
    return null;
  }
  // 棒受け・灯・縁の絵。w, h＝盤の大きさ、q＝出す物（席は 0＝手前、1＝右、2＝左）
  function egaku(w, h, q) {
    const m = Math.min(w, h), x = w / 2, y = h / 2, sm = m < 130, hb = q.honba;
    const defs = (id, arr, rad) => { const t = rad ? 'radialGradient' : 'linearGradient'; return `<${t} id="tnk${id}" ${rad ? 'cx="32%" cy="23%" r="79%"' : 'x1=".06" y1=".16" x2=".91" y2=".92"'}>${arr.split(' ').map((s, i, a) => `<stop offset="${i / (a.length - 1)}" stop-color="#${s}"/>`).join('')}</${t}>`; };
    let z = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>` + defs('br', '895633 f5cd84 fff0b5 bc803f 8b562d d6a05c f7d592 a97138') + defs('ri', '293e46 0f2431 081722 182d37', true) + defs('lac', '0a1521 395663 10212b 102330 060d14') + defs('amb', 'fffadc ffe191 ffad36 b3460d', true) + defs('off', '886441 473828 271f19 815636')
      + '<radialGradient id="tnkpool"><stop stop-color="#ffb83d" stop-opacity=".62"/><stop offset="1" stop-color="#ffac21" stop-opacity="0"/></radialGradient></defs>';
    const iro = (s) => s[0] === '#' ? s : `url(#tnk${s})`;
    const ell = (X, Y, rx, ry, f, st, sw) => { z += `<ellipse cx="${X}" cy="${Y}" rx="${rx}" ry="${ry}" fill="${iro(f)}"${sw ? ` stroke="${iro(st)}" stroke-width="${sw}"` : ''}/>`; };
    const cap = (a, d, f, r = d / 2) => { z += `<rect x="${-a / 2}" y="${-d / 2}" width="${a}" height="${d}" rx="${r}" fill="${iro(f)}"/>`; };
    const g = (X, Y, r = 0) => { z += `<g transform="translate(${X} ${Y}) rotate(${r})">`; }, e = () => { z += '</g>'; };
    const rim = (r, f, dy = 0) => { const a = m * r; z += `<rect x="${x - a}" y="${y - a + dy}" width="${2 * a}" height="${2 * a}" rx="${m * (.117 - .486 + r)}" fill="${iro(f)}"/>`; };
    rim(.486, '#050d13', m * .011); rim(.483, '#704925'); rim(.476, 'br'); rim(.465, '#6b4826'); rim(.460, 'br'); rim(.452, '#040e16'); rim(.442, 'ri');
    ell(x, y, m * .244, m * .244, '#0f232c', 'lac', 1.4); ell(x, y, m * .233, m * .233, '#07161e', 'br', .72);
    // 向かい：本場の灯
    const yy = m * .146, aka = hb >= 5, n = hb >= 10 ? 4 : hb % 5, u = m * .054, r = m * .0345, rx = x - m * .222;
    z += '<g class="tnk-hi">'; g(x, yy); cap(m * .592, m * .149, '#7a6850'); cap(m * .584, m * .139, '#071018'); cap(m * .570, m * .125, '#04121b'); e();
    g(rx, yy); z += `<path d="M0 ${-u}L${u} 0L0 ${u}L${-u} 0Z" fill="${aka ? '#f65331' : '#13242c'}" stroke="${aka ? '#ffdf9a' : '#987b56'}" stroke-width=".8"/>`;
    if (aka) { const v = .71 * u; ell(0, 0, u * 1.18, u * 1.18, 'pool'); z += `<path d="M0 ${-v}L${v} 0L0 ${v}L${-v} 0Z" fill="#ff502e"/>`; ell(-.12 * u, -.23 * u, u * .24, u * .17, '#ffedcd'); } e();
    for (let i = 0; i < 4; i++) {
      const on = i < n; g(rx + m * (.134 + i * .102), yy); ell(0, 0, r * 1.13, r * 1.13, '#091820', on ? '#ffdc87' : '#6b726d', .7);
      if (on) { ell(0, 0, r * 1.7, r * 1.7, 'pool'); ell(0, 0, r * .95, r * .95, 'amb'); ell(-.1 * r, -.15 * r, .52 * r, .52 * r, '#fffbd6'); } e();
    }
    z += '</g>';
    // 三方：棒受けと親の灯
    const uke = Math.round(.972 * m * .57), L = Math.round(.972 * m * 65 / (6 * 20.7)), D = Math.round(L * 8 / 65), oku = [];
    for (let i = 0; i < 3; i++) {
      const s = i === 1 ? 1 : -1, px = i ? x + s * m * .389 : x, py = i ? h * .5 : y + m * .389, d0 = D + (sm ? 3 : 4.1);
      g(px, py, i ? 90 : 0); cap(uke, d0, '#887050', d0 * .42); cap(uke - 1, d0 - .82, '#020b10', d0 * .38); cap(uke - 2.5, d0 - 2, 'lac', d0 * .33); cap(uke - 3, d0 - 2.55, '#030e16', d0 * .31); e();
      if (q.bou.includes(i)) oku.push([i, px, py]);
      const a = m * .158, d = m * .058, oya = q.oya === i; g(i ? x + s * m * .286 : x, i ? h * .5 : y + m * .286, i ? s * -90 : 0);
      if (oya) ell(0, 0, a * .94, d * 1.63, 'pool'); cap(a + 2.5, d + 2.5, '#040b10'); cap(a + 1.45, d + 1.45, 'br'); cap(a, d, '#21180f'); cap(a - 1.7, d - 1.25, oya ? 'amb' : 'off');
      if (oya) { cap(a * .46, Math.max(1.25, d * .19), '#fffdea'); z += `<path d="M-2 ${d / 2 - .8}h4l-2 1.7z" fill="#ffedb9"/>`; } e();
    }
    const N = el('div', 'tnk-naka'); N.innerHTML = z + '</svg>'; N.setAttribute('aria-hidden', 'true');
    const E = [N], B = {};
    oku.forEach(([i, px, py]) => {
      const b = el('i', 'tnk-bou'), tate = i > 0; b.style.cssText = `left:${px}px;top:${py}px;width:${tate ? D : L}px;height:${tate ? L : D}px;background:radial-gradient(circle at 50% 50%, #c8372d 0 ${D * .23}px, transparent ${D * .3}px), linear-gradient(${tate ? '90deg, ' : ''}#fffdf4, #e6dcc2)`; E.push(b); B[i] = b;
    });
    // 起家札（青磁）：「東」か「南」の1文字だけ。東場か南場かと、起家の席を示す。置くのは起家の席の灯の左（その席に座った人から見て）、字もその席の正面を向く
    //   席から見た位置を、灯からの横 yk・中心からの奥 ok で決め、席の向きに回す。月の輪・棒受け・本場の灯のどれからも1px あけて入る大きさまで詰める
    const d0 = D + (sm ? 3 : 4.1), SUKI = 1.1, soto = m * .389 - d0 / 2 - SUKI, wa = m * .244 + .7 + SUKI, hashi = h / 2 - m * .2205 - SUKI; let em = m * .11, pw, yk;
    for (; ; em -= .25) { pw = em + 2; yk = Math.max(m * .079 + 1.25 + SUKI, Math.sqrt(Math.max(0, wa * wa - (soto - pw) ** 2))) + pw / 2; if (em <= 8 || yk + pw / 2 <= hashi) break; }
    const ok = soto - pw / 2, [kx, ky, muki] = [[-yk, ok, 0], [ok, yk, -90], [-ok, -yk, 90]][q.kiya], ph = pw, k = em / 930, f = el('span', 'tnk-kiya');
    f.innerHTML = `<svg viewBox="0 0 ${pw} ${ph}"><defs><linearGradient id="tnkgl" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset=".34" stop-color="#fff7de"/><stop offset="1" stop-color="#eddeb8"/></linearGradient></defs><rect width="${pw}" height="${ph}" rx="2.5" fill="#34635b"/><rect x=".35" y=".25" width="${pw - .7}" height="${ph - 1.1}" rx="2.1" fill="#89e0cf"/><path d="M1.6 .25h${pw - 3.2}v${ph - 1.1}h${3.2 - pw}z" fill="url(#tnkgl)"/><path d="M2 1H${pw - 2}" stroke="#fff" stroke-opacity=".52" stroke-width=".7"/><path d="${JI[q.kyoku[0] === '南' ? 1 : 0]}" transform="translate(${pw / 2 - 500 * k} ${(ph - .9) / 2 + 378 * k}) scale(${k} ${-k})" fill="#0a3336"/></svg>`;
    f.style.cssText = `width:${pw}px;height:${ph}px;left:${x + kx}px;top:${y + ky}px;transform:translate(-50%, -50%) rotate(${muki}deg)`; f.setAttribute('aria-hidden', 'true'); E.push(f);
    const j = el('span', 'tnk-ji'); j.setAttribute('aria-hidden', 'true'); j.style.fontSize = (sm ? 11 : 13) + 'px'; j.style.top = m * .146 + 'px'; E.push(j);
    return { E, B, j, hi: N.querySelector('.tnk-hi'), x, m };
  }
  const JI = ['M142 598V213H346C263 134 144 63 29 23C56 -1 93 -48 112 -78C228 -28 345 53 435 149V-90H560V154C651 55 771 -30 889 -80C908 -48 946 0 975 24C858 64 735 134 651 213H867V598H560V655H946V767H560V849H435V767H58V655H435V598ZM259 364H435V303H259ZM560 364H744V303H560ZM259 508H435V448H259ZM560 508H744V448H560Z', 'M436 843V767H56V655H436V580H94V-87H214V470H406L314 443C333 411 354 368 364 337H276V244H440V178H255V82H440V-61H553V82H745V178H553V244H723V337H636C655 367 676 403 697 441L596 469C582 430 556 375 535 339L542 337H390L466 362C455 393 432 437 410 470H784V33C784 18 778 13 760 13C744 12 682 12 633 15C648 -13 667 -57 672 -87C753 -87 812 -86 853 -69C893 -53 907 -25 907 33V580H567V655H944V767H567V843Z'];
  function kesu() {
    H.classList.remove('tnk'); const m = document.getElementById('tnkmochi'); if (m) m.remove(); if (ato) ato.E.forEach((e) => e.remove()); ato = null;
    document.querySelectorAll('.tnk-kf').forEach((e) => e.remove()); document.querySelectorAll('.csticks [data-uchi]').forEach((e) => delete e.dataset.uchi);
  }
  const na = (i) => i === G.human ? 'あなた' : seatName(i);
  // 読み上げ。d が無い時（値が合わない・問題の画面など）は、前の形の文に戻す
  const yomu = (b, d) => b.setAttribute('aria-label', d ? `${d.kyoku}、${d.honba}本場、残り ${Math.max(0, S.left)}枚、親は${na(d.oya)}、起家は${na(d.kiya)}、持ち越しの供託${d.mochi}本、この局のリーチ棒${d.bou.length}本${d.bou.length ? '（' + d.bou.map(na).join('と') + '）' : ''}${zanLast && !rv ? '、ラストゲーム' : ''}` : `残り ${Math.max(0, S.left)}枚、親は${na(S.dealer)}`);
  function kyu(b, d) {
    const i = b.querySelector('.dp.' + ['bottom', 'right', 'left'][rel(d.kiya)] + ' > i'); if (i) { const k = el('span', 'tnk-kf', d.kyoku[0]); k.setAttribute('aria-hidden', 'true'); i.prepend(k); }   // 点の帯がある時は、帯に前からの小札が出る
    const y = tenSa && d.mochi + d.bou.length && document.querySelector('.cmid .csticks > .sk:last-child'); if (y) y.dataset.uchi = `持越${d.mochi}・今局${d.bou.length}`;
  }
  function kaku(c) {
    const b = c && c.querySelector('.ban'), o = document.getElementById('tenobi'), t = document.querySelector('.app > .top');
    if (!b || !S || !S.players) return kesu();
    let d = !t || (rv && rv.set) || typeof zanCond === 'undefined' || !zanCond || b.querySelector('.fu') ? null : daichou(S, zanCond); if (d && !rv && (curStart.d !== zanCond.d || curStart.h !== zanCond.h || curStart.k !== zanCond.k)) d = null;
    const w = b.offsetWidth, h = b.offsetHeight, x = d && o && Math.min(w, h) >= 100 ? basho(t, o) : null;
    if (x === null) { kesu(); yomu(b, d); if (d) kyu(b, d); return; }
    document.querySelectorAll('.tnk-kf').forEach((e) => e.remove());
    const q = { bou: d.bou.map(rel), oya: rel(d.oya), kiya: rel(d.kiya), kyoku: d.kyoku[0], honba: d.honba }, k = JSON.stringify([w, h, q]);
    if (!ato || ato.k !== k) { if (ato) ato.E.forEach((e) => e.remove()); ato = Object.assign({ k }, egaku(w, h, q)); }
    if (ato.E[0].parentNode !== b) b.append(...ato.E);
    let m = document.getElementById('tnkmochi'); if (!m) { m = el('div'); m.id = 'tnkmochi'; m.setAttribute('aria-hidden', 'true'); m.append(el('span', '', '持越供託'), el('strong')); } { const tm = $('tmid') || t; if (m.parentNode !== tm) tm.appendChild(m); }   // 帯の空きを数える所（tensu.js）が数えない #tmid の中に置く
    m.style.left = x + 'px'; m.style.height = t.clientHeight + 'px'; setText(m.lastChild, d.mochi + '本');
    ato.hi.style.visibility = tenSa ? 'hidden' : ''; setText(ato.j, tenSa ? `${d.kyoku}　${d.honba}本場` : d.honba >= 10 ? '10+' : ''); ato.j.style.left = (tenSa ? ato.x : ato.x + ato.m * .365) + 'px';
    H.classList.add('tnk');
    yomu(b, d);
  }
  const moto = drawTen; drawTen = function (c) { moto(c); kaku(c); };
  return { kaku, kesu, daichou, bou: (r) => ato && ato.B[r] && ato.B[r].isConnected ? ato.B[r] : null, hi: () => ato && ato.hi.isConnected ? ato.hi : null, mochi: () => { const m = document.getElementById('tnkmochi'); return m && m.offsetWidth ? m : null; } };
})();
