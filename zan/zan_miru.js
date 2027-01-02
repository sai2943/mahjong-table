'use strict';
// ザンの「局を見直す」：打ち終えた半荘の1局を、対局の画面で1手ずつ見る。zan/?miru=<半荘の印>.<何局目> で開いた時だけ動く。
// 何局目の代わりに mio と書くと「ミオの見直し」：半荘ぶんの違う手を打ち比べ、損の大きい所を3つまで出す。
// 記録（tsuki.halves.v1）は読むだけ（ミオの見直しの答えは、別の場所 MNAO_KEY に残す）。打ちかけの半荘・成績には触らず、対局も始めない
const MIRU = (() => { const m = ZANMODE && /[?&]miru=([\w-]+)\.(\d+|mio|kuse)(&|$)/.exec(location.search), t = /[?&]te=(\d+)(&|$)/.exec(location.search); return m ? { id: m[1], i: +m[2] || 0, te: t ? +t[1] : undefined, mio: m[2] === 'mio', kuse: m[2] === 'kuse', ichi: /[?&]hito=2(&|$)/.test(location.search), half: null, fuda: 0 } : null; })();
const MIRU_KEY = 'tsuki.furi.modori';   // 受付へ戻った時に、見ていた半荘の帳面を開く（この窓の間だけ）
const miruOnaji = (e) => e === ENGINE_VER || e === 'c14r' || e === 'c14u';   // 打ち方が同じ版（局をそのまま打ち直せる）。c14w は打ち比べの値だけが替わったので、前の答えは MNAO.KEI で見分けて数え直す
const MIRU_FURU = '月待が新しくなる前の局です。ごくまれに、途中の捨て牌が実際と違う事があります。';
if (MIRU) { window.PSET_ONLY = true; document.documentElement.classList.add('miru'); zanBoot = miruBoot; zanMenu = miruModoru; }
// 店へ戻った時に着く画面の見出し（web/zanfuri.js の modori と同じ分け方）。「印だけ」の一覧から開いた時と、半荘の記録が無い時は、半荘の一覧に着く
function miruTsuku() {
  if (MIRU.ichi) return ICHIDA.zenbu().length ? '‹ 一打の控え' : '‹ 見直す半荘';
  let d = false; try { d = sessionStorage.getItem('tsuki.furi.shirushi') === '1'; } catch (e) { /* 覚えられない時は、半荘の局の一覧へ戻る */ }
  return MIRU.kuse || d || !miruNokoru() ? '‹ 見直す半荘' : '‹ 見直す局';
}
// 店の一覧に、この半荘が残るか。途中でやめた半荘は、印がある間だけ並ぶ（web/zanfuri.js の minaoshi）ので、ここで印を外すと残らない
function miruNokoru() {
  if (!MIRU.half || MIRU.half.st === 'done') return !!MIRU.half;
  const h = miruHalf(); return !!h && !!window.SRS && SRS.hon(h.id).some((q) => q.i <= h.hands.length || q.y);
}
// 印を付け外しした後に、右上と結果の紙の戻る釦の字を合わせる（「結果」「自分の癖」などは、そのまま）
function miruNaosu() { [$('menubtn'), ...document.querySelectorAll('.zg [data-id="owaru"], .zg [data-id="lobby"]')].forEach((e) => { const t = e ? e.textContent.replace(/\u200b/g, '') : ''; if (/^‹ 見直す(局|半荘)$/.test(t) && t !== miruTsuku()) setText(e, miruTsuku()); }); }
// 右上と結果の画面の、戻る釦の字。miruModoru の行き先と同じ
const miruJi = () => (MIRU.ichi ? miruTsuku() : MIRU.kuse ? '‹ 自分の癖' : MIRU.mio ? '‹ ミオの見直し' : miruTsuku()), miruOwa = () => /[?&]owa=[12](&|$)/.test(location.search);
function miruModoru() { $('flash').classList.remove('on'); if (window.HITO1 && HITO1.modoru()) return; if (MIRU.mio && MIRU.kotae && document.body.classList.contains('review')) { naoKami(); return; } if (MIRU.kz && document.body.classList.contains('review')) { kzKami(); return; } miruKaeru(); }
function miruKaeru() { naoTomeru();
  const o = /[?&]owa=([12])(&|$)/.exec(location.search);   // 半荘が終わった画面から来た時は、そこへ戻る
  if (o && zanEnd && !document.getElementById('zanfail')) { zanLast = o[1] === '2'; zanBegin = () => { location.href = location.pathname; }; rv = null; document.body.classList.remove('review'); if ($('zf')) $('zf').classList.remove('on'); zanShowEnd(); const z = document.querySelector('.zg.han'); if (z && window.ZYAMA) ZYAMA.osu(z); return; }   // 動きは見た後なので、初めから出し切る
  try { sessionStorage.setItem(MIRU_KEY, MIRU.kuse ? 'kuse' : MIRU.ichi ? 'ichida' : MIRU.id); } catch (e) { /* 覚えられない時は、受付に出る */ } miruGyo(); location.href = ZAN_HOME; }
