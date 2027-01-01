'use strict';
// 「ミオからの一打」：半荘が終わった画面で、損の大きかった手を1つだけ、ミオが声に出す。局の間・打っている間は何も出さない。
// 数えるのは裏の別の計算機（naoWorker）で、卓のエンジンには触らない。打っている間は、違う手を書き留めるだけで何も数えない（電池と熱のため）。
// 結果の画面を開いてから、少ない回数で候補を絞り、損と言い切れた所で止める。枚数は、本人が場面を開いた時に、残りを数えてから出す。
// 比べ方と種は「ミオの見直し」（zan_miru.js）と同じで、枚数まで数え切ると同じ値になる。言い切れる手が無ければ、何も出さない。
// 途中の数は、この窓の間だけ覚える（sessionStorage）。次の半荘を始めたら捨てる。見つけた一手は「一打の控え」（ichida.js）に残り、受付の見直しから開ける（hito=2）
window.HITO1 = (() => {
  if (!ZANMODE || window.HALVES.KEY_ARCH !== 'tsuki.halves.v1' || /[?&]hajimete=/.test(location.search)) return null;   // DUO のページと「はじめての卓」では動かさない
  const KEY = 'tsuki.hitouchi', DAN = [[50, 99], [100, 6], [200, 3]], TOJI = 900, KIBISHI = 1.2;   // DAN＝［何回まで, 前の段の上から何手］、TOJI＝1つの手を言い切れずにあきらめる回数、KIBISHI＝途中で何度も見る分、言い切る線を見直しより厳しくする倍
  const han2 = () => `${ENGINE_VER}.${MNAO.KEI}`, futa = !!MIRU && MIRU.ichi, saki = futa || (MIRU && /[?&]hito=1(&|$)/.test(location.search));   // 結果の画面から場面を見に来た時。futa＝受付の「一打の控え」から
  let st = null, W = [], ban = 0, hashi = false, half = null, dekita = null;
  const yomu = () => { try { const a = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return a && a.e === ENGINE_VER && a.kei === MNAO.KEI && Array.isArray(a.Q) && a.Q.every((q) => !q || q.ka) ? a : null; } catch (e) { return null; } };
  const kagi = (h, q) => ICHIDA.kagi(h, q.i, q.K), onaji = (m, h) => m.Q.every((q) => !q || q.ka === kagi(h, q));   // 書き留めた手が、いまのこの半荘の物か（番号が同じでも、中身が違えば使わない）
  let chigai = '';   // 場面を開かない時の訳。「残しています」は、控えが残っていると確かめた時だけ言う
  const nokori = (f) => (ICHIDA.zenbu().some(f) ? '控えは残してあります。' : '');
  const nokosu = () => { if (futa) return; try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 覚えられない時は、開き直すと、残りの局だけから選ぶ */ } };
  const mm = (q) => q.a.sd / q.a.n, muki = (q) => q.a.n > 1 && q.a.sc && !q.a.sc[0];   // 押すか降りるかの手は、見直しと同じく言い切らない
  const oi = (q) => naoOi(q.kd, ((half.hands[q.i] || {}).decs || [])[q.K]);   // 追いかけリーチを損と言う側は、言い切る幅が広い
  function tomeru() { ban++; W.forEach((w) => { w.terminate(); MNAO.W = MNAO.W.filter((x) => x !== w); }); W = []; hashi = false; NKURA.nokosu(); }
  function suteru() { tomeru(); st = half = dekita = null; NKURA.suteru(); try { sessionStorage.removeItem(KEY); } catch (e) { /* 残っても、次の半荘では印が違うので使わない */ } }
  // 次に比べる物［手の並び, 何回まで, 入れる所, 種のずれ］。無ければ null
  function tsugi() {
    if (saki) { const q = st.Q[st.kotae.q]; if (q.c.n0 < MNAO.HON) return [[q], Math.min(MNAO.HON, q.c.n0 + 600), 'c', 3e6]; kakutei(q); return null; }
    let N = st.Q;
    for (const [kai, ue] of DAN) { N = kai === DAN[0][0] ? N : N.filter(muki).sort((p, q) => mm(p) - mm(q)).slice(0, ue); const M = N.filter((q) => q.a.n0 < kai); if (M.length) return [M, kai, 'a', 1e6]; }
    for (const q of N.filter((z) => muki(z) && mm(z) <= -MNAO.KUCHI).sort((p, r) => mm(p) - mm(r)).slice(0, 2)) {
      const r = naoLine(q.c); if (q.c.n0 >= 300 && r && r.m < 0 && naoLine(q.c, KIBISHI, oi(q)).say) { kimaru(q); return null; }
      if (q.c.n0 < TOJI && !(q.c.n0 >= 300 && r && r.m > -MNAO.KUCHI)) return [[q], q.c.n0 + 150, 'c', 3e6];
    }
    kimaru(null); return null;
  }
  function kimaru(q) { st.kotae = q ? { i: q.i, K: q.K, kd: q.kd, jun: q.jun, q: st.Q.indexOf(q) } : null; st.sunda = 1; nokosu(); tomeru(); if (dekita) dekita(); }
  // 場面を開いた後：見直しと同じ回数まで数え切って、枚数を出す
  function kakutei(q) { const r = naoLine(q.c, 1, oi(q)), k = { m: r.m, se: r.se, n: q.c.n, j: q.c.jun, D: naoD(q.c) }, dame = r.say && r.m < 0 ? 0 : 1; Object.assign(st.kotae, k, { dame }); if (q.ka === kagi(half, q)) ICHIDA.kekka(st.id, q.i, q.K, { j: dame + 1, e: han2(), k, ka: q.ka }, q.ka); nokosu(); tomeru(); dasuMai(); if (rv) drawActions(); }
  const dasuMai = () => { if (st.kotae.n && !st.kotae.dame) MIRU.kotae = { L: [st.kotae] }; };
  async function hashiru() {
    if (hashi || !st || (st.sunda && !saki) || typeof Worker !== 'function') return; hashi = true; const b = ban, iki = () => b === ban;
    try {
      if (!st.Q.length) { kimaru(null); return; } const nd = await zanNedanYomu(); if (!iki()) return; if (!nd) throw new Error('値打ちの表を読めない');
      const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); W = Array.from({ length: n }, naoWorker); await Promise.all(W.map((w) => w.tanomu({ t: 'boot', bytes: engBytes, goal: zanGoalB, nedan: zanNdBytes })));
      for (let t = iki() && tsugi(); t && iki(); t = tsugi()) {
        const [L, kai, k, ne] = t, S0 = []; let at = 0; L.forEach((q) => { for (let c = q[k].n0 / MNAO.KIRI; c < kai / MNAO.KIRI; c++) S0.push([q, c]); });
        const R = []; await Promise.all(W.map(async (w) => { while (iki() && at < S0.length) { const no = at++, [q, c] = S0[no]; R[no] = await naoTanomu(w, st.id, naoMon({ x: Object.assign({}, half.hands[q.i], { hs: half.hs }), K: q.K }, st.Q.indexOf(q), c, ne)); } }));
        if (!iki()) return; S0.forEach(([q], x) => { naoTasu(q[k], R[x]); q[k].n0 += MNAO.KIRI; });
      }
    } catch (e) { if (iki()) { tomeru(); if (st) { st.sunda = 1; if (saki && st.kotae) st.kotae.dame = 2; if (saki && rv) drawActions(); } } }   // 数えられない時は、黙っている
  }
  // 局が終わった時（zanNext から）。違う手を書き留める
  function kyoku(h, list, G) {
    if (MIRU || !h) return; const i = h.hands.length - 1, zero = () => Object.assign(naoZero(), { n0: 0 });
    if (!st || st.id !== h.id || !onaji(st, h)) { const m = yomu(); if (m && m.id === h.id && onaji(m, h)) st = m; else { suteru(); st = { id: h.id, e: ENGINE_VER, kei: MNAO.KEI, Q: [] }; } } half = h;
    if (!st.Q.some((q) => q.i === i)) list.filter((K) => G.decs[K] < 9998).forEach((K) => st.Q.push({ i, K, kd: G.kinds[K], jun: G.turns[K], ka: ICHIDA.kagi(h, i, K), a: zero(), c: zero() })); nokosu();
  }
  // ミオの文。どこの何の番かだけを言い、答えは言わない（開いた先で話す）
  function koe(q) {
    const x = half.hands[q.i], a = x.decs[q.K], b = x.sugs[q.K], fa = Math.floor(a / 1000), fb = Math.floor(b / 1000), hai = (c) => tileLabel(c % 1000).replace(/（.*/, ''), ba = `${ZAN_KYOKU[x.ky]}${x.h ? `${x.h}本場` : ''}、`, nuku = [b, a].find((c) => c >= 7000 && c < 9000);
    if (q.kd === 1 && a < 3000 && b < 3000) return fb > fa || (fa && tileLabel(a % 1000) === tileLabel(b % 1000)) ? [ba, '聴牌した時の', 'リーチの判断が', '気になりました。'] : [ba, `${q.jun}巡目の`, `${hai(a)}が`, '気になりました。'];
    if (q.kd === 1 && nuku !== undefined) return [ba, `${hai(nuku)}を抜くかどうかの`, '場面が', '気になりました。'];
    if (q.kd === 4 || (q.kd === 1 && [a, b].some((c) => c >= 5000 && c < 7000))) return [ba, 'カンの判断が', '気になりました。'];
    if (q.kd === 2 && a !== b) return a === 2 || b === 2 ? [ba, 'カンの判断が', '気になりました。'] : [ba, 'ポンできた場面が', '気になりました。'];
    return [ba, `${q.jun}巡目の場面が`, '気になりました。'];
  }
  // 控えの題。答え（どちらが良いか）は書かない
  function dai(q) {
    const x = half.hands[q.i], L = [x.decs[q.K], x.sugs[q.K]], c = (p, n) => L.some((v) => v >= p && v < n);
    if (q.kd === 2) return L.includes(2) ? 'カン' : 'ポン'; if (q.kd === 4) return 'カン'; if (q.kd === 3 || c(9000, 9998)) return '和了'; if (c(7000, 9000)) return '抜き'; if (c(5000, 7000)) return 'カン';
    const [f, g] = L.map((v) => Math.floor(v / 1000)); return f !== g ? 'リーチ' : '打牌';
  }
  const hikaeru = (q) => {
    const x = half.hands[q.i], te = (h) => [h.seed, h.decs].join('|'); let ari = false; try { ari = JSON.parse(localStorage.getItem(window.HALVES.KEY_ARCH)).halves.some((z) => z && z.id === half.id && z.hands && z.hands[q.i] && te(z.hands[q.i]) === te(x) && kagi(z, q) === kagi(half, q)); } catch (e) { ari = false; }
    if (!ari) return 0;   // 半荘の記録が書けなかった時と、同じ名前で別に進んだ記録が有る時（古い画面）は、指す先が違うので残さない
    return ICHIDA.oku({ h: half.id, i: q.i, K: q.K, kd: q.kd, jun: q.jun, n: q.q, d: dai(q), ky: x.ky, hb: x.h, t: String(half.t || ''), ka: kagi(half, q) }, half); };
  // 半荘の結果の画面の、釦の列の左。場所は先に空けてあり、後から出ても、ほかの釦は動かない
  function dasu(z, h) {
    const bs = z.querySelector('.zbtns'); if (!bs || !h || h.st !== 'done') return; half = h; if (!st) { const m = yomu(); if (m && m.id === h.id) st = m; } if (!st || st.id !== h.id || !onaji(st, h)) return;
    dekita = () => {
      if (!st.kotae || st.kotae.dame === 1 || !z.isConnected || z.querySelector('.hito1')) return; const q = st.kotae, T = koe(q); if (!MIRU && hikaeru(q) === 2) T.push('一打の控えに', '残しておきました。'); const b = document.createElement('button'), f = document.createElement('i'), s = document.createElement('span'); b.type = 'button'; b.className = 'hito1'; b.disabled = true; setTimeout(() => { b.disabled = false; }, 400);   // 出た直後の押し間違いを防ぐ間は、薄いまま（zan_gamen.css）。濃くなったら押せる
      f.className = 'fc'; f.innerHTML = charaSvgOf(GUIDE, true).replace('href="mio', 'href="../mio'); T.forEach((t) => { const e = document.createElement('span'); e.textContent = t; s.append(e); }); b.append(f, s);
      b.setAttribute('aria-label', `ミオ「${T.join('')}」場面を見る`); b.addEventListener('click', () => { if (MIRU) { closeSheet(); miruHiraku(q.i, q.K); if (!q.n) hashiru(); } else { st.last = zanLast ? 1 : 0; nokosu(); location.href = `?miru=${encodeURIComponent(h.id)}.${q.i}&te=${q.K}&hito=1`; } }); bs.prepend(b);
    };
    if (st.sunda) dekita(); else hashiru();
  }
  // 結果の画面を離れる釦では、数えるのをその場で止める。画面が隠れた時も止め、戻って来た時だけ続ける
  function hanareru(act) { act.filter((a) => ['tsugi', 'kao', 'lobby', 'owaru', 'mio'].includes(a.id)).forEach((a) => { const g = a.go; a.go = () => { tomeru(); mada = false; g(); }; }); }
  let mada = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (hashi) { tomeru(); mada = true; } } else if (mada) { mada = false; hashiru(); } });
  // 場面から戻る時：受付の一覧でなく、終わった半荘の結果へ
  function modoru() { if (!saki || futa || !st || !MIRU.half || !document.body.classList.contains('review')) return false; tomeru(); mada = false; nokosu(); rv = null; document.body.classList.remove('review'); zanShowEnd(); return true; }
  // 場面を開く前の支度（zan_miru.js の miruBoot から）。枚数を場面の文に出し、戻る先を結果の画面にする
  // 受付の「一打の控え」から：同じ版で数えてあれば、その枚数。無ければ、ここで数える
  function shitaku2() {
    const r = ICHIDA.toru(MIRU.id); if (!r || r.i !== MIRU.i || r.K !== MIRU.te || !MIRU.half || !MIRU.half.hands[r.i]) return; half = MIRU.half; const ka = kagi(half, r);
    // 印が違う控えは、別の局面。印の無い前の控えは、どの半荘の物か確かめられない。どちらも読むだけで、数えず、場面も開かず、何も書かない
    if (!r.ka || r.ka !== ka) { chigai = (r.ka ? '半荘の記録と、控えに残した一打が合いません。' : '前の控えのため、元の局面を確認できません。') + nokori((z) => z.h === r.h && z.i === r.i && z.K === r.K && z.ka === r.ka); return; } if (r.f) ICHIDA.kekka(r.h, r.i, r.K, { f: undefined }, ka);
    const m = yomu(), q = { i: r.i, K: r.K, kd: r.kd, jun: r.jun, ka, a: Object.assign(naoZero(), { n0: 0 }), c: Object.assign(naoZero(), { n0: 0 }) }, ari = r.j && r.e === han2() && r.k && r.k.n;
    if (!ari && r.j) ICHIDA.kekka(r.h, r.i, r.K, { j: 0, e: han2(), k: undefined }, ka);   // 数え直しに失敗しても「比較済み」のまま残さない
    if (!ari && m && m.id === r.h && onaji(m, half) && m.kotae && m.kotae.i === r.i && m.kotae.K === r.K) st = m; else { st = { id: r.h, e: ENGINE_VER, kei: MNAO.KEI, sunda: 1, Q: [], kotae: Object.assign({ i: r.i, K: r.K, kd: r.kd, jun: r.jun, q: r.n }, ari ? r.k : {}, ari ? { dame: r.j - 1 } : {}) }; st.Q[r.n] = q; }
    if (st === m && st.kotae.n) kakutei(st.Q[st.kotae.q]); dasuMai(); if (!st.kotae.n) hashiru();
  }
  function shitaku() { if (futa) shitaku2(); if (!saki || futa) return false; const m = yomu(); if (!m || m.id !== MIRU.id || !m.kotae) return false; if (!MIRU.half || !onaji(m, MIRU.half)) { const t = m.Q[m.kotae.q], n = t && nokori((z) => z.i === t.i && z.K === t.K && z.ka === t.ka); chigai = `半荘の記録と、控えに残した一打が合いません。${n || ''}`; return false; } st = m; half = MIRU.half; dasuMai(); if (!m.kotae.n) hashiru(); zanLast = !!m.last; zanBegin = () => { location.href = location.pathname; }; return true; }
  // 場面の文（zan_miru.js の miruSoeru から）。枚数が出るまでの間と、数え切ったら差がはっきりしなかった時
  const kotoba = (i, K) => (!saki || !st || !st.kotae || st.kotae.i !== i || st.kotae.K !== K || (st.kotae.n && !st.kotae.dame) ? '' : ['損の枚数を数えています…', 'はっきりした差は出ませんでした', '枚数は、数えられませんでした'][st.kotae.dame || 0]);
  return { hanareru, kotoba, kyoku, dasu, modoru, suteru, koe: (q, h) => { const m = half; half = h; try { return koe(q); } finally { half = m; } }, shitaku, chigai: () => chigai, ima: () => st };
})();
