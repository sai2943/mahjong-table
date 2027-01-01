'use strict';
// ザンの卓の「印」：打っている時に1回押すと、今の局と、今の手に印が付く。もう1回で外れる。メモは、局の結果・半荘の結果・見直しの画面から（中身は ../shirushi.js）
// ここは卓との橋渡しだけ。計算も予約もしない（五等の「迷った」とは別の物）
const SRT = (() => {
  if (!ZANMODE || !window.SRS || window.HALVES.KEY_ARCH !== 'tsuki.halves.v1') return null;   // DUO のページ（zan/ から作る）では動かさない。作る時は、別の置き場にする
  const mk = (cls, t, go) => { const b = document.createElement('button'), i = document.createElement('i'), e = document.createElement('span'); b.type = 'button'; b.className = cls; i.className = 'sri'; e.textContent = t; if (cls !== 'srmj') b.append(i); b.append(e); b.addEventListener('click', (x) => { x.stopPropagation(); go(); }); return b; };
  const iro = (b, r, K) => { const on = !!r && r.k.includes(K); b.classList.toggle('aru', !!r); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); };
  // ---- 打っている時 ----
  const live = () => { const l = !MIRU && ZH && ZH.live(); return l && l.cur ? { h: l.half.id, i: l.half.hands.length } : null; };
  // 印を付ける手：自分の番なら今の場面、相手の番なら、いま自分で決めた手（まだ無ければ、この局の最初の手）
  function te() { if (!playing) return G.decs.length; let K = G.decs.length - 1; while (K >= 0 && swAutoAt(K)) K--; return Math.max(0, K); }
  let at = -1e9;
  // いまの局を開き直すのに要る物。始めの持ち点は、エンジンの決まりから（half.js の enter と同じ）
  function kyokuY(l) {
    const { half, cur } = l, z = half.hands[half.hands.length - 1], p0 = new Int32Array(ex.memory.buffer, ex.api_extra(), 3)[2], c = z ? z.next : { ky: 0, d: half.kiya, h: 0, k: 0, pts: [p0, p0, p0] }, ui = cur.ui || {}; if (!c) return null;
    const y = { t: half.t, hs: half.hs, kiya: half.kiya, pol: half.pol, x: { ky: c.ky, d: c.d, h: c.h, k: c.k, pts: c.pts, seed: cur.seed, pol: cur.pol, mn: cur.mn | 0, decs: cur.decs, sugs: cur.sugs, e: ui.e || ENGINE_VER } };
    if (ui.bm !== undefined) y.x.bm = ui.bm; if (half.hito) y.hito = half.hito; return JSON.parse(JSON.stringify(y));
  }
  function osu() {
    const q = live(); if (!q || !S || rv || ending || S.status === 0 || performance.now() - at < 350) return;
    at = performance.now(); if (!SRS.oku(q.h, q.i, te())) flash(SRS.DAME, 6000); fuda();   // 付いた知らせは出さない（札の色が替わるのが返事。盤の上に物を重ねない）
  }
  function fuda() {
    const w = $('tsw'), q = live(); if (!w) return; let b = w.querySelector('.tss');
    if (!b) { if (!q) return; b = mk('tss', '印', osu); b.setAttribute('aria-label', 'この局の、この手に印を付ける'); w.querySelector('.tsk').after(b); }
    b.hidden = !q || !S || !!rv || S.status === 0; if (!b.hidden) iro(b, SRS.toru(q.h, q.i), te());
  }
  // 卓の部品（app.js）はこの後に読まれるので、半荘を作る時（zanBoot）に、つなぐ
  if (!MIRU) {
    const ld = zanLoad, cr = window.HALVES.create; let sumi = false;
    window.HALVES.create = (env) => {
      if (!sumi) { sumi = true; const sw = swDraw, un = undo; swDraw = () => { sw(); fuda(); }; undo = () => { un(); const q = live(); if (q) { SRS.soroeru(q.h, q.i, G.decs.length); fuda(); } }; }
      const z = cr(env), hai = z.haiRe; z.haiRe = () => { const ok = hai(); if (ok) { const l = z.live(); SRS.soroeru(l.half.id, l.half.hands.length, -1); } return ok; };   // 局を配り直した時は、手の印を全部外す（メモは残す）
      const ya = z.abandon; z.abandon = () => { const l = z.live(), y = l && l.cur && SRS.toru(l.half.id, l.half.hands.length) ? kyokuY(l) : null, ok = ya(); if (ok && y) SRS.yameta(l.half.id, l.half.hands.length, y); return ok; }; return z;   // 途中でやめた時は、印のある局の場面を残す
    };
    zanLoad = (resume) => { const l = ZH.live(); if (resume && l && l.cur) SRS.soroeru(l.half.id, l.half.hands.length, l.cur.decs.length); ld(resume); };   // 開き直した時、控えが印より前の手までしか残っていなければ、その先の印は外す
  }
  // ---- 結果の紙の札 ----（i＝-1 は半荘全体）
  const kyokuNa = (x) => ZAN_KYOKU[x.ky] + (x.h ? ` ${x.h}本場` : '');
  // on は読むたびに今の印を見る。結果の紙は2枚に分かれる事があり、1枚目で付け外しした後に2枚目を作る
  // 紙の釦は、1つ押すとほかも止まる（data-osu）ので、メモを閉じた時に戻す
  const act = (h, i, na) => ({ id: 'shirushi', text: '印・メモ', get on() { return !!SRS.toru(h, i); }, go: () => SRS.kami(h, i, na, () => { const z = document.querySelector('.zg'), b = z && z.querySelector('[data-id="shirushi"]'); if (z) delete z.dataset.osu; if (b) b.classList.toggle('on', !!SRS.toru(h, i)); if (MIRU) miru(); }) });
  // ---- 見直しの卓 ----
  function miru() {
    miruNaosu(); let m = $('srm'); const K = rv && rv.list[rv.pos], h = MIRU.id, i = MIRU.i; const yr = SRS.toru(h, i); if (!rv || rv.rec !== MIRU.r || (yr && yr.y && !rv.rec.mada)) { if (m) m.hidden = true; return; }
    if (!m) { m = document.createElement('div'); m.id = 'srm'; }
    const host = isLand() ? $('table') : document.querySelector('.app > main'); if (m.parentNode !== host) host.appendChild(m);
    const r = SRS.toru(h, i), a = mk('', '印', () => { if (performance.now() - at < 350) return; at = performance.now(); if (!SRS.oku(h, i, K)) flash(SRS.DAME, 6000); miru(); }), b = mk('srmj', r && r.s ? 'メモ有' : 'メモ', () => SRS.kami(h, i, miruNa(), miru)), p = r ? rv.list.findIndex((q, j) => j > rv.pos && r.k.includes(q)) : -1;
    a.setAttribute('aria-label', 'この手に印を付ける'); iro(a, r, K); if (r && r.s) b.classList.add('memo'); m.hidden = false; m.replaceChildren(a, b); if (p > 0) m.append(mk('srmj', '次の印', () => reviewShow(p)));
  }
  return { fuda, act, kyokuNa, miru };
})();
