// 分かれ目の話：半荘の中で、次の局の形が一番大きく分かれる番を2つまで拾い、決め・理由・比べ・打った後・アガった後の順に話す
//   ミオの見直しの帳面（zan_miru.js の naoKami）の中に置く。損の表を出した後に、裏の計算機だけで調べる。卓のエンジンには触らない
//   拾う番：リーチを1人から受けた、聴牌か一向聴の番（降り切る時と比べる）。南2局と南3局は、だれもリーチしていない最初の聴牌も（1巡待つ時と比べる）
(() => {
  if (typeof MIRU === 'undefined' || !MIRU) return;
  const V = 12, N1 = 400, HON = 1200, HITO = 800, KIRI = 50, MADE = 2, TAMESU = 4;   // V＝計算の印。絞る回数、比べる回数、1回ずつ数える回数、1半荘に出す数、仕上げまで調べる数
  const SEN = { oriru: .5, matsu: .3, haba: 10, osu: .15, kiken: 100 };   // 降り切る時との差、1巡待つ時との差、アガった時と打った時の差（枚）、押している番と見なす放銃の割合、危ない牌から話し始める線（切る牌の放銃率、‰）
  const TOBI = (p, oya) => p <= (oya ? 16000 : 24000);   // 飛びそうな人の線。1半荘の組み立て方と同じ

  // ---- 裏の計算機
  const SRC = `let ex=null,T;const I=(p,n)=>Array.from(new Int32Array(ex.memory.buffer,p,n));
const oku=(x,n)=>{for(let i=0;i<3;i++)if(!ex.api_set_policy(i,x.pol[i]))throw new Error('pol');ex.api_set_open3_compat(0);ex.api_set_manual_north(x.mn);if(!ex.api_set_table(x.pts[0],x.pts[1],x.pts[2],x.ky))throw new Error('table');
ex.api_hand_start(x.seed[0],x.seed[1],x.d,x.h,x.k,x.hs);new Int32Array(ex.memory.buffer,ex.api_decs(),x.decs.length).set(x.decs);return ex.api_set_ndecs(n)};
const hirou=(x)=>{const A=()=>new Int32Array(ex.memory.buffer,ex.api_state(),T.SIZE),O=[];if(oku(x,x.decs.length)<0)return O;let a=A();if(a[T.STATUS]!==0||a[T.DECPOS]!==x.decs.length||[0,1,2].some((i)=>a[T.DELTA+i]!==x.delta[i]))return O;const mita={};
for(let K=0;K<x.decs.length;K++){ex.api_set_ndecs(K);a=A();if(a[T.STATUS]!==1)continue;const P=(i)=>T.PLAYER+i*T.PL_SIZE,F=(i)=>a[P(i)+T.P_FLAGS];if(F(x.hs)&1)break;const n=a[T.OPT+T.O_N];let sh=99;for(let j=0;j<n;j++)sh=Math.min(sh,a[T.OPT+T.O_TILE+j*T.O_TSIZE+2]);
const R=[0,1,2].filter((i)=>i!==x.hs&&F(i)&1),t=R.length>1?'':R.length?(sh===0?'A':sh===1?'B':''):(sh===0&&x.ky>=4?'C':'');if(!t||mita[t])continue;mita[t]=1;const h=P(x.hs);
O.push({K,t,left:a[T.LEFT],R:R.length?R[0]:-1,jun:a[h+T.P_NRIVER]+1,te:Array.from(a.slice(h+T.P_HAND,h+T.P_HAND+a[h+T.P_NHAND])),men:F(x.hs)>>3&1,dora:a[T.OPT+T.O_DORA],kawa:R.length?Array.from(a.slice(P(R[0])+T.P_RIVER,P(R[0])+T.P_RIVER+a[P(R[0])+T.P_NRIVER])):[],ko:Array.from({length:n},(_,j)=>{const q=T.OPT+T.O_TILE+j*T.O_TSIZE;return[a[h+T.P_HAND+j],a[q+2],a[q+3],a[q+4]]})});}return O};
onmessage=async(e)=>{const m=e.data;try{
if(m.t==='boot'){T=m.ST;ex=(await WebAssembly.instantiate(await WebAssembly.compile(m.bytes),{})).exports;ex.__wasm_call_ctors();ex.api_init();ex.api_set_rule(3);
new Uint8Array(ex.memory.buffer,ex.api_gp_buf(),m.goal.length).set(m.goal);if(ex.api_gp_open(m.goal.length)!==1)throw new Error('goal');new Uint8Array(ex.memory.buffer,ex.api_nedan_buf(),m.nedan.length).set(m.nedan);if(ex.api_nedan_open(m.nedan.length)!==1)throw new Error('nedan');postMessage({ok:1});return;}
if(m.t==='hirou'){postMessage({ok:1,O:hirou(m.x)});return;}
if(oku(m.x,m.x.decs.length)<0)throw new Error('decs');ex.api_set_evpol(26);if(!ex.api_set_policy(m.x.hs,150))throw new Error('pol');const ev=(n,s)=>I(m.b===9998?ex.api_evcmp2(m.K,m.a,m.b,n,s):ex.api_evcmp(m.K,m.a,m.b,n,s),6);
if(m.t==='ev'){const o=ev(m.n,m.seed),d=I(ex.api_evdet(),52).slice(4);postMessage({ok:1,n:o[0],sd:o[3]/50,sq:o[4]/2500,D:d.slice(0,2).concat(d.slice(8,10).map((v)=>v/50)),muki:I(ex.api_evscene(),1)[0]});return;}
const G=[];for(let i=0;i<m.n;i++){const o=ev(1,(m.seed+i)>>>0);if(!o[0])continue;const d=I(ex.api_evdet(),52).slice(4),w=I(ex.api_evwin(),8*164),j=I(ex.api_evjun(),12);G.push([0,1].map((c)=>{const q=(z)=>{const p=(c*4+z)*164;return w[p]?w[p+1]:0};return[d.slice(c*24,c*24+8).indexOf(1),q(0),q(1),q(2),q(3),j.slice(c*6,c*6+6).indexOf(1),d[c*24+22]]}).concat([o[3]/50]));}postMessage({ok:1,G});
}catch(err){postMessage({ok:0,err:String(err&&err.message||err)});}};`;
  let W = [], ban = 0, ima = null, dame = null;   // ima＝いま調べている半荘の id
  const tomeru = () => { ban++; W.forEach((w) => w.terminate()); W = []; ima = null; };
  function umareru() {
    const url = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })), w = new Worker(url); URL.revokeObjectURL(url); W.push(w);
    w.tanomu = (m) => new Promise((ok, ng) => { w.onmessage = (e) => (e.data.ok ? ok(e.data) : ng(new Error(e.data.err))); w.onerror = (e) => { e.preventDefault(); ng(new Error(e.message || 'worker')); }; w.postMessage(m); }); return w;
  }

  // ---- 着順の表：zan_goal.js の先頭。[局6][親の1着・2着、次の席の1着・2着、飛び3席][親の千点と次の席の千点]、1/8192 単位
  const GW = 151, GN = GW * (GW + 1) / 2, gi = (a, b) => a * GW - a * (a - 1) / 2 + b; let GT = null;
  function hodoku() {
    if (GT || !zanGoalB) return !!GT; const z = zanGoalB, t = new Int16Array(6 * GN * 7); let p = 8;
    for (let q = 0; q < 6; q++) for (let k = 0; k < 7; k++) for (let a = 0; a < GW; a++) { let v = 0; for (let b = 0; a + b < GW; b++) { if (z[p] === 255) { v = z[p + 1] * 256 + z[p + 2] - 32768; p += 3; } else v += z[p++] - 127; t[(q * GN + gi(a, b)) * 7 + k] = v; } }
    GT = t; return true;
  }
  // 局 ky を始める時の、席 me の [1着, 2着, 3着, 飛び]。pts は席ごとの点、d は親
  function junHyou(ky, d, pts, me) {
    if (!hodoku()) return null; const s = pts.reduce((a, b) => a + b, 0), f = (i) => Math.floor((pts[(d + i) % 3] + (150000 - s) / 3) / 1000), a = f(0), b = f(1), r = (me - d + 3) % 3; if (a < 0 || b < 0 || a + b > 150) return null;
    const i = (ky * GN + gi(a, b)) * 7, g = (k, x) => GT[i + x * 2 + k], h = (k) => (r < 2 ? g(k, r) : 8192 - g(k, 0) - g(k, 1)), o = [h(0), h(1)]; return [o[0] / 8192, o[1] / 8192, 1 - (o[0] + o[1]) / 8192, GT[i + 4 + r] / 8192];
  }
  const banme = (pts, ky, d, me) => { const k = (d - ky % 3 + 3) % 3, c = (i) => (i - k + 3) % 3; return [0, 1, 2].filter((i) => i !== me && (pts[i] > pts[me] || (pts[i] === pts[me] && c(i) < c(me)))).length; };   // 0＝トップ。同点は起家に近い人が上

  // ---- 1回ぶんの終わり方から、次の局の形を作る
  const TK = [1, 1, 1, 3, 4, 6, 8, 12], TO = [1, 1, 3, 5, 8, 10, 16, 20];   // ツモの払い（子・親、千点）
  // g＝[種類, 自分のロン, 自分のツモ, リーチした人のロン, そのツモ, この局が終わった時の順位, 親が続いた]。s＝場面
  function ato(s, g, magari, dare) {
    const [c, r, t, rr, rt, j, ren] = g, x = s.x, me = x.hs, o = s.R, p = x.pts.slice(), yoko = [0, 1, 2].find((i) => i !== me && i !== o); let pot = x.k, kari = 0, katsu = -1;
    if (magari) { p[me] -= 1000; pot += 1000; } if (o >= 0) { p[o] -= 1000; pot += 1000; }
    const tsumo = (w, v) => { const h = v / 1000 - x.h, k = w === x.d ? -1 : TK.findIndex((a, i) => (a + TO[i]) / 2 === h); [0, 1, 2].filter((i) => i !== w).forEach((i) => { const q = k < 0 ? v : ((i === x.d ? TO : TK)[k] + x.h) * 1000; p[i] -= q; p[w] += q; }); katsu = w; };
    if (c === 0 && r) {   // だれが打ったかは残らないので、この局の後の順位が合う人にする（どちらでも合う時は、リーチした人）
      const ou = (i) => { const u = p.slice(); u[me] += r + pot; u[i] -= r; return banme(u, x.ky, x.d, me) === j % 3; }, L = o >= 0 ? [o, yoko] : [0, 1, 2].filter((i) => i !== me), kara = dare !== undefined ? dare : rr ? yoko : L.find(ou) ?? L[0]; p[me] += r; p[kara] -= r; katsu = me; if (rr) { p[o] += rr; p[kara] -= rr; }
    }
    else if (c === 0 && t) tsumo(me, t); else if (c === 1 && rr) { p[me] -= rr; p[o] += rr; katsu = o; } else if (c === 2 && rt) tsumo(o, rt); else if (c === 3 && rr) { p[yoko] -= rr; p[o] += rr; katsu = o; } else if (c === 1 || c === 2 || c === 3) {   // リーチした人でない人のアガリは点が残らないので、満貫と見なす。だれかは、親が続いたかと、この局の後の順位から
      kari = 1; const ugoku = (w, d) => { const v = w === x.d ? 12000 : 8000, q = p.slice(), h = x.h * 1000; if (c === 2) [0, 1, 2].filter((i) => i !== w).forEach((i) => { const y = (w === x.d || i === x.d ? 5000 : 3000) + h; q[i] -= y; q[w] += y; }); else { q[d] -= v + h; q[w] += v + h; } q[w] += pot; return q; };
      const A = [0, 1, 2].filter((w) => w !== me && w !== o).map((w) => [w, ugoku(w, c === 1 ? me : [0, 1, 2].find((i) => i !== w && i !== me))]), B = A.filter(([w]) => (w === x.d) === !!ren), C = B.length ? B : A, q = (C.find(([, u]) => banme(u, x.ky, x.d, me) === j % 3) || C[0])[1]; q.forEach((v, i) => { p[i] = v; });
    }
    if (katsu >= 0) p[katsu] += pot;
    return { p, kari, owari: j < 3, ban: j % 3, ky: ren ? x.ky : x.ky + 1, d: ren ? x.d : (x.d + 1) % 3, ren };
  }
  // 次の局で打ち方を替えるか。測ってある形だけ。測っていない形は 'mada'（1半荘の組み立て方 v1.2、オーラスのまくり v1.1）
  function hoshin(q, me) {
    if (q.owari) return 'owari'; const oya = q.d === me, t = q.p.slice().sort((a, b) => b - a);
    if (q.p.some((v, i) => TOBI(v, i === q.d)) || t[0] - t[1] >= 24000) return 'mada'; if (q.ky <= 3) return 'onaji'; if (q.ky === 4) return q.ban === 2 && !oya ? 'mageru' : 'onaji';
    if (q.ban === 1 && t[0] - t[1] <= 4000) return 'hayai'; if (oya) return 'mada'; return q.ban === 0 ? 'kuzusu' : q.ban === 2 || t[0] - t[1] <= 20000 ? 'mageru' : 'mada';
  }
  function matomeru(s, G, c, magari) {
    const o = { n: G.length, c: new Array(8).fill(0), agari: {}, ron: {}, uchi: {}, U: [[0, 0], [0, 0], [0, 0], [0, 0]], ten: { katsu: [0, 0], utsu: [0, 0], miru: [0, 0] }, R: 0, ban: [0, 0, 0], ho: {}, kata: {} }, ka = (q, k) => { q[k] = (q[k] || 0) + 1; };
    G.forEach((g2) => { const g = g2[c], q = ato(s, g, magari); o.c[g[0]]++; if (g[0] === 0) ka(o.agari, g[1] || 2 * g[2]); if (g[0] === 0 && g[1]) ka(o.ron, g[1]); if (g[0] === 1 && g[3]) ka(o.uchi, g[3]); if (g[3] || g[4]) o.R++; o.ban[q.ban]++; ka(o.ho, hoshin(q, s.x.hs)); const d = q.p[s.x.hs] - s.x.pts[s.x.hs], tasu = (t) => { t[0]++; t[1] += d; }; if (g[0] === 0) tasu(o.ten.katsu); if (g[0] === 1 && g[3]) tasu(o.ten.utsu); if (g[3] || g[4]) tasu(o.ten.miru); const u = o.U[Math.min(3, g[0])]; u[0]++; u[1] += g2[2]; ka(o.kata, q.owari ? 'owari' : `${q.ky}.${q.ban}.${q.d === s.x.hs ? 1 : 0}`); }); return o;
  }
  const ooi = (q) => +Object.keys(q).sort((a, b) => q[b] - q[a])[0] || 0, heikin = (q) => { const n = Object.values(q).reduce((a, b) => a + b, 0); return n ? Object.keys(q).reduce((a, k) => a + k * q[k], 0) / n : 0; };

  // ---- 条件だけで言い切れるか。教本の線（ふだんの狙い）に当てて、答えと同じなら {ten: どの条件で決まり、何が替わると答えが替わるか}＝「点」で話す番。逆なら {mukai: 1}、線が無ければ null＝「線」で話す番（打った後・アガった後まで話す）
  //   卓の計算機で、その場面を一度だけ開いて読む。場面を見ている間と、読めない時は null
  const TEN = {   // 言葉はここだけを替えれば良い
    kuzusu: '安全な牌を切って手を作り直します', dama: '安全な牌を切ってダマにします', damaOnaji: '{hai}を切ってもリーチはせず、ダマにします', yon: '現物、字牌、一萬・九萬、1と9のスジ',
    riichi: 'この手は、待ちが残り{iru}枚以上ならリーチ、{sakai}なら{kuzusu}。', han: 'リーチしてロンした点が{han}点に届かなければ、この枚数でも{kuzusu}。', jun: '今の着順も決め手です。{dare}なら、{kuzusu}。',
    naki: 'この鳴いた手なら、残り1枚でも聴牌のまま押します。次に危ない牌を引いたら、そのとき手を崩せるからです。', nakiMu: '鳴いた手なので、残り3枚以上なら押します。3〜7の無スジを切る番で2枚以下なら、安全な牌を切って手を作り直します。',
    oyaHiroi: '親番の一向聴なら、手が進む牌が13枚あるかを見ましょう。13枚以上なら無スジでも切って進めます。12枚以下なら、{yon}だけを切ります。', oyaSemai: '親の一向聴で、手が進む牌が12枚以下のときは、切るのを{yon}に絞ります。13枚以上あるなら、無スジでも切って進めていいです。', oyaOso: '残り山が19枚以下なので、親でも、切るのは{yon}だけです。',
    genbutsu: '{hai}は現物なので、切って進めます。無スジの牌なら、切らずに、安全な牌で手を残します。', oso: '残り山が19枚以下で、安全な牌が2枚以上あるので、無スジは切りません。', genHiroi: '{hai}は現物なので、切って進めます。',
    mai: '手が進む牌が{iru}枚以上あるので、{hai}を切って進めます。足りない時は、ドラが4枚無ければ、安全な牌で手を残します。', dora: 'ドラが{dora}枚あるので、{hai}を切って進めます。3枚以下で、手が進む牌も{iru}枚に足りなければ、安全な牌で手を残します。', ryou: '手が進む牌は{iru}枚以上、ドラも4枚以上あるので、{hai}を切って進めます。どちらも足りなければ、安全な牌で手を残します。',
    nai: '安全な牌が1枚も無いので、一番当たりにくい{hai}を切って進めます。安全な牌が1枚でもあれば、そちらを切ります。', naiOya: '{yon}が1枚も無いので、一番当たりにくい{hai}を切って進めます。1枚でもあれば、そちらを切ります。',
    tomaru: '手が進む牌が17枚以上、ドラも4枚以上あり、安全な牌を切ると二向聴に戻るので、{hai}を切って進めます。1つでも欠ければ、安全な牌で手を残します。',
  };
  const MUKAI = { mukai: 1 };
  function hiraite(h, s, f) {
    const r0 = MIRU.r, S1 = S, y = Object.assign({}, h.hands[s.i], { hs: h.hs }); if (document.body.classList.contains('review')) return null;   // 場面を見ている間は、盤面を動かさない
    try { if (!miruYomu(y)) return null; MIRU.r = y; ex.api_set_ndecs(s.K); S = readState(); return f(); } catch (e) { console.error(e); return null; } finally { MIRU.r = r0; S = S1; }
  }
  const mitate = (h, s) => hiraite(h, s, () => {
    const a = s.a % 1000, k = tileKind(a), L = S.opts.tiles.filter((v) => v.can), t = L.find((v) => v.t === a); if (!t || s.R < 0 || s.a >= 2000) return null;
    const me = S.players[S.human], z = HANASHI.basho(s.R), kawa = S.players[s.R].river.map((v) => tileKind(typeof v === 'object' ? v.t : v)), rem = new Int32Array(ex.memory.buffer, ex.api_remain(), 27).slice(), te = new Array(27).fill(0); me.hand.forEach((v) => { if (tileKind(v) < 27) te[tileKind(v)]++; });
    const zero = L.filter((v) => v.pt === 0).map((v) => tileKind(v.t)), anz = (v) => { const q = tileKind(v); return kawa.includes(q) || zero.includes(q) || (q >= 20 && q < 27 && rem[q] === 0); }, mu = HANASHI.musuji(k, kawa), ima = t.uke, n = k % 9 + 1, suji = kawa.includes(k - 3) && n > 3, suji2 = kawa.includes(k + 3) && n < 7, iu = (b, q = {}) => HANASHI.umeru(TEN[b], { hai: hai(a), yon: TEN.yon, dora: S.opts.dora, ...q });
    if (s.t === 'A') {
      if (t.shanten) return null; if (s.a < 1000) return me.menzen || me.furiten ? null : !z.oya && mu ? (ima > 2 ? { ten: iu('nakiMu') } : MUKAI) : { ten: iu('naki') };
      const f = HANASHI.zairyo(a); if (!f || f.furi) return null;
      const anzen = L.some((v) => !v.shanten && anz(v.t)), g = { ...z, mu, ryan: f.ryan, ten: f.ten, ima, anzen }, o = HANASHI.oikake(g); if (o.mukai) return MUKAI;
      if (HANASHI.sen(f, 1) && !(!z.oya && ima === 2)) return MUKAI;   // 7-4 の、リーチせずにダマにする形
      const kuzusu = anz(a) ? iu('damaOnaji') : TEN[anzen ? 'dama' : 'kuzusu'], B = [0, 1].filter((b) => !HANASHI.oshi7({ ...g, ban: b, ue: 99999 }, ima, f.ten) && HANASHI.oshi7({ ...g, ban: 2 }, ima, f.ten));   // 9-7 の表で、着順が替わると崩す所
      return { ten: (o.han ? iu('han', { han: o.han, kuzusu }) : B.length ? iu('jun', { dare: B.map((b) => (b && z.ky === 5 ? 'トップと20000点より離れた2番手' : BAN[b])).join('か、'), kuzusu }) : '') + iu('riichi', { iru: o.sakai + 1, sakai: o.sakai > 1 ? `${o.sakai}枚以下` : '1枚', kuzusu }) };
    }
    if (t.shanten !== 1 || (z.oya && z.ky >= 5)) return null;   // オーラスの親は、着順で替わるので言わない
    const yonka = (v) => { const q = tileKind(v), c = q % 9 + 1; return anz(v) || q >= 18 || (c === 1 && kawa.includes(q + 3)) || (c === 9 && kawa.includes(q - 3)); }, yon = yonka(a), nai = (ok, b) => (!L.some((v) => ok(v.t)) && t.pt <= Math.min(...L.map((v) => v.pt)) ? { ten: iu(b) } : MUKAI);   // yon＝親の4つの牌（6-4）。使って良い牌が1枚も無い時は、一番当たりにくい牌
    if (z.oya) return z.left <= 19 ? (yon ? { ten: iu('oyaOso') } : nai(yonka, 'naiOya')) : ima >= 13 ? { ten: iu('oyaHiroi') } : yon ? { ten: iu('oyaSemai') } : nai(yonka, 'naiOya');
    const ansu = me.hand.filter((v) => anz(v)).length; if (z.left <= 19 && ansu >= 2) return anz(a) ? { ten: iu('oso') } : MUKAI;
    if (anz(a)) return kawa.includes(k) || t.pt === 0 && rem[k] ? { ten: iu(ima >= 17 && (S.opts.dora >= 4 || z.ky >= 5) ? 'genHiroi' : 'genbutsu'), gen: ima >= 17 && (S.opts.dora >= 4 || z.ky >= 5) ? 0 : 1 } : null;
    // 牌の段（5-1）：止まる牌＝1・9と2・8の無スジ、3・7、片スジまでの4〜6。まだ進む牌＝2・8のスジ、4〜6の両スジ、自分の1枚しか見えていない字牌・1と9のスジ・一萬と九萬。ほかは、ほぼ安全な牌
    const rk = S.players[s.R].rflag.findIndex((v) => v & 2), osoi = rk >= 9;   // 10枚目から後の宣言は、どの牌も1段近く当たりやすい。自分の1枚しか見えていない字牌は、止まる牌と見る
    if (osoi && k >= 20 && k < 27 && rem[k] === 3 && te[k] === 1) return nai(anz, 'nai');
    const so = n < 4 ? suji2 : n > 6 ? suji : suji && suji2, tm = (k < 18 && (n === 3 || n === 7 || !so)) || t.pt >= 100, mada = (k < 18 && n !== 1 && n !== 9) || (rem[k] === 3 && te[k] === 1), dora = S.opts.dora;
    if (tm) return z.ky >= 5 ? (ima < 17 ? MUKAI : null) : ima >= 17 && dora >= 4 && L.some((v) => anz(v.t)) && !L.some((v) => v.shanten === 1 && anz(v.t)) ? { ten: iu('tomaru') } : nai(anz, 'nai');
    const iru = mada ? 13 : 9; return ima >= iru ? { ten: iu(dora >= 4 ? 'ryou' : 'mai', { iru }) } : dora >= 4 ? { ten: iu('dora', { iru }) } : nai(anz, 'nai');
  });
  // だれもリーチしていない番の境目（第一章の線）
  const sokuriBun = (h, s) => hiraite(h, s, () => { const f = HANASHI.zairyo(s.a % 1000); return !f ? '' : HANASHI.sen(f, 1) ? 'mukai' : HANASHI.sokuri(f, 1); }) || '';

  // ---- 調べる
  const tane = (s, no, c) => (evSeed(s.x.seed) + 11e6 + no * 2e6 + s.K * 7919 + c * 104729) >>> 0;
  const hikaku = (a) => { if (a.n < 2) return { m: 0, se: 9 }; const m = a.sd / a.n; return { m, se: Math.sqrt(Math.max(0, a.sq / a.n - m * m) / (a.n - 1)) }; };
  async function shiraberu(h, T, kawaru) {
    const b = ++ban, iki = () => b === ban; ima = h.id;
    try {
      if (!await zanNedanYomu() || !zanGoalB || typeof Worker !== 'function') throw new Error('表'); if (!iki()) return;
      const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); await Promise.all(Array.from({ length: n }, () => umareru().tanomu({ t: 'boot', ST, bytes: engBytes, goal: zanGoalB, nedan: zanNdBytes }))); if (!iki()) return;
      const wake = async (L, f) => { let at = 0; await Promise.all(W.map(async (w) => { while (iki() && at < L.length) await f(w, L[at++]); })); return iki(); };   // 手の空いた計算機へ、1つずつ渡す
      const H = h.hands.map((x, i) => ({ x, i })).filter(({ x }) => !x.mada && miruYoi(x) && miruOnaji(x.e)), S0 = [];
      if (!await wake(H, async (w, { x, i }) => { const X = { pol: x.pol, mn: x.mn, pts: x.pts, ky: x.ky, seed: x.seed, d: x.d, h: x.h, k: x.k, hs: h.hs, decs: x.decs, delta: x.delta }; (await w.tanomu({ t: 'hirou', x: X })).O.forEach((o) => S0.push({ ...o, i, x: X, mine: x.decs[o.K], mio: (x.sugs || [])[o.K] })); })) return;
      const yoi = (c) => Number.isInteger(c) && c >= 0 && c < 3000, kurabe = async (L, kai, no) => { const M = []; L.forEach((s) => { s.r = { n: 0, sd: 0, sq: 0, D: [0, 0, 0, 0], muki: 0 }; for (let c = 0; c < kai / KIRI; c++) M.push([s, c]); });
        return wake(M, async (w, [s, c]) => { const o = await w.tanomu({ t: 'ev', x: s.x, K: s.K, a: s.a, b: s.b, n: KIRI, seed: tane(s, no, c) }); s.r.n += o.n; s.r.sd += o.sd; s.r.sq += o.sq; s.r.muki = o.muki; o.D.forEach((v, i) => { s.r.D[i] += v; }); }); };
      const haba = (r) => (r.D[0] && r.D[1] ? r.D[2] / r.D[0] - r.D[3] / r.D[1] : 0), koeru = (s) => { const { m, se } = hikaku(s.r); return s.r.n > 1 && !s.r.muki && m >= (s.t === 'C' ? SEN.matsu : SEN.oriru) && m - 2 * se >= naoYuka(s.x.ky, s.t === 'A') && haba(s.r) >= SEN.haba; };
      // 選んだ手が押す手なら、その手。押す手でなく、ミオが別の手の時は、ミオの手を見る
      const te = (s, c, who) => (s.t === 'C' ? c >= 1000 && c < 2000 && { ...s, a: c, b: c - 1000, who } : { ...s, a: c, b: 9998, who }), L1 = S0.filter((s) => yoi(s.mine)).map((s) => te(s, s.mine, 'jibun') || (yoi(s.mio) && te(s, s.mio, 'mio'))).filter(Boolean);
      if (!await kurabe(L1, N1, 0)) return; const osu = (s) => s.a >= 1000 || s.r.D[1] / Math.max(1, s.r.n) >= SEN.osu, L2 = L1.filter((s) => s.t !== 'C' && !osu(s) && yoi(s.mio) && s.mio !== s.mine).map((s) => te(s, s.mio, 'mio')); if (L2.length && !await kurabe(L2, N1, 1)) return;
      while (iki() && document.body.classList.contains('review')) await new Promise((ok) => setTimeout(ok, 300)); if (!iki()) return;   // 場面を見ている間は、盤面を動かさずに待つ
      const gyaku = (s) => { s.pt = hiraite(h, s, () => (S.opts.tiles.find((v) => v.t === s.a % 1000) || {}).pt) || 0; if (s.t === 'C') s.so = sokuriBun(h, s); else s.gk = mitate(h, s); return s.so === 'mukai' || !!(s.gk && s.gk.mukai); };   // 教本の決めと計算の答えが逆の番は、どちらとも言えないので話さない
      const narabi = L1.concat(L2).filter((s) => osu(s) && koeru(s) && !gyaku(s)).sort((p, q) => haba(q.r) - haba(p.r)).filter((s, k, a) => a.findIndex((q) => q.i === s.i) === k).slice(0, TAMESU), L = [];   // 1局に1つ
      for (let at = 0; L.length < MADE && at < narabi.length;) {   // 絞った時とは別の種で比べ直し、もう一度線を越えた物だけを話す
        const Q = narabi.slice(at, at + MADE - L.length); at += Q.length; if (!await kurabe(Q, HON, 2)) return;
        for (const s of Q.filter(koeru)) {
          const M = Array.from({ length: HITO / 20 }, (_, c) => c), G = []; if (!await wake(M, async (w, c) => { G.push(...(await w.tanomu({ t: 'hito', x: s.x, K: s.K, a: s.a, b: s.b, n: 20, seed: tane(s, 3, c) })).G); })) return;
          let dm = null; if (s.t === 'A' && s.a >= 1000 && s.a < 2000 && s.men) { const d = { ...s, b: s.a - 1000 }; if (!await kurabe([d], HON, 4)) return; dm = hikaku(d.r); }
          G.forEach((g) => { s.r.n++; s.r.sd += g[2]; s.r.sq += g[2] * g[2]; }); if (!koeru(s)) continue;   // 1回ずつ数えた分も、差に足す
          const { m, se } = hikaku(s.r), { a, b: bb } = { a: matomeru(s, G, 0, s.a >= 1000), b: matomeru(s, G, 1, false) }; L.push({ i: s.i, K: s.K, t: s.t, R: s.R, jun: s.jun, te: s.te, a: s.a, who: s.who, m, se, n: s.r.n, dm, men: s.men, mai: (s.ko.find((v) => v[0] === s.a % 1000) || [])[2], sh: (s.ko.find((v) => v[0] === s.a % 1000) || [])[1], pm: s.pt, gen: s.kawa.some((v) => tileKind(v) === tileKind(s.mine % 1000)), gk: s.gk || null, so: s.so || '', A: a, B: bb });
        }
      }
      if (!iki()) return; tomeru(); const M = MIRU.kotae && MIRU.kotae.id === h.id ? MIRU.kotae : T; M.kata = { v: V, L: L.sort((p, q) => p.i - q.i) }; naoNokosu(M); kawaru();
    } catch (e) { if (!iki()) return; tomeru(); dame = h.id; kawaru(); }
  }

  // ---- 話す。入れる事は、決め・なぜ戦えるか・怖さ・降りた時の代償・答えが替わる所。始め方は番の形で替える。ほかの比べと表は「くわしく」へ
  const ten = (v) => `${v >= 100000 ? v.toLocaleString('en-US') : v}点`, BAN = ['トップ', '2番手', '3番手'], hai = (c) => describe(c % 1000, 1).replace(/を切る$/, '').replace(/切り$/, ''), mai = (v) => `${v >= 1 ? Math.round(v * 2) / 2 : Math.max(.1, v).toFixed(1)}枚ほど`;
  const KAI = [[.1, '10回に1回'], [.143, '7回に1回'], [.2, '5回に1回'], [.25, '4回に1回'], [.333, '3回に1回'], [.4, '5回に2回'], [.5, '2回に1回'], [.6, '5回に3回'], [.667, '3回に2回'], [.75, '4回に3回'], [.8, '5回に4回'], [.9, '10回に9回']], kai = (p) => KAI.reduce((a, b) => (Math.abs(b[0] - p) < Math.abs(a[0] - p) ? b : a))[1];
  // アガリ率・放銃率の書き方。ここ1か所で切り替わる。今の配り直しは、押す手の放銃が2ポイントほど低く出るので、割で書く。直したエンジンが入ったら KOMAKAI を 1 に（「約24%」と書く）
  const KOMAKAI = 0, ritsu = (v) => (KOMAKAI ? `約${Math.round(100 * v)}%` : v < .05 ? '1割未満' : `約${Math.max(1, Math.round(10 * v))}割`);
  // 文の型。{ } に数と牌の名前が入る。言葉はここだけを替えれば良い。空の文は出ない
  //   kime の onaji＝あなたもミオも同じ手、oriru＝あなたは現物を切って降りた、mio＝ミオだけがこの手、futsu＝ミオの手が違う、またはミオの選択の記録が無い（賛成も反対もしない）
  //   始め方は4つ。oriru＝あなたが現物を切って降りた番は、降りたくなる訳から。kiken＝切る牌そのものが当たりやすい番は、その割合から。sente＝だれもリーチしていない番は、待ちの牌から。ほかは、手が同じかどうかから
  const BUN = {
    kime: {
      mageru: { onaji: 'このリーチ、私も打ちます。', oriru: 'でもここでは、私は{hai}を切ってリーチします。', mio: '私なら、{hai}を切ってリーチします。', futsu: '{hai}を切ってリーチした番です。' },
      osu: { onaji: 'この{hai}は、私も切ります。聴牌のまま押します。', oriru: 'でもここでは、私は{hai}を切って、聴牌のまま押します。', mio: '私なら、{hai}を切って、聴牌のまま押します。', futsu: '{hai}を切って、聴牌のまま押した番です。' },
      modosu: { onaji: 'この{hai}は、私も切ります。', oriru: 'でもここでは、私は{hai}を切って、手を残します。', mio: '私なら、{hai}を切って、手を残します。', futsu: '{hai}を切って、手を残した番です。' },   // 切ると、聴牌か一向聴から1つ戻る牌
      susumu: { onaji: 'この{hai}は、私も切ります。', oriru: 'でもここでは、私は{hai}を切ります。', mio: '私なら、{hai}を切って、手を進めます。', futsu: '{hai}を切って、手を進めた番です。' },
      sente: { onaji: '私も、ここでリーチします。', mio: '私なら、ここでリーチします。', futsu: 'ここでリーチした番です。' },
    },
    wakaru: { usui: '待ちが残り{mai}枚ですから、降りたくなるのは分かります。', futsu: '{aite}のリーチですから、降りたくなるのは分かります。', susumu: 'まだ一向聴ですから、降りたくなるのは分かります。' },
    kiken: { hai: '{hai}を切ると、この一打で放銃する確率は{pm}%です。', mageru: 'それでも、私もリーチします。', osu: 'それでも、私も切って、聴牌のまま押します。', susumu: 'それでも、私も切ります。', modosu: 'それでも、私も切って、手を残します。', hoka: 'それでも、' },   // 手が同じ時は kime の代わりに、違う時は hoka に続けて kime を言う
    wake: { zenbu: '{machi}は4枚とも見えていません。', machi: '{machi}が{awase}{mai}枚残っていて、', sente: '{machi}が{awase}{mai}枚残っています。', susumu: '手が進む牌は{mai}枚、', modosu: '{shan}に戻りますが、手が進む牌は{mai}枚あります。', ritsu: 'アガリ率は{katsu}。', saki: 'アガれば{nokori}の{ban}です。', oya: 'アガれば{nokori}の{ban}で、次は{kyoku}です。', ren: 'アガれば{nokori}の{ban}で、親番も続きます。', owari: 'アガれば{jun}着で半荘が終わります。' },
    ten: { ritsu: 'アガリ率は{katsu}、放銃率は{utsu}です。', ritsuKyoku: 'アガリ率は{katsu}、この局が終わるまでの放銃率は{utsu}です。' },   // 条件で言い切れる番。この局の中の数だけを言い、次の局の話はしない
    gen: { mae: '現物の{hai}なら、私も切ります。', ato: '無スジの牌なら切らず、安全な牌で手を残します。' },   // 現物を切って進める番で、あなたと私の手が同じ時だけ。違う時は、前の段も後ろの段も上の文のまま。牌が「中」の時も上の文（「現物のなか」と読めるため）
    kowai: { mae: '放銃率は{utsu}。', owariMade: 'この局が終わるまでの放銃率は{utsu}。', tobi: '放銃したら飛びます。', saki: '放銃したら{nokori}で、{tatakai}戦いになります。', dake: '放銃したら{nokori}です。', owari: '放銃したら{nokori}、{jun}着で半荘が終わります。' },
    daishou: { oya: '降りても{miru}は親がアガり、その時は平均{heru}減ります。', ko: '降りても{miru}はリーチした人がアガり、その時は平均{heru}減ります。', modosu: 'ここは手を作り直したいです。',   // modosu＝二向聴へ戻す手で、私の手でもある時だけ
      matsu: '1巡だけダマにして決め直すより、{sa}得です。' },
    tatakai: { top: 'トップを守る', rasu1: 'ラス抜けから1着も狙う', rasu: 'ラス抜けの', nerau: '1着を狙う', mamoru: '2着を守る' },
    memori: [[.33, '1着も充分狙えます。'], [.1, ''], [0, '1着は、ほとんどありません。']],   // [割合の下の端, 文]。トップで続く時は、同じ事の繰り返しになるので言わない
    kuwashiku: { oriru: '降り切るより、{sa}得です。', dama: '1巡だけダマにして、次の番に決め直すより、{damasa}得です。', katsu: 'アガった後：', utsu: '打った後：' },
    tsugi: { onaji: '', mageru: '次の局は、残り2〜3枚の安い愚形でもリーチで追います。', kuzusu: '次の局は、残り2〜3枚の安い愚形なら崩して守ります。', hayai: 'トップとは4000点以内なので、次の局は打点より早さです。' },   // 打ち方が替わる時だけ、「くわしく」に出す。測っていない形は黙る
  };
  // 切った後の待ち（聴牌の時だけ）
  const machi = (q) => { const T = new Array(27).fill(0), m = Math.round((14 - q.te.length) / 3); q.te.forEach((t) => { T[tileKind(t)]++; }); T[tileKind(q.a % 1000)]--; return [...T.keys()].filter((k) => { if (T[k] > 3) return false; T[k]++; const o = HANASHI.shan(T, m) < 0; T[k]--; return o; }); };
  const umeru = HANASHI.umeru, memori = (p, ban) => (ban ? BUN.memori.find((v) => p >= v[0])[1] : '');
  const tenK = (v) => `約${ten(Math.round(v / 1000) * 1000)}`, hei = (t) => (t && t[0] ? t[1] / t[0] : 0), tenH = (v) => ten(Math.round(Math.abs(v) / 100) * 100);
  // その形から、何の戦いになるか
  const kyokuna = (q, me) => `${ZAN_KYOKU[q.ky]}${q.ren ? 'の続き' : ''}${q.d === me ? 'の親番' : ''}`;
  function tatakai(q, me) { const j = junHyou(q.ky, q.d, q.p, me); return !j ? '' : q.ban === 0 ? 'top' : q.ban === 2 ? (j[0] >= .2 ? 'rasu1' : 'rasu') : j[0] >= .2 ? 'nerau' : 'mamoru'; }
  function hanasu(h, q) {
    const x = h.hands[q.i], me = h.hs, n = q.A.n, oyaR = q.R === x.d, aite = oyaR ? '親' : 'リーチした人', magari = q.a >= 1000, P = [], w = (k, o) => q[o].c[k] / n, p100 = (v) => `${Math.round(100 * v)}%`, hoka = [0, 1, 2].filter((i) => i !== me), shita = hoka.slice().sort((a, b) => x.pts[a] - x.pts[b])[0], ue = hoka.find((i) => i !== shita);
    // 平均の点だけ動いた、次の局の形。相手はリーチした人（いない時は、アガれば点の少ない人から、打てば多い人へ）
    const tsugi = (d, aiteS, katsuS) => { const p = x.pts.slice(), v = Math.round(d / 1000) * 1000; p[me] += v; p[aiteS] -= v; const ren = katsuS === x.d, o = { p, ren, ky: ren ? x.ky : x.ky + 1, d: ren ? x.d : (x.d + 1) % 3, kari: 0 }; o.ban = banme(p, x.ky, x.d, me); o.owari = p.some((v) => v <= 0) || (x.ky === 5 && (!ren || p[x.d] > Math.max(...p.filter((_, i) => i !== x.d)))); return o; };
    const utsu = w(1, 'A'), katsu = w(0, 'A'), miru = q.B.R / n, hoko = (o) => (o.owari ? '' : BUN.tsugi[hoshin(o, me)] || ''), dm = q.dm && q.dm.m >= SEN.matsu && q.dm.m > 2 * q.dm.se, aiteK = oyaR ? 'oya' : 'ko';
    // 差し込む数と言葉
    const modosu = q.sh > (q.t === 'B' ? 1 : 0), susumu = q.t === 'B' || modosu, Mc = susumu ? [] : machi(q), mio = (x.sugs || [])[q.K], kime = q.who === 'mio' ? (q.R >= 0 && q.gen ? 'oriru' : 'mio') : Number.isInteger(mio) && mio >= 0 && sameChoice(x.decs[q.K], mio, 1) ? 'onaji' : 'futsu';
    const X = { aite: oyaR ? '親' : '子', hai: hai(q.a), machi: Mc.length === 2 ? Mc.map((k) => HANASHI.nara([k])).join('と') : HANASHI.nara(Mc), awase: Mc.length > 1 ? '合わせて' : '', pm: Math.round((q.pm || 0) / 10), mai: q.mai, shan: ['聴牌', '一向聴', '二向聴', '三向聴'][q.sh] || '', katsu: ritsu(katsu), utsu: ritsu(utsu), sa: mai(q.m), miru: kai(miru), heru: tenH(hei(q.B.ten.miru)), damasa: dm ? mai(q.dm.m) : '', ...(q.gk || {}) }, iu = (t, a = {}) => umeru(t, { ...X, ...a });
    // 1 決めと、戦える訳
    const ten1 = !!(q.gk && q.gk.ten), gen = ten1 && q.gk.gen && kime === 'onaji' && !modosu && hai(q.a) !== '中', A1 = [], su = [], kt = magari ? 'mageru' : modosu ? 'modosu' : susumu ? 'susumu' : 'osu', zen = Mc.length === 1 && q.mai === 4;
    const kiken = q.R >= 0 && kime !== 'oriru' && q.pm >= SEN.kiken;
    if (q.R < 0 && Mc.length) A1.push(iu(zen ? BUN.wake.zenbu : BUN.wake.sente), iu(BUN.kime.sente[kime]), iu(BUN.wake.ritsu));
    else {
      if (kime === 'oriru') A1.push(iu(BUN.wakaru[q.t === 'B' ? 'susumu' : q.mai <= 4 ? 'usui' : 'futsu'])); else if (kiken) A1.push(iu(BUN.kiken.hai) + (kime === 'onaji' ? iu(BUN.kiken[kt]) : kime === 'futsu' ? '' : BUN.kiken.hoka));
      if (!kiken || kime !== 'onaji') A1.push(iu(gen ? BUN.gen.mae : BUN.kime[kt][kime])); if (susumu ? q.mai > 0 : Mc.length) A1.push(iu(BUN.wake[modosu ? 'modosu' : susumu ? 'susumu' : zen ? 'zenbu' : 'machi'])); A1.push(ten1 ? iu(kiken ? BUN.ten.ritsuKyoku : BUN.ten.ritsu) : iu(BUN.wake.ritsu));
    }
    if (ten1) P.push(A1.join(''), gen ? BUN.gen.ato : q.gk.ten); else {
    if (q.A.ten.katsu[0]) { const d = hei(q.A.ten.katsu), o = tsugi(d, q.R < 0 ? shita : q.R, me), j = o.owari ? null : junHyou(o.ky, o.d, o.p, me); A1.push(o.owari ? iu(BUN.wake.owari, { jun: o.ban + 1 }) : iu(BUN.wake[o.d !== me ? 'saki' : o.ren ? 'ren' : 'oya'], { nokori: tenK(o.p[me]), ban: BAN[o.ban], kyoku: kyokuna(o, me) }) + (j ? memori(j[0], o.ban) : '')); if (hoko(o)) su.push(BUN.kuwashiku.katsu + hoko(o)); }
    P.push(A1.join(''));
    // 2 怖さと、降りた時の代償
    const A2 = []; if (q.R >= 0 && q.A.ten.utsu[0]) { const d = hei(q.A.ten.utsu), o = tsugi(d, q.R, q.R), nokori = tenK(o.p[me]), tt = o.owari ? '' : tatakai(o, me); A2.push(iu(kiken ? BUN.kowai.owariMade : BUN.kowai.mae) + (o.p[me] <= 0 ? BUN.kowai.tobi : o.owari ? iu(BUN.kowai.owari, { nokori, jun: o.ban + 1 }) : tt ? iu(BUN.kowai.saki, { nokori, tatakai: BUN.tatakai[tt] }) : iu(BUN.kowai.dake, { nokori }))); if (hoko(o)) su.push(BUN.kuwashiku.utsu + hoko(o)); }
    if (q.R < 0) A2.push(iu(BUN.daishou.matsu)); else if (q.B.ten.miru[0]) A2.push(iu(BUN.daishou[aiteK])); if (q.R >= 0 && modosu && kime !== 'futsu') A2.push(BUN.daishou.modosu); if (A2.length) P.push(A2.join(''));
    // 3 答えが替わる所
    if (q.so) P.push(q.so);
    }
    if (q.R >= 0) su.unshift(iu(BUN.kuwashiku.oriru)); if (dm) su.splice(1, 0, iu(BUN.kuwashiku.dama));
    const K = [...new Set(Object.keys(q.A.kata).concat(Object.keys(q.B.kata)))].map((k) => [k, ((q.A.kata[k] || 0) - (q.B.kata[k] || 0)) / n]).sort((a, b) => b[1] - a[1])[0], f = K && K[0].split('.').map(Number), hiku = !K || K[1] < .05 ? '' : `この手で一番増える形：${K[0] === 'owari' ? 'この局で半荘が終わる' : `${BAN[f[1]]}で${ZAN_KYOKU[f[0]]}${f[2] ? 'の親' : ''}`}`;
    const naga = (o) => { const m = Object.values(o).reduce((a, b) => a + b, 0); return Object.keys(o).map(Number).sort((a, b) => a - b).map((v) => [v, o[v] / m]).filter(([, r]) => r >= .05).map(([v, r]) => `${v}点 ${p100(r)}`).join('、'); }, b2 = q.t === 'C' ? '1巡ダマ' : '降り切る', ho = (o, L) => ritsu(L.reduce((a, z) => a + (o.ho[z] || 0), 0) / n), KAE = ['mageru', 'kuzusu', 'hayai'];
    const hyou = [['', 'この手', b2], ['アガる', ritsu(katsu), ritsu(w(0, 'B'))], ['打つ', ritsu(utsu), ritsu(w(1, 'B'))]].concat(q.R >= 0 ? [[oyaR ? '親のアガリ' : '先のリーチのアガリ', ritsu(q.A.R / n), ritsu(q.B.R / n)]] : [], ten1 ? [] : BAN.map((t, z) => [`この局の後に${t}`, ritsu(q.A.ban[z] / n), ritsu(q.B.ban[z] / n)]), ten1 ? [] : [['次の局も打ち方は同じ', ho(q.A, ['onaji']), ho(q.B, ['onaji'])], ['次の局で打ち方を替える', ho(q.A, KAE), ho(q.B, KAE)], ['打ち方が測れていない', ho(q.A, ['mada']), ho(q.B, ['mada'])], ['半荘が終わる', ho(q.A, ['owari']), ho(q.B, ['owari'])]]);
    const fu = (v) => { const t = Math.abs(v).toFixed(1); return `${+t === 0 ? '±' : v > 0 ? '+' : '−'}${t}枚`; }, uchiwake = [['この手の結末', '割合', `${b2}との差`]].concat(q.A.U.map(([c, v], i) => [['アガる', '打つ', 'ツモられる', 'ほか'][i], ritsu(c / n), fu(v / n)]), [['合計', '', fu(q.A.U.reduce((a, [, v]) => a + v, 0) / n)]]);
    if (hiku && !ten1) su.push(hiku); if (Object.keys(q.A.agari).length) su.push(`アガリの点：平均${Math.round(heikin(q.A.agari) / 100) * 100}点（${naga(q.A.agari)}）`); if (Object.keys(q.A.uchi).length) su.push(`${aite}に打つ点：平均${Math.round(heikin(q.A.uchi) / 100) * 100}点（${naga(q.A.uchi)}）`);
    if (!ten1 && (q.A.ho.mada || q.B.ho.mada)) su.push('測れていない物：飛びそうな人がいる局、トップが24000点以上離れた局、南3局の一部で、次の局の打ち方をどう替えるか。'); if (q.t !== 'B' && magari) su.push('ダマは、1巡だけ待って次の番に決め直す道だけを比べました。待ちが良くなるまで待つダマとは、比べていません。');
    su.push(`話の中の差は${q.n}回、表は${n}回を数えた物なので、合計が少し違う事があります。この後のあなたの番はミオ、相手の2人はミオの速い打ち方です。リーチしていない人のアガリは、満貫と見なしました。人の卓の割合ではありません。`); return { P, hyou, uchiwake, su };
  }

  // ---- 画面：見直しの帳面の中の段と、話の紙
  const midashi = (h, q) => { const x = h.hands[q.i]; return `${ZAN_KYOKU[x.ky]}${x.h ? `${x.h}本場` : ''}・${q.jun}巡目`; }, bamen = (h, q) => { const x = h.hands[q.i]; return `${q.R < 0 ? '先手の聴牌' : `${q.R === x.d ? '親' : '子'}のリーチに${q.t === 'A' ? '聴牌' : '一向聴'}`}`; };
  function hiraku(h, q) {
    const z = naoWaku(), k = z.querySelector('.zfk'), b = z.querySelector('.zfb'), c = b.cloneNode(true), hd = nel('div', 'zfh'), t = nel('h2', '', midashi(h, q)), te = nel('div', 'zht'), bun = nel('div', 'zhb ktb'), d = document.createElement('details'), o = hanasu(h, q), modosu = () => { c.replaceWith(b); z.classList.remove('zh'); }; c.textContent = '‹ 戻る'; c.addEventListener('click', () => { modosu(); naoKami(); }); b.replaceWith(c);
    t.append(nel('small', '', `${ten(h.hands[q.i].pts[h.hs])}持ち　${bamen(h, q)}`)); hd.append(t); q.te.slice().sort((a, e) => a - e).forEach((v) => { const e = tileEl(v); if (v === q.a % 1000) e.classList.add('zhk'); te.append(e); });
    o.P.forEach((s) => bun.append(nel('p', '', s)));
    const hy = nel('div', 'kthw'); [o.hyou, o.uchiwake].forEach((H) => { const t = nel('table', 'kth'); H.forEach((r, i) => { const tr = nel('tr', ''); r.forEach((v, j) => tr.append(nel(i && j ? 'td' : 'th', '', v))); t.append(tr); }); hy.append(t); }); d.append(nel('summary', '', 'くわしく'), hy, ...o.su.map((s) => nel('p', '', s)));
    const g = nel('button', 'ktg', 'この場面を開く ›'); g.type = 'button'; g.addEventListener('click', () => { if (MIRU.ma) return; modosu(); z.classList.remove('on'); miruHiraku(q.i, q.K); }); hd.append(g); k.replaceChildren(hd, te, bun, d); z.classList.add('on', 'zh'); k.scrollTop = 0; jpMark(z); miruMatsu(350);
  }
  function narabe(box, h, T) {
    const K = T.kata; box.replaceChildren(); if (dame === h.id) { box.append(nel('p', 'zfy', '分かれ目は、調べられませんでした。')); return; }
    if (!K || K.v !== V) { box.append(nel('p', 'zfy', '分かれ目になった番を調べています。先に、ほかの手を見られます。')); return; } if (!K.L.length) return;
    const g = nel('div', 'zfh zfh2'); g.append(nel('h2', '', `分かれ目　${K.L.length}つ`)); box.append(g, nel('p', 'zfy zfse', '打った時とアガった時で、この後が大きく替わる番です。'));
    K.L.forEach((q) => { const b = nel('button', 'zfr zfmr'), n = nel('span', 'zfd', ZAN_KYOKU[h.hands[q.i].ky]), te = nel('span', 'zfte'), e = nel('span', 'zfhito'), s = nel('span', 'zfp'); b.type = 'button'; n.append(nel('small', '', `${h.hands[q.i].h ? `${h.hands[q.i].h}本場・` : ''}${q.jun}巡目`)); e.append(nel('small', '', q.who === 'mio' ? 'ミオ' : 'あなた'), tileEl(q.a % 1000), nel('b', '', q.a >= 1000 ? '切りリーチ' : 'を切る')); te.append(e); s.append(nel('b', 'sumi', bamen(h, q)), nel('small', '', '話を聞く')); b.append(n, te, s); b.addEventListener('click', () => { if (!MIRU.ma) hiraku(h, q); }); box.append(b); });
  }
  window.KATARU = { V, sokuriBun, ato, hoshin, junHyou, hanasu, mitate, BUN, tomeru,
    oku(l, h, T) { const box = nel('div', 'ktw'); l.append(box); narabe(box, h, T); if (dame === h.id || (T.kata && T.kata.v === V) || ima === h.id) return; if (ima) tomeru(); shiraberu(h, T, () => { const o = document.querySelector('#zf .ktw'); if (o && MIRU.kotae && MIRU.kotae.id === h.id) { narabe(o, h, MIRU.kotae); jpMark($('zf')); } }); } };
})();
