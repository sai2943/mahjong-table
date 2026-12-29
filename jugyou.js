// 「ミオの授業」の画面。目次と、1場面ずつの授業（左にミオと台詞、右の帳面に図）。台本は daihon.js、形は jugyou.css
//   数字と牌は図にだけ出し、絵には描き込まない。台詞はミオの声（oto.js の OTO.mio）と同じ文で、声が無い台詞は、声なしで読み進める
//   app.js の部品（el・tileEl・phr・pageMa・toTable・TAKU）を使う。無い時は、入口を出さないだけで、ほかの画面は今までどおり
window.JUGYOU = (() => {
  const KEY = 'tsuki.jugyou.v1', $j = (id) => document.getElementById(id);
  let ru = 'go5', ba = -1, zen = [];   // ru＝卓、ba＝今の場面（-1＝目次）、zen＝全部の場面を1列に
  // 端末の中だけに残す物：{ 卓: { ima: 最後に見ていた場面, mita: { 場面: 1 } } }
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
    d.style.setProperty('--mai', Math.max(...D.map((r) => r.length)));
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
  function koma(k) {
    const d = el('div', 'jkoma'), m = el('div', 'jnaka');
    d.append(el('b', 'jna', k.na), m);
    if (k.pai) { const p = el('span', 'jhai'); k.pai.forEach((n) => p.appendChild(hai(n))); m.appendChild(p); }
    (k.gyo || []).forEach((t) => m.appendChild(el('p', '', t)));
    if (k.kime) m.appendChild(el('strong', '', k.kime));
    return d;
  }
  function zu(b) {
    const f = el('figure', 'jzu'), z = b.zu, K = z.kurabe || z.nagare;
    if (z.narabe) f.appendChild(narabe(z.narabe));
    else {
      const d = el('div', z.kurabe ? 'jkura' : 'jnaga');
      d.style.setProperty('--gyo', Math.max(...K.map((k) => 1 + (k.gyo || []).length + (k.kime ? 1 : 0))));
      d.style.setProperty('--kazu', K.length);
      K.forEach((k, i) => { if (i && z.nagare) d.appendChild(el('i', 'jya')); d.appendChild(koma(k)); });
      f.appendChild(d);
    }
    if (b.sita) f.appendChild(el('figcaption')).appendChild(phr(b.sita));
    return f;
  }

  // 目次：4つの章と、続きから
  function mokuji() {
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
    box.replaceChildren(bt('jshizu', '習うへ戻る', tojiru), kami, kin); box.firstChild.id = 'jmodoru';
    ba = -1; $j('jugyou').dataset.men = 'mokuji';
  }
  // 1場面
  function iku(i) {
    const x = zen[i], owari = i === zen.length - 1, box = $j('jugyounaka'), o = yomu();
    pageAt = performance.now() + 350; pageEnd = performance.now() + 1200;   // 続けて押した指で、台詞を飛ばさない
    ba = i; o.ima = x.id; o.mita[x.id] = 1; kaku(o);
    const ue = el('div', 'jue'), koe = el('div', 'jkoe'), na = el('div', 'jnafuda', 'ミオ'), se = el('p', 'jse');
    ue.append(mon(), bt('jshizu', 'やめる', () => { pageMa(); mokuji(); }));
    se.appendChild(phr(x.say)); koe.append(na, se); koe.setAttribute('aria-live', 'polite');
    const kami = el('div', 'jkami'), h = el('header'), kz = el('small', '', `${x.no}／${x.sho.ba.length}`);
    kz.setAttribute('aria-label', `${x.sho.ba.length}場面のうち${x.no}つめ`);
    h.append(el('span', 'jno', x.sho.no), el('h1', '', x.sho.na), kz); kami.append(h, zu(x));
    const na2 = el('nav', 'jbtn'), mo = bt('jshizu', '戻る', () => (i ? iku(i - 1) : (pageMa(), mokuji()))), mou = bt('jshizu', 'もう一度聞く', () => { if (window.OTO_ON) OTO.mio(x.koe, se); });
    const r = TAKU.find((t) => t.id === ru) || {};
    const ts = bt('jkin', owari ? '卓で打つ' : '次へ', owari ? (r.play || toTable) : () => iku(i + 1));
    mo.id = 'jmae'; mou.id = 'jmou'; ts.id = 'jtsugi'; mou.hidden = true;
    na2.append(mo, mou, ts);
    box.replaceChildren(ue, koe, kami, na2); $j('jugyou').dataset.men = 'ba';
    awase(se);
    // 声がある台詞だけ読む。「もう一度聞く」も、声が鳴る時だけ出す
    mou.hidden = !(window.OTO_ON && OTO.mio && OTO.mio(x.koe, se));
    if (!mou.hidden && OTO.mioSaki) OTO.mioSaki(x.koe, zen[i + 1] && zen[i + 1].koe);   // 次の台詞だけ先に読み、離れた台詞は手放す
  }
  // 台詞は語のまとまりで折る。それで枠に入らない時だけ、字の切れ目で詰める
  function awase(se) { se.classList.remove('tsume'); const k = se.parentNode; if (k.scrollHeight > k.clientHeight + 1 || se.scrollWidth > se.clientWidth + 1) se.classList.add('tsume'); }

  function hiraku(id) {
    if (!aru(id)) return;
    ru = id; zen = []; DAIHON[ru].forEach((c) => c.ba.forEach((x, k) => zen.push({ ...x, koe: x.say.replace(/\|/g, ''), sho: c, no: k + 1 })));
    pageMa(); mokuji(); $j('jugyou').classList.add('on');
  }
  function tojiru() { pageMa(); $j('jugyounaka').replaceChildren(); $j('jugyou').classList.remove('on'); ba = -1; }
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
