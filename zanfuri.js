'use strict';
// 「振り返る」のザンの帳面：成績と、見直す局選び（1手ずつ見る画面は zan/zan_miru.js）。DUO は成績だけ（TA）。端末に残した半荘の記録（tsuki.halves.v1）と、それより前の半荘のまとめ（tsuki.halves.mae.v1、手順なし）を読むだけで、書き込みも計算もしない（印とメモは shirushi.js を通して書く。レートとゲーム代の設定は RATE に書く）。
// 形は zanfuri.css、入口は app.js の TAKU（ザンの miru）
const ZFU = (() => {
  const HITO = 12, MODORI = 'tsuki.furi.modori', DAKE = 'tsuki.furi.shirushi', GYO = 'tsuki.furi.gyo', NOKORU = 300, KYOKU = ['東1局', '東2局', '東3局', '南1局', '南2局', '南3局'];   // NOKORU＝half.js の CAP_ALL（これより古い半荘は、着順と枚数のまとめだけが残る）
  const E = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };
  const ints = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isInteger);
  const okR = (r, t) => !!r && t.rule.includes(r.rule) && r.st === 'done' && [0, 1, 2].includes(r.hs) && !!r.end && ['pts', 'rank', 'score', 'chip'].every((k) => ints(r.end[k], 3)) && (r.hands === undefined ? ints(r.k, 3) : Array.isArray(r.hands) && r.hands.length > 0 && r.hands.every((h) => h && ints(h.delta, 3) && ints(h.chip, 3)));   // k＝まとめの [局数, 和了, 放銃]
  // 卓ごとの違い。mai＝1半荘の収支（ザンは枚。DUO は1,000点を1と数え、祝儀1枚は2）、tan＝その単位。レートの初めの値は RT
  const DUO_HI = [['duo-bbbg', '通常'], ['duo-g', '緑ぽっち'], ['duo', '虹'], ['duo-25', 'お正月']];
  const TA = {
    zan: { na: 'ザン', key: 'tsuki.halves.v1', mae: 'tsuki.halves.mae.v1', rule: ['zan'], mai: (r) => r.end.score[r.hs] + r.end.chip[r.hs], tan: '枚', chip: 1, miru: true },
    duo: { na: 'DUO', key: 'tsuki.duo.halves.v1', mae: 'tsuki.duo.halves.mae.v1', rule: DUO_HI.map((x) => x[0]), mai: (r) => r.end.score[r.hs] + 2 * r.end.chip[r.hs], tan: '', chip: 2, miru: false } };
  let CHO = TA.zan;   // いま開いている帳面
  // 終わった半荘だけ、新しい順。mada＝記録はあるのに読めない。kake＝前の半荘のまとめが読めない（合計が残っている半荘だけになる）
  function yomuMae(t) { if (!t.mae) return []; try { const m = JSON.parse(localStorage.getItem(t.mae) || '{"halves":[]}'); return Array.isArray(m.halves) ? m.halves : null; } catch (e) { return null; } }
  function yomu(id) {
    const t = TA[id || 'zan'], ok = (r) => okR(r, t); let a = null; try { a = JSON.parse(localStorage.getItem(t.key) || 'null'); } catch (e) { return { L: [], yame: 0, kei: 0, mada: true }; }
    const m = yomuMae(t); if (!a) { if (!m) return { L: [], yame: 0, kei: 0, mada: true }; a = { halves: [] }; }   // 半荘の記録が無くても、まとめだけがある端末では、まとめを数える
    if (!Array.isArray(a.halves)) return { L: [], yame: 0, kei: 0, mada: true };
    const aru = new Set(a.halves.map((r) => r && r.id)), Z = (m || []).filter((r) => r && typeof r.id === 'string' && r.id && !aru.has(r.id)).concat(a.halves);
    return { L: Z.filter(ok).sort((x, y) => (Date.parse(y.t) || 0) - (Date.parse(x.t) || 0)), yame: Z.filter((r) => r && t.rule.includes(r.rule) && r.st === 'void').length, Z, kei: a.halves.length, kake: !m, mada: false };
  }
  const mai = (r) => CHO.mai(r);
  // ---- レートとゲーム代 ---- この端末の中だけの計算。記録には書かず、いまの値で全部の半荘を計算し直す。mai が 0 なら枚数だけ
  // RT＝卓ごとの初めの値と言葉。mai＝収支の1（ザンと五等は1枚、DUO は1,000点。DUO の祝儀1枚は2と数えるので、円もその2倍）の円、ba＝ゲーム代の円、san＝ゲーム代を1回引く単位、kz＝ゲーム代の刻み。五等は半荘が無いので、1局ごと
  const RT = {
    zan: { mai: 500, ba: 500, kz: 100, na: '1枚', san: '1半荘', tan: '枚', bun: '1枚を0円にすると、枚数だけになります。' },
    duo: { mai: 100, ba: 500, kz: 100, na: '1,000点', san: '1半荘', tan: '', bun: '祝儀1枚は、1,000点の2倍です。1,000点を0円にすると、円は出ません。' },
    go5: { mai: 100, ba: 100, kz: 10, na: '1枚', san: '1局', tan: '枚', bun: '1枚を0円にすると、枚数だけになります。' } };
  const RATE = 'tsuki.rate.v1', RMAX = { mai: 5000, ba: 5000 }, rOk = (x, k) => Number.isInteger(x) && x >= 0 && x <= RMAX[k];
  const rId = () => Object.keys(TA).find((k) => TA[k] === CHO);
  function rAll() { try { const o = JSON.parse(localStorage.getItem(RATE) || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  let rIma = null;   // 書けない端末でも、開いている間は替えた値を使う
  function rate(id = rId()) { const o = (rIma && rIma[id]) || rAll()[id] || {}; return { mai: rOk(o.mai, 'mai') ? o.mai : RT[id].mai, ba: rOk(o.ba, 'ba') ? o.ba : RT[id].ba }; }
  function rPut(id, v) { const o = rAll(); o[id] = v; rIma = o; try { localStorage.setItem(RATE, JSON.stringify(o)); } catch (e) { flash('この端末に残せませんでした。閉じると、前の値に戻ります'); } }
  // 刻み：100円までは10円、その上は50円。ゲーム代は kz
  const rUgoku = (id, k, v, d) => { const s = k === 'ba' ? RT[id].kz : d > 0 ? (v < 100 ? 10 : 50) : v <= 100 ? 10 : 50; return Math.max(0, Math.min(RMAX[k], v + d * s)); };
  const yen = (n) => n.toLocaleString('ja-JP') + '円', yenB = (n, cls) => { const b = E('b', 'zfs' + (n > 0 ? ' pos' : n < 0 ? ' neg' : '') + (cls ? ' ' + cls : '')); b.append((n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('ja-JP'), E('i', '', '円')); return b; };
  const tedori = (sum, n, r) => sum * r.mai - n * r.ba;
  // 和了は点が増えた局、放銃は、記録に残した放銃の席（lo）の局。
  //  lo の無い前の記録は、ロンの局でいちばん減らした席。1,000点の放銃と、もう1人のリーチ棒が同じ額の時は、自分が曲げていなければ自分の放銃（流局と、ツモられた局は入れない。half.js の matome と同じ）
  const hoju = (h, s) => { const d = h.delta[s]; if (h.type < 2 || d >= 0) return false; if (Number.isInteger(h.lo)) return h.lo === s; const o = h.delta.filter((x, i) => i !== s); return o.every((x) => x >= d) && (o.every((x) => x > d) || !(Array.isArray(h.decs) ? h.decs : []).some((c) => c >= 1000 && c < 3000)); };
  function kyoku(r) {
    if (!r.hands) return { n: r.k[0], wa: r.k[1], ho: r.k[2] };
    let n = 0, wa = 0, ho = 0;
    for (const h of r.hands) { const d = h.delta[r.hs]; n++; if (h.type >= 1 && d > 0) wa++; else if (hoju(h, r.hs)) ho++; }
    return { n, wa, ho };
  }
  function matome(L) {
    const n = L.length, v = L.map(mai), sum = v.reduce((a, x) => a + x, 0), m = n ? sum / n : 0, k = L.map(kyoku).reduce((a, x) => ({ n: a.n + x.n, wa: a.wa + x.wa, ho: a.ho + x.ho }), { n: 0, wa: 0, ho: 0 });
    return { n, sum, m, jun: [0, 1, 2].map((j) => L.filter((r) => r.end.rank[r.hs] === j).length), hei: n ? L.reduce((a, r) => a + r.end.rank[r.hs] + 1, 0) / n : 0,
      ten: L.reduce((a, r) => a + r.end.score[r.hs], 0), chip: L.reduce((a, r) => a + r.end.chip[r.hs], 0), k };
  }
  const fu = (x, d) => { const t = Math.abs(x).toFixed(d || 0); return (+t === 0 ? '±' : x > 0 ? '+' : '−') + t; };
  const kugiri = (t) => t.replace(/\d+/, (z) => (+z).toLocaleString('ja-JP')), kazu = (x, tan, d, iro) => { const b = E('b', 'zfs' + (iro ? (x > 0 ? ' pos' : x < 0 ? ' neg' : '') : '')); b.append(kugiri(iro ? fu(x, d) : x.toFixed(d || 0)), E('i', '', tan)); return b; };
  // 合計の一言。何度も見て、たまたま超えた時に喜ばないように、古い方から100半荘ごとの区切りの平均だけで決める（ザンだけ。卓の成績の画面と同じ線。1半荘の散らばりは約15枚で、30÷√半荘数がその2倍の誤差）
  function hitokoto(L) {
    const n = Math.floor(L.length / 100) * 100, m = n ? L.slice(L.length - n).reduce((a, r) => a + mai(r), 0) / n : 0;
    const kei = L.reduce((a, r) => a + mai(r), 0);   // 区切りの後に大きく動いて、今の合計と向きが違う時は言わない
    if (n && m * kei > 0 && Math.abs(m) >= 30 / Math.sqrt(n)) return `運だけとは言いにくい${m > 0 ? '勝ち' : '負け'}です。`;
    return `まだ、運で出る差です。1半荘あたり±${(30 / Math.sqrt(L.length)).toFixed(1)}枚ほどは、運だけで動きます。`;
  }
  const kumi = (r) => (Array.isArray(r.pol) ? r.pol : []).filter((x, i) => i !== r.hs).sort().join();   // 席が入れ替わっても、同じ二人
  // いま卓に座る二人（打ちかけの半荘の人か、受付で選んである人）と打った半荘の、いちばん新しい打ち方の組。その二人とまだ打ち終えていない時は ''
  const dare = (r) => (Array.isArray(r.hito) && r.hito.length === 3 ? r.hito.filter((x, i) => i !== r.hs) : ['rei', 'koko']).sort().join();   // hito の無い前の半荘は、レイとココ
  function imaKumi(L) { const z = typeof zanSeki === 'function' ? zanSeki() : null, k = z ? z.s.slice().sort().join() : '', r = z ? L.find((x) => dare(x) === k) : L[0]; return r ? kumi(r) : ''; }
  const utiwake = (r) => { const e = E('small'); e.append(E('span', '', `着順の点${fu(r.end.score[r.hs])}`), ' ', E('span', '', `祝儀${fu(r.end.chip[r.hs])}`)); return e; };
  const hizuke = (t) => { const d = new Date(t); return Number.isFinite(d.getTime()) ? `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''; };
  let pol = false, kazuMiru = HITO, mita = '', dake = false;   // dake＝印の付いた物だけ
  // ---- 印とメモ（shirushi.js）---- まだ終わっていない半荘・途中でやめた半荘も、印があれば「印だけ」に出す（終わった局は見直せる）
  const srs = () => (typeof SRS === 'undefined' ? [] : SRS.zenbu()), tochu = (r) => r.st !== 'done';
  const okT = (r) => !!r && r.rule === 'zan' && ['open', 'void'].includes(r.st) && typeof r.id === 'string' && [0, 1, 2].includes(r.hs) && Array.isArray(r.hands) && r.hands.every((h) => h && ints(h.delta, 3) && ints(h.chip, 3) && ints(h.pts, 3));
  const kyNa = (x) => (KYOKU[x.ky] || '') + (x.h ? ` ${x.h}本場` : '');
  // 終わっていない局（打っている途中、途中でやめた局）の始まり：[何局目・本場・親・持ち点]
  const kyY = (q) => (q && SRS.yoiY(q.y) ? q.y.x : null), hajime = (r, i, q) => { const z = r.hands[r.hands.length - 1], n = z && z.next; return kyY(q) || r.hands[i] || (i !== r.hands.length ? null : !z ? { ky: 0, h: 0, d: r.kiya } : n && ints(n.pts, 3) ? n : null); };
  const naO = (r, i, q) => { const x = hajime(r, i, q); return (x && kyNa(x)) || '途中の局'; };
  // 半荘の記録がまだ無い物：打っている途中の半荘（1局目）と、1局目でやめた半荘
  function hoka(Z, M) {
    let l = null; try { l = JSON.parse(localStorage.getItem('tsuki.half.live.v1') || 'null'); } catch (e) { /* 読めない時は無い物とする */ } l = l && okT(l.half) ? l.half : null; ima2 = l ? l.id : '';
    const aru = new Set(Z.map((r) => r && r.id)), o = []; if (l && !aru.has(l.id)) { o.push(l); aru.add(l.id); }
    M.forEach((q) => { if (kyY(q) && !aru.has(q.h)) { aru.add(q.h); o.push({ id: q.h, rule: 'zan', st: 'void', t: q.y.t, hs: q.y.hs, kiya: q.y.kiya, pol: q.y.pol, hands: [], doko: q.i ? kyNa(q.y.x) : '' }); } }); return o;
  }
  let ima2 = '';   // いま打っている半荘
  const shirushi = (r, M) => M.filter((q) => q.h === r.id && (q.i < r.hands.length || (q.i === r.hands.length && tochu(r)) || !!kyY(q))).sort((a, b) => a.i - b.i);
  function shiori(t) { const e = E('span', 'srl'); e.append(E('i', 'sri'), E('span', '', t)); return e; }
  // 半荘の行に添える1行：半荘のメモ、印の付いた局の名前、局のメモ
  const shirushiBun = (r, L) => { const a = L.find((q) => q.i < 0), K = L.filter((q) => q.i >= 0), s = K.find((q) => q.s); return [a ? a.s || '半荘' : '', K.map((q) => naO(r, q.i, q)).join('・'), !(a && a.s) && s ? s.s : ''].filter(Boolean).join('　'); };
  // 印の1行（押すとメモの紙）
  function memoGyo(r, i, q) { const b = botan('srl srb' + (q ? '' : ' nashi'), undefined, () => SRS.kami(r.id, i, i < 0 ? 'この半荘' : naO(r, i, q), () => kaku(true))); b.append(E('i', 'sri'), E('span', '', q ? q.s || (i < 0 ? 'この半荘に印' : '印') : 'この半荘に印を付ける'), E('em', '', q ? (q.s ? '直す' : 'メモを書く') : 'メモも書けます')); return b; }
  // 見ていた行へ戻る：han＝半荘の一覧で押した行、mita2＝いま印を付けている行。別のページから戻る時のために、この窓の間だけ覚える
  let han = null, mita2 = null, machi = false;   // machi＝待ち席の「さっきの半荘を振り返る」から開いた
  const kami = () => document.querySelector('#zf .zfk'), takasa = (e) => e.getBoundingClientRect().top - kami().getBoundingClientRect().top;
  const gyoE = (g) => (g ? [...kami().querySelectorAll('.zfr')].find((e) => e.dataset.h === g.h && +e.dataset.i === g.i) : null), na2 = (e, h, i) => { e.dataset.h = h; e.dataset.i = i; return e; };
  function shirushi2() { const e = gyoE(mita2); if (e) { e.classList.add('imamita'); const s = e.querySelector('.zfd small'); if (s) s.append(E('i', '', 'いま見た')); } return e; }
  function modoru(g) { mita2 = g; const e = shirushi2(), k = kami(); if (!e) return; k.scrollTop += takasa(e) - Math.max(0, Math.min(g.y, k.clientHeight - e.offsetHeight)); e.focus({ preventScroll: true }); tsuzuki(); }
  function deru(url, k) { try { sessionStorage.setItem(GYO, JSON.stringify({ k, han, n: kazuMiru, machi, dake })); } catch (er) { /* 覚えられない時は、一覧の先頭へ戻る */ } location.href = url; }
  // 半荘の1行。押すと、その半荘の局の一覧へ（まとめだけの半荘は、押せない行）
  function hanRow(r, M) {
    const T = tochu(r), S = M ? shirushi(r, M) : [], z = T && r.hands[r.hands.length - 1], e = r.hands && CHO.miru ? botan('zfr', undefined, () => { han = { h: r.id, i: -1, y: takasa(e), n: kazuMiru, g: ima }; mita2 = null; mita = r.id; ima = 'past'; pageMa(); kaku(); }) : E('div', 'zfr'), c = T ? 0 : r.end.rank[r.hs], p = E('span', 'zfp'); p.append(E('b', '', T && !z ? `${r.doko || '1局目'}の途中` : `${(T ? z.pts[r.hs] + z.delta[r.hs] : r.end.pts[r.hs]).toLocaleString('ja-JP')}点`), T ? E('small', '', r.st === 'open' ? '打ちかけ' : '途中でやめた半荘') : utiwake(r));
    const d = E('span', 'zfd', hizuke(r.t)); d.append(E('small', '', T ? (z ? `${r.hands.length}局まで` : '') : `全${kyoku(r).n}局${r.end.why === '飛び' ? '・飛び' : ''}`)); e.append(T ? E('span', 'zfc to', '途中') : E('span', `zfc j${c + 1}`, `${c + 1}着`), d, p, T ? E('span') : kazu(mai(r), CHO.tan, 0, true)); if (S.length) e.append(shiori(shirushiBun(r, S))); return na2(e, r.id, -1);
  }
  function hanList(l, L, M) { L.slice(0, kazuMiru).forEach((r) => { l.append(hanRow(r, dake ? undefined : M)); if (M && dake) shirushi(r, M).forEach((q) => { if (q.i < 0) { l.append(memoGyo(r, -1, q)); return; } const e = kyRow(r, q.i, q); e.classList.add('srky'); e.append(shiori(q.s || '印')); l.append(e); }); }); if (L.length > kazuMiru) l.append(botan('zfm', `もっと見る（あと${L.length - kazuMiru}半荘）`, () => { const n = kazuMiru; kazuMiru += 30; kaku(true); tashitaHe([...kami().querySelectorAll('.zfr')].filter((e) => +e.dataset.i === -1)[n], kami()); tsuzuki(); })); }
  // 局の結果を、自分から見た言葉で
  function kekka(h, s) {
    const d = h.delta[s]; if (h.type < 1) return ['流局', ''];
    if (d > 0) return [h.type === 1 ? 'ツモ和了' : 'ロン和了', 'pos']; const k = kyoku({ hs: s, hands: [h] }); return k.ho ? ['放銃', 'neg'] : h.type === 1 ? ['ツモられた', ''] : ['他家の和了', ''];
  }
  const shugi = (n) => { const e = E('span', 'zfsh'); if (n) e.append(E('small', '', '祝儀'), kazu(n, '枚', 0, true)); return e; };
  const kagiri = (l, D) => { if (D.kei >= NOKORU) l.append(E('p', 'zfy', `局を見直せるのは、新しい${NOKORU}半荘までです。`)); };
  // 局の1行。印があれば、印を付けた手の場面から開く
  function kyRow(r, i, q) {
    const go = (ev) => { try { if (dake && !mita) sessionStorage.setItem(DAKE, '1'); else sessionStorage.removeItem(DAKE); } catch (er) { /* 覚えられない時は、半荘の局の一覧へ戻る */ } deru(`zan/?miru=${encodeURIComponent(r.id)}.${i}${q && q.k.length ? `&te=${q.k[0]}` : ''}${kyY(q) ? '&y=1' : ''}`, { h: r.id, i, y: takasa(ev.currentTarget) }); };
    if (!r.hands[i] || kyY(q)) {   // 終わっていない局：結果の代わりに、いまの様子。場面を残していない時は、押せない行
      const x = hajime(r, i, q) || {}, y = kyY(q), utu = r.id === ima2, e = y ? botan('zfr zfky', undefined, go) : E('div', 'zfr zfky'), n = E('span', 'zfd', KYOKU[x.ky] || '途中'), p = E('span', 'zfp');
      n.append(E('small', '', [x.h ? `${x.h}本場` : '', x.d === r.hs ? '親' : ''].filter(Boolean).join('・'))); if (x.pts) p.append(E('b', '', `${x.pts[r.hs].toLocaleString('ja-JP')}点`)); p.append(E('small', '', y ? '局の始めの持ち点' : utu ? '卓に戻ると、続きから打てます' : '場面は残っていません')); e.append(n, E('span', 'zfke', utu ? '打っている途中' : '途中でやめた局'), p, E('span')); return na2(e, r.id, i);
    }
    const x = r.hands[i], e = botan('zfr zfky', undefined, go), [t, c] = kekka(x, r.hs), n = E('span', 'zfd', KYOKU[x.ky] || ''), k = E('span', `zfke ${c}`, t), p = E('span', 'zfp');
    n.append(E('small', '', [x.h ? `${x.h}本場` : '', x.d === r.hs ? '親' : ''].filter(Boolean).join('・'))); p.append(E('b', '', `${fu(x.delta[r.hs]).replace(/\d+/, (z) => (+z).toLocaleString('ja-JP'))}点`), E('small', '', `終わって${(x.pts[r.hs] + x.delta[r.hs]).toLocaleString('ja-JP')}点`));
    e.append(n, k, p, shugi(x.chip[r.hs])); return na2(e, r.id, i);
  }
  // 期間ごとの収支。日の替わり目は朝5時（夜に打って日付をまたいでも、同じ日に入れる）。半荘の日付は、打ち始めた時
  const asa = (t) => { const d = new Date(t); d.setHours(d.getHours() - 5); return d; };
  function kikan(L, ima) { const n = asa(ima), hi = (r) => { const d = asa(r.t); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() ? (d.getDate() === n.getDate() ? 2 : 1) : 0; }; return [['今日', L.filter((r) => hi(r) === 2)], ['今月', L.filter((r) => hi(r) > 0)]]; }
  // 手取りの下に添える2行：手取りの出し方と、勝ち越しの線（ゲーム代をちょうど払える収支）
  const uchiwake = (sum, n, R) => `${kugiri(fu(sum * R.mai))}円 − ゲーム代${yen(n * R.ba)}`;
  const sen = (id, R) => { const k = R.ba / R.mai; return `${id === 'go5' ? 'ゲーム代を払える' : '勝ち越しの'}線は、${RT[id].san}あたり+${+k.toFixed(k < .1 ? 2 : 1)}${RT[id].tan}`; };
  // レートとゲーム代を替える所。kaku2＝替えた後に、その画面を描き直す
  let rHiraku = false;
  function rateHen(id, kaku2) {
    const t0 = RT[id], r = rate(id), e = E('div', 'zfrt'); e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'レートとゲーム代');
    [['mai', t0.na, r.mai], ['ba', 'ゲーム代', r.ba]].forEach(([k, t, v]) => {
      const g = E('div', 'zfrg'), oku = (d) => { const b = botan('', d > 0 ? '＋' : '−', () => { rPut(id, { ...rate(id), [k]: rUgoku(id, k, rate(id)[k], d) }); kaku2(); const n = document.querySelector(`[data-r="${id}${k}${d}"]`); if (n) n.focus({ preventScroll: true }); }); b.dataset.r = id + k + d; b.setAttribute('aria-label', `${t}を${d > 0 ? '上げる' : '下げる'}`); b.disabled = rUgoku(id, k, v, d) === v; return b; };
      g.append(E('span', '', t), oku(-1), E('b', '', yen(v)), oku(1)); e.append(g);
    });
    e.append(E('p', '', `ゲーム代は${t0.san}ごと。替えると、これまでの分も計算し直します。${t0.bun}`)); return e;
  }
  const rateBotan = (hiraita, go) => { const b = botan('zfmo zfrb', 'レートとゲーム代', go); b.setAttribute('aria-expanded', String(hiraita)); return b; };
  // 五等の成績（app.js の drawMenuStats）に入れる手取り。半荘が無いので、流局も1局と数えて、1局ごとにゲーム代を引く。途中でやめた局は、もとの収支にも入っていない
  //  nokori＝残っていない局や、まだ数えていない局があるかもしれない時
  let gHiraku = false;
  function go5(sum, n, nokori, kaku2) {
    const o = document.createDocumentFragment(), R = rate('go5'), e = E('div', 'zf5'), t = E('div');
    if (R.mai > 0) { t.append(E('span', '', '手取り'), yenB(tedori(sum, n, R))); const u = E('div', 'zf5u'); u.append(E('small', '', uchiwake(sum, n, R))); if (R.ba) u.append(E('small', '', sen('go5', R))); e.append(t, u); }
    e.append(rateBotan(gHiraku, () => { gHiraku = !gHiraku; kaku2(); const b = document.querySelector('.zf5 .zfrb'); if (b) b.focus({ preventScroll: true }); })); o.append(e);
    if (gHiraku) o.append(rateHen('go5', kaku2));
    if (nokori) o.append(E('p', 'zf5n', `残っている${n.toLocaleString('ja-JP')}局の分だけです。ほかにも局があるかもしれません。`)); return o;
  }
  // 半荘の一覧へ。g＝開いた時の画面（成績の下の一覧か、見直しの一覧）
  function ichiran(g) { const h = han; mita = ''; mita2 = han = null; machi = false; ima = g; if (h) kazuMiru = Math.max(HITO, h.n); $('zf').setAttribute('aria-label', `${CHO.na}の${GAMEN[g][0]}`); pageMa(); kaku(); if (h) modoru(h); }
  // 「戻る」：1つ前の画面へ。局の一覧からは、開いた一覧か待ち席へ。半荘の一覧と成績からは、「振り返る」へ
  function modosu() { if (ichi) { ichiTojiru(); return; } if (mita && !machi) { ichiran((han && han.g) || 'past'); return; } const m = mita && machi; tojiru(); if (m) machiModori('zan'); else furiTo('noren'); }
  // 一打の控え（ichida.js）：半荘が終わった時に、ミオが見つけた一手の一覧。押すと、その場面へ。外した行は、この一覧を見ている間だけ「戻す」を出す
  let ichi = false, hazu = [];
  const ichiL = () => (typeof ICHIDA === 'undefined' ? [] : ICHIDA.zenbu());
  function ichiHiraku() { ichi = true; hazu = []; mita2 = null; pageMa(); kaku(); }
  function ichiTojiru() { ichi = false; pageMa(); kaku(); }
  function ichiRow(r, N) {
    const w = E('div', 'zfig'), x = hazu.includes(r), h = N.get(r.h), aru = !!(h && h.hands[r.i] && r.ka) && r.ka === ICHIDA.kagi(h, r.i, r.K), b = x ? E('div', 'zfr zfic') : aru ? botan('zfr zfic', undefined, (ev) => deru(`zan/?miru=${encodeURIComponent(r.h)}.${r.i}&te=${r.K}&hito=2`, { h: r.h, i: r.i, y: takasa(ev.currentTarget) })) : E('div', 'zfr zfic');
    b.append(E('span', 'zfd', hizuke(r.t)), E('span', 'zfib', `${KYOKU[r.ky] || ''}${r.hb ? ` ${r.hb}本場` : ''}・${r.jun}巡目`), E('b', '', r.d), E('small', '', x ? '外しました' : !h ? 'この端末に、その半荘の記録がありません。' : !r.ka ? '前の控えのため、元の局面を確認できません。' : !aru || r.f ? 'この局面は開けません' : ['未比較', '比較済み', '差はまだ不明'][r.j] || '未比較')); if (x) b.classList.add('hazu'); else if (!r.ka) b.classList.add('zfmae');
    const k = botan('zfmo', x ? '戻す' : '外す', () => { if (!(x ? ICHIDA.modosu(r) : ICHIDA.hazusu(r.h))) { k.textContent = '書けません'; return; } hazu = x ? hazu.filter((q) => q !== r) : hazu.concat(r); kaku(true); const n = [...kami().querySelectorAll('.zfig')].find((e) => e.dataset.h === r.h); if (n) n.querySelector('.zfmo').focus({ preventScroll: true }); });
    k.setAttribute('aria-label', `${hizuke(r.t)}の一打を${x ? '戻す' : '外す'}`); w.dataset.h = r.h; na2(b, r.h, r.i); w.append(b, k); return w;
  }
  function ichiran2(box) {
    const N = new Map(yomu().L.filter((x) => x.hands).map((x) => [x.id, x])), ima2 = ichiL(), L = ima2.concat(hazu.filter((q) => !ima2.some((r) => r.h === q.h))).sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)), hd = E('div', 'zfh'), h = E('h2', '', '一打の控え'), l = E('div', 'zfl');
    h.append(E('small', '', `ザン・直近${ICHIDA.KAZU}件`)); hd.append(h); L.forEach((r) => l.append(ichiRow(r, N)));
    l.append(E('p', 'zfy', `${ICHIDA.KAZU}件を超えると、古い控えから消えます。半荘の記録は残ります。`)); box.append(hd, l);
  }
  function minaoshi(box) {
    if (ichi) { ichiran2(box); return; }
    const M = srs(), D = yomu(), N = D.L.filter((x) => x.hands), Z = D.Z || [], T = Z.concat(hoka(Z, M)).filter((x) => okT(x) && shirushi(x, M).length), A = T.concat(N).filter((x) => shirushi(x, M).length).sort((x, y) => (Date.parse(y.t) || 0) - (Date.parse(x.t) || 0)), r = N.concat(T).find((x) => x.id === mita), hd = E('div', 'zfh'), h = E('h2', '', r ? '見直す局' : '見直す半荘'); hd.append(h); box.append(hd);
    if (!r) { mita = ''; h.append(E('small', '', 'ザン')); if (!A.length) dake = false; if (!N.length && !A.length) { box.append(kara(D)); return; }
      if (A.length) { const g = E('div', 'zfw'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '出す半荘'); [[false, '全部'], [true, '印だけ']].forEach(([v, t]) => { const b = botan('', t, () => { dake = v; kazuMiru = HITO; kaku(); }); b.setAttribute('aria-pressed', String(dake === v)); g.append(b); }); hd.append(g); }
      if (N.length && !dake) { const g = E('div', 'zfni'); g.append(botan('zfmio', '自分の癖を見る', () => { location.href = 'zan/?miru=zenbu.kuse'; })); if (ichiL().length) g.append(botan('zfmio', '一打の控え', ichiHiraku)); box.append(g); }
      const l = E('div', 'zfl'); hanList(l, dake ? A : N, M); kagiri(l, D); box.append(l); return; }
    h.append(E('small', '', hizuke(r.t))); if (machi || (han && han.g !== 'past')) hd.append(botan('zfmo', '見直す半荘へ', () => ichiran('past')));   // 見直しから来た時は、左上の釦と同じ所へ同じ形で戻るので、出さない
    if (!tochu(r)) box.append(botan('zfmio', 'ミオに見直してもらう', () => deru(`zan/?miru=${encodeURIComponent(r.id)}.mio`, null)));
    const go = E('p', 'zfgo', tochu(r) ? '途中まで' : `${r.end.rank[r.hs] + 1}着`); if (!tochu(r)) go.append(kazu(mai(r), '枚', 0, true)); hd.append(go);
    const l = E('div', 'zfl'), S = shirushi(r, M); if (typeof SRS !== 'undefined') l.append(memoGyo(r, -1, S.find((q) => q.i < 0)));
    r.hands.forEach((x, i) => { const q = S.find((z) => z.i === i && !kyY(z)); l.append(kyRow(r, i, q)); if (q) l.append(memoGyo(r, i, q)); });
    S.filter((q) => q.i >= r.hands.length || (q.i >= 0 && kyY(q))).forEach((q) => l.append(kyRow(r, q.i, q), memoGyo(r, q.i, q)));
    box.append(l);
  }
  let hi = '';   // DUO：どの日の決まりか（空＝全部）
  // 上に並べる切り替え
  function erabi(na, L, ima, go) { const g = E('div', 'zfw'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', na); L.forEach(([v, t]) => { const b = botan('', t, () => { go(v); kazuMiru = HITO; kaku(); }); b.setAttribute('aria-pressed', String(ima === v)); g.append(b); }); return g; }
  function seiseki(box) {
    const D = yomu(rId()), zan = CHO.miru, ima = zan ? imaKumi(D.L) : '', wake = !!ima && D.L.some((r) => kumi(r) !== ima), A = zan ? [] : DUO_HI.filter(([k]) => D.L.some((r) => r.rule === k)); if (!A.some((x) => x[0] === hi)) hi = '';
    const L = zan ? (wake && pol ? D.L.filter((r) => kumi(r) === ima) : D.L) : hi ? D.L.filter((r) => r.rule === hi) : D.L, s = matome(L), id = rId(), R = rate(), en = R.mai > 0;
    const hd = E('div', 'zfh'), h = E('h2', '', 'これまで'); h.append(E('small', '', `${CHO.na}${s.n ? `・${s.n}半荘` : ''}`)); hd.append(h);
    if (!s.n) { box.append(hd, kara(D)); return; }
    if (wake) hd.append(erabi('どの相手との成績か', [[false, '全部'], [true, 'いまの二人']], pol, (v) => { pol = v; }));
    if (A.length > 1) hd.append(erabi('どの日の成績か', [['', '全部'], ...A], hi, (v) => { hi = v; }));
    hd.append(rateBotan(rHiraku, () => { rHiraku = !rHiraku; kaku(true); }));
    // 収支が主役。右にゲーム代を引いた手取り
    const o = E('div', 'zfsy' + (en ? ' en' : '')), l1 = E('div', 'zfsm'), kb = (x, d) => kazu(x, CHO.tan, d, true), a = E('small', '', '1半荘あたり '); a.append(kb(s.m, 1)); l1.append(E('span', '', '収支'), kb(s.sum), a); o.append(l1);
    if (en) {
      const l2 = E('div', 'zfsm te'); l2.append(E('span', '', '手取り'), yenB(tedori(s.sum, s.n, R)), E('small', '', uchiwake(s.sum, s.n, R)));
      if (R.ba) l2.append(E('small', 'sen', sen(id, R))); o.append(l2);
    }
    const kk = E('div', 'zfkk'); kikan(L, Date.now()).forEach(([t, K]) => { const x = K.reduce((q, r) => q + mai(r), 0), d = E('div'); d.append(E('span', '', t)); if (K.length) { d.append(kb(x)); if (en) d.append(yenB(tedori(x, K.length, R), 'ko')); d.append(E('small', '', `${K.length}半荘`)); } else d.append(E('small', '', 'まだ打っていません')); kk.append(d); });
    box.append(hd); if (rHiraku) box.append(rateHen(id, () => kaku(true))); box.append(o, kk);
    // 中身と、指標
    const j = E('div', 'zfj'); s.jun.forEach((n, i) => { const e = E('div', `j${i + 1}`); e.style.flexGrow = n; e.append(E('b', '', `${i + 1}着`), E('span', '', `${n}回・${Math.round(100 * n / s.n)}%`)); if (n) j.append(e); });
    const u = E('div', 'zfu'), kou = (t, b, sub) => { const x = E('span', '', t); x.append(b); if (sub) x.append(E('small', '', sub)); u.append(x); }, pc = (x) => (s.k.n ? 100 * x / s.k.n : 0);
    kou(zan ? '着順の点' : '点と着順', kb(s.ten)); kou('祝儀', kb(s.chip * CHO.chip), CHO.chip > 1 ? `${fu(s.chip)}枚` : '');
    if (zan) { kou('和了', kazu(pc(s.k.wa), '%'), `${s.k.wa}局`); kou('放銃', kazu(pc(s.k.ho), '%'), `${s.k.ho}局`); }   // DUO は責任払いがあり、点の動きだけでは放銃を決められない
    kou('平均着順', kazu(s.hei, '着', 2));
    box.append(u, j); if (zan) box.append(E('p', 'zfi', hitokoto(L))); else box.append(E('p', 'zfi', '1,000点を1、祝儀1枚を2と数えています。'));
    const l = E('div', 'zfl'); l.append(E('h3', '', '打ち終えた半荘'));
    hanList(l, L);
    if (D.yame) l.append(E('p', 'zfy', `途中でやめた${D.yame}半荘は、入れていません。`));
    if (D.kake) l.append(E('p', 'zfy', 'この端末に残っている半荘だけの成績です。'));
    if (zan) kagiri(l, D);   // DUO は、古い半荘もまとめで全部数えているので、断りは要らない
    box.append(l);
  }
  function kara(D) { const p = E('div', 'zf0'); p.append(E('b', '', D.mada ? '記録を読めませんでした' : 'まだありません'), E('span', '', D.mada ? `この端末の${CHO.na}の記録が、開けない形になっています。消してはいません。` : `${CHO.na}を1半荘打ち終えると、ここに残ります。`)); return p; }
  const GAMEN = { st: ['成績', seiseki], past: ['見直し', minaoshi] };
  let ima = '';
  function botan(cls, t, go) { const b = E('button', cls, t); b.type = 'button'; b.addEventListener('click', go); return b; }
  // 戻る釦の字。戻る先は modosu と同じ。mita・machi・han・ichi を替えたら、必ず呼ぶ
  function modoJi() { $('zf').querySelector('.zfb').textContent = '‹ ' + (ichi ? '見直す半荘' : !mita ? '戻る' : machi ? '待ち席' : ((han && han.g) || 'past') === 'past' ? '見直す半荘' : '成績'); }
  function kaku(nokosu) {
    const m = $('zf'), i = m.querySelector('.zfk'), y = i.scrollTop; i.replaceChildren(); GAMEN[ima][1](i); shirushi2(); i.scrollTop = nokosu ? y : 0;
    modoJi();
    m.querySelectorAll('.zft button').forEach((b) => { const k = b.dataset.k; b.setAttribute('aria-current', k === ima ? 'page' : 'false'); b.disabled = !GAMEN[k] || (k !== 'st' && !CHO.miru); }); tsuzuki();
  }
  // 紙の下にまだ続きがある時だけ「続きは下へ」を出す（紙の下の余白 14px だけの時は出さない）。行の線でちょうど切れると、そこで終わりに見えるため
  function tsuzuki() { const m = $('zf'), i = m && m.querySelector('.zfk'); if (i) m.classList.toggle('tsu', i.scrollHeight - i.clientHeight - i.scrollTop > 24); }
  function tojiru() { const m = $('zf'); if (m) m.classList.remove('on'); $('lobby').inert = false; }
  function tsukuru() {
    const m = E('div', ''), o = E('div', 'zfo'), t = E('nav', 'zft'); m.id = 'zf'; m.setAttribute('role', 'dialog');
    o.append(botan('zfb', '‹ 戻る', modosu), t);
    FURI.forEach(([k]) => { const b = botan('', { st: '成績', ask: '解析', past: '見直し' }[k], () => { if (k === ima && !mita && !ichi) return; mita = ''; tojiru(); furiHe(k); }); b.dataset.k = k; t.append(b); });
    const kami = E('div', 'zfk'), shita = E('div', 'zftsu', '続きは下へ'); shita.setAttribute('aria-hidden', 'true'); kami.addEventListener('scroll', tsuzuki, { passive: true }); addEventListener('resize', tsuzuki);
    m.append(o, kami, shita); m.addEventListener('click', pageGuard, true); document.body.append(m); return m;
  }
  // k＝st・ask・past。まだ無い画面なら false を返し、受付の側が「支度中」を出す
  function hiraku(k, id, ta) {
    const t = TA[ta || 'zan']; if (!GAMEN[k] || (k !== 'st' && !t.miru)) return false; CHO = t; rHiraku = false; hi = '';
    const m = $('zf') || tsukuru(); ima = k; mita = id || ''; kazuMiru = HITO; dake = machi = ichi = false; han = mita2 = null; m.setAttribute('aria-label', `${CHO.na}の${GAMEN[k][0]}`); pageMa(); kaku(); m.classList.add('on'); m.querySelector('.zfk').scrollTop = 0; tsuzuki(); $('lobby').inert = true; return true;
  }
  // 1手ずつの画面から受付へ戻った時：見ていた半荘の帳面を、もう1度開く
  function modori() {
    let id = null, g = null; try { id = sessionStorage.getItem(MODORI); sessionStorage.removeItem(MODORI); } catch (e) { return false; }
    try { g = JSON.parse(sessionStorage.getItem(GYO) || 'null'); sessionStorage.removeItem(GYO); } catch (e) { /* 読めない時は、一覧の先頭から */ }
    if (!id) return false; furiTaku = 'zan'; furiTo('noren');
    let d = false; try { d = sessionStorage.getItem(DAKE) === '1'; sessionStorage.removeItem(DAKE); } catch (e) { /* 覚えていない時は、半荘の局の一覧 */ }
    if (id === 'ichida') { const o = hiraku('past', ''); if (o && ichiL().length) { ichiHiraku(); if (g && g.k) modoru(g.k); } return o; }
    const o = hiraku('past', d ? '' : id); if (o && g) { if (d && g.n > HITO) kazuMiru = g.n; if (!d && g.han && g.han.h === id) han = g.han; if (!d && g.machi) machi = true; if (!d && g.dake) dake = true; if (machi || dake || (han && han.g !== 'past')) kaku(); }   // 来た所を思い出したら、左上の字と紙の中の釦も合わせる。「印だけ」も、思い出した時に描き直す（最後の印を外した半荘は並ばず、半荘の一覧が出るので）
    if (o && d) { dake = true; kaku(); } if (o && g && g.k && g.k.h === id) modoru(g.k); return o;   // 「印だけ」の一覧から来た時は、その一覧へ戻る
  }
  return { modori, hiraku, tojiru, machiKara: () => { machi = true; kaku(); }, yomu, matome, kyoku, kikan, go5, TA };
})();
