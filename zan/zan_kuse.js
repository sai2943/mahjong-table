'use strict';
// 自分の癖：端末に残っている自分の半荘を打ち直して、癖ごとに「その番があった局」と「癖のほうを選んだ局」を数え、多くて3つだけ見せる。押すと、その場面へ戻る。
// 数えるのは端末の中だけで、外へは何も送らない。数えた答え（tsuki.kuse.zan.v1）は、いつでも半荘の記録から作り直せる。
// 見分け方と、言い切る線は kuse_miwake.js（合成の対局で測った物。教本やミオの答えは使わない）。ここは、記録からその場面を作って渡し、答えを並べるだけ。
const KZ_KEY = 'tsuki.kuse.zan.v1', KZ_VER = 1;   // KZ_VER：見分け方か、場面の作り方を替えたら上げる（前の答えは使わず、数え直す）
const KZ = [
  { id: 'dama', na: '役がある聴牌を、曲げずに待つ', ban: '見ているのは、先に張って、曲げなくても役があり、待ちが良いか5枚以上残っている聴牌です。', kochi: '曲げずに待った', achi: '曲げた', kou: '曲げる', tsugi: '役があっても、曲げる。裏ドラと一発の祝儀は、曲げた時だけの物です。' },
  { id: 'gukei', na: '4枚残りの愚形で、曲げない', ban: '見ているのは、先に張って、曲げないと役が無く、待ちが両面でなく、ちょうど4枚残っている聴牌です。', kochi: '曲げずに待った', achi: '曲げた', kou: '曲げる', tsugi: '待ちが悪くても、4枚残っていたら曲げる。曲げないと、裏ドラと打点を捨ててしまいます。' },
  { id: 'ori', na: '進める一向聴でも降りる', ban: '見ているのは、1人のリーチを受けた、受けの広い一向聴です。二向聴と、2人のリーチと、オーラスと、残り20枚を切った後と、持ち点が9万点以上の局は見ていません。', kochi: '降りた', achi: '進めた', kou: '進める', tsugi: '受けの広い一向聴は、リーチが来ても、まだ進めます。' },
  { id: 'chitoi', na: '対子4組の時、七対子に決める', ban: '見ているのは、対子がちょうど4組で、面子の手も遠くない局です。同じ局で2回以上寄せた時だけ数えます。1打だけ対子を残した局は、入れていません。', kochi: '七対子に寄せ続けた', achi: '面子の手を進めた', kou: '面子の手を進める', tsugi: '対子が4組でも、面子の手と、役牌の鳴きは残しておく。' },
];
const KZ_SHU = { A: 'dama', B: 'gukei', F: 'ori', T: 'chitoi' };   // C（役があって4枚残りの愚形）は、どちらの癖か分からないので数えない
// 今の番（S）から、見分ける部品に渡す場面を作る。渡せない番（リーチした後、カン、和了など）は null
function kzBa(r, kd, a) {
  const me = S.players[S.human], pon = kd === 2; if (me.riichi || (pon ? a !== 0 && a !== 1 : kd !== 1 || !(a >= 0 && a < 3000))) return null;
  const te = riCnt(me.hand), mie = new Array(27).fill(0), ids = new Set(S.dora), nr = S.players.map((p, i) => [p, i]).filter(([p, i]) => i !== S.human && p.riichi), pass = nr.length ? riPass(S) : null; if (nr.length && !pass) return null;
  S.players.forEach((p) => { p.river.forEach((t) => ids.add(t)); p.melds.forEach((m) => m.tiles.forEach((t) => ids.add(t))); }); ids.forEach((t) => { const k = tileKind(t); if (k < 27) mie[k]++; });
  return { te, mie, sute: [...new Set(me.river.map(tileKind))], furi: 0, nokori: S.left, kyoku: r.ky, oya: S.dealer === S.human ? 1 : 0, jikaze: 20 + (S.human - S.dealer + 3) % 3, itchaku: r.pts && [0, 1, 2].every((i) => i === S.human || r.pts[i] < r.pts[S.human] || (r.pts[i] === r.pts[S.human] && (i - r.kiya + 3) % 3 > (S.human - r.kiya + 3) % 3)) ? 1 : 0, bakaze: r.ky < 3 ? 20 : 21, naki: me.melds.length > 0,   // furi：自分の打牌の番では、同巡のフリテンは解けている
    riichi: nr.map(([p, i]) => ({ open: p.open ? 1 : 0, anzen: [...Array(27).keys()].filter((k) => (pass[i] >>> k) & 1 || p.river.some((t) => tileKind(t) === k)) })), hai: tileKind(pon ? S.ptile : a % 1000), yes: pon ? a : a >= 1000 ? 1 : 0, pon: pon ? 1 : 0 };
}
// 1局の番の列 [{K, st, …}] → 癖ごとの答え。どの番の場面を開くかも決める（曲げない・降りるは最初の番、七対子は寄せた最初の番）
function kzKyoku(B, i) {
  const o = [], y = KUSE_MIWAKE.kyoku(B.map((x) => x.st)), T = B.map((x) => [x, KUSE_MIWAKE.ban(x.st)]).filter(([, b]) => b), tasu = (id, v, z) => { if (z) o.push({ id, i, K: z.K, hit: v === 2 ? 1 : 0, jun: z.jun, kd: z.kd, a: z.a, b: z.b }); }, saisho = (f) => (T.find(([, b]) => f(b)) || [])[0];
  if (y.mage && KZ_SHU[y.mage[0]]) tasu(KZ_SHU[y.mage[0]], y.mage[1], saisho((b) => 'ABC'.includes(b[0])));
  if (y.ori) { tasu('ori', y.ori, saisho((b) => b[0] === 'F')); const w = KUSE_MIWAKE.oyaOshi(B.map((x) => x.st)), z = o[o.length - 1]; if (z && z.id === 'ori') z.oya = w && w[1] === 2 && B[w[0]].K === z.K ? 1 : 0; } if (y.chii) tasu('chitoi', y.chii, saisho((b) => b[0] === 'T' && b[1] === y.chii));
  return o;
}
// 「進める一向聴でも降りる」の場面のうち、親で降り始めた後、まだ押し返せた番か。印の無い前の答えの局だけ、その局を打ち直して見る（全部を数え直さないため）
const kzOya = (v) => (v.oya === undefined ? (v.oya = ((kzHalf({ ...v.h, hands: [v.h.hands[v.i]] }).L.find((x) => x.id === 'ori' && x.K === v.K) || {}).oya || 0)) : v.oya);
const kzYomu = () => { try { const a = JSON.parse(localStorage.getItem(KZ_KEY) || 'null'); return a && a.v === KZ_VER && a.h && typeof a.h === 'object' ? a.h : {}; } catch (e) { return {}; } };
// 半荘の中身の印（局ごとの山と手から作る）。端末を移した後に、同じ名前で中身の違う半荘へ、前の答えを当てないため
const kzShirushi = (h) => { let v = 2166136261; h.hands.forEach((x) => (kzYoi(x) ? [-1, ...x.seed, ...x.decs] : [-2]).forEach((n) => { for (let i = 0; i < 32; i += 8) v = Math.imul(v ^ ((n >>> i) & 255), 16777619); })); return (v >>> 0).toString(36); };
const kzOnaji = (m, h) => !!m && m.s === kzShirushi(h) && Array.isArray(m.L) && Number.isInteger(m.dame) && Number.isInteger(m.kake);
const kzNokosu = (N) => { try { localStorage.setItem(KZ_KEY, JSON.stringify({ v: KZ_VER, h: N })); } catch (e) { /* 残せない時は、次も数え直す */ } };
function kzHalf(h) {   // 1半荘を頭から1回だけ打ち直して数える。終わりが記録と合わない局（dame）と、読めない局（kake）は、数えない
  const L = []; let dame = 0, kake = 0;
  h.hands.forEach((x, i) => {
    if (!kzYoi(x) || ![0, 1, 2].includes(h.hs)) { kake++; return; }
    const r = Object.assign({}, x, { hs: h.hs, kiya: h.kiya }), C = []; let ok = false, yomeru = true;
    try {
      miruLoad(r); r.decs.forEach((a, K) => { S = readState(); const kd = S.status, st = kzBa(r, kd, a); if (st) C.push({ st, K, kd, a, b: r.sugs[K], jun: S.players[h.hs].river.length + 1 }); ex.api_decide(a); });
      const s = readState(), c = zanX(); ok = s.status === 0 && s.decpos === r.decs.length && [0, 1, 2].every((q) => s.delta[q] === r.delta[q] && c[12 + q] === r.chip[q]);
    } catch (e) { yomeru = e instanceof WebAssembly.RuntimeError; }   // ここで投げると、ほかの半荘まで開けなくなる。飛ばして数を出す
    if (!yomeru) kake++; else if (ok) L.push(...kzKyoku(C, i)); else dame++;
  });
  return { s: kzShirushi(h), L, dame, kake };
}
// 癖ごとのまとめ。L＝新しい順の局。降りだけは、持ち点9万点以上で始まった局を入れない（大きく勝っている時の降りは、正しい事が多い）。半荘ごとに古い方から線に当て、前に「ある」が出たかを覚えて進む（「直ってきた」は、その後だけ）
function kzMatome(H, kioku) {
  return KZ.map((k) => { const L = []; let mae = false, z = KUSE_MIWAKE.sen([], false);
    H.slice().reverse().forEach((h) => { const A = (kioku[h.id] ? kioku[h.id].L : []).filter((x) => x.id === k.id && !(k.id === 'ori' && (h.hands[x.i].pts || [])[h.hs] >= 90000)).sort((p, q) => p.i - q.i); if (!A.length) return; A.forEach((x) => L.push({ ...x, h })); z = KUSE_MIWAKE.sen(L.map((x) => x.hit), mae); if (z.to === 'ある') mae = true; });
    L.reverse(); return { ...k, L, n: z.n, m: z.k, to: z.to }; });
}
async function kzHajime() {
  const z = naoWaku(), k = z.querySelector('.zfk'); z.setAttribute('aria-label', '自分の癖'); z.querySelector('.zfmi').textContent = '自分の癖'; z.querySelector('.zfb').addEventListener('click', kzModoru, true); z.classList.add('on');
  let a = null; try { a = JSON.parse(localStorage.getItem(HALVES.KEY_ARCH) || 'null'); } catch (e) { /* 読めない時は、無い時と同じ */ }
  const H = (a && Array.isArray(a.halves) ? a.halves : []).filter((h) => h && h.rule === 'zan' && h.st === 'done' && Array.isArray(h.hands) && h.hands.length).sort((x, y) => (Date.parse(y.t) || 0) - (Date.parse(x.t) || 0)), mae = kzYomu(), N = {}, Q = H.filter((h) => { if (kzOnaji(mae[h.id], h)) { N[h.id] = mae[h.id]; return false; } return true; });
  if (Q.length) {
    const p = nel('div', 'zf0'), bun = nel('span', '', `${Q.length}半荘を、打ち直して数えています`), bar = nel('i', 'zfbar'), naka = nel('i', ''); bar.appendChild(naka); p.append(nel('b', '', '自分の打ち方を数えています'), bun, bar, nel('small', '', '数えるのはこの端末の中だけです。次からは、新しい半荘だけを数えます。')); k.replaceChildren(p); await sleep(30);
    let t = performance.now(); for (const [i, h] of Q.entries()) { N[h.id] = kzHalf(h); if (i % 10 === 9) kzNokosu(N); if (performance.now() - t > 60) { naka.style.width = `${100 * (i + 1) / Q.length}%`; await sleep(0); t = performance.now(); } }
    kzNokosu(N);
  }
  MIRU.kz = { H, M: kzMatome(H, N), dame: H.reduce((s, h) => s + N[h.id].dame, 0), kake: H.reduce((s, h) => s + N[h.id].kake, 0), mi: '' }; kzKami();
}
function kzModoru(e) { if (!MIRU.kz || !MIRU.kz.mi) return; e.preventDefault(); e.stopImmediatePropagation(); MIRU.kz.mi = ''; MIRU.kz.kon = null; kzKami(); }
const kzTen = (L) => { const t = nel('span', 'kzten'); t.setAttribute('aria-hidden', 'true'); L.slice().reverse().forEach((x) => t.append(nel('i', x.hit ? 'k' : ''))); return t; };
const KZ_FUDA = { ある: 'くせ', 直ってきた: '直ってきた', まだ決まらない: 'まだ決まらない', まだ少ない: 'まだ少ない' }, KZ_JUN = Object.keys(KZ_FUDA);
function kzKoto(x) {
  if (x.to === '直ってきた') { const n = x.L.slice(0, 12).filter((v) => v.hit).length; return n ? `ここ12局で、${n}局だけです。` : `ここ12局ずっと、${x.achi}ほうです。`; }
  if (x.to === 'まだ少ない') return '6局たまるまでは、何も言えません。';
  if (x.to === 'まだ決まらない') return 'たまたまかもしれません。もう少し打つと分かります。';
  const n = x.L.findIndex((v) => v.hit); return n > 1 ? `いちばん新しい${n}局は、続けて${x.achi}ほうです。` : `次にこの番が来たら、「${x.kou}」を試してみてください。`;
}
function kzKami() {
  rv = null; document.body.classList.remove('review'); closeSheet(); const z = naoWaku(), k = z.querySelector('.zfk'), D = MIRU.kz; z.classList.add('on'); k.scrollTop = 0; MIRU.ma = performance.now() + 350;
  const x = D.M.find((v) => v.id === D.mi); if (x) { kzBamen(k, x); jpMark(z); kzModotta(k); return; }
  const hd = nel('div', 'zfh'), h2 = nel('h2', '', 'よく出ている順'), l = nel('div', 'zfl'); h2.append(nel('small', '', `ザン・${D.H.length}半荘から${D.kake ? `（読めない${D.kake}局は飛ばしました）` : ''}`)); hd.append(h2); k.replaceChildren(hd, l);
  const R = D.M.filter((v) => v.m && KZ_FUDA[v.to]).sort((p, q) => KZ_JUN.indexOf(p.to) - KZ_JUN.indexOf(q.to) || q.m / q.n - p.m / p.n).slice(0, 3);   // 4つの癖の値段はほぼ同じなので、割合の高い順
  R.forEach((v) => { const b = nel('button', `zfr kzr z${KZ_JUN.indexOf(v.to)}`), p = nel('span', 'kzna'), s = nel('span', 'kzsu'); b.type = 'button'; p.append(nel('b', '', v.na), nel('small', '', kzKoto(v))); const c = nel('b', '', String(v.m)); s.append(nel('small', '', `${v.n}局のうち`), c, nel('small', '', '局')); b.append(nel('em', '', KZ_FUDA[v.to]), p, kzTen(v.L.slice(0, v.n)), s); b.addEventListener('click', () => { if (performance.now() < MIRU.ma) return; D.mi = v.id; kzKami(); }); l.append(b); });
  if (!R.length) { const p = nel('div', 'zf0'); p.append(nel('b', '', !D.H.length ? 'まだありません' : D.M.every((v) => v.to === 'まだ少ない') ? 'まだ少なくて、何も言えません' : 'いまのところ、癖と言える物はありません'), nel('span', '', D.H.length ? '下の4つを見ています。打つほど、はっきりします。' : 'ザンを1半荘打ち終えると、ここで数え始めます。')); l.append(p); }
  else l.append(nel('p', 'zfy', '丸は、その番があった局です（新しいほうから30局ぶん。右下がいちばん新しい）。塗った丸は、癖のほうを選んだ局。同じ局で何度あっても、1つです。'));
  // 並べなかった癖：0回の時だけ「出ていない」。1回以上なら、回数を添える
  const N = D.M.filter((v) => !R.includes(v)); if (D.H.length && N.length) l.append(nel('p', 'zfy', N.map((v) => `「${v.na}」は、${v.to === 'まだ少ない' ? (v.n ? `まだ少ない（${v.n}局のうち${v.m}回）` : 'まだその番がありません') : !v.m ? `出ていません（${v.n}局のうち0回）` : `${v.to === 'ある' ? 'くせ' : v.to === '出ていない' ? '目立ちません' : v.to}（${v.n}局のうち${v.m}回）`}。`).join('')));
  if (D.dame) l.append(nel('p', 'zfy', `${D.dame}局は、月待が新しくなって打ち直せないので、入れていません。`));
  if (D.kake) l.append(nel('p', 'zfy', `${D.kake}局は、記録が欠けていて読めないので、飛ばして数えました。`)); jpMark(z);
}
// 場面を見て戻った時：押した行を、同じ高さに出す
const kzTakasa = (k, e) => e.getBoundingClientRect().top - k.getBoundingClientRect().top;
function kzModotta(k) { const g = MIRU.kz.kon, e = g && [...k.querySelectorAll('.kzb')].find((b) => b.dataset.k === g.k); if (!e) return; e.classList.add('imamita'); e.querySelector('.zfd small').append(nel('i', '', 'いま見た')); k.scrollTop += kzTakasa(k, e) - Math.max(0, Math.min(g.y, k.clientHeight - e.offsetHeight)); e.focus({ preventScroll: true }); }
// 1つの癖：場面の一覧。癖のほうを選んだ局を先に、新しい順
function kzBamen(k, x) {
  const hd = nel('div', 'zfh'), l = nel('div', 'zfl'), go = nel('p', 'zfgo', `${x.n}局のうち`), c = nel('b', 'zfs', String(x.m)); c.append(nel('i', '', '局')); go.append(c); hd.append(nel('h2', '', x.na), go); k.replaceChildren(hd, l);
  const s = nel('div', 'zf0 kzs'); s.append(nel('b', '', x.tsugi), nel('span', '', x.ban)); l.append(s);
  if (((window.ZAN_KOUGI || {}).kumi || []).some((v) => v.kz === x.id)) {   // 「今日の一題」に、この癖の組がある時だけ
    const mo1 = nel('button', 'zfmio kzmo', 'この癖の一題を解く'); mo1.type = 'button'; mo1.addEventListener('click', () => { if (performance.now() < MIRU.ma) return; try { sessionStorage.setItem(MIRU_KEY, 'kuse'); } catch (e) { /* 覚えられない時は、受付に出る */ } location.href = `./?mondai=1&kuse=${x.id}`; }); l.append(mo1); }   // 「今日の一題」が、その癖の組から始まる。店へ戻ると、見直しの一覧
  [[1, x.kochi], [0, x.achi]].forEach(([hit, na]) => { const L = x.L.filter((v) => v.hit === hit); if (!L.length) return; l.append(nel('h3', '', `これまでに${na}局　${L.length}`)); let n = 0; const tasu = () => { L.slice(n, n + 8).forEach((v) => {
    const r = v.h.hands[v.i], b = nel('button', 'zfr zfmr kzb'), d = new Date(v.h.t), e = nel('span', 'zfd', ZAN_KYOKU[r.ky]), te = nel('span', 'zfte'), hi = nel('span', 'zfp kzhi', `${d.getMonth() + 1}/${d.getDate()}の半荘`); b.type = 'button'; b.dataset.k = `${v.h.id}.${v.i}`; e.append(nel('small', '', `${r.h ? `${r.h}本場・` : ''}${v.jun}巡目`));
    [['あなた', v.a], ['ミオ', v.b]].forEach(([who, m]) => { if (!(m >= 0)) return; const g = nel('span', 'zfhito'); g.append(nel('small', '', who)); if (v.kd === 1 && m < 3000) g.append(tileEl(m % 1000)); g.append(nel('b', '', describe(m, v.kd).replace('を切ってオープンリーチ', '切りオープン').replace('を切ってリーチ', '切りリーチ'))); te.append(g); });
    b.append(e, te, hi); if (v.id === 'ori' && v.hit && r.d === v.h.hs) setTimeout(() => { if (b.isConnected && $('zf').classList.contains('on') && kzOya(v)) { hi.append(nel('small', 'kzoya', '親で、降りた後に押し返せた番')); jpMark(b); } }, 0); b.addEventListener('click', () => { if (performance.now() < MIRU.ma) return; MIRU.kz.kon = { k: b.dataset.k, y: kzTakasa(k, b) }; $('zf').classList.remove('on'); MIRU.half = v.h; MIRU.id = v.h.id; zanEnd = v.h; if (window.KAOB) KAOB.suwaru(v.h); miruHiraku(v.i, v.K); }); if (mo.parentNode) l.insertBefore(b, mo); else l.append(b); }); n += 8; if (n >= L.length) mo.remove(); else { mo.textContent = `もっと見る（あと${L.length - n}局）`; if (!mo.parentNode) l.append(mo); } };
    const mo = nel('button', 'zfm'); mo.type = 'button'; mo.addEventListener('click', tasu); tasu(); const g = MIRU.kz.kon, at = g ? L.findIndex((v) => `${v.h.id}.${v.i}` === g.k) : -1; while (n <= at) tasu(); });
}
