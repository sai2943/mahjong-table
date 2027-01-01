'use strict';
// ---- 夜話の回想：レイが話し始めると、待ち席が暗くなり、その夜の場面に入る。話している人の立ち絵と、山場の一枚絵で、1つずつ進む ----
//   本文は yobanashi.js（YOBA）の物をそのまま使い、ここには場面の割りだけを置く。形は kaisou.css。端末には何も書かない（読んだ所は、kaku で app.js へ返す）
//   app.js からは KAISOU.aru（回想で見せる話か）・KAISOU.maeni（絵を先に読む）と KAISOU.hiraku（開く）だけを呼ぶ。絵がそろわない時は false を返し、今までの読む頁が開く
window.KAISOU = (() => {
  // 場面の割り。n＝本文の番号（0から。空の行は、時が過ぎる間）。ba＝場面：kuro 暗いまま／uke 受付／soto 店の外の階段／kane 鐘の寄り／nozoki・ojigi 一枚絵（E に無い絵は kawari の割りで出す）
  //   yoru: 1＝ゆっくり寄る（uke はレイへ、kane は房へ）。kiri の oku・modoru＝奥の卓へ行く・戻る
  //   rei・tsu＝立ち絵の顔（無ければ、いない）。tsuX＝ツバメの場所（ふつう／mae 寄り／muna もっと寄る（鞄を握る手を外す）／nozoki 右の端から半分）。ugoki＝動き（okure＝その前の間、秒）。kiri＝その行へ入る時の切り替わり。ma＝字を出す前の間（秒）。yomu＝読む間に足す秒（減らす時は負）。ato＝読み終えた後の動き
  const WARI = { '七階ぶん': { dare: ['ツバメ', 'レイ', 'ツバメ', 'ツバメ', 'レイ', 'ツバメ', 'ツバメ', 'レイ', 'ツバメ', 'ツバメ', 'ツバメ', 'レイ', 'ツバメ', 'ツバメ', 'レイ', 'ツバメ', 'レイ'], gawa: { レイ: 'hidari', ツバメ: 'migi' }, e: ['oomisoka', 'ukeru', 'soto', 'kane', 'tebura', 'warau', 'nozoki', 'ojigi', 'futsu', 'good', 'riichi', 'sad'], ba: {}, L: [
    { n: 0, ba: 'kuro', kiri: 'kurayami', ma: .6 },
    { n: 1, ba: 'uke', rei: 'tebura', kiri: 'akari', ma: .5 },
    { n: 2, ba: 'uke', rei: 'tebura', tsu: 'good', kiri: 'hairu' },
    { n: 3, bu: 0, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 3, bu: 1, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 4, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 5, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 6, ba: 'uke', rei: 'tebura', tsu: 'sad' },
    { n: 7, ba: 'uke', rei: 'tebura', tsu: 'sad', ugoki: 'tsu-ojigi' },
    { n: 8, ba: 'uke', rei: 'tebura', tsu: 'riichi' },
    { n: 9, ba: 'uke', rei: 'tebura', tsu: 'riichi' },
    { n: 10, ba: 'uke', rei: 'tebura', tsu: 'good', ugoki: 'tsu-ojigi' },
    { n: 11, bu: 0, ba: 'uke', rei: 'tebura', tsu: 'good', ugoki: 'tsu-ojigi' },
    { n: 11, bu: 1, ba: 'uke', rei: 'warau', tsu: 'good' },
    { n: 12, ba: 'uke', tsu: 'futsu', tsuX: 'mae', kiri: 'yoru' },
    { n: 13, bu: 0, ba: 'uke', tsu: 'futsu', tsuX: 'muna', ugoki: 'tsu-kaburu' },
    { n: 13, bu: 1, ba: 'uke', tsu: 'good', tsuX: 'muna' },
    { n: 14, ba: 'uke', rei: 'tebura', tsu: 'riichi', kiri: 'hiku' },
    { n: 15, ba: 'uke', rei: 'tebura', tsu: 'riichi' },
    { n: 16, ba: 'uke', rei: 'tebura', kiri: 'oku', yoru: 1, yomu: -.8 },
    { n: 17, ba: 'uke', rei: 'tebura', kiri: 'oku', yoru: 1 },
    { n: 18, ba: 'uke', rei: 'warau', kiri: 'oku', yoru: 1, ma: .3 },
    { n: 19, ba: 'uke', kiri: 'toki', ma: 1.6 },
    { n: 20, ba: 'uke', rei: 'tebura', tsu: 'futsu', kiri: 'modoru' },
    { n: 21, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 22, ba: 'uke', rei: 'warau', tsu: 'futsu', ma: .5 },
    { n: 23, ba: 'uke', rei: 'warau', tsu: 'good', ma: .5, ato: 'deru' },
    { n: 24, ba: 'soto', kiri: 'watasu' },
    { n: 25, bu: 0, ba: 'kane', kiri: 'kasaneru', ma: .6 },
    { n: 25, bu: 1, ba: 'kane', yoru: 1 },
    { n: 26, bu: 0, ba: 'kane', yoru: 1 },
    { n: 26, bu: 1, ba: 'kane', yoru: 1, ugoki: 'ito' },
    { n: 27, ba: 'uke', rei: 'tebura', kiri: 'sugu' },
    { n: 28, ba: 'nozoki', kawari: { ba: 'uke', rei: 'tebura', tsu: 'futsu', tsuX: 'nozoki' }, kiri: 'watasu', ma: .8 },
    { n: 29, ba: 'nozoki', kawari: { ba: 'uke', rei: 'tebura', tsu: 'sad', tsuX: 'nozoki' } },
    { n: 30, ba: 'uke', rei: 'tebura', kiri: 'kuragari' },
    { n: 31, bu: 0, ba: 'uke', rei: 'tebura', tsu: 'futsu', ma: .4 },
    { n: 31, bu: 1, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 32, ba: 'uke', rei: 'tebura', tsu: 'futsu', ma: .4 },
    { n: 33, ba: 'uke', rei: 'tebura', tsu: 'futsu' },
    { n: 34, ba: 'uke', rei: 'tebura', tsu: 'good' },
    { n: 35, ba: 'ojigi', kawari: { ba: 'uke', rei: 'tebura', tsu: 'good', ugoki: 'futari-ojigi' }, kiri: 'watasu', ma: .8 },
    { n: 36, ba: 'soto', kiri: 'kasaneru', ma: .6 },
    { n: 37, ba: 'kane', yoru: 1, kiri: 'kasaneru', ma: .6 }
  ] } };
  // 絵：[場所, 幅, 高さ, { ue, tate }]。一枚絵の置き方＝ue は横画面で上を切る割合（書かなければ .5）、tate は縦画面で幅に収める所（左の端, 右の端）
  const E = { oomisoka: ['robi_oomisoka.webp', 1380, 920], ukeru: ['robi_uketsuke.webp', 1380, 920], soto: ['robi_iriguchi.webp', 1536, 1024], kane: ['kazari_kane.webp', 312, 468], tebura: ['rei_tebura.webp', 1024, 1536], warau: ['rei_warau.webp', 1024, 1536], nozoki: ['kai_noren.webp', 1536, 1024, { ue: .3 }], ojigi: ['kai_ojigi.webp', 1536, 1024, { tate: [.14, .95] }], futsu: ['zan/tsubame.webp', 683, 1024], good: ['zan/tsubame_good.webp', 683, 1024], riichi: ['zan/tsubame_riichi.webp', 683, 1024], sad: ['zan/tsubame_sad.webp', 683, 1024] };
  const KIRANU = /隣の席|あの話の|さっき透が|もう一度|にゅっと出て|腹の底|そんなに|待ち席の|入れたら|通りかかった|かぶってない|ときだった。|笑った。|構えた。|見える。|もの。|思いついた。|していた。|人差し指|山から二つ|人の頭|差し入れる|右の肘|丸い灯り|空いたグラス|小さな真鍮|持ち上げ|握り直す|もう一手|久我さん|決めました|狭いし|進めるには|しかないので|だけですよ|行きたいです|ところかね|空いてます|帰りたくない|やって来た|宗一郎|読みかけ|落とした|七階ぶん|よいお年を|初日の出|エレベーター|気をつけて|[一二三四五六七八九十]\u2060?階/g;   // 行の終わりで分けない言葉
  const KIRANU_J = new RegExp(KIRANU.source.split('|').map((k) => k[0] === '[' ? k : [...k].join('\\u2060?')).join('|'), 'g');
  // 行を替えて良い所だけを残す。句読点の後と、ひらがなの後に漢字・片仮名・かぎ括弧が来る所（iPhone は word-break: auto-phrase を知らないので、字の側で決める）
  const WAKE = ['今度は|お返事', 'ゆっくり|して', 'では|あたし', 'を|かぶる', 'ける|たび', '』|って'];   // ひらがなが続いて長い所の、分けて良い所
  const kugiru = (t) => WAKE.reduce((s, w) => { const [a, b] = w.split('|').map((k) => [...k].join('\u2060')); return s.replaceAll(a + '\u2060' + b, a + b); }, [...t].map((c, i, a) => i && !(/[、。！？…』」\u200b\u2060]/.test(a[i - 1]) && !(/[』」]/.test(a[i - 1]) && /[ぁ-ん]/.test(c))) && !(/[ぁ-ん]/.test(a[i - 1]) && !/[おご]/.test(a[i - 1]) && /[一-龥ァ-ヴ「『]/.test(c)) ? '\u2060' + c : c).join('').replace(/\u2060{2,}/g, '\u2060').replace(KIRANU_J, (m) => [...m.replace(/\u2060/g, '')].join('\u2060')));
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches, sec = (s) => new Promise((f) => setTimeout(f, s * 1000));
  const YOMU = (t) => 1700 + t.length * 110;   // 読む間（ミリ秒）。過ぎたら次へ進む。押せばすぐ進む
  // 声：koe/yowa_<頭>_<行の番号>[_<何文め>].mp3。頭と、声のある行は yowakoe.js の YOWA_KOE（無い話・無い行は、字だけで進む）。鳴らす・止めるは oto.js の yowa・yowaTome・yowaSaki
  const koeNa = (h, x) => { const K = (window.YOWA_KOE || {})[h.dai]; return K && x && x.t && K.aru.includes(x.kagi) ? `yowa_${K.atama}_${x.kagi}` : ''; }, oto = (n, ...a) => { try { return typeof OTO !== 'undefined' && OTO[n] ? OTO[n](...a) : 0; } catch (e) { return 0; } }, koeKan = (h, x) => Math.max(.15, ((x && YOWA_KOE[h.dai].kan || {})[x && x.kagi] ?? .65) - .17 - (x && x.ma || 0)) * 1000;   // koeKan＝自動の時、声が終わってから、次の行 x へ移るまで（ミリ秒）。表の kan は「前の声が終わってから、その声が出るまで」の秒なので、字が出るまでの分を引く
  let ura = [], P = null, jidou = false; const yonda = {};   // jidou＝自動で進む（釦「自動」で替える。閉じても、この画面を開いている間は覚える）。P＝画面、yonda＝話ごとの、先に読んだ絵
  const img = (k) => { const i = mk('img'); i.src = E[k][0]; i.alt = ''; i.draggable = false; i.dataset.k = k; return i; };
  function maeni(h) { const W = h && WARI[h.dai], d = W && h.dai; if (!W) return null; return yonda[d] || (yonda[d] = Promise.all(W.e.map((k) => img(k).decode())).then(() => true, () => { delete yonda[d]; return false; })); }
  // 話を足す口：KAISOU.tasu('題', { dare, gawa, e, ba, L })。L・dare は上の「七階ぶん」と同じ書き方
  //   gawa＝セリフを置く側（{ あおい: 'hidari', ツバメ: 'migi' }。行の gawa が先。寄りでひとりの行は 'hitori'）
  //   e＝使う絵。{ 名前: [場所, 幅, 高さ] }（ここに書いた物は、始まる前に全部読む。1枚でも読めなければ、読む頁が開く）
  //   ba＝その話だけの場面。{ 名前: (K) => 箱 }。K＝{ mk, img, oku, sun, shizuka }。箱は div で、.oku(行, すぐか)＝置く（行が替わる時と、画面の大きさが替わる時）、.ugoki(名前)＝行の ugoki、.owari()＝片付け（どれも無くて良い）。名前は uke・soto・kane・kuro 以外
  //   字を遅らせるのは、行の ma（秒）。時を送るのは、本文の空の行
  //   ato＝話の続きの割り { 続きの kara: [行ごとの割り] }（n は要らない。1行を分ける時は bu を 0 から）。出ている続きに割りが無い話は、読む頁が開く
  function tasu(dai, w) { for (const n in w.e) if (!E[n]) E[n] = w.e[n]; WARI[dai] = { gawa: {}, ba: {}, ...w, e: Object.keys(w.e || {}) }; }

  // 行の文：[誰か, 文]。短い話の行は [名前, セリフ]。bu があれば、句点で分けた何文めか
  const wakeru = (t) => /^「.*」$/.test(t) ? wakeru(t.slice(1, -1)).map((x) => `「${x}」`) : t.match(/[^。]+。?/g) || [], gyou = (t, bu) => { const a = Array.isArray(t), s = a ? t[1] : t; return [a ? t[0] : '', bu >= 0 ? wakeru(s)[bu] : s]; };
  // 割りが、今の本文と合うか（どの行も、文も、1度ずつ順に出る）
  function au(h) { const W = h && WARI[h.dai]; if (!W) return false; const m = []; h.bun.forEach((t, n) => { const c = W.L.filter((x) => x.n === n); if (c.length && c[0].bu >= 0) wakeru(gyou(t)[1]).forEach((_, b) => m.push(n + '.' + b)); else m.push(n + '.'); }); return m.join() === W.L.map((x) => x.n + '.' + (x.bu ?? '')).join() && tsuzuki(h).every((z) => { const A = atoN((W.ato || {})[z.kara] || []); return z.bun.every((t, n) => { const c = A.filter((x) => x.n === n); return c.length === (c.length && c[0].bu >= 0 ? wakeru(gyou(t)[1]).length : 1) && c.every((x, i) => c[0].bu >= 0 ? x.bu === i : x.bu === undefined); }) && A.every((x) => x.n < z.bun.length); }); }
  // 続きの割りに、行の番号を付ける（bu が1以上なら、前と同じ行）
  const atoN = (A) => { let n = -1; return A.map((x) => ({ ...x, n: x.bu > 0 ? n : ++n })); };
  // 今日までに出ている、話の続き。dan＝その続きの最初の行の番号（本文から通し。YOBA.tsuzuki と同じ）
  function tsuzuki(h) { let dan = h.bun.length; const Y = window.YOBA && YOBA.tsuzuki ? YOBA.tsuzuki(h).map((z) => z.kara) : []; return (h.ato || []).map((a) => { const r = { kara: a.kara, bun: a.bun, dan }; dan += a.bun.length; return r; }).filter((r) => Y.includes(r.kara)); }
  function hiraku(h, kara, kaku, modoru, taku) {   // taku＝さっきの卓（ji＝釦の字、iku＝着く）。無ければ釦を出さない
    const W = h && WARI[h.dai]; if (!W || P || !au(h)) return false;
    let hanasu = -1; const L = W.L.map((x) => { const [na, t] = gyou(h.bun[x.n], x.bu), se = /^「.*」$/.test(t); return { ...x, kagi: x.n + (x.bu >= 0 ? '_' + x.bu : ''), ...(x.kawari && !E[x.ba] ? x.kawari : {}), na: na || (se ? W.dare[++hanasu] : ''), t: se ? t.slice(1, -1) : t }; }), hon = L.length - 1;   // hon＝本文の終わり。その後ろに、続きを「そのあと」として足す
    for (const z of tsuzuki(h)) { L.push({ n: z.dan, sono: true, ba: 'kuro', t: '', ma: 2.2 }); atoN(W.ato[z.kara]).forEach((x) => { const [na, t] = gyou(z.bun[x.n], x.bu), se = /^「.*」$/.test(t); L.push({ ...x, kagi: z.dan + x.n + (x.bu >= 0 ? '_' + x.bu : ''), n: z.dan + x.n, na: na || (se ? x.na : ''), t: se ? t.slice(1, -1) : t }); }); }
    P = mk('div', 'panel on'); P.id = 'kaisou'; P.tabIndex = -1; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', `夜話「${h.dai}」`);
    const dai = mk('div', 'ksdai'), kage = mk('i', 'kskage'), ji = mk('div', 'ksji'), kami = mk('header'), mato = mk('i', 'ksmaku'), daimei = mk('h2', 'kstitle', h.dai), btn = (c, t, f) => { const b = mk('button', c, t); b.type = 'button'; b.addEventListener('click', (e) => { e.stopPropagation(); if (ugoku()) { kieta = false; f(b, e); } }); return b; };
    const susumu = mk('i', 'kssen'), tome = btn('kstome', '自動', () => { if (machi) { mae = performance.now() + 600; narasu(true); } else { jidou = !jidou; hyoji(); matsu(); } }),
      nashi = btn('ksnashi', '声なしで続ける', () => { mae = performance.now() + 600; machi = ''; koenashi = true; hyoji(); matsu(); });
    // 画面が消えると、iPhone は音を止め、次に触るまで出させない。戻っても勝手には鳴らさず、「自動」の所を「続きを聞く」に替えて、押したら今の文を頭から。押しても出なければ「もう一度」と「声なしで続ける」
    let machi = '', kieta = false, koenashi = false;   // machi＝声を待たせている時の釦の字。kieta＝画面が消えてから、まだ触っていない。koenashi＝この話の終わりまで、字だけ
    let n = -1, koe = 0, t = 0,   // koe＝今の行の声：0 無い、1 鳴っている、2 終わった
      ban = 0, deta = false, mae = performance.now() + 500, ato = 0, saki = Math.max(0, L.findIndex((x) => x.n >= (kara | 0))), naga = null, ba = null, owatta = false;
    const ugoku = () => performance.now() > mae;   // 出た直後の二度押しは受けない
    ji.setAttribute('aria-live', 'polite'); if (taku) kami.append(btn('kstaku', taku.ji, (b, e) => owaru(false, () => taku.iku(e)))); kami.append(btn('', '読み返す', yomikaesu), nashi, tome, btn('', '席に戻る', () => owaru(false)));
    P.append(dai, kage, ji, mato, daimei, susumu, kami); document.getElementById('lobby').after(P); document.getElementById('lobby').inert = true; ura = [...P.parentNode.children].filter((e) => e !== P && !e.inert); ura.forEach((e) => { e.inert = true; }); P.focus({ preventScroll: true }); void P.offsetWidth; P.classList.add('kurai');

    // ---- 絵の置き方。寸法は 912×420（横）と 420×912（縦）で決め、ほかの大きさには比で合わせる ----
    function sun() { const w = innerWidth, hh = innerHeight, T = hh > w, u = T ? Math.min(w / 420, hh / 780) : hh / 420, S = T ? .82 * u : u, cx = w / 2, bw = Math.max(912 * S, T ? hh * 1.17 : w), y0 = T ? 0 : -60 * bw / 912; return { w, hh, T, u, S, cx, bw, y0, ct: y0 + bw * .4245 }; }
    const oku = (e, x, y, w, hh) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w + 'px'; if (hh) e.style.height = hh + 'px'; };
    // 受付：後ろの絵、台の向こうのレイ、台（絵の下半分をもう1度）、台の手前のツバメ
    function ukeBa() {
      const g = mk('div', 'ksba uke'), ush = img('oomisoka'), dai2 = img('oomisoka'), rei = mk('div', 'kshito rei'), tsu = mk('div', 'kshito tsu'), fuchi = mk('i', 'ksfuchi'); dai2.className = 'ksdai2'; const ito = mk('div', 'ksito'); ito.innerHTML = '<svg viewBox="0 0 1380 920" aria-hidden="true"><path d="M656 330C658 337 662 342 672 339"/></svg>';   // 鐘の房からはねた、赤い糸
      ['tebura', 'warau'].forEach((k) => rei.append(img(k))); ['futsu', 'good', 'riichi', 'sad'].forEach((k) => tsu.append(img(k))); g.append(ush, ito, rei, fuchi, dai2, tsu); let ima = {};
      g.oku = (x, sugu) => {
        const s = sun(), { w, T, u, S, cx, ct } = s; g.classList.toggle('sugu', !!sugu); ima = x;
        for (const e of [ush, ito, dai2]) oku(e, cx - s.bw / 2 - (T ? 10 * u : 0), s.y0, s.bw); dai2.style.clipPath = `inset(${s.bw * .4245}px 0 0 0)`;
        const rh = 560 * S; oku(rei, (T ? cx - 92 * u : cx - 235 * u) - rh / 3, T ? ct - 296 * S : 26 * u, rh / 1.5, rh); rei.classList.toggle('inai', !x.rei); oku(fuchi, rei.offsetLeft - 20 * u, ct - 64 * S, rh / 1.5 + 40 * u, 65 * S); fuchi.classList.toggle('inai', !x.rei); rei.classList.toggle('kage', x.na === 'ツバメ');
        // ツバメは、いる時だけ場所を替える。いなくなる時は右へ出る
        const mu = x.tsuX === 'muna', ma = mu || x.tsuX === 'mae', no = x.tsuX === 'nozoki', th = 620 * S, inaku = !x.tsu && x.kiri === 'oku', k = mu ? 1.56 : ma ? 860 / 620 : inaku ? .93 : 1, tx = (inaku ? cx + (T ? 74 : 185) * u : !x.tsu ? w + 230 * u : no ? w + (T ? 6 : 10) * u : ma ? cx + (T ? 10 : 70) * u : cx + (T ? 92 : 225) * u), ty = T ? ct - (ma ? 330 : 270) * S : (mu ? 2 : ma ? 12 : 54) * u;
        oku(tsu, 0, 0, th / 1.5, th); tsu.style.transform = `translate(${tx - th * k / 3}px, ${ty + (no ? 26 * S : 0)}px) scale(${k})`; tsu.classList.toggle('inai', !x.tsu); tsu.classList.toggle('usu', inaku); g.style.transformOrigin = `${rei.offsetLeft + rh / 3}px ${rei.offsetTop + rh * .2}px`; g.classList.toggle('yoru', !!x.yoru); tsu.classList.toggle('kage', x.na === 'レイ'); g.classList.toggle('ma', ma);
        if (x.rei) for (const i of rei.children) i.classList.toggle('on', i.dataset.k === x.rei);
        if (x.tsu) for (const i of tsu.children) i.classList.toggle('on', i.dataset.k === x.tsu);
        if (sugu) { void g.offsetWidth; g.classList.remove('sugu'); }
      };
      g.ima = () => ima; g.ugoki = (y) => { if (y === 'tsu-kaburu') for (const i of tsu.children) i.animate([{ transform: 'none' }, { transform: 'translateY(-1.2%)', offset: .25 }, { transform: 'translateY(3%)', offset: .5 }, { transform: 'translateY(2.4%)', offset: .7 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' }); for (const [e, r] of [[tsu, /tsu-ojigi|futari/], [rei, /futari/]]) if (r.test(y || '')) for (const i of e.children) i.animate([{ transform: 'none' }, { transform: `translateY(${e === tsu ? 5.5 : 4}%)`, offset: .38 }, { transform: `translateY(${e === tsu ? 5.5 : 4}%)`, offset: .62 }, { transform: 'none' }], { duration: 1250, easing: 'ease-in-out' }); };
      return g;
    }
    function hokaBa(k) {
      const g = mk('div', 'ksba ' + k), a = img(k === 'kane' ? 'ukeru' : k), kn = k === 'kane' && mk('div', 'kskane'); g.append(a);
      if (kn) { kn.append(img('kane')); kn.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 312 468" aria-hidden="true"><path d="M158 372C164 392 172 404 196 402"/></svg>'); g.append(kn); }   // 房から1本だけはねた赤い糸（絵に無いので、線で足す）
      g.oku = (x) => { const { w, hh, T, u, cx } = sun(); if (kn) { kn.style.transformOrigin = '51% 84%'; kn.style.transform = x && x.yoru ? `translateY(${(T ? -20 : -58) * u}px) scale(${T ? 2 : 2.5})` : 'none'; } if (k === 'soto') { const v = T ? hh * 1.23 : Math.max(w, 912 * u) * 1.03; oku(a, T ? cx - v * .46 : cx - v / 2, 0, v); } else if (kn) { const v = (T ? 1500 : 2100) * u, q = (T ? 300 : 196) * u; oku(a, cx - v * .4735 + (T ? 0 : 10 * u), (T ? hh * .06 : -60 * u) - v * .045, v); oku(kn, cx - q / 2, T ? hh * .1 : -26 * u, q, q * 1.5); } else if (T && (E[k][3] || {}).tate) { const [x0, x1] = E[k][3].tate, v = w / (x1 - x0); oku(a, -x0 * v, hh * .16, v); a.style.maskImage = a.style.webkitMaskImage = 'linear-gradient(transparent, #000 14% 80%, transparent)'; } else { a.style.maskImage = a.style.webkitMaskImage = ''; const v = Math.max(w, hh * (T ? .62 : 1) * 1.5); oku(a, cx - v / 2, T ? 0 : (hh - v * E[k][2] / E[k][1]) * ((E[k][3] || {}).ue ?? .5), v); } };
      g.ugoki = (y) => { if (y === 'ito') g.querySelector('path').animate([{ transform: 'none' }, { transform: 'rotate(58deg)', offset: .3 }, { transform: 'rotate(58deg)', offset: .55 }, { transform: 'rotate(-14deg)', offset: .72 }, { transform: 'rotate(7deg)', offset: .86 }, { transform: 'none' }], { duration: 1900, easing: 'ease-in-out' }); };
      return g;
    }
    // 場面を出す。返り値＝字を出すまでの長さ（秒）
    function basho(x, moto) {
      const k = x.ba, s = shizuka(), yami = P.classList.contains('kurai') && x.kiri === 'kasaneru', kawaru = k !== 'kuro' && (!ba || ba.dataset.b !== k); let m = 0;
      P.classList.toggle('kurai', k === 'kuro' || !x.t); P.classList.toggle('toki', !x.t); if (k === 'kuro') return .3;
      if (!x.t) { return 0; }
      if (kawaru || x.kiri === 'toki') {
        const old = ba; ba = W.ba[k] ? W.ba[k]({ mk, img, oku, sun, shizuka }) : k === 'uke' ? ukeBa() : hokaBa(k); ba.classList.add('ksba', k); ba.dataset.b = k;
        // 右から入る時は、外に立たせてから入れる
        const hairu = k === 'uke' && /^(hairu|modoru)$/.test(x.kiri || '') && !s, wata = x.kiri === 'watasu' && old && !s, kura = x.kiri === 'kuragari' && old; if (ba.oku) ba.oku(hairu ? { ...x, tsu: '', kiri: x.kiri === 'modoru' ? 'oku' : '' } : x, true); const f = x.kiri === 'sugu' ? 0 : kura ? .4 : wata ? .36 : .7;  const b = ba, toji = kura ? .4 : wata ? .28 : 0, akeru = () => { if (ba === b) b.classList.add('on'); };   // kuragari＝前の絵を消してから、次を出す（顔が重ならないように）。watasu＝同じ事を、間を足さずに短く
        ba.style.setProperty('--f', f + 's'); dai.append(ba); void ba.offsetWidth; if (toji) { old.style.setProperty('--f', toji + 's'); old.addEventListener('transitionend', (e) => { if (e.target === old && e.propertyName === 'opacity') akeru(); }); setTimeout(akeru, toji * 1000 + 250); old.classList.remove('on'); } else akeru();   // 前の絵が消えきった知らせを待って、次を出す（絵の支度で遅れても重ならない）
        if (old) setTimeout(() => { old.remove(); if (old.owari) old.owari(); }, (f + toji) * 1000 + (toji ? 300 : 60)); m = wata ? .42 : kura ? .8 : f * .6;
        if (hairu) { const b = ba; requestAnimationFrame(() => b.oku(x)); m = .5; }
      } else { if (ba.oku) ba.oku(x, yami); if (/hairu|yoru|hiku|oku/.test(x.kiri || '')) m = .5; }
      if (x.ugoki && !s) { const b = ba; setTimeout(() => { if (b.isConnected && b.ugoki) b.ugoki(x.ugoki); }, m * 1000 + 150 + (x.okure || 0) * 1000); }
      return moto ? .3 : m;
    }
    async function dasu(i, moto) {   // moto＝選んで戻った時
      const b = ++ban, x = L[i]; clearTimeout(t); clearTimeout(ato); oto('yowaTome'); koe = 0; n = i; oto('yowaSaki', [0, 1, 2].map((k) => koeNa(h, L[i + k])).filter(Boolean)); saki = Math.max(saki, i); deta = false; machi = ''; hyoji(); if (x.sono) daimei.textContent = 'そのあと'; else if (i <= hon) daimei.textContent = h.dai; P.classList.toggle('sono', !!x.sono);
      for (const e of ji.children) { e.classList.add('kieru'); setTimeout(() => e.remove(), 300); }
      const m = basho(x, moto); if (!x.t) { await sec(x.ma || 1.5); await mieru(); if (b === ban && P && !naga) dasu(i + 1); return; }
      await sec(moto ? .3 : Math.max(m, .12) + (x.ma || 0)); await mieru(); if (b === ban && P) moji();
    }
    const mieru = () => new Promise((f) => { if (document.hidden) document.addEventListener('visibilitychange', f, { once: true }); else f(); });   // 画面が消えている間は、進まない
    function moji() {
      const x = L[n]; if (deta || !x.t) return; deta = true; kaku(h, x.n, n >= hon && 'hon');   // 読んだ所は、字が出てから書く
      const d = mk('div', !x.na ? 'ji' : x.gawa || (/mae|muna/.test(x.tsuX) ? 'hitori' : W.gawa[x.na] || 'hitori')); if (x.na) d.append(mk('small', '', x.na)); d.append(mk('p', '', kugiru(x.t))); ji.append(d);
      if (kieta && kikeru()) { machi = '続きを聞く'; hyoji(); } else narasu();
      if (x.ato === 'deru' && ba && ba.oku) { const b = ba; ato = setTimeout(() => { if (ba === b) b.oku({ ...x, tsu: '' }); }, 2200); }
      matsu();
    }
    const kikeru = () => !koenashi && koeNa(h, L[n]) && oto('yowaAri');
    function narasu(kiku) {   // 今の文の声を、頭から。kiku＝釦で頼まれた
      const b = ban, deru = Date.now(), f = !koenashi && koeNa(h, L[n]); koe = 0;
      if (f && oto('yowa', f, (natta) => {
        if (b !== ban || !P || koe !== 1) return; koe = natta === true ? 2 : 0;
        if (koe || !(kiku || natta)) matsu(koe ? 0 : Date.now() - deru); else { machi = kiku ? 'もう一度' : '続きを聞く'; hyoji(); }
      }, () => { machi = ''; hyoji(); })) koe = 1;
    }
    function kakure() {
      if (!document.hidden) { matsu(); return; }
      clearTimeout(t); kieta = true; if (owatta || naga || !deta || !kikeru() || !(koe === 1 || (jidou && koe))) return;   // 自動の時は、声が終わった所でも待つ（次の声を勝手に鳴らさない）
      oto('yowaTome'); koe = 0; machi = '続きを聞く'; hyoji();
    }
    function hyoji() { P.classList.toggle('jidou', jidou); tome.textContent = machi || '自動'; tome.classList.toggle('kiku', !!machi); if (machi) tome.removeAttribute('aria-pressed'); else tome.setAttribute('aria-pressed', jidou); nashi.hidden = machi !== 'もう一度'; susumu.style.setProperty('--w', (n + 1) / L.length * 100 + '%'); }
    function matsu(sunda) { clearTimeout(t); if (jidou && !machi && koe !== 1 && deta && !naga && !owatta && !document.hidden) t = setTimeout(tsugi, (koe ? koeKan(h, L[n + 1]) : Math.max(600, YOMU(L[n].t) + (L[n].yomu || 0) * 1000 - (sunda > 0 ? sunda : 0))) + (n === L.length - 1 ? 900 : 0)); }
    function tsugi() { if (n >= L.length - 1) owaru(true); else dasu(n + 1); }
    function osu() { if (!ugoku() || naga || owatta || n < 0) return; if (!L[n].t) return; if (!deta) { ban++; kieta = false; moji(); return; } mae = performance.now() + 160; kieta = false; tsugi(); }
    // 読み返す：ここまでの話。押した所へ戻る
    function yomikaesu() {
      clearTimeout(t); oto('yowaTome'); koe = 0; naga = mk('div', 'ksnaga'); const r = mk('div', 'ksnagare'), k = mk('header'); let ima = null; k.append(mk('h2', '', h.dai), btn('', '閉じる', tojiru));
      L.forEach((x, i) => { if (i > saki || !x.t) return; const b = btn(x.na ? '' : 'ji', '', () => { tojiru(); dasu(i, true); }); b.append(mk('b', '', x.na), mk('span', '', x.t)); if (i === n) { b.setAttribute('aria-current', 'true'); ima = b; } r.append(b); });
      naga.append(k, r); naga.addEventListener('click', (e) => e.stopPropagation()); P.append(naga); mae = performance.now() + 350; if (ima) { r.scrollTop = ima.offsetTop - r.clientHeight * .5; ima.focus({ preventScroll: true }); }
    }
    function tojiru() { naga.remove(); naga = null; mae = performance.now() + 350; P.focus({ preventScroll: true }); if (!L[n].t) dasu(n + 1); else matsu(); }
    async function owaru(saigo, yuki) {   // yuki＝席に戻った後にする事（卓へ）。その時は、暗くなるのを待たない
      if (owatta) return; owatta = true; ban++; oto('yowaTome'); clearTimeout(t); clearTimeout(ato); P.classList.add('kurai', 'owaru'); if (!yuki) await sec(shizuka() ? .2 : saigo ? 1.4 : .5); const p = P;
      removeEventListener('resize', naosu); document.removeEventListener('visibilitychange', kakure); P = null; if (ba && ba.owari) ba.owari(); document.getElementById('lobby').inert = false; ura.forEach((e) => { e.inert = false; }); ura = []; modoru(); if (yuki) yuki(); p.classList.add('kieru'); setTimeout(() => p.remove(), 420);
    }
    const naosu = () => { if (ba && ba.oku && L[n]) ba.oku(L[n].ba === 'uke' || !ba.ima ? L[n] : ba.ima(), true); };
    let haraiX = 0, haraiY = 0, yubi = 0; P.style.touchAction = 'none';   // 上へ払うと「読み返す」（釦の補助）
    P.addEventListener('touchstart', (e) => { yubi = e.touches.length; haraiX = e.touches[0].clientX; haraiY = e.touches[0].clientY; }, { passive: true });
    P.addEventListener('touchend', (e) => { const c = e.changedTouches[0], y = haraiY - c.clientY; if (yubi === 1 && !naga && !owatta && n >= 0 && ugoku() && y > 56 && y > 2 * Math.abs(c.clientX - haraiX)) { yomikaesu(); if (e.cancelable) e.preventDefault(); } });
    P.addEventListener('click', osu); P.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (naga) tojiru(); else owaru(false); } else if (!naga && e.target === P && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) { e.preventDefault(); if (!e.repeat) osu(); } });
    addEventListener('resize', naosu); document.addEventListener('visibilitychange', kakure);
    // 待ち席が暗くなる間に、絵をそろえる。4秒でそろわない時は、今までの読む頁へ
    Promise.all([Promise.race([maeni(h), sec(4).then(() => false)]), sec(shizuka() ? .2 : .9)]).then(([ok]) => { if (!P || owatta) return; if (!ok) { const p = P; P = null; removeEventListener('resize', naosu); document.removeEventListener('visibilitychange', kakure); p.remove(); document.getElementById('lobby').inert = false; ura.forEach((e) => { e.inert = false; }); ura = []; modoru(true); return; } if (!L[saki].t && !L[saki].sono) saki++; P.classList.add('hajime'); if (saki) { basho({ ...L[saki], kiri: '' }, true); } dasu(saki, !!saki); });
    return true;
  }
  return { aru: au, maeni, hiraku, tasu };
})();
