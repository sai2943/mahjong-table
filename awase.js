// 引っ越し：荷物とアプリの今の記録を足し合わせて、置き替える。何も動いていないページの中で、アプリが呼ぶ
//   五等の局・ザンと DUO の半荘は、両方の分を残す（同じ物は1つに）。端末の中にしか無い物なので、どちらも捨てない
//   「迷った」の印と、詳しく調べた答え、ザンの対局中の印とメモも足す
//   同じ対局を両方で別々に進めていたら、荷物の側の分かれた先に別の名前を付けて、両方残す。名前は中身から決めるので、同じ荷物をもう一度入れても増えない
//   ページが読めずによけた記録（元の名前.yomenai.番号）は、同じ名前で中身が違えば、荷物かアプリの片方を空いている番号へ移して、両方残す。まだよけていない読めない記録も、置き替えで消える時は、よけてから
//   それ以外（設定、習うや問題の続き、打ちかけ）は1つしか持てない。1回めは荷物、2回めからはアプリの今の物を使う。同じ半荘の打ちかけは、進んでいる方
const AWASE = (() => {
  const SHIRUSHI = 'tsuki.app.v1', ZUMI = 'tsuki.hikkoshi.v1', GO = 'rocket5.table.archive.v1', NUSHI = 'tsuki.nushi.v1', GL = 'rocket5.table.v1';
  const HAN = [['tsuki.halves.v1', 'tsuki.half.live.v1', 'tsuki.halves.mae.v1'], ['tsuki.duo.halves.v1', 'tsuki.duo.half.live.v1', 'tsuki.duo.halves.mae.v1']], SHIRABE = ['tsuki.shirabe', 'tsuki.duo.shirabe'], MEMO = ['tsuki.shirushi.v1', null], ICHI = ['tsuki.ichida.v1', null];
  const nozoku = (k) => k.startsWith('mj_auth');
  const yo = (s) => { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const retsu = (v, na) => (v && Array.isArray(v[na]) ? v[na].filter((x) => x && typeof x === 'object') : []);
  const junban = (a) => a.map((x, i) => [String(x.t || ''), i, x]).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : p[1] - q[1])).map((x) => x[2]);
  // 同じ局・同じ半荘の見分け方は、ページ（app.js の recKey、half.js の newer）と同じ
  const kyokuKagi = (h) => [h.sid, h.n, h.seed, h.decs, h.delta].join('|');
  const teKagi = (h) => [h.seed, h.decs, h.ya].join('|');
  const RANK = { open: 0, void: 1, done: 2 };
  function susunda(a, b) {   // 進んでいる方。別々に進んでいたら null
    const x = a.hands || [], y = b.hands || [], n = Math.min(x.length, y.length);
    for (let i = 0; i < n; i++) if (teKagi(x[i]) !== teKagi(y[i])) return null;
    return x.length !== y.length ? (x.length > y.length ? a : b) : RANK[b.st] > RANK[a.st] ? b : a;
  }
  const namae = (id, s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return `${id}-w${h.toString(36)}`; };
  // 対局中の印とメモ {h:半荘, i:何局目（half.hands の番号。打ちかけの局は hands.length、半荘全体は -1）, k:[手], s:メモ, u:直した時刻, x:外した}。h と i が同じなら u の新しい方、同じ時刻ならアプリ
  function memo(p, q, wakare, ikiA, ikiB, owatta) {
    const m = new Map(), kiri = new Set(), ok = (r) => typeof r.h === 'string' && Number.isInteger(r.i), toki = (r) => +r.u || +r.t || 0;
    const oku = (r) => { const k = `${r.h}|${r.i}`, x = m.get(k); if (!x) { m.set(k, r); return; }
      if (!r.y !== !x.y && owatta(r)) {   // 途中でやめた局と、打ち終えた同じ番号の局の、両方に印がある：別の局なので、やめた方に別の名前を付けて両方残す
        const y = r.y ? r : x; if (y === x) m.set(k, r); oku(Object.assign({}, y, { h: namae(y.h, JSON.stringify([y.i, y.y.x && y.y.x.seed, y.y.x && y.y.x.decs])) })); return; }
      const shin = toki(r) > toki(x) ? r : x, kata = kiri.has(r) !== kiri.has(x) && (kiri.has(r) ? x : r);   // 手の印を外した方は、外していない方の印を消さない。文だけ新しい方
      m.set(k, !kata || kata === shin ? shin : Object.assign({}, kata, { s: shin.s, u: shin.u })); };
    const ato = (r, iki) => { if (r.y || iki(r)) return r; if (r.x || !r.s) return null; const y = Object.assign({}, r, { k: [] }); kiri.add(y); return y; };   // 続きを残さない打ちかけの局は、手の番号が別の局を指すので外す。メモの文は残す。y＝途中でやめた局は、手順を自分で持っているので触らない
    retsu(p, 'm').filter(ok).forEach((r) => { const y = ato(r, ikiA); if (y) oku(y); });
    retsu(q, 'm').filter(ok).forEach((r) => {
      const y = ato(r, ikiB), w = wakare.get(r.h); if (!y) return;
      if (w) { const z = Object.assign({}, y, { h: w.id }); if (kiri.has(y)) kiri.add(z); oku(z); }
      if (!w || (r.i >= 0 && r.i < w.j)) oku(y);   // 分かれる前の局は、両方の半荘にある
    });
    return Object.assign({ v: 1 }, q, p, { m: [...m.values()] });
  }
  // 一打の控え（ichida.js）{h:半荘, i:何局目, K:何手目, t:半荘の日付, u:直した時刻, j:数えたか, x:外した}。1半荘に1行。u の新しい方、同じ時刻ならアプリ。分かれた半荘の行は、新しい名前へ。同じ一手で、片方だけが数えてあれば、その結果を残す
  //   ka＝どの局面かの印。同じ名前でも、印が違えば別の半荘の控え。合わせた後の半荘と合う方が名前を持ち、合わない方は別の名前で残す（消さない）。数えた結果は、印も同じ時だけ移す
  const yubi = (s) => [2166136261, 3335557163].map((v) => { let h = v; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); }).join('.');
  const kagi = (h, i, K) => { const x = h && Array.isArray(h.hands) && h.hands[i]; return x && Array.isArray(x.decs) && K < x.decs.length ? yubi(JSON.stringify([h.hs, x.pol, x.mn | 0, x.ky, x.d, x.h, x.k, x.pts, x.seed, x.decs.slice(0, K + 1), (x.sugs || [])[K]])) : ''; };   // ichida.js と同じ
  const maeNa = (r) => `0.${yubi(JSON.stringify([r.i, r.K, r.kd, r.jun, r.n, r.d, r.ky, r.hb, r.t, r.j || 0, r.k || null]))}`;   // 印の無い前の控えの名前。ichida.js と同じ
  const onajiTe = (a, b) => ['i', 'K', 'kd', 'jun', 'd', 'ky', 'hb', 't'].every((v) => a[v] === b[v]);
  function ichida(p, q, wakare, N) {
    const m = new Map(), ok = (r) => typeof r.h === 'string' && Number.isInteger(r.i) && Number.isInteger(r.K) && typeof r.t === 'string';
    const au = (r, h) => !!r.ka && r.ka === kagi(N.get(h), r.i, r.K);
    const oku = (r) => { const x = m.get(r.h); if (!x) { m.set(r.h, r); return; }
      if (!r.x && !x.x && r.ka && x.ka && r.ka !== x.ka && !(au(r, r.h) && au(x, x.h))) { const y = au(r, r.h) || (!au(x, x.h) && (+r.u || 0) > (+x.u || 0)) ? x : r; if (y === x) m.set(r.h, r); oku(Object.assign({}, y, { h: `${y.h}-w${y.ka}` })); return; }
      // 印の無い前の控えは、どの半荘の物か分からない。印のある控えと、中身の違う控えには、混ぜも消しもせず、別の名前で残す
      if (!r.x && !x.x && !(r.ka && x.ka)) { const y = r.ka ? x : x.ka ? r : (+r.u || 0) > (+x.u || 0) ? x : r, z = y === x ? r : x, kazu = JSON.stringify(y.k || null);
        if (!onajiTe(y, z) || (y.j && (z.ka || (z.j && JSON.stringify(z.k || null) !== kazu)))) { if (y === x) m.set(r.h, r); oku(Object.assign({}, y, { h: `${y.h}-w${maeNa(y)}` })); return; } if (z.ka) { m.set(r.h, z); return; } }
      const shin = (+r.u || 0) > (+x.u || 0) ? r : x, mae = shin === r ? x : r; m.set(r.h, !shin.x && !shin.j && mae.j && shin.i === mae.i && shin.K === mae.K && shin.ka === mae.ka && (!shin.e || shin.e === mae.e) ? Object.assign({}, shin, { j: mae.j, e: mae.e, k: mae.k }) : shin); };
    retsu(p, 'm').filter(ok).forEach(oku); retsu(q, 'm').filter(ok).forEach((r) => { const w = wakare.get(r.h); oku(w && (au(r, w.id) || !au(r, r.h)) ? Object.assign({}, r, { h: w.id }) : r); });
    const L = [...m.values()].sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0)), S = new Set(L.filter((r) => !r.x).slice(-30).concat(L.filter((r) => r.x).slice(-300)));   // 30・300＝ichida.js の KAZU・HAZU
    return Object.assign({ v: 1 }, q, p, (p && p.s) || (q && q.s) ? { s: 1 } : {}, { m: L.filter((r) => S.has(r)) });
  }
  const uchiChu = (v) => !!v && v.inHand !== false && Array.isArray(v.decs) && v.decs.length > 0;
  // 五等の局：記録と、打ちかけに添えてある局（書けなかった分 nk、いまの束 chunk）
  function goKyoku(o) {
    const a = retsu(yo(o[GO]), 'hands').slice(), aru = new Set(a.map(kyokuKagi)), tasu = [];
    Object.keys(o).filter((k) => k === GL || k.startsWith(GL + '.')).forEach((k) => { const v = yo(o[k]); if (v) retsu(v, 'nk').concat(v.sid ? retsu(v, 'chunk').map((h) => Object.assign({ sid: v.sid, c: v.chunkNo || 0 }, h)) : []).forEach((h) => { const i = kyokuKagi(h); if (h.sid && !aru.has(i)) { aru.add(i); a.push(h); tasu.push(h); } }); });
    return { a, tasu };
  }
  // そのまま足し合わせられる物か。記録は並びがあり、半荘には名前がある（無い物は足せずに落ちる）。打ちかけは半荘が付いている
  const KIROKU = (k) => k === GO || k === GL || k.startsWith(GL + '.') || HAN.some((h) => h.includes(k));
  const yomeru = (k, s) => { const v = yo(s), h = HAN.find((x) => x.includes(k)), zen = (a, f) => Array.isArray(a) && a.every((x) => x && typeof x === 'object' && f(x)); return !!v && (k === GO ? zen(v.hands, () => true) : !h ? true : k === h[1] ? !!v.half && Array.isArray(v.half.hands) : zen(v.halves, (x) => typeof x.id === 'string' && x.id)); };
  function yomu(LS) { const o = {}; for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (!nozoku(k)) o[k] = LS.getItem(k); } return o; }
  function kazu(o) {   // [五等の局, ザンの半荘, DUO の半荘]。ザンは、古い半荘のまとめも数える
    return [new Set(retsu(yo(o[GO]), 'hands').map(kyokuKagi)).size].concat(HAN.map(([a, , m]) => new Set(retsu(yo(o[a]), 'halves').concat(m ? retsu(yo(o[m]), 'halves') : []).map((r) => r.id)).size));
  }
  function awase(ima, ni) {
    const nikai = ima[ZUMI] !== undefined, o = nikai ? Object.assign({}, ni, ima) : Object.assign({}, ima, ni);
    let chigau = 0; const uchikake = [], wake = new Map();   // wake＝荷物の側で分かれた局（対局の名前|配牌の種）→ 新しい名前
    const p = yo(ima[GO]), q = yo(ni[GO]), gp = goKyoku(ima), gq = goKyoku(ni);
    const kubaru = [];   // 分かれた対局：{ moto：元の名前, n：分かれた局の番号, sid：新しい名前 }。後の物ほど、先で分かれた物
    if (gp.a.length || gq.a.length) {
      const m = new Map(gp.a.map((h) => [kyokuKagi(h), h])), ban = new Set(gp.a.map((h) => `${h.sid}|${h.n}`)), dq = Object.assign({}, q && q.dirty), dirty = Object.assign({}, dq, p && p.dirty), taba = (h) => `${h.sid}-${String(h.c).padStart(3, '0')}`;
      gq.tasu.forEach((h) => { dq[taba(h)] = 1; });   // 書けずに添えてあった局は、まだ送っていない
      const oku = (moto, sid, hs) => {   // 荷物の1つの対局を入れる。番号が同じで中身の違う局がアプリにあれば、そこから先を別の名前で。その名前の相手とも、また比べる
        const nai = hs.filter((h) => !m.has(kyokuKagi(Object.assign({}, h, { sid })))), hajime = nai.filter((h) => ban.has(`${sid}|${h.n}`)).reduce((x, h) => (!x || h.n < x.n ? h : x), null);
        nai.filter((h) => !hajime || h.n < hajime.n).forEach((h) => {
          const r = Object.assign({}, h, { sid }); m.set(kyokuKagi(r), r);
          if (sid !== moto && dq[taba(h)]) dirty[taba(r)] = 1;   // 送っていない印は、元の束にあった時だけ写す（送り済みの局は、元の名前で保存先にある。もう一度送ると2つ並ぶ）
        });
        if (!hajime) return;
        const w = namae(sid, kyokuKagi(Object.assign({}, hajime, { sid }))), saki = hs.filter((h) => h.n >= hajime.n);
        kubaru.push({ moto, n: hajime.n, sid: w }); saki.forEach((h) => wake.set(`${moto}|${h.seed}`, w)); oku(moto, w, saki);
      };
      const g = new Map(); gq.a.forEach((h) => { if (!g.has(h.sid)) g.set(h.sid, []); g.get(h.sid).push(h); }); g.forEach((hs, sid) => oku(sid, sid, hs));
      gp.tasu.concat(gq.tasu).forEach((h) => { const k = m.has(kyokuKagi(h)) && taba(h); if (k) dirty[k] = 1; });
      o[GO] = JSON.stringify({ hands: junban([...m.values()]), dirty });
    }
    const s = yo(ima[NUSHI]), t = yo(ni[NUSHI]);
    if (s || t) {
      const own = Object.assign({}, t && t.own, s && s.own); kubaru.forEach((w) => { const u = (t && t.own && t.own[w.moto]) || own[w.moto]; if (u && !own[w.sid]) own[w.sid] = u; });
      o[NUSHI] = JSON.stringify({ me: (nikai ? (s && s.me) || (t && t.me) : (t && t.me) || (s && s.me)) || '', own });
    }
    const gl = yo(ima[GL]), gm = yo(ni[GL]);
    if (uchiChu(gl) && uchiChu(gm) && String(gl.seed) !== String(gm.seed)) uchikake.push('五等');
    if (gm && o[GL] === ni[GL] && o[GL] !== ima[GL]) { const w = kubaru.filter((x) => x.moto === gm.sid && gm.handNo >= x.n).pop(); if (w) o[GL] = JSON.stringify(Object.assign({}, gm, { sid: w.sid, chunk: [], chunkNo: 0 })); }
    HAN.forEach(([ka, kl, km], i) => {
      const a = yo(ima[ka]), b = yo(ni[ka]), la = yo(ima[kl]), lb = yo(ni[kl]);
      if (km) {
        const ma = yo(ima[km]), mb = yo(ni[km]);
        if (ma && mb) { const aru = new Set(retsu(ma, 'halves').map((r) => r.id)); o[km] = JSON.stringify({ v: 1, halves: junban(retsu(ma, 'halves').concat(retsu(mb, 'halves').filter((r) => !aru.has(r.id)))) }); } else if (ma || mb) o[km] = ma ? ima[km] : ni[km];
      }
      // 打ちかけは1つだけ。残らない方の、もう打ち終わっている局までは、記録の側に入る
      const onaji = la && lb && la.half && lb.half && la.half.id === lb.half.id, saki = onaji && la.half.hands.length !== lb.half.hands.length ? susunda(la.half, lb.half) : null;
      const l = saki ? (saki === la.half ? la : lb) : nikai ? la || lb : lb || la, mata = la && lb && !onaji;
      const tasu = (x) => (x ? retsu(x, 'nk').concat(x.half && x.half.hands && x.half.hands.length ? [x.half] : []) : []);   // 打ちかけの半荘も、打った局までは記録と比べる（控えに書けていない事がある）
      const m = new Map(), wakare = new Map(); let lid = null;   // wakare＝荷物の半荘の元の名前 → { id：新しい名前, j：分かれた局 }
      const ireru = (r) => { if (typeof r.id !== 'string' || !r.id) return; const x = m.get(r.id), n = x && susunda(x, r); if (!x || n) m.set(r.id, n || r); };
      const ireruNi = (r) => {   // 荷物の側。別々に進んでいたら、名前を替えて両方残す。替えた名前の相手とも、また比べる
        if (typeof r.id !== 'string' || !r.id) return;
        const h = r.hands || [], uchi = l === lb && lb && lb.half && lb.half.id === r.id && susunda(lb.half, r), moto = r.id; let id = moto, j = 0;
        for (let x; (x = m.get(id)) && !susunda(x, r);) { j = h.findIndex((y, k) => teKagi(y) !== teKagi(x.hands[k])); id = namae(id, teKagi(h[j])); wakare.set(moto, { id, j: wakare.has(moto) ? Math.min(wakare.get(moto).j, j) : j }); h.slice(j).forEach((y) => wake.set(`${moto}|${y.seed}`, id)); }
        if (id === moto) return ireru(r);
        if (uchi) lid = id;
        if (!m.has(id)) chigau++;
        ireru(Object.assign({}, r, { id, from: moto }));   // from＝元の名前（half.js の split と同じ）
      };
      retsu(a, 'halves').concat(tasu(la)).forEach(ireru); retsu(b, 'halves').concat(tasu(lb)).forEach(ireruNi);
      if (a || b || m.size) o[ka] = JSON.stringify({ halves: junban([...m.values()]), dirty: Object.assign({}, b && b.dirty, a && a.dirty) });
      // 記録の側で先へ進んでいる半荘の打ちかけは、外す（残すと、続きを打った時に進んだ方を上書きする）
      const half = l && l.half && (lid ? Object.assign({}, l.half, { id: lid, from: l.half.id }) : l.half), kept = half && m.get(half.id);
      if (l && !(kept && susunda(half, kept) !== half)) o[kl] = lid ? JSON.stringify(Object.assign({}, l, { half })) : l === la ? ima[kl] : ni[kl]; else delete o[kl];
      const kd = MEMO[i], pa = kd && yo(ima[kd]), pb = kd && yo(ni[kd]);
      if (pa || pb) {
        const iki = (v, x) => {   // その側で打ち終えた局か、残した打ちかけの局か。半荘の中身が分からない時は、そのまま残す
          const n = new Map(); retsu(v, 'halves').concat(retsu(x, 'nk'), x && x.half ? [x.half] : []).forEach((r) => n.set(r.id, Math.max(n.get(r.id) || 0, (r.hands || []).length)));
          return (r) => !n.has(r.h) || r.i < n.get(r.h) || (kl in o && l === x && l.half && l.half.id === r.h);
        };
        o[kd] = JSON.stringify(memo(pa, pb, wakare, iki(a, la), iki(b, lb), (r) => { const h = m.get(r.h); return !!h && r.i >= 0 && r.i < (h.hands || []).length; }));
      }
      const ki = ICHI[i], ia = ki && yo(ima[ki]), ib = ki && yo(ni[ki]); if (ia || ib) o[ki] = JSON.stringify(ichida(ia, ib, wakare, m));
      if (mata) uchikake.push(['ザン', 'DUO'][i]);
    });
    SHIRABE.forEach((k) => {   // 見分け方は shirabe.js の sbAwase と同じ。同じ物はアプリの方。ただし、荷物だけが答えを持っていれば荷物
      const a = yo(ima[k]), b = yo(ni[k]); if (!b) { if (a) o[k] = ima[k]; return; }
      const id = (x) => [x.sid, x.n, x.seed, x.K, x.a, x.b].join('|'), na = (x) => { const w = wake.get(`${x.sid}|${x.seed}`); return w ? Object.assign({}, x, { sid: w }) : x; }, r = Object.assign({}, b, a);
      ['L', 'M'].forEach((c) => { const m = new Map(retsu(b, c).map(na).map((x) => [id(x), x])); retsu(a, c).forEach((x) => { const y = m.get(id(x)); m.delete(id(x)); m.set(id(x), y && y.st && !x.st ? y : x); }); r[c] = [...m.values()]; });
      o[k] = JSON.stringify(r);
    });
    // 読めない記録は、字のまま残す。同じ字の物がもうあれば足さない（同じ荷物をもう一度入れても増えない）
    const nokosu = (k, s) => { if (Object.keys(o).some((x) => x.startsWith(k + '.yomenai.') && o[x] === s)) return; let i = 1; while (o[`${k}.yomenai.${i}`] !== undefined) i++; o[`${k}.yomenai.${i}`] = s; };
    [ni, ima].forEach((x) => Object.keys(x).forEach((k) => {
      if (o[k] === x[k]) return;
      const y = /^(.+)\.yomenai\.\d+$/.exec(k), moto = y ? y[1] : k;
      if (y || (KIROKU(k) && x[k] && x[k] !== 'null' && !yomeru(k, x[k]))) nokosu(moto, x[k]);
    }));
    delete o[SHIRUSHI]; o[ZUMI] = '1';
    return { o, chigau, uchikake, nikai };
  }
  function mitsumori(ima, ni) { const r = awase(ima, ni); return { ima: kazu(ima), ni: kazu(ni), ato: kazu(r.o), nikai: r.nikai, chigau: r.chigau, uchikake: r.uchikake }; }
  // 丸ごと置き替える。書けなければ元へ戻して、理由を返す。ログインの印は残す。印（SHIRUSHI）は全部入った後
  function kakikae(LS, o) {
    const mae = yomu(LS), kaku = (x) => { LS.removeItem(SHIRUSHI); Object.keys(yomu(LS)).forEach((k) => LS.removeItem(k)); Object.keys(x).forEach((k) => { if (k !== SHIRUSHI && !nozoku(k)) LS.setItem(k, x[k]); }); };
    try {
      kaku(o); const chigau = Object.keys(o).filter((k) => k !== SHIRUSHI && !nozoku(k) && LS.getItem(k) !== o[k]);
      if (chigau.length) throw new Error('違う ' + chigau[0]);
      LS.setItem(SHIRUSHI, '1'); return '';
    } catch (e) { try { kaku(mae); LS.setItem(SHIRUSHI, '1'); } catch (x) { return '戻せない ' + e; } return String(e); }
  }
  return { yomu, kazu, awase, mitsumori, kakikae };
})();
