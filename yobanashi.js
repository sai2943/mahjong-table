// 月待の夜話：店の短い読み物。ロビーのレイの吹き出しに、読める話の題を1つ足し、押すと読む頁を開く。
//   端末には何も書かない。対局・記録・設定にも触れない。app.js からは YOBA.fuda(吹き出し) だけを呼ぶ（このファイルが無くても、ロビーは前と同じに出る）
//   話を足す時は HANASHI の終わりへ。kara＝この日（端末の日付、年月日の8桁）から読める。文の中の空の行は、場面の変わり目
//   短い話は mi: 1。行を [名前, 台詞] にすると、名前と台詞が横に並ぶ。名前の無い行は、その場の様子
window.YOBA = (() => {
  const HANASHI = [{ dai: '七階ぶん', kara: 20261231, e: 'robi_oomisoka.webp', bun: [
      '「ねえ、あたしが帰るとき、ちょっと黙っててくれる？」',
      '「……もう帰るの？」',
      '「今、来たとこ！」',
      '大晦日の夜、十時を少し回ったころ。月待の暖簾をくぐったツバメは、若草色の線が入った上着のまま、受付のレイに妙な頼みごとをした。',
      '「今日ね、荷物届けるたびにさ、みんな言ってくれるの。『よいお年を』って」',
      '「ええ」',
      '「で、あたし、ぜんぶ『どうもっ』って」',
      'ツバメは手袋を片方だけはずしたところで、ぺこりと頭を下げた。',
      '「最後の一軒なんか、エレベーターで練習したんだよ。七階まで。今度はこっちから言うぞって」',
      '「それで？」',
      '「どうもっ」',
      'また頭が下がった。二度目はレイもこらえきれずに笑った。',
      '「バイクに戻って、ヘルメットかぶると出てくるんだよねえ。すっごくいい声で」',
      'ツバメは両手でヘルメットをかぶるまねをした。声を出さずに、口だけ大きく、よ、い、お、と、し、を。',
      '「だから、ここではあたしから言う。ちょっと待っててね」',
      '「わかったわ」',
      '奥で椅子を引く音がして、ツバメが呼ばれた。',
      'それから、威勢のいい「ポン！」が二度、受付まで聞こえてきた。',
      'しばらくして、少し小さな「うそぉ」が一度。',
      '',
      'ひとしきり牌の音が続いたあと、ツバメが鞄を肩にかけて戻ってきた。',
      '「じゃ、お先に」',
      'レイはにっこりした。',
      'ツバメもにっこりして、そのまま暖簾をくぐっていった。',
      '階段をたたたっと下りる音が、途中でぴたりとやんだ。',
      '受付の壁には、梅結びの紐で小さな鐘が下げてある。丸い卓灯の明かりに、房から一本だけはねた赤い糸が浮かんでいた。',
      'レイは人差し指でそっとなでつけた。指を離すと、またはねた。',
      'たたたっ。',
      '暖簾の間から、短い茶色の髪がのぞいた。',
      '「……ごめん。今の、七階ぶんくらい待った？」',
      '「そうね。各階に止まったわ」',
      'ツバメは暖簾を持ち上げ、両足をきちんと店の中に入れた。鞄の紐を握り直す。',
      '「レイ、よいお年を」',
      '「ええ。ツバメも、よいお年を」',
      '「ど」まで言いかけて、ツバメはにっと笑った。',
      'ふたりで、ぺこりと頭を下げた。',
      '今度は、足音が一階まで続いた。',
      'レイは、赤い糸をはねたままにしておいた。'
  ] }, { dai: 'ひとりずつ', kara: 20270104, mi: 1, e: 'bg_hitoyasumi.webp', bun: [
      '負けて、まだちょっと帰りたくないあおい。ソファの端でノートを開いている。卓待ちの宗一郎が、本を片手にやって来た。',
      ['宗一郎', 'ひとりでゆっくりしてるところかね'],
      ['あおい', 'はい。……でも、ここ、空いてます'],
      ['宗一郎', 'それじゃ、私もひとりで'],
      'あおいはノートに、隣の宗一郎は読みかけの頁に、目を落とした。'
  ] }, { dai: 'それなら、もう一手', kara: 20270111, mi: 1, e: 'bg_hitoyasumi.webp', bun: [
      '迅が、さっきの局の牌譜をミオに見せている。',
      ['迅', '僕なら、ここで降ります'],
      ['ミオ', '私は、まだ降りません。……久我さん、どこで決めました？'],
      ['迅', 'この牌を引いた時です。受けも狭いし、進めるには危ないのを切るしかないので'],
      ['ミオ', 'こっちの現物なら、二向聴に戻るだけですよ'],
      ['迅', '……それなら僕も、もう一手、行きたいです']
  ] }];
  const KIRANU = /久我さん|決めました|狭いし|進めるには|しかないので|だけですよ|行きたいです|ところかね|空いてます/g;   // 短い話で、行の終わりで分けない言葉
  const kyou = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const yomeru = () => HANASHI.filter((h) => kyou() >= h.kara), ima = () => yomeru().pop();   // いちばん新しい、もう読める話
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let P = null, at = 0;

  function toji() {
    P.classList.remove('on');
    document.getElementById('lobby').inert = false;
    openLobby();
    const b = document.querySelector('#lobby .rbyoba'); if (b) b.focus({ preventScroll: true });
  }
  function hiraku(h) {
    if (!P) {
      P = mk('div', 'panel'); P.id = 'yoba'; P.setAttribute('role', 'dialog');
      // 開いた直後の二度押しで、すぐ閉じないように（場所が 0,0 のキーボードは受ける）
      P.addEventListener('click', (e) => { if (performance.now() < at && (e.clientX || e.clientY)) { e.stopPropagation(); e.preventDefault(); } }, true);
      P.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toji(); } });
      document.getElementById('lobby').after(P);
    }
    const yomu = mk('div', 'yb'), bun = mk('div', 'ybbun'), e = mk('div', 'ybe'), x = mk('button', 'ybx', '受付へ');
    P.setAttribute('aria-label', `夜話「${h.dai}」`); P.classList.toggle('mi', !!h.mi);
    e.style.backgroundImage = `url(${h.e})`; e.setAttribute('aria-hidden', 'true');
    bun.append(mk('small', '', 'レイの夜話'), mk('h2', '', h.dai), ...h.bun.map((t) => {
      if (!Array.isArray(t)) return t ? mk('p', /^「.*」$/.test(t) ? 'hana' : '', t) : mk('hr');
      const p = mk('p', 'kake'); p.append(mk('b', '', t[0]), mk('span', '', `「${t[1].replace(KIRANU, (m) => [...m].join('\u2060'))}」`)); return p;
    }));
    // 前に出た話も、終わりから読める
    const hoka = yomeru().filter((x) => x !== h).reverse();
    if (hoka.length) { const n = mk('nav', 'ybhoka'); n.append(mk('small', '', 'ほかの夜話'), ...hoka.map((o) => { const b = mk('button', '', o.dai); b.type = 'button'; b.addEventListener('click', () => hiraku(o)); return b; })); bun.append(n); }
    yomu.tabIndex = 0; yomu.appendChild(bun);
    x.type = 'button'; x.addEventListener('click', toji);
    P.replaceChildren(e, yomu, x);
    at = performance.now() + 350;
    P.classList.add('on');
    document.getElementById('lobby').inert = true;
    yomu.focus({ preventScroll: true });
  }
  function fuda(say) {
    const h = ima();
    if (!h || !say || say.querySelector('.rbyoba')) return;
    const b = mk('button', 'rbyoba'); b.type = 'button';
    b.append(...[...'レイの夜話'].map((c) => mk('i', '', c)));   // 縦の画面では、1字ずつ下へ積む
    b.setAttribute('aria-label', `夜話「${h.dai}」を読む`);
    b.addEventListener('click', () => hiraku(h));
    say.appendChild(b);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fuda(document.querySelector('#lobby .rbsay')); });   // 開いたまま日が替わった時

  const css = mk('style');
  css.textContent = `
#yoba { z-index: 32; background: #0f1b26; color: #f3ead8; overflow: hidden; }
#yoba .ybe { position: absolute; top: 0; right: 0; bottom: 0; width: 34%; background: no-repeat 57% 0 / auto 128%; -webkit-mask-image: linear-gradient(90deg, transparent, #000 45%); mask-image: linear-gradient(90deg, transparent, #000 45%); }
#yoba .yb { position: absolute; inset: 0; overflow: hidden auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; outline: none; }
#yoba .ybbun { box-sizing: border-box; width: 70%; max-width: 680px; padding: calc(22px + var(--sat)) 20px calc(72px + var(--sab)) calc(28px + var(--sal)); font: 400 17px/1.95 "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif; line-break: strict; }
#yoba small { font-size: 13px; line-height: 1.5; color: #b9c2c4; }
#yoba h2 { margin: 0 0 20px; font-size: 25px; line-height: 1.45; font-weight: 600; }
#yoba .ybbun p { margin: 0 0 9px; }
#yoba .ybbun p.hana { padding-left: .5em; text-indent: -.5em; }
#yoba .kake { display: grid; grid-template-columns: 3.1em 1fr; align-items: baseline; } #yoba .kake b { font-weight: 600; font-size: 14px; color: #e3bd84; } #yoba.mi .ybbun { width: 64%; padding-top: calc(14px + var(--sat)); padding-right: 8px; line-height: 1.75; } #yoba.mi h2 { margin-bottom: 12px; } #yoba.mi .ybbun p { margin-bottom: 11px; }
#yoba.mi .ybe { width: 44%; background: no-repeat 21% 62% / auto 140%; }
@media (max-width: 700px) and (orientation: landscape) { #yoba.mi .ybbun { width: 73%; padding-top: 5px; } #yoba.mi h2 { margin-bottom: 5px; } #yoba.mi .ybbun p { margin-bottom: 5px; } #yoba.mi .ybe { width: 40%; background-position: 22% 62%; background-size: auto 120%; } }
#yoba .ybhoka { margin-top: 34px; padding-top: 10px; border-top: 1px solid #7d7a6c66; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 18px; } #yoba .ybhoka button { min-width: 44px; min-height: 44px; padding: 0 4px; border: 0; background: none; color: #f0d3a4; font: inherit; } #yoba.mi .ybhoka { margin-top: 2px; padding-top: 0; }   /* 短い話は、1画面めの下に「ほかの夜話」の頭が見えるように */
#yoba hr { width: 56px; margin: 30px 0; border: 0; border-top: 1px solid #7d7a6c; }
#yoba .ybx { position: absolute; right: calc(16px + var(--sar)); top: calc(12px + var(--sat)); min-height: 44px; padding: 0 16px; border: 1px solid #5d6f7c; border-radius: 10px; background: #1a2b38; color: inherit; font: inherit; font-size: 15px; }
@media (max-width: 559px) { #yoba .ybe { width: 100%; bottom: auto; height: calc(160px + var(--sat)); background-position: 45% 6%; background-size: auto 420px; -webkit-mask-image: linear-gradient(#000 60%, transparent); mask-image: linear-gradient(#000 60%, transparent); } #yoba .yb { top: calc(160px + var(--sat)); } #yoba.mi .ybe { width: 100%; background-position: 30% 66%; background-size: auto 330px; } #yoba .ybbun, #yoba.mi .ybbun { width: auto; padding-top: 6px; padding-left: calc(20px + var(--sal)); } }
`;
  document.head.appendChild(css);
  return { fuda };
})();