// 形の崩れた記録をそろえる。見直しの入口は、どれもここを通す（写しを直すだけで、端末の記録には書かない）。局でない物は空の局、並びでない所は空の並びにする。選んだ手の並びが無い局には、欠けの印（kake）を付ける（並びは有って中が空の局は、そのまま打ち直して照らす）。空の局は miruYoi で外れ、ミオの選択だけが崩れた局は「選択の記録が無い局」として開ける
const miruSeiri = (r) => { if (r && Array.isArray(r.hands)) r.hands = r.hands.map((x) => { const y = x && typeof x === 'object' && !Array.isArray(x) ? Object.assign({}, x) : {}; ['decs', 'sugs', 'seed', 'pts', 'pol', 'delta', 'chip'].forEach((k) => { if (!Array.isArray(y[k])) { if (k === 'decs') y.kake = 1; y[k] = []; } }); return y; }); return r; };
// 一覧へ戻った時に、最後に見ていた局の行を見せる（web/zanfuri.js の GYO）
function miruGyo() { if (MIRU.mio || MIRU.kuse || MIRU.ichi) return; try { const g = JSON.parse(sessionStorage.getItem('tsuki.furi.gyo') || 'null'); if (g && g.k) { g.k.i = MIRU.i; sessionStorage.setItem('tsuki.furi.gyo', JSON.stringify(g)); } } catch (e) { /* 覚えられない時は、開いた局の行へ戻る */ } }
function miruHalf() {
  let a = null; try { a = JSON.parse(localStorage.getItem(window.HALVES.KEY_ARCH || 'tsuki.halves.v1') || 'null'); } catch (e) { return null; }
  const r = a && Array.isArray(a.halves) && a.halves.find((x) => x && x.id === MIRU.id && x.rule === 'zan' && Array.isArray(x.hands) && [0, 1, 2].includes(x.hs)), q = window.SRS && !MIRU.mio && SRS.toru(MIRU.id, MIRU.i), y = q && SRS.yoiY(q.y) ? q.y : null;
  // 途中でやめた局：半荘の記録には無いので、印に添えた物から作る（mada＝まだ終わっていない局。増減が無い）
  if (y && (!r || r.hands.length === MIRU.i || (r.hands[MIRU.i] && /[?&]y=1(&|$)/.test(location.search)))) {   // y=1：同じ番号に打ち終えた局もある時（別の端末と合わせた時）、やめた方を見る
    const H = r || { id: MIRU.id, rule: 'zan', st: 'void', t: y.t, hs: y.hs, kiya: y.kiya, pol: y.pol, hito: y.hito, hands: [] }; H.hands[MIRU.i] = Object.assign({}, y.x, { mada: 1 }); return miruSeiri(H); }
  return r && r.hands.length ? miruSeiri(r) : null;
}
// 開けない時：理由と、戻る釦だけ
function miruDame(why) {
  const b = el('div', 'zanfail'), row = el('div', 'zfb'), go = el('button', '', miruTsuku()); b.id = 'zanfail'; b.setAttribute('role', 'alertdialog'); go.type = 'button'; go.addEventListener('click', miruKaeru); row.append(go);
  b.append(el('b', '', MIRU.ichi || (window.HITO1 && HITO1.chigai()) ? 'この局面は開けません' : 'この局は開けませんでした'), el('p', '', why), row); document.body.appendChild(b);
}
function miruBoot() {
  REC_OFF = true; LOADED = true; GAME_READY = true;
  Object.assign(G, { sid: 'miru', handNo: 1, human: 0, hint: false, oadv: false, decl: false, speed: 0, pol: [150, 150, 150], inHand: false, hold: -1 });
  const h = MIRU.half = miruHalf();
  ZH = { live: () => (h ? { half: h, cur: {} } : null), halves: () => [], askYame: () => false, readOk: () => true, stats: () => ({ n: 0, quit: 0, ranks: [0, 0, 0], rank: null }) };
  decide = () => {}; loadPast = miruLoad; restoreLive = () => {}; reviewClose = miruModoru; rvMeasures = () => false; evRun = () => {};
  const mae = drawReview; drawReview = () => { mae(); miruSoeru(); if (SRT) SRT.miru(); };
  if (h && window.KAOB) KAOB.suwaru(h);   // その半荘に座っていた二人の名前と顔
  setText($('menubtn'), miruJi());
  if (!MIRU.kuse && (!h || (!MIRU.mio && MIRU.i >= h.hands.length))) { miruDame('この端末に、その半荘の記録がありません。'); return; }
  zanEnd = h;
  const t0 = performance.now(), go = () => { if (typeof evKeep === 'function' && (window.HITO1 || document.readyState !== 'loading')) { if (window.HITO1 && HITO1.shitaku()) setText($('menubtn'), '‹ 結果'); if (window.HITO1 && HITO1.chigai()) miruDame(HITO1.chigai()); else if (MIRU.kuse) kzHajime(); else if (MIRU.mio) naoHajime(); else miruHiraku(MIRU.i, MIRU.te); } else if (performance.now() - t0 > 15000) miruDame('画面の部品を読めませんでした。通信を確かめて、もう一度開いてください。'); else setTimeout(go, 30); };
  go();   // 見直しの部品（kaisetsu.js）は app.js の後に読まれる
}
// 持ち点と局を渡してから配る。渡さないと、相手が東1局のつもりで打って、記録と違う局になる
function miruLoad(r) {
  pastLoaded = true; PAST_REC = r; for (let i = 0; i < 3; i++) if (!ex.api_set_policy(i, r.pol[i])) throw new Error('相手の支度が整わない');
  heroPolNow = r.pol[r.hs]; ex.api_set_open3_compat(0); ex.api_set_manual_north((r.mn | 0) & 3);
  if (!ex.api_set_table(r.pts[0], r.pts[1], r.pts[2], r.ky)) throw new Error('持ち点を渡せない');
  ex.api_hand_start(r.seed[0] >>> 0, r.seed[1] >>> 0, r.d, r.h, r.k, r.hs);
}
const MIRU_KAKE = 'この局は、記録が欠けていて読めません。';
// 打ち直した結果が記録と合わない時の言い方。同じ版の局なら、月待が新しくなったせいではない
const miruZure = (x, na) => (x && x.e === ENGINE_VER ? `記録の点や祝儀と、打ち直した結果が合わないので、${na}は確かめられませんでした。記録は、そのまま残っています。` : '');
// 打ち直すのに要る物がそろった局か（保存が途中で壊れた局は、そこだけ飛ばす）
const miruL = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(Number.isInteger);
const miruYoi = (x) => !!x && !x.kake && miruL(x.seed, 2) && miruL(x.decs) && [x.pts, x.pol, x.delta, x.chip].every((a) => miruL(a, 3)) && [x.ky, x.d, x.h, x.k].every((v) => Number.isInteger(v) && v >= 0) && x.ky < 6 && x.d < 3;   // ミオの選択（sugs）が欠けていても、打ち直して見る事はできる
const kzYoi = (x) => miruYoi(x) && miruL(x.sugs, x.decs.length);
function miruHiraku(i, K0) {
  try { miruHiraku0(i, K0); } catch (e) { console.error(e); closeSheet(); miruMatsu(0); if (!document.getElementById('zanfail')) miruDame('この局を開けませんでした。記録は、そのまま残っています。'); }   // 途中で止まっても、戻る釦の無い画面を残さない。記録のせいとは限らないので、欠けているとは言わない
}
function miruHiraku0(i, K0) {
  const fu = () => { if (MIRU.ichi && i === MIRU.i) ICHIDA.kekka(MIRU.id, i, K0, { f: 1 }, ICHIDA.kagi(MIRU.half, i, K0)); };   // 開けなかった事は、控えの一覧にも出す
  if (!MIRU.half.hands[i] || (!MIRU.half.hands[i].mada && !miruYoi(MIRU.half.hands[i]))) { closeSheet(); fu(); miruDame(`${MIRU_KAKE}${MIRU.half.hands.some((x, j) => j !== i && miruYoi(x)) ? 'ほかの局は、一覧から開けます。' : ''}`); return; }
  const h = MIRU.half, x = h.hands[i], n = x.decs.length, r = Object.assign({}, x, { hs: h.hs, t: h.t, n: i + 1, sid: h.id, kd: [], tv: [] });
  MIRU.i = i; closeSheet(); rv = null; document.body.classList.remove('review');
  zanCond = { ky: x.ky, d: x.d, h: x.h, k: x.k, pts: x.pts.slice() };
  Object.assign(G, { human: h.hs, handNo: i + 1, dealer: x.d, honba: x.h, kyotaku: x.k, seed: x.seed.slice(), decs: x.decs.slice(), sugs: (x.sugs || []).slice(), turns: x.decs.map(() => 1), adv: x.decs.map(() => 0), handMn: x.mn, handPol: x.pol.slice() });
  curStart = { d: x.d, h: x.h, k: x.k, pol: x.pol.slice(), mn: x.mn };
  const ok = miruYomu(r);
  G.kinds = r.kd.slice(); S = readState();
  if (!ok) { fu(); miruDame(miruZure(x, 'この局') || '月待が新しくなったので、この局の続きが記録と合わなくなりました。成績は、そのまま残っています。'); return; }
  MIRU.r = r; miruMatsu(350);
  if (x.mada) { miruMada(r, K0); return; }
  openReview('past', r, true); if (rv && !miruOnaji(x.e) && !MIRU.furu) { MIRU.furu = 1; flash(MIRU_FURU, 6000); }   // 説明の枠では下に隠れる事があるので、最初の1回だけ見える所へ
  if (rv) reviewShow(miruTe(K0)); else { miruMatsu(0); miruKekka(); }   // 選ぶ場面が1つも無い局は、結果だけ（続けて押した時の守りは、結果の紙の側にある）
}
// 途中でやめた局。最後の「まだ選んでいない場面」も見せる（印は、そこに付いている事が多い）
function miruMada(r, K0) {
  const n = r.decs.length; rv = { src: 'past', rec: r, decs: r.decs.slice(), sugs: r.sugs.slice(), kinds: r.kd.slice(), hs: r.hs, label: '', diff: new Set(realDiffRec(r)), all: true, ev: {}, pos: 0, seed: 0 };
  rv.list = rv.kinds.map((k, i) => (k >= 1 && k <= 4 ? i : -1)).filter((i) => i >= 0 && i <= n); $('menu').classList.remove('on'); document.body.classList.add('review'); loadPast(r); rv.fact = handFact(); reviewShow(miruTe(K0));
  if (!miruOnaji(r.e) && !MIRU.furu) { MIRU.furu = 1; flash(MIRU_FURU, 6000); }
}
// 手 K0 の場面（その手が選ぶ場面でなければ、すぐ前の場面）。無ければ局の頭
const miruTe = (K0) => { let p = 0; if (K0 !== undefined) rv.list.forEach((K, j) => { if (K <= K0) p = j; }); return p; };
// 打ち直して、記録と同じ結果になるかを確かめ、1手ずつの種類（打牌・ポン…）と、切る順番だけの違いを書き込む
// 打ち直して、終わりが記録と合うかだけを見る。合わない・読めない時は null
// ミオの選択の記録が無い手は、r.sugs を undefined にして r.nai に並べる。打ちかけから戻した時に -1 で埋めた所も同じ。北を手に残した番の -1（decide の kept と同じ条件）だけは、もともと比べない番なので残す
function miruAu(r) {
  if (!r.mada && !miruYoi(r)) return null;
  const n = r.decs.length, g = Array.isArray(r.sugs) ? r.sugs : [];
  try {
    miruLoad(r); if (n) putDecs(r.decs); if (ex.api_set_ndecs(n) < 0) return null;
    const s = readState(), c = zanX(); if (!(r.mada ? s.status >= 1 && s.status <= 4 && s.decpos === n && (r.bm === undefined || r.e !== ENGINE_VER || r.bm === zanBamen(s)) : s.status === 0 && s.decpos === n && [0, 1, 2].every((q) => s.delta[q] === r.delta[q] && c[12 + q] === r.chip[q]))) return null;
    const kita = (K) => { ex.api_set_ndecs(K); const z = readState(); return z.status === 1 && !z.pafter && z.sugPull >= 0 && r.decs[K] < 7000; };
    r.nai = []; r.sugs = r.decs.map((a, K) => { if (Number.isInteger(g[K]) && (g[K] >= 0 || tezCode(a) || kita(K))) return g[K]; if (!tezCode(a)) r.nai.push(K); return undefined; }); ex.api_set_ndecs(n); return s;
  } catch (e) { console.error(e); return null; }   // 点や局の番号が範囲の外の時も、ここで断る（投げると、ほかの局まで開けなくなる）
}
function miruYomu(r) {
  const n = r.decs ? r.decs.length : 0, s = miruAu(r); if (!s) return false;
  try { r.kd = []; for (let K = 0; K < n; K++) { ex.api_set_ndecs(K); r.kd.push(readState().status); } if (r.mada) r.kd.push(s.status); ex.api_set_ndecs(n); r.tv = trivialOf(diffIdx(r.decs, r.sugs, r.kd), r.decs, r.sugs, r.kd, s.dora); } catch (e) { console.error(e); return false; }
  return true;
}
const miruNa = () => { const x = MIRU.half.hands[MIRU.i]; return ZAN_KYOKU[x.ky] + (x.h ? ` ${x.h}本場` : ''); };
// 開いた直後の押し間違いを防ぐ間。その間は、行と「結果」が薄い（zan_gamen.css の miruma）。濃くなる時と、押せるようになる時は同じ
function miruMatsu(ms) { clearTimeout(MIRU.mt); MIRU.ma = ms > 0; document.body.classList.toggle('miruma', MIRU.ma); if (MIRU.ma) MIRU.mt = setTimeout(() => miruMatsu(0), ms); }
// 局の終わり：対局と同じ結果の紙
function miruKekka() {
  const h = MIRU.half, r = MIRU.r; if (MIRU.ma) return;
  putDecs(r.decs); ex.api_set_ndecs(r.decs.length); S = readState();
  const v = zanKyoku(S, zanX(), zanCond, zanNames(), h.kiya), act = [], ji = () => (window.HITO1 && /[?&]hito=1(&|$)/.test(location.search) ? '‹ 結果' : miruJi());   // 戻る先は、1枚目で印を外すと替わる事がある。紙を作るたびに見る
  if (MIRU.i < h.hands.length - 1) act.push({ id: 'tsugi', text: '次の局', go: () => miruHiraku(MIRU.i + 1) }); else act.push({ id: 'owaru', get text() { return ji(); }, go: miruModoru });
  if (rv) act.push({ id: 'taku', text: '最後の場面へ', go: () => { closeSheet(); miruMatsu(350); reviewShow(rv.list.length - 1); } });
  if (act[0].id === 'tsugi') act.push({ id: 'lobby', get text() { return ji(); }, go: miruModoru });
  if (typeof SRT !== 'undefined' && SRT) act.push(SRT.act(h.id, MIRU.i, miruNa()));
  window.__zanKyoku = v; const box = zanSheet('zkyoku'); if (typeof window.zanResult === 'function') window.zanResult(box, v, act);
}
// 見直しの画面に足す物：何局目か、ミオと違うかどうか、次の違う手、局の終わり
function miruSoeru() {
  if (!rv || rv.rec !== MIRU.r) return;
  const K = rv.list[rv.pos], a = rv.decs[K], b = rv.sugs[K], ev = $('info').querySelector('.rvev'), ask = $('info').querySelector('.ask'), chigau = rv.diff.has(K);
  if (ask) ask.prepend(jpSpan(`${miruNa()}・`));
  if (ev && b >= 0 && !tezCode(a) && !sameChoice(a, b, rv.kinds[K] || 1)) { ev.replaceChildren(rvWords(chigau ? '' : 'ミオとは、切る順番だけの違いです')); ev.classList.toggle('chigau', chigau); }
  const z = MIRU.kotae && MIRU.kotae.L.find((q) => q.i === MIRU.i && q.K === K); if (z && ev) { ev.replaceChildren(rvWords(naoSon(z))); ev.classList.add('maisu'); }
  const hk = window.HITO1 && HITO1.kotoba(MIRU.i, K); if (hk && ev) { ev.replaceChildren(rvWords(hk)); ev.classList.add('maisu'); }
  if (ev && a === undefined) ev.replaceChildren(rvWords('ここで、半荘をやめました。まだ選んでいない場面です'));
  if (ev && !ev.textContent) ev.remove();   // 手が違うのは、下の2人の手で分かる
  if (ev && !miruOnaji(rv.rec.e)) $('info').append(el('p', 'mirufuru', MIRU_FURU));
  if (chigau) miruKyoFuda(K, a, b);
  if ((z || (MIRU.mio && a !== undefined)) && ev && window.HANASHI && miruOnaji(rv.rec.e)) HANASHI.fuda(K);
  const all = [...document.querySelectorAll('#actl button, #actr button, #bandL .bl1 button')], na = (t) => all.find((x) => x.textContent === t), q = na('質問する') || na('質問済み'), o = na('おわる'), t = all.find((x) => /^(次 )?▶$/.test(x.textContent));
  if (q) q.remove(); if (o) { if (isLand()) o.remove(); else setText(o, miruJi()); }   // 横の画面では、右上の「一覧へ」がいつも見えている
  if (t && rv.pos >= rv.list.length - 1 && !rv.rec.mada) { const k = btn('結果', 'call', miruKekka); k.classList.add('mirukekka'); if (t.classList.contains('rvarrow')) k.classList.add('rvarrow'); t.replaceWith(k); }
  const p = rv.list.findIndex((z, j) => j > rv.pos && rv.diff.has(z)); if (p > 0 && t) { const k = btn('違う手へ', 'call', () => reviewShow(p)); k.classList.add('mirutobi'); (t.parentNode || $('actl')).appendChild(k); }
}

