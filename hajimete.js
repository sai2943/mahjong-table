// 「はじめての卓」。麻雀が初めての人が、牌の顔から、はじめてのアガリまでを、手を動かして覚える。枠と色は keiko.css、足した所は hajimete.css
//   対局・成績・記録には触らない。端末に書くのは KEY の1つだけ。時計も点数も出さない
//   牌は 0〜27 の種類で持つ（0〜8 筒子、9〜17 索子、18 一萬、19 九萬、20〜26 東南西北白發中、27 華牌、28 白ぽっち）。形の計算は 0〜26 だけ。絵は tileEl（app.js）
(() => {
  const KEY = 'tsuki.hajimete.v1', NE = window.ZAN_SITE || '';
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const B = (c, x, fn) => { const b = E('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const P = (c, ...x) => { const p = E('p', c); p.append(...x); return p; };
  const JI = ['東', '南', '西', '北', '白', '發', '中'], YOMI = ['トン', 'ナン', 'シャー', 'ペー', 'ハク', 'ハツ', 'チュン', 'ハナ', 'ぽっち'];
  // 牌の書き方。p1＝1筒、s1＝1索、m1・m9＝萬子、東〜中はそのまま
  const K = (s) => s.split(' ').filter(Boolean).map((x) => (x === '華' ? 27 : x === '◎' ? 28 : JI.includes(x) ? 20 + JI.indexOf(x) : x[0] === 'm' ? (x[1] === '1' ? 18 : 19) : (x[0] === 's' ? 8 : -1) + +x[1]));
  const nakama = (k) => (k < 9 ? 0 : k < 18 ? 1 : k < 20 ? 2 : 3), ban = (k) => (k < 18 ? k % 9 + 1 : k === 18 ? 1 : k === 19 ? 9 : 0);
  const na = (k) => (k === 28 ? '白ぽっち' : k > 26 ? '華牌' : k > 19 ? JI[k - 20] : ban(k) + ['筒', '索', '萬'][nakama(k)]);
  const soe = (k) => (k > 19 ? YOMI[k - 20] : String(ban(k)));   // 牌の下に添える字。数字と読み
  const tsugiHai = (k) => (k < 18 ? k - k % 9 + (k + 1) % 9 : k < 20 ? 37 - k : k < 24 ? 20 + (k - 19) % 4 : k < 27 ? 24 + (k - 23) % 3 : 27);   // 表示牌の次の牌＝ドラ（エンジンの dora_next と同じ。華牌は華牌）
  const jun = (L) => L.slice().sort((a, b) => a - b);

  // ---- 形の計算（検査からも使う）
  // 14枚を、4組と頭に分ける。分けられなければ null。m＝もう鳴いて出した組の数（L には入れない）
  function wakeru(L, m = 0) {
    const c = new Array(27).fill(0); L.forEach((k) => c[k]++);
    const go = (n, atama) => { const i = c.findIndex((x) => x); if (i < 0) return n === 4 && atama ? [] : null;
      const T = (M, m, h) => { M.forEach((k) => c[k]--); const r = go(n + m, atama || h); M.forEach((k) => c[k]++); return r && [M, ...r]; };
      let r = null; if (c[i] > 2) r = T([i, i, i], 1, false); if (!r && i < 18 && i % 9 < 7 && c[i + 1] && c[i + 2]) r = T([i, i + 1, i + 2], 1, false); if (!r && !atama && c[i] > 1) r = T([i, i], 0, true); return r; };
    const r = go(m, false); return r && r.sort((a, b) => b.length - a.length);
  }
  const machi = (L, m = 0) => [...Array(27).keys()].filter((k) => L.filter((x) => x === k).length < 4 && wakeru([...L, k], m));
  // 3枚の組になっているか。なっていなければ、訳を返す
  function kumiWake(L) {
    const [a, b, c] = jun(L); if (a === c) return '';
    if (nakama(a) !== nakama(b) || nakama(b) !== nakama(c)) return '絵の仲間が違うと、組になりません。';
    if (nakama(a) === 3) return '字の牌は並べられないから、同じ字を三枚そろえます。';
    if (nakama(a) === 2) return '萬子は一と九だけなので、並びません。';
    return a === b || b === c ? '同じ牌は二枚あるけど、一枚だけ違う牌です。' : b === a + 1 && c === b + 1 ? '' : '番号が続いていないので、間の番号を探しましょう。';
  }

  // ---- 点。場ゾロ（場の2翻）を足さない、画面の結果と同じ数え方。並びは TEN[親か][ツモか][段]。値は、エンジンが実際に払った点と全部突き合わせてある
  const TEN = [[['1000', '2000', '4000', '8000', '12000', '16000'], ['1000オール', '1000オール', '1000・3000', '3000・5000', '4000・8000', '6000・10000']], [['2000', '3000', '6000', '12000', '18000', '24000'], ['1000オール', '2000オール', '3000オール', '6000オール', '9000オール', '12000オール']]];
  const DANN = ['1', '2', '3', '4・5', '6・7', '8〜10'], DANA = ['', '', '', '満貫', '跳満', '倍満'], tendan = (h) => (h < 4 ? h - 1 : h < 6 ? 3 : h < 8 ? 4 : 5);
  // アガリの書き方：親か・ツモか・ドラ・赤・華・裏の6字と、役（2翻以上は後ろに数）。手牌まで書く時は、後ろに「;手;鳴いた組,…;アガリ牌;ドラ表示牌;裏の表示牌」（牌は36進の1字）
  function agariYomu(x) {
    const [x0, ...z] = x.split(';'), k36 = (t) => [...(t || '')].map((c) => parseInt(c, 36)), te = z.length ? { h: k36(z[0]), m: z[1] ? z[1].split(',').map(k36) : [], a: k36(z[2])[0], d: k36(z[3])[0], u: z[4] ? k36(z[4])[0] : -1 } : null;
    const [a, ...y] = x0.split(' '), [oya, tsu, ...d] = [...a].map(Number), Y = y.map((t) => [t.replace(/\d$/, ''), +(t.match(/\d$/) || [1])[0], 0]);
    ['ドラ', '赤い5', '華牌', '裏ドラ'].forEach((n, i) => { if (d[i]) Y.push([n, d[i], 1]); }); const han = Y.reduce((n, t) => n + t[1], 0);
    return { oya, tsu, Y, te, hana: d[2], han, dan: tendan(han), ten: TEN[oya][tsu][tendan(han)], chip: d[3] + (Y.some((t) => t[0] === '一発') ? 1 : 0) };
  }

  // ---- 申告。「6,000オールの3枚」。チップに「オール」は付けない（二人とも払うのは皆が知っている）。チップが無ければ点だけ。本場がある時は「9,000は10,000オールの3枚」と、足した後の点で言う
  const shin = (ten, n, hon, tsudu) => { const t = ten.replace('オール', ''), z = hon ? t.split('・').map((x) => kazu(suji(x) + 1000 * hon)).join('・') + (t === ten ? '' : 'オール') : ten; return (hon && tsudu ? `${t}は${z}` : z) + (n ? `の${n}枚` : ''); };
  // 選ぶ物4つ。本場がある時は、足し忘れと足しすぎを必ず混ぜる。ツモのチップは、二人ぶん足した数も混ぜる
  function shinO(oya, tsu, dan, n, hon, tsudu) {
    const T = TEN[oya][tsu], a = shin(T[dan], n, hon, tsudu), atai = (t) => suji(t.split(/[はの・オ]/)[0]), P = kiru([TEN[1 - oya][tsu][dan], T[dan + 1], T[dan - 1]]).concat(T[dan + 2], T[dan - 2], T[dan + 3]).filter((t) => t && t !== T[dan]).map((t) => shin(t, n, hon, tsudu));
    const C = hon ? [shin(T[dan], n, 0), shin(T[dan], n, hon + 1, tsudu)] : [shin(T[dan], n && tsu && ran(2) ? n * 2 : n > 1 && ran(2) ? n - 1 : n + 1, 0)];
    return [...new Set([a, ...C, ...P])].slice(0, 4).sort((x, y) => atai(x) - atai(y) || x.length - y.length || (x < y ? -1 : 1));
  }

  // ---- 受け渡し。席は 0 あなた、1 右の人、2 左の人（番の順）。x＝R か T,親,アガった人,捨てた人,翻,本場,前から残った棒,リーチした人3字
  const kazu = (n) => (n < 0 ? '−' : '') + String(Math.abs(n)).replace(/^(\d{3,})(\d{3})$/, '$1,$2'), suji = (t) => +t.replace(/,/g, '');
  function ukeYomu(x) {
    const [k, ...n] = x.split(','), [oya, w, f, han, hon, bo0] = n.map(Number), ri = x.split(',')[7].split('').map(Number), chip = +(n[7] || 0), tsu = k === 'T' ? 1 : 0, o = +(w === oya), ten = TEN[o][tsu][tendan(han)], bo = bo0 + ri.reduce((a, b) => a + b, 0), P = ten.replace('オール', '').split('・').map(suji);
    const pay = [0, 1, 2].map((i) => (tsu ? (i === w ? 0 : (P[1] && i === oya ? P[1] : P[0]) + 1000 * hon) : i === f ? P[0] + 1000 * hon : 0));
    return { oya, w, f, han, hon, bo0, ri, chip, tsu, o, ten, bo, pay, get: pay.reduce((a, b) => a + b, 0) + 1000 * bo, harai: (d) => (!tsu ? kazu(P[0] + d) : P.length > 1 ? `${kazu(P[0] + d)}・${kazu(P[1] + d)}` : `${kazu(P[0] + d)}オール`) };
  }
  const nagare = (tp) => { const n = tp.filter((t) => t).length; return tp.map((t) => (n % 3 === 0 ? 0 : t ? 2000 / n : -2000 / (3 - n))); };   // 流局：聴牌の人へ、合わせて2000点
  // 半荘の終わり。2着・3着の枚数は自分の点の万の位だけで決まり、1着は2人の分の合計。同じ点の例は入れない
  const man = (p) => (p <= 0 ? -1 : Math.floor(p / 10000));
  function owaYomu(x) { const n = x.split(',').map(Number), ten = n.slice(0, 3).map((t) => t * 1000), chip = n.slice(3), j = [0, 1, 2].sort((a, b) => ten[b] - ten[a]), mai = [0, 0, 0]; mai[j[1]] = -10 + 2 * man(ten[j[1]]); mai[j[2]] = -16 + 2 * man(ten[j[2]]); mai[j[0]] = -mai[j[1]] - mai[j[2]]; return { ten, chip, j, mai }; }

  // 河と手牌を読む。anzen＝リーチの人に当たらない牌：その人の捨て牌と、リーチの後に誰かが捨てて通った牌（リーチの後は見送れないので、当たりならもう終わっている）
  function genYomu(x) {
    const [a, h] = x.split('/'), [r, ...t] = a.split(' '), J = t.map((y) => ({ j: +y[0], k: K(y.slice(1).replace('*', ''))[0], ri: y.endsWith('*') })), n = J.findIndex((y) => y.ri); J.forEach((y, i) => { y.ato = i > n && y.j !== +r; });
    return { r: +r, J, te: K(h), anzen: new Set(J.filter((y) => y.j === +r || y.ato).map((y) => y.k)) };
  }

  // ---- 部品
  // 3人の席。o＝[左, あなた, 右] の順に置く。fuda（i）は席の中身
  const HITO = ['あなた', '右の人', '左の人'];
  const seki3 = (fuda) => { const g = E('div', 'hseki'), S = []; [2, 0, 1].forEach((i) => { const d = E('div'), v = E('b', 'hv', '　'); d.append(...fuda(i), v); S[i] = { d, v }; g.append(d); }); return { g, S }; };
  // 席をさわって答える。W＝さわる席、ng 外した席→文、fin 全部そろった後
  function sekiSawaru(Z, toi, o, q, W, ng, fin) {
    let nokori = W.length; toi.textContent = q; o.replaceChildren(); Z.g.classList.add('sawaru');
    Z.S.forEach(({ d }, i) => { d.setAttribute('role', 'button'); d.tabIndex = 0; d.onclick = () => { if (mada() || !nokori || d.classList.contains('on')) return; if (!W.includes(i)) { furu(d); chigau(ng(i)); return; } d.classList.add('on'); d.setAttribute('aria-pressed', 'true'); if (--nokori) return;
      Z.g.classList.remove('sawaru'); Z.S.forEach((x) => { x.d.onclick = x.d.onkeydown = null; x.d.removeAttribute('role'); x.d.removeAttribute('tabindex'); x.d.removeAttribute('aria-pressed'); }); toi.textContent = '　'; oshi = ima() + 350; ato(450, () => { Z.S.forEach((x) => x.d.classList.remove('on')); fin(); }); };
      d.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.onclick(); } }; });
  }
  // 札が、席から席へ動く。L＝[どこから, どこへ, 要素]。動き終わったら fin
  function ugokasu(Z, L, fin) {
    const w = E('div', 'hugoku'), ze = matchMedia('(prefers-reduced-motion: reduce)').matches; Z.g.append(w);
    const naka = (i) => { const d = Z.S[i].d; return [d.offsetLeft + d.offsetWidth / 2, d.offsetTop + d.offsetHeight / 2]; };
    L.forEach(([a, z, e]) => { const [x, y] = naka(a), [x2, y2] = naka(z); e.classList.add('hu1'); e.style.left = x + 'px'; e.style.top = y + 'px'; w.append(e); if (!ze && e.animate) e.animate([{ transform: 'translate(-50%, -50%)' }, { transform: 'translate(-50%, -50%)', offset: .25 }, { transform: `translate(calc(-50% + ${x2 - x}px), calc(-50% + ${y2 - y}px))` }], { duration: 850, easing: 'ease-in-out', fill: 'forwards' }); });
    ato(ze ? 300 : 900, () => { w.remove(); fin(); });
  }
  // 続けて聞く。S＝[{q 問, a 答え, o 選ぶ物, ng 外した時の文, ok 次へ移る文, sumi 当たった後にする事, mae 聞く前にする事}]
  function kiku(o, toi, S, sumu, j = 0) {
    const q = S[j]; if (q.mae) q.mae(); toi.textContent = q.q; let sumi = false, hz = 0;
    o.replaceChildren(...q.o.map((t) => { const x = B('', undefined, () => { if (mada() || sumi) return; if (t !== q.a) { furu(x); chigau(q.ng(t, ++hz)); return; }
      sumi = true; x.classList.add('on'); if (q.sumi) q.sumi(); if (j + 1 < S.length) { iu(q.ok, true); oshi = ima() + 350; ato(800, () => kiku(o, toi, S, sumu, j + 1)); return; } toi.textContent = '　'; sumu(); }); nose(x, t); return x; }));
  }
  // 選ぶ物を4つ。正解と、まぎれ（前から順に）を、小さい順に並べる
  const yottsu = (a, L, f) => [...new Set([a, ...L])].slice(0, 4).sort((x, y) => x - y).map(f);
  // 点の表。r＝[[親か, ツモか]…]、hi＝光らせる段
  const machiMai = (t, n, tsu, hoka) => (!n ? 'チップは付いていないので、点だけを言います。' : tsu && t.endsWith(`の${n * 2}枚`) ? '二人とも払うけど、言うのは一人ぶんの枚数だけで大丈夫です。' : hoka ? 'チップは、一発と裏ドラと白ぽっちの分です。数えてみましょう。' : hoka === 0 ? 'チップの枚数が違います。もう一度、数を見てみましょう。' : 'チップは、一発と裏ドラの数です。もう一度、数えてみましょう。');
  // 点は合っていて枚数だけ違う／本場の足し方が違う、の一言。どちらでもなければ空
  const chigai = (t, ten, n, hon, tsu, hoka, z) => { const [m, k] = t.split('の'); return m === shin(ten, 0, hon, z) ? (k !== `${n}枚` ? machiMai(t, n, tsu, hoka) : '') : hon && (m === ten || m === shin(ten, 0, hon + 1, z)) ? (z ? `${hon}本場なので、${kazu(1000 * hon)}点を足した後の点も、続けて言います。` : `${hon}本場なので、${kazu(1000 * hon)}点を足した点で言います。`) : ''; };
  const nose = (x, t) => { t.split(/(?<=[はの])(?=\d)/).forEach((y) => x.append(E('span', 'hnose', y))); };   // 申告が長い時は「の」の後で折る
  const hyou = (r, hi = -1) => { const g = E('div', 'hten'); g.append(E('b', '', '翻'), ...DANN.map((t, i) => { const e = E('b', i === hi ? 'hi' : '', t); if (DANA[i]) e.append(E('small', '', DANA[i])); return e; }));
    r.forEach(([o, t]) => g.append(E('b', '', `${o ? '親' : '子'}の${t ? 'ツモ' : 'ロン'}`), ...TEN[o][t].map((x, i) => { const e = E('span', i === hi ? 'hi' : ''); x.split(/(?<=・)|(?=オール)/).forEach((y) => e.append(E('i', '', y))); return e; }))); return g; };
  const hai = (k, s) => { const w = E('span', 'hk'), e = tileEl(k === 28 ? 99 : k * 4, 'kt'); e.setAttribute('aria-label', na(k)); w.append(e); if (s) w.append(E('i', k > 19 ? 'yo' : '', soe(k))); return w; };
  const te = (L, s, c) => { const w = E('span', 'hte' + (c ? ' ' + c : '')); w.append(...L.map((k, i) => { const e = hai(k, s); if (s && k > 19 && k === L[i - 1]) e.lastChild.textContent = '\u00a0'; return e; })); return w; };   // 同じ字が続く時、読みは1つめだけ
  const yomu = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}').s; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const kaku = (i, v) => { try { const s = yomu(); s[DAN[i].id] = v; localStorage.setItem(KEY, JSON.stringify({ s, k: kiroku() })); } catch (e) { /* 残せなくても進める */ } };
  // 「ひとりで」の1問ごとの記録。[段, 迷わず答えた 1／迷った 0, 迷った時に出した言葉]。新しい方から300問
  const kiroku = () => { try { const k = JSON.parse(localStorage.getItem(KEY) || '{}').k; return Array.isArray(k) ? k : []; } catch (e) { return []; } };
  const nokosu = (x) => { try { localStorage.setItem(KEY, JSON.stringify({ s: yomu(), k: [x, ...kiroku()].slice(0, 300) })); } catch (e) { /* 同じ */ } };
  let box = null, moto = null, tojita = null, kara = '', tsuke = '', oshi = 0, tok = 0;
  let T = {};   // 今の段。i 段、b 場面の番号、L 場面の並び、miss 「ひとりで」で迷ったか
  const ima = () => performance.now(), mada = () => ima() < oshi;   // 画面が替わった直後の指は数えない
  const ato = (ms, fn) => { const t = tok; setTimeout(() => { if (box && t === tok) fn(); }, ms); };

  // 行を分けて良い所（、。の後と、ひらがなの後に漢字・カタカナが来る所）に、見えない印を入れる
  const kugiri = (t) => t.replace(/([、。]|[ぁ-ん](?=[一-龠々ァ-ヶ「0-9])|[てで](?=くだ|みて|みま|いま|大))/g, '$1\u200b').replace(/\u200b(?=[」、。])/g, '').replace(/」(?=[ぁ-ん])/g, '」\u2060');

  // ミオの声：同じ段の間、同じ文は1回だけ読む（毎巡の一言や「はい、その通り」が耳につかないように）。mo＝もう一度読んで良い一言（3秒は空ける）。文が替われば、前の声は oto.js が止める
  let koeZumi = new Map();
  const koe = (t, mo) => { const p = box && box.querySelector('.kse p'), k = kugiri(t), z = koeZumi.get(k); if (!p || !window.OTO_ON || !OTO.mio || (z && !(mo && Date.now() - z > 3000))) return; if (OTO.mio(t, p)) koeZumi.set(k, Date.now()); };

  // ---- 枠
  const jitsu = () => !!window.HAJI_JITSU && !T.fn;
  function waku(men, se, naka) {
    if (window.HAJI_JITSU) HAJI_JITSU.tojiru();
    oshi = ima() + 350; tok++; box.dataset.men = men;
    const m = E('div', 'kmio'), i = E('img'); i.src = NE + 'mio.webp'; i.alt = 'ミオ'; i.draggable = false; m.append(i);
    const s = E('div', 'kse'); s.setAttribute('aria-live', 'polite'); s.append(E('b', '', 'ミオ'), E('p', '', kugiri(se)));
    box.querySelector('.knaka').replaceChildren(m, s, ...naka); koe(se);
  }
  const iu = (t, good, mo) => { box.querySelector('.kse p').textContent = kugiri(t); koe(t, mo); box.querySelector('.kmio img').src = NE + (good ? 'mio_good.webp' : 'mio.webp'); };

  // ---- 目次
  const SAKI = ['はじめての一局', 'アガれる手、アガれない手', '点を言う', '受け渡し', '半荘の精算', '当たらない牌', '白ぽっちとオープン', '半荘を打つ'], dekita1 = (n) => { const i = SAKI.indexOf(n); if (i >= 0) SAKI.splice(i, 1); };
  const KAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四'];
  const kan = (i) => KAN[i > 5 && DAN[6].id !== 'ikkyoku' ? i + 1 : i];   // 七の無い所（見本の頁）でも、八は八
  // 段が9つ以上になったら、一〜六と七からの2枚に分ける。続きのある方を先に出す
  function top(m) {
    const s = yomu(), n = DAN.findIndex((d) => !s[d.id]), h = E('header'), w2 = DAN.length > 8, mai = !w2 ? 0 : m !== undefined ? m : n > 5 || n < 0 ? 1 : 0, g = E('div', 'hdan' + (w2 ? (mai ? ' yon' : '') : DAN.length > 6 ? ' yon' : '')), k = E('div', 'kami');
    h.append(E('h1', '', 'はじめての卓')); if (w2) { const q = E('div', 'hwake'); ['一から六', '七から'].forEach((t, j) => { const b = B('', t, () => { if (!mada()) top(j); }); b.setAttribute('aria-pressed', String(j === mai)); q.append(b); }); h.append(q); } else h.append(E('small', '', '牌の顔から、役とアガリまで'));
    DAN.forEach((d, i) => { if (w2 && (i > 5 ? 1 : 0) !== mai) return; const r = s[d.id], j = r === 1 ? '済' : r ? 'もう一度' : 'まだ', b = B(r === 1 ? 'sumi' : r ? 'mina' : 'mada', undefined, () => { if (!mada()) hajime(i); }); b.append(E('b', '', kan(i)), E('span', '', d.na.length > 6 ? kugiri(d.na) : d.na), E('small', '', j)); b.setAttribute('aria-label', `${kan(i)}、${d.na}、${j}`); g.append(b); });
    k.append(h, g, ...(!SAKI.length ? [] : [P('hsaki', E('b', '', 'この先は支度中'), SAKI.length > 3 ? `${SAKI[0]}　${SAKI[1]}　など` : SAKI.join('　'))]));
    const w = E('div', 'kshita'); w.append(E('span'), B('kkin', n < 0 ? 'はじめから' : n ? `${kan(n)}から続ける` : 'はじめる', () => { if (!mada()) hajime(Math.max(0, n)); }));
    waku('top', n < 0 ? 'ここまで来ましたね。忘れたら、どこからでも開いてください。' : n ? 'おかえりなさい。続き、やりましょうか。' : 'いらっしゃい。まずは牌を一枚ずつ、一緒に見ていきましょう。', [B('kshizu kmodoru', kara + 'へ戻る', tojiru), k, w]);
  }

  // ---- 段を進める。場面の代わりに関数があれば「ひとりで」：毎回その場で作る、初めて見る問。続けて2問、迷わずに答えたら次へ。4問やっても続かなければ、目次に「もう一度」と残す
  const TSUZUKU = 2, KAGIRI = 4;
  function hajime(i) { koeZumi = new Map(); if (DAN[i].soto) { location.href = DAN[i].soto + tsuke; return; } T = { i, b: 0, L: DAN[i].ba, miss: 0, ren: 0, kai: 0 }; bamen(); }
  function tsugi() {
    if (!box || mada()) return; if (T.fn) { const f = T.fn, m = T.mayotta; shimeru(); f(m); return; } const h = typeof T.L[T.b] === 'function';
    if (h && T.ren < TSUZUKU && T.kai < KAGIRI) { bamen(); return; } if (h && T.ren < TSUZUKU) T.miss = 1;
    T.b++; T.ren = T.kai = 0; if (T.b < T.L.length) bamen(); else owari();
  }
  function bamen() { let b = T.L[T.b]; T.hitori = typeof b === 'function'; if (T.hitori) { b = b(); T.kai++; b.dai = `ひとりで　${b.dai}`; if (T.kai > 1) b.se = T.ren ? 'はい、その通り。形を替えて、もう一問いきますね。' : '惜しい。形を替えて、もう一問いきましょう。'; } T.mayotta = ''; KATA[b.t](b); }
  function dekita() { if (!T.hitori) return; T.ren = T.mayotta ? 0 : T.ren + 1; nokosu([DAN[T.i].id, T.mayotta ? 0 : 1, T.mayotta]); }
  function owari() {
    const d = DAN[T.i], ok = !T.miss; if (ok || yomu()[d.id] !== 1) kaku(T.i, ok ? 1 : 2);
    const ita = E('div', 'kita hend'); ita.append(P('kdai', `${kan(T.i)}　${d.na}`), ...d.mat.map((x) => P('hmat', x)));
    const w = E('div', 'kbtn'), nx = DAN[T.i + 1]; w.append(B('kshizu', '目次へ', () => { if (!mada()) top(); })); if (nx) w.append(B('kkin', `${kan(T.i + 1)}へ進む`, () => { if (!mada()) hajime(T.i + 1); }));
    waku('toi', ok ? d.owa : 'ここまでです。迷った所は、目次に印を付けておきますね。', [obi(), ita, w]); iu(box.querySelector('.kse p').textContent.replace(/[\u200b\u2060]/g, ''), true);
  }
  function obi() {
    if (T.fn) { const o = E('div', 'kobi'); o.append(E('b', '', T.na)); return o; }
    const o = E('div', 'kobi'), d = E('span', 'kdan'), n = T.L.length; for (let j = 0; j < n; j++) d.append(E('i', j < T.b ? 'mae' : j === T.b ? 'ima' : ''));
    o.append(B('kshizu', 'やめる', () => { if (!mada()) top(); }), E('b', '', `${kan(T.i)}　${DAN[T.i].na.replace('、アガれない手', '')}`), d); return o;
  }
  // 場面の共通の形。右上の「次へ」は、できた時だけ押せる
  function dai(b, ita, hand, matsu) {
    const w = E('div', 'kbtn'), n = B('kkin', '次へ', tsugi); n.disabled = !!matsu; w.append(n);
    const i = E('div', 'kita'); if (b.dai) i.append(P('kdai', b.dai)); i.append(...ita); waku('toi', b.se, [obi(), i, ...(hand ? [hand] : []), w]);
  }
  const yoshi = (t) => { iu(t, true); const n = box.querySelector('.kbtn .kkin'); n.disabled = false; oshi = ima() + 350; dekita(); };
  const chigau = (t) => { T.mayotta = T.mayotta || t; iu(t, false, true); };
  const furu = (e) => { e.classList.remove('furu'); void e.offsetWidth; e.classList.add('furu'); };

  // 表示牌の次の牌（六で教える通り）
  const tsugiDora = (k) => (k > 26 ? 27 : k > 23 ? (k === 26 ? 24 : k + 1) : k > 19 ? (k === 23 ? 20 : k + 1) : k > 17 ? 37 - k : k % 9 === 8 ? k - 8 : k + 1);
  // その牌が、どのおまけになるか。5は全部赤い
  const omakeNa = (k, t) => [...(tsugiDora(t.d) === k ? ['ドラ'] : []), ...(k === 4 || k === 13 ? ['赤い5'] : []), ...(k === 27 ? ['華牌'] : []), ...(t.u >= 0 && tsugiDora(t.u) === k ? ['裏ドラ'] : [])];
  // アガった手：手牌・アガリ牌・鳴いた組と、下に表示牌・抜いた華牌
  function temise(A) {
    const t = A.te, g = E('div', 'htemi'), r = E('div'), u = E('div'), na1 = (n, L) => { const x = E('span', 'hnk'); x.append(E('small', '', n), te(L)); return x; };
    r.append(te(jun(t.h)), na1(A.tsu ? 'ツモ' : 'ロン', [t.a]), ...t.m.map((M) => te(M))); u.append(na1('表示牌', [t.d]), ...(A.Y.some((y) => y[0] === '裏ドラ') ? [na1('裏の表示牌', [t.u])] : []), ...(A.hana ? [na1('抜いた華牌', new Array(A.hana).fill(27))] : [])); g.append(r, u); return g;
  }

  const KATA = {
    // おまけの牌を、アガった手の中から全部さわる。さわると札に足される。終わったら、いつもの「点を言う」へ
    temi(b) {
      const A = agariYomu(b.x), t = A.te, L = E('div', 'hyaku'), hand = E('div', 'khand'), hy = E('div', 'hhyou'), kz = {}; let nokori = 0;
      const fuda = (n, k, c) => { const e = E('span', c ? 'd' : ''), v = E('b', '', k); e.append(n, v); L.append(e); return v; }; A.Y.filter((y) => !y[2]).forEach(([n, k]) => fuda(n, k));
      hy.append(E('b', '', '表示牌'), te([t.d], true), ...(t.u >= 0 && b.ura ? [E('b', '', '裏の表示牌'), te([t.u], true)] : []));
      const oku = (k, c) => { const o = omakeNa(k, b.ura ? t : { d: t.d, u: -1 }), x = B(c || '', undefined, () => { if (mada() || !nokori || x.classList.contains('on')) return;
        if (!o.length) { furu(x); chigau(k === t.d || (b.ura && k === t.u) ? 'それは表示牌と同じ牌です。ドラは、その次の牌です。' : b.ura ? '赤い5と、二つの表示牌の、それぞれ次の牌を探しましょう。' : `赤い5と、${A.hana ? '右の華牌と、' : ''}表示牌の次の牌を探しましょう。`); return; }
        x.classList.add('on'); x.setAttribute('aria-pressed', 'true'); o.forEach((n) => { if (!kz[n]) kz[n] = { n: 0, v: fuda(n, '0', 1) }; kz[n].v.textContent = ++kz[n].n; }); if (--nokori) return; iu('全部見つかりました。では、役と合わせて足しましょう。', true); oshi = ima() + 350; ato(1100, () => KATA.ten({ ...b, se: b.ura ? '裏ドラは1枚につき、翻もチップも1つ増えます。では、足しましょう。' : '役と、おまけの牌の数を、足してみましょう。' })); }); x.append(hai(k, true)); if (k > 19 && hand.lastChild && hand.lastChild.k === k && !c) x.querySelector('i').textContent = ' '; x.k = k; if (o.length) nokori++; hand.append(x); };
      jun(t.h).forEach((k) => oku(k)); oku(t.a, 'kugi'); for (let i = 0; i < A.hana; i++) oku(27, i ? '' : 'kugi'); hand.classList.toggle('naga', hand.childElementCount > 14); hand.setAttribute('role', 'group'); hand.setAttribute('aria-label', 'アガった手');
      dai({ ...b, dai: 'おまけの牌を、全部さわる' }, [L, hy], hand, true);
    },
    // リーチの人に当たらない牌を、手の中から全部さわる。x＝「リーチの人 捨てた順（席＋牌、*＝宣言牌）/手牌」
    gen(b) {
      const G = genYomu(b.x), ban = E('div', 'htaku'), hand = E('div', 'khand'), L = jun(G.te), A = new Set(L.filter((k) => G.anzen.has(k))); let nokori = L.filter((k) => A.has(k)).length;
      [2, 0, 1].forEach((j) => { const d = E('div', 'hkawa' + (j === G.r ? ' bou' : '')), r = E('div'); d.append(E('small', '', HITO[j] + (j === G.r ? '　リーチ' : '')), r); G.J.filter((x) => x.j === j).forEach((x) => { const s = E('span', (x.ri ? 'yoko' : '') + (x.ato ? ' toota' : '')); s.append(tileEl(x.k * 4, 'kt')); r.append(s); }); ban.append(d); });
      L.forEach((k) => { const x = B('', undefined, () => { if (mada() || !nokori || x.classList.contains('on')) return; if (!A.has(k)) { furu(x); const m = G.J.find((y) => y.k === k); chigau(m ? `${HITO[m.j]}がリーチの前に捨てた牌です。${HITO[G.r]}には、当たる事があります。` : 'それは河に無いので、リーチの人の捨て牌と、線のある牌を見ましょう。'); return; }
        [...hand.children].forEach((y, i) => { if (L[i] === k && !y.classList.contains('on')) { y.classList.add('on'); nokori--; } }); if (!nokori) yoshi(b.ok || '全部見つかりました。この人には、絶対に当たりません。'); }); x.append(hai(k, true)); x.k = k; hand.append(x); });
      hand.setAttribute('role', 'group'); hand.setAttribute('aria-label', '手牌'); dai(b, [ban], hand, true);
      if (jitsu()) HAJI_JITSU.miseru(box, { te: L, r: G.r, oya: G.J[0].j, kawa: [0, 1, 2].map((j) => G.J.filter((x) => x.j === j)) });   // ザンの頁では、本物の卓の上で聞く
    },
    // 見る。g＝[名前, 牌, 一言]
    miru(b) { const g = E('div', 'hmiru'); b.g.forEach(([n, s, t]) => { const r = E('div'); r.append(E('b', '', n), ...s.split('/').map((x) => { if (!x.includes('>')) return te(K(x), true); const [a, z] = x.split('>').map(K), w = te([...a, ...z], true); w.children[0].after(E('i', 'hya', '→')); return w; }), ...(t ? [E('small', '', t)] : [])); g.append(r); }); if (b.gata) { g.className = 'hgumi hgata'; g.replaceChildren(...b.gata.map(([n, x]) => { const r = E('span'), w = E('span'); w.append(...x.split('/').map((y) => te(K(y), true))); r.append(E('b', '', n), w); return r; })); } dai(b, b.gata ? [g, P('ktoi', b.ato)] : [g], null); },
    // 当てはまる牌を全部さわる
    sagasu(b) {
      const L = K(b.L), A = new Set(K(b.a)), g = E('div', 'hnarabe'); let nokori = L.filter((k) => A.has(k)).length;
      L.forEach((k) => { const x = B('', undefined, () => { if (mada() || x.classList.contains('on') || !nokori) return; if (A.has(k)) { x.classList.add('on'); x.setAttribute('aria-pressed', 'true'); if (!--nokori) yoshi(b.ok); } else { furu(x); chigau(typeof b.ng === 'string' ? b.ng : b.ng(k)); } }); x.append(hai(k, true)); g.append(x); });
      let H = []; if (b.mise) { const h = E('div', 'hhyou mise'); h.append(E('b', '', b.miseNa), te(jun(K(b.mise)), true)); H = [h]; }   // オープンした人の手
      if (b.hyou) { const h = E('div', 'hhyou'); h.append(E('b', '', '表示牌'), te(K(b.hyou), true)); H = [h]; }   // 卓で表を向いている牌
      dai(b, [...H, g], null, true);
    },
    // 3枚を選んで、組を作る
    kumu(b) {
      const g = E('div', 'hnarabe'); let S = [], sumi = false;
      K(b.L).forEach((k) => { const x = B('', undefined, () => {
        if (mada() || sumi) return; const j = S.findIndex((y) => y.x === x); if (j >= 0) { S.splice(j, 1); x.classList.remove('on'); return; }
        S.push({ x, k }); x.classList.add('on'); if (S.length < 3) return; const w = kumiWake(S.map((y) => y.k)); if (!w) { sumi = true; yoshi(b.ok(S.map((y) => y.k))); return; }
        S.forEach((y) => { y.x.classList.remove('on'); furu(y.x); }); S = []; chigau(w);
      }); x.append(hai(k, true)); g.append(x); });
      dai(b, [g], null, true);
    },
    // 並んだ3枚のうち、組になっている物を全部さわる
    mikiwame(b) {
      const g = E('div', 'hhako'), G = b.G.map(K); let nokori = G.filter((L) => !kumiWake(L)).length;
      G.forEach((L) => { const x = B('', undefined, () => { if (mada() || x.classList.contains('on') || !nokori) return; const w = kumiWake(L); if (w) { furu(x); chigau(w); } else { x.classList.add('on'); if (!--nokori) yoshi(b.ok); } }); x.append(te(L, true)); g.append(x); });
      dai(b, [g], null, true);
    },
    // アガリになる牌を選ぶ。w があれば分けて見せ、無ければ並べただけで見せる
    ateru(b) {
      const h = K(b.h), g = E('div', 'hgumi'), o = E('div', 'hnarabe'), W = machi(h), ops = K(b.o); let nokori = ops.filter((k) => W.includes(k)).length;
      const kake = E('span', 'hkake', '？'); if (b.w) b.w.forEach((x) => { const s = te(K(x.replace('_', '')), true); if (x.includes('_')) s.append(kake); g.append(s); }); else g.append(te(jun(h), true));
      ops.forEach((k) => { const x = B('', undefined, () => {
        if (mada() || x.classList.contains('on') || !nokori) return; if (!W.includes(k)) { furu(x); chigau(b.ng); if (!b.w) { const a = W.find((y) => ops.includes(y)); let nuku = false; g.replaceChildren(...wakeru([...h, a]).reverse().map((M) => { const s = E('span', 'hte'); M.forEach((y) => { if (y === a && !nuku) { nuku = true; s.append(E('span', 'hkake', '？')); } else s.append(hai(y, true)); }); return s; }).reverse()); } return; }
        x.classList.add('on'); if (--nokori) { iu('当たりです。でも、ほかにもありますよ。', true); return; }
        g.replaceChildren(...wakeru([...h, k]).map((L) => te(L, true, L.length === 2 ? 'atama' : ''))); yoshi(b.ok);
      }); x.append(hai(k, true)); o.append(x); });
      dai(b, [g, P('ktoi', b.toi || '下のどれが来たら、形がそろいますか'), o], null, true);
    },
    // アガれるか、訳まで選ぶ。te 手の中、naki 鳴いた牌、a 人が捨てた牌、sute 自分の捨て牌、ba 場の風、jib 自分の風、kotae 0〜3
    hantei(b) {
      const te0 = K(b.te), N = b.naki.map(K), a = K(b.a)[0], g = E('div', 'hgumi'), r = E('div', 'hsute'), o = E('div', 'herabu'); let sumi = false;
      const nk = () => { const x = E('span', 'hnk'); x.append(E('small', '', '鳴いた牌'), ...N.map((M) => te(M, true))); return x; }, at = () => { const x = E('span', 'hnk hat'); x.append(E('small', '', '人が捨てた牌'), te([a], true)); return x; };
      const at0 = at(), wake = () => { at0.style.visibility = 'hidden'; g.replaceChildren(...wakeru([...te0, a], N.length).map((M) => te(M, true, M.length === 2 ? 'atama' : '')), nk()); };
      g.append(te(jun(te0), true), nk()); r.append(at0, E('small', '', '自分の捨て牌'), te(K(b.sute), true));
      YAKU.forEach((n, i) => { const x = B('', n, () => { if (mada() || sumi) return; if (i !== b.kotae) { furu(x); wake(); chigau(b.ng(i)); return; } sumi = true; x.classList.add('on'); wake(); yoshi(b.ok); }); o.append(x); });
      dai({ ...b, dai: `${b.dai}（${b.ba}場、あなたは${b.jib}）` }, [g, r], o, true);
    },
    // 点の表を見る
    hyo(b) { dai(b, [hyou(b.r), ...(b.g || []).map((t) => P('ktoi', t))], null); },
    // アガリを見て、翻→点→チップの順に言う。x アガリ、s 聞く物（han・ten・chip）、mi 表を初めから出すか（2＝子と親の2行。どちらの行かは自分で見る）
    ten(b) {
      const A = agariYomu(b.x), S = b.s, L = E('div', 'hyaku'), o = E('div', 'herabu'), h = E('div', 'hdasu'), kuta = E('p', 'hkei'), chip = A.chip + (b.hoka || 0), hon = b.hon || 0, a1 = shin(A.ten, chip, hon); let j = 0, hz = 0;
      const ji = A.ten + (A.tsu ? '' : '点'), jib = A.oya ? '親' : '子';
      L.append(...A.Y.map(([n, k, c]) => { const e = E('span', c ? 'd' : ''); e.append(n, E('b', '', k)); return e; })); if (b.hoka) { const e = E('span', 'd', '白ぽっち'); e.append(E('b', '', b.hoka + '枚')); L.append(e); } if (hon) { const e = E('span', '', '本場'); e.append(E('b', '', hon)); L.append(e); }
      const dasu = (hi) => h.replaceChildren(hyou(b.mi === 2 ? [[0, A.tsu], [1, A.tsu]] : [[A.oya, A.tsu]], hi)); const hyoIru = () => { if (b.mi) { dasu(); return; } const m = B('kshizu', '点の表を見る', () => { if (mada()) return; dasu(); chigau('表を出したので、翻の数を、上の段から探してください。'); }); h.replaceChildren(m); };
      const Q = {
        han: { q: '全部で、何翻ですか', a: `${A.han}翻`, o: () => { const z = ran(Math.min(4, A.han)), f = A.han - z; return [0, 1, 2, 3].map((i) => `${f + i}翻`); }, ng: () => '役と、おまけの牌の数を、一つずつ足してみましょう。', ok: S[1] === 'sin' ? `はい、${A.han}翻です。では、申告をどうぞ。` : `はい、${A.han}翻です。では、何点でしょう。` },
        ten: { q: A.tsu ? `${jib}のツモです。何点ですか` : `${jib}のロンです。何点ですか`, a: A.ten, o: () => { const T1 = TEN[A.oya][A.tsu], d = A.dan, c = [...kiru([TEN[1 - A.oya][A.tsu][d], T1[d + 1], T1[d - 1]]), T1[d + 2], T1[d - 2], T1[d + 3], T1[d + 4]]; return [...new Set([A.ten, ...c.filter(Boolean)])].slice(0, 4).sort((x, y) => parseInt(x.replace(/,/g, ''), 10) - parseInt(y.replace(/,/g, ''), 10)); },
          ng: (t) => { dasu(hz > 1 ? A.dan : -1); return t === TEN[1 - A.oya][A.tsu][A.dan] && !TEN[A.oya][A.tsu].includes(t) ? `それは、${A.oya ? '子' : '親'}の点です。今アガったのは、${jib}です。` : `表の、${DANN[A.dan]}翻の所を見てください。`; }, },
        sin: { q: `${jib}の${A.tsu ? 'ツモ' : 'ロン'}です。何と申告しますか`, a: shin(A.ten, chip, hon), o: () => shinO(A.oya, A.tsu, A.dan, chip, hon), ng: (t) => {
          const e = chigai(t, A.ten, chip, hon, A.tsu, b.hoka), T = shin(TEN[1 - A.oya][A.tsu][A.dan], 0, hon); if (e) return e;
          dasu(hz > 1 ? A.dan : -1); return hz < 2 && T === t.split('の')[0] && !TEN[A.oya][A.tsu].some((y) => shin(y, 0, hon) === T) ? `それは、${A.oya ? '子' : '親'}の点です。今アガったのは、${jib}です。` : `合わせて${A.han}翻なので、表の${DANN[A.dan]}翻の所です。`; } },
      };
      function kiku() {
        const q = Q[S[j]]; L.classList.toggle('tatamu', S[j] === 'ten' && b.mi === 2); if (j && L.previousSibling && L.previousSibling.className === 'htemi') L.previousSibling.remove(); if (S[j] !== 'han') hyoIru(); else h.replaceChildren(); toi.textContent = q.q; if (S[j] === 'sin') { toi.hidden = kuta.hidden = true; toi.previousSibling.parentNode.querySelector('.kdai').textContent = q.q; } let sumi = false; o.replaceChildren(...q.o().map((t) => { const x = B('', undefined, () => { if (mada() || sumi) return; if (t !== q.a) { hz++; furu(x); chigau(q.ng(t)); return; }
          sumi = true; hz = 0; x.classList.add('on'); kuta.append(E('b', '', t)); if (S[j] === 'ten' && DANA[A.dan]) kuta.lastChild.prepend(`${DANA[A.dan]} `);
          if (++j < S.length) { iu(q.ok, true); oshi = ima() + 350; ato(700, kiku); return; } toi.remove(); yoshi(b.ok || (S.includes('sin') ? (chip || hon ? `はい、「${a1}」です。` : `はい、「${A.ten}」です。チップは無いので、点だけです。`) : `はい。${A.han}翻は、${ji}です。`)); }); nose(x, t); return x; }));
      }
      const toi = P('ktoi', ''); kuta.setAttribute('aria-live', 'polite'); dai({ ...b, dai: `${b.dai}（${jib}が、${A.tsu ? 'ツモ' : 'ロン'}）` }, [...(A.te ? [temise(A)] : []), L, h, toi, kuta], o, true); kiku();
    },
    // 誰から何点動くか。x アガリ、または tp 流局の聴牌3人分
    uke(b) {
      const o = E('div', 'herabu'), toi = P('ktoi', ''), h = E('div', 'hdasu'), jou = E('div', 'hyaku'), S = []; let Z; const put = (i, n) => { Z.S[i].v.textContent = (n > 0 ? '+' : '') + kazu(n); Z.S[i].v.classList.add(n > 0 ? 'fue' : 'heri'); };
      if (b.tp) {
        const U = nagare(b.tp), n = U.find((u) => u < 0), k = U.find((u) => u > 0), f = (x) => kazu(x);
        Z = seki3((i) => [E('span', '', HITO[i]), E('i', b.tp[i] ? 'aga' : '', b.tp[i] ? '聴牌' : 'ノーテン')]);
        const P0 = [0, 1, 2].filter((i) => U[i] < 0), Q0 = [0, 1, 2].filter((i) => U[i] > 0);
        dai({ ...b, dai: `${b.dai}（流局）` }, [Z.g, toi], o, true);
        sekiSawaru(Z, toi, o, '払う人を、全部さわってください', P0, () => '聴牌の人は、もらう方です。ノーテンの人が払います。', () => { iu('はい。二千点を、払う人の数で分けると、一人いくらでしょう。', true); kiku(o, toi, [{ q: '払う人は、一人いくらですか', a: f(-n), o: [500, 1000, 2000, 3000].map(f), ng: () => '動くのは合わせて二千点なので、払う人の数で分けましょう。', ok: '' }], () => {
          P0.forEach((i) => put(i, n)); ugokasu(Z, P0.flatMap((i) => Q0.map((q) => [i, q, E('b', 'hv', f(2000 / P0.length / Q0.length))])), () => { Q0.forEach((i) => put(i, k)); yoshi(b.ok || 'はい、その通りです。これで、受け渡しは終わりです。'); }); }); });
        return;
      } else {
        const A = ukeYomu(b.x), d = tendan(A.han), R = [[0, A.tsu], [1, A.tsu]], jib = A.o ? '親' : '子', base = A.get - 1000 * A.bo;
        Z = seki3((i) => [E('span', '', `${HITO[i]} ${i === A.oya ? '親' : '子'}`), E('i', i === A.w ? 'aga' : '', i === A.w ? (A.tsu ? 'ツモ' : 'ロン') : i === A.f ? '捨てた' : '　'), ...(A.ri[i] ? [E('em', 'hbo')] : [])]);
        const fuda = (t, n) => { const e = E('span', '', t); if (n) e.append(E('b', '', n)); return e; }; jou.append(fuda('翻', A.han), ...(A.hon ? [fuda('本場', A.hon)] : []), ...(A.bo0 ? [fuda('前から残った棒', A.bo0)] : []));
        const P0 = [0, 1, 2].filter((i) => A.pay[i]), bou = () => E('em', 'hbo'), fuda1 = (t, n) => { const e = E('b', 'hv', t); if (n) e.append(E('small', '', `${n}枚`)); return e; };
        S.push({ q: `${jib}の${A.tsu ? 'ツモ' : 'ロン'}${A.han}翻${A.hon ? `${A.hon}本場` : ''}${A.chip ? `、チップ${A.chip}枚` : ''}。申告をどうぞ`, a: shin(A.ten, A.chip, A.hon, b.tsudu), o: shinO(A.o, A.tsu, d, A.chip, A.hon, b.tsudu), mae: () => { h.replaceChildren(hyou(R)); Z.g.classList.add('mada'); jou.classList.add('tatamu'); }, ng: (t, z) => { const e = chigai(t, A.ten, A.chip, A.hon, A.tsu, 0, b.tsudu); if (e) return e; if (z > 1) h.replaceChildren(hyou(R, d)); return `アガったのは${jib}です。${jib}の行の、${DANN[d]}翻の所です。`; }, sumi: () => { h.replaceChildren(); Z.g.classList.remove('mada'); jou.classList.remove('tatamu'); jou.append(fuda('申告', shin(A.ten, A.chip, A.hon, b.tsudu))); }, ok: '' });
        dai(b, [Z.g, jou, h, toi], o, true);
        // 申告 → 払う人の席 →（子のツモで額が分かれる時だけ）親の席 → 点と棒が動く
        const ugoku = () => { iu('はい、その通りです。では、点が動きますよ。', true); P0.forEach((i) => put(i, -A.pay[i])); const B1 = [0, 1, 2].filter((i) => A.ri[i] && i !== A.w);
          ugokasu(Z, [...P0.map((i) => [i, A.w, fuda1(kazu(A.pay[i]), A.chip)]), ...B1.map((i) => { Z.S[i].d.querySelector('.hbo').style.visibility = 'hidden'; const e = bou(); e.classList.add('sita'); return [i, A.w, e]; })], () => { put(A.w, A.get); jou.append(...(A.bo ? [fuda('棒', `${A.bo}本で${kazu(1000 * A.bo)}`)] : [])); yoshi(b.ok || (A.bo ? `受け取るのは、${kazu(base)}点と、棒の${kazu(1000 * A.bo)}点です。` : 'はい、その通りです。これで、受け渡しは終わりです。')); }); };
        kiku(o, toi, S, () => { iu('はい。では、払うのは誰でしょう。席をさわってください。', true); ato(700, () => sekiSawaru(Z, toi, o, '払う人の席を、全部さわってください', P0, (i) => (i === A.w ? 'アガった人は、もらう方です。ほかの席を見ましょう。' : 'ロンなので、当たりの牌を捨てた人が、一人で払います。'), () => {
          const [p, q] = P0.map((i) => A.pay[i]); if (P0.length < 2 || p === q) { ugoku(); return; } const M = Math.max(p, q); iu('はい、二人です。では、多く払うのは、どちらでしょう。', true); sekiSawaru(Z, toi, o, `${kazu(M)}点を払う人は、どちらですか`, [A.oya], (i) => (i === A.w ? 'アガった人は、もらう方です。ほかの席を見ましょう。' : '子がツモした時は、親が多く払います。「親」の席を探しましょう。'), ugoku); })); });
        return;
      }
    },
    // 半荘の終わり。順位から枚数を出し、チップと合わせる
    owa(b) {
      const A = owaYomu(b.x), o = E('div', 'herabu'), toi = P('ktoi', ''), h = E('div', 'hdasu'), mai = (n) => (n > 0 ? '+' : '') + kazu(n) + '枚', Z = seki3((i) => [E('span', '', HITO[i]), E('i', 'hten0', kazu(A.ten[i])), E('small', '', `チップ ${(A.chip[i] > 0 ? '+' : '') + kazu(A.chip[i])}`)]), put = (i, n) => { Z.S[i].v.textContent = mai(n); Z.S[i].v.classList.add(n < 0 ? 'heri' : 'fue'); };
      const [i1, i2, i3] = A.j, moto = [0, -10, -16], q = (r, i) => ({ q: `${r + 1}着の人は、何枚ですか`, a: mai(A.mai[i]), o: yottsu(A.mai[i], [A.mai[i] - 2, A.mai[i] + 2, A.mai[i] + (r === 1 ? -6 : 6), A.mai[i] + 4], mai), mae: () => h.replaceChildren(maihyou(-1, man(A.ten[i2]))), ng: (t, z) => { if (z > 1) h.replaceChildren(maihyou(man(A.ten[i]) + 1, man(A.ten[i2]))); return `${r + 1}着は、${HITO[i]}です。${kazu(A.ten[i])}点の所を見てください。`; }, sumi: () => put(i, A.mai[i]), ok: r === 1 ? 'はい。次は、3着の人です。' : 'はい。1着の人は、三人を足すと0になる枚数です。' });
      const g = A.mai[0] + A.chip[0]; dai(b, [Z.g, h, toi], o, true);
      kiku(o, toi, [q(1, i2), q(2, i3), { q: '1着の人は、何枚ですか', a: mai(A.mai[i1]), o: yottsu(A.mai[i1], [-A.mai[i3], A.mai[i1] - 2, A.mai[i1] + 2, A.mai[i1] + 4], mai), mae: () => h.replaceChildren(), ng: () => '2着と3着の枚数を足して、プラスにした数です。', sumi: () => put(i1, A.mai[i1]), ok: 'その通りです。最後に、途中のチップを足しましょう。' },
        { q: 'あなたは、チップと合わせて、何枚ですか', a: mai(g), o: yottsu(g, [A.mai[0], A.mai[0] - A.chip[0], g + 1, g - 1, g + 2, g - 2], mai), ng: () => `順位の${mai(A.mai[0])}に、チップの${mai(A.chip[0])}を足しましょう。`, sumi: () => { Z.S[0].v.textContent = `合計 ${mai(g)}`; } }], () => yoshi(b.ok || `合わせて、${mai(g)}です。これで、半荘の精算まで言えました。`));
    },
    mai(b) { dai(b, [maihyou(), ...(b.g || []).map((t) => P('ktoi', t))], null); },
    taku,
  };
  const maihyou = (hi = -1, m2 = 5) => { const g = E('div', 'hten mai' + (m2 > 5 ? ' mai6' : '')), ue = []; for (let k = 6; k <= m2; k++) ue.push(k); if (ue.length > 1) g.style.setProperty('--ue', 7 + ue.length); g.append(E('b', '', '持ち点'), ...['0点以下', '1万未満', '1万台', '2万台', '3万台', '4万台', '5万台', ...ue.map((k) => `${k}万台`)].map((t, i) => E('b', i === hi ? 'hi' : '', t)));
    [['2着', -10], ['3着', -16]].forEach(([n, m]) => g.append(E('b', '', n), ...[-1, 0, 1, 2, 3, 4, 5, ...ue].map((k, i) => E('span', i === hi ? 'hi' : '', k > 5 && m < -10 ? '' : (m + 2 * k > 0 ? '+' : '') + kazu(m + 2 * k))))); return g; };
  const YAKU = ['役牌でロン', 'タンヤオでロン', '役が無い', 'フリテン'];

  // ---- 小さな卓。b：te 13枚、hiku 自分が引く牌、sute 捨てて良い牌、mama 残す訳（牌→文）、hoka 2人の捨て牌（右・左・右・左…）、ri リーチの場面か、aga ロンかツモ、pon ポンできる牌（文は pi 出た時・pa 鳴いた後・pz 捨てた後）、nashi 役が無くてアガれない時の文
  function taku(b) {
    const Z = { te: jun(K(b.te)), t: -1, kawa: [[], [], []], sel: -1, j: 0, h: 0, ri: 0, tome: true, nuki: [], hazure: 0, kugi: new Set(), naki: [] }, hiku = K(b.hiku), hoka = K(b.hoka), sute = new Set(K(b.sute));
    (b.kawa || []).forEach((s, j) => { Z.kawa[j] = K(s).map((k) => ({ k })); });
    const ban = E('div', 'htaku');
    // 左・自分・右の順に置く（番は、自分→右→左）
    const basho = [{ j: 2, n: '左の人' }, { j: 0, n: 'あなた' }, { j: 1, n: '右の人' }].map((x) => { const d = E('div', 'hkawa'), r = E('div'); d.append(E('small', '', x.n), r); ban.append(d); return { ...x, d, r }; });
    const koe = E('div', 'hkoe'), nuki = E('div', 'hnuki'); basho[1].d.append(nuki); ban.append(koe);
    const hand = E('div', 'khand'), w = E('div', 'kbtn'); hand.setAttribute('role', 'group'); hand.setAttribute('aria-label', '手牌');
    const J = jitsu(), utsu = () => { if (J) HAJI_JITSU.taku(box, Z, b); };   // ザンの頁では、本物の卓の上で打つ
    const i = E('div', 'kita'); if (b.dai) i.append(P('kdai', b.dai)); i.append(ban); waku('toi', b.se, [obi(), i, hand, w]); const t0 = oshi;
    const mida = (t) => { const e = i.querySelector('.kdai'); if (e) e.textContent = (T.hitori ? 'ひとりで　' : '') + t; };
    const sasu = () => { hand.classList.remove('sasu'); void hand.offsetWidth; hand.classList.add('sasu'); };   // さわる所は、下の手牌
    const kawa = () => { basho.forEach((x) => { x.r.replaceChildren(...Z.kawa[x.j].map((y, n, A) => { const e = tileEl(y.k * 4, 'kt'), s = E('span', (y.yoko ? 'yoko' : '') + (Z.mae === x.j && n === A.length - 1 ? ' mae' : '')); s.append(e); return s; })); x.d.classList.toggle('ban', Z.te_ban === x.j); }); utsu(); };
    const tefuda = () => { hand.replaceChildren(); [...Z.te.map((k) => [k, '']), ...(Z.t >= 0 ? [[Z.t, 'tsumo']] : [])].forEach(([k, c], n) => { const x = B(c + (Z.sel === n ? ' on' : '') + (Z.kugi.has(n) ? ' kugi' : ''), undefined, () => osu(n, k)); x.disabled = Z.tome; x.append(hai(k, true)); hand.append(x); }); utsu(); };
    const kaku = () => { kawa(); tefuda(); };
    const sakebu = (t) => { koe.textContent = t; koe.classList.remove('deru'); void koe.offsetWidth; koe.classList.add('deru'); };
    const fuda = (t, fn) => { const x = B('kkin hkotae', t, () => { if (mada()) return; fn(); }); w.replaceChildren(x); };
    // 自分が引く
    function hiki() {
      Z.te_ban = 0; Z.mae = -1; Z.t = hiku[Z.j]; const n = Z.j++;
      // 華牌は、卓が抜いて、1枚引き直す（ザンの卓と同じ。人は押さない）
      if (Z.t === 27) { Z.tome = true; kaku(); iu(b.iu[n]); ato(2600, () => { Z.nuki.push(27); Z.t = -1; sakebu('華'); nuki.replaceChildren(E('small', '', '抜いた牌'), te(Z.nuki)); kaku(); ato(1300, hiki); }); return; }
      if (Z.t === 28) { Z.tome = true; kaku(); mida('白ぽっちが来た'); iu(b.pocha, true); ato(3000, () => agari(K(b.poc)[0], 'ツモ')); return; }
      if (Z.ri === 2) { Z.tome = true; kaku(); if (b.aga === 'ツモ' && Z.j === hiku.length) { mida('当たりの牌が来た'); iu('当たりの牌を自分で引いたので、ツモを押してください。', true); fuda('ツモ', () => agari(Z.t, 'ツモ')); return; }
        iu('リーチの後は手を替えられないから、違う牌は、そのまま捨てます。'); ato(1900, () => { Z.kawa[0].push({ k: Z.t }); Z.t = -1; Z.mae = 0; kaku(); hokano(0); }); return; }
      Z.tome = false; if (b.iu && b.iu[n]) iu(b.iu[n]); kaku(); if (n === 0 && !b.ri) sasu(); if (b.ri) { Z.tome = true; kaku(); fuda('リーチ', () => { Z.ri = 1; Z.tome = false; w.replaceChildren(); sengen(); kaku(); }); }
    }
    const sengen = () => { iu(b.sen); mida('手牌から、余った一枚を選ぶ'); sasu(); };
    // 2回外したら、組と頭に分けて並べ直し、余りの1枚を右へ離す。迷った印は残るので、次の問でもう一度確かめる
    function wakete() {
      const f = [...sute][0], h = nuku([...Z.te, Z.t], f), a = machi(h)[0]; let sumi = false; Z.kugi = new Set(); Z.te = [];
      wakeru([...h, a]).forEach((M) => { const L = !sumi && M.includes(a) ? (sumi = true, nuku(M, a)) : M; if (Z.te.length && L.length) Z.kugi.add(Z.te.length); Z.te.push(...L); });
      Z.t = f; tefuda(); hand.classList.add('wake'); chigau('組と頭に分けると、どこにも入らない一枚が、余りです。');
    }
    const PON = b.pon ? K(b.pon)[0] : -1;
    function pon(j) {
      oshi = ima() + 350; Z.kawa[j].pop(); Z.te = nuku(nuku(Z.te, PON), PON); Z.naki.push([PON, PON, PON]); Z.nakiJ = j; sakebu('ポン'); nuki.replaceChildren(E('small', '', '鳴いた牌'), te(Z.naki[0]));
      Z.te_ban = 0; Z.mae = -1; Z.t = -1; Z.tome = false; w.replaceChildren(); iu(b.pa); kaku(); mida('いらない牌を一枚捨てる'); sasu();
    }
    function osu(n, k) {
      if (Z.tome || ima() < t0) return;
      if (!sute.has(k)) { Z.sel = -1; tefuda(); furu(hand.children[n]); if (b.wake && ++Z.hazure > 1) wakete(); else chigau(b.mama(k, Z.te)); return; }
      if (Z.sel !== n) { Z.sel = n; tefuda(); hand.children[n].focus({ preventScroll: true }); if (!Z.sutet) iu('一度さわると選べます。同じ牌をもう一度さわると、捨てます。'); return; }
      const L = Z.te.slice(); if (n < L.length) { L.splice(n, 1); if (Z.t >= 0) L.push(Z.t); } Z.te = jun(L); Z.t = -1; Z.sel = -1; Z.kugi.clear(); hand.classList.remove('wake'); Z.tome = true; Z.sutet = true; Z.kawa[0].push({ k, yoko: Z.ri === 1 }); Z.mae = 0;
      if (Z.ri === 1) { Z.ri = 2; sakebu('リーチ'); mida('当たりの牌を待つ'); basho[1].d.classList.add('bou'); iu('横に向けた牌と千点の棒が、リーチの印です。アガれば棒は戻ります。'); dekita(); kaku(); hokano(2200); return; }
      if (Z.naki.length) { kaku(); iu(b.pz); const x = B('kkin', 'リーチ', () => {}); x.disabled = true; w.replaceChildren(x); hokano(1500); return; }   // 鳴いた手：リーチの釦は押せない
      kaku(); if (Z.j >= hiku.length && PON < 0) { iu(b.ok, true); w.replaceChildren(B('kkin', '次へ', tsugi)); oshi = ima() + 350; return; } hokano(0);
    }
    // 右の人、左の人の順に、引いて捨てる
    function hokano(ma) {
      const hito = (j, fn) => { Z.te_ban = j; Z.mae = -1; kawa(); ato(620, () => { const k = hoka[Z.h++]; Z.kawa[j].push({ k }); Z.mae = j; kawa();
        if (k === PON && !Z.naki.length) { iu(b.pi, true); fuda('ポン', () => pon(j)); return; }
        const ata = (Z.ri === 2 || Z.naki.length) && machi(Z.te, Z.naki.length).includes(k);
        if (ata && b.nashi) { iu(b.nashi); mida('役が無いので、アガれない'); w.replaceChildren(B('kkin', '次へ', tsugi)); oshi = ima() + 900; return; }
        if (ata) { mida('当たりの牌が出た'); iu('当たりの牌が出たので、ロンを押してください。', true); fuda('ロン', () => { Z.kawa[j].pop(); agari(k, 'ロン', j); }); return; } ato(620, fn); }); };
      ato(ma + 250, () => hito(1, () => hito(2, hiki)));
    }
    function agari(k, na0, j) {
      tok++; oshi = ima() + 500; Z.t = -1; Z.mae = -1; Z.agari = { k, poc: b.poc, ron: na0 === 'ロン', G: wakeru([...Z.te, k], Z.naki.length) }; kawa(); sakebu(na0); const g = E('div', 'hgumi agari'); g.append(...[...wakeru([...Z.te, k], Z.naki.length), ...Z.naki].map((L) => te(L, true, L.length === 2 ? 'atama' : '')));
      const m = [...g.querySelectorAll('.hk')].reverse().find((e) => e.querySelector('.t').getAttribute('aria-label') === na(k)); if (m) m.classList.add('atari'); mida(b.poc ? `白ぽっちを${na(k)}として、ツモ` : na0 === 'ロン' ? `${j === 1 ? '右' : '左'}の人が捨てた${na(k)}で、ロン` : `自分で引いた${na(k)}で、ツモ`);
      hand.replaceChildren(g); w.replaceChildren(B('kkin', '次へ', tsugi)); iu(b.ok, true);
    }
    tefuda(); ato(700, hiki);
  }

  // ---- 「ひとりで」の問を作る。答えは全部、上の形の計算で決める
  const ran = (n) => Math.floor(Math.random() * n), kiru = (L) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ran(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KEYS = [...Array(9).keys()].map((i) => 'p' + (i + 1)).concat([...Array(9).keys()].map((i) => 's' + (i + 1)), ['m1', 'm9'], JI, '華'), kaki = (L) => L.map((k) => KEYS[k]).join(' ');
  const SHU = [...Array(27).keys()], yama = () => kiru(SHU.flatMap((k) => [k, k, k, k]));
  const kumi1 = () => { const j = ran(3); if (j < 2) { const a = ran(7) + 9 * ran(2); return [a, a + 1, a + 2]; } const k = ran(27); return [k, k, k]; };
  // 組4つと頭1つの14枚。どの牌も4枚まで、対子の多い手（七対子にも見える手）は除く
  function kansei() { for (;;) { const a = ran(27), L = [kumi1(), kumi1(), kumi1(), kumi1()], A = [...L.flat(), a, a], c = SHU.map((k) => A.filter((x) => x === k).length); if (Math.max(...c) < 4 && L.filter((x) => x[0] === x[2]).length < 3 && c.filter((x) => x > 1).length < 5) return A; } }
  const nuku = (L, k) => { const a = L.slice(); a.splice(a.indexOf(k), 1); return a; };
  const tsukuru = {
    kao() {
      const n = ran(3), [na1, e, ng] = [['筒子', '丸の絵', '筒子は、丸の絵の牌です。'], ['索子', '竹の絵', '索子は竹の絵だけど、一番だけは鳥の絵です。'], ['字牌', '字だけ', '字牌は七種類だけで、萬の字がある牌は、萬子です。']][n], g = n === 2 ? 3 : n;
      const A = kiru(SHU.filter((k) => nakama(k) === g)).slice(0, 3 + ran(2)), Z = kiru(SHU.filter((k) => nakama(k) !== g)); if (n === 1 && !A.includes(9)) A[0] = 9; const m = n === 2 ? [18 + ran(2)] : [], hoka = [...m, ...Z.filter((k) => !m.includes(k))].slice(0, 8 - A.length);
      return { t: 'sagasu', dai: `${na1}を、全部さわる`, se: `では、一人でどうぞ。${na1}を、全部さわってください。`, L: kaki(kiru([...A, ...hoka])), a: kaki(A), ok: `全部見つかりました。${na1}は${e}の牌です。`, ng };
    },
    kumi() {
      const O = [], N = [], put = (T0, L) => { const k = jun(L).join(); if (!T0.some((x) => x.join() === k)) T0.push(jun(L)); };
      while (O.length < 3) put(O, kumi1());
      const dame = [() => { const a = ran(7); return [a, a + 1, a + 11]; }, () => { const a = ran(6) + 9 * ran(2); return [a, a + 1, a + 3]; }, () => { const a = 20 + ran(5); return [a, a + 1, a + 2]; }, () => { const a = ran(8) + 9 * ran(2); return [a, a, a + 1]; }, () => { const a = 9 * ran(2); return [a, a + 7, a + 8]; }];
      kiru(dame).slice(0, 3).forEach((f) => put(N, f()));
      return { t: 'mikiwame', dai: '組を全部さわる', se: 'では、一人でどうぞ。組になっている物だけを、選んでください。', G: kiru([...O, ...N]).map(kaki), ok: 'はい、全部見つかりました。組の形は、もう見分けられますね。' };
    },
    agari() {
      for (;;) { const A = kansei(), a = A[ran(14)], h = nuku(A, a), W = machi(h); if (W.length > 2) continue;
        const chika = kiru([...new Set(h.flatMap((k) => [k, k - 1, k + 1]))].filter((k) => k >= 0 && k < 27 && !W.includes(k) && h.filter((x) => x === k).length < 4)).slice(0, 3); if (chika.length < 3) continue;
        return { t: 'ateru', dai: '分けて数える', se: 'ここからは、分けずに並べます。組を見つけながら探してください。', h: kaki(h), o: kaki(kiru([a, ...chika])), ok: '組に分けると、こうなります。よく見つけましたね。', ng: '組に分けて並べ直したので、「？」に入る牌を探してみましょう。' }; }
    },
    hiku() {
      for (;;) { const A = kansei(), a = A[ran(14)], h = nuku(A, a), W = machi(h); if (W.length > 3 || (W.length < 2 && ran(3))) continue;
        const chika = kiru([...new Set(W.flatMap((k) => [k - 1, k + 1, k - 2, k + 2, k - 3, k + 3]).concat(h))].filter((k) => k >= 0 && k < 27 && !W.includes(k) && h.filter((x) => x === k).length < 4)).slice(0, 6 - W.length); if (chika.length + W.length < 5) continue;
        return { t: 'ateru', dai: '当たりを全部', se: '聴牌の手です。来れば形がそろう牌を、一人で全部見つけてください。', h: kaki(h), o: kaki(kiru([...W, ...chika])), toi: '来たら形がそろう牌を、下で全部さわる', ok: 'はい、当たりは、これで全部です。よく見つけましたね。', ng: '組に分けて並べ直したので、「？」に入る牌を考えましょう。' }; }
    },
    // 表示牌を見て、ドラと赤い5と華牌を全部さわる。まぎれ（表示牌と同じ牌、1つ前、2つ先）を必ず混ぜる
    omake() {
      const h = ran(27), d = tsugiHai(h), aka = kiru([4, 13]).slice(0, ran(3)), A = [d, ...(ran(3) ? [] : [d]), ...aka.filter((k) => k !== d), ...Array(ran(3)).fill(27)], oma = (k) => k === d || k === 4 || k === 13 || k === 27;
      const mae = SHU.find((k) => tsugiHai(k) === h), Z = [...new Set([h, mae, tsugiHai(d), ...kiru(SHU)])].filter((k) => !oma(k)).slice(0, 8 - A.length), n = A.reduce((x, k) => x + (k === d) + (k === 4 || k === 13 || k === 27), 0);
      return { t: 'sagasu', dai: '下のおまけの牌を、全部さわる', se: 'では、一人でどうぞ。ドラと赤い5と華牌を、全部さわってください。', hyou: kaki([h]), L: kaki(kiru([...A, ...Z])), a: kaki([...new Set(A)]), ok: A.includes(d) && (d === 4 || d === 13) ? `赤い5がドラでもあるので、一枚で二翻になり、合わせて${KAN[n - 1]}翻です。` : `全部見つかりました。アガれば、${KAN[n - 1]}翻増えます。`, ng: (k) => (k === h ? 'それは表示牌と同じ牌です。ドラは、その次の牌です。' : k === mae ? 'それは一つ前の牌です。ドラは、表示牌の次の牌です。' : 'それはおまけの牌ではないので、表示牌の次を考えてみましょう。') };
    },
    // アガれるか、訳まで選ぶ。鳴いた手だけ（鳴いていない手は、ほかの役が付く事がある）。ほかの役が付く形は出さない
    yaku() {
      const ba = '東南'[ran(2)], jib = '東南西'[ran(3)], kotae = ran(4), hai19 = (k) => k > 17 || k % 9 === 0 || k % 9 === 8, yh = (k) => k > 22 || k === 20 + JI.indexOf(ba) || k === 20 + JI.indexOf(jib);
      for (;;) {
        const G = [kumi1(), kumi1(), kumi1(), kumi1()], at = ran(27), A = [...G.flat(), at, at], c = SHU.map((k) => A.filter((x) => x === k).length), ko = G.filter((x) => x[0] === x[2]); if (Math.max(...c) > 4 || !ko.length || ko.length > 2 || c.filter((x) => x > 2).length > 2) continue;   // 三つ並びの三枚ずつ（対々和にも読める形）も除く
        const ji3 = ko.filter((x) => x[0] > 19), y = ji3.some((x) => yh(x[0])), tan = !A.some(hai19); if (ji3.length > 1 || (kotae === 0 ? !y : kotae === 1 ? !tan : kotae === 2 ? y || tan : !(y || tan))) continue;
        if (!A.some((k) => k < 9) || !A.some((k) => k > 8 && k < 18) || [0, 9].some((z) => c.slice(z, z + 9).every((x) => x)) || !A.some((k) => k < 18 && k % 9 > 2 && k % 9 < 6)) continue;   // 染め手・一気通貫・全帯の形を除く
        const N = ko.slice(0, ko.length > 1 && ran(2) ? 2 : 1), T0 = [...G.filter((x) => !N.includes(x)).flat(), at, at], a = T0[ran(T0.length)], h = nuku(T0, a), W = machi(h, N.length), Y = yama(); [...A].forEach((k) => Y.splice(Y.indexOf(k), 1));
        const S = Y.filter((k) => !W.includes(k)).slice(0, 6), f = Y.find((k) => W.includes(k)); if (kotae === 3) { if (f === undefined) continue; S[ran(6)] = f; }
        const kaze = ji3[0] && !yh(ji3[0][0]) ? na(ji3[0][0]) : '', j3 = ji3[0] && yh(ji3[0][0]) ? na(ji3[0][0]) : '';
        return { t: 'hantei', dai: 'アガれますか', se: '捨て牌、字牌の三枚、2から8だけ、の順に見ると分かりやすいですよ。', te: kaki(h), naki: N.map(kaki), a: kaki([a]), sute: kaki(S), ba, jib, kotae,
          ok: [`${j3}が三枚あります。役牌で、アガれます。`, '全部2から8なので、タンヤオでアガれます。', '形はそろっても、役が無いので、ロンの釦は出ません。', '当たりの牌を自分で捨てているから、人の牌ではアガれません。'][kotae],
          ng: (i) => (kotae === 3 ? '自分の捨て牌を見ましょう。当たりの牌が、混ざっていませんか。' : i === 3 ? '自分の捨て牌に当たりは無いので、手の中を見ましょう。' : i === 2 ? '役があります。字牌の三枚か、全部が2から8かを見ましょう。' : i === 1 ? '1か9か字の牌が入っているので、タンヤオになりません。' : kaze ? `${kaze}は、場の風でも自分の風でもないので、役牌になりません。` : '字牌の三枚が無いので、役牌ではありません。') };
      }
    },
    // リーチからアガリまで。聴牌になる捨て方が1種類だけの手を選ぶ
    riichi() {
      for (;;) { const A = kansei(), a = A[ran(14)], h = nuku(A, a), W = machi(h); if (W.length > 3) continue;
        const Y = yama(); h.forEach((k) => Y.splice(Y.indexOf(k), 1)); const f = Y.find((k) => !W.includes(k)), t14 = [...h, f], ok = [...new Set(t14)].filter((k) => machi(nuku(t14, k)).length); if (ok.length !== 1 || ok[0] !== f) continue; Y.splice(Y.indexOf(f), 1);
        const hz = Y.filter((k) => !W.includes(k)), at = Y.filter((k) => W.includes(k)); if (!at.length) continue; const ron = ran(2), i = ran(13), hk = h[i], te0 = [...h.slice(0, i), ...h.slice(i + 1), f];   // 引いた牌が余る牌とは限らないように、手の中の1枚を「いま引いた牌」にする
        return { t: 'taku', dai: 'リーチからアガリまで', se: 'では、一人でどうぞ。初めて見る手で、アガリまで打ってみましょう。', te: kaki(te0), kawa: [0, 1, 2].map(() => kaki(hz.splice(0, 3))), hiku: kaki([hk, hz.pop(), ...(ron ? [] : [at[0]])]), sute: KEYS[f], wake: 1, mama: () => 'それだと聴牌にならないので、組と頭を数えてみましょう。',
          hoka: kaki([hz.pop(), hz.pop(), hz.pop(), ron ? at[0] : hz.pop()]), ri: 1, aga: ron ? 'ロン' : 'ツモ', iu: ['一枚捨てれば聴牌なので、リーチを押してください。'], sen: '組と頭を数えて、いらない一枚を選んでください。', ok: ron ? 'ロンです。人が捨てた当たりの牌で、アガリました。' : 'ツモです。当たりの牌を自分で引いて、アガリました。' }; }
    },
  };

  // 九の「ひとりで」：本物のザンの卓で、エンジンが打ったアガリ。初めの組は、裏ドラが2枚以上の物（チップは、乗った数だけ）
  const AGARI = '000000 リーチ;2256678abcmmm;;7;0;c|000000 一盃口;01255677bbeee;;6;p;|000000 役牌北 役牌發;02779ab;nnn,ppp;1;5;|000000 役牌北;22266abceg;nnn;f;h;|000000 役牌南;123aaefgkk;lll;k;5;|000000 役牌東;0002377abc;kkk;1;e;|000000 役牌發 役牌中;11199ab;ppp,qqq;c;4;|000000 役牌發;55567abcee;ppp;8;i;|000011 リーチ 一発;012678abcegii;;f;l;a|000100 リーチ 役牌中;22456678cccqq;;q;k;r|000100 役牌中;22defgg;lll,qqq;g;r;|000100 役牌發;3467899efg;ppp;2;m;|000100 役牌白;111cdefghh;ooo;h;3;|000100 役牌西;00aabcdhhh;mmm;a;e;|000101 リーチ;12345abcggmmm;;6;d;b|000110 役牌南;01122bcdii;lll;3;7;|000110 役牌白 混一色2;abcdeefgkk;ooo;c;4;|000120 リーチ 平和;012234567bcgg;;a;7;g|000200 リーチ 一発;224568889bbcd;;a;q;i|000200 一盃口;445566acfghjj;;b;q;|000200 役牌中;459abcdekk;qqq;3;o;|000200 清一色5;abbccddehh;ggg;9;i;|000201 リーチ;01234abcdefll;;2;g;b|000210 リーチ 七対子2;15588ddgghhmm;;1;k;1|000210 役牌中;223449abkk;qqq;3;i;|000211 リーチ 平和;456678bcdefjj;;a;l;a|000211 リーチ;569abcdegggnn;;4;j;a|000212 リーチ 七対子2;11244bbcchhii;;2;7;3|000310 対々和2;444aahhlll;bbb;a;8;|000311 リーチ 一発 平和;01244679abbcd;;8;n;h|000313 リーチ 一発;44555deefffgh;;g;8;e|000313 リーチ 一盃口;234aaddeeffpp;;a;h;9|000330 役牌中;1234cde;qqq,777;4;9;|000410 リーチ 平和 一盃口 タンヤオ;45566abcddefg;;4;o;g|000410 役牌發 混一色2;aaabbcdepp;ddd;p;0;|001100 役牌中;1168cdefgh;qqq;7;7;|001101 リーチ 平和;012456abfghjj;;9;4;h|001110 リーチ 一発;01234599bbbii;;i;0;n|001111 リーチ 一発;12456abcefgoo;;3;0;0|001111 リーチ 平和;123567cdefgkk;;b;5;r|001200 リーチ 一発 平和;012456bcdefii;;a;1;q|001202 リーチ;34556bcdjjjmm;;7;2;l|001210 役牌白;1134bcd;ooo,iii;5;2;|001220 リーチ 一発 平和;23456cdeefgll;;1;1;m|001221 リーチ;345678abcdepp;;9;7;2|001230 リーチ 平和;23456bcdefghh;;7;c;n|001410 役牌東;34678pp;kkk,ddd;2;5;|002100 リーチ;222679abcdekk;;8;n;p|002200 タンヤオ;3356cdeefg;111;4;2;|002310 役牌北 役牌白;11567dd;nnn,ooo;d;0;|002320 リーチ;234456bcdggjj;;g;i;l|003110 役牌白 混一色2;99cdellooo;ggg;9;q;|003120 リーチ 一発;01288deffghqq;;8;7;i|003200 役牌東;456bchh;kkk,fff;d;e;|010000 役牌南;12aa;jjj,lll,eee;0;f;|010000 役牌發 チャンタ;889abqq;ppp,hhh;8;l;|010000 役牌西;fghiimm;bbb,888;m;b;|010010 リーチ ツモ;229abeffghmmm;;g;6;7|010010 役牌中;000567abjj;qqq;9;b;|010020 役牌南;aagh;iii,lll,kkk;f;3;|010100 リーチ ツモ 平和 一気通貫2;01234567999ab;;8;r;j|010100 リーチ ツモ 役牌北 役牌白 混一色3;bcdfgnnnooopp;;h;2;i|010100 リーチ 一発 ツモ 役牌白;567bcdefgnnoo;;o;9;9|010100 役牌中;0155deeffg;qqq;2;i;|010100 役牌北 役牌白;34678hh;ooo,nnn;2;d;|010100 役牌北;33678bc;nnn,hhh;d;i;|010100 役牌發;000456ccfg;ppp;h;0;|010100 役牌白;123degg;kkk,ooo;c;h;|010101 リーチ ツモ 平和;00123679abcde;;5;m;0|010110 リーチ 一発 ツモ;8889aabbcefhh;;d;n;o|010110 役牌中;345befg;qqq,999;b;m;|010110 役牌南2;23deffflll;999;1;n;|010120 役牌發 混一色2;01234pppqq;000;5;6;|010200 リーチ 一発 ツモ;345aabbbcdegh;;f;6;7|010201 リーチ ツモ;12233499delll;;c;a;c|010210 リーチ 一発 ツモ 平和;1235699bcddef;;7;k;g|010210 リーチ 一発 ツモ 役牌南 役牌白;678ddeflllooo;;g;i;b|010211 リーチ 一発 ツモ 平和;01234abcdefii;;5;n;4|010212 リーチ ツモ 七対子2;22669aaddeenn;;9;e;5|010300 リーチ 一発 ツモ 平和;01245678ddfgh;;6;j;a|010300 役牌北;4467def;mmm,nnn;5;2;|010310 リーチ ツモ 平和 一盃口;33445567778cd;;e;i;q|010320 清一色5;abcddefffg;hhh;d;j;|010321 リーチ ツモ;23334cddeefhh;;h;l;1|010420 タンヤオ;22234aaefg;ddd;5;5;|011000 リーチ ツモ 役牌白;12399efjjjooo;;g;d;m|011100 リーチ ツモ;23478abcefgjj;;6;6;j|011100 役牌發;12355678de;ppp;f;2;|011100 役牌西;defgghhhmm;222;m;d;|011101 リーチ ツモ;22278aacdefgh;;6;b;6|011101 リーチ 一発 ツモ;0126789abefnn;;d;a;8|011110 リーチ 一発 ツモ 役牌發;01256788defpp;;p;d;l|011110 リーチ 一発 ツモ;567bcdeefgmmm;;h;b;j|011200 役牌發;456bcdefhh;ppp;a;e;|011210 リーチ ツモ;456888abcdell;;c;a;o|011211 リーチ ツモ 平和;01223456efghh;;4;0;5|011220 役牌西 役牌白;456bbdefmm;ooo;m;c;|011400 リーチ 一発 ツモ;445559abdefgg;;4;9;2|011420 役牌中;45699dddfg;qqq;e;3;|012101 リーチ ツモ;345567abcegjj;;f;i;f|012110 リーチ ツモ;01277abbcdeee;;c;6;g|012210 リーチ ツモ 七対子2;66aaddffgghqq;;h;e;j|013010 役牌北;666efgh;nnn,777;h;m;|013300 役牌發 役牌中;33346ddppp;qqq;5;o;|100000 リーチ;00567889abfgh;;0;3;m|100000 役牌中;1999eeffgg;qqq;1;8;|100000 役牌發 チャンタ;128899aabb;ppp;0;d;|100000 役牌發;1255678efg;ppp;0;m;|100000 役牌白;12abcee;lll,ooo;3;7;|100002 リーチ 一発 小車輪6;001177mmnoopp;;n;2;6|100010 役牌東2 役牌白 役牌中 対々和2;22hhooo;kkk,qqq;h;f;|100010 役牌白;119abccefg;ooo;1;i;|100020 役牌中;57ll;999,ccc,qqq;6;n;|100100 リーチ 一盃口;0011223378cde;;6;4;3|100100 リーチ 平和;3466678abcefg;;5;r;c|100100 リーチ;0123588efgjjj;;4;9;a|100100 役牌中;2256bcdfgh;qqq;7;l;|100100 役牌發;678aadffgh;ppp;e;n;|100100 役牌白;345bcff;ooo,hhh;a;1;|100101 リーチ;11234779abfgh;;1;5;3|100102 リーチ 一発;5679adeffghii;;b;r;e|100110 リーチ;11122567cdefg;;h;3;a|100111 リーチ 役牌發;11678bcdhhppp;;h;9;a|100111 リーチ;23567bcdefgkk;;1;m;c|100120 リーチ 一盃口;122334eeffgoo;;g;j;9|100201 リーチ;3455799deffgh;;6;m;d|100210 リーチ 一発 平和;345abcdeeffll;;g;h;q|100210 役牌東2;23345bb;iii,kkk;4;h;|100210 役牌白 混一色2;0133344;ooo,777;2;h;|100211 リーチ 一盃口;55667888ddefg;;7;g;e|100211 リーチ 役牌發;22345678bcdpp;;p;e;b|100211 リーチ;01223466aaacd;;b;j;b|100300 リーチ 一発 平和 タンヤオ;234455667aabc;;d;8;f|100300 リーチ 平和 タンヤオ;2233445abcdef;;2;7;p|100311 リーチ 一発 平和;44556bcdfghmm;;3;j;e|100322 リーチ タンヤオ;123456cccddef;;g;7;c|100411 リーチ;456999dddffgh;;e;8;f|100420 リーチ 役牌發;456bbccdddppp;;c;l;6|101010 リーチ 平和;0129abcceffgh;;g;8;m|101013 リーチ 役牌發 三暗刻2;333669aeeeppp;;b;9;o|101100 役牌東;222abcdfkkkqq;;e;c;|101110 リーチ;01235679abbcd;;0;1;j|101110 役牌北;22333abcde;nnn;9;h;|101111 リーチ;01245aaaefgqq;;6;3;d|101210 リーチ 一発 平和 タンヤオ;23456aabcdefg;;7;2;j|101210 役牌白 役牌中 混一色2;3445677;ooo,qqq;5;r;|101220 役牌北 役牌白;01244hh;nnn,ooo;h;1;|102001 リーチ 一発 役牌白;000678acffooo;;b;e;a|102010 役牌中;0023aabbcc;qqq;1;a;|102110 役牌北 役牌白 混一色2;99defmmnnn;ooo;9;l;|102120 役牌中;12355defii;qqq;5;j;|102311 リーチ;02234678abcdd;;1;c;b|102320 リーチ;6789adddefghh;;b;g;i|102330 リーチ 平和;34456678aacde;;2;9;l|103100 リーチ タンヤオ;12355577ccdef;;c;b;o|103410 リーチ;239abcccdddef;;4;c;i|110000 リーチ ツモ;1288abcfghjjj;;3;k;4|110000 役牌中;33567aa;qqq,bbb;a;i;|110000 役牌白;abcefghjjj;ooo;h;r;|110002 リーチ 一発 ツモ;012566778bbmm;;b;h;6|110010 リーチ ツモ;23888abcfghnn;;1;i;p|110010 役牌發;57eefffppp;iii;6;n;|110100 リーチ ツモ 一気通貫2;0129abcdeghii;;f;r;k|110100 役牌中;678bcfffmm;qqq;d;j;|110100 役牌發;1256667bcd;ppp;3;n;|110100 役牌白;003339abcd;ooo;b;m;|110101 リーチ ツモ;33678aaabcdeg;;f;o;d|110110 リーチ ツモ 平和 一気通貫2;01234678abcff;;5;l;k|110110 役牌北;22678bc;mmm,nnn;d;q;|110111 リーチ ツモ;13567888bcdff;;2;i;c|110112 リーチ ツモ 役牌發;012456777eepp;;p;i;d|110120 役牌白 混一色2;3334567ooo;lll;2;9;|110120 役牌白;1237bcd;ooo,555;7;7;|110200 リーチ ツモ;0044678abciii;;0;n;n|110200 リーチ 一発 ツモ;23456efghhhll;;4;8;r|110201 リーチ 一発 ツモ;4566789abdepp;;c;r;a|110210 リーチ ツモ;00033678bcdde;;f;q;m|110301 リーチ ツモ;12444567cccll;;0;h;6|110302 リーチ ツモ 三暗刻2;345666888cccd;;d;i;c|110310 役牌中;44555678de;qqq;c;g;|110310 役牌北;56788fg;nnn,444;e;b;|110311 リーチ ツモ 一盃口 タンヤオ;13456ccddeegg;;2;o;3|110411 リーチ 一発 ツモ;4477abccdelll;;4;j;c|110430 リーチ ツモ 平和;12344ccddefgh;;b;o;5|111000 リーチ ツモ;33368abcefgqq;;7;b;q|111000 役牌北;12355bcnnn;eee;a;a;|111010 役牌中;889bfff;jjj,qqq;a;9;|111010 役牌北;555aabbbfg;nnn;h;r;|111100 リーチ ツモ 平和 一盃口;01266778ccdef;;8;e;m|111100 リーチ 一発 ツモ 役牌中;01122355bcdqq;;q;2;e|111100 リーチ 一発 ツモ;12345bbbefgmm;;3;4;i|111100 役牌發;01245efghh;ppp;6;0;|111101 リーチ ツモ;01278bcdeeefg;;6;b;7|111110 リーチ ツモ 役牌發;3459abefmmppp;;g;4;0|111200 リーチ ツモ 平和;3455abbccdfgh;;5;9;8|111201 リーチ 一発 ツモ;000459abdefff;;6;d;c|111211 リーチ ツモ;34678bcdgggkk;;2;7;1|111220 リーチ ツモ 平和;01223345bcdii;;1;b;l|111310 リーチ ツモ;246789abddefg;;3;e;8|111311 リーチ ツモ 平和;1245699cddeef;;3;3;3|111330 役牌北;23678ddfgh;nnn;4;6;|112020 リーチ 一発 ツモ 平和 一盃口;01122356677hh;;5;g;h|112210 リーチ ツモ 七対子2;22466aabbffii;;4;3;8|112220 リーチ ツモ;234779abcdeff;;7;r;0|113100 役牌東2 混一色2;cdekkpp;hhh,mmm;k;l;|113110 リーチ 一発 ツモ;124569abhhhjj;;3;g;j'.split('|'), agariKara = (f) => { const L = AGARI.filter((x) => f(agariYomu(x))); return L[ran(L.length)]; };
  Object.assign(tsukuru, {
    tenKo: () => ({ t: 'ten', dai: '何点ですか', se: 'ここからは、表を見ずに一人で。子がロンしました。', x: agariKara((a) => !a.oya && !a.tsu && !a.chip), s: ['han', 'ten'] }),
    tenZen: () => { const o = ran(2), t = ran(2); return { t: 'ten', dai: '何と申告しますか', se: 'では、一人でどうぞ。親と子の、どちらの行かを見てください。', mi: 2, x: agariKara((a) => a.oya === o && a.tsu === t), s: ['han', 'sin'] }; },
  });

  // 十・十一の「ひとりで」：本物のザンの卓で、エンジンが打った局と半荘
  const UKE = 'R,0,0,2,6,0,0,000,0|R,0,2,1,10,2,0,011,0|R,1,1,2,3,0,0,001,0|T,1,1,9,2,1,0,100,0|R,1,1,2,6,2,0,011,1|R,1,2,0,3,3,0,001,1|T,2,0,9,9,0,0,101,4|R,0,0,1,3,0,0,110,0|T,0,2,9,4,1,0,010,0|T,1,0,9,5,0,0,000,0|T,2,1,9,7,0,0,011,3|R,0,1,0,4,0,0,111,0|R,2,0,2,5,0,0,100,1|R,0,2,1,4,0,0,011,1|T,1,2,9,10,0,0,001,2|T,2,0,9,6,0,0,101,1|R,0,1,0,8,0,0,111,1|T,1,1,9,8,0,0,010,1|R,0,1,0,2,0,0,000,0|T,1,0,9,7,0,0,101,1|R,2,0,2,4,1,0,100,1|T,0,0,9,3,0,0,000,0|R,1,1,2,3,0,0,010,1|T,1,0,9,1,1,0,001,0|T,2,0,9,8,0,0,101,2|T,0,1,9,9,0,0,010,3|R,1,2,0,2,0,0,001,1|R,2,2,1,7,0,0,000,0|T,2,1,9,6,1,0,010,0|R,0,1,0,3,0,0,011,1|R,2,2,0,4,0,0,000,0|R,2,0,1,4,1,0,100,1|R,0,0,2,5,0,0,000,0|R,0,1,0,6,1,0,100,0|T,1,2,9,6,0,0,000,0|T,2,2,9,9,0,0,001,1|R,2,1,2,5,1,0,000,0|R,0,2,1,4,0,0,001,0|R,1,1,0,5,0,0,010,1|R,0,1,2,10,0,0,011,2|T,0,0,9,6,0,0,110,3|R,0,0,1,5,1,0,010,0|T,0,0,9,6,2,0,101,0|R,0,0,2,5,3,0,100,0|R,1,1,0,6,1,0,010,0|T,2,2,9,5,0,0,000,0|T,2,2,9,5,1,0,101,0|R,2,1,2,2,2,0,000,0|R,0,0,2,5,0,0,100,2|T,0,2,9,3,2,0,010,0|T,0,1,9,5,1,0,100,0|T,2,2,9,7,0,0,111,1|T,2,1,9,4,1,0,000,0|T,0,0,9,4,0,0,000,0|R,0,1,0,3,1,0,000,0|R,2,1,0,3,1,0,010,0|T,0,0,9,5,1,0,100,1|T,0,0,9,8,2,0,101,1|T,2,2,9,7,0,0,000,0|T,1,1,9,1,0,0,001,0|R,1,2,1,2,1,0,000,0|R,1,2,0,2,1,0,101,0|R,2,0,1,6,1,1,101,0|T,1,2,9,10,1,0,011,0|T,1,2,9,5,1,0,101,2|R,2,2,0,5,1,0,101,0|R,2,1,0,6,2,0,010,2|T,2,2,9,10,1,0,101,1|R,2,1,2,3,2,0,010,1|T,1,0,9,3,1,0,100,0|R,1,1,0,8,1,0,010,3|R,1,1,2,5,2,0,011,0|R,1,0,2,3,3,0,100,0|T,2,0,9,7,1,2,101,2|T,1,0,9,2,2,1,000,0|R,2,2,0,3,1,0,100,0|R,2,0,1,10,2,0,100,3|T,1,1,9,9,1,0,011,3|R,2,1,2,5,3,1,001,0|R,2,1,2,6,1,0,000,0|T,0,0,9,5,2,0,101,0|T,0,1,9,8,3,0,110,2|R,1,1,0,3,1,0,000,0|T,1,0,9,8,2,0,101,1|T,2,0,9,7,1,0,100,2|R,2,2,1,6,1,0,001,3|T,0,0,9,3,2,0,000,0|R,0,0,1,5,3,0,000,0|T,1,1,9,10,1,0,010,3|T,1,0,9,3,2,0,000,0|T,0,1,9,7,2,0,010,0|T,0,1,9,9,1,1,010,2|T,0,0,9,6,1,0,100,0|T,1,2,9,9,3,0,001,4|T,0,1,9,5,2,0,010,1|R,2,1,0,3,1,1,010,0|T,2,2,9,8,1,0,011,0|T,2,1,9,7,2,0,110,1|R,0,1,2,5,2,0,001,0|T,0,1,9,9,2,0,010,1|T,0,2,9,7,1,1,101,1|R,0,0,2,2,2,0,100,0|R,0,0,1,4,3,0,010,0|R,1,0,2,3,2,0,100,0|R,0,0,2,5,1,1,000,0|T,1,0,9,6,3,1,110,1|R,1,1,2,4,2,0,110,1|R,0,0,2,6,1,2,000,0|T,2,1,9,10,1,1,010,1|R,1,0,1,5,3,1,000,0|T,2,2,9,6,2,0,101,0|R,0,2,1,8,1,1,100,0|R,0,0,2,4,1,1,010,0|T,1,1,9,5,1,2,001,0|T,0,0,9,5,3,0,000,0|T,2,2,9,5,1,2,011,0|R,0,1,0,6,3,2,010,1|R,2,2,0,6,2,2,100,0|T,2,2,9,4,2,0,010,0|T,1,1,9,9,1,2,110,0'.split('|'), OWA = '52,85,13,-2,6,-4|36,69,45,-1,-1,2|51,65,34,-1,6,-5|20,32,98,1,0,-1|78,44,28,3,0,-3|32,49,69,0,0,0|59,24,67,1,-4,3|31,72,47,-3,3,0|56,66,28,0,1,-1|58,65,27,1,0,-1|20,44,86,0,1,-1|35,76,39,1,1,-2|39,110,1,-3,9,-6|23,52,75,3,-3,0|84,46,20,-2,4,-2|81,32,37,-3,4,-1|39,73,38,-2,5,-3|30,72,48,-2,4,-2|49,29,72,3,-3,0|35,94,21,-11,22,-11|39,22,89,-4,-3,7|12,58,80,-1,1,0|33,63,54,-2,-2,4|22,40,88,-4,0,4|50,28,72,-1,-2,3|39,68,43,3,0,-3|45,36,69,5,-4,-1|108,38,4,7,-1,-6|26,75,49,0,2,-2|52,34,64,-2,-3,5|77,45,28,1,-3,2|47,37,66,-1,0,1|34,73,43,0,1,-1|91,43,16,5,-2,-3|48,64,38,-1,4,-3|51,47,52,1,-1,0|15,21,114,-3,1,2|50,65,35,0,0,0|2,35,113,-4,1,3|19,35,96,2,-1,-1'.split('|');
  Object.assign(tsukuru, {
    ukeru: () => { const se = 'では、一人でどうぞ。誰が親で、誰がアガったかを、先に見ましょう。'; if (!ran(5)) { const n = ran(3), t = ran(2); return { t: 'uke', dai: '点の動き', se: 'では、一人でどうぞ。流局です。聴牌の人を数えてください。', tp: [0, 1, 2].map((i) => (i === n ? t : 1 - t)) }; } const t = 'RT'[ran(2)], hon = ran(3) > 0, L = UKE.filter((x) => x[0] === t && (x.split(',')[5] !== '0') === hon); return { t: 'uke', dai: '点の動き', se, x: L[ran(L.length)] }; },
    owari: () => ({ t: 'owa', dai: '半荘の精算', se: 'では、一人でどうぞ。初めに、三人の点を見て、順位を付けます。', x: OWA[ran(OWA.length)] }),
  });

  // 十二の「ひとりで」：本物のザンの卓の、一人だけがリーチしている番
  const GEN = '1 2m9 0m9 1北 2北 0s1 1p4 2西 0p2 1s9* 2中/p5 p5 p6 s3 s4 s4 s5 s8 s9 m1 m1 南 西 西|1 1發 2m9 0發 1s5 2北 0南 1p9* 2白 0白 1s2 2北 0西 1m9 2p9 0s5 1s6 2s6 0發 1北 2s8/p1 p1 p2 p3 p5 p6 s1 s6 s7 s7 m1 東 東 西|1 0發 1m9 2發 0m1 1東 2m1 0m1 1西 2m9 0西 1s1 2東 0東 1p4 2南 0中 1p3 2s9 0m9 1p5 2s3 0s1 1p7 2s1 0p5 1s9* 2p4/p1 p2 p3 p8 p9 p9 s3 s4 s5 s7 s7 白 白 白|2 0m1 1北 2南 0中 1發 2發 0中 1發 2s1 0m1 1p7 2p1* 0p1 1s1 2南 0p1 1m9 2m9 0m9 1東 2p8/p2 p3 p3 s2 s2 s2 s4 s5 s7 s7 s8 s9 s9 東|1 1m9 2s1 0南 1s1 2p9 0西 1發 2發 0白 1p7 2p8 0白 1南* 2西/p1 p1 p2 p3 p3 p4 p4 p6 p8 p8 s2 s3 s4 發|1 1m1 2m1 0m1 1北 2北 0s1 1發 2m9 0南 1p1 2m9 0s9 1s9 2西 0m1 1p5* 2東/p1 p2 p2 p3 p4 p6 p8 p8 p9 s5 s6 s6 s8 s8|1 2m1 0m9 1東 2東 0東 1西 2m1 0m9 1白* 2中/p2 p3 p6 p9 s1 s2 s4 s5 s5 s6 s8 西 西 中|1 2m9 0m9 1中 2m9 0p9 1p9 2西 0p8 1西 2s9 0發 1s8 2發 0m9 1p6* 2北/p1 p2 p3 p3 p4 p4 p6 s1 s3 s5 s7 s9 東 東|2 0西 1m1 2南 0p9 1南 2中 0中 1中 2s9 0p5 1白 2p9 0p1 1中 2s3* 0北 1m1 2北 0s1 1m9 2p3 0東 1m9 2p6 0東 1s1 2s6/p5 p8 s2 s2 s3 s4 s4 s5 s6 s6 s7 s8 西 發|1 2m1 0s1 1北 2西 0m1 1西 2s2 0s8 1m9 2s2 0發 1發* 2東 0南 1東 2p1/p1 p4 p4 p5 p5 s3 s4 s5 東 南 白 白 中 中|2 2m9 0西 1m9 2西 0東 1西 2南 0s1 1東 2北 0發 1m1 2白 0白 1s9 2中 0p1 1p8 2s3 0s7 1m1 2p2* 0m9 1南 2s9/p3 p4 p8 p8 s2 s3 s4 s4 s5 s5 s6 s7 s8 東|1 2m9 0m1 1s1 2北 0s1 1中 2東 0東 1中 2s2 0中 1北 2m9 0南 1p5* 2南/p2 p2 p3 p3 p4 p5 s4 s8 m9 m9 北 北 白 白|1 0白 1東 2東 0s1 1p2 2m1 0中 1發 2中 0p9 1p2 2s9 0s7 1s2 2北 0s2 1p2 2p8 0東 1s7 2s2 0m9 1p9* 2發 0白 1北 2發 0西 1s7 2s9/p2 p3 p5 p6 p6 p7 p7 p7 p8 s4 s4 s5 s8 s8|2 1m1 2南 0南 1p9 2北 0s1 1白 2中 0西 1中 2p9 0北 1發 2白 0東 1s1 2西 0p9 1p9 2s9 0北 1中 2s9 0發 1s9 2s8 0南 1南 2p3 0s2 1p5 2p6*/p1 p3 p3 p4 p5 p6 s5 s6 s8 m1 m1 m9 m9 發|2 2s1 0m9 1東 2白 0南 1北 2白 0北 1發 2發 0p3 1中 2白 0m9 1發 2p1 0p1 1p1 2s9 0p5 1s7 2s6* 0m9 1s1 2南 0s9 1m9 2西/p5 p6 p7 p8 s4 s7 s8 s8 s9 s9 m1 m1 西 西|2 1m9 2西 0m1 1西 2東 0s9 1南 2南 0東 1東 2p7 0南 1m1 2白 0m9 1中 2中 0中 1南 2p2* 0白 1西 2p9/p1 p2 p3 p3 p6 p6 p7 p8 p8 s4 s4 北 發 發|2 1北 2東 0m9 1東 2西* 0中 1白 2p8 0中 1南 2發 0南 1南 2東/p4 p5 p5 p8 p9 s1 s4 s5 s6 s7 s7 s9 s9 發|1 2m9 0m9 1東 2東 0m1 1中 2中 0中 1p1 2白 0中 1s3* 2m1 0西 1s6 2s9 0北 1s6 2p9 0m9 1發 2s8 0發 1s1 2發/p1 p2 p3 p3 p4 p5 p8 p8 p9 s4 s5 m1 南 南|1 1西 2北 0m1 1中 2中 0中 1p8 2p1 0西 1s1 2m9 0南 1s2 2南 0m1 1p9 2s2 0s9 1m1 2發 0發 1s4* 2p8/p2 p2 p5 p6 p6 s1 s1 s2 s3 s4 s6 東 東 東|2 1西 2南 0南 1南 2北 0北 1白 2發 0白 1發 2s1 0白 1p1 2東 0發 1中 2p8 0東 1m9 2s8* 0北 1m1 2s2 0m9 1p8 2p7 0m1 1s9 2p3 0m1 1m9 2西/p1 p1 p2 p3 p3 p4 p5 p7 p7 p8 s3 s4 s6 中|2 1西 2白 0m1 1發 2p9 0p9 1東 2中 0南 1p1 2南 0s2 1p4 2p6*/p1 p2 p3 p5 p6 p7 s7 s8 s9 西 北 中 中 中|2 0白 1白 2m9 0s8 1白 2p9* 0p3 1m9 2p9 0中 1p8 2北 0p2 1發 2p7 0中 1p5 2南 0發 1南 2s8 0s1 1s8 2p9 0p8 1中 2南/p4 p7 s1 s2 s2 s3 s4 s5 s6 m1 m1 m1 西 西|2 1南 2南 0南 1s1 2西 0m1 1p1 2發 0東 1p3 2s9 0東 1p9 2s7 0發 1s8 2s4 0北 1m1 2p1* 0m9 1s1 2西/p1 p2 p5 p5 p6 p7 p9 s1 s2 s3 s5 m9 白 白|2 2m9 0s1 1東 2東 0東 1p9 2發 0發 1中 2中 0m1 1p2 2p3 0南 1m1 2s2 0白 1m1 2s6 0s8 1南 2南 0s1 1p6 2東 0p7 1發 2p5* 0p5 1中 2p4/p1 p3 p3 p7 p9 p9 s2 s2 s4 s4 s5 s5 s6 北|2 0發 1南 2南 0南 1東 2西 0東 1s9 2北 0m1 1北 2p8 0m1 1白 2p3*/p1 p3 p7 p7 p9 p9 s2 s5 s6 s9 s9 m9 西 中|2 2m9 0南 1南 2p3 0北 1北 2s4 0白 1白 2p2 0發 1發 2p6* 0s9 1p6 2s1 0p3 1m1 2p1/p3 p4 p5 p5 p6 p7 p8 p9 s2 s2 s6 s8 西 西|1 0西 1s1 2m9 0白 1白 2白 0發 1東 2s1 0中 1p7 2發 0p9 1p1 2東 0s3 1s4 2m9 0m9 1s9* 2中 0m9 1西 2西 0發 1p5 2p7 0p8 1m1 2p8/p1 p1 p2 p4 p4 p5 p6 p9 s7 s7 s8 s8 s8 s9|1 0m1 1m1 2m1 0西 1南 2南 0北 1發 2發 0東 1南 2東 0中 1p8* 2東/p2 p2 p5 p6 p7 p7 p8 s2 s2 s3 s5 s5 s9 s9|2 1m9 2西 0西 1m9 2m9 0北 1北 2西 0白 1發 2白 0發 1白 2南 0中 1南 2中 0s6 1發 2p1 0東 1s9 2東* 0發 1s8 2m1 0中 1s2 2p7 0東 1p7 2p5/p1 p2 p2 p3 p8 p8 s3 s3 s5 s7 s8 s8 m1 m1|1 1m1 2東 0s1 1西 2北 0北 1北 2東 0m9 1m9 2發 0m1 1白 2s1 0白 1p2 2中 0發 1p2 2s7 0中 1s3 2p8 0s8 1s6* 2m9 0s9 1p5 2p9/p1 p1 p1 p3 p4 p6 p6 p7 p8 s4 s4 s5 s6 s9|1 1m9 2東 0西 1s9 2西 0m9 1北 2北 0白 1中* 2m1 0發 1s8 2發 0m1 1m1 2s1/p3 p6 p7 p8 p9 p9 s1 s2 s2 s5 s6 s6 s6 s8|1 1p1 2m9 0東 1北 2東 0西 1發 2南 0發 1m9 2北 0m1 1p9 2s1 0中 1p6* 2中 0s9 1東 2s9 0白 1南 2北/p2 p3 p3 p4 p4 p6 p7 p8 s2 s3 s3 s5 s6 白|2 2m9 0東 1m9 2西 0p1 1東 2m1 0m1 1南 2m1 0南 1北 2白 0s1 1發 2發 0白 1m1 2s2 0s9 1中 2p3 0s2 1s5 2s5 0發 1西 2p5*/p2 p4 p6 p8 p9 s1 s2 s3 s4 s6 東 中 中 中|2 0南 1南 2s1 0p9 1西 2p8 0白 1白 2s8* 0發 1發 2p2 0m1 1m1 2p4 0p4 1s8 2s5 0中 1東 2p2 0p8 1北 2p1 0p1 1p1 2p7 0m1 1s9 2s7 0北 1東 2s6/p3 p3 p4 p6 s2 s3 s3 s4 s4 s6 s7 s7 s8 s9|1 0m9 1m1 2m9 0北 1白 2西 0白 1發 2發 0發 1p5 2發 0東 1東 2p1 0北 1p2 2s6 0西 1s4* 2p6/p1 p2 p2 p3 p3 p5 s1 s2 s4 s5 s7 s7 s8 s8|1 0發 1白 2白 0白 1中 2北 0北 1p9 2發 0p9 1p7 2p1 0m1 1東 2p2 0m1 1北 2s1 0s3 1西* 2中/p1 p2 p3 p4 p4 p5 p6 p6 s6 s8 s9 s9 m9 中|2 0發 1西 2西 0西 1m1 2m1 0西 1p1 2s1 0m1 1北 2s8 0北 1p9 2p9 0南 1南 2p8 0東 1p7 2白*/p1 p2 p5 p6 p6 p8 s1 s2 s3 s3 s5 s6 s8 s9|2 2中 0m9 1m1 2s7 0東 1南 2p9 0南 1白 2北 0北 1中 2白 0白 1s1 2p7 0中 1s8 2p3 0s1 1s7 2s6* 0s9 1p8 2西/p2 p3 p5 p7 p8 s1 s2 s2 s4 s5 s6 s8 m9 發|2 2南 0南 1s1 2m9 0m9 1西 2發 0發 1發 2白 0白 1南 2p3 0m1 1北 2s3*/p1 p2 p7 p9 p9 s1 s2 s3 s6 s9 東 東 北 中|1 2中 0m1 1東 2東 0m9 1p4 2白 0北 1p3* 2發 0s2 1p3 2發/p1 p2 p3 p4 p5 p5 p8 p9 s4 s5 s7 s9 s9 東|1 2西 0西 1m1 2s1 0m1 1p1 2中 0白 1p9 2p9 0中 1東 2s7 0東 1s9* 2東/p1 p2 p3 p3 p8 p9 s3 s7 s8 s8 s9 m9 南 南|2 2西 0西 1m1 2s1 0m1 1東 2東 0m9 1南 2p1 0m1 1西 2南 0北 1西 2發* 0s1 1發 2s8 0發 1s8 2p2/p3 p4 p4 p5 p6 p7 p8 p9 s4 s8 s8 s9 中 中|1 1m1 2m9 0m9 1m9 2p1 0西 1南 2西 0東 1m9 2s1 0東 1南 2白 0s1 1p1 2s9 0中 1中 2北 0m1 1p4* 2北/p1 p1 p3 p6 p7 p8 s4 s4 s5 s5 s5 s6 s8 s9|1 1北 2m1 0m1 1m9 2m1 0東 1中 2m9 0北 1s8 2西 0p9 1p4* 2s8 0中 1s2 2白/p1 p2 s1 s2 s2 s3 s4 s4 s7 s7 s9 s9 s9 東|2 2中 0s1 1m1 2m9 0中 1南 2南 0南 1東 2東 0東 1s2 2西 0東 1p4 2西 0s5 1s1 2p9 0s8 1p7 2南 0s3 1s1 2s9*/p2 p3 p4 p4 p5 p6 p7 p8 p8 p9 m1 北 北 白|2 2m1 0西 1m1 2m9 0南 1北 2南 0西 1中 2東 0白 1s1 2白 0中 1p9 2p9 0發 1s2 2p9 0s4 1發 2s4* 0東 1西 2東 0南 1m1 2北/p2 p3 p4 p6 p6 p8 s1 s1 s2 s6 s6 s7 s7 m1|2 2西 0s1 1m9 2s1 0p1 1西 2中 0西 1西 2東 0北 1北 2s4 0p3 1東 2p4* 0發 1發 2s2 0s2 1發 2p1/p3 p4 p6 p7 p8 p9 p9 s2 s3 s6 s7 s8 s8 s9|1 1發 2發 0發 1中 2西 0西 1p9 2m9 0p9 1p7* 2p7/p4 s5 s5 s6 s8 m1 m1 東 東 南 白 白 白 中|2 0m1 1東 2南 0南 1西 2發* 0發 1白 2p3 0白 1p7 2中 0中 1東 2s7/p4 p8 p9 s1 s1 s2 s3 s3 s4 s5 s9 西 西 中'.split('|');
  Object.assign(tsukuru, {
    gen: () => ({ t: 'gen', dai: '当たらない牌を、全部さわる', se: 'では、一人でどうぞ。リーチの人に、絶対に当たらない牌を選びます。', x: GEN[ran(GEN.length)] }),
    open: () => { for (;;) { const A = kansei(), h = nuku(A, A[ran(14)]), W = machi(h); if (W.length > 3 || W.some((k) => h.filter((x) => x === k).length > 2)) continue; const Z = kiru([...new Set(W.flatMap((k) => [k - 1, k + 1, k - 2, k + 2]).concat(h))].filter((k) => k >= 0 && k < 27 && !W.includes(k) && h.filter((x) => x === k).length < 3)).slice(0, 7 - W.length); if (Z.length + W.length < 7) continue;
      return { t: 'sagasu', dai: 'あなたが切れない牌を、全部さわる', se: 'では、一人でどうぞ。右の人の、当たりの牌を探してください。', mise: kaki(h), miseNa: '右の人', L: kaki(jun([...W, ...Z])), a: kaki(W), ok: 'はい。この牌は、卓が止めるので、切れません。', ng: 'それは当たりではありません。組と頭に分けて、足りない所を探しましょう。' }; } },
  });

  // ---- 中身。台詞は1つ36字まで
  const mama4 = (k, te0) => (k === 5 ? '六筒は隣が来れば組になるから、先に、一枚だけの字牌を捨てましょう。' : k === 8 ? '九筒の二枚は頭になるので、残しましょう。' : k === 10 || k === 11 && !te0.includes(12) ? 'あと一枚で組になる二枚だから、残しましょう。' : 'それは組になっている牌だから、残しましょう。');
  const DAN = [
    { id: 'kao', na: '牌の顔', owa: '牌の仲間が分かりましたね。次は、三枚の組を作ります。', mat: ['筒子は丸、索子は竹と鳥、字牌は字だけの牌。', '萬子は一と九だけで、5は全部、赤い5です。', '一から九は、イー、リャン、サン、スー、ウー、ロー、チー、パー、キューと読む。'], ba: [
      { t: 'miru', dai: '数の牌', se: '数の牌は丸の絵と竹の絵で、鳥は、竹の一番です。', g: [['筒子', 'p1 p2 p3 p4 p5 p6 p7 p8 p9', 'ピンズ。丸の数が番号。5は全部赤い'], ['索子', 's1 s2 s3 s4 s5 s6 s7 s8 s9', 'ソーズ。1だけは鳥']] },
      { t: 'sagasu', dai: '丸の絵の牌を、全部さわる', se: '丸の絵の牌を、全部さわってみてください。', L: 'p3 s2 p7 s6 s9 p1 s4 p9', a: 'p1 p3 p7 p9', ok: 'はい、全部筒子です。丸の数が、そのまま番号なんです。', ng: 'それは竹の絵だから、索子です。丸い絵を探しましょう。' },
      { t: 'miru', dai: '字の牌と、萬子', se: '次は字の牌です。読み方は、牌の下に添えておきますね。', g: [['字牌', '東 南 西 北 白 發 中', '7種類。白は、何も描いていない牌'], ['萬子', 'm1 m9', 'マンズ。三人の卓では、一と九だけ']] },
      { t: 'sagasu', dai: '字牌を、全部さわる', se: '字牌を、全部さわってください。萬の字が付く牌は、字牌に入りません。', L: '東 p6 m1 白 s1 中 m9 p2', a: '東 白 中', ok: 'はい。萬の字がある牌は、数の牌の仲間です。', ng: (k) => (nakama(k) === 2 ? '下に萬の字があるので、字牌ではなくて萬子です。' : 'それは絵で数を表す牌なので、字だけの牌を探しましょう。') },
      tsukuru.kao,
    ] },
    { id: 'kumi', na: '三枚の組', owa: '組の作り方は二通りだけなので、次は、手の中の牌を完成させます。', mat: ['続いた番号を三枚。同じ仲間の中だけで並ぶ。', '同じ牌を三枚。字牌は、こちらだけ。'], ba: [
      { t: 'miru', dai: '組は、二通り', se: '麻雀は三枚の組を集める遊びで、組は二通りあります。', g: [['続いた番号', 'p2 p3 p4/s6 s7 s8', '絵の仲間は同じ'], ['同じ牌', 's9 s9 s9/中 中 中', '字牌の組は、こちらだけ']] },
      { t: 'kumu', dai: '続いた番号を三枚さわる', se: 'この中に続いた番号の組が一つあるので、三枚さわってください。', L: 'p1 s3 p6 p7 s9 p8 東', ok: () => '六、七、八と続いて、組ができました。' },
      { t: 'kumu', dai: '組になる三枚をさわる', se: '今度は続いた番号が無いけど、どんな組なら作れますか。', L: '白 s2 p4 白 s8 p9 白', ok: () => '同じ牌が三枚ですね。字牌は、この形で組になります。' },
      tsukuru.kumi,
    ] },
    { id: 'agari', na: 'アガリの形', owa: '完成の形が見えましたね。次は、自分で手を育てます。', mat: ['三枚の組が四つと、同じ牌の二枚が一つ。合わせて14枚。', '二枚のほうは「頭」。ほかに、二枚を七つ集める形もある。'], ba: [
      { t: 'miru', dai: '組が四つと、頭が一つ', se: '組を四つと、同じ牌を二枚。この14枚がそろえば、アガリの形です。', g: [], gata: [['組が四つ', 'p2 p3 p4/s6 s7 s8/白 白 白/p7 p8 p9'], ['頭が一つ', 'm9 m9']], ato: '頭は、同じ牌を二枚' },
      { t: 'ateru', dai: 'あと一枚で完成', se: '組が一つだけ足りないけど、どれが来れば完成でしょう。', h: 'p2 p3 p4 s6 s7 s8 白 白 白 p7 p8 m9 m9', w: ['p2 p3 p4', 's6 s7 s8', '白 白 白', 'p7 p8 _', 'm9 m9'], o: 'p4 s9 p9 m1', ok: '七、八、九がそろって、アガリの形になりました。', ng: '七筒と八筒の隣に来る牌を、探してみましょう。' },
      { t: 'ateru', dai: 'あと一枚で完成', se: '組は四つあるけど、足りないのは、どこでしょう。', h: 'p1 p2 p3 p6 p7 p8 s2 s3 s4 中 中 中 s9', w: ['p1 p2 p3', 'p6 p7 p8', 's2 s3 s4', '中 中 中', 's9 _'], o: 's8 s9 p9 中', ok: '頭がそろったので、組が四つと頭が一つで、完成です。', ng: '頭は同じ牌が二枚なので、一枚だけの牌を見てください。' },
      tsukuru.agari,
    ] },
    { id: 'hiku', na: '引いて、捨てる', owa: 'あと一枚の形まで育ったので、次は、いよいよリーチです。', mat: ['一枚引いて、一枚捨てる。これを順番に繰り返す。', '一枚だけの字牌から捨てると、組が残る。', 'あと一枚でアガリの形を、聴牌（テンパイ）という。'], ba: [
      { t: 'taku', dai: '引いて、いらない牌を捨てる', se: '一枚引いて、一枚捨てます。まずは、引く所を見ていてください。', te: 'p2 p3 p4 s6 s7 s8 p9 p9 s2 s3 東 西 m9', hiku: '中 s4 p6 p7', sute: '東 西 中 m9', mama: mama4, hoka: '南 s9 p1 北 發 s1',
        iu: ['右の端が引いた牌です。では、一枚だけの字牌か九萬を捨てましょう。', '四索が来て組が一つ増えたので、いらない牌を一枚捨てましょう。', '六筒が来ました。隣が来れば組になるから、残しておきましょう。', '七筒が来て六と七が並んだので、最後の一枚を捨てましょう。'], ok: 'あと一枚でアガリの形です。これを、聴牌（テンパイ）と言います。' },
      tsukuru.hiku,
    ] },
    { id: 'riichi', na: 'リーチとアガリ', owa: 'はじめてのアガリ、おめでとうございます。よく打ち切りましたね。', mat: ['あと一枚になったら、リーチ。', '人が捨てた当たり牌はロン。自分で引いたらツモ。', 'アガリには役が一つ要る。リーチは、それだけで役になる。', '点は、画面が数える。'], ba: [
      { t: 'taku', dai: 'リーチをかける', se: 'さっきの手の続きを、もう一度、七筒を引く所から始めますね。', te: 'p2 p3 p4 s6 s7 s8 p9 p9 s2 s3 s4 p6 中', kawa: ['東 西 m9', '南 p1 發', 's9 北 s1'], hiku: 'p7 北', sute: '中', mama: () => 'それだと、あと一枚の形が崩れるので、一枚だけの字牌を捨てましょう。', hoka: 's1 白 m1 p8', ri: 1, aga: 'ロン',
        iu: ['中を捨てれば、あと一枚です。では、リーチを押してください。'], sen: '捨てる牌を選びます。一度さわって選び、もう一度で捨てます。', ok: '初めてのアガリですね。人が捨てた当たり牌なら、「ロン」です。' },
      tsukuru.riichi,
    ] },
    { id: 'omake', na: 'おまけの牌', owa: 'これで、華牌が来てもドラが出ても、手は止まりませんね。', mat: ['赤い5、華牌、ドラは、どれも一枚で一翻。重なれば足す。', '華牌は組に使わない。抜いて一枚引き直す。卓が自動でやる。', 'ドラは、表示牌の次の牌。表示牌が華牌なら、華牌がドラ。', 'おまけは役ではない。おまけだけでは、アガれない。'], ba: [
      { t: 'miru', dai: '持っていると、点が高くなる牌', se: 'アガった時に持っていると、一枚で一翻（ハン）増える牌があります。', g: [['赤い5', 'p5 s5', '5は全部赤い。組にも使える'], ['華牌', '華', '全部で四枚。組には使わない'], ['翻（ハン）', '', 'アガリの大きさの数。多いほど点が高い']] },
      { t: 'taku', dai: '華牌を引いた時', se: '華牌が来たらどうなるか、見ていてください。', te: 'p1 p2 p3 s5 s6 s7 p7 p8 p9 白 白 s2 北', hiku: '華 s3', sute: '北', mama: (k) => (k === 10 || k === 11 ? 'あと一枚で組になる二枚だから、残しましょう。' : k === 24 ? '白の二枚は頭になるので、残しましょう。' : 'それは組になっている牌だから、残しましょう。'), hoka: '',
        iu: ['華牌を引いたけど、組には使えないので、卓が右へ抜きます。', '代わりに三索を引いたので、いらない牌を一枚捨てましょう。'], ok: '聴牌です。抜いた華牌は、アガった時に一翻になります。' },
      { t: 'miru', dai: '左が表示牌、右がドラ', se: '卓で一枚だけ表を向いた牌が表示牌で、その次の牌がドラです。', g: [['数の牌', 'p3>p4/s9>s1/m1>m9', '次の番号。9の次は1。萬子は一と九だけ'], ['字の牌', '東>南/北>東/白>發/中>白', '東南西北、白發中で一回り']] },
      { t: 'sagasu', dai: '下の牌から、ドラをさわる', se: '表示牌は九筒です。では、この中のドラはどれでしょう。', hyou: 'p9', L: 'p8 s1 p9 m1 p1 東', a: 'p1', ok: 'はい。9の次は1に戻るので、一筒がドラです。', ng: (k) => (k === 8 ? 'それは表示牌と同じ牌です。ドラは、その次の牌です。' : '同じ筒子の中で、9の次を探してみましょう。') },
      { t: 'sagasu', dai: '下の牌から、ドラをさわる', se: '今度の表示牌は北です。東南西北と来たら、次はどこでしょう。', hyou: '北', L: '西 白 南 北 中 東', a: '東', ok: 'はい。北の次は、東に戻ります。', ng: (k) => (k === 23 ? 'それは表示牌と同じ牌です。ドラは、その次の牌です。' : k > 23 ? '白發中は別の一回りなので、東南西北の中で探しましょう。' : '東、南、西、北と来たら、次はどこへ戻るでしょう。') },
      tsukuru.omake,
    ] },
  ];

  // 七：今のザンの卓を1局打つ（zan/zan_hajimete.js）。ザンのページの中でだけ出す
  if (NE && window.HALVES) { DAN.push({ id: 'ikkyoku', na: 'はじめての一局', soto: '?hajimete=7' }); dekita1('はじめての一局'); }

  DAN.push({ id: 'yaku', na: 'アガれる手、アガれない手', owa: '「ロン」が出ない訳が、もう分かりますね。よく見ています。', mat: ['アガるには、役が一つ要る。鳴いたら、役牌かタンヤオを目指す。', '鳴かなければ、リーチか、自分で引いたツモが役になる。', '自分の捨て牌に当たりがあると、フリテン。アガれるのはツモだけで、リーチもできない。', 'ほかの役は、画面が教えてくれる。「カン」の釦は、見送る。'], ba: [
    { t: 'miru', dai: '初めの役は、三つ', se: '組がそろっても役が一つ要るので、まず三つだけ覚えましょう。', g: [['リーチ', '', '人から牌をもらっていない手で、あと一枚の時に'], ['役牌', '白 白 白', '白發中と北、それに場の風と自分の風'], ['タンヤオ', 'p2 p3 p4/s6 s7 s8/p5 p5', '1と9と字の牌が、一枚も無い手']] },
    { t: 'miru', dai: '親と、風', se: '東南西の字は、席と場で、役牌になる人が替わります。', g: [['親', '', '局を始める人。親が東、次に打つ人が南、その次が西'], ['自分の風', '', '自分の席の字。親が替わると替わる'], ['場の風', '', '前半の東場は「東」、後半の南場は「南」']] },
    { t: 'sagasu', dai: 'もし、東場であなたが南なら', se: '三枚そろえると役牌になる字を、全部さわってください。', L: '東 南 西 北 白 發 中', a: '東 南 北 白 發 中', ok: 'はい。東は場の風、南は自分の風で、北と白發中は、いつでも役牌です。', ng: '西は席が西の人だけの役牌で、今のあなたは南です。' },
    { t: 'taku', dai: '役牌を、ポンする', se: '白が二枚あるので、誰かが白を捨てたら、もらえます。', te: 'p2 p3 p4 s6 s7 s8 p7 p8 m9 m9 白 白 中', hiku: '東', sute: '東 中', mama: (k) => (k === 24 ? '白は、あと一枚で役牌になるから、残しましょう。' : k === 19 ? '九萬の二枚は頭になるので、残しましょう。' : k === 6 || k === 7 ? 'あと一枚で組になる二枚だから、残しましょう。' : 'それは組になっている牌だから、残しましょう。'), hoka: '白 s1 p9', pon: '白', aga: 'ロン',
      iu: ['東を引いたので、一枚だけの字牌を、一枚捨てましょう。'], pi: '白が出ました。「ポン」でもらえます。これを「鳴く」と言います。', pa: '白が三枚になったので、代わりに、いらない牌を一枚捨てます。', pz: 'あと一枚の形ですけど、鳴いた手ではリーチできないんです。', ok: 'リーチが無くても、白の役牌があるので、アガれました。' },
    { t: 'taku', dai: '役の無い手で、ポンすると', se: '今度は一筒が二枚です。鳴くとどうなるか、試してみましょうか。', te: 'p1 p1 p4 p5 p6 s2 s3 s4 s7 s8 m9 m9 發', hiku: '西', sute: '西 發', mama: (k) => (k === 0 ? '今は一筒をポンしてみたいので、残しておきましょう。' : k === 19 ? '九萬の二枚は頭になるので、残しましょう。' : k === 15 || k === 16 ? 'あと一枚で組になる二枚だから、残しましょう。' : 'それは組になっている牌だから、残しましょう。'), hoka: 'p1 東 s9', pon: 'p1',
      iu: ['西を引いたので、一枚だけの字牌を、一枚捨てましょう。'], pi: '一筒が出たので、試しに「ポン」を押してみましょう。', pa: '一筒が三枚になったので、いらない牌を一枚捨てます。', pz: 'あと一枚の形ですけど、鳴いたので、リーチはできません。', nashi: '九索で形はそろうけど、役が無いので、ロンは出ません。' },
    { t: 'sagasu', dai: 'タンヤオに使えない牌', se: 'タンヤオに使えない牌を、全部さわってください。', L: 'p2 s9 p5 東 m9 s6 p1 s3', a: 's9 東 m9 p1', ok: 'はい。1と9と字の牌が一枚でもあると、タンヤオになりません。', ng: '2から8の牌なら、タンヤオに使えます。端の牌と字を探しましょう。' },
    { t: 'miru', dai: 'ロンできない時（フリテン）', se: '当たりの牌を一枚でも自分で捨てていると、ロンはできません。', g: [['フリテン', '', '自分の捨て牌に、当たりの牌がある事'], ['例えば', 's2 s3', '当たりは一索と四索。四索を捨てていたら、一索でもロンできない'], ['ツモなら', '', '自分で引けば、アガれる']] },
    { t: 'hantei', dai: 'アガれますか', se: '初めに、自分の捨て牌を見ます。当たりの牌はありませんか。', te: 'p2 p3 p4 s6 s7 s8 p7 p8 m9 m9', naki: ['白 白 白'], a: 'p9', sute: '南 s1 p6 西 p1', ba: '東', jib: '南', kotae: 3, ok: '六筒も当たりなのに、自分で捨てたから、九筒でもロンできません。', ng: (i) => (i === 0 ? '役牌はあるけど、捨て牌の六筒も、当たりの牌なんです。' : '捨て牌の中に、七筒と八筒の隣の牌があります。') },
    tsukuru.yaku,
  ] }); dekita1('アガれる手、アガれない手');

  DAN.push({ id: 'ten', na: '点を言う', owa: '子がロンした点は、もう言えますね。親とツモは、表を見て大丈夫です。', mat: ['役と、おまけの牌の翻を、全部足す。4から満貫、6から跳満、8から倍満。', '覚えるのは、子のロンだけ。1000から倍々で、満貫が8000。', '親とツモは、表を見て良い。親は、およそ1.5倍。', '申告は「8000の2枚」「6000オールの3枚」。チップは一発と裏ドラ。', '規定の紙は、初めから2翻を足して数えるので、満貫が6翻。点は同じ。'], ba: [
    { t: 'temi', dai: '翻（ハン）を足す', se: 'アガった手です。役のほかに、おまけの牌を、全部さわってください。', x: '001100 リーチ;234567888efmm;;g;1;a', s: ['han'], ok: 'はい。役の1翻と、おまけの2翻で、3翻です。' },
    { t: 'hyo', dai: '子がロンした時の点', se: '親ではない二人が、子です。点は、4翻まで倍、倍と増えます。', r: [[0, 0]], g: ['4翻から上は、名前が付きます'] },
    { t: 'temi', dai: '何点ですか', se: '今度は点も言いますよ。まずは、おまけの牌を探しましょう。', x: '001210 リーチ 役牌中;000345bcdmmqq;;q;b;h', s: ['han', 'ten'], mi: 1, ok: '跳満の、12000点です。声に出すと、早く覚えられます。' },
    tsukuru.tenKo,
    { t: 'hyo', dai: '親がロンした時の点', se: '親がアガると子の1.5倍で、千点に足りない分は切り上げます。', r: [[0, 0], [1, 0]] },
    { t: 'hyo', dai: 'ツモした時の点', se: 'ツモは二人が分けて払います。二人とも同じ点なら「オール」です。', r: [[0, 1], [1, 1]], g: ['「1000・3000」は、子が千点、親が三千点'] },
    { t: 'ten', dai: '何点ですか', se: '子がツモしたら、子が払う点と親が払う点を、続けて言います。', x: '010010 リーチ ツモ;229abeffghmmm;;g;6;7', s: ['han', 'ten'], mi: 1, ok: '「千、三千」です。子が千点、親が三千点を払います。' },
    { t: 'miru', dai: '点とチップの、申告のしかた', se: 'アガったら、点とチップを「の」でつないで、一息に申告します。', g: [['ロンなら', '', '「8000の2枚」。捨てた人から2枚'], ['ツモなら', '', '「6000オールの3枚」。二人から3枚ずつ'], ['一発', '', 'リーチの後、鳴かれず一巡以内。1枚'], ['裏ドラ', '', 'リーチの時だけ見るドラ。乗った数だけ']] },
    { t: 'temi', ura: 1, dai: '申告する', se: 'リーチでアガったので、裏の表示牌も見て、おまけの牌を探しましょう。', x: '000101 リーチ 一発;0266777999bcd;;1;2;0', s: ['han', 'sin'], mi: 1, ok: '「八千の2枚」です。一発が1枚、裏ドラが1枚です。' },
    { t: 'ten', dai: '申告する', se: 'ツモのチップは二人とも払うけど、言うのは一人ぶんだけで大丈夫です。', x: '010001 リーチ ツモ;012777bcefgll;;a;n;d', s: ['han', 'sin'], mi: 1, ok: '「千、三千の1枚」です。裏ドラの1枚を、二人とも払います。' },
    tsukuru.tenZen,
  ] }); dekita1('点を言う');
  DAN.push({ id: 'ukeru', na: '受け渡し', owa: '誰がいくら払うか、もう言えますね。次は、半荘の終わりです。', mat: ['ロンは、捨てた人が全部。ツモは、二人が払う。棒は、アガった人へ。', '本場は1本千点、ツモなら二人とも。足した点で申告する。', '流局は、ノーテンから聴牌へ、合わせて二千点。三人同じなら動かない。', '親がアガるか、聴牌で流局すれば、親が続く。'], ba: [
    { t: 'miru', dai: '誰が払うか', se: 'アガった後の、点の動きです。ロンかツモかで、払う人が違います。', g: [['ロン', '', '捨てた人が、一人で全部払う。二人のロンなら、両方に払う'], ['ツモ', '', 'あとの二人が払う'], ['供託', '', 'リーチの棒の事。出ている分は、アガった人がもらう']] },
    { t: 'uke', dai: '点の動き', se: '右の人の牌で、あなたがロンしました。まずは、点とチップの申告です。', x: 'R,2,0,1,3,0,0,101,2', ok: '四千点に棒が二本で、六千点です。自分の出した棒も戻りますよ。' },
    { t: 'miru', dai: '本場が付いた時', se: '親がアガるか、流局すると、次の局に「本場」が付きます。', g: [['数え方', '', '続くたびに、1本場、2本場と増える。子がアガると消える'], ['増える点', '', '1本につき千点。ツモは二人とも'], ['申告', '', '足した点だけで良い。「9000は10000オール」と言う人もいる']] },
    { t: 'uke', dai: '点の動き', se: '1本場で、親の右の人がツモしたので、あなたも払う番です。', x: 'T,1,1,9,3,1,0,000,1', ok: '二人から四千点ずつで、八千点です。' },
    { t: 'miru', dai: '誰もアガらなかった時', se: '引く牌が無くなると流局で、あと一枚の人が、点をもらいます。', g: [['聴牌', '', 'あと一枚でアガリの人。手を見せて、もらう'], ['ノーテン', '', 'そうでない人が払う。合わせて二千点'], ['供託', '', 'リーチの棒は卓に残り、次にアガった人がもらう']] },
    { t: 'uke', dai: '点の動き', se: '聴牌はあなた一人なので、二千点を、二人で分けて払います。', tp: [1, 0, 0], ok: '二人から千点ずつもらうので、流局でも、聴牌していると得です。' },
    tsukuru.ukeru,
  ] }); dekita1('受け渡し');
  DAN.push({ id: 'seisan', na: '半荘の精算', owa: '最後の精算まで言えましたね。半荘の終わりが、楽しみになります。', mat: ['2着は−10枚、3着は−16枚から、1万点ごとに2枚戻る。表を見て良い。', '1着は、三人を足すと0になる枚数。2着がプラスの時もある。', '同じ点なら、初めに親だった人から数えて、近い人が上。', '点の精算と、途中のチップ（祝儀）は別。最後に足す。'], ba: [
    { t: 'miru', dai: '半荘が終わる時', se: '半荘は東場と南場で、親が二回りすると、終わります。', g: [['南3局まで', '', '東場が三局、南場が三局。親が続けば、その分増える'], ['飛び', '', '誰かが0点以下になったら、そこで終わり'], ['最後の親', '', 'アガるか聴牌でトップなら、終わりにもできる']] },
    { t: 'mai', dai: '順位で、枚数が決まる', se: '終わったら、点を枚数に替えます。見るのは、万の位だけですよ。', g: ['1着は、三人を足すと0になる枚数'] },
    { t: 'owa', dai: '半荘の精算', se: '三人の点が出たので、2着の人から順に出していきましょう。', x: '68,34,48,3,-4,1' },
    { t: 'miru', dai: '役満と、飛びのチップ', se: '役満が出ると、チップも大きく動きます。その時の枚数です。', g: [['役満', '', 'ロンは10枚。ツモは、二人から5枚ずつ'], ['華牌を四枚', '', '抜いてアガれば、役満と同じ枚数'], ['飛び', '', '飛んだ人が、2枚払う']] },
    tsukuru.owari,
  ] }); dekita1('半荘の精算');
  DAN.push({ id: 'gen', na: '当たらない牌', owa: 'リーチが来たら、まず河。もう、見る所が分かっていますね。', mat: ['リーチの人が自分で捨てた牌は、その人には当たらない。', 'リーチの後に誰かが捨てて、アガられなかった牌も当たらない。', '当たらないのは、その人にだけ。ほかの人には、当たる事がある。', '手の中に一枚も無い番もあるので、その時は探さなくて良い。'], ba: [
    { t: 'miru', dai: '絶対に当たらない牌', se: '誰かがリーチしたら、河を見ましょう。絶対に当たらない牌があります。', g: [['その人の捨て牌', '', '自分で捨てた牌では、ロンできない（フリテン）'], ['通った牌', '', 'リーチの後に、誰かが捨てて、アガられなかった牌'], ['その人にだけ', '', 'ほかの人には、当たる事がある']] },
    { t: 'gen', dai: '右の人に、当たらない牌', se: '横向きの牌がリーチの印なので、右の人の捨て牌を見てください。', x: '1 0西 1北 2m1 0發 1s1 2中 0m9 1p9 2東 0s9 1s4* 2北/p2 p3 p5 p6 p6 p8 p9 s2 s3 s4 s7 s8 東 東', ok: '九筒と四索です。自分で捨てた牌では、ロンできないんです。' },
    { t: 'gen', dai: '左の人に、当たらない牌', se: '線のある牌は、リーチの後に通った牌だから、それも当たりません。', x: '2 0北 1西 2m9 0m1 1s9 2發 0s1 1p1 2p6* 0中 1s5 2南/p1 p3 p4 p4 p6 p7 s3 s4 s5 s5 s6 s8 南 南', ok: 'はい。一筒はリーチの前の牌なので、当たる事があります。' },
    tsukuru.gen,
  ] }); dekita1('当たらない牌');
  DAN.push({ id: 'pocchi', na: '白ぽっちとオープン', owa: '白ぽっちもオープンも、もう驚きませんね。次は、いよいよ半荘です。', mat: ['リーチの後に白ぽっちを引いたら、必ずツモ。チップも1枚付く。', 'リーチしていない時の白ぽっちは、ただの白。', 'オープンした人の当たり牌は、リーチしていない人は切れない。', '切れる牌が一枚も無くなったら、役満を払う。'], ba: [
    { t: 'miru', dai: '一枚だけの、特別な白', se: '白の四枚のうち、印の付いた一枚だけは、白ぽっちと呼びます。', g: [['白ぽっち', '◎', '印の付いた白'], ['リーチの後', '', '引けば、どの当たりにもなる。必ずツモ'], ['ほかの時', '', 'ただの白として使う']] },
    { t: 'taku', dai: '白ぽっちを引いた時', se: 'リーチをかけて、白ぽっちが来る所を見ていましょう。', te: 'p2 p3 p4 s6 s7 s8 p9 p9 s2 s3 s4 p6 中', kawa: ['東 西 m9', '南 p1 發', 's9 北 s1'], hiku: 'p7 ◎', sute: '中', mama: () => 'それだと、あと一枚の形が崩れるので、一枚だけの字牌を捨てましょう。', hoka: 's1 m1', ri: 1, aga: 'ツモ', poc: 'p5',
      iu: ['中を捨てれば、あと一枚です。では、リーチを押してください。'], sen: '余った一枚を、選んで捨ててください。', pocha: '白ぽっちはどの当たりにもなるから、何も押さなくてもツモになります。', ok: '白ぽっちが赤い五筒の代わりになったので、チップも1枚付きます。' },
    { t: 'miru', dai: '手を見せるリーチ', se: '「オープン」は、手の牌を全部見せる代わりに、一翻増えるリーチです。', g: [['当たりの牌', '', 'リーチしていない人は、切れない'], ['切る時は', '', '卓が止める。別の牌を選ぶ'], ['自分の時', '', '「オープン」は見送って、「リーチ」を押す']] },
    { t: 'sagasu', dai: 'あなたが切れない牌を、全部さわる', se: '右の人がオープンしました。では、何が来たらアガリですか。', mise: 'p2 p3 p4 s5 s6 s7 南 南 南 p7 p8 m9 m9', miseNa: '右の人', L: 'p4 p6 p7 p9 s3 s8 南', a: 'p6 p9', ok: 'はい、六筒と九筒です。この二つだけは、卓が止めます。', ng: 'それなら切れますよ。七筒と八筒の、隣の牌を探しましょう。' },
    tsukuru.open,
  ] }); dekita1('白ぽっちとオープン');
  // 十四：今のザンの卓で1半荘（zan/zan_hajimete.js）
  if (NE && window.HALVES) { DAN.push({ id: 'han', na: '半荘を打つ', soto: '?hajimete=14' }); dekita1('半荘を打つ'); }

  // ---- 開く・閉じる（keiko.js と同じ。閉じた直後の 0.6 秒は、後ろが押されないように受ける）
  function tojiru() { if (box && !mada()) shimeru(); }
  function shimeru() {
    if (!box) return; if (window.HAJI_JITSU) HAJI_JITSU.tojiru(); tok++; box.remove(); box = null; removeEventListener('keydown', kagi, true);
    const o = E('div', 'kooi'); let t = 0; const m = () => { clearTimeout(t); t = setTimeout(() => o.remove(), 600); }; o.addEventListener('pointerdown', m); document.body.append(o); m(); if (tojita) tojita();
    if (moto && moto.isConnected && moto !== document.body) moto.focus({ preventScroll: true });
  }
  const kagi = (e) => { if (e.key !== 'Escape' || e.repeat) return; e.preventDefault(); e.stopPropagation(); if (T.fn) return; if (box.dataset.men === 'top') tojiru(); else top(); };
  // k＝来た所の名、fn＝閉じた後に呼ぶ物、q＝七・十四の卓へ行く時に添える印（戻った時に、来た所が分かるように）
  function hiraku(k, fn, q) { if (box) return; kara = k || '習う'; tojita = fn; tsuke = q || ''; T = {}; tateru(); top(); }
  function tateru() {
     moto = document.activeElement; new Image().src = NE + 'mio_good.webp';
    box = E('div', 'keiko hajimete'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'はじめての卓');
    const h = E('img', 'kheya'); h.src = NE + 'mado_ame.webp'; h.alt = ''; h.draggable = false; box.append(h, E('div', 'kkage'), E('div', 'knaka')); document.body.append(box); addEventListener('keydown', kagi, true);
  }
  // 卓の途中で、1問だけ出す（十四）。na 上の見出し、fn(迷った時の言葉) 終わった後
  function hitotsu(na0, b, fn) { if (box) return false; tojita = null; tateru(); T = { i: -1, b: 0, L: [b], miss: 0, ren: 0, kai: 0, mayotta: '', na: na0, fn }; KATA[b.t](b); return true; }
  // 半荘を打ち終えた後の一言。L 気になった所、B2 釦 [名前, する事]
  function shimekukuri(na0, se, L, B2) { if (box) return; tojita = null; tateru(); T = { L: [], na: na0, fn: () => {} }; const i = E('div', 'kita hend'), w = E('div', 'kbtn'); i.append(P('kdai', na0), ...L.map((x) => P('hmat', x))); B2.forEach(([t, f], j) => w.append(B(j ? 'kkin' : 'kshizu', t, () => { if (!box || mada()) return; shimeru(); f(); }))); waku('toi', se, [obi(), i, w]); iu(se, true); }
  // ザンの一覧の一番上に出すか。2＝途中、1＝まだ始めておらず、ザンの半荘も打ち終えていない、0＝出さない（稽古の中からは、いつでも開ける）
  function susume() {
    const s = yomu(); if (DAN.every((d) => s[d.id])) return 0; if (DAN.some((d) => s[d.id])) return 2;
    try { const h = JSON.parse(localStorage.getItem('tsuki.halves.v1') || '{}').halves; return Array.isArray(h) && h.some((x) => x && x.rule === 'zan' && x.st === 'done') ? 0 : 1; } catch (e) { return 0; }
  }
  window.HAJIMETE = { hiraku, hitotsu, shimekukuri, susume, kiroku, kensa: { K, wakeru, machi, kumiWake, DAN, na, soe, tsukuru, kaki, tsugiHai, TEN, agariYomu, AGARI, tsugiDora, omakeNa, ukeYomu, nagare, owaYomu, UKE, OWA, genYomu, GEN, shin } };
})();
