// 控え：ホーム画面の登録を入れ直した時や、端末の保存が消えた時も、成績が戻るようにする
//   五等の局は app.js が前から保存先（logs）へ送っている。ここでは、端末の中にしか無かった物（ザンと DUO の半荘、印とメモ、習うの続き、設定、打ちかけ）を、同じ保存先の、同じ人だけが読める行へ控える
//   ・受付（web/）：つながった時に、先に保存先を読んで端末と足し合わせ（awase.js）、その後で、替わった物だけを送る。読めなかった時は、何も送らない
//   ・卓（zan/・duo/）：1局終わるたびに、その半荘だけを送る。端末の記録には触らない
//   行の形：coll＝hikae.zan・hikae.duo（id＝半荘の名前、data＝半荘そのまま。古い半荘はまとめ）、hikae.oki（id＝保存の名前、data＝{ v：中身の文字, t }）
//   空の端末が、保存先の記録を空で上書きする道は無い：半荘の行は、端末に有る物を足すか進めるだけで、消さない
window.HIKAE = (() => {
  'use strict';
  const KEY = 'tsuki.hikae.v1', SHIRASE = 'tsuki.hikae.shirase', URL0 = 'https://amcgciobmvhnmggpnuqw.supabase.co', KAGI = 'sb_publishable_lEW-BXXu7nwZ8J3COFFJJA_AdUmSFUK';
  const HAN = { zan: ['tsuki.halves.v1', 'tsuki.half.live.v1', 'tsuki.halves.mae.v1'], duo: ['tsuki.duo.halves.v1', 'tsuki.duo.half.live.v1', 'tsuki.duo.halves.mae.v1'] }, NOKOSU = 300;   // NOKOSU＝half.js の CAP_ALL
  const GO = 'rocket5.table.archive.v1', GL = 'rocket5.table.v1', KIROKU = [HAN.zan[0], HAN.zan[2], HAN.duo[0], HAN.duo[2]], LIVE = [HAN.zan[1], HAN.duo[1]];
  const SHIRUSHI = ['tsuki.shirushi.v1', 'tsuki.ichida.v1', 'tsuki.shirabe', 'tsuki.duo.shirabe'];   // 1件ずつ足し合わせる物
  const MANABU = ['tsuki.shiori.v1', 'tsuki.kougi.zan.v1', 'tsuki.mondai.zan.v1', 'tsuki.kyohon.zan.v1', 'tsuki.kyohon.zan.v2', 'tsuki.keiko.v1', 'tsuki.jugyou.v1', 'tsuki.jouken.v1', 'tsuki.gomon.zan.v1', 'tsuki.hajimete.v1', 'tsuki.hajimete.sotsu.v1', 'tsuki.bamen', 'tsuki.robi.oboe', 'rocket5_mio_read', 'rocket5_mio_quiz', 'rocket5_drill'];   // 習うの続き：解いた所・読んだ所は、両方の分を残す
  // 控えない物：ログインの印、自分の覚え、ほかの所で送る物（五等の局と持ち主）、端末ごとの印、作り直せる計算の控え、別のログインの人の打ちかけ
  const NAI = new Set([KEY, GO, ...KIROKU, 'tsuki.nushi.v1', 'tsuki.app.v1', 'tsuki.hikkoshi.v1', 'tsuki.naoshi.v1', 'tsuki.duo.naoshi.v1', 'tsuki.kuse.zan.v1', 'tsuki.minaosi.zan.v1', 'tsuki.oto.keshi', 'rocket5_kai', 'rocket5_evw', 'rocket5_engfail', 'rocket5_bg', 'tsuki.zan.fail', 'tsuki.duo.fail', 'tsuki.zan.yoru.v1']);
  const nozoku = (k) => NAI.has(k) || k.startsWith('mj_auth') || k.startsWith(GL + '.'), OKISA = 200000;
  const LS = localStorage, SET = Storage.prototype.setItem, yo = (s) => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }, retsu = (s, na) => { const v = yo(s); return v && Array.isArray(v[na]) ? v[na].filter((x) => x && typeof x === 'object') : []; };
  const IRANU = { zan: 'X', duo: 'Y' };   // 端末に入れない物の印。DUO の x・X は、古い半荘のまとめを持たない前の版が「置き切れない」と付けた物が混ざるので、もう一度だけ読む
  const moto = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const yomuZ = () => { const z = yo(LS.getItem(KEY)) || {}; return { v: 1, me: z.me || '', at: z.at || '', zan: z.zan || {}, duo: z.duo || {}, oki: z.oki || {} }; };
  const kakuZ = (z) => { try { LS.setItem(KEY, JSON.stringify(z)); return true; } catch (e) { return false; } };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + '.' + s.length; };
  const jirushi = (r) => (Array.isArray(r.hands) ? `${r.st}:${r.hands.length}` : 'm');
  // 控えの印 a より、b が先まで進んでいるか。進んでいない物（古い画面が書いた、途中へ戻った物）は送らない。分からない時（X・Y）も送らず、先に読む。m＝控えはまとめだけ
  const susumi = (a, b) => { const p = /^(open|void|done):(\d+)$/.exec(a), q = /^(open|void|done):(\d+)$/.exec(b), R = { open: 0, void: 1, done: 2 }; if (a === 'm') return !!q && q[1] === 'done'; return !!p && !!q && (+q[2] > +p[2] || (+q[2] === +p[2] && R[q[1]] > R[p[1]])); };
  // 半荘の形。half.js の isHalf・isMae と同じ線で見る。合わない物を1つでも端末へ入れると、卓が記録の全部を書かなくなるので、入れない・送らない
  const RULE = { zan: ['duo', 'duo-bbbg', 'zan'], duo: ['duo', 'duo-bbbg', 'zan', 'duo-g', 'duo-25'] }, ints = (a, n) => Array.isArray(a) && (n === undefined || a.length === n) && a.every(Number.isInteger);
  const isHand = (h) => !!h && ints(h.pts, 3) && ints(h.seed, 2) && ints(h.pol, 3) && ints(h.decs) && ints(h.delta, 3) && ints(h.chip, 3) && [h.ky, h.d, h.h, h.k, h.ky2].every(Number.isInteger);
  const isHalf = (r, c) => !!r && r.v === 1 && typeof r.id === 'string' && !!r.id && RULE[c].includes(r.rule) && ints([r.hs, r.kiya]) && ['open', 'done', 'void'].includes(r.st) && Array.isArray(r.hands) && r.hands.every(isHand);
  const isMae = (r, c) => !!r && typeof r.id === 'string' && !!r.id && RULE[c].includes(r.rule) && (r.st === 'void' || (r.st === 'done' && [0, 1, 2].includes(r.hs) && !!r.end && ['pts', 'rank', 'score', 'chip'].every((k) => ints(r.end[k], 3)) && ints(r.k, 3)));
  const yoi = (r, c) => /^[\w.-]{1,120}$/.test(r && r.id) && (r.hands !== undefined ? isHalf(r, c) : isMae(r, c));
  const yoiLive = (s, c) => { const l = yo(s); return !!l && isHalf(l.half, c) && !!l.cur && ints(l.cur.decs) && ints(l.cur.seed, 2) && ints(l.cur.pol, 3); };
  // 打ちかけ a（この端末）で、控えの b を替えて良いか。同じ半荘の同じ局なら、b の手の続きまで打っている時だけ。b が先へ進んでいる時、別の配牌で打ち始めている時、半荘が別々に進んだ時は、b を残す
  //   ほかの半荘の打ちかけは、後から打っている方にする（置き場は1つ）
  const teban = (h) => `${h.seed}:${h.decs}:${h.ya === undefined ? '' : h.ya}`;
  const kaeteYoi = (a, b, c) => {
    if (!yoiLive(b, c)) return true; const x = yo(a), y = yo(b), p = x.half.hands, q = y.half.hands; if (x.half.id !== y.half.id) return true;
    if (p.length < q.length || q.some((h, i) => teban(h) !== teban(p[i]))) return false;
    return p.length > q.length || !y.cur.decs.length || (['seed', 'pol', 'mn'].every((k) => String(x.cur[k]) === String(y.cur[k])) && x.cur.decs.length >= y.cur.decs.length && y.cur.decs.every((d, i) => d === x.cur.decs[i]));
  };
  const uchiChu = (v) => !!v && v.inHand !== false && Array.isArray(v.decs) && v.decs.length > 0;   // 五等の打ちかけが、1手でも打ってある
  // 記録の字が、途中で切れるなどして読めないか。読めない物は送らない（控えの無事な物を、読めない字で替えない）
  const kowareta = (k) => { const s = LS.getItem(k), v = s && yo(s); return !!s && s.trim() !== 'null' && !(v && Array.isArray(v.halves)); };

  // ---- 保存先とのやりとり ----
  const auth = () => { const a = yo(LS.getItem('mj_auth')); return a && a.access_token && a.user && a.user.id ? { t: a.access_token, u: a.user.id, k: +a.expires_at || 0 } : null; };
  let sb = null;
  async function tok(u) {   // ログインの印が切れていたら、更新してから使う
    let a = auth();
    if (a && a.k * 1000 < Date.now() + 60000) {
      if (window.mjBackend && window.mjBackend.configured()) await window.mjBackend.user();
      else {
        if (!sb) {
          if (!window.supabase) await new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'; s.onload = ok; s.onerror = () => ng(new Error('lib')); document.head.appendChild(s); });
          sb = window.supabase.createClient(URL0, KAGI, { auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'mj_auth',
            storage: { getItem: (k) => LS.getItem(k), setItem: (k, v) => SET.call(LS, k, v), removeItem: () => {} } } });   // 卓の頁は、ログインの印を書けない（zan.js の守り）。更新した印を残せないと次から入れなくなるので、守りの前の書き方で残す。消すのは受付に任せる
        }
        await sb.auth.getSession();
      }
      a = auth();
    }
    if (!a || (u && a.u !== u)) throw new Error('ログインが無いか、替わった');
    return a;
  }
  async function yobu(u, how, q, body, prefer) {
    const a = await tok(u), h = { apikey: KAGI, Authorization: 'Bearer ' + a.t }; if (body) h['Content-Type'] = 'application/json'; if (prefer) h.Prefer = prefer;
    const r = await fetch(`${URL0}/rest/v1/docs?${q}`, { method: how, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    if (r.status === 409) return null;
    if (!r.ok) throw new Error('保存先 ' + r.status);
    return r.json();
  }
  const E = encodeURIComponent, doko = (u, c) => `owner=eq.${u}&coll=eq.${c}`;
  async function ichiran(u, c) {   // 名前と版だけ。中身は、替わった物だけを後で読む
    const o = {}; for (let i = 0; ; i += 1000) { const r = await yobu(u, 'GET', `select=id,updated_at&${doko(u, c)}&order=id&limit=1000&offset=${i}`); r.forEach((x) => { o[x.id] = x.updated_at; }); if (r.length < 1000) return o; }
  }
  async function toru(u, c, ids, n) { const o = {}; for (let i = 0; i < ids.length; i += n) (await yobu(u, 'GET', `select=id,data,updated_at&${doko(u, c)}&id=in.(${E(ids.slice(i, i + n).map((x) => `"${x}"`).join())})`)).forEach((x) => { o[x.id] = x; }); return o; }
  // 新しい行を足す。もう有る行には触らない。足せた行の版を返す
  async function tasuGyo(u, c, L) { const o = {}, at = new Date().toISOString(), r = await yobu(u, 'POST', 'on_conflict=owner,coll,id&select=id,updated_at', L.map(([id, data]) => ({ owner: u, coll: c, id, data, updated_at: at })), 'resolution=ignore-duplicates,return=representation'); (r || []).forEach((x) => { o[x.id] = x.updated_at; }); return o; }
  // 読んだ時の版のままの時だけ替える。その間にほかの端末が書いていたら null
  async function kaeru(u, c, id, data, ver) { const at = new Date(Math.max(Date.now(), (Date.parse(ver) || 0) + 1)).toISOString(), r = await yobu(u, 'PATCH', `${doko(u, c)}&id=eq.${E(id)}&updated_at=eq.${E(ver)}&select=updated_at`, { data, updated_at: at }, 'return=representation'); return r && r[0] ? r[0].updated_at : null; }

  // ---- 足し合わせ（端末の中だけで済む所） ----
  const hoju = (h, s) => { const d = h.delta[s]; if (h.type < 2 || d >= 0) return false; if (Number.isInteger(h.lo)) return h.lo === s; const o = h.delta.filter((x, i) => i !== s); return o.every((x) => x >= d) && (o.every((x) => x > d) || !(h.decs || []).some((c) => c >= 1000 && c < 3000)); };
  function matome(r) {   // half.js の matome と同じ
    const o = { id: r.id, t: r.t, rule: r.rule, hs: r.hs, pol: r.pol, st: r.st }; if (r.hito) o.hito = r.hito; if (r.st !== 'done') return o;
    const k = [r.hands.length, 0, 0]; r.hands.forEach((h) => { const d = h.delta[r.hs]; if (h.type >= 1 && d > 0) k[1]++; else if (hoju(h, r.hs)) k[2]++; }); return Object.assign(o, { end: r.end, k });
  }
  // a が先。b にだけ有る所を足す。wa＝読んだ話の覚え：題の並びは両方の分、段は進んでいる方
  function tasu(a, b, wa) {
    if (wa && Array.isArray(a) && Array.isArray(b)) return [...new Set(b.concat(a))]; if (wa && typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (!moto(a) || !moto(b)) return a; const o = Object.assign({}, b, a); Object.keys(o).forEach((k) => { if (k in a && k in b) o[k] = tasu(a[k], b[k], wa); }); return o;
  }
  // 今日の一題（zan/zan_kougi.js）：系統と組ごとに、後で解いた方を採る。解いた手の並び（u）と、解いた時の控え（g）は両方の分を残す。途中の手（now）は混ぜずに a の物だけ
  function kougi(a, b) {
    const O = (v) => (moto(v) ? v : {}), R = (v) => (Array.isArray(v) ? v : []), T = (v) => (v && Number.isFinite(v.t) ? v.t : 0), hi = (v) => (Number.isFinite(v.hi) ? v.hi : 0), z = hi(b) > hi(a) ? b : a;
    const awa = (p, q, f) => { const o = {}; [...new Set(Object.keys(O(p)).concat(Object.keys(O(q))))].forEach((k) => { const x = O(p)[k], y = O(q)[k]; o[k] = moto(x) && moto(y) ? (T(y) > T(x) ? f(y, x) : f(x, y)) : moto(x) ? x : y; }); return o; };
    const s = awa(a.s, b.s, (x, y) => Object.assign({}, x, { u: R(y.u).filter((i) => !R(x.u).includes(i)).concat(R(x.u)).slice(-80) }));
    const k = awa(a.k, b.k, (x, y) => { const m = new Map(); R(x.g).concat(R(y.g)).filter(Array.isArray).forEach((r) => { const i = r[0] + '|' + r[1]; if (!m.has(i)) m.set(i, r); }); const g = [...m.values()].sort((p, q) => p[0] - q[0] || p[1] - q[1]), f = [x.f, y.f].filter((v) => v > 0); return Object.assign({}, x, { f: f.length ? Math.min(...f) : 0, g: g.length > 12 ? [g[0], ...g.slice(-11)] : g }); });
    return Object.assign({}, b, a, { s, k, hi: z.hi, kf: z.kf, kz: hi(a) === hi(b) ? Math.max(a.kz || 0, b.kz || 0) : z.kz, saki: z.saki, now: a.now === undefined ? null : a.now });
  }
  const manabu = (k, a, b) => { const wa = k === 'tsuki.robi.oboe' || k === 'rocket5_mio_read', x = yo(a), y = yo(b); return x && y ? JSON.stringify(k === 'tsuki.kougi.zan.v1' ? kougi(x, y) : tasu(x, y, wa)) : a; };
  // o の半荘が n を超えていたら、古い方から、ザンはまとめに移し、DUO は外す。切るのは、保存先に同じ物が有ると分かっている物だけ（ari）。まだ送っていない物は、超えていても残す
  function tojiru(o, c, n, ari) {
    const [ka, , km] = HAN[c], v = yo(o[ka]); if (!v || !Array.isArray(v.halves) || v.halves.length <= n) return;
    if (km && o[km] && o[km].trim() !== 'null' && !Array.isArray((yo(o[km]) || {}).halves)) return;   // まとめが読めない時は、上から書かない。古い半荘も外さない（卓がよけた後に外す）
    let amari = v.halves.length - n; const kiru = v.halves.filter((r) => amari > 0 && ari(c, r) && amari--), S = new Set(kiru); if (!kiru.length) return;
    if (km) { const owari = new Set(kiru.filter((r) => r.st === 'done').map((r) => r.id)), m = retsu(o[km], 'halves').filter((r) => !(r.st === 'void' && owari.has(r.id))), aru = new Set(m.map((r) => r.id)); o[km] = JSON.stringify({ v: 1, halves: m.concat(kiru.filter((r) => r.st !== 'open' && !aru.has(r.id)).map(matome)) }); }
    o[ka] = JSON.stringify({ halves: v.halves.filter((r) => !S.has(r)), dirty: {} });
  }
  const ariZ = (z) => (c, r) => { const e = z[c][r.id]; return !!e && e[1] === jirushi(r); };
  // ima＝端末、kumo＝保存先から読んだ物、kara＝入れ直したばかりで、何も無い端末。ima と違う所だけを { k：新しい中身（null＝消す） } で返す
  //   別々に進んだ同じ半荘は、端末の側に別の名前を付ける（保存先の名前は、ほかの端末も使っているので替えない）
  //   設定と打ちかけは、何も無い端末にだけ戻す。記録のある端末では、触った事のない設定も「今の設定」なので、足さない
  function awaseru(ima, kumo, kara, ari = () => false) {
    const t = Object.assign({}, kumo); if (kara) t['tsuki.hikkoshi.v1'] = '1'; else Object.keys(t).forEach((k) => { if (![...KIROKU, ...SHIRUSHI, ...MANABU].includes(k)) delete t[k]; });
    if (LIVE.some((k) => ima[k])) LIVE.forEach((k) => { delete t[k]; });
    const g = yo(ima[GL]); if (g && g.inHand !== false && Array.isArray(g.decs) && g.decs.length) delete t[GL];   // もう打ち始めている局は、そのまま
    Object.keys(HAN).forEach((c) => { const [ka, , km] = HAN[c]; if (ima[ka] !== undefined && !(yo(ima[ka]) && retsu(ima[ka], 'halves').length === (yo(ima[ka]).halves || []).length && retsu(ima[ka], 'halves').every((r) => isHalf(r, c)))) { delete t[ka]; if (km) delete t[km]; } });   // 端末の記録が読めない時は、触らない
    const o = AWASE.awase(t, ima).o;
    MANABU.forEach((k) => { if (ima[k] !== undefined && kumo[k] !== undefined) o[k] = kara ? manabu(k, kumo[k], ima[k]) : manabu(k, ima[k], kumo[k]); });
    Object.keys(HAN).forEach((c) => { const [ka, , km] = HAN[c]; if (t[ka] === undefined && (!km || t[km] === undefined)) { [ka, km].forEach((k) => { if (k) { if (k in ima) o[k] = ima[k]; else delete o[k]; } }); } else tojiru(o, c, NOKOSU, ari); });
    Object.keys(HAN).forEach((c) => { const k = HAN[c][1]; if (ima[k] && !yoiLive(ima[k], c)) o[k] = ima[k]; });   // 読めない打ちかけは、卓が別の名前へよけるまで、触らない
    return sabun(o, ima, (k) => k !== 'tsuki.nushi.v1' && (k !== GO || t[GO] !== undefined));
  }
  function sabun(o, ima, f) { const r = {}; new Set(Object.keys(o).concat(Object.keys(ima))).forEach((k) => { if (k === KEY || k === 'tsuki.hikkoshi.v1' || k === 'tsuki.app.v1' || k.startsWith('mj_auth') || o[k] === ima[k] || !f(k)) return; r[k] = o[k] === undefined ? null : o[k]; }); return r; }
  // 端末へ書く。入り切らない時は、保存先に有る古い半荘から手順を外して、もう一度。それでも入らなければ、全部を元に戻して false
  //   go＝五等の局も、入り切らない分を外して良い（保存先の logs から読んだ時だけ）
  function kaku(kawari, ari, go) {
    const o = Object.assign({}, kawari), mae = {}, oku = (k) => { if (!(k in mae)) mae[k] = LS.getItem(k); try { if (o[k] === null) LS.removeItem(k); else if (o[k] !== undefined) LS.setItem(k, o[k]); return true; } catch (e) { return false; } };
    const omoi = [HAN.zan[2], ...KIROKU, GO]; let ok = Object.keys(o).filter((k) => !omoi.includes(k)).every(oku);
    Object.keys(HAN).forEach((c) => {
      const [ka, , km] = HAN[c]; if (!ok) return; if (o[ka] === undefined) { if (km) ok = oku(km); return; }
      if (km && o[km] === undefined && LS.getItem(km) !== null) o[km] = LS.getItem(km);
      ok = [NOKOSU, 150, 60, 20].some((n) => { tojiru(o, c, n, ari); return (!km || oku(km)) && oku(ka); });
    });
    if (ok && typeof o[GO] === 'string' && !oku(GO)) { if (!go) ok = false; else { const v = yo(o[GO]), nai = v.hands.filter((h) => v.dirty[`${h.sid}-${String(h.c).padStart(3, '0')}`]); [1000, 300].some((n) => { o[GO] = JSON.stringify({ hands: [...new Set(nai.concat(v.hands.slice(-n)))], dirty: v.dirty }); return oku(GO); }); } }   // 五等の局は、入り切らない分も保存先にあり、成績には数える
    if (!ok) { Object.keys(mae).forEach((k) => LS.removeItem(k)); Object.keys(mae).forEach((k) => { if (mae[k] !== null) SET.call(LS, k, mae[k]); }); }
    return ok;
  }

  // ---- 受付：足し合わせてから、替わった物を送る ----
  let st = '', ima = null, saigo = 0;
  const jotai = (s) => { st = s; gyo(); };
  function aou() { if (window.ZAN_SITE || typeof AWASE === 'undefined') return Promise.resolve(); return ima || (ima = hashiru().then(() => { saigo = Date.now(); }, () => { jotai('err'); }).finally(() => { ima = null; })); }
  async function hashiru(kai = 1) {
    const a = await tok(), u = a.u, z = yomuZ();
    if (z.me && z.me !== u) return jotai('hoka');   // この端末の半荘は、別の人の物。混ぜない
    const hajime = !z.at, S = {}; for (const c of ['zan', 'duo', 'oki']) S[c] = await ichiran(u, 'hikae.' + c);
    // 1. 端末が知らない版の物だけを読む。前に合わせたのに端末から無くなっている半荘（別の窓が古い記録で上書きした時）と、控えた時から替わっている半荘も読み直す（中身を比べて、進んでいる方を残す）
    const mae = AWASE.yomu(LS), kumo = {}, aru = {}, D = {};
    for (const c of ['zan', 'duo']) {
      const [ka, , km] = HAN[c], A = retsu(mae[ka], 'halves'), M = new Set(km ? retsu(mae[km], 'halves').map((r) => r.id) : []); aru[c] = new Set(A.map((r) => r.id).concat([...M])); const J = new Map(A.map((r) => [r.id, jirushi(r)]));
      const ids = Object.keys(S[c]).filter((id) => { const e = z[c][id]; return !e || e[0] !== S[c][id] ? !(M.has(id) && (!e || e[1] === 'm')) : J.has(id) && J.get(id) !== e[1] ? true : !aru[c].has(id) && e[1] !== IRANU[c] && (km || A.length < NOKOSU); });
      Object.keys(S[c]).forEach((id) => { if (M.has(id) && !z[c][id]) z[c][id] = [S[c][id], 'm']; });
      D[c] = await toru(u, 'hikae.' + c, ids, 30);
    }
    const okiIds = Object.keys(S.oki).filter((k) => !nozoku(k) && (hajime || !z.oki[k] || z.oki[k][0] !== S.oki[k])); D.oki = await toru(u, 'hikae.oki', okiIds, 20);
    // 五等の局：何も無い端末なら、保存先（logs）の局を端末にも戻す（振り返りで開けるように）
    let L5 = null; if (hajime && kazu0(mae)) { L5 = []; const n = Object.keys(await ichiran(u, 'logs')).sort(), r = await toru(u, 'logs', n.slice(-400), 20); n.forEach((id) => { const v = r[id] && r[id].data; if (v && v.sid && Array.isArray(v.hands)) v.hands.forEach((h) => { if (h && Number.isFinite(h.n)) L5.push(Object.assign({ sid: v.sid, c: v.chunk }, h)); }); }); }
    // 端末にだけ有る半荘を、先に送る。足し合わせて300を超えた時に、送っていない物を切らないため
    await shinOkuru(u, z, S, mae); await tok(u);
    // 2. ここから書き終わるまでは、間を空けない（端末を読み直してから合わせる）
    const t0 = AWASE.yomu(LS), kara = hajime && kazu0(t0);
    for (const c of ['zan', 'duo']) {
      const R = Object.values(D[c]).filter((x) => moto(x.data) && x.data.id === x.id && yoi(x.data, c)), [ka, , km] = HAN[c], f = R.filter((x) => Array.isArray(x.data.hands)).map((x) => x.data), m = R.filter((x) => !Array.isArray(x.data.hands)).map((x) => x.data);
      if (f.length) kumo[ka] = JSON.stringify({ halves: f, dirty: {} }); if (km && m.length) kumo[km] = JSON.stringify({ v: 1, halves: m });
      R.forEach((x) => { z[c][x.id] = [x.updated_at, jirushi(x.data)]; }); Object.values(D[c]).forEach((x) => { if (!R.includes(x)) z[c][x.id] = [x.updated_at, IRANU[c]]; });   // 端末に入れない物（形が合わない）。1.06.747 までの x は、記録が読めなかっただけの物が混ざるので、もう一度だけ読む
    }
    Object.values(D.oki).forEach((x) => { const v = x.data && x.data.v; if (typeof v !== 'string') return; const c = LIVE[0] === x.id ? 'zan' : LIVE[1] === x.id ? 'duo' : ''; if ((hajime || SHIRUSHI.includes(x.id) || MANABU.includes(x.id)) && (!c || yoiLive(v, c))) kumo[x.id] = v; });
    if (kara && L5 && L5.length) kumo[GO] = JSON.stringify({ hands: L5.sort((p, q) => String(p.t || '').localeCompare(String(q.t || ''))).slice(-2000), dirty: {} });
    const kawari = awaseru(t0, kumo, kara, ariZ(z)), kaita = Object.keys(kawari).length > 0;
    if (kaita && !kaku(kawari, ariZ(z), true)) throw new Error('端末の空きが足りない');   // 覚えを付けずに終わる：次に開いた時に、また読む
    if (!kowareta(HAN.duo[0]) && !kowareta(HAN.duo[2])) { const a = new Set([0, 2].flatMap((i) => retsu(LS.getItem(HAN.duo[i]), 'halves')).map((r) => r.id)); Object.keys(z.duo).forEach((id) => { if (!a.has(id)) z.duo[id][1] = IRANU.duo; }); }
    z.me = u; if (!hajime) kakuZ(z);
    // 3. 替わった物を送る
    let nokori = 0; try { nokori = await okuru(u, z, S, D); if (!nokori || !z.at) z.at = new Date().toISOString(); } catch (e) { if (!(kara && kaita)) throw e; }   // 戻した後に送れなくても、戻した物を読み直す（残りは次に送る）
    kakuZ(z);
    if (kara && kaita) {   // 設定も戻したので、開き直して読み直す
      try { sessionStorage.setItem(SHIRASE, JSON.stringify(fueta(t0))); } catch (e) { /* 知らせが出ないだけ */ }
      location.reload(); return;
    }
    if (nokori && kai < 3) return hashiru(kai + 1);   // 送る間に、ほかの端末か画面が先に書いた：読み直して、もう一度
    jotai('ok');
  }
  const kazu0 = (o) => AWASE.kazu(o).every((n) => !n);
  // 保存先にまだ無い半荘を足す。まとめも、保存先に無い時だけ（手順の有る行を、まとめで替えない）
  async function shinOkuru(u, z, S, t) {
    for (const c of ['zan', 'duo']) {
      const [ka, , km] = HAN[c], L = new Map((km ? retsu(t[km], 'halves') : []).concat(retsu(t[ka], 'halves')).filter((r) => yoi(r, c) && !S[c][r.id]).map((r) => [r.id, r])), shin = [...L];
      for (let i = 0; i < shin.length; i += 20) { const B = shin.slice(i, i + 20), v = await tasuGyo(u, 'hikae.' + c, B); B.forEach(([id, r]) => { if (v[id]) { z[c][id] = [v[id], jirushi(r)]; S[c][id] = v[id]; } }); if (z.at) kakuZ(z); }
    }
  }
  async function okuru(u, z, S, D) {
    const t = AWASE.yomu(LS); let nokori = 0; await shinOkuru(u, z, S, t);   // 返す数＝送れなかった物
    for (const c of ['zan', 'duo']) for (const r of retsu(t[HAN[c][0]], 'halves')) {
      if (!yoi(r, c) || !S[c][r.id]) continue; const j = jirushi(r), e = z[c][r.id]; if (e && e[1] === j) continue;
      const v = e && susumi(e[1], j) ? await kaeru(u, 'hikae.' + c, r.id, r, e[0]) : null; if (v) z[c][r.id] = [v, j]; else { delete z[c][r.id]; nokori++; }   // ほかの端末が先に書いていたか、控えの方が進んでいる：次に、読んで合わせてから
    }
    return nokori + await okiOkuru(u, z, S.oki, D.oki, t, Object.keys(t));
  }
  async function okiOkuru(u, z, S, D, t, kagi) {
    let nokori = 0;
    for (const k of kagi) {
      if (nozoku(k) || !/^[\w.-]{1,120}$/.test(k) || t[k].length > OKISA) continue;
      const h = hash(t[k]), e = z.oki[k]; if (S[k] && e && e[1] === h) { continue; }
      const lc = LIVE[0] === k ? 'zan' : LIVE[1] === k ? 'duo' : ''; if (lc ? !yoiLive(t[k], lc) : (k === GL || SHIRUSHI.includes(k)) && !yo(t[k])) continue;   // 読めない物は送らない
      const hoka = !!lc && !!S[k] && !(e && e[0] === S[k]);   // 打ちかけを、ほかの端末が後から書いている：送る前に読んで比べる。この端末が書いた物の上なら、手を戻した後でもそのまま替える
      if (hoka && !(D && D[k])) D = Object.assign({}, D, await toru(u, 'hikae.oki', [k], 1));
      if (hoka && (!D[k] || !kaeteYoi(t[k], D[k].data && D[k].data.v, lc))) continue;
      if (S[k] && MANABU.includes(k) && !(D && D[k])) D = Object.assign({}, D, await toru(u, 'hikae.oki', [k], 1));   // 習うの続きは、送る前に必ず読んで足す（ほかの端末の分を消さない）
      if (k === GL && S[k] && !uchiChu(yo(t[k]))) { if (!(D && D[k])) D = Object.assign({}, D, await toru(u, 'hikae.oki', [k], 1)); const q = D[k] && D[k].data && yo(D[k].data.v); if (uchiChu(q) && q.sid !== yo(t[k]).sid) continue; }   // 五等：まだ1手も打っていない別の対局で、控えの打っている途中の局を替えない
      if (S[k] && MANABU.includes(k) && !yo(t[k]) && D[k] && D[k].data && yo(D[k].data.v)) continue;
      const d = D && D[k] && D[k].data, data = { v: MANABU.includes(k) && d && typeof d.v === 'string' ? manabu(k, t[k], d.v) : t[k], t: new Date().toISOString() };
      if (S[k] && d && d.v === data.v) { z.oki[k] = [S[k], h]; continue; }
      const v = S[k] ? await kaeru(u, 'hikae.oki', k, data, hoka ? D[k].updated_at : S[k]) : (await tasuGyo(u, 'hikae.oki', [[k, data]]))[k]; if (v) z.oki[k] = [v, h]; else nokori++;
    }
    // この端末から送った後に、この端末で消した物（手動に戻した設定、打ち終えた打ちかけ）。ほかの端末が後から書いた物は、消さない。記録と習うの続きは、消えていても控えを消さない。読めずによけた打ちかけも同じ
    for (const k of Object.keys(z.oki)) if (S[k] && S[k] === z.oki[k][0] && t[k] === undefined && z.oki[k][1] !== '-' && !SHIRUSHI.includes(k) && !MANABU.includes(k) && !nozoku(k) && !Object.keys(t).some((x) => x.startsWith(k + '.yomenai.'))) { const v = await kaeru(u, 'hikae.oki', k, { v: null, t: new Date().toISOString() }, S[k]); if (v) z.oki[k] = [v, '-']; }
    return nokori;
  }

  // ---- 卓：1局終わるたびに、その半荘と打ちかけを送る ----
  //   送れなかった物は持っておき、つながった時か、少し待ってから、もう一度送る。保存先に届いたのに返事だけ消えると、覚えの版が古くなり、その後が全部断られる。断られたら保存先を読み、こちらが先まで進んでいる時だけ、読んだ版で送る
  const machi = new Map(), MATSU = [5000, 15000, 60000, 180000]; let jikan = 0, kai2 = 0, naka = false;   // machi＝{ 半荘の名前：[卓, 中身] }。同じ半荘は新しい方だけ
  function yoyaku(ms) { clearTimeout(jikan); jikan = setTimeout(nagasu, ms); }
  function kyoku(c, half) {
    if (!yomuZ().at || !auth()) return;   // 1度も合わせていない端末からは送らない
    machi.delete(half.id); machi.set(half.id, [c, JSON.stringify(half)]); if (!jikan || kai2) yoyaku(1500); kai2 = 0;   // 結果の画面が出る動きの邪魔をしない
  }
  async function nagasu() {
    jikan = 0; if (naka || !machi.size) return; naka = true; let dame = false;
    for (const [id, x] of [...machi]) { try { await hitotsu(x[0], JSON.parse(x[1])); if (machi.get(id) === x) machi.delete(id); } catch (e) { dame = true; break; } }
    naka = false; if (!machi.size || jikan) return;
    if (!dame) yoyaku(1500); else if (kai2 < MATSU.length) yoyaku(MATSU[kai2++]);   // それでも送れない時は、つながった時か、受付に戻った時に送る
  }
  async function hitotsu(c, r) {
    const u = yomuZ().me, coll = 'hikae.' + c, N = window.HALVES.newer; if (!yoi(r, c)) return; await tok(u);
    const t = retsu(LS.getItem(HAN[c][0]), 'halves').find((x) => x.id === r.id); if (t && !N(t, r)) return;   // 別のタブの受付が、別々に進んだ半荘を分けた後：この名前は、もうほかの端末の続き
    const e = yomuZ()[c][r.id], j = jirushi(r), oboe = (v) => { const z = yomuZ(); z[c][r.id] = [v, j]; kakuZ(z); };
    if (e && e[1] !== j && !susumi(e[1], j)) return;   // 待つ間に、受付が先まで進んだ物を合わせた：古い中身は送らない
    if (!e || e[1] !== j) {
      let v = e ? await kaeru(u, coll, r.id, r, e[0]) : (await tasuGyo(u, coll, [[r.id, r]]))[r.id];
      if (!v) {
        const x = (await toru(u, coll, [r.id], 1))[r.id], d = x && x.data; if (!x || !isHalf(d, c) || N(r, d) !== r) return;   // ほかの端末の方が進んでいるか、別々に進んだ：受付で合わせる
        v = jirushi(d) === j ? x.updated_at : await kaeru(u, coll, r.id, r, x.updated_at); if (!v) throw new Error('割り込まれた');
      }
      oboe(v);
    }
    const k = HAN[c][1], l = LS.getItem(k), o = yomuZ().oki[k]; if (l === null || l.length > OKISA || !yoiLive(l, c)) return;
    const h = hash(l); if (o && o[1] === h) return;
    const d = { v: l, t: new Date().toISOString() }; let w = o ? await kaeru(u, 'hikae.oki', k, d, o[0]) : (await tasuGyo(u, 'hikae.oki', [[k, d]]))[k];
    if (!w) {
      const x = (await toru(u, 'hikae.oki', [k], 1))[k], m = x && x.data && x.data.v; if (!x || (yoiLive(m, c) && yo(m).half.id !== yo(l).half.id) || !kaeteYoi(l, m, c)) return;   // ほかの端末の打ちかけの方が先か、別の局：控えを残す。この端末が次の局へ進めば、その時に送る
      w = m === l ? x.updated_at : await kaeru(u, 'hikae.oki', k, d, x.updated_at);
    }
    if (w) { const y = yomuZ(); y.oki[k] = [w, h]; kakuZ(y); }
  }
  function taku() {
    const H = window.HALVES, moto = H && H.create, c = H && Object.keys(HAN).find((x) => HAN[x][0] === H.KEY_ARCH); if (!moto || !c) return;
    H.create = (env) => { const o = moto(env); if (env.store !== LS) return o; const next = o.next, yame = o.abandon;   // 「はじめての卓」などの仮の置き場は見ない
      const mata = () => { if (machi.size && !naka) { kai2 = 0; yoyaku(1000); } }; window.addEventListener('online', mata); document.addEventListener('visibilitychange', () => { if (!document.hidden) mata(); });
      o.next = (y) => { const r = next(y); if (r) kyoku(c, r.half); return r; };
      o.abandon = () => { const l = o.live(), h = l && l.half, r = yame(); if (r && h && h.hands.length) kyoku(c, h); return r; }; return o; };
  }

  // ---- 1つのファイルに書き出す・読み込んで足す ----
  function yomuFile(s) {
    const v = yo(s), o = v && v.tsukimachi_hikkoshi === 1 && moto(v.ls) ? v.ls : null, k = o && Object.keys(o); if (!o || k.length !== v.n || k.some((x) => typeof o[x] !== 'string') || k.reduce((a, x) => a + x.length + o[x].length, 0) !== v.nagasa) return null;
    const r = {}; k.forEach((x) => { if (x !== KEY && !x.startsWith('mj_auth') && x !== 'tsuki.app.v1' && x !== 'tsuki.hikkoshi.v1') r[x] = o[x]; });
    Object.keys(HAN).forEach((c) => { const [ka, kl, km] = HAN[c]; if (r[ka] !== undefined) r[ka] = JSON.stringify({ halves: retsu(r[ka], 'halves').filter((x) => isHalf(x, c)), dirty: {} }); if (km && r[km] !== undefined) r[km] = JSON.stringify({ v: 1, halves: retsu(r[km], 'halves').filter((x) => isMae(x, c)) }); if (r[kl] !== undefined && !yoiLive(r[kl], c)) delete r[kl]; }); return r;
  }
  function tasuFile(ni) {   // 端末に記録があれば、設定と打ちかけは今のまま。無ければ、ファイルの物
    const t = AWASE.yomu(LS), kara = kazu0(t), a = Object.assign({}, t); if (!kara) a['tsuki.hikkoshi.v1'] = '1'; else delete a['tsuki.hikkoshi.v1'];
    const o = AWASE.awase(a, ni).o; MANABU.forEach((k) => { if (t[k] !== undefined && ni[k] !== undefined) o[k] = manabu(k, kara ? ni[k] : t[k], kara ? t[k] : ni[k]); });
    return { kawari: sabun(o, t, () => true), hazure: hazure(t, o), mae: t, ni: AWASE.kazu(ni).concat(hitouchi(ni).size), ato: AWASE.kazu(o).concat(hitouchi(o).size) };
  }
  // 一打の控え（ichida.js）の、外していない物の名前
  const hitouchi = (o) => new Set(retsu(o['tsuki.ichida.v1'], 'm').filter((r) => r.h && !r.x).map((r) => r.h));
  // 足し合わせで外れる一打の控え。30件の上限（ichida.js の KAZU）で古い物が外れる時と、ファイルの側で外してある時がある。合計の件数だけでは、入れ替わった事が分からないので、名前で比べる。han＝端末の半荘が1つも消えないと確かめられたか
  function hazure(t, o) {
    const a = hitouchi(t), b = hitouchi(o), x = new Set(retsu(o['tsuki.ichida.v1'], 'm').filter((r) => r.x).map((r) => r.h)), de = [...a].filter((h) => !b.has(h)).sort(), na = (z, c) => new Set([HAN[c][0], HAN[c][2]].flatMap((k) => (k ? retsu(z[k], 'halves') : [])).map((r) => r.id));
    return { de, furui: de.filter((h) => !x.has(h)).length, hazushi: de.filter((h) => x.has(h)).length, iri: [...b].filter((h) => !a.has(h)).length, han: Object.keys(HAN).every((c) => { const z = na(o, c); return [...na(t, c)].every((h) => z.has(h)); }) };
  }
  // 押す前に出す文。2度めに押した時に作り直して、変わっていたら聞き直す
  function tasuBun(r) {
    const z = r.hazure, n = z.de.length, mae = `ファイルには${kazuBun(r.ni) || '設定だけ'}。足し合わせると、${kazuBun(r.ato) || '記録は0'}になります。同じ物は1つに数え`; if (!n) return `${mae}、今の記録は消しません`;
    const so = [z.iri ? `新しい控えが${z.iri}件入り` : '', z.furui ? `古い控えが${z.furui}件外れます` : '', z.hazushi ? `${z.furui ? 'ほかに、' : ''}ファイルの側で外してある控えが${z.hazushi}件外れます` : ''], bun = [so[0], so[1] || so[2]].filter(Boolean).join('、') + (so[1] && so[2] ? `。${so[2]}` : '');
    return `${mae}ます。一打の控えは${z.furui ? `${window.ICHIDA ? ICHIDA.KAZU : 30}件までなので` : ''}、${bun}${z.han ? '。半荘の記録は残ります' : ''}`;
  }
  // 読み直した後の知らせに渡す物：[五等の局, ザンの半荘, DUO の半荘, 一打の控え, 中身が替わったか、入らなかった控えがあるか]。どれも増えた数
  const narabe = (v) => (Array.isArray(v) ? v.map(narabe) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, narabe(v[k])]) : v);
  function fueta(mae, ni) { const ato = AWASE.yomu(LS), h = hitouchi(mae), n = AWASE.kazu(mae), onaji = (x, y) => x === y || (yo(x) && yo(y) && JSON.stringify(narabe(yo(x))) === JSON.stringify(narabe(yo(y)))); return AWASE.kazu(ato).map((x, i) => x - n[i]).concat([...hitouchi(ato)].filter((x) => !h.has(x)).length, (ni && [...hitouchi(ni)].some((x) => !hitouchi(ato).has(x))) || Object.keys(ato).some((k) => k !== KEY && !onaji(mae[k], ato[k])) ? 1 : 0); }
  const kazuBun = (n) => [['五等', n[0], '局'], ['ザン', n[1], '半荘'], ['DUO ', n[2], '半荘'], ['一打の控え', n[3], '件']].filter((x) => x[1] > 0).map((x) => x.slice(0, 3).join('')).join('、');
  // 端末の成績のうち、控えに入ったと分かっていない半荘の数（覚えの印と、いまの中身を比べる）
  const mada = (z) => Object.keys(HAN).reduce((n, c) => n + retsu(LS.getItem(HAN[c][0]), 'halves').filter((r) => { const e = z[c][r.id]; return !e || e[1] !== jirushi(r); }).length + (HAN[c][2] ? retsu(LS.getItem(HAN[c][2]), 'halves').filter((r) => !z[c][r.id]).length : 0), 0);
  let g = null;
  function gyo() {
    if (!g) return; const z = yomuZ(), d = new Date(z.at), n = AWASE.kazu(AWASE.yomu(LS)), nk = st === '' ? 0 : mada(z), yomenai = [['ザン', 'zan'], ['DUO', 'duo']].filter((x) => kowareta(HAN[x[1]][0]) || (HAN[x[1]][2] && kowareta(HAN[x[1]][2]))).map((x) => x[0]).join('と');
    const itsu = Number.isFinite(d.getTime()) ? `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}` : '';
    g.textContent = st === 'hoka' ? 'この端末のザンと DUO の成績は、別のログインの物なので、ネットに控えていません' : !auth() ? 'ザンと DUO の成績は、この端末だけにあります。ログインすると、ネットにも控えが残り、ホーム画面に入れ直しても戻ります'
      : st === 'err' ? `ザンと DUO の成績を、ネットに控えられませんでした。この端末には残っています。次に開いた時に、もう一度控えます${itsu ? `（前の控えは ${itsu}）` : ''}` 
      : st === '' ? 'ザンと DUO の成績の控えを、確かめています…'
      : yomenai ? `この端末の${yomenai}の成績に、読めない記録があり、その分はネットに控えていません。${n[1] + n[2] ? `読める分（${kazuBun([0, n[1], n[2]])}）は${nk ? '、次に開いた時に控えます' : '控えています'}` : '読めない記録は、消さずに残しています'}`
      : itsu && nk ? `ザンと DUO の成績のうち、${nk}半荘は、まだネットに控えていません。この端末には残っています。次に開いた時に、もう一度控えます` : itsu ? `ザンと DUO の成績も、ネットに控えています（${itsu}${n[1] + n[2] ? `、${kazuBun([0, n[1], n[2]])}` : ''}）。ホーム画面に入れ直した時は、ここでログインすると戻ります` : 'ザンと DUO の成績の控えを、確かめています…';
  }
  function dasu() {
    const s = document.getElementById('sync'), saki = document.getElementById('copylog'); if (!s || !saki || g) return;
    const E2 = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
    g = E2('p', 'small'); g.id = 'hikaegyo'; g.setAttribute('role', 'status'); s.after(g); gyo();
    if (window.TSUKI_APP) return;   // アプリには、アプリの書き出しと引っ越しがある
    const b = E2('button', 'plain', '記録をファイルに残す'), m = E2('button', 'plain', 'ファイルから記録を戻す'), p = E2('p', 'small'), f = E2('input'); b.type = m.type = 'button'; b.id = 'hikaedasu'; m.id = 'hikaemodosu'; p.id = 'hikaebun'; p.setAttribute('role', 'status'); f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true; f.id = 'hikaefile';
    let ni = null, oshi = 0, mita = ''; const kiku = (r, saki) => { oshi = performance.now(); mita = tasuBun(r) + r.hazure.de.join('|'); m.textContent = '足し合わせる'; p.textContent = (saki || '') + tasuBun(r); }, yameru = () => { ni = null; m.textContent = 'ファイルから記録を戻す'; };
    b.addEventListener('click', async () => {
      yameru(); const d = new Date(), na = `tsukimachi-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`, F = new File([window.HIKKOSHI.nimotsu()], na, { type: 'application/json' }), n = AWASE.kazu(AWASE.yomu(LS));
      const zumi = `${kazuBun(n) || '設定'}を「${na}」に入れました。なくさない所に置いてください`;
      if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [F] })) { try { await navigator.share({ files: [F] }); p.textContent = zumi; return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const a = E2('a'); a.href = URL.createObjectURL(F); a.download = na; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); p.textContent = zumi;
    });
    m.addEventListener('click', () => {
      if (!ni) { f.value = ''; f.click(); return; }
      if (performance.now() - oshi < 700) return;
      if (typeof saveLocal === 'function') saveLocal();
      const r = tasuFile(ni); if (tasuBun(r) + r.hazure.de.join('|') !== mita) { kiku(r, '記録が変わったので、数え直しました。'); return; }
      if (!kaku(r.kawari, auth() && auth().u === yomuZ().me ? ariZ(yomuZ()) : () => false)) { yameru(); p.textContent = 'この端末の空きが足りないので、足しませんでした。記録は前のままです'; return; }
      try { sessionStorage.setItem(SHIRASE, JSON.stringify(fueta(r.mae, ni))); } catch (e) { /* 知らせが出ないだけ */ }
      location.reload();
    });
    f.addEventListener('change', async () => {
      const F = f.files[0]; if (!F) return; ni = yomuFile(await F.text().catch(() => '')); if (!ni) { yameru(); p.textContent = 'このファイルは、月待の記録ではないか、途中で切れています。記録は前のままです'; return; }
      kiku(tasuFile(ni));
    });
    const h = document.getElementById('hikkoshi'); (h ? h.nextElementSibling || h : saki).after(b, m, p, f);
  }
  // 読み直した後は受付か待ち席に居るので、その上に出す（z を付けないと、裏に隠れる）
  function shirase() { let a = null; try { a = yo(sessionStorage.getItem(SHIRASE)); sessionStorage.removeItem(SHIRASE); } catch (e) { /* 出さない */ } if (!Array.isArray(a) || typeof flash !== 'function') return; const b = kazuBun(a.slice(0, 3)), h = a[3] > 0 ? `一打の控えを${a[3]}件足しました` : ''; setTimeout(() => { flash(b ? `控えから、${b}を戻し${h ? `、${h}` : 'ました'}` : h || (a[4] ? '照合しました。局・半荘の追加はありません' : '控えの記録は、もうこの端末にありました'), 6000); document.getElementById('flash').style.zIndex = 31; }, 1500); }
  // 空きが減った時に、端末の記録を消されにくくする。Firefox は聞く窓を出すので頼まない
  async function nagaku() { try { const s = navigator.storage; if (s && s.persist && !/Firefox/.test(navigator.userAgent) && !(await s.persisted())) await s.persist(); } catch (e) { /* 頼めなくても使える */ } }
  if (window.ZAN_SITE) taku();
  else {
    const hajimaru = () => { dasu(); shirase(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hajimaru); else hajimaru();
    window.addEventListener('pageshow', (e) => { if (e.persisted && auth()) aou(); });   // 卓から「戻る」で帰った時は、読み込みが無い
    document.addEventListener('visibilitychange', () => { if (!document.hidden && saigo && Date.now() - saigo > 600000 && auth()) aou(); });
    setTimeout(nagaku, 3000);
  }
  return { aou, kyoku, gyo, awaseru, tasuFile, yomuFile, matome, manabu, isHalf, KEY, HAN };
})();
