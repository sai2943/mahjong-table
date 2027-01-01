// 「条件戦の稽古」。一 何点あれば届くか、二 どこを目指すか、三 通算で上に立つには、四 手を持ち替える。ザンの「習う」の一覧（zan_mondai.js）から開く。枠と色は keiko.css、足した所は jouken.css
//   対局・成績・記録には触らず、端末に書くのは KEY の1つだけ。時計は持たず、速さは計らない
(() => {
  const KEY = 'tsuki.jouken.v1', NE = window.ZAN_SITE || '';
  // 点は千点。並びは 南家（起家）・西家・親。問の番号は控えに残るので、足す時は終わりへ
  const ICHI = [
    [[71, 61, 18], 1, 0, 0, 1],
    [[43, 44, 63], 1, 0, 0, 1],
    [[43, 49, 58], 1, 0, 0, 1],
    [[66, 47, 37], 1, 0, 0, 1],
    [[57, 39, 54], 1, 0, 0, 1],
    [[53, 62, 35], 0, 0, 0, 1],
    [[52, 25, 73], 0, 0, 0, 1],
    [[38, 49, 63], 1, 0, 0, 1],
    [[59, 56, 35], 1, 0, 0, 1],
    [[42, 50, 58], 1, 0, 0, 1],
    [[34, 56, 60], 1, 0, 0, 1],
    [[59, 24, 67], 0, 0, 0, 1],
    [[47, 52, 51], 0, 0, 0, 1],
    [[68, 64, 18], 1, 0, 0, 1],
    [[65, 34, 51], 1, 0, 0, 2],
    [[37, 70, 43], 0, 0, 0, 2],
    [[35, 63, 52], 0, 0, 0, 2],
    [[33, 39, 78], 0, 0, 0, 2],
    [[67, 59, 23], 1, 0, 1, 1],
    [[50, 67, 31], 0, 1, 2, 1],
    [[49, 65, 36], 0, 2, 0, 1],
    [[42, 41, 67], 0, 2, 0, 1],
    [[46, 60, 42], 0, 0, 2, 1],
    [[62, 46, 42], 1, 2, 0, 1],
  ];   // [3人の点, 自分, 本場, 供託, 目指す着順]
  const NI = [
    ['ware', 1, [[40, 50, 60], 1, -0.1, 27.9, 24.2], [[65, 50, 35], 1, -0.3, 19.1, 17.2]],
    ['ware', 1, [[65, 39, 46], 2, -3.0, 11.3, 34.7], [[26, 78, 46], 2, -2.9, 2.8, 18.8]],
    ['ware', 2, [[62, 48, 40], 1, -1.7, 19.3, 29.6], [[28, 48, 74], 1, -1.9, 6.4, 18.6]],
    ['ware', 2, [[72, 56, 22], 1, 1.6, 18.4, 0.8], [[34, 56, 60], 1, 2.3, 38.0, 18.5]],
    ['dare', 1, [[56, 51, 43], 1, 0.5, 31.1, 23.6], [[64, 51, 35], 1, 0.4, 23.4, 13.8], [[43, 64, 43], 2, 8, -1]],
    ['dare', 1, [[66, 26, 58], 0, 8.3, 65.7, 1.2], [[66, 18, 66], 0, 6.8, 46.0, 0.6], [[66, 58, 26], 1, 8, -1]],
    ['dare', 2, [[50, 49, 51], 0, -0.1, 36.1, 47.2], [[50, 37, 63], 0, 0.8, 29.6, 23.5], [[63, 38, 49], 1, 12, -1]],
    ['dare', 2, [[60, 35, 55], 1, -9.1, 4.3, 88.4], [[72, 35, 43], 1, -8.0, 1.1, 66.3], [[55, 72, 23], 2, 12, -1]],
    ['dare', 2, [[42, 57, 51], 1, 3.3, 41.9, 9.7], [[34, 57, 59], 1, 2.8, 40.0, 17.4], [[59, 42, 49], 2, 8, -1]],
    ['dare', 0, [[30, 71, 49], 1, 9.9, 79.7, 2.9], [[18, 71, 61], 1, 8.2, 61.6, 3.2], [[61, 30, 59], 2, 12, -1]],
    ['tsumo', 1, [[64, 28, 58], 0, 8.0, 64.8, 1.1], [[64, 24, 62], 0, 6.2, 47.2, 1.3], [[70, 52, 28], 1, 12, 0]],
    ['tsumo', 1, [[23, 57, 70], 1, 2.1, 27.9, 9.8], [[31, 57, 62], 1, 2.7, 39.0, 15.0], [[70, 35, 45], 2, 12, 1]],
    ['tsumo', 2, [[49, 57, 44], 0, 0.2, 34.7, 34.5], [[49, 62, 39], 0, 0.4, 31.2, 25.8], [[44, 41, 65], 1, 8, 2]],
    ['tsumo', 2, [[41, 72, 37], 0, -3.3, 18.5, 48.5], [[41, 68, 41], 0, -4.0, 19.8, 59.2], [[49, 29, 72], 1, 12, 0]],
    ['tsumo', 0, [[62, 23, 65], 0, 5.8, 44.2, 0.9], [[62, 31, 57], 0, 7.4, 62.9, 2.4], [[65, 50, 35], 1, 12, 2]],
  ];       // [形, 狙い（0 ふだん・1 1着・2 3着を避ける）, [点, 自分, 枚, 1着%, 3着%]×2, 前の盤]。点の並びは 親・次・その次
  const SAN = [
    [12, [[80, 45, 25], [60, 58, 32], [48, 46, 56]], 0],
    [18, [[63, 39, 48], [77, 46, 27], [58, 42, 50]], 0],
    [8, [[45, 27, 78], [69, 61, 20], [49, 42, 59]], 0],
    [14, [[77, 49, 24], [67, 49, 34], [72, 61, 17]], 0],
    [24, [[79, 23, 48], [66, 41, 43], [82, 50, 18]], 0],
    [10, [[77, 52, 21], [64, 52, 34], [54, 33, 63]], 0],
    [-10, [[53, 55, 42], [37, 64, 49], [54, 73, 23]], 0],
  ];     // [負けている枚数（−は勝っている）, [自分, 相手, もう1人]×3, 足りる形]
  const YON = [
    [[15, 16, 19, 22, 23, 24, 37, 39, 46, 53, 54, 60, 64, 69], [40], 0, 43, [54, 4, [12]], [46, 3, [9, 13]], [[4, 1, [43, 43], [47, 47]], [12, 1, [43, 37], [47, 43]], [20, 1, [43, 21], [47, 31]]], '3索を切ると、赤い5索が2枚とも残る。枚数の差は1枚で、和了の割合も落ちない。', 1],
    [[18, 23, 25, 36, 40, 44, 49, 50, 51, 52, 55, 57, 89, 91], [28], 1, 43, [52, 7, [12, 15, 22]], [51, 6, [11, 14]], [[4, 0, [83, 83], [67, 67]], [12, 0, [83, 66], [67, 67]], [20, 1, [83, 28], [67, 57]]], '4索を切ると、赤い5索が2枚とも残る。', 0],
    [[0, 6, 8, 11, 13, 17, 20, 25, 29, 34, 50, 51, 55, 57], [100], 0, 48, [51, 8, [2, 5, 8]], [11, 6, [12, 15]], [[4, 0, [80, 80], [64, 63]], [12, -1, [80, 56], [64, 63]], [20, 1, [80, 20], [64, 54]]], '3筒を切ると、必ず一気通貫になる。', 1],
    [[4, 8, 12, 14, 18, 19, 22, 27, 30, 39, 42, 45, 68, 71], [40], 0, 46, [18, 9, [2, 5, 8]], [30, 6, [2, 5]], [[4, 0, [87, 86], [73, 72]], [12, 0, [87, 72], [73, 66]], [20, 1, [87, 29], [73, 53]]], '8筒を切ると、赤い5筒が2枚とも残る。', 0],
    [[4, 9, 14, 17, 21, 26, 29, 55, 56, 60, 67, 85, 86, 87], [0], 0, 51, [55, 9, [1, 4, 7]], [29, 6, [13, 16]], [[4, 0, [85, 85], [72, 72]], [12, 0, [85, 64], [72, 65]], [20, 1, [85, 22], [72, 45]]], '8筒を切ると、赤い5索が残る。', 1],
    [[0, 7, 8, 9, 13, 14, 17, 18, 21, 26, 48, 54, 56, 62], [104], 0, 36, [62, 8, [0, 3, 6]], [0, 6, [12, 15]], [[4, 0, [79, 78], [61, 60]], [12, 0, [79, 67], [61, 56]], [20, 1, [79, 31], [61, 45]]], '1筒を切ると、必ずタンヤオになる。', 1],
    [[17, 18, 21, 24, 25, 27, 30, 35, 45, 50, 54, 60, 62, 63], [0], 0, 44, [18, 5, [3, 6]], [62, 3, [5]], [[4, 0, [40, 40], [35, 34]], [12, -1, [40, 31], [35, 32]], [20, 1, [40, 7], [35, 27]]], '7索を切ると、赤い5筒が2枚とも残り、一盃口も付く。', 1],
    [[4, 5, 7, 8, 9, 10, 36, 40, 47, 50, 54, 55, 60, 63], [84], 2, 40, [54, 6, [11, 14]], [36, 4, [13, 15]], [[4, 0, [67, 67], [56, 56]], [12, -1, [67, 60], [56, 56]], [20, 1, [67, 31], [56, 46]]], '1索を切ると、タンヤオになり、赤い5索も2枚とも残る。', 0],
    [[13, 16, 17, 20, 25, 30, 38, 43, 46, 49, 55, 56, 88, 89], [44], 0, 32, [16, 11, [2, 5, 8]], [30, 7, [2, 5]], [[4, 0, [63, 63], [51, 51]], [12, 0, [63, 49], [51, 46]], [20, 1, [63, 28], [51, 36]]], '8筒を切ると、赤い5筒が2枚とも残る。', 1],
    [[1, 4, 9, 37, 38, 42, 44, 46, 47, 48, 52, 62, 64, 70], [64], 1, 39, [42, 6, [9, 11, 14]], [37, 5, [11, 14]], [[4, 0, [61, 61], [50, 50]], [12, -1, [61, 45], [50, 48]], [20, 1, [61, 23], [50, 32]]], '1索を切ると、必ず平和になる。6索で和了れば、一気通貫も付く。', 0],
    [[1, 2, 6, 9, 13, 16, 22, 26, 41, 50, 57, 60, 66, 70], [80], 1, 38, [70, 4, [11]], [41, 3, [13]], [[4, 0, [44, 43], [35, 35]], [12, 0, [44, 35], [35, 31]], [20, 1, [44, 8], [35, 19]]], '2索を切ると、待ちが赤い5索になる。', 0],
    [[21, 27, 30, 37, 44, 51, 53, 57, 59, 62, 64, 67, 76, 78], [20], 2, 48, [67, 4, [10]], [37, 3, [15]], [[4, 0, [59, 59], [49, 48]], [12, 0, [59, 53], [49, 48]], [20, 0, [59, 42], [49, 41]]], '1索を切ると一盃口が付く。それでもこの手では、どの差でも枚数の多い方が良い。', 1],
  ];     // [手の14枚（牌の番号）, ドラの牌, 抜いた枚数, 残りの山, [切る牌, 枚数, 待ち（種類）]×2（先が枚数の多い方）, [[1着との差, 良い方（0・1、−1 はほぼ同じ）, [和了 %, この局で1着 %]×2]…], 足す文, 自分の席（0 南家・1 西家）]
  const KAZU = ICHI.length + NI.length + SAN.length + YON.length, DAN = [['一', '何点あれば届くか', ICHI], ['二', 'どこを目指すか', NI], ['三', '通算で上に立つには', SAN], ['四', '手を持ち替える', YON]];

  // ---- 計算
  const RON = [1, 2, 4, 8, 12, 16, 24, 32], TK = [1, 1, 1, 3, 4, 6, 8, 12], TO = [1, 1, 3, 5, 8, 10, 16, 20], TE = ['1翻', '2翻', '3翻', '満貫', '跳満', '倍満', '三倍満', '役満'];
  const jun = (p, m) => 1 + p.filter((x, j) => j !== m && (x > p[m] || (x === p[m] && j < m))).length;   // 同点は、起家に近い人が上
  // 和了った後の3人の点。r＝だれから（-1 ツモ）
  const ato = ([p, m, hon, kyo], h, r) => p.map((x, j) => (j === m ? x + kyo + (r < 0 ? p.reduce((a, _, i) => a + (i === m ? 0 : (i === 2 ? TO : TK)[h] + hon), 0) : RON[h] + hon) : r < 0 ? x - (j === 2 ? TO : TK)[h] - hon : j === r ? x - RON[h] - hon : x));
  const toku = (q, r) => TE.findIndex((_, h) => jun(ato(q, h, r), q[1]) <= q[4]);
  const owari = (p) => { const o = [0, 1, 2].sort((a, b) => p[b] - p[a]), b = (x) => (x <= 0 ? -1 : Math.floor(x / 10)), r = [0, 0, 0]; r[o[1]] = 2 * b(p[o[1]]) - 10; r[o[2]] = 2 * b(p[o[2]]) - 16; r[o[0]] = -r[o[1]] - r[o[2]]; return r; };

  // ---- 部品
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const B = (c, x, fn) => { const b = E('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const P = (c, ...x) => { const p = E('p', c); p.append(...x); return p; };
  const ten = (n) => (n * 1000).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'), fu = (n) => (n < 0 ? '−' : n > 0 ? '＋' : '±') + Math.abs(n), SEKI = ['南家', '西家', '親'], OYA = ['親', '南家', '西家'];
  const IRO = 'イロハ', NERAI = ['ふだんの日', '1着が要る日', '3着は避けたい日'];
  const yomu = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}').s; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const kaku = (id, r) => { try { const s = yomu(); s[id] = r; localStorage.setItem(KEY, JSON.stringify({ s })); } catch (e) { /* 残せなくても解ける */ } };
  const ima = () => performance.now(); let oshi = 0, box = null, moto = null, kumi = [], T = {};
  const matsu = () => { oshi = ima() + 350; };   // 画面が替わった直後の指は数えない
  const osu = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  // 3人の点の札。L＝[席の字, 点, 自分か, 小さい字]
  const fuda = (L) => { const d = E('div', 'jten'); L.forEach(([s, n, me, c]) => { const x = E('div', me ? 'me' : ''); x.append(E('span', '', s), E('b', '', ten(n))); if (c) x.append(E('small', '', c)); d.append(x); }); return d; };

  // ---- 枠
  function waku(men, se, naka) {
    matsu(); delete box.dataset.era; box.dataset.men = men; box.classList.remove('kota');
    const m = E('div', 'kmio'), i = E('img'); i.src = NE + 'mio.webp'; i.alt = 'ミオ'; i.draggable = false; m.append(i);
    const s = E('div', 'kse'); s.setAttribute('aria-live', 'polite'); s.append(E('b', '', 'ミオ'), E('p', '', se));
    box.querySelector('.knaka').replaceChildren(m, s, ...naka); box.querySelector('.knaka').scrollTop = 0;
  }
  // まだの問、見直す問、済の問の順に n 問。同じ中では混ぜる
  const erabu = (d, n) => { const s = yomu(), L = DAN[d][2].map((_, i) => [d, i, s['abcd'[d] + i]]); return L.map((x) => [x[2] === undefined ? 0 : x[2] ? 2 : 1, Math.random(), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map((x) => x[2]); };
  function top() {
    const s = yomu(), k = E('div', 'kami'), h = E('header'), g = E('div', 'jdan');
    h.append(E('h1', '', '条件戦の稽古'), E('small', '', `${KAZU}問`));
    DAN.forEach(([no, na, L], d) => { const n = L.filter((_, i) => s['abcd'[d] + i]).length, b = B('', undefined, () => hajime(erabu(d, 5))); b.append(E('i', '', no), E('b', '', na), E('small', '', `済 ${n}／${L.length}問`)); g.append(b); });
    k.append(h, g); const w = E('div', 'kshita'); w.append(B('kshizu', '数え方', kazoe), B('kkin', '混ぜて5問', () => hajime([...erabu(0, 2), ...erabu(1, 1), ...erabu(2, 1), ...erabu(3, 1)])));
    waku('top', '何点あれば届くか。先に数えておくと、迷わずに打てます。', [B('kshizu kmodoru', '‹ 稽古', era), k, w]);
  }
  // 稽古を選ぶ。待ちの稽古（keiko.js）と並べる
  function era() {
    if (ima() < oshi) return; const k = E('div', 'kami'), h = E('header'), g = E('div', 'jdan'), f = (na, t, fn) => { const b = B('', undefined, () => { if (ima() >= oshi) fn(); }); b.append(E('i'), E('b', '', na), E('small', '', t)); g.append(b); };
    h.append(E('h1', '', '稽古')); f('条件戦の稽古', `目指す形を知る　${KAZU}問`, top);
    if (window.KEIKO) f('待ちの稽古', `聴牌の前の支度　${KEIKO.kazu}問`, () => { kesu(); KEIKO.hiraku('稽古', hiraku); });
    if (window.HAJIMETE) f('はじめての卓', '麻雀が初めての人へ', () => { kesu(); HAJIMETE.hiraku('稽古', hiraku, '&keiko=1'); });
    k.append(h, g); waku('top', window.HAJIMETE ? '今日は、どの稽古にしますか。' : '今日は、どちらの稽古にしますか。', [B('kshizu kmodoru', '‹ ザンの教本', tojiru), k]); box.dataset.era = 1;
  }
  function kazoe() {
    const k = E('div', 'kami'), h = E('header'), n = E('div', 'kyomi'), o = E('ol');
    ['直撃は、自分が増えた分だけ相手が減る。差は、和了の点の2倍縮む。', 'ツモは、自分の増えた分と、相手が払った分だけ縮む。親は子より多く払う。', 'もう1人からのロンは、自分の増えた分しか縮まない。', '1本場につき、ロンは1000点、ツモは2人から1000点ずつ増える。供託は和了した人の物。', '自分がリーチで出した1000点は、和了れば戻る。', '同点は、起家に近い人が上。南3局の南家が起家。', '通算は、自分が1着なら、相手の万の位が1つ下がると4枚、もう1人の万の位が1つ下がると2枚、差が縮む。相手が2着から3着に落ちると、さらに6枚縮む。'].forEach((t) => o.append(E('li', '', t)));
    h.append(E('h1', '', '数え方'));
    n.append(o, P('kchu', '一の問は、南3局の子。和了ればそこで半荘が終わります。'), P('kchu', '二の割合と枚数は、コンピュータどうしで南3局の始めから終わりまで打った時の値です。本場と供託は無し。人の卓では替わります。'), P('kchu', '三は、通算の枚数で並ぶ時の話です。終わりのチップだけで数え、対局中の祝儀は入れていません。'), P('kchu', '四は、1着との差が替わった時に、枚数と高さのどちらを取るか。自分はどの差でも50000点の2着で、3着は、1着との差と同じだけ下にいます。1着が子なら、12000点差は満貫のツモでは届かないので、高い待ちが良くなる手が増えます。'), P('kchu', '四の問は、答えがはっきり分かれる手だけを選んでいます。「1着が親なら、いつも枚数」ではありません。12000点差では、どちらが良いかは手ごとに分かれ、平均すると五分に近くなります。'));
    k.append(h, n); const w = E('div', 'kshita'); w.append(E('span'), B('kkin', '問を選ぶ', top)); waku('jun', '縮まる分は、三つに分けて数えます。', [B('kshizu kmodoru', '‹ 条件戦の稽古', top), k, w]); n.tabIndex = 0;
  }

  // ---- 1問
  function hajime(L) { if (ima() < oshi || !L.length) return; kumi = L; T = { n: 0 }; toi(); }
  function toi() {
    const [d, i] = kumi[T.n]; T = { n: T.n, d, i, q: DAN[d][2][i], a: [], done: false };
    const obi = E('div', 'kobi'), s = E('span', 'kdan'); kumi.forEach((_, j) => s.append(E('i', j < T.n ? 'mae' : j === T.n ? 'ima' : ''))); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${kumi.length}問のうち${T.n + 1}問め`);
    obi.append(B('kshizu', 'やめる', top), E('b', '', DAN[d][1]), s);
    const ita = E('div', 'kita j' + d); [toi1, toi2, toi3, toi4][d](ita);
    const w = E('div', 'kbtn'), k = B('kkin', '決める', kimeru); k.disabled = true; w.append(k);
    waku('toi', ['和了り方ごとに、届く一番安い手を選んでください。', '今日の狙いなら、どちらで南3局を迎えたいですか。', 'どの終わり方なら、通算で上に立てますか。', '点差ごとに、どちらの待ちで曲げるか決めてください。'][d], [obi, ita, w]);
  }
  const eraberu = (b, j, x, L) => { if (T.done) return; T.a[j] = x; L().forEach((y) => osu(y, y === b)); box.querySelector('.kkin').disabled = T.a.filter((z) => z !== undefined).length < [3, 1, 1, T.d === 3 && T.r.length][T.d]; };
  const KARA = (m) => [-1, 0, 1, 2].filter((r) => r !== m).sort((a, b) => (a < 0 ? -1 : b < 0 ? 1 : T.q[0][b] - T.q[0][a]));   // ツモ、点の多い人、少ない人の順
  const kara = (r) => (r < 0 ? 'ツモ' : `${SEKI[r]}から`);
  function toi1(ita) {
    const [p, m, hon, kyo, me] = T.q;
    ita.append(P('kdai', `南3局${hon ? `　${hon}本場` : ''}${kyo ? `　供託${kyo}本` : ''}　${me}着${me > 1 ? '以上' : ''}になるには`), fuda([2, 0, 1].map((j) => [SEKI[j] + (j ? '' : '（起家）'), p[j], j === m, j === m ? '自分' : ''])));
    const g = E('div', 'jgyo'); KARA(m).forEach((r, j) => { g.append(E('span', '', kara(r))); const L = []; [1, 2, 3, 4, 5, 6].forEach((h) => { const b = B('', TE[h], () => eraberu(b, j, h, () => L)); b.setAttribute('aria-label', `${kara(r)} ${TE[h]}`); b.setAttribute('aria-pressed', 'false'); L.push(b); g.append(b); }); }); ita.append(g);
  }
  const kado = (L, ita) => { const g = E('div', 'jkado'), bs = L.map(([t, f], j) => { const b = B('', undefined, () => eraberu(b, 0, j, () => bs)); b.setAttribute('aria-pressed', 'false'); if (t) b.append(E('b', 'jna', t)); b.append(f); return b; }); g.append(...bs); ita.append(g); };
  const ban = ([p, m]) => fuda([0, 1, 2].map((j) => [OYA[j], p[j], j === m, j === m ? '自分' : '']));
  const na2 = (j) => { const [kata, , , , mae] = T.q; return !mae ? '形の' + IRO[j] : kata === 'dare' ? ['点の多い人から', '点の少ない人から'][j] : j ? 'ツモ' : `${OYA[mae[3]]}から`; };
  function toi2(ita) {
    const [, ne, A, C, mae] = T.q; ita.append(P('kdai', NERAI[ne]));
    if (mae) { const [p, m, g, f] = mae; ita.append(P('kset', `南2局で${TE[RON.indexOf(g)]}を和了り、南3局へ。どちらの和了り方が、狙いに合いますか。`), ban([p, m])); }
    else ita.append(P('kset', '南3局の始め。自分の点は同じで、ほかの2人の点が違います。'));
    kado([[na2(0), ban(A)], [na2(1), ban(C)]], ita);
  }
  const mi3 = (p) => fuda(['自分', '相手', 'もう1人'].map((s, j) => [s, p[j], !j]));
  function toi3(ita) {
    const [g, F] = T.q; ita.append(P('kdai', g > 0 ? `最終戦の前で、相手に${g}枚負けている` : `最終戦の前で、相手に${-g}枚勝っている`), P('kset', '通算の枚数で並ぶ時。相手とは同じ卓で、終わりのチップだけで数えます。'));
    T.j = [0, 1, 2].sort(() => Math.random() - .5); kado(T.j.map((x, j) => ['形の' + IRO[j], mi3(F[x])]), ita);
  }
  // 四：同じ手を、1着との差だけ替えて見る。イとロの並びは毎回混ぜる
  const kt = (t) => tileEl(t, 'kt'), narabe = (c, L) => { const s = E('span', c); s.append(...L.map(kt)); return s; };
  function toi4(ita) {
    const [te, dora, nuki, yama, X, Y, L] = T.q; T.j = Math.random() < .5 ? [0, 1] : [1, 0]; T.r = L.filter((r) => r[1] >= 0);
    const h = P('kset', `南3局、${SEKI[T.q[8]]}で50000点の2着。1着は親、3着は同じ差だけ下。だれも曲げていない。ドラ`); h.append(narabe('jdora', dora), `${nuki ? `抜き${nuki}枚　` : ''}残り${yama}枚`);
    const k = E('div', 'jmati'); T.j.forEach((x, i) => { const [ki, n, w] = [X, Y][x], d = E('div'); d.append(E('b', 'jna', IRO[i]), narabe('', [ki]), E('small', '', '切り'), narabe('jw', w.map((z) => z * 4)), E('small', '', `待ち ${n}枚`)); k.append(d); });
    const g = E('div', 'jsa'); T.r.forEach(([sa], j) => { const d = E('div'), bs = [0, 1].map((i) => { const b = B('', IRO[i], () => eraberu(b, j, i, () => bs)); b.setAttribute('aria-label', `差${ten(sa)}点は${IRO[i]}`); b.setAttribute('aria-pressed', 'false'); return b; }); d.append(E('span', '', `差 ${ten(sa)}`), ...bs); g.append(d); });
    ita.append(h, narabe('jte', te), k, g);
  }
  function kota4(n) {
    const L = T.q[6], X = [T.q[4], T.q[5]]; let all = true; n.append(P('ksaki', T.q[7]));
    L.forEach(([sa, w, ...v]) => { const j = T.r.findIndex((r) => r[0] === sa), i = T.j.indexOf(w), ok = j < 0 || T.a[j] === i; all = all && ok;
      const o = [0, 0, 50 + sa]; o[T.q[8]] = 50; o[1 - T.q[8]] = 50 - sa; const z = (r) => TE[toku([o, T.q[8], 0, 0, 1], r)];
      const d = gyo(ok, `差 ${ten(sa)}`, j < 0 ? '差は小さい' : `${IRO[i]}${ok ? '' : `（選んだのは${IRO[T.a[j]]}）`}`), g = E('div', 'jhi'); T.j.forEach((x, q) => { const s = E('span', x === w ? 'ne' : ''); s.append(E('b', '', IRO[q]), narabe('', [X[x][0]]), E('small', '', '和了'), E('b', '', `${v[x][0]}%`), E('small', '', 'この局で1着'), E('b', '', `${v[x][1]}%`)); g.append(s); }); d.append(P('', `1着に届くのは、ツモなら${z(-1)}、親からなら${z(2)}。`), g); n.append(d); });
    n.append(P('kchu', '相手2人もコンピュータで、この手から打った時の割合です。')); return all;
  }
  function kimeru() { if (ima() < oshi) return; if (!T.done) { matsu(); kotae(); } else if (T.n + 1 < kumi.length) { T.n++; toi(); } else top(); }

  // ---- 答え
  const gyo = (ok, t, x, ...y) => { const d = E('div', 'jkot' + (ok ? ' ok' : ' ng')); d.append(E('b', '', t), E('span', 'kf', x), ...y.map((z) => E('p', '', z))); return d; };
  function kota1(n) {
    const q = T.q, [p, m, hon, kyo, me] = q; let all = true;
    KARA(m).forEach((r, j) => {
      const h = toku(q, r), a = ato(q, h, r), ok = T.a[j] === h; all = all && ok;
      const na = (i) => (i === m ? '自分' : SEKI[i]), shiki = (i, z) => { const d = z[i] - p[i]; return `${na(i)} ${ten(p[i])}${d ? `${d > 0 ? '＋' : '−'}${ten(Math.abs(d))}＝${ten(z[i])}` : 'のまま'}`; };
      // 競る相手：和了った後の並びで、目指す着順の境目にいる人
      const kyo2 = (z) => [0, 1, 2].filter((i) => i !== m).sort((x, y) => z[y] - z[x] || x - y)[me - 1], i = kyo2(a), b = ato(q, h - 1, r), k = kyo2(b);
      n.append(gyo(ok, kara(r), ok ? TE[h] : `${TE[h]}（選んだ手は${TE[T.a[j]]}）`, `${shiki(m, a)}、${shiki(i, a)}。${a[m] === a[i] ? `同点で、起家に近い${SEKI[m]}が上。` : ''}`, `${TE[h - 1]}だと ${ten(b[m])} と ${ten(b[k])}で、${b[m] === b[k] ? '同点でも届かない。' : '届かない。'}`));
    });
    if (hon || kyo) n.append(P('ksaki', [hon ? `${hon}本場は、ロンで＋${ten(hon)}、ツモで2人から${ten(hon)}ずつ。` : '', kyo ? `供託の${ten(kyo)}点も自分に入る。` : ''].join('')));
    return all;
  }
  function kota2(n) {
    const [, ne, A, C] = T.q, v = (x) => [x[2], x[3], -x[4]][ne], w = v(A) > v(C) ? 0 : 1, ok = T.a[0] === w;
    [A, C].forEach((x, j) => { const [p, m, mai, f, t] = x, o = [0, 1, 2].filter((i) => i !== m).sort((a, b) => p[b] - p[a]), sa = (i) => { const d = p[m] - p[i]; return `${OYA[i]}${d > 0 ? `より${ten(d)}上` : d < 0 ? `より${ten(-d)}下` : 'と同点'}`; };
      const d = gyo(j === w, na2(j), [j === w ? '狙いに合う' : '', j === T.a[0] ? '選んだ形' : ''].filter(Boolean).join('・'), `自分は${OYA[m]}の${ten(p[m])}。${o.map(sa).join('、')}。`), g = E('div', 'jwari');
      [['1着', Math.round(f) + '%', 1], ['3着', Math.round(t) + '%', 2], ['平均', `${fu(+mai.toFixed(1))}枚`, 0]].forEach(([a, b, c]) => { const s = E('span', c === ne ? 'ne' : ''); s.append(E('small', '', a), E('b', '', b)); g.append(s); }); d.append(g); n.append(d); });
    n.append(P('kchu', 'コンピュータどうしで、南3局の始めから終わりまで打った時の割合です。')); return ok;
  }
  function kota3(n) {
    const [g, F, w] = T.q, ok = T.j[T.a[0]] === w;
    T.j.forEach((x, j) => { const r = owari(F[x]), s = r[0] - r[1], c = s - g; n.append(gyo(x === w, '形の' + IRO[j], [x === w ? '上に立てる' : '', j === T.a[0] ? '選んだ形' : ''].filter(Boolean).join('・'), `自分 ${fu(r[0])}枚、相手 ${fu(r[1])}枚。この半荘の差は ${fu(s)}枚。`, `通算では ${fu(c)}枚${c === 0 ? '。並ぶだけで、上には立てない。' : '。'}`)); });
    return ok;
  }
  function kotae() {
    T.done = true; box.classList.add('kota'); const n = E('div', 'knai'), ok = [kota1, kota2, kota3, kota4][T.d](n), ita = box.querySelector('.kita'), h = E('div', 'kfuda'); kaku('abcd'[T.d] + T.i, ok ? 1 : 0);
    const p = T.d ? null : fuda([2, 0, 1].map((j) => [SEKI[j], T.q[0][j], j === T.q[1], '']));
    h.append(E('b', 'khan' + (ok ? ' ok' : ''), ok ? '正解' : 'ここを見直す')); if (p) h.append(p); n.tabIndex = 0; n.setAttribute('role', 'group'); n.setAttribute('aria-label', '答え');
    const tsu = () => ita.classList.toggle('tsu', n.scrollHeight - n.clientHeight - n.scrollTop > 6); n.addEventListener('scroll', tsu, { passive: true }); ita.replaceChildren(h, n, E('i', 'ktsu', '続きは下へ')); tsu();
    const k = box.querySelector('.kkin'); k.textContent = T.n + 1 < kumi.length ? '次の問へ' : '目次へ'; if (T.n + 1 < kumi.length) k.before(B('kshizu', 'ここまで', top));
    box.querySelector('.kse p').textContent = [ok ? 'はい、三つとも合っています。' : '', ok ? 'はい。狙いが決まると、目指す形も決まります。' : '狙いに合うのは、もう一つの形です。', ok ? 'はい。' : '着順だけでは決まりません。', ok ? 'はい。' : ''][T.d]; const kse = box.querySelector('.kse'); kse.style.visibility = kse.lastChild.textContent ? '' : 'hidden';   // 話す事が無い時は、名前も出さない
  }

  // ---- 開く・閉じる。閉じた直後の 0.6 秒は、後ろの画面が押されないように、見えない覆いで受ける
  let ura = []; const kesu = () => { ura.forEach((e) => { e.inert = false; }); ura = []; box.remove(); box = null; removeEventListener('keydown', kagi, true); };
  function tojiru() {
    if (!box || ima() < oshi) return; kesu();
    const o = E('div', 'kooi'); let t = 0; const m = () => { clearTimeout(t); t = setTimeout(() => o.remove(), 600); }; o.addEventListener('pointerdown', m); document.body.append(o); m();
    if (moto && moto.isConnected && moto !== document.body) moto.focus({ preventScroll: true });
  }
  const kagi = (e) => { if (e.key !== 'Escape' || e.repeat) return; e.preventDefault(); e.stopPropagation(); if (box.dataset.era) tojiru(); else if (box.dataset.men === 'top') era(); else top(); };
  function hiraku() {
    if (box) return; moto = document.activeElement; box = E('div', 'keiko jouken'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '稽古');
    const h = E('img', 'kheya'); h.src = NE + 'mado_ame.webp'; h.alt = ''; h.draggable = false; box.append(h, E('div', 'kkage'), E('div', 'knaka')); ura = [...document.body.children].filter((e) => !e.inert); ura.forEach((e) => { e.inert = true; }); document.body.append(box); addEventListener('keydown', kagi, true); era();
  }
  window.JOUKEN = { hiraku, kazu: KAZU, toku, owari, D: { ICHI, NI, SAN, YON } };
})();
