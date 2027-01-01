'use strict';
// ザンの「今日の一題」：ミオの講義を、1日1題ずつ解く。対局の画面をそのまま使う（zan_mondai.js の器の上で動く）。
// 切る牌を選ぶ → その手で見る所を1つ確かめる（牌か枚数で答える） → 違えば、選んだ牌のどこが悪いかと見る所を言って切り直す → 枚数で答え合わせ → 覚える1行。採点・合格の数・次の日付は出さない
// 場面と文は zan_kougi_data.js（作る道具は kyouiku/）。端末に書くのは KOU_KEY の1つだけ。ここから外へは送らない（ログインしていれば、控え web/hikae.js が成績と一緒に控える）
const KOU_KEY = 'tsuki.kougi.zan.v1', KOU_AIDA = [1, 3, 7];
const Kou = { D: window.ZAN_KOUGI, v: null, q: null };
const kouQ = (id) => Kou.D.q.find((x) => x.id === id) || Kou.D.kq.find((x) => x.id === id), kuK = (k) => Kou.D.kumi.find((x) => x.id === k), kuNow = () => { const n = Kou.v && Kou.v.now; return n && n.k ? kuK(n.k) : null; }, kouS = (s) => Kou.D.kei.find((x) => x.s === s);
const kouNK = (k) => KIND_JA[k];
const kouKind = (t) => (t % 1000) >> 2;
// 先に聴牌した手（b が E）は、牌でなく「曲げる」1 か「1巡待つ」2 を選ぶ
const kouSen = (x) => x === 1 || x === 2, KOU_SEN = ['', '曲げる', '1巡待つ'];
// 鳴くか見送るかの手（b が K）：答えは、見送る＝2、鳴いて切る＝10000＋牌。鳴いた後の場面は q.ato（now.nk が 1 の間はそちらを出す）
const KOU_NAK = ['', '鳴く', '見送る'], kouNaku = (t) => t >= 10000, kouAto = (q, n) => (q.b === 'K' && n && n.nk ? Object.assign({}, q, q.ato, { pt: -1, pf: -1, ts: -1 }) : q);
// 途中の控えに付ける印：解いている問の番号（組なら2手とも、qs）と、設問の版（手牌・答え・確かめの答えから作る、sv）。
// 印が今の問と合わない控えや、印の無い前の版の控えは、どの手に答えた物か分からないので、答えを写さずに初めから出す（kawa＝その理由を言う）
const kouIds = (n) => (n.k ? kuK(n.k).q : [n.id]), kouHanO = {}, kouHan = (n) => {
  const i = n.k || n.id; if (kouHanO[i]) return kouHanO[i];
  const k = n.k ? kuK(n.k) : {}, t = JSON.stringify([kouIds(n).map(kouQ), k.toi, k.su, k.sb, k.yo, k.ty, k.sa, k.sh, k.tc, k.sus, k.uk, k.uw, k.nc]); let h = 5381; for (let j = 0; j < t.length; j++) h = (h * 33 + t.charCodeAt(j)) >>> 0; return (kouHanO[i] = h.toString(36));
};
const kouShirushi = (n) => (n ? Object.assign(n, { qs: kouIds(n).slice(), sv: kouHan(n) }) : n), kouAu = (n) => Array.isArray(n.qs) && n.qs.join() === kouIds(n).join() && n.sv === kouHan(n);
const KOU_KAWA = '前の答えがどの手の物か分からないので';
function kouLoad() {
  let v = null; try { v = JSON.parse(localStorage.getItem(KOU_KEY) || 'null'); } catch (e) { /* 読めない時は始めから */ }
  if (!v || typeof v !== 'object' || !v.s || typeof v.s !== 'object') v = { s: {}, now: null };
  const s = {}, su = (x) => (Number.isFinite(x) ? x : 0);
  Kou.D.kei.forEach(({ s: k }) => { const r = v.s[k]; if (r && typeof r === 'object') s[k] = { n: Math.min(Math.max(su(r.n), 0), KOU_AIDA.length), d: su(r.d), t: su(r.t), m: r.m ? 1 : 0, u: Array.isArray(r.u) ? r.u.filter((x) => kouQ(x)) : [] }; });
  const n = v.now, q = n && kouQ(n.id), te = (x) => x === undefined || (q && (q.b === 'E' ? kouSen(x) : q.b === 'K' ? x === 2 || q.ato.hd.includes(x - 10000) : q.hd.includes(x))); v.s = s;
  v.now = q && ['cut', 'why', 'cut2', 'ans'].includes(n.p) && te(n.a) && te(n.b) && (n.p === 'cut' || n.a !== undefined) && (n.p === 'cut' || n.p === 'why' || Number.isInteger(n.w)) ? { id: n.id, p: n.p, a: n.a, w: n.w, b: n.b, nk: q.b === 'K' && n.nk ? 1 : undefined, t: su(n.t) } : null;
  const ku = v.now && n.k ? kuK(n.k) : null; if (ku && [0, 1].includes(n.i) && ku.q[n.i] === n.id && (!n.i || n.hz || (n.r && [0, 1].includes(n.r.ii)))) Object.assign(v.now, n.hz ? { k: n.k, i: n.i, hz: 1 } : { k: n.k, i: n.i, r: n.i ? { a: n.r.a, ii: n.r.ii } : undefined }); else if (n && n.k) v.now = null;
  // 答えを持つ控えは、印が合う時だけ続きから。合わなければ、同じ組（1題だけなら同じ問）を初めから
  const mi = n && typeof n === 'object' && (n.p !== 'cut' || n.i === 1 && !n.hz || n.nk), kk0 = n && n.k ? kuK(n.k) : null, hj = (x) => { v.now = kouShirushi(Object.assign(x, { p: 'cut', t: su(n.t), kawa: 1 })); };
  if (n && n.k && n.hz ? n.p !== 'cut' && !(v.now && kouAu(n)) : mi && !(v.now && kouAu(n))) { if (kk0) hj({ k: n.k, i: 0, id: kk0.q[0] }); else if (!n.k && q && n.p !== 'ans') hj({ id: n.id }); else v.now = null; } else if (v.now) { kouShirushi(v.now); if (n.kawa && n.p === 'cut') v.now.kawa = 1; }
  const kk = v.k && typeof v.k === 'object' ? v.k : {}; v.k = {}; Kou.D.kumi.forEach((x) => { const r = kk[x.id]; if (r && typeof r === 'object') v.k[x.id] = { n: su(r.n), d: su(r.d), t: su(r.t), m: r.m ? 1 : 0, h: su(r.h), f: su(r.f), g: Array.isArray(r.g) ? r.g.filter((x) => Array.isArray(x) && x.length === 4 && x.every(Number.isFinite)).slice(0, 12) : [] }; });
  v.saki = kouS(v.saki) ? v.saki : ''; v.hi = su(v.hi); v.kf = v.kf ? 1 : 0; v.kz = v.hi === gonHi() ? su(v.kz) : 0;
  return v;
}
function kouSave(v) { try { localStorage.setItem(KOU_KEY, JSON.stringify(v)); } catch (e) { /* 残せなくても解ける */ } }
// 途中の控え。別のタブで進んだ系統の控えを消さないように、書く直前に読み直す
function kouNow(now) { const v = kouLoad(); v.now = kouShirushi(now); kouSave(v); Kou.v = v; }
// 合っているか：答えの牌か、計算で差の見えない牌。数えて答えが決まる問（二・三）は、答えの牌だけ
function kouOk(q, t) { if (q.b === 'E') return t === q.a ? 2 : 0; if (q.b === 'K' && kouNaku(t) !== !!q.yobu) return 0; if (t === 2 && q.b === 'K') return 2; const k = kouKind(t); return q.ok.includes(k) ? 2 : !q.kz && k !== q.z && kouChigai(q, t) === 0 ? 1 : 0; }
// 切った牌と答えの牌の差：0＝見えない、null＝表に無い、ほかは枚数
function kouChigai(q, t) { const x = kouSa(q, t); return !x ? null : x[0] < 2 * x[1] || x[0] < .1 ? 0 : x[0]; }
// 打ち比べた差がほとんど無い牌。決めとしては外れでも「ではないんです」とは言わない
const kouUsui = (q, t) => kouChigai(q, t) === 0 && kouSa(q, t)[0] < .2;
function kouSa(q, t) { if (!q.sa) return null; const k = Object.keys(q.sa).find((c) => kouKind(+c) === kouKind(t)); return k === undefined ? null : q.sa[k]; }
// 出す順：外した系統の別の手（1度だけ続ける） → 出し直しの日が来た系統 → まだ解いていない手の残る系統 → 全部解いたら、長く出ていない系統。どれも、長く出ていない系統から
function kouErabu(v, saki) {
  const hi = gonHi(), u = (s) => (v.s[s] ? v.s[s].u : []), nokori = (s) => Kou.D.q.some((q) => q.s === s && !u(s).includes(q.id));
  const s = Kou.D.kei.map((x, i) => { const r = v.s[x.s]; return { s: x.s, i, o: x.s === saki ? 0 : r && r.d <= hi ? 1 : nokori(x.s) ? 2 : 3, t: r ? r.t : 0 }; }).sort((a, b) => a.o - b.o || a.t - b.t || a.i - b.i)[0].s;
  const L = u(s), last = kouQ(L[L.length - 1]), all = Kou.D.q.filter((q) => q.s === s);
  // まだ解いていない手から。同じ回数なら、前の手と覚える事が違う側を先に（形で当てられないように）。全部解いた後は、前に解いた日が遠い手から
  return all.map((q, i) => ({ id: q.id, n: L.filter((x) => x === q.id).length, m: last && last.hi === q.hi ? 1 : 0, l: L.lastIndexOf(q.id), i })).filter((x) => !last || all.length < 2 || x.id !== last.id).sort((a, b) => a.n - b.n || (a.n ? a.l - b.l : a.m - b.m) || a.i - b.i)[0].id;
}
const kouMae = (v, q) => { const r = v.s[q.s]; return !!r && r.u.includes(q.id); }, kouZenbu = (v) => Kou.D.q.every((q) => kouMae(v, q));
// 終わった所で控える。切る牌も確かめも1度めで合えば、翌日 → 3日後 → 7日ごと。外したら翌日
function kouTsukeru(q, ii) {
  if (kuNow()) { Kou.v.now = Object.assign({}, Kou.v.now, { ii: ii ? 1 : 0 }); return; }
  const v = kouLoad(), hi = gonHi(), me = Kou.v.now;
  if (v.now && v.now.t === me.t && v.now.p === 'ans') return;   // 別のタブで、同じ1題をもう終えている
  const r = v.s[q.s] || (v.s[q.s] = { n: 0, d: 0, u: [] });
  if (!ii) { r.n = 0; r.d = hi + 1; } else if (r.d <= hi) { r.d = hi + KOU_AIDA[Math.min(r.n, KOU_AIDA.length - 1)]; r.n = Math.min(r.n + 1, KOU_AIDA.length); }
  r.m = ii ? 0 : 1; r.t = Date.now(); r.u.push(q.id); if (r.u.length > 80) r.u.splice(0, r.u.length - 80);
  v.kz = (v.hi === hi ? v.kz : 0) + 1; v.hi = hi; v.saki = !ii && v.saki !== q.s ? q.s : ''; v.now = kouShirushi(Object.assign({}, me, { p: 'ans' })); kouSave(v); Kou.v = v;
}

