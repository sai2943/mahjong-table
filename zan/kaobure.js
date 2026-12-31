// 「今夜の顔ぶれ」：打つ前に、下家と上家に座る人を選ぶ画面と、これまでの成績。見た目は kaobure.css
//   守る事：打ち方の事は、画面にも言葉にも出さない／呼べない人は、別の人に黙って替えない／番号と一緒に、だれと打ったかを半荘の記録（hito）に残す
//   相手の番号をエンジンが受け取れない人は、一覧に出さない。レイとココしか呼べない時は、この画面を出さず、前と同じに始まる
window.KAOB = (() => {
  'use strict';
  const KEY = ZAN_SEKI_KEY, SEKI = ['', '下家', '上家'];
  const nin = (id, name, kana, pol, iu, lines, profile) => ({ id, name, short: ZAN_NIN[id][0], kana, color: ZAN_NIN[id][1], pol, iu, lines, profile });
  const SHIN = [
    nin('tsubame', '真柴 ツバメ', 'ましば つばめ', 157, 'あたし？　入る入る', { riichi: 'リーチ。さっさと行くよ', ron: 'それだ。ロン', tsumo: '引いた。ツモ' },
      [['年齢・職業', '27歳・バイク便'], ['性格', 'せっかちで、さっぱり。負けても引きずらない。'], ['好きな牌', '1索。鳥の絵が、走っているように見えるらしい。'], ['口ぐせ', '「待ってらんないって」']]),
    nin('toru', '氷室 透', 'ひむろ とおる', 155, '……じゃあ、ここに', { riichi: 'リーチ。……どうぞ', ron: '……それだ', tsumo: '……引いた。ツモ' },
      [['年齢・職業', '35歳・時計の修理職人'], ['性格', '寡黙で、几帳面。勝ち負けを口にしない。'], ['好きな牌', '白。何も描いていないのが、落ち着くそうだ。'], ['口ぐせ', '「……どうぞ」'], ['苦手なこと', '急かされること。']]),
    nin('aoi', '瀬名 あおい', 'せな あおい', 154, 'お願いします！', { riichi: 'リーチ、します！', ron: 'ロン、です！', tsumo: 'ツモです！' },
      [['年齢・職業', '19歳・製菓の専門学校生'], ['性格', '素直で、負けず嫌い。よく質問する。'], ['好きな牌', 'まだ決めていない。'], ['口ぐせ', '「えっと……これで、いいんですよね」']]),
    nin('go', '赤堀 剛', 'あかほり ごう', 156, 'おう、呼んだか！　座るぞ', { riichi: 'リーチだ。来いよ', ron: 'そいつだ。ロン', tsumo: '引いたぜ。ツモ' },
      [['年齢・職業', '33歳・鉄板焼きの店主'], ['性格', '豪快で、見栄っ張り。裏表が無い。']]),
  ];
  // 絵：ツモられて払う顔（_think）と、リーチ中の顔（_riichi）。無い物は、ふだんの顔のまま
  const e = (n, face) => ({ src: n + '.webp', w: 683, h: 1024, face, cut: true, edge: 'B' });
  for (const { id } of SHIN) {
    const f = ZAN_NIN[id][2];
    ART_IMG[id] = e(id, f); ['good', 'sad'].forEach((m) => { ART_IMG[`${id}_${m}`] = e(`${id}_${m}`, f); });
    ART_IMG[id + '_riichi'] = id !== 'go' ? e(id + '_riichi', f) : ART_IMG[id];
    ART_IMG[id + '_think'] = id === 'tsubame' ? ART_IMG[id] : e(id + '_think', f);
  }
  const uchikata = (c) => ({ ...c, profile: c.profile.filter(([k]) => k !== '打ち方') });
  const HITO = [{ ...uchikata(CHARS[1]), pol: 152, iu: '……いいわ。座りましょう。' }, { ...uchikata(CHARS[2]), pol: 153, iu: 'はーい！　ココ、入りまーす！' }, ...SHIN];
  const hito = (id) => HITO.find((h) => h.id === id), MOTO = ['rei', 'koko'];
  const yoberu = (h) => ex.api_set_policy(1, h.pol) === 1;
  let iruL = null;
  const iru = () => iruL || (iruL = HITO.filter(yoberu));   // 今夜呼べる人
  const ari = () => iru().length > 2;

  // ---- 席（[下家, 上家]）----
  const tadashii = (s) => Array.isArray(s) && s.length === 2 && s[0] !== s[1] && s.every((id) => iru().some((h) => h.id === id));
  let seki = null;
  function yomu() { if (seki) return seki; let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (x) { /* 読めない時は、いつもの二人 */ } return (seki = tadashii(s) ? s : MOTO.slice()); }
  function kaku(s) { seki = s.slice(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (x) { /* この画面の間だけ覚える */ } }
  // ---- 入れ替わり（../irekawari.js）----　二人はくじで座り、何半荘か打つと立つ。ここは、記録を渡して、決まった二人を席に置くだけ
  const kawaru = () => !!window.IREKA && ari() && window.HALVES.KEY_ARCH === 'tsuki.halves.v1' && !/[?&](hajimete|miru)=/.test(location.search);
  function awase() { if (!kawaru()) return; const s = IREKA.awase(ZH.zenbu(), iru().map((h) => h.id)); if (s) seki = s.s.map((x) => x.id); }
  const kaetta = (id) => kawaru() && IREKA.mou(id);   // 負けて帰った人。その日は呼べない
  // 選ぶ画面を出すのは、受付の顔を押して来た時（?seki=1）だけ
  function kiku() {
    const osita = /[?&]seki=1(&|$)/.test(location.search); let mada = true; try { mada = !tadashii(JSON.parse(localStorage.getItem(KEY))); } catch (x) { /* 読めない時は聞く */ }
    if (osita) history.replaceState(null, '', location.pathname); awase(); return ari() && (osita || (mada && !kawaru()));
  }
  // 半荘を始める時に渡す物。呼べない人がいたら、いつもの二人に戻して、そう言う
  function aite() {
    if (!ari()) return null;
    awase(); let s = yomu(); if (!s.every((id) => yoberu(hito(id)))) { kaku(s = MOTO.slice()); flash('今夜は、都合がつきませんでした。レイとココが入ります。', 6000); }
    return { pol: [150, hito(s[0]).pol, hito(s[1]).pol], hito: ['', ...s] };
  }
  // その半荘に座っていた人（席の番号の順）。hito の無い前の半荘は、レイとココだけだった
  function dare(half) {
    if (Array.isArray(half.hito) && half.hito.length === 3) return half.hito;
    const r = ['', '', '']; [1, 2].forEach((d) => { const i = (half.hs + d) % 3; r[i] = { 152: 'rei', 153: 'koko' }[half.pol[i]] || MOTO[d - 1]; }); return r;
  }
  // 卓の顔と名前を、その半荘の人に替える
  function suwaru(half) {
    const d = dare(half); let kae = false;
    [1, 2].forEach((r) => { const h = hito(d[(half.hs + r) % 3]) || HITO[r - 1]; if (CHARS[r].id !== h.id) kae = true; CHARS[r] = { ...h, seat: SEKI[r] }; });
    if (kae) { document.querySelectorAll('.ficon').forEach((f) => f.remove()); const b = $('charbtns'); if (b) b.replaceChildren(); }
    [1, 2].forEach((r) => ['good', 'riichi', 'sad'].forEach((m) => { const im = charaImg(CHARS[r], m); if (im) new Image().src = artSrc(im); }));
  }

  // ---- これまで ----
  const owatta = () => ZH.zenbu().filter((h) => h.rule === 'zan' && h.st === 'done'), mai = (h) => h.end.score[h.hs] + h.end.chip[h.hs];
  function atsumeru() {
    const L = owatta(), m = Object.fromEntries(HITO.map((h) => [h.id, { n: 0, j: [0, 0, 0], k: 0 }])), kumi = {};
    for (const h of L) { const d = dare(h).filter(Boolean); d.forEach((id) => { const x = m[id]; if (!x) return; x.n++; x.j[h.end.rank[h.hs]]++; x.k += mai(h); }); const k = d.slice().sort().join(); kumi[k] = (kumi[k] || 0) + 1; }
    return { L, m, kumi, kei: L.reduce((a, h) => a + mai(h), 0), yame: ZH.zenbu().filter((h) => h.rule === 'zan' && h.st === 'void').length };
  }
  // 合計の一言。何度も見て、超えた時だけ喜ばないように、100半荘ごとの区切りの値だけで決める。負けている時は、数字だけ
  function hitokoto(L) {
    const n = L.length < 100 ? L.length : Math.floor(L.length / 100) * 100; if (!n) return '';
    const h = L.slice(0, n).reduce((a, x) => a + mai(x), 0) / n; if (L.reduce((a, x) => a + mai(x), 0) < 0) return '';
    return n >= 100 && h >= 30 / Math.sqrt(n) ? '運だけとは言いにくい勝ちです。' : 'まだ、運で出る差です。';
  }
  // おまかせ：一緒に打った半荘がいちばん少ない二人から、くじで選ぶ。下家と上家もくじ
  function omakase() {
    const I = iru().map((h) => h.id).filter((id) => !kaetta(id)), { kumi } = atsumeru(), P = []; I.forEach((a, i) => I.slice(i + 1).forEach((b) => P.push([a, b])));
    const n = (p) => kumi[p.slice().sort().join()] || 0, ima = yomu().slice().sort().join(), min = Math.min(...P.map(n)); let q = P.filter((p) => n(p) === min); if (q.length > 1) q = q.filter((p) => p.slice().sort().join() !== ima);
    const p = q[Math.floor(Math.random() * q.length)]; return Math.random() < .5 ? p : [p[1], p[0]];
  }

  // ---- 画面 ----
  let box = null, hajime = null, men = 0;
  const bt = (cls, t, fn) => { const b = el('button', cls, t); b.type = 'button'; b.addEventListener('click', (x) => { if (performance.now() - men > 350 || !(x.clientX || x.clientY)) fn(x); }); return b; };
  const maru = (h) => { const i = el('i', 'kbmaru'); i.innerHTML = charaSvgOf(h, true); i.setAttribute('aria-hidden', 'true'); return i; };
  const kazu = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n).toLocaleString('ja-JP');
  function tojiru() { if (box) { box.remove(); box = null; } document.querySelector('.app').inert = false; }
  // go＝「この顔ぶれで打つ」の後にする事
  function erabu(go) {
    men = performance.now();   // この画面を開いた押しの2度目が、下の「この顔ぶれで打つ」に当たらないように
    tojiru(); hajime = go; box = el('div', 'kaob'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '今夜の顔ぶれ');
    document.body.append(box); document.querySelector('.app').inert = true; kaoMen('');
  }
  const E = (h) => { const i = el('img', 'kbhito'); i.alt = ''; i.draggable = false; i.src = h.id === 'rei' ? '../rei_welcome.webp' : artSrc(ART_IMG[h.id]); return i; };
  function kaoMen(yonda) {   // yonda＝いま呼んだ人
    const s = yomu(), t = hito(yonda) || HITO[0], d = document.createDocumentFragment(), hei = el('img', 'kbhei'), iu = el('p', 'kbiu'), m = el('div', 'kbmigi'), a = el('div', 'kbatama'), S6 = el('div', 'kbseki'), shi = el('div', 'kbshi');
    hei.alt = ''; hei.src = '../robi_uketsuke.webp';
    iu.setAttribute('aria-live', 'polite'); iu.append(el('b', '', t.short), el('span', '', yonda ? t.iu : '今夜は、だれと打つ？'));
    a.append(el('h2', '', '今夜の顔ぶれ'), bt('kbmoji', '成績', kirokuMen));
    iru().forEach((h) => {
      const w = s.indexOf(h.id), b = bt('kbfuda' + (w < 0 ? '' : ' on'), undefined, () => osu(h.id)), n = el('span', '', h.short); const ka = w < 0 && kaetta(h.id); if (w >= 0) n.append(el('small', '', SEKI[w + 1])); if (ka) { const m = el('small', 'kbka', '今日はもう'); m.append(document.createElement('br'), '帰りました'); n.append(m); } b.disabled = ka;
      b.dataset.id = h.id; b.setAttribute('aria-pressed', String(w >= 0)); b.append(maru(h), n); S6.append(b);
    });
    shi.append(bt('', 'おまかせ', () => { kaku(omakase()); kaoMen(yomu()[0]); }), bt('omo', 'この顔ぶれで打つ', (x) => { const f = hajime; kaku(yomu()); tojiru(); if (typeof renStart === 'function') renStart(x); f(); }));
    m.append(a, S6, shi); d.append(hei, el('div', 'kbkage'), E(t), bt('kbmodoru', '待ち席へ', () => zanGo(false)), iu, m); box.replaceChildren(d);
  }
  // 座っていない人を押すと、先に座っていた方と入れ替わる。座っている人を押すと、下家と上家が入れ替わる
  function osu(id) { const s = yomu(), on = s.includes(id); kaku(on ? [s[1], s[0]] : [s[1], id]); kaoMen(on ? '' : id); const b = box.querySelector(`[data-id=${id}]`); if (b) b.focus({ preventScroll: true }); }
  function kirokuMen() {
    men = performance.now();
    const { L, m, kei, yame } = atsumeru(), h = el('div', 'kbhon'), a = el('div', 'kbatama'), t = el('div', 'kbkei'), y = el('div', 'kbhyo');
    a.append(el('h2', '', 'これまでの成績'), bt('kbmoji', '顔ぶれを選ぶ', () => { men = performance.now(); kaoMen(''); }));
    if (!L.length) t.append(el('span', '', '終わった半荘は、まだありません。'));
    else { const k = hitokoto(L); t.append(el('span', '', `${L.length}半荘`), el('b', '', kazu(kei) + '枚'), el('span', '', `1半荘あたり ${(kei < 0 ? '−' : '+') + Math.abs(kei / L.length).toFixed(1)}枚`)); if (yame) t.append(el('span', 'kbusu', `途中でやめた半荘 ${yame}回`)); if (k) t.append(el('p', '', k)); }
    iru().forEach((p) => {
      const x = m[p.id], g = el('div', 'kbgyo'), n = el('b', '', p.short), j = el('span', 'kbjun'); n.append(el('small', '', x.n ? `${x.n}半荘` : 'まだ'));
      if (x.n) x.j.forEach((c, i) => j.append(el('span', '', `${i + 1}着 ${c}`))); g.append(maru(p), n, j, el('u', '', x.n ? kazu(x.k) + '枚' : '')); y.append(g);
    });
    h.append(a, t, y, el('p', 'kbashi', 'どの行も、あなたの成績です。1半荘は、同卓した二人の両方に付きます。人ごとの差は、数百半荘打っても、まだ運の方が大きいです。')); box.replaceChildren(h);
  }
  // ---- 席を立つ人と、座る人 ----
  //   rasu＝この半荘で立つ／deru＝立つ時／make＝沈んで帰る時
  const KAERI = {
    rei: { rasu: '私はこれでラス半。受付に戻るわ。', deru: '席、空けるわね。' },
    koko: { rasu: 'ココ、これでラス半！', deru: '交代だよ！　飲み物、見てくるね！' },
    tsubame: { rasu: 'これ、ラス半ね', deru: 'じゃ、あたし行くね', make: '今日はだめだ。また今度ね', rasu1: 'これ、ラス半ね。次の荷物あるから', deru1: 'じゃ、行ってくる' },   // 1＝仕事の合間の晩
    toru: { rasu: '……僕、これでラス半', deru: '……お先に', make: '……負けた。帰るよ' },
    aoi: { rasu: 'あの、これでラス半にします！', deru: 'お先に失礼します！', make: '……悔しいです。今日は、ここまでにします' },
    go: { rasu: 'よし、これでラス半だ', deru: 'じゃあな。明日の仕込みがあるからよ', make: '参った！　今日は帰るぜ' },
  };
  const koeAri = () => !window.EN || EN.mode() === 2;
  // 半荘の初め、配り終えた後：この半荘で立つ人が、そう言う
  function rasu(half) {
    if (!kawaru() || !koeAri()) return; const r = IREKA.rasu(), t = r && KAERI[r.id][r.h ? 'rasu1' : 'rasu']; if (!t || dare(half)[(half.hs + 1 + r.seki) % 3] !== r.id) return;
    setTimeout(() => { const l = ZH.live(); if (l && l.half.id === half.id && !box) bubble((half.hs + 1 + r.seki) % 3, t, 3200); }, 500);
  }
  // 次の半荘の前：入れ替わりがあれば、立つ人と座る人を見せてから go。押せば、すぐ始まる。無ければ false
  function irekae(go) {
    if (!kawaru()) return false; awase(); const k = IREKA.shirase(), a = k && hito(k.deta), b = k && hito(k.kita); if (!a || !b) return false;
    if (!koeAri() || !(G.speed > 0)) { setTimeout(() => flash(`${a.short}が席を立ち、${b.short}が座りました`, 3000), 0); return false; }
    tojiru(); const men2 = performance.now(), B = box = el('div', 'kaob kbire'), hei = el('img', 'kbhei'); let dan = -1, tm = 0; hei.alt = ''; hei.src = '../robi_uketsuke.webp';
    B.setAttribute('role', 'dialog'); B.setAttribute('aria-label', '席の入れ替わり'); B.append(hei, el('div', 'kbkage')); document.body.append(B); document.querySelector('.app').inert = true;
    const D = [[a, KAERI[a.id][k.make ? 'make' : k.h ? 'deru1' : 'deru'], k.make ? 'sad' : '', 'deru'], [b, b.iu, '', 'kuru']].map(([h, t, m, c]) => { const d = el('div', 'kbdan ' + c), i = E(h), p = el('p', 'kbkoto'); if (m && ART_IMG[`${h.id}_${m}`]) i.src = artSrc(ART_IMG[`${h.id}_${m}`]); p.append(el('b', '', h.short), el('span', '', t)); d.append(i, p); B.append(d); return d; });
    const MA = [1300, 1000], susumu = (x) => { clearTimeout(tm); if (box !== B) return; dan = x ? 2 : dan + 1; D.forEach((d, i) => { d.classList.toggle('on', i === dan); d.classList.toggle('ato', i < dan); d.setAttribute('aria-hidden', String(i !== dan)); }); if (dan < 2) { tm = setTimeout(() => susumu(), MA[dan]); return; } tojiru(); if (x && typeof renStart === 'function') renStart(x); go(); };
    B.addEventListener('click', (x) => { if (performance.now() - men2 >= 350) susumu(x); });
    requestAnimationFrame(() => requestAnimationFrame(() => susumu())); return true;
  }
  return { awase, rasu, irekae, KAERI, ari, kiku, erabu, aite, suwaru, dare, omakase, hitokoto, tojiru, HITO };
})();
