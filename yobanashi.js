// 月待の夜話：店の短い読み物。ロビーのレイの吹き出しに、読める話の題を1つ足し、押すと読む頁を開く。
//   端末には何も書かない。対局・記録・設定にも触れない。app.js からは YOBA.fuda(吹き出し) だけを呼ぶ（このファイルが無くても、ロビーは前と同じに出る）
//   話を足す時は HANASHI の終わりへ。kara＝この日（端末の日付、年月日の8桁）から読める。文の中の空の行は、場面の変わり目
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
  ] }];
  const kyou = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const ima = () => HANASHI.filter((h) => kyou() >= h.kara).pop();   // いちばん新しい、もう読める話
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
    const yomu = mk('div', 'yb'), bun = mk('div', 'ybbun'), e = mk('div', 'ybe'), x = mk('button', 'ybx', 'ロビーへ');
    P.setAttribute('aria-label', `夜話「${h.dai}」`);
    e.style.backgroundImage = `url(${h.e})`; e.setAttribute('aria-hidden', 'true');
    bun.append(mk('small', '', '月待の夜話'), mk('h2', '', h.dai), ...h.bun.map((t) => (t ? mk('p', /^「.*」$/.test(t) ? 'hana' : '', t) : mk('hr'))));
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
    b.append('夜話', mk('b', '', `「${h.dai}」`));
    b.setAttribute('aria-label', `夜話「${h.dai}」を読む`);
    b.addEventListener('click', () => hiraku(h));
    say.classList.add('yomi'); say.appendChild(b);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fuda(document.querySelector('#lobby .rbsay')); });   // 開いたまま日が替わった時

  const css = mk('style');
  css.textContent = `
.rbsay.yomi { pointer-events: auto; top: min(56%, calc(100% - 118px)); padding-bottom: 0; }
#lobby .rbyoba { display: block; width: calc(100% - 12px); min-height: 40px; margin-top: 5px; padding: 0; border-top: 1px solid #d9d0bb; font-size: 12px; line-height: 40px; color: #6f58a3; white-space: nowrap; }
#lobby .rbyoba b { display: inline; font-size: 14px; line-height: inherit; color: #1f2a30; }
#lobby .rbyoba:active { filter: none; }
#lobby .rbyoba::before { content: ""; position: absolute; inset: 0; border-radius: 14px; }
#lobby .rbyoba:focus-visible::before { outline: 2px solid #6f58a3; outline-offset: 2px; }
#yoba { z-index: 32; background: #0f1b26; color: #f3ead8; overflow: hidden; }
#yoba .ybe { position: absolute; top: 0; right: 0; bottom: 0; width: 34%; background: no-repeat 57% 0 / auto 128%; -webkit-mask-image: linear-gradient(90deg, transparent, #000 45%); mask-image: linear-gradient(90deg, transparent, #000 45%); }
#yoba .yb { position: absolute; inset: 0; overflow: hidden auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; outline: none; }
#yoba .ybbun { box-sizing: border-box; width: 70%; max-width: 680px; padding: calc(22px + var(--sat)) 20px calc(72px + var(--sab)) calc(28px + var(--sal)); font: 400 17px/1.95 "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif; line-break: strict; }
#yoba small { font-size: 13px; line-height: 1.5; color: #b9c2c4; }
#yoba h2 { margin: 0 0 20px; font-size: 25px; line-height: 1.45; font-weight: 600; }
#yoba .ybbun p { margin: 0 0 9px; }
#yoba .ybbun p.hana { padding-left: .5em; text-indent: -.5em; }
#yoba hr { width: 56px; margin: 30px 0; border: 0; border-top: 1px solid #7d7a6c; }
#yoba .ybx { position: absolute; right: calc(16px + var(--sar)); top: calc(12px + var(--sat)); min-height: 44px; padding: 0 16px; border: 1px solid #5d6f7c; border-radius: 10px; background: #1a2b38; color: inherit; font: inherit; font-size: 15px; }
@media (max-width: 559px) { #yoba .ybe { width: 100%; bottom: auto; height: calc(160px + var(--sat)); background-position: 45% 6%; background-size: auto 420px; -webkit-mask-image: linear-gradient(#000 60%, transparent); mask-image: linear-gradient(#000 60%, transparent); } #yoba .yb { top: calc(160px + var(--sat)); } #yoba .ybbun { width: auto; padding-top: 6px; padding-left: calc(20px + var(--sal)); } }
`;
  document.head.appendChild(css);
  return { fuda };
})();