// ---- ミオの見直し ----
// 1回目：違う手を全部、少ない回数で比べて候補を絞る。2回目：残った3つを新しい種で4,000回。言い切れた物だけを出す（同じ回数の値で選んで同じ値を出すと、たまたま大きく見えた物を拾う）
const MNAO_KEY = 'tsuki.minaosi.zan.v1', MNAO = { N: [200, 600], NOKOSU: 10, HON: 4000, KUCHI: .3, KIRI: 50, KEI: 4, SHIBORI: 23, JIBUN: 150, ban: 0, W: [] };   // KEI＝計算の印（枚数の出し方を替えたら1つ上げる）。SHIBORI・JIBUN＝後の番の自分を打たせる番号（絞る間・仕上げ）。見直しと「ミオからの一打」の両方がここを見る。印の違う前の答えは使わず、その半荘を開いた時に見直し直す。仕上げの150番の根拠は bot-verify/zan-tsumiage-1229/43_jibun150-kekka.md
const MNAO_SRC = `let ex=null;const I=(p,n)=>Array.from(new Int32Array(ex.memory.buffer,p,n));onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){ex=(await WebAssembly.instantiate(await WebAssembly.compile(m.bytes),{})).exports;ex.__wasm_call_ctors();ex.api_init();ex.api_set_rule(3);
new Uint8Array(ex.memory.buffer,ex.api_gp_buf(),m.goal.length).set(m.goal);if(ex.api_gp_open(m.goal.length)!==1)throw new Error('goal');new Uint8Array(ex.memory.buffer,ex.api_nedan_buf(),m.nedan.length).set(m.nedan);if(ex.api_nedan_open(m.nedan.length)!==1)throw new Error('nedan');postMessage({ok:1});}
else{const x=m.x;for(let i=0;i<3;i++)if(!ex.api_set_policy(i,x.pol[i]))throw new Error('pol');ex.api_set_open3_compat(0);ex.api_set_manual_north(x.mn);if(!ex.api_set_table(x.pts[0],x.pts[1],x.pts[2],x.ky))throw new Error('table');
ex.api_hand_start(x.seed[0],x.seed[1],x.d,x.h,x.k,x.hs);new Int32Array(ex.memory.buffer,ex.api_decs(),x.decs.length).set(x.decs);if(ex.api_set_ndecs(x.decs.length)<0)throw new Error('decs');ex.api_set_evpol(26);if(!ex.api_set_policy(x.hs,m.p))throw new Error('pol');
const o=I(ex.api_evcmp(m.K,x.decs[m.K],x.sugs[m.K],m.n,m.seed),6),d=I(ex.api_evdet(),52);postMessage({ok:1,n:o[0],sd:o[3]/50,sq:o[4]/2500,dr:d[26]-d[50],jun:I(ex.api_evjun(),12),sc:I(ex.api_evscene(),7),det:[...d.slice(4,14),...d.slice(28,38)]});}
}catch(err){postMessage({ok:0,err:String(err&&err.message||err)});}};`;
// 済んだ組の控え：途中で戻っても、数え終えた50回ずつを、もう一度数えない。使い回すのは、版・計算の印・局・手・二つの選択・打たせる番号・回数・種が全部同じ組だけ（種は段ごとに違うので、絞る段の物が仕上げに混じる事は無い）
// 足す順番と、差を見る時点は替えない。覚えているのは1つの半荘ぶん、この窓の間だけ
const NKURA_KEY = 'tsuki.minaosi.kumi', NKURA = { o: null, kae: false,
  hon(id) { const e = `${ENGINE_VER}.${MNAO.KEI}.${id}`; if (!this.o) { try { this.o = JSON.parse(sessionStorage.getItem(NKURA_KEY) || 'null'); } catch (err) { this.o = null; } } if (!this.o || this.o.e !== e || !this.o.R) this.o = { e, R: {} }; return this.o.R; },
  nokosu() { if (!this.kae || !this.o) return; this.kae = false; try { sessionStorage.setItem(NKURA_KEY, JSON.stringify(this.o)); } catch (err) { /* 残せない時は、数え直すだけ */ } },
  suteru() { this.o = null; this.kae = false; try { sessionStorage.removeItem(NKURA_KEY); } catch (err) { /* 次の半荘では印が違うので使わない */ } } };
