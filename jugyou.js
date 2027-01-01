// 「ミオの授業」の画面。目次と、1場面ずつの授業（左にミオと台詞、右の帳面に図）。台本は daihon.js、形は jugyou.css
//   数字と牌は図にだけ出し、絵には描き込まない。台詞はミオの声（oto.js の OTO.mio）と同じ文で、声が無い台詞は、声なしで読み進める
//   app.js の部品（el・tileEl・phr・pageMa・toTable・TAKU）と、yamaba.js のサイコロの絵を使う。無い時は、入口を出さないだけで、ほかの画面は今までどおり
window.JUGYOU = (() => {
  const KEY = 'tsuki.jugyou.v1', $j = (id) => document.getElementById(id);
  let ru = 'go5', ba = -1, zen = [];   // ru＝卓、ba＝今の場面（-1＝目次）、zen＝全部の場面を1列に
  // 端末に残す物（ログインしていれば、控え hikae.js に入る）：{ 卓: { ima: 最後に見ていた場面, mita: { 場面: 1 } } }
  function yomu() { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}')[ru]; return { ima: o && typeof o.ima === 'string' ? o.ima : '', mita: o && o.mita && typeof o.mita === 'object' ? o.mita : {} }; } catch (e) { return { ima: '', mita: {} }; } }
  function kaku(o) { try { let a = {}; try { a = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { /* 壊れていたら作り直す */ } a[ru] = o; localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* 保存できなくても読める */ } }
  const aru = (id) => !!(window.DAIHON && DAIHON[id] && $j('jugyou'));

  // 牌の名前 → 牌番号（種類×4＋枚め。金・紫・赤と白ぽっちは、何枚めかで決まる）
  function pai(n) {
    const i = '東南西北白發中'.indexOf(n[0]), h = '春夏秋冬'.indexOf(n[0]), iro = /金$/.test(n) ? 2 : /紫$/.test(n) ? 3 : 0;
    if (h >= 0) return 108 + h * 2 + (iro ? 1 : 0);
    if (n === '一萬') return 72;
    if (n === '九萬') return 76;
    if (i >= 0) return (20 + i) * 4 + (n === '白ぽっち' ? 3 : iro);
    return ((n[1] === '筒' ? -1 : 8) + Number(n[0])) * 4 + iro;
  }
  const hai = (n) => tileEl(pai(n), 'jt');
  const bt = (cls, t, fn) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const mon = () => { const s = el('span', 'jmon'), i = el('img'); i.src = `mon_${ru}.svg`; i.alt = ''; i.draggable = false; s.append(i, (TAKU.find((x) => x.id === ru) || {}).name || ''); return s; };

  // 図：牌を並べる・2つを比べる・順番
  function narabe(D) {
    const d = el('div', 'jnara'); d.style.setProperty('--dan', D.length);
    d.style.setProperty('--mai', Math.max(...D.map((r) => r.length))); if (D.every((r) => r.length < 5)) d.classList.add('yuru');
    D.forEach((r) => {
      const row = el('div', 'jdan' + (r.some((x) => x[1]) ? '' : ' nashi')); let g = null, mae = null;
      r.forEach(([n, fu]) => {   // 同じ札の付いた同じ牌（ポンなど）は、1つの札にまとめる
        if (!fu || !mae || mae[0] !== n || mae[1] !== fu) { g = el('span', 'jkumi'); g.append(el('span', 'jhai'), el('small', '', fu)); row.appendChild(g); }
        g.firstChild.appendChild(hai(n)); mae = [n, fu];
        if (g.firstChild.childNodes.length > 1) g.classList.add('matome');
      });
      d.appendChild(row);
    });
    return d;
  }
  // 1人の手：手牌・アガリ牌・鳴き・抜きを、まとまりごとに区切る。横の画面は全部を1列、縦の画面は「手牌とアガリ牌」の列と、残りの列
  function te(L) {
    const d = el('div', 'jte'), n = L.map((g) => g.length - 1), wa = (a) => a.reduce((x, y) => x + y, 0);
    d.style.setProperty('--zen', wa(n)); d.style.setProperty('--kumi', L.length); d.style.setProperty('--mae', Math.max(n[0] + n[1], wa(n.slice(2))));
    [L.slice(0, 2), L.slice(2)].forEach((G) => {
      const r = d.appendChild(el('div', 'jretsu'));
      G.forEach(([na, ...P]) => { const g = r.appendChild(el('span', 'jkumi')), h = el('span', 'jhai'); P.forEach((x) => h.appendChild(hai(x))); g.append(h, el('small', '', na)); });
    });
    return d;
  }
  function koma(k) {
    const d = el('div', 'jkoma'), m = el('div', 'jnaka');
    d.append(el('b', 'jna', k.na), m);
    if (k.pai) {
      const p = el('span', 'jhai'); m.appendChild(p);
      k.pai.forEach((n, i) => {
        const o = hai(n); if ((k.ata || []).includes(i)) o.classList.add('jata');
        if (!(k.ura || []).includes(i)) { p.appendChild(o); return; }
        const b = bt('jura', undefined, (e) => { e.stopPropagation(); if (b.classList.contains('fuse')) mekuru(b); else fuseru(b, 420); });   // 押せば、すぐめくれる。表の牌は、伏せてもう一度
        b.append(tileEl(-1, 'jt'), o); p.appendChild(b); fuseru(b);
      });
    }
    (k.gyo || []).forEach((t) => m.appendChild(el('p', '', t)));
    if (k.kime) m.appendChild(el('strong', '', k.kime));
    return d;
  }
  function zu(b) {
    const f = el('figure', 'jzu'), z = b.zu, K = z.kurabe || z.nagare;
    if (z.te) f.appendChild(te(z.te));
    else if (z.narabe) f.appendChild(narabe(z.narabe));
    else {
      const d = el('div', z.kurabe ? 'jkura' : 'jnaga');
      d.style.setProperty('--gyo', Math.max(...K.map((k) => 1 + (k.gyo || []).length + (k.kime ? 1 : 0))));
      d.style.setProperty('--kazu', K.length);
      K.forEach((k, i) => { if (i && z.nagare) d.appendChild(el('i', 'jya')); d.appendChild(koma(k)); });
      f.appendChild(d);
    }
    if (b.sai && window.YAMA && YAMA.sai) f.appendChild(saiba(b.sai));
    const sita = [mae.kotae, b.sita].filter(Boolean);   // 選んだ答えへの一言は、次の図の下に出す
    if (sita.length) { const c = f.appendChild(el('figcaption')); sita.forEach((t, i) => c.appendChild(el('span', mae.kotae && !i ? 'jkotae' : '')).appendChild(phr(t))); }
    return f;
  }
  // 伏せた牌。めくると表の牌に替わる
  function mekuru(b) { b.classList.remove('fuse'); b.setAttribute('aria-label', 'もう一度めくる'); }
  function fuseru(b, ms) { b.classList.add('fuse'); b.setAttribute('aria-label', '伏せた牌をめくる'); if (ms) ato(ms, () => mekuru(b)); }
  // サイコロ。1回めは決まった目。その後は、押すたびに振れる
  function saiba([, a, b]) {
    const d = el('div', 'jsai'), z = el('span', 'jsz'), t = el('p', '', ' '), k = bt('jfuri', '振る', (e) => { e.stopPropagation(); furu(1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)); });
    let ban = 0;
    const deme = (x, y) => { z.classList.remove('mawaru'); z.replaceChildren(YAMA.sai(x), YAMA.sai(y)); t.textContent = `${x}と${y}で${x + y === 2 ? 20 : x + y}枚ずつ${x === y ? '、もう1回' : ''}`; };
    function furu(x, y) {
      const n = ++ban; let i = 0;
      if (shizuka()) { deme(x, y); return; }
      z.classList.add('mawaru'); t.textContent = ' ';
      const mawasu = () => { if (n !== ban) return; if (i > 7) { deme(x, y); return; } z.replaceChildren(YAMA.sai(1 + (i * 2 + x) % 6), YAMA.sai(1 + (i * 5 + y) % 6)); i++; ato(70, mawasu); };
      mawasu();
    }
    z.append(YAMA.sai(1), YAMA.sai(6)); d.append(z, t, k); d.hajime = () => furu(a, b); d.sugu = () => { if (!ban || z.classList.contains('mawaru')) { ban++; deme(a, b); } };
    return d;
  }
  // 答えを選ぶ釦。「次へ」の代わりに並べる。どれを選んでも、数え方の図へ進む
  function toi(L) {
    const d = el('div', 'jtoi');
    L.forEach(([t, k, ok]) => d.appendChild(bt('jkin', t, () => iku(ba + 1, k, ok ? 2 : 3))));
    return d;
  }

  // 図を、台詞の順に1つずつ出す。時刻は、録った声の切れ目（kugiri）から。切れ目の間は字数で割る。台詞と合わない時は、平均の速さ（1字 約0.19秒）で。声が無い時も同じ間
  //   図を押すと、残りを全部すぐ出す。動きを減らす設定の時は、初めから全部
  const JI = 187, MAE = 150, yotei = new Set(), mae = { kotae: '' };
  const shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ato(ms, fn) { const t = setTimeout(() => { yotei.delete(t); fn(); }, ms); yotei.add(t); }
  function tomeru() { yotei.forEach(clearTimeout); yotei.clear(); }
  function dandan(f, x) {
    tomeru();
    const P = [...f.querySelectorAll('.jkoma, .jkumi')], K = x.zu.kurabe || x.zu.nagare || [], S = f.querySelector('.jsai'), k = x.kugiri || [], au = k.length > 1 && k[k.length - 1][0] === x.koe.length;
    const toki = (w) => { const n = Math.max(0, x.koe.indexOf(w)), i = au ? Math.min(k.length - 2, k.filter(([c]) => c <= n).length - 1) : 0; return MAE + (au ? k[i][1] + (k[i + 1][1] - k[i][1]) * (n - k[i][0]) / (k[i + 1][0] - k[i][0]) : n * JI); };   // MAE＝声を鳴らし始めるまで（oto.js の mio）
    const U = [...f.querySelectorAll('.jura')], zenbu = () => { P.forEach((e) => e.classList.remove('mada')); f.classList.remove('tochu'); U.forEach(mekuru); if (S) { S.classList.remove('mada'); S.sugu(); } };
    f.onclick = () => { if (f.classList.contains('tochu')) { tomeru(); zenbu(); } };
    if (shizuka()) { zenbu(); return; }
    let owari = 0;
    const G = (x.de || []).map((d, i) => (Array.isArray(d) ? [toki(d[0]), d.slice(1)] : [toki(d), [i]]));
    if (G.length) G[0][0] = 0;   // 最初の1つは、待たせずに出す
    G.forEach(([t, L]) => L.forEach((i) => {
      const e = P[i]; if (!e) return;
      e.classList.add('mada'); ato(t, () => e.classList.remove('mada')); owari = Math.max(owari, t);
      const b = e.querySelector('.jura'); if (!b) return;
      fuseru(b); const m = Math.max(t + 750, K[i] && K[i].me ? toki(K[i].me) : 0); ato(m, () => mekuru(b)); owari = Math.max(owari, m);
    }));
    if (S) { const t = toki(x.sai[0]); S.classList.add('mada'); ato(t, () => { S.classList.remove('mada'); S.hajime(); }); owari = Math.max(owari, t + 700); }
    if (owari) { f.classList.add('tochu'); ato(owari + 50, () => f.classList.remove('tochu')); }
  }

  // ミオの顔：答えを選ぶ間（1）、合った時（2）、違った時（3）だけ替える。ほかの場面と、絵が読めない時は、いつもの顔（0）
  const KAO = ['mio.webp', 'mio_issho.webp', 'mio_kizuki.webp', 'mio_miru.webp'], kaoE = []; let kaoBan = 0;
  const kaoYomu = (n) => { if (!kaoE[n]) { const i = kaoE[n] = new Image(); i.onerror = () => { kaoE[n] = null; }; i.src = KAO[n]; } return kaoE[n]; };
  function kao(n) {
    const e = document.querySelector('#jugyou .jmio'), b = ++kaoBan, oku = (m) => { if (e.getAttribute('src') !== KAO[m]) e.src = KAO[m]; }; if (!e) return;
    if (!n) { oku(0); return; }
    const i = kaoYomu(n); if (!i.complete) oku(0);   // まだ読めていない間に、前の顔を残さない
    i.decode().then(() => { if (b === kaoBan) oku(n); }, () => { if (b === kaoBan) oku(0); });
  }

  // 目次：4つの章と、続きから
  function mokuji() {
    tomeru(); mae.kotae = ''; kao(0);
    const B = DAIHON[ru], o = yomu(), box = $j('jugyounaka'), kami = el('div', 'jkami'), na = el('nav', 'jsho'), h = el('header');
    h.append(mon(), el('h1', '', 'ミオの授業')); na.setAttribute('aria-label', '目次');
    let n = 0;
    B.forEach((c) => {
      const s = n, b = bt('jsh', undefined, () => iku(s)), m = c.ba.filter((x) => o.mita[x.id]).length;
      b.append(el('span', 'jno', c.no), el('span', 'jdai', c.na));
      if (m) b.appendChild(el('small', '', m === c.ba.length ? '済' : `${m}／${c.ba.length}`));
      na.appendChild(b); n += c.ba.length;
    });
    kami.append(h, na);
    const i = zen.findIndex((x) => x.id === o.ima), tsu = i > 0 && !(i === zen.length - 1 && o.mita[o.ima]);
    const kin = bt('jkin', tsu ? `${zen[i].sho.no}の続きから` : '第一章から始める', () => iku(tsu ? i : 0)); kin.id = 'jhajime';
    box.replaceChildren(bt('jshizu', '‹ 五等の入口', tojiru), kami, kin); if (window.KEIKO) { const k = bt('jkeiko', '待ちの稽古', () => KEIKO.hiraku('ミオの授業')); k.id = 'jkeiko'; box.append(k); }   // 台本でなく、手を動かす方（keiko.js）。決まった事の章とは分けて、下に並べる
    box.firstChild.id = 'jmodoru';
    ba = -1; $j('jugyou').dataset.men = 'mokuji';
  }
  // 1場面。kotae＝前の場面で選んだ答えへの一言、ka＝その時のミオの顔
  function iku(i, kotae, ka) {
    tomeru(); mae.kotae = kotae || '';
    const x = zen[i], owari = i === zen.length - 1, box = $j('jugyounaka'), o = yomu();
    pageAt = performance.now() + 350; pageEnd = performance.now() + 1200;   // 続けて押した指で、台詞を飛ばさない
    ba = i; o.ima = x.id; o.mita[x.id] = 1; kaku(o); kao(x.toi ? 1 : ka || 0); if (x.toi || (zen[i + 1] && zen[i + 1].toi)) [1, 2, 3].forEach(kaoYomu);
    const ue = el('div', 'jue'), koe = el('div', 'jkoe'), na = el('div', 'jnafuda', 'ミオ'), se = el('p', 'jse');
    ue.append(mon(), bt('jshizu', 'やめる', () => { pageMa(); mokuji(); }));
    se.appendChild(phr(x.say)); koe.append(na, se); koe.setAttribute('aria-live', 'polite');
    const kami = el('div', 'jkami'), h = el('header'), kz = el('small', '', `${x.no}／${x.sho.ba.length}`);
    kz.setAttribute('aria-label', `${x.sho.ba.length}場面のうち${x.no}つめ`);
    h.append(el('span', 'jno', x.sho.no), el('h1', '', x.sho.na), kz); const f = zu(x); kami.append(h); if (!x.zu.te) kami.append(f);   // 手の図は帳面の外へ出し、画面の横幅を使う
    if (x.no === 1 && i !== mae.i - 1 && !shizuka()) { const t = el('div', 'jtobira'); t.setAttribute('aria-hidden', 'true'); t.append(el('span', '', x.sho.no), el('b', '', x.sho.na)); kami.appendChild(t); }   // 章の頭は、題だけを短く見せる（戻って来た時は出さない）
    mae.i = i;
    const na2 = el('nav', 'jbtn'), mo = bt('jshizu', i ? '前へ' : '目次へ', () => (i ? iku(i - 1) : (pageMa(), mokuji()))), mou = bt('jshizu', 'もう一度聞く', () => { if (window.OTO_ON) OTO.mio(x.koe, se); dandan(f, x); });
    const tsugi = zen[i + 1], r = TAKU.find((t) => t.id === ru) || {};
    const ts = bt('jkin', owari ? '卓で打つ' : x.kotae ? '答えを見る' : tsugi.sho !== x.sho ? `${tsugi.sho.no}へ` : '次へ', owari ? (r.play || toTable) : () => iku(i + 1));
    mo.id = 'jmae'; mou.id = 'jmou'; ts.id = 'jtsugi'; mou.hidden = true;
    na2.append(mo, mou, x.toi ? toi(x.toi) : ts); if (x.toi) { na2.classList.add('erabu'); mou.textContent = 'もう一度'; }
    box.replaceChildren(ue, koe, kami, na2); if (x.zu.te) { kami.after(f, koe); const c = f.querySelector('figcaption'); if (c) koe.append(c); } $j('jugyou').dataset.men = 'ba'; $j('jugyou').dataset.zu = x.zu.te ? 'te' : '';
    awase(se); dandan(f, x);
    // 声がある台詞だけ読む。「もう一度聞く」も、声が鳴る時だけ出す
    mou.hidden = !(window.OTO_ON && OTO.mio && OTO.mio(x.koe, se));
    if (!mou.hidden && OTO.mioSaki) OTO.mioSaki(x.koe, zen[i + 1] && zen[i + 1].koe);   // 次の台詞だけ先に読み、離れた台詞は手放す
  }
  // 台詞は語のまとまりで折る。それで枠に入らない時だけ、字の切れ目で詰める
  function awase(se) { se.classList.remove('tsume'); const k = se.parentNode; if (k.scrollHeight > k.clientHeight + 1 || se.scrollWidth > se.clientWidth + 1) se.classList.add('tsume'); }

  let ura = [];   // 開いている間、押せなくしておく後ろの画面
  function hiraku(id) {
    if (!aru(id)) return;
    ru = id; zen = []; DAIHON[ru].forEach((c) => c.ba.forEach((x, k) => zen.push({ ...x, koe: x.say.replace(/\|/g, ''), sho: c, no: k + 1 })));
    pageMa(); mokuji(); $j('jugyou').classList.add('on'); if (!ura.length) { ura = [...$j('jugyou').parentNode.children].filter((e) => e !== $j('jugyou') && !e.inert); ura.forEach((e) => { e.inert = true; }); }
  }
  function tojiru() { tomeru(); kao(0); pageMa(); $j('jugyounaka').replaceChildren(); $j('jugyou').classList.remove('on'); ba = -1; ura.forEach((e) => { e.inert = false; }); ura = []; }
  // 背景は、「習う」を開いた時に先に読む
  let yonda = null;
  function yobu() { if (!yonda && aru('go5')) { yonda = new Image(); yonda.src = 'mado_ame.webp'; } }
  window.addEventListener('resize', () => { const s = document.querySelector('#jugyou.on .jse'); if (s) requestAnimationFrame(() => awase(s)); });
  document.addEventListener('keydown', (e) => {
    if (!$j('jugyou') || !$j('jugyou').classList.contains('on') || e.repeat) return;
    const b = $j({ ArrowRight: 'jtsugi', ArrowLeft: 'jmae' }[e.key] || '');
    if (b && !(b.id === 'jtsugi' && ba === zen.length - 1)) b.click();
    else if (e.key === 'Escape') { if (ba >= 0) mokuji(); else tojiru(); }
  });
  return { aru, hiraku, yobu, iku, pai };
})();
