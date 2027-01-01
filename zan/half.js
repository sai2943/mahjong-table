
(function (root) {
  'use strict';
  const RULES = { duo: 1, 'duo-bbbg': 2, zan: 3 };
  const KEY_LIVE = 'tsuki.half.live.v1', KEY_ARCH = 'tsuki.halves.v1', KEY_MAE = 'tsuki.halves.mae.v1', COLL = 'halves', CAP = 60, CAP_ALL = 300;
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const ints = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(Number.isInteger);
  const isHand = (h) => !!h && ints(h.pts, 3) && ints(h.seed, 2) && ints(h.pol, 3) && ints(h.decs) && ints(h.delta, 3) && ints(h.chip, 3) && [h.ky, h.d, h.h, h.k, h.ky2].every(Number.isInteger);
  const isHalf = (r) => !!r && r.v === 1 && typeof r.id === 'string' && !!r.id && Object.prototype.hasOwnProperty.call(RULES, r.rule) && ints([r.hs, r.kiya]) && ['open', 'done', 'void'].includes(r.st) && Array.isArray(r.hands) && r.hands.every(isHand);
  const handKey = (h) => h.seed.join('.') + ':' + h.decs.join('.') + ':' + (h.ya === undefined ? '' : h.ya);
  const isPrefix = (a, b) => a.hands.length <= b.hands.length && a.hands.every((h, i) => handKey(h) === handKey(b.hands[i]));
  const RANK = { open: 0, void: 1, done: 2 };
  // 同じ半荘が別々に進んだ時に、後から書く方へ付ける名前。中身から決めるので、awase.js の足し合わせと同じ名前になる
  const wakeNa = (id, h) => { const s = [h.seed, h.decs, h.ya].join('|'); let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619) >>> 0; return `${id}-w${n.toString(36)}`; };
  const newer = (a, b) => (isPrefix(a, b) && isPrefix(b, a) ? (RANK[b.st] > RANK[a.st] ? b : a) : isPrefix(a, b) ? b : isPrefix(b, a) ? a : null);
  // 300を超えて消す古い半荘の、まとめ。成績はこれも足して数える。手順は残さないので、局の見直しには使えない
  //   k＝[局数, 和了, 放銃]。数え方は、受付の成績 zanfuri.js の kyoku と同じ（訳もそちらに書いた）
  const hoju = (h, s) => { const d = h.delta[s]; if (h.type < 2 || d >= 0) return false; if (Number.isInteger(h.lo)) return h.lo === s; const o = h.delta.filter((x, i) => i !== s); return o.every((x) => x >= d) && (o.every((x) => x > d) || !(h.decs || []).some((c) => c >= 1000 && c < 3000)); };
  const isMae = (r) => !!r && typeof r.id === 'string' && !!r.id && Object.prototype.hasOwnProperty.call(RULES, r.rule) && (r.st === 'void' || (r.st === 'done' && [0, 1, 2].includes(r.hs) && !!r.end && ['pts', 'rank', 'score', 'chip'].every((k) => ints(r.end[k], 3)) && ints(r.k, 3)));
  function matome(r) {
    const o = { id: r.id, t: r.t, rule: r.rule, hs: r.hs, pol: r.pol, st: r.st };
    if (r.hito) o.hito = r.hito;
    if (r.st !== 'done') return copy(o);
    const k = [r.hands.length, 0, 0];
    r.hands.forEach((h) => { const d = h.delta[r.hs]; if (h.type >= 1 && d > 0) k[1]++; else if (hoju(h, r.hs)) k[2]++; });
    return copy(Object.assign(o, { end: r.end, k }));
  }
  function create(env) {
    let mae = [], maeOk = true;   // maeOk＝まとめを読めた（読めない物には上書きしない）。形の合わない1件は、数えずにそのまま持つ（書き戻す時に消さない）
    let live = null, arch = { halves: [], dirty: {} }, readOk = true, sending = null;
    // 記録を戻さない守り：受付の画面（ほかのタブ）が、この卓を開いている間に記録を足す事がある。書く直前に読み直し、替えた半荘だけを書く
    //   archRaw・liveRaw＝この卓が最後に読み書きした文字（違えば、ほかの画面が書いた）。furui＝この卓の半荘より先まで進んだ物が、もう端末にある。その後は、何も書かない
    let archRaw = null, liveRaw = null, furui = false, owari = '';
    const saki = (a, b) => newer(a, b) === b;   // b の方が先まで進んでいる
    const { store } = env;
    const mem = (p, n) => new Int32Array(env.ex.memory.buffer, p, n);
    const read = (key) => { const s = store.getItem(key); return s ? JSON.parse(s) : null; };
    // 読めない記録があっても、これから打つ分は残す
    //   読めない物は、そのままの字で別の名前（元の名前.yomenai.1〜9）へよけてから、新しく書く。前によけた物には上書きしない。よけられない時（空きが無い・9つとも埋まった）は、元の記録に触らず、何も書かない
    //   形の分からない半荘（新しい版が書いた物）は、数えずにそのまま持ち（yoso）、書く時に一緒に書き戻す
    let yoso = [], yoketa = '';
    const wakeru = (hs) => { yoso = hs.filter((x) => !isHalf(x)); return hs.filter(isHalf); };
    const hodoku = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return undefined; } };
    // 試し書き（kakeru）の空白。戻せずに残る事があるので、この塊だけを外して見る。元からあった空白には触らない
    const KUHAKU = ' '.repeat(8000), hagu = (s) => { while (s.endsWith(KUHAKU)) s = s.slice(0, -KUHAKU.length); return s; };
    function utsusu(key, raw) {
      const h = hagu(raw);
      try { for (let i = 1; i < 10; i++) { const k = `${key}.yomenai.${i}`, a = store.getItem(k); if (a == null) store.setItem(k, h); if (hagu(store.getItem(k)) === h) return true; } } catch (e) { /* 空きが無い */ }
      return false;
    }
    function yokeru(key, raw) {
      if (env.canWrite() && utsusu(key, raw)) yoketa += key === KEY_LIVE ? 'L' : 'A'; else readOk = false;
    }
    // まとめを読む。読めない物はよけて、空から始める。よけられない時は maeOk を false にし、上から書かず、古い半荘も外さない
    function maeYomu() {
      let raw = null; try { raw = store.getItem(KEY_MAE); } catch (e) { maeOk = false; return; }
      const m = hodoku(raw); if (m === null) return;
      if (m && Array.isArray(m.halves)) { maeOk = true; const aru = new Set(m.halves.map((x) => x && x.id)); mae = m.halves.concat(mae.filter((x) => x && !aru.has(x.id))); return; }
      maeOk = false; if (env.canWrite() && utsusu(KEY_MAE, raw)) { try { store.removeItem(KEY_MAE); maeOk = true; if (!yoketa.includes('A')) yoketa += 'A'; } catch (e) { /* 消せない時は、触らない */ } }
    }
    function load() {
      maeYomu();
      try {
        archRaw = store.getItem(KEY_ARCH); liveRaw = store.getItem(KEY_LIVE);
        const a = hodoku(archRaw), l = hodoku(liveRaw);
        if (a && Array.isArray(a.halves)) arch = { halves: wakeru(a.halves), dirty: a.dirty && typeof a.dirty === 'object' ? a.dirty : {} };
        else if (a !== null) yokeru(KEY_ARCH, archRaw);
        if (l && isHalf(l.half) && l.cur && ints(l.cur.decs) && ints(l.cur.seed, 2) && ints(l.cur.pol, 3)) { live = l; const g = Array.isArray(l.cur.sugs) ? l.cur.sugs : []; l.cur.sugs = l.cur.decs.map((x, i) => (Number.isInteger(g[i]) ? g[i] : -1)); }   // おすすめの手の控えだけが欠けている時は、分からない（-1）として続ける。打った手は decs に全部ある
        else if (l !== null) yokeru(KEY_LIVE, liveRaw);
      } catch (e) { readOk = false; }
      if (live && live.nk) {
        const nk = (Array.isArray(live.nk) ? live.nk : []).filter(isHalf);
        nk.forEach((r) => { const i = arch.halves.findIndex((x) => x.id === r.id); if (i < 0) arch.halves.push(r); else if (newer(arch.halves[i], r) === r) arch.halves[i] = r; });
        delete live.nk;
        if (!put(KEY_ARCH, arch)) nokori = nk;
        saveLive();
      }
      if (live && mae.some((r) => r && r.id === live.half.id) && !arch.halves.some((r) => r.id === live.half.id)) { live = null; saveLive(); }   // もう終えて、まとめに移った半荘の打ちかけ
      if (!live) return null;
      const kept = arch.halves.find((r) => r.id === live.half.id), n = kept && newer(live.half, kept);
      if (n && n !== live.half && n === kept) {
        live = kept.st === 'open' ? { half: copy(kept), cur: null } : null;
        if (live) live.cur = freshHand(live.half);
        saveLive();
      }
      if (live && yoketa.includes('A')) kaketa = saishin() && put(KEY_ARCH, arch);   // 続きから打つ時も、よけた後の記録をここで作って確かめる
      return live;
    }
    const mayWrite = () => readOk && !furui && env.canWrite();
    function put(key, v) {
      if (!mayWrite()) return false;
      try { const s = v === null ? null : JSON.stringify(key === KEY_ARCH && yoso.length ? Object.assign({}, v, { halves: yoso.concat(v.halves) }) : v); if (s === null) store.removeItem(key); else { store.setItem(key, s); if (store.getItem(key) !== s) return false; } if (key === KEY_ARCH) archRaw = s; if (key === KEY_LIVE) liveRaw = s; return true; } catch (e) { return false; }
    }
    // 記録に書けなかった半荘は、打ちかけの控えに添えておき、次に開いた時に記録へ戻す（空きが足りない時に、終わった半荘を失わない）
    let nokori = [];
    const maeKaku = () => maeOk && put(KEY_MAE, { v: 1, halves: mae });   // put は、書いた後に読み戻して、同じ字の時だけ true
    // これまでの全部：消した分のまとめと、残っている半荘。古い順
    const zenbu = () => { const a = new Set(arch.halves.map((r) => r.id)); return mae.filter((r) => isMae(r) && !a.has(r.id)).concat(arch.halves); };
    function furuiNi() { furui = true; if (env.furui) env.furui(); return false; }
    // 端末の記録を読み直す。書けていない半荘（nokori）は足す。読めない時は false（上書きしない）
    function saishin() {
      if (!mayWrite()) return false;
      try {
        const raw = store.getItem(KEY_ARCH);
        maeYomu();
        if (raw === archRaw || raw === null) return true;
        const a = JSON.parse(raw); if (!a || !Array.isArray(a.halves)) return false;
        const hs = wakeru(a.halves), dirty = Object.assign({}, a.dirty && typeof a.dirty === 'object' ? a.dirty : {}); hs.forEach((x) => { if (arch.dirty[x.id]) dirty[x.id] = arch.dirty[x.id]; });
        arch = { halves: hs, dirty }; archRaw = raw; nokori = nokori.filter((r) => ireru(r));
        return true;
      } catch (e) { return false; }
    }
    // 半荘を1つ入れる。別々に進んでいたら名前を替えて両方残す。もう先まで進んだ物があれば、入れずに null
    function ireru(half) {
      for (let x; (x = arch.halves.find((r) => r.id === half.id)) && !newer(x, half);) { const moto = half.id; half.id = wakeNa(moto, half.hands[half.hands.findIndex((h, k) => handKey(h) !== handKey(x.hands[k]))]); half.from = moto; }
      const i = arch.halves.findIndex((r) => r.id === half.id), r = copy(half); if (i >= 0 && saki(half, arch.halves[i]) || i < 0 && mae.some((x) => x && x.id === half.id)) return null;
      if (i < 0) arch.halves.push(r); else arch.halves[i] = r;
      return r;
    }
    // ほかの画面が書いた打ちかけ。この卓が最後に読み書きした物のままなら null（読めない打ちかけは、無い物とする）
    function hokano() { try { const raw = store.getItem(KEY_LIVE), l = raw === liveRaw ? null : JSON.parse(raw); return l && isHalf(l.half) ? l : null; } catch (e) { return null; } }
    // 同じ半荘の打ちかけ l が、この卓の打ちかけに全部入っているか。入っていない（別の配牌、別の手、先の局）なら、上書きすると消える。hikae.js の kaeteYoi と同じ線
    function haitteru(l) {
      const p = live.half.hands.length, q = l.half.hands.length, c = l.cur || {}, d = ints(c.decs) ? c.decs : [], m = live.cur; if (!isPrefix(l.half, live.half)) return false;
      return p > q || ['seed', 'pol', 'mn'].every((k) => String(c[k]) === String(m[k])) && d.length <= m.decs.length && d.every((x, i) => x === m.decs[i]) || !d.length && m.decs.length > 0;
    }
    // 打ちかけの置き場を、ほかの画面が替えていて、この卓の物で上書きしてはいけないか
    function yokodori() {
      const l = hokano(); try { if (store.getItem(KEY_LIVE) === liveRaw) return false; } catch (e) { /* 下で見る */ }
      if (l && (live ? l.half.id !== live.half.id || !haitteru(l) : l.half.id !== owari)) return true;
      if (!live || !saishin()) return false;
      const x = arch.halves.find((r) => r.id === live.half.id); return x ? saki(live.half, x) : mae.some((r) => r && r.id === live.half.id);
    }
    const saveLive = () => (mayWrite() && yokodori() ? (live ? furuiNi() : true) : put(KEY_LIVE, live && nokori.length ? Object.assign({}, live, { nk: nokori }) : live));
    function keep(half) {
      const yometa = saishin(), r = ireru(half); if (!r) return furuiNi();
      if (r.o) arch.dirty[r.id] = (arch.dirty[r.id] || 0) + 1;
      let over = arch.halves.length - CAP;
      if (over > 0) arch.halves = arch.halves.filter((x) => !(over > 0 && x.o && !arch.dirty[x.id] && x.id !== half.id && over--));
      over = arch.halves.length - CAP_ALL;
      let uchi = null, hiki = () => {};
      if (yometa && over > 0 && maeOk) {
        const maeMoto = store.getItem(KEY_MAE), archMoto = archRaw, kiru = arch.halves.filter((x) => x.id !== half.id && x.st !== 'open').slice(0, over), iru = new Set(mae.filter((x) => x && !(x.st === 'void' && kiru.some((y) => y.id === x.id && y.st === 'done'))).map((x) => x.id)), moto = mae;   // 途中の半荘は、まとめに出来ないので外さない
        mae = mae.filter((x) => !x || iru.has(x.id) || !kiru.some((y) => y.id === x.id)).concat(kiru.filter((x) => !iru.has(x.id)).map(matome));   // 中断と書いたまとめがあっても、終わった形の記録が後から来ていれば、そちらに替える
        // まとめを先に書き、残った事を確かめてから、古い半荘を外す（途中で切れても、同じ半荘は二度数えない＝zenbu）。書けない時は、打ちかけの控えを少しの間だけ外して、もう一度。それでもだめなら外さない（300を超えたまま残し、次の局でまた試す）
        let mk = maeKaku(); if (!mk && (uchi = hazusu()) !== null) { mk = maeKaku(); if (!mk) { modosu(uchi); uchi = null; } }
        // 打ちかけが元の所へ入らなかった時：記録、まとめ、打ちかけの順に、外す前の字へ戻す（前の記録と新しいまとめは、さっき一緒に入っていた。途中で閉じても、古い半荘はどちらかにある）。この局は書けなかった事にする。控えの打ちかけには、この局の手が全部ある
        hiki = () => { try { if (archMoto === null) store.removeItem(KEY_ARCH); else store.setItem(KEY_ARCH, archMoto); archRaw = archMoto; if (maeMoto === null) store.removeItem(KEY_MAE); else store.setItem(KEY_MAE, maeMoto); } catch (e) { /* 前に入っていた字なので、入る */ } mae = moto; arch.halves = kiru.concat(arch.halves); modosu(uchi); };
        if (mk) { arch.halves = arch.halves.filter((x) => !kiru.includes(x)); kiru.forEach((x) => { delete arch.dirty[x.id]; }); } else mae = moto;
      }
      let ok = yometa && put(KEY_ARCH, arch); if (uchi !== null && !(ok && modosu(uchi))) { ok = false; hiki(); }
      if (ok) nokori = []; else if (half.st !== 'open') nokori = nokori.filter((x) => x.id !== half.id).concat(r);
      return ok;
    }
    // 打ちかけの控えを外して、空きを作る。外した字を返す。この卓が書いた物でない時と、元の字を書き戻せない時は、外さずに null
    function hazusu() { try { const raw = store.getItem(KEY_LIVE); if (raw === null || raw !== liveRaw) return null; store.setItem(KEY_LIVE, raw); return put(KEY_LIVE, null) ? raw : null; } catch (e) { return null; } }
    function modosu(raw) { try { store.setItem(KEY_LIVE, raw); liveRaw = raw; return true; } catch (e) { return false; } }   // 空けた所へほかの物を書いた後は、入らない事がある
    // 記録に書けない時：打ちかけの控え（同じ半荘が入っている）を外して空きを作り、もう一度書く。だめなら控えを戻す
    function akete() {
      if (!saishin()) return false;
      const raw = hazusu(), ok = put(KEY_ARCH, arch);
      if (ok) nokori = []; else if (raw !== null) modosu(raw);
      return ok;
    }
    function condOf(half) {
      const p = half.hands[half.hands.length - 1];
      return p ? copy(p.next) : { ky: 0, d: half.kiya, h: 0, k: 0, pts: null };
    }
    const freshHand = (half) => ({ seed: [env.rand(), env.rand()], decs: [], sugs: [], pol: half.pol.slice(), mn: half.mn });
    function enter() {
      if (!live) return false;
      const { half, cur } = live, { ex } = env, c = condOf(half);
      ex.api_set_rule(RULES[half.rule]);
      if (!c.pts) c.pts = [0, 1, 2].map(() => mem(ex.api_extra(), 3)[2]);
      return play(c, cur, half.hs);
    }
    function play(c, h, hs) {
      const { ex } = env;
      for (let i = 0; i < 3; i++) if (!ex.api_set_policy(i, h.pol[i])) return false;
      ex.api_set_open3_compat(0);
      ex.api_set_manual_north(h.mn);
      if (!ex.api_set_table(c.pts[0], c.pts[1], c.pts[2], c.ky)) return false;
      ex.api_hand_start(h.seed[0], h.seed[1], c.d, c.h, c.k, hs);
      if (!h.decs.length) return true;
      mem(ex.api_decs(), h.decs.length).set(h.decs);
      return ex.api_set_ndecs(h.decs.length) >= 0 && mem(ex.api_state(), 52)[51] === h.decs.length;
    }
    const leave = () => { env.ex.api_set_rule(0); };
    // 本当に使う名前へ、半荘1つ分ほど長くして書けるか（空白を足すだけなので、途中で閉じても同じ中身として読める）。試した後は元の字に戻す
    function kakeru(key) {
      let s = null; try { s = store.getItem(key); } catch (e) { return false; }
      const t = (s === null ? 'null' : hagu(s)) + KUHAKU; let ok = false; try { store.setItem(key, t); ok = store.getItem(key) === t; } catch (e) { /* 書けない */ }
      try { if (s === null) { if (store.getItem(key) === t) store.removeItem(key); } else if (store.getItem(key) === t) store.setItem(key, s); } catch (e) { ok = false; }
      try { if (store.getItem(key) === t) { if (key === KEY_ARCH && archRaw === s) archRaw = t; if (key === KEY_LIVE && liveRaw === s) liveRaw = t; } } catch (e) { /* 読めない */ } return ok;   // 戻せずに残った物は、この卓が書いた物と覚える（ほかの画面が書いた物と間違えない）
    }
    let kaketa = true;   // 始めたばかりの半荘を、本当に保存できたか
    // いまから打つ半荘を、この端末に残せないか。yomenai＝記録を読めず、取っておく事もできない、aki＝打ちかけと半荘1つ分の空きが無い、kakenai＝空きはあるのに、記録と打ちかけの置き場へ書けない、空の字＝残せる（ほかの画面が書き手の時も、ここでは止めない）
    function nokoranai() {
      if (!env.canWrite() || furui) return ''; if (!readOk) return 'yomenai'; const k = KEY_LIVE + '.tameshi';
      try { store.setItem(k, 'x'.repeat(8000)); } catch (e) { return 'aki'; } finally { try { store.removeItem(k); } catch (e) { /* 次に試す時に消える */ } } return [KEY_ARCH, KEY_LIVE].every(kakeru) ? '' : 'kakenai';
    }
    function begin(o) {
      if (live || !Object.prototype.hasOwnProperty.call(RULES, o.rule)) return false;
      const half = { v: 1, id: env.now().replace(/[^0-9]/g, '').slice(0, 14) + '-' + (env.rand() >>> 0).toString(36), rule: o.rule, hs: o.hs, kiya: o.kiya, t: env.now(), st: 'open', pol: o.pol.slice(), mn: o.mn | 0, hands: [] };
      if (Array.isArray(o.hito)) half.hito = o.hito.slice();   // だれと打ったか（席の番号の順）。打ち方の番号は、後で替わる事がある
      if (env.owner()) half.o = env.owner();
      live = { half, cur: freshHand(half) };
      kaketa = !env.canWrite() || (saveLive() && (!yoketa.includes('A') || (saishin() && put(KEY_ARCH, arch))));   // 読めない記録をよけた後は、新しい記録もここで作って確かめる
      return enter();
    }
    const status = () => mem(env.ex.api_state(), 1)[0];
    function decide(code, sug) {
      const st = env.ex.api_decide(code);
      if (st < 0) return st;
      live.cur.decs.push(code); live.cur.sugs.push(sug === undefined ? -1 : sug);
      saveLive();
      return st;
    }
    // 打ちかけの局だけを取り消して、同じ局を配り直す
    function haiRe() { if (!live) return false; const mae = live.cur; live.cur = freshHand(live.half); if (!enter()) { live.cur = mae; return false; } saveLive(); return true; }   // 始められると分かってから控えを書き替える
    function undo() {
      if (!live.cur.decs.length) return status();
      live.cur.decs.pop(); live.cur.sugs.pop();
      const st = env.ex.api_undo();
      saveLive();
      return st;
    }
    function sync(decs, sugs, ui) {
      if (!live) return false;
      live.cur.decs = decs.slice(); live.cur.sugs = sugs.slice();
      if (ui) live.cur.ui = copy(ui);
      return saveLive();
    }
    const halfOf = (kiya, yame) => {
      const a = Array.from(mem(env.ex.api_half(kiya, yame), 16));
      return { ok: a[0] === 1, over: a[1] === 1, yameOk: a[2] === 1, pts: a.slice(3, 6), ky: a[6], d: a[7], h: a[8], k: a[9], rank: a.slice(10, 13), score: a.slice(13, 16) };
    };
    const askYame = () => status() === 0 && condOf(live.half).d === live.half.hs && halfOf(live.half.kiya, 0).yameOk;
    function next(yame) {
      if (!live || furui || status() !== 0) return null;
      const { half, cur } = live, c = condOf(half), x = Array.from(mem(env.ex.api_extra(), 21)), s = Array.from(mem(env.ex.api_state(), 43));
      const mine = c.d === half.hs, ans = mine ? (yame ? 1 : 0) : 2, r = halfOf(half.kiya, ans);
      if (!r.ok) return null;
      const rec = { ky: c.ky, d: c.d, h: c.h, k: c.k, ky2: s[37], pts: c.pts || x.slice(9, 12), seed: cur.seed, pol: cur.pol, mn: cur.mn, decs: cur.decs, sugs: cur.sugs, e: env.ver, delta: s.slice(40, 43), chip: x.slice(12, 15), type: s[30] };
      if (rec.type >= 2) rec.lo = s[34];   // 放銃した席。点の増減だけでは、リーチ棒と同じ額の時に決まらない
      if (r.yameOk) rec.ya = r.over ? 1 : 0;
      if (!r.over) rec.next = { ky: r.ky, d: r.d, h: r.h, k: r.k, pts: r.pts };
      // 確かめてから書く：この結果を見ている間に、ほかの画面（受付の「ファイルから記録を戻す」など）が、同じ半荘を替えていないか
      const l = mayWrite() && saishin() ? hokano() : null, x0 = arch.halves.find((h) => h.id === half.id), onaji = l && l.half.id === half.id && !haitteru(l);
      if (mayWrite() && x0 && x0.st !== 'open' && saki(half, x0) && x0.hands.length === half.hands.length) { furuiNi(); return null; }   // もう終えた半荘を、続きに戻さない
      half.hands.push(rec);
      if (onaji && isPrefix(half, l.half)) { half.hands.pop(); furuiNi(); return null; }   // この局は、もう向こうにも入っていて、その先が打たれている
      if (onaji) { const moto = half.id; half.id = wakeNa(moto, half.hands[half.hands.findIndex((h, i) => !l.half.hands[i] || handKey(h) !== handKey(l.half.hands[i]))]); half.from = moto; }   // 別々に進んだ：この卓の分は別の名前で残し、向こうの打ちかけはそのまま
      if (r.over) {
        const chip = [0, 1, 2].map((i) => half.hands.reduce((a, h) => a + h.chip[i], 0));
        half.st = 'done';
        half.end = { pts: r.pts, rank: r.rank, score: r.score, chip, why: rec.ya ? 'やめ' : x.slice(15, 18).some((v) => v) ? '飛び' : '最後の局' };
      }
      let saved = keep(half);
      if (furui) { half.hands.pop(); half.st = 'open'; delete half.end; return null; }
      if (!saved && r.over) saved = akete();
      if (r.over) owari = half.id;
      live = r.over ? null : { half, cur: freshHand(half) };
      if (saved || !r.over) saveLive();   // 書けなかった半荘の打ちかけは消さない（開き直すと、最後の局の結果から続けられる）
      if (furui) return null;
      if (live) enter();
      return { over: r.over, end: half.end || null, half, saved };
    }
    function abandon() {
      if (!live || furui) return false;
      if (mayWrite() && yokodori()) return furuiNi();
      live.half.st = 'void';
      if (live.half.hands.length) keep(live.half);
      if (furui) { live.half.st = 'open'; return false; }
      if (nokori.length && !(saishin() && put(KEY_ARCH, arch)) && !akete()) { const id = live.half.id, r = arch.halves.find((x) => x.id === id); live.half.st = 'open'; if (r) r.st = 'open'; nokori = nokori.filter((x) => x.id !== id); return false; }   // 前の半荘をまだ書けない
      nokori = []; owari = live.half.id;
      live = null;
      return saveLive();
    }
    function verify(half, i) {
      if (!isHalf(half)) return false;
      const { ex } = env;
      ex.api_set_rule(RULES[half.rule]);
      const p0 = mem(ex.api_extra(), 3)[2];
      let c = { ky: 0, d: half.kiya, h: 0, k: 0, pts: [p0, p0, p0] };
      for (let n = 0; n < half.hands.length; n++) {
        const h = half.hands[n];
        if (!c || c.ky !== h.ky || c.d !== h.d || c.h !== h.h || c.k !== h.k || c.pts.join() !== h.pts.join()) return false;
        if (!play(c, h, half.hs) || status() !== 0) return false;
        const s = mem(ex.api_state(), 43), x = mem(ex.api_extra(), 15);
        if ([0, 1, 2].some((q) => s[40 + q] !== h.delta[q] || x[12 + q] !== h.chip[q]) || s[37] !== h.ky2) return false;
        const r = halfOf(half.kiya, h.ya ? 1 : 0);
        if (r.yameOk !== (h.ya !== undefined)) return false;
        if (n === i) return true;
        if (r.over) return n === half.hands.length - 1 && half.st === 'done' && !!half.end && ['pts', 'rank', 'score'].every((k) => half.end[k].join() === r[k].join());
        c = { ky: r.ky, d: r.d, h: r.h, k: r.k, pts: r.pts };
      }
      return half.st !== 'done';
    }
    function send() {
      if (sending) return sending;
      sending = (async () => {
        let sent = 0;
        const d0 = env.db();
        if (!d0 || !mayWrite()) return sent;
        for (const id of Object.keys(arch.dirty)) {
          const mine = () => arch.halves.find((r) => r.id === id && r.o === d0.owner);
          for (let t = 0; t < 4 && mine(); t++) {
            const ref = d0.doc(COLL + '/' + id), cur = await ref.get();
            if (env.db() !== d0 || !saishin()) return sent;
            if (!mine()) break;
            const seen = arch.dirty[id], m = copy(mine()), v = cur.exists ? cur.data() : null;
            if (cur.exists && !isHalf(v)) break;
            const w = v ? newer(v, m) : m;
            if (w === null) { split(id); break; }
            if (w !== v && !(await ref.setIf(w, cur.exists ? cur.ver : undefined))) continue;
            if (w === v && !(live && live.half.id === id)) { arch.halves[arch.halves.findIndex((r) => r.id === id)] = copy(v); }
            if (arch.dirty[id] === seen) delete arch.dirty[id];
            put(KEY_ARCH, arch);
            sent++;
            break;
          }
        }
        return sent;
      })().finally(() => { sending = null; });
      return sending;
    }
    function split(id) {
      const r = arch.halves.find((x) => x.id === id), nid = id + '-' + (env.rand() >>> 0).toString(36);
      r.id = nid; r.from = id;
      delete arch.dirty[id]; arch.dirty[nid] = 1;
      if (live && live.half.id === id) { live.half.id = nid; live.half.from = id; saveLive(); }
      put(KEY_ARCH, arch);
    }
    function stats(rule, list) {
      const all = (list || zenbu()).filter((r) => r.rule === rule), done = all.filter((r) => r.st === 'done'), sum = (f) => done.reduce((a, r) => a + f(r), 0);
      return { n: done.length, quit: all.filter((r) => r.st === 'void').length, ranks: [0, 1, 2].map((k) => sum((r) => (r.end.rank[r.hs] === k ? 1 : 0))), rank: done.length ? sum((r) => r.end.rank[r.hs] + 1) / done.length : null, score: sum((r) => r.end.score[r.hs]), chip: sum((r) => r.end.chip[r.hs]) };
    }
    return { load, begin, haiRe, enter, leave, status, sync, decide, undo, askYame, next, abandon, verify, send, stats, live: () => live, halves: () => arch.halves, zenbu, unsent: () => Object.keys(arch.dirty).length, readOk: () => readOk, nokoranai, kaketa: () => kaketa, yoketa: () => yoketa, furui: () => furui };
  }
  const api = { create, isHalf, newer, RULES, COLL, KEY_LIVE, KEY_ARCH, KEY_MAE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HALVES = api;
})(typeof window !== 'undefined' ? window : globalThis);
