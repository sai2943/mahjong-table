// 「ミオの授業」の「待ちの稽古」。清一色の一向聴に、考えていない牌が重なって広がり、聴牌するまでを、3つの場面でつなげて解く。形は keiko.css
//   五等の「ミオの授業」の目次（jugyou.js）と、ザンの「習う」の一覧（zan/zan_mondai.js）の両方から、同じ物を開く。無い時は、入口を出さないだけ
//   時計は持たない。速さは計らず、どこにも出さない。対局・成績・記録には触らず、端末に書くのは KEY の1つだけ
(() => {
  const KEY = 'tsuki.keiko.v1', NE = window.ZAN_SITE || '', ZAN = !!window.ZAN_SITE;
  // 組：na 名、se 目次の台詞、m 問。問は [一向聴の13枚（1〜9が何枚ずつか）, 重なる牌, 聴牌する牌, 1つめで切る牌, 狙い]。牌は 0〜8。後の2つは、始めの組には無い（1つめで切る牌は、受けが一番広い牌）
  //   七対子を数えても数えなくても、答えが替わらない物だけを入れる。受けが同じ枚数で並ぶ切り方は、どれも正解。やさしい順
  const KUMI = [
    { na: 'はじめの8問', se: '', m: [
      ['102310321', 2, 5], ['121213012', 1, 1], ['102102331', 6, 4], ['123010231', 6, 3],
      ['120212131', 5, 7], ['121132012', 1, 1], ['120121132', 4, 1], ['131220103', 8, 5],
    ] },
    { na: '4枚目が来る形', se: '暗刻が四枚になる形です。残すか、切るか、カンするかを比べます。', m: [
      ['101212033', 7, 6, 7, 'カンでも良い'], ['110330221', 3, 8, 3, 'カンでも良い'], ['301331011', 0, 2, 0, 'カンでも良い'], ['121321021', 3, 6, 8, '4枚とも残す'],
      ['131131012', 5, 1, 7, '聴牌で4枚目'], ['120302131', 4, 3, 0, '聴牌で4枚目'], ['210302131', 4, 3, 8, '聴牌で4枚目'], ['210212131', 3, 7, 8, '聴牌で4枚目'],
      ['110221312', 6, 8, 0, '4枚とも残す'], ['120221131', 4, 7, 0, '聴牌で4枚目'], ['121312012', 5, 5, 7, '聴牌で4枚目'], ['211213012', 3, 3, 7, '聴牌で4枚目'],
      ['110213131', 1, 7, 0, '聴牌で4枚目'], ['211121023', 8, 0, 8, 'カンでも良い'], ['123203101', 5, 7, 5, 'カンでも良い'], ['301101232', 0, 1, 0, 'カンでも良い'],
    ] },
    { na: '受けが広がる形', se: '一枚重なって、受けが広がる形です。先に切る牌を決めておきましょう。', m: [
      ['210121312', 4, 7, 1, '対子が暗刻に'], ['120221131', 4, 2, 0, '対子が暗刻に'], ['111232012', 1, 8, 4, '聴牌で暗刻が増える'], ['322121011', 7, 6, 0, '対子が増える'],
      ['120211132', 6, 2, 7, '順子がつながる'], ['131312011', 8, 8, 0, '聴牌で暗刻が増える'], ['120131311', 8, 1, 0, '聴牌で暗刻が増える'], ['120211213', 4, 3, 0, '聴牌で暗刻が増える'],
      ['321020122', 7, 5, 4, '対子が暗刻に'], ['221213011', 4, 1, 8, '聴牌で暗刻が増える'], ['213010321', 0, 8, 6, '対子が暗刻に'], ['101212132', 2, 2, 0, '聴牌で暗刻が増える'],
      ['211213012', 3, 0, 7, '対子が暗刻に'], ['123031201', 5, 0, 2, '順子がつながる'], ['221023201', 0, 3, 5, '対子が暗刻に'], ['211231021', 5, 6, 8, '順子がつながる'],
      ['321122011', 8, 6, 7, '対子が増える'], ['131203021', 4, 6, 0, '順子がつながる'],
    ] },
  ];
  // 狙い：1問に1つ。最後の答えの所に出す
  const NERAI = {
    カンでも良い: '4枚目は、切ってもカンしても受けが同じ形。カンは嶺上の1枚を引ける分だけ速い。',
    '4枚とも残す': '4枚持ったまま、ほかの牌を切る形。カンすると受けが減る。',
    聴牌で4枚目: '聴牌する番に4枚目が来る形。その牌は、切ってもカンしても聴牌しない。4枚とも残して、ほかの牌を切る。',
    対子が暗刻に: '対子が暗刻になって、受けが広がる形。',
    聴牌で暗刻が増える: '聴牌する番に暗刻が増える形。手の中の暗刻は、どれも2枚を雀頭に見る読み方を試す。',
    対子が増える: '対子が1つ増えて、受けが広がる形。',
    順子がつながる: '1枚足りなかった所がつながって、受けが広がる形。',
  };

  // ---- 計算（1色。c＝1〜9が何枚ずつか）
  const memo=new Map(),key=(c,h)=>c.join('')+h;
  const dec=(c,h)=>{const k=key(c,h);if(memo.has(k))return memo.get(k);let r=null;const i=c.findIndex(x=>x);
   if(i<0)r=!h;else{r=false;const go=(L,g)=>{if(r)return;const d=c.slice();for(const x of L)d[x]--;if(dec(d,g))r=true};
   if(h&&c[i]>=2)go([i,i],0);if(c[i]>=3)go([i,i,i],h);if(i<7&&c[i+1]&&c[i+2])go([i,i+1,i+2],h)}memo.set(k,r);return r};
  // 読み方：1色の並び c（9組）を、雀頭と面子に分けて、残った形で読む
  const mach1=(c)=>{const n=c.reduce((a,b)=>a+b,0)%3;return n?[...c.keys()].filter(w=>{if(c[w]>3)return false;const d=c.slice();d[w]++;return dec(d,n===1?1:0)}):[]};
  const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
  const mentsu=(c)=>{const r=[];for(let i=0;i<9;i++){if(c[i]>2)r.push([i,i,i]);if(i<7&&c[i]&&c[i+1]&&c[i+2])r.push([i,i+1,i+2])}return r};
  const herasu=(c0)=>{const W=mach1(c0),mm=new Map();const sum=c=>c.reduce((a,b)=>a+b,0);const f=(c)=>{const k=c.join('');if(mm.has(k))return mm.get(k);let b=c;const L=mentsu(c);if(sum(c)%3===1&&sum(c)>3)c.forEach((x,i)=>{if(x>1)L.push([i,i])});
   for(const m of L){const d=c.slice();m.forEach(i=>d[i]--);if(same(mach1(d),W)){const r=f(d);if(sum(r)<sum(b))b=r}}mm.set(k,b);return b};return f(c0)};
  const tanki=(c)=>[...c.keys()].filter(i=>{if(!c[i]||c[i]>3)return false;const d=c.slice();d[i]--;return dec(d,0)});
  const herasuT=(c)=>{const T=tanki(c),f=(c)=>{let b=c;for(const m of mentsu(c)){const d=c.slice();m.forEach(i=>d[i]--);if(same(tanki(d),T)){const r=f(d);if(r.reduce((x,y)=>x+y)<b.reduce((x,y)=>x+y))b=r}}return b};return f(c)};
  // 雀頭の決め方ごとに1行。atama＝雀頭（-1は外、-2は雀頭が無いと見る）、L＝残して読む形、w＝待ち
  const yomi=(c)=>{const W=mach1(c),n=c.reduce((a,b)=>a+b,0),out=[],put=(atama,L,w)=>{w=w.filter(x=>W.includes(x));if(w.length)out.push({atama,L,w})};
   if(n%3===2)return [{atama:-1,L:herasu(c),w:W}];
   c.forEach((x,i)=>{if(x>1){const d=c.slice();d[i]-=2;if(mach1(d).length)put(i,herasu(d),mach1(d))}});if(tanki(c).length)put(-2,herasuT(c),tanki(c));
   const nok=new Set(W),r=[];while(nok.size){let b=null,bs=0;for(const o of out){const g=o.w.filter(x=>nok.has(x)).length*100-o.L.reduce((a,b)=>a+b,0);if(o.w.some(x=>nok.has(x))&&(!b||g>bs)){b=o;bs=g}}if(!b)break;r.push(b);b.w.forEach(x=>nok.delete(x))}return r};
  // 清一色（9組）。qk＝カンした牌（待ちにも引く牌にも数えない）
  const kaeC=(c,i,d)=>{const r=c.slice();r[i]+=d;return r};
  const matiQ=(c,qk=-1)=>mach1(c).filter(w=>w!==qk);
  const maiC=(c,L)=>L.reduce((a,w)=>a+4-c[w],0);
  const kiruC=(d,qk=-1)=>{const R=[];d.forEach((x,k)=>{if(x){const e=kaeC(d,k,-1),w=matiQ(e,qk);if(w.length)R.push({k,w,n:maiC(e,w)})}});return R.sort((a,b)=>b.n-a.n||a.k-b.k)};
  const ukeC=(g,qk=-1)=>[...g.keys()].filter(i=>i!==qk&&g[i]<4&&kiruC(kaeC(g,i,1),qk).length>0);
  const kanC=(d)=>{const q=d.indexOf(4);if(q<0)return null;const e=kaeC(d,q,-4),w=matiQ(e,q),u=w.length?[]:ukeC(e,q);return{q,w,u,n:maiC(e,w.length?w:u)}};
  // 1つめの問い：切る牌ごとの、聴牌になる牌
  const hiroC=(d)=>{const R=[];d.forEach((x,k)=>{if(x){const e=kaeC(d,k,-1),u=ukeC(e);R.push({k,w:u,n:maiC(e,u)})}});return R.sort((a,b)=>b.n-a.n||a.k-b.k)};
  // 聴牌までの速さ：4回引くうちに引ける割合。カンは嶺上の分だけ1回多い。見えていない牌は98枚とする
  const hayasa=(n,t)=>1-Math.pow(1-n/98,t);
  const kanyoi=(d,n)=>{const k=kanC(d);return !!k&&hayasa(k.n,5)>=hayasa(n,4)-.02};
  // 入る牌ごとの、一番枚数の多い切り方（furi＝前に切った牌。待ちに入る切り方はフリテンなので除く）
  const iriC=(g,furi)=>ukeC(g).map(i=>{const L=kiruC(kaeC(g,i,1)),R=L.filter(r=>!r.w.includes(furi)),m=R.length?R[0].n:0;return{i,L:R.filter(r=>r.n===m),furi:!R.length,n:m,left:4-g[i]}});
  // 先に決める切る牌：一番多くの枚数で最善になる牌から2つまで
  const sakiC=(I)=>{const o=[];let L=I.filter(x=>x.L.length);while(o.length<2&&L.length){let b=-1,bn=0;for(let k=0;k<9;k++){const n=L.filter(x=>x.L.some(r=>r.k===k)).reduce((a,x)=>a+x.left,0);if(n>bn){b=k;bn=n}}o.push({k:b,i:L.filter(x=>x.L.some(r=>r.k===b)).map(x=>x.i)});L=L.filter(x=>!x.L.some(r=>r.k===b))}return o};

  // ---- 部品
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const B = (c, x, fn) => { const b = E('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const NARABI = [...Array(9).keys()], kaiten = (c) => c.flatMap((n, k) => Array(n).fill(k)), ni = (s) => [...s].map(Number);
  const na = (k) => (k + 1) + (T.o ? '索' : '筒');
  // 5は、ザンでは4枚とも赤。五等では黒2枚・金1枚・紫1枚なので、1つの手の中の3枚めを金、4枚めを紫にする。su＝その手で、もう並べた5の枚数（手を分けて並べる時は、同じ物を渡す）
  const hai = (k, su) => { const j = k !== 4 ? 0 : ZAN ? 3 : su ? su.n++ : 0, e = tileEl((k + T.o) * 4 + j, 'kt'); e.setAttribute('aria-label', na(k) + (ZAN || j < 2 ? '' : j === 2 ? '（金）' : '（紫）')); return e; };
  const te = (L, c, su = { n: 0 }) => { const s = E('span', 'kte' + (c ? ' ' + c : '')); s.append(...L.map((k) => hai(k, su))); return s; };
  const P = (c, ...x) => { const p = E('p', c); p.append(...x); return p; };
  const yomu = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}').s; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const kaku = (id, r) => { try { const s = yomu(); s[id] = r; localStorage.setItem(KEY, JSON.stringify({ s, k: ku })); } catch (e) { /* 残せなくても解ける */ } };
  const idOf = (i) => MON[i].slice(0, 3).join('-'), kiroku = (i, s) => { const r = s[idOf(i)]; return Array.isArray(r) ? r : null; }, sumi = (r) => r.every((x) => x === 1);

  let ku = 0, MON = KUMI[0].m;   // 今の組
  const kumi = (j) => { ku = KUMI[j] ? j : 0; MON = KUMI[ku].m; };
  let ura = [], box = null, moto = null, kara = '', tojita = null, oshi = 0;
  let T = { o: 0 };   // 今の問。i 何問め／h 元の13枚／x 重なる牌／y 聴牌する牌／D 1つめで切る牌／g 広がった13枚／p 場面／z 今の手／cut 選んだ牌（9＝カン）／sel 押した牌／r 合っていたか
  const ima = () => performance.now(), matsu = () => { oshi = ima() + 350; };   // 画面が替わった直後の指は数えない

  // 台詞は1つ36字まで。数字は図に出す
  const SE = {
    jun: '聴牌してから考えるのは大変です。その前に、ここまで決めておきます。',
    toi: ['思いがけない牌が重なりました。どれを切ると、受けが一番広いですか。', '何が入ると聴牌ですか。', '聴牌する牌が来ました。切る牌と、その時の待ちを押してください。'],
  };

  // ---- 枠
  function waku(men, se, naka) {
    matsu(); box.dataset.men = men; box.classList.remove('kota');
    const m = E('div', 'kmio'), i = E('img'); i.src = NE + 'mio.webp'; i.alt = 'ミオ'; i.draggable = false; m.append(i);
    const s = E('div', 'kse'); s.setAttribute('aria-live', 'polite'); s.append(E('b', '', 'ミオ'), E('p', '', se)); if (!se) s.style.visibility = 'hidden';   // 話す事が無い時は、名前も出さない
    box.querySelector('.knaka').replaceChildren(m, s, ...naka); box.querySelector('.knaka').scrollTop = 0;
  }
  const iu = (t) => { const e = box.querySelector('.kse'); e.lastChild.textContent = t; e.style.visibility = t ? '' : 'hidden'; };

  // ---- 目次
  function top() {
    const s = yomu(), f = MON.findIndex((_, i) => !kiroku(i, s)), n = f < 0 ? MON.findIndex((_, i) => !sumi(kiroku(i, s))) : f;
    const k = E('div', 'kami'), h = E('header'), g = E('div', 'kban'); T = { o: 0 };
    const ta = E('div', 'ktab'); KUMI.forEach((x, j) => { const b = B('', x.na, () => { if (ima() < oshi) return; kumi(j); top(); box.querySelectorAll('.ktab button')[j].focus({ preventScroll: true }); }); const w = x.na.search(/[がの]/) + 1; b.replaceChildren(E('span', '', x.na.slice(0, w)), E('span', '', x.na.slice(w))); b.setAttribute('aria-pressed', j === ku); ta.append(b); });
    h.append(E('h1', '', '待ちの稽古'), E('small', '', `${MON.length}問`)); if (MON.length > 8) g.classList.add('ooi'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '問を選ぶ');
    MON.forEach((_, i) => { const r = kiroku(i, s), j = r ? (sumi(r) ? '済' : '見直す') : 'まだ', b = B(r ? (sumi(r) ? 'sumi' : 'mina') : '', undefined, () => hajime(i)); b.append(E('b', '', `${i + 1}`), E('small', '', j)); b.setAttribute('aria-label', `${i + 1}問め、${j}`); g.append(b); });
    k.append(h, ta, ...(MON.length > 8 ? [] : [P('kset', '清一色の一向聴に、考えていない牌が重なる。1問は3つの場面です。')]), g);
    const w = E('div', 'kshita'); w.append(B('kshizu', '支度の順番', junban), B('kkin', f < 0 && n >= 0 ? `${n + 1}問めを見直す` : n < 1 ? '1問めから' : `${n + 1}問めから続ける`, () => hajime(Math.max(0, n))));
    waku('top', KUMI[ku].se, [B('kshizu kmodoru', '‹ ' + kara, tojiru), k, w]);
  }
  // 支度の順番
  function junban() {
    const k = E('div', 'kami'), h = E('header'), n = E('div', 'kyomi'), o = E('ol');
    ['暗刻があるなら、4枚目が来た時を先に考える。一向聴で4枚目を引いてカンしても、残りの10枚だけでは聴牌していない（嶺上の牌で聴牌する事はある）。4枚とも手に残すか1枚切れば、その場で聴牌する事がある。', '切る牌を1枚、仮に決める。2枚ある牌から探す。', 'それを抜いた12枚に、入る牌を1種ずつ足して待ちを読む。', '待ちが狭い、または聴牌しない牌の分だけ、2枚目の切る牌を決める。'].forEach((t) => o.append(E('li', '', t)));
    h.append(E('h1', '', '支度の順番'));
    n.append(o, P('kchu', '聴牌になる牌が6種以上ある清一色の一向聴を、全部数えました（七対子の聴牌は数えません）。切る牌をうまく1枚選べば入る牌の62%で、2枚なら90%で、一番枚数の多い待ちになります。この順番で実戦が楽になるかは、まだ測っていません。'),
      P('kchu', '自分で4枚使った牌は待ちに数えず、待ちが全部それならノーテンです。リーチの後は、待ちが替わらない時だけカンできます。'));
    k.append(h, n); const w = E('div', 'kshita'); w.append(E('span'), B('kkin', '問を選ぶ', top)); waku('jun', SE.jun, [B('kshizu kmodoru', '‹ 待ちの稽古', top), k, w]); n.tabIndex = 0;
  }

  // ---- 1問。2回めからは、裏返しと色の入れ替えで、同じ手を覚えてしまわないようにする
  function hajime(i) {
    if (ima() < oshi) return;
    const [s, x, y, d1] = MON[i], nido = !!kiroku(i, yomu()), ura = nido && Math.random() < .5, f = (k) => (ura ? 8 - k : k), h = ni(s); if (ura) h.reverse();
    T = { i, h, x: f(x), y: f(y), o: (i % 2) ^ (nido && Math.random() < .5 ? 1 : 0) ? 9 : 0, p: 0, r: [] };
    T.D = d1 === undefined ? hiroC(kaeC(h, T.x, 1))[0].k : f(d1); T.g = kaeC(kaeC(h, T.x, 1), T.D, -1); toi();
  }
  function toi() {
    const z = T.z = T.p === 0 ? kaeC(T.h, T.x, 1) : T.p === 1 ? T.g : kaeC(T.g, T.y, 1); Object.assign(T, { cut: -1, sel: new Set(), done: false });
    const obi = E('div', 'kobi'), d = E('span', 'kdan'); NARABI.slice(0, 3).forEach((j) => d.append(E('i', j < T.p ? 'mae' : j === T.p ? 'ima' : ''))); d.setAttribute('role', 'img'); d.setAttribute('aria-label', `3つの場面のうち${T.p + 1}つめ`);
    obi.append(B('kshizu', 'やめる', top), E('b', '', `${T.i + 1}問め`), d);
    const ita = E('div', 'kita'), dai = E('p', 'kdai');
    if (T.p === 2) dai.append(E('span', 'kkiru', '切る牌を手牌から'), '、', E('span', 'kmatsu', '待ちをここから'));
    else dai.textContent = T.p === 0 ? 'どれを切る？' : '聴牌になる牌を全部';
    ita.append(dai);
    if (T.p) { const p = E('div', 'kpal'); NARABI.forEach((k) => { const b = B('', undefined, () => mati(k, b)); b.dataset.k = k; b.setAttribute('aria-pressed', 'false'); b.append(hai(k)); p.append(b); }); ita.append(p); }
    else ita.append(P('kset', '聴牌になる牌の枚数が、一番多く残る切り方を選びます。手牌の右の端が、いま重なった牌です。'));
    const hand = E('div', 'khand'), tsumo = T.p === 0 ? T.x : T.p === 2 ? T.y : -1, L = kaiten(tsumo < 0 ? z : kaeC(z, tsumo, -1)); const su = { n: 0 }; hand.setAttribute('role', 'group'); hand.setAttribute('aria-label', '手牌');
    const te1 = (k, c) => { const b = T.p === 1 ? E('span', c) : B(c, undefined, () => kiri(k, b)); b.dataset.k = k; b.append(hai(k, su)); hand.append(b); }; L.forEach((k) => te1(k, '')); if (tsumo >= 0) te1(tsumo, 'tsumo');
    const w = E('div', 'kbtn'); if (T.p !== 1 && z.includes(4)) { const c = B('kshizu kkan', 'カンする', () => kiri(9, c)); c.setAttribute('aria-pressed', 'false'); w.append(c); }
    const kime = B('kkin', '決める', kimeru); kime.disabled = true; w.append(kime);
    waku('toi', SE.toi[T.p], [obi, ita, hand, w]);
  }
  const oseru = () => { box.querySelector('.kkin').disabled = !(T.p === 1 ? T.sel.size : T.cut === 9 || (T.cut >= 0 && (T.p === 0 || T.sel.size))); };
  const osu = (b, on) => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); };
  function kiri(k, b) {
    if (T.done) return; T.cut = k; box.querySelectorAll('.khand button, .kkan').forEach((x) => osu(x, x === b));
    if (k === 9) { T.sel.clear(); box.querySelectorAll('.kpal button').forEach((x) => osu(x, false)); } oseru();
  }
  function mati(k, b) { if (T.done || T.cut === 9) return; const on = !T.sel.has(k); if (on) T.sel.add(k); else T.sel.delete(k); osu(b, on); oseru(); }
  // 2つめの場面だけ、外れた時は答えの前に1回、足りないか余分があるかだけを言う。牌は言わず、選んだ牌は残す。3つめでは、切る牌が合っているかまで分かってしまうので言わない
  function hinto() {
    if (T.p !== 1 || T.hin) return false; const U = ukeC(T.z), nuke = U.some((k) => !T.sel.has(k)), yobun = [...T.sel].some((k) => !U.includes(k)); if (!nuke && !yobun) return false;
    T.hin = true; oshi = ima() + 700; const d = box.querySelector('.kdai'); d.setAttribute('role', 'status'); d.textContent = nuke && yobun ? '足りない牌も、余分な牌もあります' : nuke ? '聴牌になる牌が、まだあります' : '聴牌しない牌が、混ざっています';
    box.querySelector('.kkin').textContent = '答えへ'; iu('もう一度だけ、見直せます。'); return true;
  }
  function kimeru() { if (ima() < oshi) return; matsu(); if (!T.done) { if (!hinto()) kotae(); } else if (T.p < 2) { T.p++; toi(); } else if (T.i + 1 < MON.length) { oshi = 0; hajime(T.i + 1); } else top(); }

  // ---- 答え。選んだ牌と一番多い牌を、同じ表の中で見比べる
  const gyo = (r, ichi, ato) => { const d = E('div', 'kgyo' + (r.k === T.cut ? ' mine' : '') + (ichi ? ' ichi' : '')), a = E('span', 'kf', [ichi ? '一番多い' : '', r.k === T.cut ? '選んだ牌' : ''].filter(Boolean).join('・')); d.append(te([r.k]), E('b', '', `${r.n}枚`), te(r.w), a); if (ato) d.append(E('small', '', ato)); return d; };
  const kanGyo = (kz, t) => { const d = E('div', 'kgyo' + (T.cut === 9 ? ' mine' : '')); d.append(E('span', 'kkn', 'カン'), E('b', '', kz.n ? `${kz.n}枚` : '―'), te(kz.u), E('span', 'kf', T.cut === 9 ? '選んだ' : ''), E('small', '', t)); return d; };
  // 入る牌ごとの一覧
  function ichiran() {
    const f = document.createDocumentFragment(), I = iriC(T.g, T.D), S = sakiC(I), g = E('div', 'kiri'), nashi = (k, t) => g.append(te([k]), E('span', 'hiro', t));
    ['入る牌', '切る牌', '待ち', '枚数'].forEach((t) => g.append(E('span', 'kasira', t)));
    I.forEach((x) => { if (!x.L.length) nashi(x.i, '聴牌するが、どの切り方もフリテン'); x.L.forEach((r, j) => g.append(j ? E('span') : te([x.i]), te([r.k]), te(r.w), E('b', '', `${r.n}`))); });
    NARABI.filter((k) => !I.some((x) => x.i === k)).forEach((k) => nashi(k, T.g[k] < 4 ? '聴牌しない' : '自分で4枚持っているので、もう来ない'));
    const p = P('ksaki', '先に決めるなら、'); S.forEach((s, j) => p.append(te([s.k]), j ? `も決めておくと、あと${s.i.length}種。` : `切り。入る${I.length}種のうち${s.i.length}種で、一番多い待ちになる。`)); f.append(p, g); return f;
  }
  // 雀頭の決め方ごとの読み方
  function yomikata(c) {
    const f = document.createDocumentFragment();
    yomi(herasu(c)).forEach((y) => { const p = P('kyo'), su = { n: 0 }; if (y.atama >= 0) p.append('雀頭を ', te([y.atama, y.atama], 'hd', su), ' と見る。'); else p.append(y.atama === -2 ? '雀頭が無いと見る。' : '雀頭は外。'); p.append('残りは ', te(kaiten(y.L), 'nk', su), E('span', 'kf', '待ち'), te(y.w)); f.append(p); }); return f;
  }
  function kotae() {
    const z = T.z, kz = T.p === 1 ? null : kanC(z), fu = []; let ok, se; T.done = true; box.classList.add('kota');
    box.querySelectorAll('.khand button, .kpal button').forEach((b) => { b.disabled = true; }); const kb = box.querySelector('.kkan'); if (kb) kb.remove();
    const hit = (k) => { const b = [...box.querySelectorAll('.khand > *')].find((x) => +x.dataset.k === k); if (b) b.classList.add('hit'); };
    const men = (t, ...x) => { const d = E('div', 'kmen'); d.append(...x); fu.push([t, d]); };
    if (T.p === 0) {
      const R = hiroC(z), y = kanyoi(z, R[0].n), nT = R.filter((r) => r.n === R[0].n).length, su = Math.max(3, nT), L = R.slice(0, su), m = R.findIndex((r) => r.k === T.cut); if (m >= su) L.push(R[m]);
      ok = (m >= 0 && m < nT) || (T.cut === 9 && y); T.r[0] = +ok; L.slice(0, nT).forEach((r) => hit(r.k));
      se = ok ? (T.cut === 9 ? (kz.n >= R[0].n ? '受けが減らず、嶺上の牌もすぐ引けます。カンも良い形です。' : '嶺上の牌をすぐ引けるので、カンでも速さはほとんど同じです。') : 'はい、それが一番広い形です。') : T.cut === 9 ? 'カンすると受けが減ります。' : `${R.slice(0, nT).map((r) => na(r.k)).join('か')}を切ると、受けが一番広いです。`;
      men('', ...L.map((r, j) => gyo(r, j < nT)), ...(kz ? [kanGyo(kz, y ? (kz.n >= R[0].n ? '受けは同じで、嶺上の1枚をすぐ引ける分だけ速い。どちらも正解' : '嶺上の1枚をすぐ引ける。聴牌までの速さはほぼ同じなので、どちらも正解') : kz.n ? '嶺上の1枚をすぐ引けるが、受けが大きく減る' : '一向聴から遠のく')] : []), P('ksaki', `${nT > 1 ? '枚数が並んだ切り方は、どれも正解です。' : ''}この先は、${na(T.D)}を切った形で続けます。`), P('kchu', '枚数だけの比べです。七対子の聴牌は数えません。'));
    } else if (T.p === 1) {
      const U = ukeC(z), nuke = U.filter((k) => !T.sel.has(k)), yobun = [...T.sel].filter((k) => !U.includes(k)), nai = NARABI.filter((k) => z[k] === 4); ok = !nuke.length && !yobun.length; T.r[1] = !ok ? 0 : T.hin ? 2 : 1;   // 2＝見直してから合った。目次では「見直す」のまま
      se = ok ? '全部そろっています。' : nuke.length ? (nuke.length < U.length ? 'ほかに、この牌でも聴牌です。' : '') : '入っても聴牌しない牌がありました。';
      const g = E('div', 'kkura'), dan = (t, L) => { if (L.length) g.append(E('span', 'kf', t), te(L)); }; if (nuke.length < U.length) { dan('聴牌になる牌', U); dan('ほかに聴牌する牌', nuke); } else dan('聴牌する牌', U); dan('聴牌しない牌', yobun);
      men('答え', g, P('ksaki', `${U.length}種、${maiC(z, U)}枚。${nai.length ? `${nai.map(na).join('、')}は自分で4枚持っているので、もう来ません。` : ''}`), P('ksaki', '次の牌が来る前に、切る牌を1枚、仮に決めておきます。2枚ある牌から探して、それを抜いた12枚に入る牌を足して読みます。'));
      men('一覧を先に見る', ichiran(), P('kchu', '次の場面の答えも、この中にあります。'));
    } else {
      const A = kiruC(z), b = A.find((r) => !r.w.includes(T.D)), me = A.find((r) => r.k === T.cut), W = me ? me.w : [], okc = T.cut === b.k, okw = !!me && W.length === T.sel.size && W.every((k) => T.sel.has(k)), furi = W.includes(T.D);
      ok = okc && okw; T.r[2] = +okc; T.r[3] = T.cut === 9 ? null : +okw; hit(b.k); kaku(idOf(T.i), T.r.slice());
      se = ok ? '切る牌も待ちも合っています。' : T.cut === 9 ? 'カンすると、聴牌しません。' : okc ? '切る牌は合っています。待ちは、雀頭を替えながら読み直しましょう。' : !me ? 'そこを切ると、聴牌しません。' : furi ? '前に切った牌が待ちに入るので、フリテンです。' : okw ? '待ちは読めています。もっと枚数の多い切り方がありました。' : '切る牌で、待ちが変わります。';
      const oshita = [...T.sel].sort((p, q) => p - q), mina = me && !okw ? [(() => { const d = E('div', 'kkura'); d.append(E('span', 'kf', '押した待ち'), te(oshita), E('span', 'kf', `${na(T.cut)}切りの待ち`), te(W)); return d; })()] : [];
      const nr = NERAI[MON[T.i][4]]; men('切る牌ごと', ...mina, ...A.map((r) => gyo(r, r === b, r.w.includes(T.D) ? `前に${na(T.D)}を切っているのでフリテン` : '')), ...(me || T.cut === 9 ? [] : [P('ksaki', `${na(T.cut)}を切ると、聴牌しません。`)]), ...(kz ? [kanGyo(kz, kz.n ? '聴牌しない。一向聴のまま' : '聴牌しない。一向聴からも遠のく')] : []), ...(nr ? [P('ksaki kner', E('b', '', 'この問の狙い'), nr)] : []), P('kchu', '枚数だけの比べです。打点、ドラ、場に見えた牌、カンで増えるドラは入れていません。七対子の聴牌も数えません。'));
      men('読み方', P('ksaki', `${na(b.k)}を切った後の読み方。`), yomikata(kaeC(z, b.k, -1))); men('入る牌ごと', ichiran());
    }
    // 答えの板。札で切り替える
    const ita = box.querySelector('.kita'), fd = E('div', 'kfuda'), h = E('b', 'khan' + (ok ? ' ok' : ''), ok ? '正解' : 'ここを見直す'), miru = (j) => { fu.forEach(([, d], q) => { d.hidden = q !== j; }); fd.querySelectorAll('button').forEach((b, q) => b.setAttribute('aria-pressed', q === j)); naka.scrollTop = 0; tsuzuki(); }, naka = E('div', 'knai');
    fd.append(h); if (fu.length > 1) fu.forEach(([t], j) => fd.append(B('', t, () => miru(j)))); naka.append(...fu.map((x) => x[1])); naka.tabIndex = 0; naka.setAttribute('role', 'group'); naka.setAttribute('aria-label', '答え');
    const tsuzuki = () => ita.classList.toggle('tsu', naka.scrollHeight - naka.clientHeight - naka.scrollTop > 6); naka.addEventListener('scroll', tsuzuki, { passive: true }); ita.replaceChildren(fd, naka, E('i', 'ktsu', '続きは下へ')); miru(0);
    const k = box.querySelector('.kkin'); k.disabled = false; k.textContent = T.p < 2 ? '次の牌へ' : T.i + 1 < MON.length ? '次の問へ' : '目次へ'; if (T.p === 2 && T.i + 1 < MON.length) k.before(B('kshizu', 'ここまで', top));
    iu(se);
  }

  // ---- 開く・閉じる
  // 閉じた直後の 0.6 秒は、後ろの画面が押されないように、見えない覆いで受ける
  function tojiru() {
    if (!box || ima() < oshi) return; ura.forEach((e) => { e.inert = false; }); ura = []; box.remove(); box = null; removeEventListener('keydown', kagi, true);
    const o = E('div', 'kooi'); let t = 0; const m = () => { clearTimeout(t); t = setTimeout(() => o.remove(), 600); }; o.addEventListener('pointerdown', m); document.body.append(o); m();
    if (moto && moto.isConnected && moto !== document.body) moto.focus({ preventScroll: true }); if (tojita) tojita();
  }
  const kagi = (e) => { if (e.key !== 'Escape' || e.repeat) return; e.preventDefault(); e.stopPropagation(); if (box.dataset.men === 'top') tojiru(); else top(); };   // 後ろの画面には渡さない
  // k＝来た所の名（授業・ザンの一覧）。戻る釦の字に使う。fn＝閉じた後にする事
  function hiraku(k, fn) {
    if (box) return; kara = k || '五等の入口'; tojita = fn; try { kumi(JSON.parse(localStorage.getItem(KEY) || '{}').k); } catch (e) { kumi(0); } moto = document.activeElement;
    box = E('div', 'keiko'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '待ちの稽古');
    const h = E('img', 'kheya'); h.src = NE + 'mado_ame.webp'; h.alt = ''; h.draggable = false; box.append(h, E('div', 'kkage'), E('div', 'knaka')); ura = [...document.body.children].filter((e) => !e.inert); ura.forEach((e) => { e.inert = true; }); document.body.append(box); addEventListener('keydown', kagi, true); top();
  }
  window.KEIKO = { hiraku, kazu: KUMI.reduce((a, x) => a + x.m.length, 0), kumi: KUMI.map((x) => x.m.length) };
})();
