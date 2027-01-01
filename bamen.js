// 受付に、場面を差し込む入れ物。場面1つ＝ bamen/<名前>/ のフォルダ1つ（bamen.json と絵）。並びは bamen/ichiran.json、受付の部屋で小物を置ける台は bamen/heya.json。作り方は tools/bamen_tsukurikata.md
//   場面を足す・外す時に、ほかの js は触らない。app.js からは kita（受付に来た）と noseru（受付を描いた）の2つだけを呼ぶ。このファイルが無くても、受付は前と同じに出る
//   決まり：打つまでの押す回数を増やさない（釦の上に何も置かない）。どこかを押せば景色は引く（その押下は、そのまま釦に届く）。動きを減らす設定では止まった絵。
//   小物は、決まった台（dai）の上にだけ置く。台の無い景色が出ている間は待たせ、見えるまでは「出した」にも「読んだ」にもしない。手前の物（mae）に当たる所は、小物の側を切り抜く
//   絵が間に合わない・壊れている・書き方が違う時は、何も出さずに、いつもの受付のまま
//   端末に書くのは tsuki.bamen（場面ごとの、最後に出した日・数えた回・読んだページ）だけ。対局・記録・設定には触れない
window.BAMEN = (() => {
  const KEY = 'tsuki.bamen', MATSU = 3000, KAWARI = 1500;   // 絵を待つ長さ（配膳の代わりに出す時は短く。間に合わなければ配膳）
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const $ = (id) => document.getElementById(id), shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mi = (ms) => new Promise((f) => setTimeout(f, ms));
  // 押せる物の行き先。aru＝今の版で行けるか（行けない時は、場面ごと出さない）
  const IKU = {
    note: { aru: () => !!(window.NOTE && NOTE.kazu), iku: (n) => NOTE.hiraku(((window.NOTE_BUN || []).filter((p) => n.includes(p.id)).pop() || {}).rule) },   // 新しいページの卓の、いちばん新しいページから開く
    narau: { aru: () => !!document.querySelector('#lobby .rbiri .mio'), iku: () => document.querySelector('#lobby .rbiri .mio').click() },
    furikaeru: { aru: () => !!document.querySelector('#lobby .rbiri .mio'), iku: () => document.querySelector('#lobby .rbiri .mio').click() }
  };
  const UGOKI = ['akari', 'yure', 'yuge', 'nagare'];

  // 台と、手前の物。台＝[真ん中の左からの％, 下の端の上からの％, 幅の％, 高さの％]（絵に対して。小物はこの枠に収まる大きさで、下の端に載る）
  const obj = (o) => !!o && typeof o === 'object' && !Array.isArray(o), kazu = (n, a, b) => typeof n === 'number' && n >= a && n <= b, NA = /^[a-z0-9-]{1,24}$/, EF = /^[a-z0-9][a-z0-9_-]*\.(webp|png|svg)$/;
  function daiMiru(h, na) {
    const w = [], me = (b, t) => { if (!b) w.push(t); return b; }, D = h.dai || {}, M = h.mae || {};
    if (!me(obj(D) && obj(M), `${na}の dai と mae は表`)) return w;
    for (const k in D) { const d = D[k]; if (!me(NA.test(k) && obj(d), `${na}の台「${k}」が表になっていない`)) continue; for (const x in d) me(['yoko', 'tate', 'mae'].includes(x), `${na}の台「${k}」に、知らない項目「${x}」`); for (const x of ['yoko', 'tate']) if (d[x] !== null) me(Array.isArray(d[x]) && d[x].length === 4 && d[x].slice(0, 2).every((n) => kazu(n, 0, 100)) && d[x].slice(2).every((n) => kazu(n, 1, 60)), `${na}の台「${k}」の ${x} は [真ん中, 下の端, 幅, 高さ]。使えない向きは null`); if (d.mae !== undefined) me(Array.isArray(d.mae) && d.mae.length <= 4 && d.mae.every((x) => Object.hasOwn(M, x)), `${na}の台「${k}」の mae に、無い名前がある`); }
    for (const k in M) { const m = M[k]; if (!me(NA.test(k) && obj(m) && Object.keys(m).length === 1, `${na}の手前の物「${k}」は、kata か e のどちらか1つ`)) continue; if (m.e !== undefined) me(typeof m.e === 'string' && EF.test(m.e), `${na}の手前の物「${k}」の絵の名前`); else me(Array.isArray(m.kata) && m.kata.length >= 3 && m.kata.length <= 40 && m.kata.every((x) => Array.isArray(x) && x.length === 2 && x.every((n) => kazu(n, 0, 100))), `${na}の手前の物「${k}」の kata は [左, 上] を3〜40個`); }
    return w;
  }

  // ---- 書き方の検査（tools/bamen_kensa.js も同じ物を使う）。悪い所を文で返す。空なら良い ----
  function shiraberu(d, id) {
    const w = [], me = (b, t) => { if (!b) w.push(t); return b; };
    const kagi = (o, ok, na) => { for (const k in o) me(ok.includes(k), `${na}に、知らない項目「${k}」`); };
    const e = (f, na) => me(typeof f === 'string' && EF.test(f), `${na}の絵の名前「${f}」（小文字と数字、webp・png・svg、同じフォルダの中だけ）`);
    const ji = (t, n, na) => me(typeof t === 'string' && t.length > 0 && t.length <= n, `${na}は1〜${n}字`);
    if (!me(obj(d), '表になっていない')) return w;
    kagi(d, ['han', 'id', 'na', 'itsu', 'yusen', 'nagasa', 'haikei', 'mono', 'kotoba', 'iru'], '場面');
    if (d.iru !== undefined) me(Array.isArray(d.iru) && d.iru.every((x) => typeof x === 'string' && x.length > 0), 'iru（絵の中にいる人）は ["ツバメ"] の形');
    me(d.han === 1, 'han は 1'); me(/^[a-z0-9-]{1,24}$/.test(d.id || '') && (!id || d.id === id), 'id はフォルダの名前と同じ（小文字・数字・-）'); ji(d.na, 30, 'na（場面の名前）');
    if (d.yusen !== undefined) me(kazu(d.yusen, 0, 9), 'yusen は 0〜9');
    me(d.haikei || d.mono, 'haikei か mono のどちらかが要る');
    if (me(obj(d.itsu), 'itsu（いつ出すか）が無い')) {
      const t = d.itsu; kagi(t, ['jikoku', 'hi', 'youbi', 'aida', 'nankai', 'haizen', 'note'], 'itsu');
      if (t.jikoku !== undefined) me(Array.isArray(t.jikoku) && t.jikoku.length === 2 && t.jikoku.every((x) => /^([01]\d|2[0-4]):[0-5]\d$/.test(x)), 'jikoku は ["05:00","12:00"] の形');
      if (t.hi !== undefined) me(Array.isArray(t.hi) && t.hi.length === 2 && t.hi.every((x) => /^(\d{4}-)?(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x)) && t.hi[0].length === t.hi[1].length, 'hi は ["12-28","01-07"] か ["2026-12-28","2027-01-07"] の形');
      if (t.youbi !== undefined) me(Array.isArray(t.youbi) && t.youbi.length && t.youbi.every((x) => '日月火水木金土'.includes(x) && x.length === 1), 'youbi は ["金","土"] の形');
      if (t.aida !== undefined) me(kazu(t.aida, 0, 366), 'aida（次に出すまでの日数）は 0〜366');
      if (t.nankai !== undefined) me(Number.isInteger(t.nankai) && kazu(t.nankai, 1, 30), 'nankai（何回に1回）は 1〜30');
      if (t.haizen !== undefined) me(t.haizen === 'kawari' && d.haikei, 'haizen は "kawari"（打ち終えて戻った時、お茶の代わりに出す）だけ。haikei の場面だけ');
      if (t.note !== undefined) me(Array.isArray(t.note) && t.note.every((n) => obj(n) && /^n\d{2,3}$/.test(n.id) && /^\d{4}-\d\d-\d\d$/.test(n.deta) && /^\d{4}-\d\d-\d\d$/.test(n.goukaku) && n.goukaku <= n.deta && Object.keys(n).length === 3), 'note は {id, deta（載せた日）, goukaku（審査に合格した日。deta より後は不可）} の並び');
    }
    if (d.nagasa !== undefined) me(d.nagasa === 0 || kazu(d.nagasa, 2000, 15000), 'nagasa（出ている長さ）は 2000〜15000。0 は受付を離れるまで');
    if (d.haikei !== undefined && me(obj(d.haikei), 'haikei が表になっていない')) {
      const h = d.haikei; kagi(h, ['koma', 'kurikaesu', 'yoko', 'tate', 'fusagu', 'ippai', 'dai', 'mae'], 'haikei'); w.push(...daiMiru(h, 'haikei '));
      const noko = (n, na) => me(Array.isArray(n) && n.length === 4 && n.every((x) => kazu(x, 0, 100)) && n[0] < n[2] && n[1] < n[3], `${na} の nokosu（切ってはいけない所）は [左, 上, 右, 下]`);
      if (me(Array.isArray(h.koma) && kazu(h.koma.length, 1, 8), 'haikei の koma（絵の並び）は 1〜8枚')) h.koma.forEach((k, i) => { if (me(obj(k), `koma ${i + 1} が表になっていない`)) { kagi(k, ['e', 'ms'], `koma ${i + 1}`); e(k.e, `koma ${i + 1}`); if (k.ms !== undefined) me(kazu(k.ms, 80, 15000), `koma ${i + 1} の ms は 80〜15000`); } });
      if (h.kurikaesu !== undefined) me(typeof h.kurikaesu === 'boolean', 'kurikaesu は true か false'); if (h.fusagu !== undefined) me(typeof h.fusagu === 'boolean', 'fusagu は true か false'); if (h.ippai !== undefined) me(typeof h.ippai === 'boolean', 'ippai は true か false');
      if (me(obj(h.yoko), 'haikei の yoko（横の画面の置き方）が無い')) { kagi(h.yoko, ['haba', 'zurasu', 'semai', 'nokosu'], 'yoko'); noko(h.yoko.nokosu, 'yoko'); if (h.yoko.semai !== undefined && me(obj(h.yoko.semai), 'semai が表になっていない')) kagi(h.yoko.semai, ['haba', 'zurasu'], 'semai'); for (const y of [h.yoko, h.yoko.semai].filter(obj)) { me(h.ippai ? y.haba === undefined : kazu(y.haba, 30, 100), 'yoko の haba は 30〜100（ippai の時は書かない）'); me(y.zurasu === undefined || kazu(y.zurasu, -30, 10), 'yoko の zurasu は -30〜10'); } }
      if (me(obj(h.tate), 'haikei の tate（縦の画面の置き方）が無い')) { kagi(h.tate, ['takasa', 'mannaka', 'nokosu'], 'tate'); noko(h.tate.nokosu, 'tate'); me(kazu(h.tate.takasa, 30, 62), 'tate の takasa は 30〜62'); me(h.tate.mannaka === undefined || kazu(h.tate.mannaka, 0, 100), 'tate の mannaka は 0〜100'); }
    }
    if (d.mono !== undefined && me(Array.isArray(d.mono) && kazu(d.mono.length, 1, 8), 'mono は 1〜8個')) d.mono.forEach((m, i) => {
      const na = `mono ${i + 1}`; if (!me(obj(m), na + ' が表になっていない')) return;
      kagi(m, ['e', 'dai', 'ookisa', 'hira', 'ugoki', 'osu', 'yomi', 'fuda'], na); e(m.e, na);
      me(NA.test(m.dai || ''), `${na} の dai（置く台の名前）が無い`); me(d.mono.findIndex((x) => obj(x) && x.dai === m.dai) === i, `${na} の台に、もう別の物がある`); if (m.ookisa !== undefined) me(kazu(m.ookisa, .3, 1), `${na} の ookisa は 0.3〜1`); if (m.hira !== undefined) me(kazu(m.hira, .3, 1), `${na} の hira（台に寝かせた物の、縦の縮め方）は 0.3〜1`);
      if (m.ugoki !== undefined) me(UGOKI.includes(m.ugoki), `${na} の ugoki は ${UGOKI.join('・')} のどれか`);
      if (m.osu !== undefined) { me(Object.hasOwn(IKU, m.osu), `${na} の osu は ${Object.keys(IKU).join('・')} のどれか`); ji(m.yomi, 24, na + ' の yomi（読み上げの名前）'); }
      if (m.fuda !== undefined) ji(m.fuda, 10, na + ' の fuda');
    });
    if (d.kotoba !== undefined && me(obj(d.kotoba) && d.haikei, 'kotoba は、haikei の場面だけ')) { kagi(d.kotoba, ['dare', 'bun'], 'kotoba'); me(['レイ', 'ココ', 'ミオ'].includes(d.kotoba.dare), 'dare は レイ・ココ・ミオ'); ji(d.kotoba.bun, 14, 'kotoba の bun'); }
    return w;
  }
  const eTachi = (d) => [...new Set([...(d.haikei ? [...d.haikei.koma.map((k) => k.e), ...Object.values(d.haikei.mae || {}).map((m) => m.e).filter(Boolean)] : []), ...(d.mono || []).map((m) => m.e)])];

  // ---- 覚え書き ----
  const yomu = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const kaku = (id, o) => { try { const a = yomu(); a[id] = { ...a[id], ...o }; localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { return false; } };

  // ---- 出す条件 ----
  let IMA = () => new Date();
  const hiduke = (d) => d.toLocaleDateString('sv');
  const noteAru = (t, mita, d) => t.note.filter((n) => n.deta <= hiduke(d) && !(mita.yonda || []).includes(n.id) && (window.NOTE_BUN || []).some((p) => p.id === n.id));   // 載せた日を過ぎて、本当に載っていて、まだ開いていないページ
  function au(d, now) {
    const t = d.itsu, m = yomu()[d.id] || {}, hm = now.toTimeString().slice(0, 5), hi = hiduke(now);
    if ((d.mono || []).some((x) => x.osu && !IKU[x.osu].aru())) return false;
    if (t.jikoku) { const [a, b] = t.jikoku; if (a <= b ? hm < a || hm >= b : hm < a && hm >= b) return false; }
    if (t.hi) { const [a, b] = t.hi, x = a.length === 5 ? hi.slice(5) : hi; if (a <= b ? x < a || x > b : x < a && x > b) return false; }
    if (t.youbi && !t.youbi.includes('日月火水木金土'[now.getDay()])) return false;
    if (t.aida && m.hi && Math.round((Date.parse(hi) - Date.parse(m.hi)) / 864e5) < t.aida) return false;
    if (t.note && !noteAru(t, m, now).length) return false;
    return true;
  }
  const kaisu = (d) => { const n = d.itsu.nankai || 1; if (n < 2) return true; const k = ((yomu()[d.id] || {}).kazu || 0) + 1; if (!d.haikei && k >= n) return true; return kaku(d.id, { kazu: k % n }) && k % n === 0; };   // 条件が合った回を数え、n回に1回だけ出す。小物は、本当に見えた時に 0 へ戻す（待たせている間は、順番を持ったまま）

  // ---- 読む ----
  const moto = (() => { const s = document.currentScript; return s ? new URL('bamen/', s.src).href : 'bamen/'; })(), shirushi = window.SITE_VER ? '?v=' + window.SITE_VER : '';
  const json = async (p) => { const r = await fetch(moto + p + shirushi); if (!r.ok) throw new Error(p); return r.json(); };
  let hon = null, heya = null;
  const zenbu = () => hon || (hon = Promise.all([json('ichiran.json'), json('heya.json').then((h) => { const w = h.han === 1 ? daiMiru(h, 'heya ') : ['han は 1']; if (w.length) console.warn('場面の台が使えません', w); else heya = h; }).catch(() => 0)]).then(([a]) => Promise.all(a.bamen.map((id) => (/^[a-z0-9-]{1,24}$/.test(id) ? json(`${id}/bamen.json`).then((d) => { const w = shiraberu(d, id); if (w.length) { console.warn('場面を出しません：' + id, w); return null; } return d; }) : Promise.resolve(null)).catch(() => null)))).then((a) => { a = a.filter((d) => d && (!d.mono || heya)); if (hon) hon.ok = a; return a; }).catch(() => { hon = null; return []; }));
  const yonda = {};
  const hima = () => new Promise((f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 120)));   // 釦が効くようになり、手が空いてから読む
  const ehon = (d) => Promise.all(eTachi(d).map((f) => { const u = `${moto}${d.id}/${f}${shirushi}`, i = yonda[u] || (yonda[u] = Object.assign(new Image(), { fetchPriority: 'low', src: u })); return i.decode().then(() => { i.ok = true; }).catch((x) => { delete yonda[u]; throw x; }); }));
  const tomeru = () => { for (const u in yonda) if (!yonda[u].ok) { yonda[u].src = ''; delete yonda[u]; } };   // 打ち始めたら、読みかけの絵はやめる（卓の読み込みの邪魔をしない）
  const e2 = (d, f, c) => { const i = E('img', c); i.alt = ''; i.draggable = false; const u = `${moto}${d.id}/${f}${shirushi}`, m = yonda[u]; if (m) { i.width = m.naturalWidth; i.height = m.naturalHeight; } i.src = u; return i; };   // 高さを先に決める（場所を測る時に要る）

  // ---- 出す ----
  let kei = null, mono = null, mita = false, ban = 0, komaT = 0, noko = false;   // 出ている景色、出ている小物、それが本当に見えたか、今の回の番号（替わったら前の待ちは捨てる）
  const mieru = () => { const l = $('lobby'), b = $('lobbybody'); return l && l.classList.contains('on') && !l.inert && !document.hidden && !!b.querySelector('.rbart .rbbg') && !document.querySelector('.rbkiku, #prof.on, .mionote'); };
  const uke = async () => { for (let n = 0; n < 40 && $('lobbybody').classList.contains('mada'); n++) await mi(100); };   // 入口の絵から入り終わるまで
  const mamoru = (f, a) => { try { return f(); } catch (e) { console.warn('場面を引きます', e); hiku(); return a; } };

  // 受付に来た。t＝お茶の回（hajime＝その日の最初、modori＝打ち終えて戻った時、空＝出ない回）、hai＝お茶を出す
  //   nokoru＝待ち席。景色は、離れるまで引かない（押しても、時間が過ぎても替わらない）
  async function kita(t, hai, nokoru, yokeru) {   // yokeru＝今夜は絵に出さない人か（レイがその人の話をする夜）
    owaru(); noko = !!nokoru; const b = ++ban; let t0 = performance.now(), deta = false;
    if (t !== 'modori') { deta = true; hai(); }   // お茶の代わりに出す事があるのは、打ち終えて戻った時だけ。ほかの回は待たせない
    try {
      if (t !== 'modori') { await uke(); t0 = performance.now(); } await hima();
      const L = getComputedStyle(document.documentElement).getPropertyValue('--bamen').trim() !== '1' ? [] : await Promise.race([zenbu(), mi((t === 'modori' ? KAWARI : MATSU) - (performance.now() - t0)).then(() => [])]), now = IMA();
      if (b === ban) {
        const kono = L.filter((d) => au(d, now) && !(yokeru && (d.iru || []).some((n) => yokeru(n))) && (!d.haikei || (t === 'modori' ? d.itsu.haizen === 'kawari' : !t && !d.itsu.haizen))).sort((x, y) => (y.yusen || 0) - (x.yusen || 0) || ((yomu()[x.id] || {}).hi || '').localeCompare((yomu()[y.id] || {}).hi || ''));
        const k = kono.filter((d) => d.haikei).filter(kaisu)[0], m = kono.filter((d) => !d.haikei).find(kaisu);
        const nokori = (ms) => mi(Math.max(0, ms - (performance.now() - t0))).then(() => { throw new Error('間に合わない'); });
        if (m) Promise.race([ehon(m), nokori(MATSU)]).then(uke).then(() => { if (b === ban && mieru()) { mono = m; mita = false; noseru(true); } }).catch(() => {});
        if (k) { await Promise.race([ehon(k), nokori(t === 'modori' ? KAWARI : MATSU)]); await uke(); if (b === ban && mieru()) { kei = k; noseru(true); if (kei !== k) throw new Error('切れる'); deta = true; kaku(k.id, { hi: hiduke(now) }); if (!noko && k.nagasa !== 0 && !shizuka()) mi(k.nagasa || 7000).then(() => { if (b === ban && kei === k) keiHiku(true); }); } else if (b !== ban) deta = true; }
      } else deta = true;   // 待っている間に、何か押したか、受付を離れた
    } catch (e) { if (b !== ban) deta = true; else kei = null; }
    if (!deta) hai();
  }
  // 受付を描いた後に呼ぶ（描き直しで消えた物を、そのまま載せ直す）
  function noseru(yukkuri) {
    mamoru(() => {
      const box = $('lobbybody'); if (!box || (!kei && !mono)) return;
      const art = box.querySelector('.rbart'), oki = box.querySelector('.rboki'); if (!art || !oki) return;
      if (kei && !art.querySelector('.bmkei')) {
        const h = kei.haikei, w = E('div', 'bmkei' + (h.fusagu ? ' fusagu' : '') + (h.ippai ? ' ippai' : '')), K = h.koma.map((k) => e2(kei, k.e, 'bmk'));
        const s = h.yoko.semai || h.yoko; w.style.cssText = `--haba2:${s.haba}%;--zurasu2:${s.zurasu || 0}%;--haba:${h.yoko.haba}%;--zurasu:${h.yoko.zurasu || 0}%`;
        w.append(...K); art.append(w); if (!hamaru()) { console.warn(`場面を出しません：${kei.id}（この大きさでは、切ってはいけない所が切れる）`); keiHiku(); if (noko) box.classList.add('hai'); return; } koma(h, K);
        w.append(...K); art.append(w); koma(h, K);
        if (kei.kotoba) { const p = E('p', 'rbkoto bmkoto ' + { レイ: 'rei', ココ: 'koko', ミオ: 'mio' }[kei.kotoba.dare]); p.append(E('b', '', kei.kotoba.dare), E('span', '', kei.kotoba.bun)); oki.append(p); }
        if (yukkuri) void box.offsetWidth; else w.classList.add('sugu');
        box.classList.add('bm'); basho();
      }
      if (mono && !box.querySelector('.bmoki')) {
        const o = E('div', 'bmoki');
        for (const m of mono.mono) {
          const b = E(m.osu ? 'button' : 'div', 'bmmono' + (m.ugoki ? ' u-' + m.ugoki : '')); const q = E('span', 'bmkiri'); q.append(e2(mono, m.e, '')); b.append(q); if (m.fuda) b.append(E('span', 'bmfuda', m.fuda));
          b.bm = m; if (m.osu) { const d = mono; b.type = 'button'; b.setAttribute('aria-label', m.yomi); b.addEventListener('click', () => osu(d, m)); }
          o.append(b);
        }
        box.append(o); basho(); if (yukkuri) void box.offsetWidth; o.classList.add('on');
      }
    });
  }
  const yonde = (d, n) => kaku(d.id, { yonda: [...new Set([...((yomu()[d.id] || {}).yonda || []), ...n])].slice(-40) });
  function osu(d, m) {
    const n = d.itsu.note ? noteAru(d.itsu, yomu()[d.id] || {}, IMA()).map((x) => x.id) : []; if (n.length) yonde(d, n);
    monoHiku(); mamoru(() => IKU[m.osu].iku(n));
  }
  function koma(h, K) {   // 絵を順に替える。動きを減らす設定では、最後の1枚（出来上がりの景色）だけ
    clearTimeout(komaT); const shi = shizuka(); let i = shi ? K.length - 1 : 0; const miseru = () => K.forEach((x, j) => x.classList.toggle('on', j === i)); miseru();
    if (shi || K.length < 2) return;
    const tsugi = () => { komaT = setTimeout(() => { if (!K[0].isConnected) return; if (i === K.length - 1 && !h.kurikaesu) return; i = (i + 1) % K.length; miseru(); tsugi(); }, h.koma[i].ms || 1200); }; tsugi();
  }
  // 絵が実際に描かれている四角（枠いっぱいに切った時は、枠からはみ出した所も含む）
  function egaku(g, mx = 50) { const r = g.getBoundingClientRect(), hi = g.naturalWidth ? g.naturalWidth / g.naturalHeight : g.getAttribute('width') / g.getAttribute('height') || 1.5, w = Math.max(r.width, r.height * hi), h = w / hi; return { x: r.left - (w - r.width) * mx / 100, y: r.top - (h - r.height) / 2, w, h }; }
  // 景色を、切ってはいけない所（nokosu）が全部見える所へ置く。縦の画面では、横へずらし、足りなければ高さを詰める。どうしても入らなければ false
  function hamaru() {
    const w = document.querySelector('.bmkei'), g = w && w.querySelector('img'); if (!w || !g || !kei) return true;
    const h = kei.haikei, W = innerWidth, H = innerHeight;
    if (H > W) {
      const n = h.tate.nokosu, nw = g.naturalWidth || +g.getAttribute('width'), nh = g.naturalHeight || +g.getAttribute('height'), m = h.tate.mannaka === undefined ? 50 : h.tate.mannaka;
      for (let t = h.tate.takasa; t >= 30; t--) {
        const k = H * t / 100, s = Math.max(W / nw, k / nh), iw = nw * s, y = (k - nh * s) / 2; if ((n[2] - n[0]) / 100 * iw > W || y + nh * s * n[1] / 100 < 0 || y + nh * s * n[3] / 100 > k * .86) continue;
        const x = Math.max(-iw * n[0] / 100, Math.min(W - iw * n[2] / 100, (W - iw) * m / 100)); w.style.setProperty('--takasa', t + '%'); w.mx = iw - W > .5 ? x / (W - iw) * 100 : 50; w.style.setProperty('--mannaka', w.mx.toFixed(2) + '%'); return true;
      }
      return false;
    }
    const n = h.yoko.nokosu, r = g.getBoundingClientRect(); w.mx = 50; return r.left + r.width * n[0] / 100 >= -1 && r.left + r.width * n[2] / 100 <= W + 1 && r.top + r.height * n[1] / 100 >= -1 && r.top + r.height * n[3] / 100 <= H + 1;
  }
  // 小物の場所：いま見えている部屋（景色が出ていれば、その景色）の台の上。台が無ければ、出さずに待たせる
  function basho() {
    const box = $('lobbybody'), o = box && box.querySelector('.bmoki'), bg = box && box.querySelector('.rbbg'); if (!o || !bg) return;
    const kw = kei && box.querySelector('.bmkei'), a = box.getBoundingClientRect(), z = kw ? egaku(kw.querySelector('img'), kw.mx) : egaku(bg), ba = (kw ? kei.haikei : heya) || {}, muki = innerHeight > innerWidth ? 'tate' : 'yoko', aru = [...o.children].some((b) => (ba.dai || {})[b.bm.dai]);
    box.classList.toggle('bmdai', !!kw && aru);
    for (const b of o.children) {
      const d = (ba.dai || {})[b.bm.dai], p = d && d[muki], g = b.querySelector('img'), q = b.querySelector('.bmkiri'); b.hidden = !p; if (!p) continue;
      const hi = (g.naturalWidth ? g.naturalWidth / g.naturalHeight : g.getAttribute('width') / g.getAttribute('height') || 1) / (b.bm.hira || 1), w = Math.min(z.w * p[2] / 100, z.h * p[3] / 100 * hi) * (b.bm.ookisa || 1), h = w / hi, x = z.x + z.w * p[0] / 100 - w / 2, y = z.y + z.h * p[1] / 100 - h;
      b.style.cssText = `left:${(x - a.left).toFixed(1)}px;top:${(y - a.top).toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
      const M = (d.mae || []).map((k) => ba.mae[k]), kt = M.filter((m) => m.kata), em = M.filter((m) => m.e);   // 手前の物の形に、小物を切り抜く
      q.style.clipPath = kt.length ? `path(evenodd, "M-99 -99H${(w + 99).toFixed(1)}V${(h + 99).toFixed(1)}H-99Z ${kt.map((m) => 'M' + m.kata.map(([u, v]) => `${(z.x + z.w * u / 100 - x).toFixed(1)} ${(z.y + z.h * v / 100 - y).toFixed(1)}`).join('L') + 'Z').join(' ')}")` : '';
      const u = em.map((m) => `url("${moto}${kei.id}/${m.e}${shirushi}")`), S = q.style; for (const [k, v] of Object.entries(em.length ? { image: [...u, 'linear-gradient(#000,#000)'].join(), size: [...u.map(() => `${z.w}px ${z.h}px`), '100% 100%'].join(), position: [...u.map(() => `${z.x - x}px ${z.y - y}px`), '0 0'].join(), repeat: 'no-repeat' } : { image: '', size: '', position: '', repeat: '' })) { S.setProperty('-webkit-mask-' + k, v); S.setProperty('mask-' + k, v); } if (em.length) { S.setProperty('-webkit-mask-composite', 'xor'); S.setProperty('mask-composite', 'exclude'); }
    }
    // 釦や卓の名前に少しでも掛かる物、画面からはみ出す物は、その大きさでは出さない（押し間違えを、場面の作りに任せない）
    const kan = [...box.querySelectorAll('.rboki button:not(.rbrei), .rbna, .rbkao')].filter((e) => !e.closest('[hidden]')).map((e) => e.getBoundingClientRect());
    for (const b of o.children) {
      if (b.hidden) continue;
      const r = b.getBoundingClientRect(), f = b.querySelector('.bmfuda'), n = b.type ? 48 : 0, bw = Math.max(r.width, n) / 2, bh = Math.max(r.height, n) / 2, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const T = [{ left: cx - bw, right: cx + bw, top: cy - bh, bottom: cy + bh }, ...(f ? [f.getBoundingClientRect()] : [])];
      b.hidden = T.some((t) => t.left < 0 || t.top < 0 || t.right > innerWidth || t.bottom > innerHeight || kan.some((k) => k.width && t.left < k.right && t.right > k.left && t.top < k.bottom && t.bottom > k.top));
    }
  }
  const naosu = () => mamoru(() => { if (kei && !hamaru()) keiHiku(); basho(); });
  addEventListener('resize', naosu);
  function toki05() {
    for (const d of (hon && hon.ok) || []) if (d.itsu.note && document.querySelector('.mionote')) { const n = noteAru(d.itsu, yomu()[d.id] || {}, IMA()).map((x) => x.id); if (n.length) { yonde(d, n); if (mono === d) monoHiku(); } }   // 「習う」から開いた時も、読んだ事にする
    if (!mono || !mieru()) return; mamoru(basho);
    if (!mita && mono && [...document.querySelectorAll('.bmoki.on .bmmono')].some((b) => b.offsetWidth && getComputedStyle(b).visibility === 'visible')) { mita = true; kaku(mono.id, { hi: hiduke(IMA()), kazu: 0 }); }   // 本当に見えた時に、初めて「出した」
  }
  setInterval(toki05, 500);   // 知らせの木札が後から出た時と、入ってきた釦が落ち着いた時
  // ---- 引く ----
  function keiHiku(yukkuri) { if (!kei) return; kei = null; clearTimeout(komaT); const b = $('lobbybody'), a = b ? [...b.querySelectorAll('.bmkei, .bmkoto')] : []; if (b) b.classList.remove('bm', 'bmdai'); if (mono) mamoru(basho); if (yukkuri) setTimeout(() => a.forEach((x) => x.remove()), 700); else a.forEach((x) => x.remove()); }
  function monoHiku() { mono = null; const o = document.querySelector('.bmoki'); if (o) o.remove(); }
  function owaru() { ban++; tomeru(); keiHiku(); monoHiku(); }
  function hiku() { try { owaru(); } catch (e) { /* いつもの受付のまま */ } }
  const oshita = (e) => { if (noko) return; if (e && e.target && e.target.closest && e.target.closest('.bmmono')) return; if (kei) keiHiku(true); else if (!mono) { ban++; tomeru(); } };   // 出る前に押した時は、急いでいるので出さない
  document.addEventListener('pointerdown', oshita, { passive: true, capture: true }); document.addEventListener('keydown', oshita, true);

  // 手元で見る時だけ（127.0.0.1・localhost）：?bamen=名前 で条件に関わらず出し、?toki=2026-12-30T07:00 でその時刻のつもりにする
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { const q = new URLSearchParams(location.search), t = q.get('toki'), n = q.get('bamen'); if (t) IMA = () => new Date(t); if (n) kita = async (x, hai, nokoru) => { owaru(); noko = !!nokoru; const b = ++ban, d = (await zenbu()).find((y) => y.id === n); if (!d) { console.warn('その名前の場面が無いか、書き方が違います：' + n); hai(); return; } await ehon(d); await uke(); if (b !== ban) return; if (d.haikei) kei = d; else { mono = d; mita = false; } noseru(true); if (d.haikei && !kei) { hai(); return; } if (!noko && d.haikei && d.nagasa !== 0 && !shizuka()) { await mi(d.nagasa || 7000); if (b === ban) keiHiku(true); } }; }
  setTimeout(() => hima().then(zenbu), 4000);   // 表だけ先に読む（絵は、出すと決まってから）
  return { kita: (t, hai, n, y) => { kita(t, hai, n, y).catch(hiku); }, iru: () => (kei && kei.iru) || [], noseru: () => noseru(false), shiraberu, daiMiru, eTachi, au, IKU, UGOKI, toki: (f) => { IMA = f; }, get ima() { return { kei: kei && kei.id, mono: mono && mono.id }; } };
})();