async function naoTanomu(w, id, m) {
  const R = NKURA.hon(id), x = m.x, k = [x.seed, ICHIDA.yubi(JSON.stringify([x.hs, x.pol, x.mn | 0, x.pts, x.ky, x.d, x.h, x.k, x.decs])), m.K, x.decs[m.K], x.sugs[m.K], m.p, m.n, m.seed].join('.'); if (R[k]) return R[k];
  const { n, sd, sq, dr, jun, sc, det } = await w.tanomu(m); R[k] = { n, sd, sq, dr, jun: Array.from(jun), sc: Array.from(sc), det }; NKURA.kae = true; return R[k];
}
document.addEventListener('visibilitychange', () => { if (document.hidden) NKURA.nokosu(); }); addEventListener('pagehide', () => NKURA.nokosu());
function naoTomeru() { MNAO.ban++; MNAO.W.forEach((w) => w.terminate()); MNAO.W = []; NKURA.nokosu(); }
function naoYomu() { try { const a = JSON.parse(localStorage.getItem(MNAO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function naoNokosu(k) { try { localStorage.setItem(MNAO_KEY, JSON.stringify([k].concat(naoYomu().filter((x) => x && x.id !== k.id)).slice(0, 30))); } catch (e) { /* 残せなくても、今は見られる */ } }
const naoTasu = (a, o) => { a.n += o.n; a.sd += o.sd; a.sq += o.sq; a.dr += o.dr; a.c++; a.sc = o.sc; o.jun.forEach((v, i) => { a.jun[i] += v; }); if (o.det) { a.D = a.D || new Array(20).fill(0); a.Dn = (a.Dn || 0) + o.n; o.det.forEach((v, i) => { a.D[i] += v; }); } return a; };
const naoD = (a) => (a.D && a.Dn === a.n ? a.D : null);   // アガリと放銃の割合の内わけ。前の版の控えが混じって足りない時は、出さない
const naoZero = () => ({ n: 0, sd: 0, sq: 0, dr: 0, c: 0, jun: new Array(12).fill(0), sc: null });
// 言い切る幅（枚）：手を配り直して比べる作りと、値打ちの表のずれの分。ふつうは0.2枚。リーチを受けた聴牌は、押す得が小さめに出るので0.25枚。南3局はどちらも0.05枚広い
// oi＝「追いかけリーチは損」と言う側だけは0.4枚。配り直しでは、追いかけた手が本当より0.28±0.11枚小さく出るので、ずれの大きい側まで見ておく。追いかけなかった手を損と言う側は、もともと小さめに出るので広げない
const naoYuka = (ky, ten, oi) => (oi ? .4 : ten ? .25 : .2) + (ky === 5 ? .05 : 0), naoOi = (kd, c) => kd === 1 && c >= 1000 && c < 3000;
// 言い切る線：運の揺れの3.5倍を引いても、言い切る幅＋親が続く割合の差の分より大きい。sc＝[, 局, リーチしている人数, , , 2つの手の後の向聴]
function naoLine(a, bai = 1, oi = false) { if (a.n < 2) return null; const m = a.sd / a.n, se = Math.sqrt(Math.max(0, a.sq / a.n - m * m) / (a.n - 1)); return { m, se, say: Math.abs(m) - se * bai * evT(EV_Z, a.c) >= naoYuka(a.sc[1], a.sc[2] > 0 && Math.min(a.sc[5], a.sc[6]) === 0, oi && m < 0 && a.sc[2] > 0) + .2 * Math.abs(a.dr / a.n) }; }
// 裏の計算機へ渡す1回分。q＝{ x：その局の記録, K：何手目 }、no＝半荘の中で何番目の違う手か、c＝何回目の区切りか、ne＝段ごとの種のずれ（3e6＝仕上げ）
const naoMon = (q, no, c, ne) => ({ t: 'ev', x: { pol: q.x.pol, mn: q.x.mn, pts: q.x.pts, ky: q.x.ky, seed: q.x.seed, d: q.x.d, h: q.x.h, k: q.x.k, hs: q.x.hs, decs: q.x.decs, sugs: q.x.sugs }, K: q.K, n: MNAO.KIRI, p: ne === 3e6 ? MNAO.JIBUN : MNAO.SHIBORI, seed: (evSeed(q.x.seed) + ne + no * 7919 + c * 104729) >>> 0 });
const naoHaba = (z) => `${Math.max(.1, -z.m - 2 * z.se).toFixed(1)}〜${(-z.m + 2 * z.se).toFixed(1)}枚`;
// 枚数は、どれも「およそ」。ポンの選択は、相手の打ち方で大きくぶれるので、幅でなく0.5枚きざみで書く
const naoMai = (z) => (z.kd === 2 ? `およそ${Math.max(.5, Math.round(-2 * z.m) / 2)}枚` : `およそ${naoHaba(z)}`);
const naoSon = (z) => `${naoMai(z)}の損です`;
function naoWorker() {
  const url = URL.createObjectURL(new Blob([MNAO_SRC], { type: 'text/javascript' })), w = new Worker(url); URL.revokeObjectURL(url); MNAO.W.push(w);
  w.tanomu = (m) => new Promise((ok, ng) => { w.onmessage = (e) => (e.data.ok ? ok(e.data) : ng(new Error(e.data.err))); w.onerror = (e) => { e.preventDefault(); ng(new Error(e.message || 'worker')); }; w.postMessage(m); }); return w;
}
const nel = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t !== undefined) e.textContent = t; return e; };   // el() は文を折り返しの札に分けるので、帳面では使わない
function naoWaku() {
  let z = $('zf'); if (z && !z.dataset.saki) return z; if (z) z.remove();   // data-saki＝部品がそろう前に index.html が出した帳面
  z = nel('div', ''); z.id = 'zf'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'ミオの見直し'); const o = nel('div', 'zfo'), b = nel('button', 'zfb', miruOwa() ? '‹ 結果' : miruTsuku()), t = nel('b', 'zfmi', 'ミオの見直し'); b.type = 'button'; b.addEventListener('click', miruKaeru); o.append(b, t); const kami = nel('div', 'zfk'), shita = nel('div', 'zftsu', '続きは下へ'), tsu = () => z.classList.toggle('tsu', kami.scrollHeight - kami.clientHeight - kami.scrollTop > 16); shita.setAttribute('aria-hidden', 'true'); z.append(o, kami, shita);
  kami.addEventListener('scroll', tsu, { passive: true }); addEventListener('resize', tsu); new MutationObserver(tsu).observe(kami, { childList: true, subtree: true });   // 紙が画面より長い時の手がかり。受付の見直しと同じ形（web/zanfuri.css）
  document.body.appendChild(z); return z;
}
// 中身の印には、点と祝儀も入れる。合わない局を外して比べた答えは、外した局（nu）まで同じ時だけ使う（局の数だけでは、外れた局が入れ替わっても分からない）。点の印の無い前の答えは、前も今も外した局が無い時だけ使う
// 半荘の中身の印。同じ名前で中身の違う半荘（端末を移した後など）に、前の答えを当てないため。印の無い前の答えも、見直し直す
const naoShirushi = (h, mae) => ICHIDA.yubi(JSON.stringify([h.hs, h.hands.map((x) => x && [x.pol, x.mn | 0, x.ky, x.d, x.h, x.k, x.pts, x.seed, x.decs, x.sugs].concat(mae ? [] : [x.delta, x.chip]))]));   // mae＝前の版の作り方
const naoNuki = (Y) => Y.map((y, i) => (y ? -1 : i)).filter((i) => i >= 0);
const naoTsukaeru = (T, h, Y) => (Array.isArray(T.nu) ? T.ka === naoShirushi(h) && T.nu.join() === naoNuki(Y).join() : T.ka === naoShirushi(h, 1) && T.awa === 0 && Y.every(Boolean));
// 半荘の全部の局を打ち直す。打ち直せない局は null（その局だけを外す）。ミオの選択の記録が無い手（nai）は違う手に入らないので、比べる手が0でも「無かった」とは言えない
const naoYomi = (h) => h.hands.map((x) => { const y = Object.assign({}, x, { hs: h.hs }); return miruAu(y) ? y : null; });
const naoKake = () => MIRU.Y.reduce((s, y) => s + (y ? y.nai.length : 0), 0);
// 教本では曲げる番だった所の候補。1局に1つ、初めの番だけ。同じ局で、曲げなかった損をもう言っている時は入れない。見直しの時に仕上げと同じ回数で比べ、はっきりダマの方が良いと出た番を外した残りだけを、答え（kyo）に残す（枚数は言わない）
// kyo の無い前の答えは、比べていないので何も出さない
const naoDama = (x, K) => { const a = x.decs[K], b = (x.sugs || [])[K]; return a >= 0 && a < 1000 && b >= 1000 && b < 2000 && tileKind(a) === tileKind(b % 1000); };
function naoKyo(h, T) {
  const r0 = MIRU.r, L = []; if (!window.HANASHI) return L;
  h.hands.forEach((x, i) => {
    if (!miruYoi(x) || !miruOnaji(x.e) || !x.decs.some((c, K) => naoDama(x, K)) || T.L.some((q) => q.i === i && naoDama(x, q.K))) return;
    const y = Object.assign({}, x, { hs: h.hs }); if (!miruYomu(y)) return; MIRU.r = y;
    try { for (let K = 0; K < y.decs.length; K++) { if (!naoDama(y, K)) continue; ex.api_set_ndecs(K); S = readState(); if (HANASHI.mageru(K)) { L.push({ i, K, kd: 1, jun: S.players[h.hs].river.length + 1 }); break; } } } catch (e) { /* 足す行なので、読めない時は出さないだけ */ }
  });
  MIRU.r = r0; return L;
}
const naoDamaYoi = (r) => r.m >= .2 && r.m > 2 * r.se;   // はっきりダマの方が良い＝0.2枚以上で、揺れの2倍より大きい。この番では「私ならリーチ」と言わない
async function naoHajime() {
  const h = MIRU.half, z = naoWaku(), k = z.querySelector('.zfk'), Y = MIRU.Y = naoYomi(h), awa = Y.filter((y) => !y).length, kowa = h.hands.filter((x) => !miruYoi(x)).length, mae = naoYomu().find((x) => x && x.id === h.id && miruOnaji(x.e) && Array.isArray(x.L) && naoTsukaeru(x, h, Y) && x.L.concat(x.kyo || []).every((q) => q && Y[q.i])), furui = !!mae && mae.kei !== MNAO.KEI; z.classList.add('on');
  if (awa === h.hands.length) { miruDame(kowa && kowa < awa ? '記録が欠けている局と、打ち直した結果が記録と合わない局だけなので、この半荘は見直せませんでした。成績は、そのまま残っています。' : kowa ? 'この半荘は、記録が欠けていて見直せませんでした。成績は、そのまま残っています。' : miruZure(h.hands.find((x) => x.e === ENGINE_VER), 'この半荘') || '月待が新しくなったので、この半荘は打ち直せなくなりました。成績は、そのまま残っています。'); return; }
  if (mae && !furui) { MIRU.kotae = mae; naoKami(); return; }   // 前の答えを使うのは、いまの記録と点・祝儀が合い、打ち直せる時だけ
  const p = nel('div', 'zf0'), bun = nel('span', '', '記録を開いています'), bar = nel('i', 'zfbar'), naka = nel('i', ''); bar.appendChild(naka); p.append(nel('b', '', furui ? '枚数の出し方を直したので、もう一度見直しています' : 'ミオが見直しています'), bun, bar, nel('small', '', '1分から数分かかります。途中で戻っても、記録はそのままです。')); k.replaceChildren(p); jpMark(z);
  const ban = ++MNAO.ban, iki = () => ban === MNAO.ban; await sleep(30);
  try {
    if (!await zanNedan()) throw new Error('表'); const Q = [];
    Y.forEach((y, i) => { if (!y || !miruYomu(y)) return; diffIdx(y.decs, y.sugs, y.kd).filter((K) => !y.tv.includes(K) && y.decs[K] < 9998 && Number.isInteger(y.sugs[K])).forEach((K) => { ex.api_set_ndecs(K); Q.push({ i, K, x: y, kd: y.kd[K], jun: readState().players[h.hs].river.length + 1, a: naoZero(), b: naoZero() }); }); });
    if (typeof Worker !== 'function') throw new Error('worker'); const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)), W = await Promise.all(Array.from({ length: n }, async () => { const w = naoWorker(); await w.tanomu({ t: 'boot', bytes: engBytes, goal: zanGoalB, nedan: zanNdBytes }); return w; }));
    const KO = naoKyo(h, { L: [] }).map((k) => ({ k, q: Q.find((q) => q.i === k.i && q.K === k.K) })).filter((o) => o.q), kei = Q.length * MNAO.N[0] + Math.min(MNAO.NOKOSU, Q.length) * MNAO.N[1] + (3 + KO.length) * MNAO.HON; let zumi = 0; if (Q.length) { const t = `いま、${Q.length}手を打ち比べています`; if (furui) bun.textContent = t; else { p.firstChild.textContent = t; bun.textContent = 'あなたの手と私の手で、半荘の終わりまで打ってみます。'; } jpMark(z); }
    const mawasu = async (L, kai, key, ne) => { const S0 = []; for (let c = 0; c < kai / MNAO.KIRI; c++) L.forEach((q) => S0.push([q, c])); let at = 0; await Promise.all(W.map(async (w) => { while (iki() && at < S0.length) { const [q, c] = S0[at++], no = Q.indexOf(q); naoTasu(q[key], await naoTanomu(w, h.id, naoMon(q, no, c, ne))); zumi += MNAO.KIRI; naka.style.width = `${Math.min(99, 100 * zumi / kei)}%`; } })); };
    const mm = (q) => (q.a.n ? q.a.sd / q.a.n : 0), mukiari = (q) => q.a.n > 1 && q.a.sc && !q.a.sc[0];
    await mawasu(Q, MNAO.N[0], 'a', 1e6); if (!iki()) return; const N = Q.filter(mukiari).sort((p, q) => mm(p) - mm(q)).slice(0, MNAO.NOKOSU);
    await mawasu(N, MNAO.N[1], 'a', 2e6); if (!iki()) return; const C = N.filter((q) => mm(q) <= -MNAO.KUCHI).sort((p, q) => mm(p) - mm(q)).slice(0, 3);
    await mawasu(C, MNAO.HON, 'b', 3e6); if (!iki()) return; await mawasu(KO.map((o) => o.q).filter((q) => !C.includes(q)), MNAO.HON, 'b', 3e6); if (!iki()) return;
    const L = C.map((q) => ({ i: q.i, K: q.K, kd: q.kd, jun: q.jun, r: naoLine(q.b, 1, naoOi(q.kd, q.x.decs[q.K])), n: q.b.n, j: q.b.jun, D: naoD(q.b) })).filter((q) => q.r && q.r.say && q.r.m < 0).map(({ r, ...q }) => ({ ...q, m: r.m, se: r.se })).sort((p, q) => p.m - q.m);
    const kyo = KO.filter(({ k, q }) => { const r = naoLine(q.b); return r && !naoDamaYoi(r) && !L.some((l) => l.i === k.i && naoDama(h.hands[l.i], l.K)); }).map((o) => o.k);
    MIRU.kotae = { id: h.id, e: ENGINE_VER, kei: MNAO.KEI, ka: naoShirushi(h), nu: naoNuki(Y), n: Q.length, nuki: Q.filter((q) => q.a.sc && q.a.sc[0]).length, awa, L, kyo }; naoTomeru(); naoNokosu(MIRU.kotae); naoKami();
  } catch (e) { if (!iki()) return; naoTomeru(); p.replaceChildren(nel('b', '', '見直しを続けられませんでした'), nel('span', '', 'もう一度開くと、うまくいく事があります。記録はそのままです。')); jpMark(z); }
}
// この局が終わった時の順位（南2局と南3局だけ）。手 a・b の6つは、半荘がこの局で終わった時の1〜3着と、続く時の1〜3番手
function naoJuni(z, ky) {
  if (ky < 4) return null; const w = (o) => [0, 1, 2].map((k) => (z.j[o + k] + z.j[o + 3 + k]) / z.n), a = w(0), b = w(6), d = [0, 1, 2].map((k) => b[k] - a[k]), k = [0, 2].sort((p, q) => Math.abs(d[q]) - Math.abs(d[p]))[0]; if (Math.abs(d[k]) < 3.5 * Math.sqrt((a[k] * (1 - a[k]) + b[k] * (1 - b[k])) / z.n)) return null;
  return `ミオの手なら、この局が終わった時に${k + 1}位の割合が ${Math.round(100 * a[k])}% → ${Math.round(100 * b[k])}%`;
}
// 帳面の下の説明。終わりの短い句は、途中で折らない（「ます。」だけの行を作らない）
const naoBun = (t) => { const e = nel('p', 'zfy'), i = t.lastIndexOf('、') + 1; if (i && t.length - i <= 14) e.append(t.slice(0, i), nel('span', 'zfoku', t.slice(i))); else e.textContent = t; return e; };
function naoKami() {
  const h = MIRU.half, T = MIRU.kotae, z = naoWaku(), k = z.querySelector('.zfk'); rv = null; document.body.classList.remove('review'); closeSheet(); z.classList.add('on');
  const hd = nel('div', 'zfh'), kake = naoKake(), zenOri = T.n > 0 && T.nuki === T.n;
  const h2 = nel('h2', T.L.length ? '' : 'zforu', T.L.length ? `比べて差が出た手　${T.L.length}つ` : T.n === 0 ? (kake ? '私の選択の記録が欠けていて、確かめられませんでした' : '見直せた局では、比べる手はありませんでした') : zenOri ? `押すか降りるかの${T.n}手は、どちらが得か、まだ判断できませんでした` : `比べた${T.n > 0 && !T.nuki && !kake ? `${T.n}手` : '範囲'}では、私の案が有利とは言い切れません`); hd.append(h2); const l = nel('div', 'zfl'); k.replaceChildren(hd, l); k.scrollTop = 0;
  if (kake) l.append(nel('p', 'zfy zfse', `私の選択の記録が無い番が${kake}つあります。そこに差があったかどうかは、確かめられませんでした。`));
  const KY = Array.isArray(T.kyo) ? T.kyo.filter((q) => q && h.hands[q.i] && naoDama(h.hands[q.i], q.K)) : [], setsu = (p, t) => { const e = nel('p', 'zfy zfse', t); p.append(e); return e; };
  const gyo = (q) => {
    const x = h.hands[q.i], b = nel('button', 'zfr zfmr'), n = nel('span', 'zfd', ZAN_KYOKU[x.ky]), te = nel('span', 'zfte'), s = nel('span', 'zfp'); b.type = 'button'; n.append(nel('small', '', `${x.h ? `${x.h}本場・` : ''}${q.jun}巡目`));
    [['あなた', x.decs[q.K]], ['ミオ', x.sugs[q.K]]].forEach(([who, c]) => { const g = nel('span', 'zfhito'); g.append(nel('small', '', who)); if (q.kd === 1 && c < 3000) g.append(tileEl(c % 1000)); g.append(nel('b', '', describe(c, q.kd).replace('を切ってオープンリーチ', '切りオープン').replace('を切ってリーチ', '切りリーチ'))); te.append(g); });
    s.append(nel('b', q.kyo ? 'sumi' : '', q.kyo ? '教本ではリーチ' : `${naoMai(q)}の損`)); const j = q.kyo ? '損とは言い切れない' : naoJuni(q, x.ky); if (j) s.append(nel('small', '', j)); b.append(n, te, s); b.addEventListener('click', () => { if (MIRU.ma) return; z.classList.remove('on'); miruHiraku(q.i, q.K); }); l.append(b);
  };
  T.L.forEach(gyo);
  const bun = [], kotowari = T.L.length ? ['損は、半荘の終わりまでの枚数（着順の点と祝儀を込み）です。この後は、あなたの番をミオの打ち方、相手の2人をミオの速い打ち方で打つとして比べました。私が続きを打った場合の差です。打ち方が変われば、差も変わります。']
    : T.n === 0 || zenOri ? [] : ['半荘の終わりの枚数（着順の点と祝儀込み）を、あなたの番はミオ、相手の2人はミオの速い打ち方で比べました。'];
  if (T.L.some((q) => q.kd === 2)) kotowari.push('鳴くかどうかの損は、相手の打ち方で大きさが変わりやすいので、0.5枚きざみで書いています。');
  if (T.nuki && !zenOri) bun.push(`押すか降りるかの${T.nuki}手は、差を言い切れないので入れていません。`); const kowa = h.hands.filter((x) => !miruYoi(x)).length; if (kowa) bun.push(`${kowa}局は記録が欠けていて読めないので、確かめられませんでした。`); if (T.awa > kowa) bun.push(`${T.awa - kowa}局は記録の点や祝儀と、打ち直した結果が合わないので、確かめられませんでした。`); bun.forEach((t) => l.append(naoBun(t)));
  if (kotowari.length) { const d = document.createElement('details'); d.className = 'zfku'; d.append(nel('summary', '', 'くわしく'), ...kotowari.map(naoBun)); l.append(d); }
  if (window.KATARU) KATARU.oku(l, h, T);   // 分かれ目の話（zan_kataru.js）。後から調べて足すので、上の表は待たせない
  if (KY.length) { const g = nel('div', 'zfh zfh2'); g.append(nel('h2', '', `教本の考え方　${KY.length}つ`)); l.append(g); setsu(l, '教本と照らして見直す手。損とは言い切れません。'); KY.forEach((q) => gyo({ ...q, kyo: 1 })); }   // 損の表とは分ける
  jpMark(z); miruMatsu(350);   // 帳面の文は、対局の画面の折り返しの手入れを通さない（字の間が空く）
}
if (MIRU) ['../zanfuri.css', 'zan_mondai.css'].forEach((f) => { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = f + '?' + (document.currentScript.src.split('?')[1] || ''); document.head.appendChild(c); });

