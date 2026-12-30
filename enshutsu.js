// 対局中の、レイとココの顔・掛け声・セリフ（1.06.197）。app.js から、下の return にある口だけで呼ぶ
//   守る事：対局を待たせない（待ち時間は足さない）／全員に見えている出来事だけに反応する（あなたの手・相手の伏せた手・計算の値は読まない）／
//   局の始めのセリフは、配牌の前に、牌の乱数とは別のくじで決める／ためておいて後から出さない
//   設定（なし・表情だけ・全部）は、この端末の中に覚える。掛け声の文字は「なし」でも出す（何が起きたかを伝える物なので。絵は付けない）
//   置き場所を卓の空きから探すのは、横長の新しい並び（newSeat）だけ。ほかの画面は、決まった場所に出す
window.EN = (() => {
  const NE = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '';   // 絵の置き場＝この台本と同じ所（ザンと DUO のページは1つ下にある）
  const KEY = 'tsuki.en.v1', REI = 1, KOKO = 2, CHUN = 26, HARU = 27, NATSU = 28, FUYU = 30, KITA = 23;   // REI・KOKO＝席（下家・上家）
  // 番号: [セリフ, 顔]。REI の番号は 23 まで、KOKO は 24 から
  const L = {
    1: ['どうぞ。始めましょう。', ''],
    2: ['そろそろ中が来る頃ね。', ''],
    3: ['リーチ。来るなら、どうぞ。', 'riichi'],
    4: ['リーチ。覚悟はできて？', 'riichi'],
    5: ['リーチ。……押してみる？', 'riichi'],
    6: ['リーチ。……さあ、押してこられる？', 'riichi'],
    7: ['チューリップ。……咲いたわね。', 'good'],
    8: ['追いかけるわ。リーチ。', 'riichi'],
    9: ['オープン。隠す気はないわ。', 'riichi'],
    10: ['中は、もらっておくわ。', 'good'],
    11: ['春ね。……悪くないわ。', ''],
    12: ['……こっちに来たわ。', 'good'],
    13: ['呼んだら来るのね、ココは。', 'good'],
    14: ['中が、連れてきてくれたわ。', 'good'],
    15: ['一発。……出来すぎね。', 'good'],
    16: ['……いま、手が震えたわ。', 'good'],
    17: ['……それだったのね。', 'sad'],
    18: ['やるじゃない。', 'sad'],
    19: ['……ココに取られたわ。', 'sad'],
    20: ['引かれたわ。', 'think'],
    21: ['供託も、あなたの分よ。', ''],
    22: ['流れたわね。', ''],
    23: ['1回だったわね。', 'good'],
    24: ['よろしくお願いしまーす！', ''],
    25: ['春、来ないかなー', 'think'],
    26: ['この親、3回は続けるよ！', 'riichi'],
    27: ['リーチ！ 押せ押せー！', 'riichi'],
    28: ['いっくよー！ リーチ！', 'riichi'],
    29: ['チューリップ、チューリップ', 'good'],
    30: ['ココも行くよ！ リーチ！', 'riichi'],
    31: ['オープン！ ぜんぶ見せちゃう！', 'good'],
    32: ['それ、もらうね！', 'riichi'],
    33: ['春きたー！', 'good'],
    34: ['来たー！ 言ってみるもんだね', 'good'],
    35: ['えー！ レイさんずるい！', 'sad'],
    36: ['北、4枚そろっちゃった！', 'surprise'],
    37: ['ほんとに来た！ こわい', 'surprise'],
    38: ['ツモー！ ロケット発射！', 'good'],
    39: ['うそ、一発！？', 'surprise'],
    40: ['やったー！ 役満だよ！', 'good'],
    41: ['ほら、言ったとおり！', 'good'],
    42: ['あーっ、振っちゃった！', 'sad'],
    43: ['レイさん、それ高い？', 'sad'],
    44: ['えー、いま引くの！？', 'surprise'],
    45: ['あとちょっとだったのにー！', 'think'],
  };
  const who = (id) => (id < 24 ? REI : KOKO), now = () => performance.now();
  const MARE = [16, 40];   // 役満のセリフ：10局に2本の数に入れない
  let v = { m: 2, d: 0, n: 0, no: 0, said: [[], []], used: {}, rc: [0, 0], pc: [0, 0], seen: [], st: 0, rep: 0, oya: ['', -1, 0, 0] };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.said) && Array.isArray(o.oya) && Array.isArray(o.seen) && o.used) v = { ...v, ...o }; } catch (e) { /* 読めない時は初めから */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* この画面の間だけ覚える */ } };
  const mode = () => ([0, 1, 2].includes(v.m) ? v.m : 2);
  const day = () => { const t = new Date(Date.now() - 5 * 3600e3); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5); };   // 朝5時で日が替わる（夜通し打っても、途中で「始めましょう」と言わない）
  const taku = () => typeof S !== 'undefined' && !!S && !rv && !['lobby', 'mio', 'menu', 'prof'].some((i) => $(i) && $(i).classList.contains('on'));
  const seatOf = (r) => (G.human + r) % 3;

  // ---- どのセリフを言えるか ----
  function ok(id) {
    const u = v.used[id], r = who(id);
    if (mode() !== 2 || !L[id]) return false;
    if (!MARE.includes(id) && v.said[r - 1].filter((n) => n > v.no - 10).length >= 2) return false;   // 1人10局に2本まで
    if (id === 2 && u && v.no - u[1] < 20) return false;
    return !u || u[0] !== v.d;   // 同じ文は1日に1回
  }
  function tsukau(id) {
    if (!MARE.includes(id)) v.said[who(id) - 1].push(v.no);
    v.used[id] = [v.d, v.no];
    if ([2, 25, 26].includes(id)) v.st = id;
    if (id === 26) v.oya[3] = 1;
    save();
  }
  // 組ごとに、言える最初の1つ
  const erabu = (gs) => gs.map((g) => g.find(ok)).filter(Boolean);
  const nagasa = (id) => Math.max(2240, 1120 + Array.from(L[id][0]).length * 116);

  // ---- 卓の上のセリフ（上の帯の空き）----
  let ts = [], hana = 0;   // ts＝これから言う分、hana＝いま出ているセリフの番号
  const ato = (ms, f) => ts.push(setTimeout(f, ms));
  function yame() { ts.forEach(clearTimeout); ts = []; hana = 0; document.querySelectorAll('.bandsay').forEach((x) => x.remove()); ['left', 'right'].forEach((p) => { kesu(p); }); }
  function iu(id, owari) {   // owari＝局の終わりの演出の間に言う物
    if (!ok(id) || !taku() || !newSeat() || !(S.status > 0 || owari)) return false;
    const ms = nagasa(id), r = who(id);
    if (!bandSay(r, L[id][0], ms, L[id][1])) return false;   // 空きに入らなければ、言わない（言った数にも入れない）
    hana = id; tsukau(id);
    if ([1, 2, 24, 25, 26, 11, 12, 13, 33, 34, 7, 29].includes(id)) okii(r, ms, [7, 29].includes(id) ? L[id][1] : '');
    return true;
  }
  function tsuzuke(ids, at) { let t = at; for (const id of ids) { ato(t, () => iu(id)); t += nagasa(id) + 180; } }

  // ---- 局の始め ----
  let mae = null;   // 局の始めに言う分（席に着いた時、まだ誰も動いていなければ言う）
  const mada = () => G.decs.every((c, i) => G.adv[i] === 8);   // 自分では、まだ何も決めていない（自動の北抜きは数えない）
  function kyoku(resume) {
    yame(); matsu = null; toki = {}; ['left', 'right'].forEach(kesu);
    if (resume) { mae = v.n === 1 && mada() && v.d === day() ? [1, 24] : null; return; }
    const d = day();
    if (v.d !== d) Object.assign(v, { d, n: 0, rc: [0, 0], pc: [0, 0] });
    v.n++; v.no++; v.seen = []; v.st = 0; v.rep = 0;
    v.said = v.said.map((q) => q.filter((n) => n > v.no - 10));
    v.oya = v.oya[0] === G.sid && v.oya[1] === G.dealer ? [G.sid, G.dealer, v.oya[2] + 1, v.oya[3]] : [G.sid, G.dealer, 1, 0];
    mae = null;
    if (v.n === 1) mae = [1, 24];
    else {
      const k = [2, 25].concat(G.dealer === seatOf(KOKO) && v.oya[2] === 1 ? [26] : []);
      for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
      const a = k.find((id) => Math.random() < 1 / 20 && ok(id));   // それぞれ20局に1回ほど
      if (a) mae = [a];
    }
    save();
  }
  function hajime(ms) {
    if (!mae || mode() !== 2 || !taku()) return;
    const m = mae; mae = null;
    if (mada() && S.status !== 0) tsuzuke(m.filter(ok), ms || 180);
  }

  // ---- 顔 ----
  let toki = {};   // 席ごとの、いっときの顔 { m：表情, t：終わり, k：大きさの印 }
  function katte(r, m, ms, k) {
    toki[r] = { m, t: now() + ms, k: k || '' };
    setTimeout(() => { if (typeof S !== 'undefined' && S && taku()) drawFaces(); }, ms + 20);
  }
  // 顔の表情。undefined を返したら、前の決まり（app.js の seatMood）
  let endAt = 0;
  function kao(i) {
    if (!mode()) return '';
    if (rv || !S || !newSeat()) return undefined;
    const r = rel(i), p = S.players[i];
    if (S.status === 0) {
      const w = S.wins.find((x) => x.who === i), katta = w || (S.nagashi && S.winner[0] === i);
      if (katta) return w && w.ippatsu && r === KOKO ? 'surprise' : 'good';
      if (ending && now() < endAt + 600) return p.riichi ? 'riichi' : '';   // 先にアガった人、次に払う人
      if ((S.rtype >= 2 || S.tezumari) && S.loser === i) return 'sad';
      if (S.wins.length || S.nagashi || S.tezumari) return kaoDelta(i) < 0 ? (r === KOKO ? 'surprise' : 'think') : '';
      return r === KOKO && S.tenpai[i] ? 'think' : '';
    }
    if (p.riichi) return 'riichi';
    const t = toki[r];
    return t && now() < t.t ? t.m : '';
  }
  const kaoK = (r) => (mode() && toki[r] && now() < toki[r].t && S.status > 0 ? toki[r].k : '');

  // ---- 掛け声（リーチ・オープン・ポン・カン・ロン・ツモ）----
  //   その時だけ、丸の顔が少し大きい絵になり、文字が肩に重なった1枚の絵のように、席の所に出る。長さは声の長さ（音を切っていても同じ）。短い声も、読める0.6秒は出す
  const NAGASA = { 'オープン': [920, 990] };   // [レイ, ココ]。ほかの声は0.37〜0.6秒
  const E = { 'リーチ': 'riichi', 'オープン': 'riichi', '手詰まり': 'sad', 'ロン': 'cutin', 'ツモ': 'cutin' };
  // 人物と文字が1枚になった絵（koe_rei_riichi.webp など。横4：縦3）。me＝あなた（文字だけの絵、450×294）。
  //   先に読んでおき、読み終えた絵だけを使う。まだの時・読めない時は、下の組み立て（あなたは文字）で出す
  const GO = { 'リーチ': 'riichi', 'オープン': 'open', 'オープンリーチ': 'open', 'ポン': 'pon', 'カン': 'kan', 'ロン': 'ron', 'ツモ': 'tsumo', '流し役満': 'nagashi', '手詰まり': 'tezumari' };
  const MEZURA = { nagashi: 1, tezumari: 1 };   // めったに出ない言葉の絵は、いつもの絵の後から読む
  let mezuraOk = false, mezuraMatsu = 0;
  const aru = (text) => !!GO[text.replace(/\n/g, '')];   // 絵のある言葉か（ザンと DUO は、絵のある言葉だけを掛け声の絵にする）
  const ICHI = {};   // 'rei_riichi' など → { x：絵, ok：読み終えた }
  function yomu() {
    if (!mode()) return;   // 「なし」では絵を出さない
    if (!mezuraMatsu) mezuraMatsu = setTimeout(() => { mezuraOk = true; yomu(); }, 6000);
    ['rei', 'koko', 'me'].forEach((w) => new Set(Object.values(GO)).forEach((g) => {
      const k = w + '_' + g; if (ICHI[k] || (MEZURA[g] && !mezuraOk)) return;
      const x = new Image(), o = ICHI[k] = { x, ok: false };
      x.alt = ''; x.draggable = false; x.src = artSrc({ src: `${NE}koe_${k}.webp` });
      x.decode().then(() => { o.ok = true; }, () => { delete ICHI[k]; });   // 読めなかった絵は、次の掛け声の時にもう一度読んでみる
    }));
  }
  // 文字を出す所はここだけ。1字ずつ置く（--i：何番目か）。縁は、同じ字を後ろに重ねて描く（index.html の .moji i::before）
  function moji(t) {
    const cs = Array.from(t), m = el('span', 'moji n' + cs.length);
    cs.forEach((x, i) => { const k = el('i', '', x); k.dataset.t = x; k.style.setProperty('--i', i); m.append(k); });
    return m;
  }
  function kakegoe(c, r, text) {   // c に中身を入れて、出しておく長さ（ミリ秒）を返す
    const t = r ? text.replace(/\n?リーチ$/, (m, k) => (k ? '' : m)) : text, ms = r && NAGASA[t] ? NAGASA[t][r - 1] : t.length > 3 ? 1000 : 600;
    c.classList.add('koe');
    c.style.setProperty('--d', ms + 'ms');
    const w = CHARS[r], g = mode() && GO[t] && ICHI[(r ? w.id : 'me') + '_' + GO[t]], ichi = !!g && g.ok;
    yomu();
    if (mode() && (r || ichi)) {
      const e = el('span', 'kao');
      if (ichi) { e.append(g.x); c.classList.add('ichi'); }
      else {
        const [x, y, z] = charaImg(w, E[t] || 'good').face;
        e.innerHTML = charaSvg(r, true, E[t] || 'good').replace(/viewBox="[^"]*"/, `viewBox="${x - z * .14} ${y - z * .1} ${z * 1.28} ${z * 1.32}"`);   // 丸の顔より広く、肩まで
      }
      e.setAttribute('aria-hidden', 'true');
      if (r) c.style.setProperty('--c', w.color);
      c.classList.add(r ? 'ari' : 'me');
      c.append(e);
    }
    c.append(moji(t));   // 1枚の絵の時も入れておく（場所が無くて文字だけにする時と、読み上げのため）
    return ms;
  }

  // ---- 話す時の大きい絵 ----
  const kaoE = {};   // 席ごとの、いま出ている大きい絵 { e, t }
  const POS = ['', 'right', 'left'];
  function kesu(p) { const o = kaoE[p]; if (!o) return; clearTimeout(o.t); o.e.remove(); delete kaoE[p]; const f = document.querySelector('#center .ficon.' + p); if (f) f.classList.remove('enk'); }
  function okii(r, ms, m) {
    if (!mode() || !newSeat()) return;
    const p = POS[r]; kesu(p);
    const e = el('div', 'enh bust ' + p), f = el('span', 'fc');
    e.setAttribute('aria-hidden', 'true');
    const [x, y, z] = charaImg(CHARS[r], m).face;
    f.innerHTML = m ? charaSvg(r, true, m).replace(/viewBox="[^"]*"/, `viewBox="${x - z * .2} ${y - z * .2} ${z * 1.4} ${z * 1.4}"`) : charaSvg(r, false, '').replace(/viewBox="[^"]*" preserveAspectRatio="[^"]*"/, `viewBox="${r === KOKO ? '86 0 510 532' : '110 0 476 497'}" preserveAspectRatio="xMidYMid slice"`);
    e.append(f, el('b', '', CHARS[r].short));
    e.hidden = true;
    $('table').appendChild(e);
    kaoE[p] = { e, t: setTimeout(() => kesu(p), ms) };
    outSoon();
  }
  const kata = (c, k) => { c.hidden = false; ['s', 'ss', 'ji', 'mini'].forEach((x) => c.classList.toggle(x, k.includes(x))); c.style.width = ''; };
  // 新しい並びでない画面（小さい横・縦・前の牌の絵）の掛け声：盤の横の空きに。どの大きさも入らなければ、小さい字だけを前の札の場所に
  function hoka(c, p) {
    const R = vRect, t = R($('table')), cr = R($('center')), a = R(document.querySelector('.app')), hr = R($('handrow')), hard = [], soft = [];
    document.querySelectorAll('#table .t, #handrow .t, :is(#bandL, #bandR) :is(button, .t, .lbl, .ibox), #tsw button, #center, #table .ficon, .app > .top').forEach((e) => { const q = R(e); if (q.width) (e.getAttribute('aria-label') === '伏せた牌' ? soft : hard).push({ left: q.left - 3, right: q.right + 3, top: q.top, bottom: q.bottom }); });   // 3＝斜めの字の縁の分
    kata(c, []);
    const q = R(c), o = { x0: Math.max(0, p === 'left' ? a.left : cr.right), x1: p === 'left' ? cr.left : a.right, y0: Math.max(0, t.top), y1: Math.min(t.bottom, hr.top), hard, soft };
    for (const k of [...(c.classList.contains('ari') ? [[], ['s'], ['s', 'ss']] : []), ['ji'], ['ji', 'mini']]) {
      kata(c, k);
      const W = c.offsetWidth, H = c.offsetHeight, g = spotFind(W, H, { ...o, xP: (q.left + q.right - W) / 2, yP: q.top });
      if (g) { spotPut(c, g.p, t); return; }
    }
    c.style.left = c.style.top = c.style.right = c.style.margin = '';
  }
  // 出ている大きい絵・掛け声・抜いた牌の札を、いまの卓の空きに置く。大きい形、小さい形の順に試し、どれも入らなければ出さない（卓を描き直すたびに、描かれる前に呼ばれる）
  function oku() {
    const tb = $('table');
    for (const p of ['left', 'right']) {
      const o = kaoE[p], c = tb.querySelector(':scope > .callout.' + p), fi = document.querySelector('#center .ficon.' + p);
      if (fi) fi.classList.remove('enk', 'kg');
      if (!o && !c) continue;
      const app = document.querySelector('.app');
      if (!fi || !newSeat()) { if (o) o.e.hidden = true; if (c && c.classList.contains('koe')) hoka(c, p); continue; }
      const R = vRect, a = R(app), t = R(tb), cs = getComputedStyle(app), cr = R($('center')), top = document.querySelector('.app > .top'), mig = p === 'right';
      const x0 = mig ? cr.right + 3 : a.left + (parseFloat(cs.paddingLeft) || 0) + 2, x1 = mig ? a.right - (parseFloat(cs.paddingRight) || 0) - 2 : cr.left - 3;
      const y0 = Math.max(a.top + (parseFloat(cs.paddingTop) || 0) + 2, top && top.offsetHeight ? R(top).bottom + 2 : 0), y1 = Math.min(a.bottom - 2, vH() - 2, R($('handrow')).top - 2);
      const hard = [], soft = [], add = (q, s) => { if (q.width && q.right > x0 - 4 && q.left < x1 + 4) (s ? soft : hard).push(q); };
      document.querySelectorAll('#table .t, #handrow .t, #table .hnum').forEach((e) => add(R(e), e.getAttribute('aria-label') === '伏せた牌'));
      document.querySelectorAll('.edge.hout .ehand .cell.bk').forEach((e) => add(R(e), true));
      document.querySelectorAll('#center .cwait > *').forEach((e) => add(R(e)));
      const frc = fi.querySelector('.frc:not(:empty)');   // 顔の下のリーチの札。その人の掛け声の絵だけは、重なってよい
      ['center', 'tsw'].forEach((id) => { const e = $(id); if (e && e.offsetWidth) add(R(e)); });
      document.querySelectorAll('#tsw button, :is(#bandL, #bandR) :is(button, .t, .lbl, .ibox, .rvstrip)').forEach((e) => { if (e.offsetWidth) add(R(e)); });   // 下の左右の枠は、中に出ている物だけを避ける。「迷った」は枠の外に付く
      const f = R(fi.querySelector('.fc')), cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2, base = { x0, x1, y0, y1, hard, soft };
      const soba = (W, H, lim) => { const g = spotFind(W, H, { ...base, xP: cx - W / 2, yP: cy - H / 2 }); return g && Math.abs(g.p[0] + W / 2 - cx) < lim && Math.abs(g.p[1] + H / 2 - cy) < lim ? g : null; };   // 丸の顔のすぐ近く
      const koe = !!c && c.classList.contains('koe');
      if (koe && c.classList.contains('ari') && [[], ['s'], ['s', 'ss']].some((k) => {   // 絵と文字の1組：丸の顔に替わって出る
        kata(c, k);
        const g = soba(c.offsetWidth, c.offsetHeight, 60);
        if (g) { spotPut(c, g.p, t); fi.classList.add('enk', 'kg'); if (o) o.e.hidden = true; }
        return !!g;
      })) continue;
      if (frc) add(R(frc));
      let h = null;
      if (o) {
        o.e.hidden = false;
        const W = o.e.offsetWidth, H = o.e.offsetHeight, g = soba(W, H, 44);
        if (g) { spotPut(o.e, g.p, t); h = { left: g.p[0], top: g.p[1], right: g.p[0] + W, bottom: g.p[1] + H }; hard.push(h); fi.classList.add('enk'); } else o.e.hidden = true;
      }
      if (!c) continue;
      const fr = h || R(fi);
      const done = [[[], 1], [['mini'], 1], [['mini'], 0]].some(([k, y]) => {   // 文字（札）だけを、顔の横に
        if (h && !y) return false;
        kata(c, koe ? ['ji', ...k] : k);
        const W = c.offsetWidth, H = c.offsetHeight, g = spotFind(W, H, { ...base, hard: h || !y ? hard : hard.concat(fr), xP: mig ? fr.left - W - 4 : fr.right + 4, yP: cy - H / 2 });
        if (g) spotPut(c, g.p, t);
        return !!g;
      });
      if (!done) c.hidden = true;   // 入らない：リーチは顔の下の札、鳴き・抜きは牌の列で分かる
    }
  }

  // ---- 出来事（app.js の announce から。リーチ・ポン・カン・抜き。全員に見えている物だけ）----
  const JUN = ['open', 'reach', 'kan', 'pon', 'pull'];
  function dekigoto(xs, hayai) {
    if (!xs.length || !newSeat()) return;
    if (xs.some((x) => x.k !== 'pull')) { yame(); mae = null; }   // 抜きは1局に何度もあるので、その抜きに言う事がある時だけ、前のセリフと替える
    if (rv || S.status === 0) return;   // 宣言牌でロンされた時は、ロンだけ
    let kae = false;
    for (const x of xs) {
      x.r = rel(x.i);
      const key = [x.k, x.r, x.n, x.t].join();   // 「戻す」で同じ事がもう一度起きても、数えず、話さない
      x.mou = v.seen.includes(key);
      if (!x.mou) { v.seen.push(key); kae = true; if (x.r && x.k === 'reach') v.rc[x.r - 1]++; if (x.r && x.k === 'pon') v.pc[x.r - 1]++; }
      if (!mode()) continue;
      if (x.k === 'reach' || x.k === 'open') { if (!x.r) [REI, KOKO].forEach((r) => katte(r, 'think', 1500, 'think')); }
      else if (x.r && (x.k !== 'pull' || x.t === HARU || x.t === NATSU || (x.t === FUYU && x.fuyu === 2))) katte(x.r, 'good', 900, 'good');
    }
    if (kae) save();
    if (mode() !== 2 || hayai) return;
    const x = JUN.map((k) => xs.find((q) => q.k === k)).find(Boolean);
    if (!x || !x.r || x.mou) return;
    const ids = erabu(kouho(x)).slice(0, 2);
    if (!ids.length) return;
    yame(); mae = null;
    tsuzuke(ids, { open: 1140, reach: 810, pon: 560 }[x.k] || 480);
  }
  function kouho(x) {
    const rei = x.r === REI, g = [];
    if (x.k === 'open') g.push([rei ? 9 : 31]);
    if (x.k === 'reach') g.push([...(x.oi ? [rei ? 8 : 30] : []), ...(v.rc[x.r - 1] === 1 ? [rei ? 3 + v.d % 4 : 27 + v.d % 2] : [])]);   // 2回目からは、掛け声だけ
    if (x.k === 'pon' && rei && x.t === CHUN) { g.push([10]); if (v.st === 2 && !v.rep) { v.rep = 1; g.push([37]); } }
    if (x.k === 'pon' && !rei && v.pc[1] === 1) g.push([32]);
    if (x.k === 'pull' && x.t === HARU) {
      if (v.st === 25 && !v.rep) { v.rep = 1; g.push(...(rei ? [[12, 11], [35]] : [[34, 33], [13]])); } else g.push([rei ? 11 : 33]);
    }
    if (x.k === 'pull' && x.t === FUYU && x.fuyu === 2) g.push([rei ? 7 : 29]);
    if (x.k === 'pull' && !rei && x.t === KITA && x.kita === 4) g.push([36]);
    return g;
  }

  // ---- 局の終わりと、結果の画面 ----
  let matsu = null;   // 結果の画面で言う分 { id, page }
  function owari() {
    yame(); mae = null; matsu = null; toki = {};
    ['left', 'right'].forEach(kesu);
    endAt = now();
    if (rv || !newSeat() || !mode()) return;
    ato(600, () => { if (ending && taku()) drawFaces(); });   // 掛け声の後で、払う人の顔が替わる
    if (mode() !== 2) return;
    matsu = kecchaku();
    if (matsu && matsu.id === 43) ato(650, () => { if (ending) iu(43, true); });
  }
  function kecchaku() {
    const me = S.wins.find((w) => w.who === G.human), w = me || S.wins[0], g = [], lo = S.rtype >= 2 && !S.tezumari ? rel(S.loser) : -1;
    if (S.tezumari || S.nagashi) return null;
    if (me) g.push([...(w.det.kyotaku >= 3 ? [21] : []), ...(lo === REI ? [17, 18] : lo === KOKO ? [42] : [20, 44])]);
    else if (w && lo !== 0) {   // あなたが振り込んだ時は、誰も喜ばない
      const rei = rel(w.who) === REI, a = [];
      if (w.rank === 5 || (rei && w.rank > 5)) { if (S.delta[G.human] >= 0) a.push(rei ? 16 : 40); }
      if (w.ippatsu) a.push(rei ? 15 : 39);
      if (rei && S.players[w.who].hand.concat(...S.players[w.who].melds.map((m) => m.tiles)).some((t) => tileKind(t) === CHUN)) a.push(14);
      if (!rei && w.tsumo) a.push(38);
      g.push(a);
      if (lo === REI) g.push([19]);
    } else if (!w) {
      if (!S.tenpai.some(Boolean)) g.push([22]); else if (S.tenpai[seatOf(KOKO)]) g.push([45]);
    }
    if (lo !== 0 && v.oya[3] && S.dealer === seatOf(KOKO)) {   // 「3回は続けるよ」と言った親の、その後
      if (v.oya[2] === 1 && S.nextDealer !== S.dealer) g.push([23]);
      if (v.oya[2] === 3 && S.nextDealer === S.dealer) g.push([41]);
    }
    let id = erabu(g)[0];
    if (!id && w && !me && rel(w.who) === REI && lo === KOKO && ok(43)) id = 43;
    return id ? { id, page: w ? S.wins.indexOf(w) : 0 } : null;
  }
  // 結果の画面。sunda＝申告を数え終わった。役満のセリフは、画面が「役満」と言う前に出さない
  function kekka(sunda) {
    if (!matsu || matsu.page !== resPage || mode() !== 2 || rv || !newSeat() || (MARE.includes(matsu.id) && !sunda)) return;
    const { id } = matsu, r = who(id), sh = $('sheetbody'), art = sh.querySelector('.rmid.art'), top = sh.querySelector('.rtop');
    if (v.used[id] && v.used[id][0] === v.d ? hana !== id : !ok(id)) { matsu = null; return; }
    const b = el('div', 'ensay' + (art ? '' : ' yoko')), f = el('span', 'fc');
    b.style.setProperty('--c', CHARS[r].color);
    f.innerHTML = charaSvg(r, true, L[id][1]);
    if (!art || rel(S.wins[resPage].who) !== r) b.append(f);   // 立ち絵がその人なら、顔は付けない
    b.append(el('span', 'tx', L[id][0].replace(/^……/, '……\u2060')));   // 頭の「……」だけの行を作らない
    if (art) art.appendChild(b); else if (top) top.insertBefore(b, top.querySelector('.rbtns')); else return;
    const q = b.getBoundingClientRect(), tx = b.querySelector('.tx');
    if (!q.width || tx.scrollWidth > tx.clientWidth + 1 || tx.scrollHeight > tx.clientHeight + 1 || (top && top.scrollWidth > top.clientWidth + 1)) { b.remove(); matsu = null; return; }
    if (hana !== id) tsukau(id);
    hana = 0; matsu = null;
  }

  function settei() {
    const g = $('ensg'); if (!g) return;
    g.replaceChildren(...['なし', '表情だけ', '全部'].map((t, i) => {
      const b = el('button', mode() === i ? 'on' : '', t); b.type = 'button'; b.setAttribute('aria-pressed', mode() === i);
      b.addEventListener('click', () => { v.m = i; save(); if (i < 2) { yame(); mae = null; matsu = null; } if (!i) ['left', 'right'].forEach(kesu); settei(); }); return b;
    }));
  }
  return { mode, kyoku, hajime, dekigoto, owari, kekka, kao, kaoK, kakegoe, aru, yomu, oku, yame, settei };
})();