// ---- 入口 ----
function kouCard() {
  const v = kouLoad(), tochu = v.now && v.now.p !== 'ans', sumi = v.hi === gonHi(), w = el('div', 'koudai'), b = monBtn('', 'kou', () => kouStart()), o = monBtn('講義の一覧', 'kouoku', kouList);
  if (tochu && v.now.kawa) b.classList.add('koukawa'); b.append(el('b', '', '今日の一題'), el('span', '', tochu ? (v.now.kawa ? KOU_KAWA : '途中の一題が残っています') : kouZenbu(v) ? 'ひと通り解きました。ここからは復習です' : sumi ? '今日の分は解きました' : Kou.D.kumi.some((k) => v.k[k.id] && !v.k[k.id].m && v.k[k.id].d <= gonHi()) ? 'これまで習った事から、一題' : 'ミオと、切る牌を1つ考える'), el('i', '', tochu ? (v.now.kawa ? 'はじめから' : '続きから') : sumi ? 'もう一手' : 'はじめる'));
  w.append(b, o); const x = el('div'); x.append(w, monBtn('', 'koukot', kouKotoba)); x.lastChild.append(el('b', '', '講義の言葉'), el('span', '', '一向聴や無スジを、牌の絵で')); return x;
}
// 講義の言葉：初心者の卓では教えていない4つを、牌の絵で言い直す
const KOU_KOT = [
  ['一向聴と二向聴', 'あと1枚で聴牌する手が一向聴で、あと2枚なら二向聴です。', [['一向聴', [0, 1, 2, 10, 11, 12, 26, 26, 14, 15, 5, 6, 20], null, 0, [11]], ['二向聴', [0, 1, 2, 10, 11, 12, 26, 26, 14, 15, 5, 8, 20], null, 0, [11]]], '違うのは1枚だけですけど、下の手はまだ二向聴です。7筒を引いて9筒を切れば、上の一向聴になります。'],
  ['無スジ', 'リーチの人の河に4筒があれば、1筒と7筒は両面では当たりません。これが「スジ」です。でも、4筒が無ければ、どちらも「無スジ」になります。', [['1筒はスジ', [19, 22, 16, 3, 10, 14], null, 2, [3]], ['1筒は無スジ', [19, 22, 16, 12, 10, 14], null, 2, [3]]], 'スジなら、もう安全？　そう思いたくなりますけど、単騎ならスジの1筒でも当たります。一番当たりやすいのは、3〜7の無スジです。4・5・6は、両側が河に出て、やっとスジになります。'],
  ['愚形', '両面でない待ちを、愚形と言います。当たり牌は、初めから4枚以下しかありません。', [['両面', [3, 4], [2, 5]], ['愚形（間の1種類）', [3, 5], [4]], ['愚形（端の1種類）', [7, 8], [6]], ['愚形（対子2つ）', [9, 9, 11, 11], [9, 11]]], '両面でも、当たり牌が何枚も見えていれば、残りは少なくなるので気をつけましょう。同じ牌を1枚だけ待つ「単騎」も、愚形です。'],
  ['高くて速い相手', '鳴いているだけの人でも、次の2つがそろったら気をつけましょう。', [], '高い：抜いた牌と、鳴いた牌の中のドラと色の5が、合わせて4枚以上。速い：切った牌が、鳴き1つなら11枚、2つなら9枚、3つ以上なら5枚から。'],
  ['ダマ', '聴牌しても、リーチをかけずに黙っている事を「ダマ」と言います。反対に、リーチをかける事は「曲げる」です。', [['ダマ', [19, 22, 12, 8], null, 0, [3]], ['曲げる', [19, 22, 12, 8], null, 2]], '役が無いとロンでアガれないので、ダマにする前に役を見ましょう。'],
];
function kouKotoba() {
  const box = monKami('klist', '講義の言葉', `${KOU_KOT.length}つ`, '‹ ザンの教本'), g = el('div', 'kouls koukots'), pai = (L, m) => { const s = el('span', 'koupai'); L.forEach((k, i) => { const e = tileEl(k * 4 + 1, 'yp'); if (m === 1 || (m === 2 && i === L.length - 1)) e.classList.add('kouyoko'); s.append(e); }); return s; };
  KOU_KOT.forEach(([na, a, L, b]) => { const c = el('section', 'koul'), w = el('div', 'koue'); L.forEach(([n, h, m, y, g]) => { const r = el('div', 'kouer'); r.append(el('i', '', n), pai(h, y)); (g || []).forEach((i) => r.querySelectorAll('.koupai .t')[i].classList.add('kouhika')); if (m) r.append(el('em', '', '待ち'), pai(m)); w.append(r); }); c.append(el('b', 'koukn', na), el('p', '', a), w, el('p', '', b)); g.append(c); });
  box.append(g); $('mioshita').replaceChildren();
}
function kouStart(s) {
  $('mio').classList.remove('on'); Kou.v = kouLoad(); if (!s && !(Kou.v.now && !Kou.v.now.k && Kou.v.now.p !== 'ans')) { kuStart(); return; }   // 講義の途中の1題が残っていれば、そちらの続きから
  const n = Kou.v.now; if (!n || n.p === 'ans' || (s && kouQ(n.id).s !== s)) kouNow({ id: kouErabu(Kou.v, s || Kou.v.saki), p: 'cut', t: Date.now() });
  kouHyouji();
}
// 奥の一覧：好きな講義へ直に入る。教わる事と、段の表もここ
function kouList() {
  const box = monKami('klist', 'ミオの講義', `全${Kou.D.kei.length}つ`, '‹ ザンの教本'), g = el('div', 'kouls');
  Kou.D.kei.forEach((x) => { const c = el('section', 'koul'), t = el('div', 'kout'); t.append(el('b', '', x.na), monBtn('一題', 'main', () => kouStart(x.s))); c.append(t, ...x.oshie.map((p) => el('p', '', p))); if (x.tehon) { const h = el('p', 'koute'); h.append(el('i', '', '数え方の手本'), jpSpan(x.tehon)); c.append(h); } if (x.dan) c.append(kouDan()); g.append(c); });
  box.append(g, el('p', 'small', Kou.D.kotowari)); $('mioshita').replaceChildren();
}
function kouDan() { const t = el('table', 'koudan'); t.setAttribute('aria-label', '段の表。下の行ほど危ない牌'); Kou.D.dan.forEach(([a, b]) => { const r = el('tr'); r.append(el('th', '', a), el('td', '', b)); t.append(r); }); return t; }