// ---- 教本へ ----
// 場面から、同じ場面を書いた節を1つだけ引く。答えは節の名前（'7-3' など。題や並びを替えても同じ）。はっきり当てはまる節が無い時は、何も出さない
const kyoAru = (k) => typeof kyoDoko === 'function' && kyoDoko(k) >= 0;   // その節が、いまの教本にあるか
// いまの着順（1〜3）。同点は、起家から近いほうが上
function miruJuni() { const p = MIRU.r.pts, me = S.human, kiya = (S.dealer - MIRU.r.ky % 3 + 3) % 3, j = (i) => (i - kiya + 3) % 3; return 1 + [0, 1, 2].filter((i) => i !== me && (p[i] > p[me] || (p[i] === p[me] && j(i) < j(me)))).length; }
// 教本の「止まる牌」か（リーチ1人）。現物・字牌・一萬九萬・1と9のスジ・2と8のスジ・4〜6の両スジは違う
const miruTomaru = (k) => { const g = riGen(k), n = k % 9; return k < 18 && g !== '現物' && !(g === 'スジ' && n !== 2 && n !== 6); };
function miruSetsu(K, a, b) {
  const me = S.players[S.human], ky = MIRU.r.ky, oya = S.dealer === S.human, ri = S.players.filter((p, i) => i !== S.human && p.riichi).length, kind = rv.kinds[K], mz = me.menzen;
  if (ri > 1 && kind !== 1) return null;
  if (kind === 2) return ri ? (ky === 5 && !oya ? '9-8' : '6-6') : me.melds.length === 1 ? '3-8' : null;
  if (kind !== 1 || a >= 3000 || b >= 3000 || !S.opts) return null;
  const x = S.opts.tiles.find((v) => v.t === a % 1000), y = S.opts.tiles.find((v) => v.t === b % 1000), fa = Math.floor(a / 1000), fb = Math.floor(b / 1000); if (!x || !y) return null;
  const te = Math.min(...S.opts.tiles.filter((v) => v.can).map((v) => v.shanten));   // この番の手（0＝聴牌、1＝一向聴…）。どちらかが崩す手でも、節は手の形で決める
  if (ri > 1) return te > 0 && mz ? '6-5' : null;
  if (te === 0) {
    const ju = miruJuni(), oi = (u) => (u > 4 ? '7-2' : ky >= 4 && !oya ? '9-7' : '7-3');   // 追いついた門前の手。当たり牌5枚以上は両面の節、ほかは愚形の節（南2・南3の子は、着順の表）
    if (fa && fb) return fa !== fb ? (ri ? '7-5' : '1-3') : ri ? null : ky === 5 && !oya && ju > 1 ? '9-5' : '1-1';
    if (fb) return ri ? oi(y.uke) : '1-2';
    if (fa) return ri ? (y.shanten ? oi(x.uke) : '7-4') : ky === 5 && !oya && ju === 1 ? '9-4' : '1-2';
    const u = Math.max(...[x, y].filter((v) => !v.shanten).map((v) => v.uke), 0); return !ri ? null : mz ? oi(u) : ky === 5 && !oya && u <= 2 ? '9-7' : '7-6';
  }
  if (!mz) return null;
  if (ri) {
    if (kyoAru('6-2') && !oya && te === 1 && S.left <= 19 && me.hand.filter((t) => { const k = tileKind(t); return riGen(k) === '現物' || (k >= 20 && k < 27 && 4 - new Int32Array(ex.memory.buffer, ex.api_remain(), 27)[k] >= 4); }).length >= 2) return '6-2';   // 残り19枚以下で、安全な牌が2枚以上の番は、下の表より先
    if (te === 1) return oya ? '6-4' : ky === 5 && [a, b].some((t) => miruTomaru(tileKind(t % 1000))) ? '9-6' : '6-3';
    return te === 2 ? '6-4' : null;
  }
  if (x.shanten !== te || y.shanten !== te) return null;   // 手を戻す選択の事は、教本の「手を作る」に書いていない
  const dora = (t) => { const n = tileName(t); return /5r$/.test(n) || S.dora.some((q) => doraNext(tileKind(q)) === tileKind(t)); }, da = dora(a % 1000), db = dora(b % 1000);
  if (da !== db) return (da ? x.uke > y.uke : y.uke > x.uke) ? (te === 1 ? '2-1' : '3-5') : null;
  if (te === 1) return '2-1';
  return y.uke > x.uke && !da ? '3-1' : null;
}
function miruKyoFuda(K, a, b) {
  const g = miruSetsu(K, a, b); if (!g || !kyoAru(g)) return;   // その節が無い教本（前の版）なら、釦を出さない
  const k = btn('教本へ', 'ghost', () => miruKyohon(g)); k.classList.add('mirukyo'); k.setAttribute('aria-label', `教本「${kyoDai(g)}」へ`); $('actl').appendChild(k);
}
// 教本の章を、見直しの上に開く。閉じると、同じ場面に戻る。「読んだ」の印は付けない
function miruKyohon(g) {
  if (!$('monp')) { const d = nel('div'); d.id = 'monp'; document.body.insertBefore(d, $('sheet')); }   // 一覧の札（ここでは使わない）を、教本の部品が探すので置く
  kyoOpen(kyoDoko(g), g); const m = $('mio'), o = m.querySelector('.nmodoru'), n = o.cloneNode(true), box = $('miobody'); n.textContent = '‹ 見直し'; o.replaceWith(n);
  n.addEventListener('click', () => { m.classList.remove('on'); document.querySelector('.app').inert = false; miruMatsu(350); draw(); });
  const f = box.querySelector('.mnav'); if (f) f.remove();
}