// ミオの声（OTO.mio。文は koe/mk_hyou.json に全部そろっている時だけ読む）：始めのひとこと・確かめの問い・外した時の説明と見る所・答え・見比べの決まり。場面が替わるまで読み、場を見ても続ける。
// 渡した順に試し、初めに読める文を読む（前に付く確かめの答えに声が無ければ、答えだけを読む）。どれも読めない時は、前の声を止めるだけ
const kouKoe = (...L) => { if (!window.OTO_ON || !OTO.mio || !OTO.mioTome) return; const p = Mon.page, n = JSON.stringify(Kou.v.now); if (!L.some((t) => t && OTO.mio(t, document.body, () => Mon.page === p && JSON.stringify(Kou.v.now) === n))) OTO.mioTome(); };

// ---- 1題 ----
function kouHyouji() {
  const n = Kou.v.now, q = Kou.q = kouQ(n.id); $('mio').classList.remove('on'); $('monp').classList.remove('on'); document.querySelector('.app').inert = false;
  Mon.page = 'k' + n.p; const a = $('monans'); if (a) a.remove();
  sel = -1; mode = null; myDrawn = q.ts; handSig = ''; G.handNo = 500 + Kou.D.q.indexOf(q); S = gonState(kouAto(q, n));
  relayout(); draw(); monMatsu();
  if (n.p === 'why') kouWhy(); else if (n.p === 'cut2') kouMi(); else if (n.p === 'ans') kouAns(); else kouKoe(kuNow() && !n.hz && !n.nk && kuNow().iri ? kuNow().iri[n.i] : '');
}
// 切る時の言葉。リーチを受けた聴牌の問は、聴牌に取る牌を切れば曲げる
const kouKiruJi = (q, t) => { if (q.b === 'E') return KOU_SEN[t]; if (q.b === 'K') return kouNaku(t) ? `鳴いて${kouNK(kouKind(t))}を切る` : KOU_NAK[2]; const s = kouSa(q, t), k = kouKind(t), c = q.sa && Object.keys(q.sa).some((x) => +x >= 1000 && kouKind(+x) === k); return `${kouNK(k)}を切${(k === q.a ? q.rz : c) ? 'って曲げる' : 'る'}`; };
function kouInfo() {
  const box = $('info'), p = Mon.page, q = Kou.q, me = sel >= 0 ? `もう一度押すと${kouKiruJi(kouAto(q, Kou.v.now).b === 'K' ? { b: '' } : q, sel)}` : ''; box.replaceChildren(); $('actr').replaceChildren(); $('actl').replaceChildren(); $('actr').classList.remove('kouri');
  if (((q.b === 'E') || (q.b === 'K' && !Kou.v.now.nk)) && (p === 'kcut' || p === 'kcut2')) {
    const SJ = q.b === 'K' ? KOU_NAK : KOU_SEN, toi = q.b === 'K' ? `${q.pf === 1 ? '下家' : '上家'}${kouWakiKa() ? `が${kouNK(kouKind(q.pt))}を切りました。` : `の${kouNK(kouKind(q.pt))}を、`}どうする？` : `${kouNK(q.cut)}を切れば聴牌。どうする？`, n = Kou.v.now, w = document.querySelector('#monans .kouima'); if (p === 'kcut') box.append(el('p', 'monq', kuAtama(n)), el('p', 'mont', kuNow() && kuNow().iri && !n.hz ? kuNow().iri[n.i] : toi)); else if (w) setText(w, 'どうする？'); else box.append(el('p', 'monq', '見る所'), el('p', 'mont', kuMi(kuNow(), n.i)));
    const oku = w ? w.parentElement : $('actr'); if (w) { let r = oku.querySelector('.kousen'); if (!r) { r = el('div', 'kousen'); oku.append(r); [1, 2].forEach((x) => r.append(monBtn(SJ[x], 'sub', () => kouKiru(x)))); } } else [1, 2].forEach((x) => oku.append(btn(SJ[x], (x > 1 ? 'pass' : 'call') + ' gonb', () => kouKiru(x))));
  } else if (p === 'kcut' && kuNow()) { const n = Kou.v.now; box.append(el('p', 'monq', kuAtama(n)), el('p', 'mont', me || (n.nk ? '鳴きました。何を切る？' : '何を切る？'))); }
  else if (p === 'kcut') { const v = Kou.v, k = (v.hi === gonHi() ? v.kz : 0) + 1; box.append(el('p', 'monq', `今日の一題${k > 1 ? `　${k}題め` : ''}${kouMae(v, q) ? '　前に解いた手' : ''}`), el('p', 'mont', me || (q.te !== undefined ? '聴牌です。何を切る？' : '何を切る？'))); }
  else if (p === 'kcut2') { const w = document.querySelector('#monans .kouima'); if (w) setText(w, me || '何を切る？'); else box.append(el('p', 'monq', '見る所'), el('p', 'mont', me || kouWarui(q, Kou.v.now.a)[1])); }
  kouNarabe();
}
function kouHand() {
  const q = Kou.q; if (q.b === 'E') { document.querySelectorAll('#hand .tilebtn').forEach((b) => { b.disabled = true; if (kouKind(+b.querySelector('.t').hai) === q.cut) b.classList.add('gontoi'); }); return; }
  if (q.b === 'K' && !Kou.v.now.nk) { document.querySelectorAll('#hand .tilebtn').forEach((b) => { b.disabled = true; if (kouKind(+b.querySelector('.t').hai) === kouKind(q.pt)) b.classList.add('gontoi'); }); return; }
  if (Mon.page === 'kcut' || Mon.page === 'kcut2') return;
  const n = Kou.v.now, t = n.b !== undefined ? n.b : n.a;
  document.querySelectorAll('#hand .tilebtn').forEach((b) => { const h = +b.querySelector('.t').hai; b.disabled = true; if (Mon.page === 'kans' ? (q.b !== 'K' || q.yobu) && kouKind(h) === (kouOk(q, t) === 2 ? kouKind(t) : q.a) : h === t % 1000 && (q.b !== 'K' || kouNaku(t))) b.classList.add(Mon.page === 'kans' ? 'monok' : 'gontoi'); });
}
function kouKiru(t) {
  let n = Kou.v.now; if (Kou.q.b === 'E') { if (!kouSen(t) || performance.now() < Mon.lock) return; } else if (Kou.q.b === 'K') {
    if (!n.nk) { if (!kouSen(t) || performance.now() < Mon.lock) return; if (t === 1) { kouNow(Object.assign({}, n, { nk: 1 })); kouHyouji(); return; } } else { t %= 1000; if (!Kou.q.ato.hd.includes(t)) return; t += 10000; }
  } else { t %= 1000; if (!Kou.q.hd.includes(t)) return; } sel = -1;
  if (Mon.page === 'kcut') {
    if (kouTas(Kou.q, t)) { kouNow(Object.assign({}, n, { p: 'why', a: t, w: -1 })); kouHyouji(); } else kouSusumu(t, -1);
  } else { Kou.v.now = Object.assign({}, n, { b: t }); kouTsukeru(Kou.q, false); Kou.v.now = Object.assign({}, n, { b: t, p: 'ans', nk: Kou.q.b === 'K' ? (Kou.q.yobu ? 1 : 0) : undefined }); kouNow(Kou.v.now); kouHyouji(); }
}
const kouFuda = (cls) => { const a = el('div'); a.id = 'monans'; a.className = 'kouf ' + cls; a.setAttribute('role', 'status'); return a; };
function kouOku(a) { $('table').appendChild(a); monFit(); kouInfo(); }
// 解いている間は、河と相手のリーチを隠さない：広い画面では、自分の河の左と右に分けて置く（狭い画面は、下の札のまま「場を見る」で畳む）
const kouWakiKa = () => isLand() && innerWidth >= 800;
function kouNarabe() {
  const a = $('monans'); if (!a || !a.classList.contains('koutoi')) return;
  const L = a.querySelector('.mona2'), R = a.querySelector('.monbs'), waki = kouWakiKa(); a.classList.toggle('kouwaki', waki); if (!waki) { L.style.cssText = R.style.cssText = ''; return; }
  const t = vRect($('table')), M = vRect($('riverM')), C = vRect($('center')), pl = [...$('pullL').querySelectorAll('.t, .hnum')].map(vRect).filter((x) => x.width).reduce((m, x) => ({ width: 1, right: Math.max(m.right, x.right) }), { width: 0, right: 0 }), pr = [...$('mypull').querySelectorAll('.t, .hnum')].map(vRect).filter((x) => x.width).reduce((m, x) => ({ width: 1, left: Math.min(m.left, x.left) }), { width: 0, left: 1e5 }), hw = Math.max(M.width || 0, 156) / 2, mid = M.width ? (M.left + M.right) / 2 : (C.left + C.right) / 2;
  const l0 = (pl.width ? pl.right : t.left + 70) - t.left + 8, l1 = mid - hw - t.left - 8, r0 = mid + hw - t.left + 8, r1 = (pr.width ? pr.left : t.right - 40) - t.left - 8;
  L.style.left = `${l0}px`; L.style.width = `${l1 - l0}px`; if (a.querySelector('.kouhiroi')) { const v = vRect($('riverL')), x = 30; L.style.left = `${x}px`; L.style.width = `${(v.width ? Math.min(v.left - t.left - 8, l1) : l1) - x}px`; } R.style.left = `${r0}px`; R.style.width = `${r1 - r0}px`;
  // 河の牌に1枚でも掛かる時は、①手牌の手前まで下げる ②字を小さくして、文を続けて書く ③その牌の手前で止める（リーチの牌も、相手の鳴いた牌も隠さない） ④左は、相手の抜いた華の上まで広げて低くする
  const mai = (s) => [...document.querySelectorAll(s)].map(vRect).filter((q) => q.width), te = Math.min(...mai('#hand .tilebtn').map((q) => q.top)), x0 = Math.max(30, ...mai('#edgeL .t').map((q) => q.right - t.left + 6)), x1 = Math.max(x0, pl.width ? l0 : 0), semai = Mon.page === 'kwhy' ? 140 : 170;
  a.classList.remove('koukom', 'koutume'); a.classList.toggle('kousem', r1 - r0 < 215); a.classList.toggle('kousem2', r1 - r0 < 180); L.style.bottom = R.style.bottom = ''; [[L, 'riverL', 1], [R, 'riverR', 0]].forEach(([x, id, h]) => { const T = mai(`#${id} .t`), kaka = () => { const c = vRect(x); return T.filter((q) => c.top < q.bottom + 2 && c.left < q.right && c.right > q.left); }, oku = (s, y) => { x.style.left = `${s}px`; x.style.width = `${y}px`; }, moto = [x.style.left, x.style.width];
    const sage = () => { x.style.bottom = ''; const k = kaka(); if (!k.length) return 1; const c = vRect(x), n = Math.max(...k.map((q) => q.bottom)) + 3 - c.top; if (n > te - c.bottom - 4) return 0; x.style.bottom = `${-n}px`; return 1; };
    const tomeru = (s0) => { for (let i = 0; i < 4; i++) { const k = kaka(); if (!k.length) return 1; const s = h ? s0 : Math.max(...k.map((q) => q.right)) - t.left + 8, y = (h ? Math.min(...k.map((q) => q.left)) - t.left - 8 : r1) - s; if (y < semai) break; oku(s, y); } [x.style.left, x.style.width] = moto; return 0; };
    if (sage()) return; a.classList.add('koukom'); if (sage() || tomeru(x1)) return; if (h) { a.classList.add('koutume'); if (sage()) return; a.classList.remove('koutume'); }
    if (!h || tomeru(x0)) return; oku(x0, l1 - x0); if (sage()) return; a.classList.add('koutume'); sage(); });
}
// ---- その手で見る所の確かめ。形の名前でなく、この手の牌か枚数で答える ----
const kouMai = (L) => L.map((x) => `${kouNK(x[0])}が${x[1]}枚`).join('、'), kouKei = (L) => L.reduce((s, x) => s + x[1], 0), kouNai = (a, b) => a.filter((x) => !b.some((y) => y[0] === x[0])), kouHash = (q) => q.hd.reduce((s, x) => s + x, 0);
const kouMotoA = (q, k) => (q.ok.includes(k) ? k : q.a);   // 比べる元：選んだ牌が正解ならそれ、違えば答えの牌
// 聴牌に取る牌の名前は言わない（答えが透けるため）
const kouToiTe = (q) => (Object.values(q.op).filter((o) => o[0] === 0).length > 1 ? '聴牌の取り方は2つ。当たり牌が多いほうは、残り何枚ですか？' : '聴牌に取ると、当たり牌は残り何枚ですか？');
function kouTas(q, t) {
  if (kuNow()) return kuTas(q, t);
  const k = kouKind(t), ok = kouOk(q, t) === 2, mt = (toi, seikai, hoka, chu) => (hoka.length ? { chu, toi, seikai, op: [seikai, ...hoka.slice(0, 2)].sort((a, b) => a - b), hai: 1 } : null), ooi = (a, b) => b[1] - a[1] || a[0] - b[0];
  if (q.b === 'A') {
    const f = ok ? q.z : k, m = q.ks[kouMotoA(q, k)], x = q.ks[f]; if (!x) return null; const kie = kouNai(m, x).sort(ooi); if (!kie.length) return null;
    return mt(`${f !== k ? 'では、' : ''}${kouNK(f)}を切ると、進めなくなる牌はどれですか？`, kie[0][0], x.slice().sort(ooi).map((y) => y[0]));
  }
  if (q.b === 'B' || q.b === 'C') {
    const x = q.ks[k]; if (!x) return null; const yo = x.filter((y) => y[2]).sort(ooi); if (!yo.length) return null; yo.sort((a, b) => b[3] - a[3] || ooi(a, b)); const yk = x.filter((y) => !y[2] && y[3] < yo[0][3]).sort(ooi).map((y) => y[0]);
    const so = Object.values(q.ks).flat().map((y) => y[0]).filter((y) => !x.some((z) => z[0] === y)), hi = [...new Set([...yk, ...so, ...q.hd.map(kouKind).filter((y) => y < 18 && !x.some((z) => z[0] === y))])];
    return mt(`${kouNK(k)}を切った後、引くと良い待ちになる牌はどれですか？`, yo[0][0], hi, '良い待ち＝残り5枚から（端・字牌は多めに）');
  }
  if (q.b[0] === 'N') return { toi: '今、この手に役はありますか？', op: ['ある', 'まだ無い'], seikai: q.yk ? 0 : 1 };
  if (q.b[0] === 'D') {
    const ks = Object.keys(q.ti).map(Number), mn = Math.min(...ks.map((x) => q.ti[x])), lo = ks.filter((x) => q.ti[x] === mn), s = lo.includes(q.z) ? q.z : lo.includes(q.a) ? q.a : lo[0], hk = ks.filter((x) => q.ti[x] > mn).sort((x, y) => (y === k) - (x === k) || (y === q.a) - (x === q.a) || (y === q.z) - (x === q.z) || q.ti[x] - q.ti[y] || x - y);
    return Object.assign(mt('3枚のうち、一番危なくないのはどれですか？', s, hk) || {}, { dan: 1 });
  }
  if (q.b[0] === 'G') { const o = kouHash(q) % 3, s = Math.max(1, q.te - o); return { toi: kouToiTe(q), op: [s, s + 1, s + 2].map((x) => `${x}枚`), seikai: q.te - s }; }
  return null;
}
const kouTasOk = (T, i) => !!T && (T.hai ? T.op[i] === T.seikai : i === T.seikai);
// 判断は合っていて、確かめ（枚数など）だけ違った時の見出し：2つを分けて言う
const kouHandan = (s) => `${s === KOU_SEN[2] ? '待つ' : s}判断は正解です。`, kouTagai = (T, ko, nk) => { const t = ko.replace(/^まだ、/, 'まだ'), s = [`${nk}を切ると、`, `${nk}は、`].find((x) => t.startsWith(x)) || ''; return el('span', 'koutg', `でも、${T.op.every((x) => /\d[枚組]$/.test(x)) ? '' : '確かめは違います。'}${t.slice(s.length).replace(/^当たり牌は(..)で、残り/, '$1の残りは')}`); };   // nk＝切った牌。同じ牌の名前を2度言わない。数でない確かめは「でも」が答えの理由に掛かって逆に読めるので、1句はさむ
// 確かめの答え
function kouTasKo(q, t, T) {
  if (T.ko) return T.ko;
  const k = kouKind(t);
  if (q.b === 'A') { const f = kouOk(q, t) === 2 ? q.z : k; return `${kouNK(f)}を切ると、${kouMai(kouNai(q.ks[kouMotoA(q, k)], q.ks[f]))}で進めなくなります。`; }
  if (T.hai && !T.dan) return `良い待ちになるのは、${q.ks[k].filter((y) => y[2]).map((y) => kouNK(y[0])).join('・')}の${kouKei(q.ks[k].filter((y) => y[2]))}枚です。`;
  if (T.dan) return `一番危なくないのは${kouNK(T.seikai)}で、${kouDanme(q, T.seikai).replace('の牌', '')}です。`;
  if (q.b[0] === 'G') return `当たり牌は${q.all.length === 1 ? kouNK(q.all[0][0]) : `、${kouMai(q.all)}`}で、残り${q.te}枚です。`;
  return q.yk ? '役牌が3枚そろっているので、役は決まっています。' : 'まだ、どの役も決まっていません。';
}
const kouDanme = (q, k) => (q.ti[k] < 2 ? '安全な牌' : `危なさ${q.ti[k] - 1}段めの牌`);
// 進む牌の枚数が、どう足りないか。数だけ言っても理由にならない
const kouHiku = (q, k, s) => { const o = q.op[k][1], a = q.op[q.a][1], h = s ? '' : `${kouNK(k)}を切ると、`; return o < a ? `${h}進む牌は${o}枚${s ? 'で' : 'ですけど'}、もっと多く残せる牌があります。` : q.ti[k] > q.ti[q.a] ? `${h}進む牌は${o}枚ですけど、${kouDanme(q, k)}です。` : `${h}進む牌は${o}枚です。`; };
// 選んだ牌のどこが悪いかと、次に見る所。答えの牌は言わない
function kouWarui(q, t) {
  if (kuNow()) return kuWarui(q, t);
  const k = kouKind(t), n = kouNK(k), o = q.op[k], a = q.op[q.a], toi = o[0] > a[0] ? `${n}を切ると、手が1つ遠くなってしまいます。` : '';
  if (q.b === 'A') { const x = q.ks[k]; return x && !toi ? [`${n}を切ると、${kouMai(kouNai(q.ks[q.a], x))}で進めなくなってしまいます。`, '消える牌が、もっと少ない切り方を探しましょう。'] : [toi, '二向聴のまま、消える牌が少ない切り方を探しましょう。']; }
  if (q.b === 'B' || q.b === 'C') {
    const x = q.ks[k]; if (!x || toi) return [toi, '一向聴のまま、良い待ちが多く残る切り方を探しましょう。'];
    const g = kouKei(x.filter((y) => y[2])), ga = kouKei(q.ks[q.a].filter((y) => y[2])), he = Math.max(...Object.values(q.ks).map(kouKei)) - kouKei(x);
    return g < ga ? [g ? `${n}を切ると、良い待ちになる牌は${g}枚です。` : `${n}を切ると、良い待ちになる牌がありません。`, '引いた後に良い待ちになる牌が、もっと多い切り方を探しましょう。'] : [`${n}を切ると、進む牌が${he}枚減ります。`, '進む牌が3枚以上減る時は、待ちより進む牌の多さを取りましょう。'];
  }
  if (q.b[0] === 'N') return q.yk ? [toi || `${n}を切ると、進む牌は${o[1]}枚です。`, '役はもうあるので、進む牌が一番多い切り方を探しましょう。'] : [toi || (q.ya[k] === o[1] ? `${n}を切ると、進む牌は${o[1]}枚です。役は残りますけど、もっと多く残せます。` : `${n}を切ると、進む牌は${o[1]}枚ですけど、${q.ya[k] ? `役が残るのは${q.ya[k]}枚だけです。` : 'どれを引いても役の無い聴牌になります。'}`), q.ya[k] === o[1] ? '役が残る牌が、もっと多い切り方を探しましょう。' : '聴牌した時、役は何で付きますか？'];
  if (q.b[0] === 'D') { const mn = Math.min(...Object.values(q.ti)), d = q.ti[k] - mn; return d > 1 ? [`${n}は${kouDanme(q, k)}で、一番危なくない牌より${d}段危ない牌です。`, '1段上までの中で、一番進む牌を探しましょう。'] : [toi || kouHiku(q, k), '危なさは1段上までにして、一番進む牌を探しましょう。']; }
  if (q.b[0] === 'G') { const m = kouMai(q.all); return q.rz ? [q.ti[k] < 2 ? `${n}は${kouDanme(q, k)}ですけど、聴牌が崩れてしまいます。` : `${n}を切ると、聴牌が崩れてしまいます。`, `当たり牌は${m}です。残り${q.te}枚なら、どうしますか？`] : [k === q.cut || o[0] === 0 ? `${n}を切れば曲げられますけど、当たり牌は残り${q.te}枚です。` : q.ti[k] < 2 ? `${n}は安全な牌ですけど、${o[0] > a[0] ? '手が1つ遠くなってしまいます。' : `進む牌は${o[1]}枚です。`}` : `${n}は${kouDanme(q, k)}です。`, q.ti[k] < 2 && k !== q.cut ? '安全な牌の中で、一番進む牌を探しましょう。' : '曲げずに、安全に進め直せる牌を探しましょう。']; }
  const osu = q.ti[q.a] > 1; const an = !osu && q.ti[k] < 2; return [!osu && !an ? `${n}は${kouDanme(q, k)}です。` : q.ti[k] < 2 ? `${n}は安全な牌ですけど、${toi ? '手が1つ遠くなってしまいます。' : kouHiku(q, k, 1)}` : toi || kouHiku(q, k), an ? '安全な牌の中で、一番進む牌を探しましょう。' : q.mi];
}
// 確かめが済んだら、合っていれば答え合わせ、違えば切り直し
function kouSusumu(t, i) {
  const q = Kou.q, n = Kou.v.now, ok = kouOk(q, t), T = kouTas(q, t); Kou.v.now = Object.assign({}, n, { a: t, w: i });
  const nk = q.b === 'K' ? (q.yobu && kouNaku(t) ? 1 : 0) : undefined;   // 鳴くかどうかから違えば、鳴く前の場面へ戻す
  if (!ok) kouNow(Object.assign({}, n, { a: t, w: i, p: 'cut2', nk })); else { kouTsukeru(q, ok === 2 && (!T || kouTasOk(T, i))); kouNow(Object.assign({}, n, { a: t, w: i, p: 'ans', nk })); }
  kouHyouji();
}
const kouDanB = (t) => { const d = kouDan(); d.hidden = true; t.append(d); const b = monBtn('段の表', 'sub koudb', () => { d.hidden = !d.hidden; b.setAttribute('aria-expanded', String(!d.hidden)); t.classList.toggle('kouhiroi', !d.hidden); monFit(); kouNarabe(); }); b.setAttribute('aria-expanded', 'false'); return b; };
const kouBa = (a) => { const b = monBtn('場を見る', 'sub kouba', () => { const on = a.classList.toggle('tatamu'); setText(b, on ? '戻る' : '場を見る'); b.setAttribute('aria-expanded', String(!on)); monFit(); monMatsu(); }); b.setAttribute('aria-expanded', 'true'); return b; };
function kouWhy() {
  const q = Kou.q, n = Kou.v.now, T = kouTas(q, n.a), a = kouFuda('koutoi kouwhy'), t = el('div', 'mona2'), bs = el('div', 'monbs'), w = el('div', 'kouri'); if (!T) { kouSusumu(n.a, -1); return; }
  t.append(el('p', 'kouk', `${kouKiruJi(q, n.a)}、ですね。`), el('p', 'mont', T.toi)); if (T.chu) t.append(el('p', 'kouchu', kouWakiKa() ? T.chu.replace(/（.*/, '') : T.chu));
  T.op.forEach((x, i) => { const b = monBtn(T.hai ? '' : x, 'sub', () => { if (Mon.page === 'kwhy') kouSusumu(n.a, i); }); if (T.hai) { b.classList.add('kouhai'); b.append(tileEl(x * 4 + 1, 'yp'), el('span', '', kouNK(x))); } b.dataset.i = i; w.append(b); });
  bs.append(w); const s = el('div', 'kous'); if (T.dan) s.append(kouDanB(t)); s.append(kouBa(a)); (T.dan && kouWakiKa() ? t : bs).append(s); a.append(t, bs); kouOku(a); kouKoe(T.toi);
}
// 違った時：確かめの答えと、選んだ牌のどこが悪いか、見る所を1つ。そのまま切り直せる
function kouMi() {
  const q = Kou.q, n = Kou.v.now, T = kouTas(q, n.a), [w, m] = kouWarui(q, n.a), a = kouFuda('koutoi koumi'), t = el('div', 'mona2'), bs = el('div', 'monbs'), ko = T && !kouTasOk(T, n.w) ? kouTasKo(q, n.a, T) : '', hai = T && !ko && T.sou;
  t.append(el('p', 'kouk', kuNow() && kuNow().iri ? (hai ? `${T.sou}は合っています。` : '') : hai ? `${T.sou}は合っています。${kouUsui(q, n.a) ? `${kouNK(kouKind(n.a))}でも差は小さいですけど、迷った時に切る牌を探しましょう。` : q.b === 'E' || (q.b === 'K' && kouNaku(n.a) !== !!q.yobu) ? 'でも、この手では逆です。' : 'でも、切る牌は別にあります。'}` : kouUsui(q, n.a) ? `${kouNK(kouKind(n.a))}でも差は小さいですけど、迷った時に切る牌を探しましょう。` : q.b === 'E' ? `「${KOU_SEN[n.a]}」ではないんです。` : q.b === 'K' && kouNaku(n.a) !== !!q.yobu ? `「${KOU_NAK[kouNaku(n.a) ? 1 : 2]}」ではないんです。` : `${kouNK(kouKind(n.a))}ではないんです。`), el('p', '', kuNow() ? ((kuNow().toi === 'te' && w.includes('残り')) || (kuNow().toi === 'ni' && kuNow().nc[n.i][kouKind(n.a)]) || (ko && w.includes(ko.replace(/です。$/, '').split('、').pop().replace(/^良くなる牌は/, '')) && kuNow().ty) || kuNow().sus ? w : ko + w) : !ko || q.b === 'A' || (q.b[0] === 'G' && w.includes('残り')) ? w : 'BC'.includes(q.b) || q.b[0] === 'N' ? ko : ko + (q.b[0] === 'D' ? w.replace(/で、一番危なくない牌より.*$/, 'です。') : w))); const g = el('p', 'gonm', m); g.prepend(el('i', '', '見る所')); const waki = kouWakiKa(), ima = el('p', 'kouima' + ((q.b === 'E' || (q.b === 'K' && !n.nk)) && waki ? ' kouhi' : ''), q.b === 'E' || (q.b === 'K' && !n.nk) ? 'どうする？' : '何を切る？'); (waki ? bs : t).append(g, ima);
  const s = el('div', 'kous'); if (q.dan) s.append(kouDanB(t)); (waki ? t : bs).append(s);
  if (!waki) s.prepend(monBtn('切り直す', 'main', () => { a.remove(); monMatsu(); kouInfo(); })); a.append(t, bs); kouOku(a); kouKoe(t.children[1].textContent + m, t.children[1].textContent, m); if (q.b === 'E' || q.b === 'K') { Mon.lock = performance.now() + 900; a.classList.add('koumatsu'); setTimeout(() => a.classList.remove('koumatsu'), 900); }
}
// 答え合わせの枚数。選んだ牌と答えの牌を比べる
function kouKurabe(q, k) {
  const a = q.ok.includes(k) ? k : q.a, f = q.ok.includes(k) ? q.z : k, n = kouNK(f), o = q.op[f], y = q.op[a];
  if (o[0] > y[0] && !q.wa) return `${kouNK(a)}なら、進む牌は${y[1]}枚です。でも、${n}を切ると、手が1つ遠くなってしまいます。`;
  if (q.b === 'A') { const A = q.ks[a], F = q.ks[f], fu = kouNai(F, A); return `${kouNK(a)}なら進む牌は${kouKei(A)}枚ですけど、${n}では${kouKei(F)}枚です。${n}を切ると、${kouMai(kouNai(A, F))}で進めなくなります。${fu.length ? `代わりに、${kouMai(fu)}で進めます。` : ''}`; }
  if (q.b === 'B' || q.b === 'C') { const yo = (x) => kouKei(q.ks[x].filter((z) => z[2])); return yo(a) > yo(f) ? `${kouNK(a)}なら良い待ちになる牌が${yo(a)}枚ありますけど、${n}だと${yo(f)}枚です。進む牌は、${y[1]}枚と${o[1]}枚です。` : `良い待ちになる牌は、${kouNK(a)}なら${yo(a)}枚で、${n}なら${yo(f)}枚です。${y[1] - o[1] > 2 ? 'でも、' : ''}進む牌は、${y[1]}枚と${o[1]}枚です。`; }
  return q.wa;
}
function kouAns() {
  if (kuNow()) { kuAns(); return; }
  const q = Kou.q, n = Kou.v.now, m = n.b !== undefined, t = m ? n.b : n.a, ok = kouOk(q, t), k = kouKind(t), T = m ? null : kouTas(q, t), tOk = !T || kouTasOk(T, n.w), a = kouFuda((ok ? 'ok' : 'ng') + ' koua'), tx = el('div', 'mona2'), top = el('div', 'mona1'), bs = el('div', 'monbs');
  const kotae = `${kouNK(ok === 2 ? k : q.a)}を切${q.rz ? 'って曲げる' : 'る'}`, sa = kouChigai(q, t);
  top.append(el('b', 'monr', ok === 2 ? (m ? '見えました' : tOk ? 'はい' : kouHandan(kotae)) : ok ? `${kouNK(k)}でも、差は見えません` : `選んだのは${kouNK(k)}`), ...(ok === 2 && !tOk ? [] : [el('strong', '', (ok === 1 ? '迷ったら、' : '') + kotae)]), ...(tOk ? [] : [kouTagai(T, kouTasKo(q, t, T), kouNK(k))]));
  if (!ok && sa) top.append(el('span', 'monsa', `自分の収支の差　1局に約${sa < .15 ? '0.1' : sa.toFixed(1)}枚`)); else if (!ok && sa === 0) top.append(el('span', 'monsa', kouUsui(q, t) ? '差は小さいですけど、迷ったらこちらにしましょう' : '差は見えませんけど、迷ったらこちらにしましょう'));
  const p = [], w = kouKurabe(q, ok === 2 ? (m && q.ks && q.ks[kouKind(n.a)] ? kouKind(n.a) : k) : k);
  if (ok !== 2 && q.wa && k !== q.z) p.push(kouWarui(q, t)[0]);
  p.push(ok === 2 && m && q.ks && q.ks[kouKind(n.a)] && !q.ok.includes(kouKind(n.a)) ? kouKurabe(q, kouKind(n.a)) : tOk ? w : w.replace(kouTasKo(q, t, T), '').replace(/^でも、/, ''));   // 見出しで言った事は、下で繰り返さない
  tx.append(top, el('p', '', p.join('')));
  // 覚える事は、その系統の始めの1題と、外した時だけ。毎回同じ字を読ませない
  const r = Kou.v.s[q.s], hj = !r || Kou.D.q.filter((x) => x.hi === q.hi && r.u.includes(x.id)).length < 2; if (hj || !ok || m || !tOk) { const hi = el('p', 'gonm', q.hi); hi.prepend(el('i', '', '覚える事')); tx.append(hi); }
  const y = el('div', 'kouy'); y.append(monBtn('対局の卓へ', 'main', () => { if (Mon.page === 'kans') location.href = location.pathname; }), monBtn('もう一手', 'main', () => { if (Mon.page === 'kans') kouStart(q.s); }));
  bs.append(y, kouBa(a)); a.append(tx, bs); kouOku(a);
}

// ==== 線をまたぐ2問の組：似た手を2つ続けて解き、最後に並べて、境目を自分の数で確かめる ====
const KU_AIDA = [3, 7, 14];   // 2手とも合った組が、次に出るまでの日数。外した組は翌日
const KU_HI = 5;   // 1日の区切り（組の数）
function kuKazu(v) { const hi = gonHi(); return Kou.D.kumi.filter((k) => v.k[k.id] && v.k[k.id].h === hi).length; }
// 出す順：続きの組 → 出し直しの日が来た組とまだの組を1つずつ交互に（復習が溜まっても、新しい組が止まらない） → 長く出ていない組。その日に解いた組は、外した物だけもう1度
function kuErabu(v) {
  const hi = gonHi(), L = Kou.D.kumi.map((k, i) => { const r = v.k[k.id]; return { id: k.id, i, t: r ? r.t : 0, o: r && r.h === hi ? (r.m ? 3 : 4) : r && r.d <= hi ? (v.kf ? 0 : 1.5) : !r ? 1 : 2 }; });
  const id = L.sort((a, b) => a.o - b.o || a.t - b.t || a.i - b.i)[0].id, r = v.k[id];
  // 前に2手とも合った組の復習は、似た別の組で（同じ手だと、牌で覚えてしまう）
  if (r && !r.m && r.d <= hi) { const y = (kuK(id).ky || []).filter((x) => !v.k[x] || (v.k[x].h !== hi && v.k[x].t < r.t)); if (y.length) return y[0]; }
  return id;
}
// 癖の名前から：同じ癖の印が付いた組のうち、まだの組か、一番長く出ていない組。無ければ空
const kuKuse = (z) => { const v = kouLoad(), L = Kou.D.kumi.map((k, i) => ({ k, i })).filter((x) => x.k.kz === z).sort((a, b) => (v.k[a.k.id] ? v.k[a.k.id].t : 0) - (v.k[b.k.id] ? v.k[b.k.id].t : 0) || a.i - b.i); return L.length ? L[0].k.id : ''; };
let kuTobi = (/[?&]kuse=([a-z]+)(&|$)/.exec(location.search) || [])[1];
// 習った組（2手とも合った組）の復習は、2手のうちの1手だけを、組の名前を出さずに出す。何を見る番かは、自分で決める。迷ったら、次は組の2手に戻って習い直す
function kuStart(id) {
  const n = Kou.v.now; if (id || !n || !n.k || (n.p === 'ans' && (n.i || n.hz))) {
    const k = kuK(id || kuErabu(Kou.v)), r = Kou.v.k[k.id], hz = !id && r && !r.m && r.h !== gonHi() ? 1 : 0, i = hz ? (Kou.D.kumi.indexOf(k) + r.n) % 2 : 0;
    kouNow(Object.assign({ k: k.id, i, id: k.q[i], p: 'cut', t: Date.now() }, hz ? { hz } : {}));
  }
  kouHyouji();
}
// 問の頭の字：1手だけの復習では、何手めかも、似た手かも言わない
const kuJun = (q) => `${q.p[0].k.length + 1}巡目`, kuAtama = (n) => `${n.hz ? '今日の一題' : n.i ? '2手め' : '1手め'}・${kuJun(Kou.q)}`;
const KU_SAKI = ['消える牌', '当たり牌', '役の有無'], kuMi = (k, i) => (Array.isArray(k.mi) ? k.mi[i] : k.mi);
function kuTas(q, t) {
  const n = Kou.v.now, k = kuNow(), s = k.su ? k.su[n.i] : 0, h = kouHash(q) % 3, san = (toi, v, ha, tani, sou, ko, chu) => { if (k.sb) return { toi, op: k.sb[n.i].map((x) => `${x}${tani}`), seikai: k.sb[n.i].indexOf(v), sou, ko, chu }; const b = Math.max(ha, v - h * ha); return { toi, op: [0, 1, 2].map((i) => `${b + i * ha}${tani}`), seikai: (v - b) / ha, sou, ko }; };
  if (k.tc) return k.tc[n.i];
  // リーチが2人の組：選んだ牌が、だれに安全か（t2＝下家・上家への危なさ。0 が安全）
  if (k.sus === 3) { const nk = kouNK(kouKind(t)), x = q.t2[kouKind(t)], m = x.filter((y) => y > 0).length; return { toi: `${nk}は、2人ともに安全ですか？`, op: ['2人とも安全', '1人だけ安全', 'どちらも危ない'], seikai: m, sou: '安全かどうかの見方', ko: `${nk}は、${['2人ともに安全です', `${x[0] ? '上家' : '下家'}にだけ安全です`, 'どちらにも当たるかもしれません'][m]}。` }; }
  // 選んだ牌で聞く（正解の牌を言わない）：手が戻る牌なら手の進み方、そうでなければ進む牌の枚数。sus が 2 の組は、いつも手の進み方
  if (k.sus) { const c = kouKind(t), o = q.op[c], a = Math.min(...Object.values(q.op).map((x) => x[0])), S = ['聴牌', '一向聴', '二向聴', '三向聴'], m = o[0] > a, nk = kouNK(c); if (k.sus === 1 && !m) return san(`${nk}を切ると、進む牌は何枚ですか？`, o[1], 3, '枚', `進む牌の${o[1]}枚`, `${nk}を切ると、進む牌は${o[1]}枚です。`); return { toi: `${nk}を切ると、手はどうなりますか？`, op: [`${S[a]}のまま`, `${S[a + 1]}に戻る`], seikai: m ? 1 : 0, sou: '手の進み方', ko: `${nk}を切ると、${m ? `${S[a + 1]}に戻ります` : `${S[a]}のままです`}。` }; }
  if (k.toi === 'saki') return { toi: 'この番で、先に見る物はどれですか？', op: KU_SAKI, seikai: k.sa[n.i], sou: '先に見る物', ko: `先に見るのは、${KU_SAKI[k.sa[n.i]]}です。` };
  if (k.ty && k.ty[n.i]) { const y = k.yo[n.i].reduce((m, x) => m + x[1], 0); return Object.assign(san('良くなる牌は、何枚ありますか？', y, 1, '枚', `良くなる牌の${y}枚`, `良くなる牌は${y}枚です。`), { chu: '引けば当たり牌が2枚以上増え、安くならない牌' }); }
  if (k.toi === 'te') return san(q.b === 'E' ? `${kouNK(q.cut)}を切れば聴牌です。当たり牌は、あと何枚ですか？` : kouToiTe(q), q.te, 1, '枚', `当たり牌の${q.te}枚`, `当たり牌は${q.all.length === 1 ? kouNK(q.all[0][0]) : kouMai(q.all)}で、残り${q.te}枚です。`);
  // 選んだ牌で聞く。手が戻る牌なら、比べる牌（外れの側）で聞く
  if (k.toi === 'ni') { const c = kouKind(t), x = k.nc[n.i][c] ? c : q.z, [v, na] = k.nc[n.i][x], d = v >= 4 ? 2 : 1, b = v - Math.min(h, Math.floor(v / d)) * d; return { toi: `${kouNK(x)}を切ると、進めなくなる牌は何枚ですか？`, op: [0, 1, 2].map((i) => `${b + i * d}枚`), seikai: (v - b) / d, sou: `消える${v}枚`, ko: na ? `${kouNK(x)}を切ると、${na}で進めなくなります。` : `${kouNK(x)}を切っても、進めなくなる牌はありません。`, chu: '切る前なら進めた牌のうち、進めなくなる分' }; }
  if (k.toi === 'uke') return san(`${kouNK(k.uk[n.i])}を切ると、進む牌は何枚ですか？`, s, k.ha || 3, '枚', `進む牌の${s}枚`, `進む牌は、${k.uw[n.i].map(([a, b]) => `${kouNK(a)}${b}`).join('・')}の${s}枚です。`);
  if (k.toi === 'sh') return { toi: k.tq ? k.tq[n.i] : '聴牌まで、あと何枚ですか？', op: ['1枚', '2枚', '3枚'], seikai: k.sh[n.i] - 1, sou: k.sh[n.i] === 1 ? '一向聴' : '二向聴', ko: k.tk ? k.tk[n.i] : `この手は、あと${k.sh[n.i]}枚で聴牌の${k.sh[n.i] === 1 ? '一向聴' : '二向聴'}です。` };
  return { toi: '今、この手に役はありますか？', op: ['ある', 'まだ無い'], seikai: q.yk ? 0 : 1, sou: '役の見方', ko: q.yk ? '役牌が3枚そろっているので、役は決まっています。' : 'まだ、どの役も決まっていません。' };
}
function kuWarui(q, t) {
  const n = Kou.v.now, k = kuNow(); if (q.b === 'E') return [k.nz[n.i], kuMi(k, n.i)];
  if (q.b === 'K' && kouNaku(t) !== !!q.yobu) return [k.nz[n.i], kuMi(k, n.i)];
  const c = kouKind(t), nk = kouNK(c), O = q.b === 'K' ? q.ato.op : q.op, o = O[c], a = O[q.a]; let w;
  if (q.t2 && c !== q.z && !(k.nx && k.nx[n.i] && k.nx[n.i][c])) { const x = q.t2[c]; w = !x[0] && !x[1] ? `${nk}は2人ともに安全ですけど、${o[0] > a[0] ? '手が1つ遠くなってしまいます' : `進む牌は${o[1]}枚です`}。` : x[0] && x[1] ? `${nk}は、2人のどちらにも当たるかもしれません。` : `${nk}が安全なのは${x[0] ? '上家' : '下家'}だけで、${x[0] ? '下家' : '上家'}には当たるかもしれません。`; }
  else if (k.toi === 'ni' && k.nc[n.i][c]) w = `${nk}を切ると、${k.nc[n.i][c][1]}で進めなくなります。`; else if (k.nx && k.nx[n.i] && k.nx[n.i][c]) w = k.nx[n.i][c]; else if (q.b !== 'K' && c === q.z) w = k.nz[n.i];
  else if (o[0] > a[0]) w = `${nk}を切ると、手が1つ遠くなってしまいます。`;
  else if (q.ti && q.ti[c] - q.ti[q.a] > 0) w = `${nk}は${kouDanme(q, c)}で、進む牌は${o[1]}枚です。`;
  else w = o[1] < a[1] ? `${nk}を切ると、進む牌は${o[1]}枚に減ります。` : `${nk}を切ると、進む牌は${o[1]}枚です。`;
  // 役がまだ無い手：進む牌の枚数だけでは正解との違いが見えないので、役が残る枚数まで言う
  const ya = c !== q.z && (k.toi === 'yaku' || k.toi === 'saki') && !q.yk && o[0] <= a[0] && q.ya ? q.ya[c] : undefined;
  if (ya !== undefined && ya < o[1]) w = `${nk}を切ると、進む牌は${o[1]}枚ですけど、${ya ? `役が残るのは${ya}枚だけです。` : 'どれを引いても役の無い聴牌になります。'}`;
  if (q.b === 'K') return [w, '鳴くのは合っています。一番進む切り方を探しましょう。'];
  return [w, k.toi === 'te' && !q.rz && c !== q.z ? '安全な牌の中で、一番進む牌を探しましょう。' : kuMi(k, n.i)];
}
function kuAns() {
  const q = Kou.q, n = Kou.v.now, k = kuNow(), m = n.b !== undefined, t = m ? n.b : n.a, ok = kouOk(q, t), c = kouKind(t), T = kouTas(q, n.a), tOk = kouTasOk(T, n.w), a = kouFuda((ok ? 'ok' : 'ng') + ' koua koutoi kouku'), tx = el('div', 'mona2'), top = el('div', 'mona1'), bs = el('div', 'monbs');
  const kotae = q.b === 'E' ? KOU_SEN[q.a] : q.b === 'K' ? kouKiruJi(q, q.yobu ? (ok === 2 ? t : 10000 + q.a * 4) : 2) : `${kouNK(ok === 2 ? c : q.a)}を切${q.rz ? 'って曲げる' : 'る'}`, chi = !m && !tOk;
  top.append(el('b', 'monr', ok === 2 ? (m ? '見えました' : tOk ? 'はい' : kouHandan(kotae)) : ok ? `${kouNK(c)}でも、差は見えません` : `選んだのは${q.b === 'E' ? KOU_SEN[t] : q.b === 'K' && kouNaku(t) !== !!q.yobu ? KOU_NAK[kouNaku(t) ? 1 : 2] : kouNK(c)}`), ...(ok === 2 && chi ? [] : [el('strong', '', kotae)]), ...(chi ? [kouTagai(T, T.ko, kouNK(c))] : []));
  tx.append(top, el('p', '', `${!ok && q.b !== 'E' && q.b !== 'K' && c !== q.z ? kuWarui(q, t)[0] : ''}${ok === 2 && kuB(k.wb, n.i, c) || k.wa[n.i]}`)); if (n.hz) (kouWakiKa() ? bs : tx).append(el('p', 'kouchu', `「${k.na}」の手でした。`));
  const y = el('div', 'kouy'), ii = !m && ok && tOk ? 1 : 0;
  y.append(monBtn('対局の卓へ', 'sub', () => { if (Mon.page === 'kans') location.href = location.pathname; }), monBtn(n.hz ? '次へ' : n.i ? '見比べる' : '2手めへ', 'main', () => { if (Mon.page !== 'kans') return; if (n.hz || n.i) { kuShimai(ii); return; } kouNow({ k: k.id, i: 1, id: k.q[1], p: 'cut', t: Date.now(), r: { a: t, ii } }); kouHyouji(); }));
  bs.append(y); if (!kouWakiKa()) bs.append(kouBa(a)); a.append(tx, bs); kouOku(a); kouKoe((chi && !(['te', 'yaku', 'ni'].includes(k.toi) || k.sus === 3) ? T.ko : '') + tx.children[1].textContent, ok === 2 && kuB(k.wb, n.i, c) || k.wa[n.i]);
}
const kuB = (o, i, c) => (o && o[i] && o[i][c]) || null;   // もう1つの正解を選んだ時の言葉
// 組の終わり：控えてから、2つの手を並べる
function kuShimai(ii) {
  const n = Kou.v.now, k = kuNow(), v = kouLoad(), hi = gonHi(), mae = !!v.k[k.id], r = v.k[k.id] || (v.k[k.id] = { n: 0, d: 0 }), yo = ii && (n.hz || n.r.ii);
  const nobasu = (r) => { r.d = hi + KU_AIDA[Math.min(r.n, KU_AIDA.length - 1)]; r.n = Math.min(r.n + 1, KU_AIDA.length); };
  // 別のタブで同じ1回をもう終えていたら、控えは足さない（n.t はその1回の始めの時）
  if (!(r.g || []).some((x) => x[0] === n.t)) {
    if (!yo) { r.n = 0; r.d = hi + 1; } else { if (r.d <= hi) nobasu(r); (k.ky || []).forEach((x) => { const y = v.k[x]; if (y && !y.m && y.d <= hi) nobasu(y); }); }
    r.m = yo ? 0 : 1; r.t = Date.now(); r.h = hi; r.f = r.f || r.t; v.kf = mae ? 0 : 1; v.hi = hi;   // f は初めて習った時
    // g は [その1回の時, 何手め, 1度めで合ったか, 1手だけの復習か]。習う前と後を同じ条件の手で比べるための控えで、画面には出さない。初めの1つ（習う前の答え）は消さない
    const hk = (r.g || []).concat(n.hz ? [[n.t, n.i, ii, 1]] : [[n.t, 0, n.r.ii, 0], [n.t, 1, ii, 0]]); r.g = hk.length > 12 ? [hk[0], ...hk.slice(-11)] : hk;
  }
  if (!v.now || v.now.t === n.t) v.now = null; kouSave(v); Kou.v = v; Kou.v.now = null;   // 別のタブで始めた手の途中は消さない
  if (n.hz) { if (kuKazu(v) >= Math.min(KU_HI, Kou.D.kumi.length)) monList(); else kuStart(); return; }   // 1手だけの復習は、並べる相手が無い
  Mon.page = 'kend'; const p = monPage('monc kuend', '2つの手の見比べ'), h = el('div', 'monh'), g = el('div', 'mon2'), f = el('div', 'monf'), x = [n.r.a, n.b !== undefined ? n.b : n.a], z = [n.r.ii, ii];
  h.append(el('h2', '', k.na));
  k.q.forEach((id, i) => {
    const q = kouQ(id), c = el('section', 'moncol'), te = el('div', 'kute'), s = el('p', 'kusu'); q.hd.slice().sort((a, b) => a - b).forEach((y) => { const e = tileEl(y, 'yp'); if (kouKind(y) === (q.b === 'E' ? q.cut : q.b === 'K' ? kouKind(q.pt) : kouOk(q, x[i]) === 2 ? kouKind(x[i]) : q.a)) e.classList.add('kua'); te.append(e); });
    q.p[0].m.forEach((m) => { const w = el('span', 'kunaki'); m[2].forEach((y) => w.append(tileEl(y, 'yp'))); te.append(w); });
    s.append(el('b', '', k.ji[i]), el('strong', '', k.ke[i])); const sh = el('div', 'kusho'), tt = k.kt ? k.kt[i] : k.toi, er = q.b === 'E' || q.b === 'K' ? 0 : kouKind(x[i]), hy = k.hy && k.hy[i] ? [...k.hy[i], ...(kuB(k.hz, i, er) ? [kuB(k.hz, i, er)] : [])] : [], kz = k.mz && k.mz[i] ? k.mz[i] : tt === 'te' ? q.all : k.toi === 'uke' ? k.uw[i] : [];
    // 数えた物を牌で見せる：当たり牌は4枚並べて、見えている分を暗く。進む牌は種類と枚数
    kz.forEach(([y, m]) => { const w = el('span', 'kukz'); if (tt === 'te') for (let j = 0; j < 4; j++) { const e = tileEl(y * 4 + 1, 'yp'); if (j >= m) e.classList.add('kumi'); w.append(e); } else w.append(tileEl(y * 4 + 1, 'yp'), el('i', '', m)); sh.append(w); });
    const yo = k.yo && k.yo[i] && (k.yo[i].length || k.id !== 'dama') ? [el('p', 'kusm', `良くなる牌　${k.yo[i].reduce((s, x) => s + x[1], 0)}枚`), el('div', 'kusho kuyo')] : []; if (yo.length) k.yo[i].forEach(([y, m]) => { const w = el('span', 'kukz'); w.append(tileEl(y * 4 + 1, 'yp'), el('i', '', m)); yo[1].append(w); });
    c.append(el('h3', '', `${i + 1}手め・${kuJun(q)}${z[i] ? '' : '　迷った手'}`), s, te, ...(hy.length ? hy.map(([y, w], j) => { const r = el('div', 'kuhy' + (j ? '' : ' ii')); r.append(tileEl(y * 4 + 1, 'yp'), el('span', '', w)); return r; }) : []), ...(kz.length ? [el('p', 'kusm', tt === 'te' ? '当たり牌（暗い牌は、もう見えている分）' : '進む牌'), sh] : []), ...yo, ...(q.b === 'E' ? [] : q.b === 'K' ? [el('p', '', k.hi[i])] : [el('p', '', `${kouNK(kouOk(q, x[i]) === 2 ? kouKind(x[i]) : q.a)}を切${q.rz ? 'って曲げる' : 'る'}。${kuB(k.hb, i, er) || k.hi[i]}`)])); g.append(c);
  });
  const d = kuKazu(v), ato = Kou.D.kumi.some((y) => v.k[y.id] && v.k[y.id].h === hi && v.k[y.id].m), owari = d >= Math.min(KU_HI, Kou.D.kumi.length);
  f.append(monBtn('対局の卓へ', owari ? 'main' : 'sub', () => { location.href = location.pathname; }));
  if (!owari) f.append(monBtn('次の組', 'main', () => { if (Mon.page === 'kend') kuStart(); })); else if (ato) f.append(monBtn('迷った組をもう1度', 'sub', () => { if (Mon.page === 'kend') kuStart(); }));
  h.append(f); p.append(h, ...(k.mae ? [el('p', 'monm koumae', k.mae)] : []), el('p', 'monm', k.sen), g, el('p', 'monnote', k.shu ? k.shu : owari ? '今日はここまでにしましょう。続きは、また明日。' : `今日の${d}組め。`));
  kouKoe((k.mae || '') + k.sen + (k.shu || ''));
}
if (MON_ON && Kou.D) {
  const mi = monInfo, mh = monHand, mk = monKiru, ml = monList, mm = monMenu, k = () => /^k(cut2?|why|ans|end)$/.test(Mon.page);
  monInfo = () => (k() ? kouInfo() : mi()); monHand = () => (k() ? kouHand() : mh()); monKiru = (t) => (Mon.page === 'kcut' || Mon.page === 'kcut2' ? kouKiru(t) : mk(t));
  monList = () => { ml(); if (kuTobi) { const id = kuKuse(kuTobi); kuTobi = ''; try { history.replaceState(null, '', location.pathname + location.search.replace(/&kuse=[a-z]+/, '')); } catch (e) { /* 番地を直せなくても解ける */ } if (id) { Kou.v = kouLoad(); kuStart(id); return; } } const b = $('miobody'); if (Mon.page === 'list' && b && !b.querySelector('.koudai')) { b.prepend(kouCard()); const h = b.querySelector('.hiriguchi'); if (h) b.prepend(h); const g = $('mioshita').querySelector('.gon'); if (g) b.append(g); b.scrollTop = 0; } };   // 五問は奥（章の後ろ）へ。初めての人には「はじめての卓」を一番上に
  monMenu = () => (k() ? monList() : mm());
}
