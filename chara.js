// 対戦相手のキャラクター（下家・上家）と、解説役。立ち絵は、この卓のために作ったオリジナルの絵（rei・koko・mio の webp。12/13 に新しい絵へ差し替え。下の SVG は画像がないときの予備）。
// 打ち方は二人とも、この卓の標準の bot と同じ（性格は見た目とセリフだけ）。
// 12/12：下家を黒瀬 レイに替え、朝霧 ミオは解説役（卓には座らず、解析の依頼の返事を話す）にした。
'use strict';

const CHARS = {
  1: {
    id: 'rei', name: '黒瀬 レイ', short: 'レイ', kana: 'くろせ れい', seat: '下家', color: '#8a63d2',
    lines: { riichi: 'リーチ', ron: 'ロン', tsumo: 'ツモ' },
    profile: [
      ['年齢・職業', '24歳・雀荘の店長'],
      ['性格', 'クールで勝負強い。負けていても顔に出さず、少しだけ不敵に笑う。'],
      ['好きな牌', '中。店を開いた日に最初に引いた1枚を、お守りにしている。'],
      ['苦手なこと', '自分の机の片づけ。店はいつもきれいなのに。'],
      ['打ち方', 'この卓の標準の打ち方。押し引きも鳴きも、ココと同じ強さです。'],
    ],
  },
  2: {
    id: 'koko', name: '緋村 ココ', short: 'ココ', kana: 'ひむら ここ', seat: '上家', color: '#d9473f',
    lines: { riichi: 'いっくよー！ リーチ！', ron: 'ロン！ それ待ってた！', tsumo: 'ツモー！ ロケット発射！' },
    profile: [
      ['年齢・職業', '20歳・雀荘のアルバイト'],
      ['性格', '明るくて、とにかく前に出る。祝儀と春が来ると、だれよりも喜ぶ。'],
      ['好きな役', 'オープンリーチ。待ちが広いと、見せびらかしたくなるらしい。'],
      ['口ぐせ', '「押せ押せー！」'],
      ['苦手なこと', '降りること。でも最近は、安全な牌で粘るのも覚えた。'],
      ['打ち方', 'この卓の標準の打ち方。性格はちがっても、打ち方はレイと同じです。'],
    ],
  },
};

// 解説役（卓には座らない）。解析の依頼の返事は、ミオが話す
const GUIDE = {
  id: 'mio', name: '朝霧 ミオ', short: 'ミオ', kana: 'あさぎり みお', seat: '解説', color: '#2ba89a',
  guideLines: [['あいさつ', 'こんにちは。迷った場面は、期待値で考えましょう。'], ['いい手のとき', 'いい判断です。数字もそう言っています。'], ['惜しい手のとき', '大丈夫、次に同じ形が来たら取り返せます。']],
  profile: [
    ['年齢・職業', '22歳・大学院生（統計学）'],
    ['役目', '解説。あなたが送った場面を、打ち比べの数字で説明します。'],
    ['性格', '落ち着いた理論派。口数は少ないけれど、切った牌の理由はいつでも説明できる。'],
    ['口ぐせ', '「期待値で考えましょう」'],
    ['苦手なこと', '運まかせの勝負と、早起き。'],
  ],
};

const ART = {
  mio: `
<defs>
  <linearGradient id="mioHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4a78"/><stop offset="1" stop-color="#222a45"/></linearGradient>
  <linearGradient id="mioIris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b4458"/><stop offset=".65" stop-color="#2f8aa3"/><stop offset="1" stop-color="#7fd0dc"/></linearGradient>
</defs>
<path d="M50 122 C44 58 92 22 120 22 C150 22 198 56 190 122 C194 154 190 182 178 194 L62 194 C50 182 46 154 50 122 Z" fill="url(#mioHair)"/>
<rect x="109" y="164" width="22" height="30" fill="#f0c4ae"/>
<rect x="94" y="318" width="20" height="60" rx="9" fill="#34343f"/>
<rect x="126" y="318" width="20" height="60" rx="9" fill="#34343f"/>
<path d="M88 376 Q102 368 114 376 L116 386 Q100 390 86 386 Z" fill="#6b4632"/>
<path d="M126 376 Q138 368 152 376 L154 386 Q140 390 124 386 Z" fill="#6b4632"/>
<path d="M76 268 L164 268 L186 326 Q120 340 54 326 Z" fill="#59627a"/>
<path d="M97 272 L86 332 M120 272 L120 336 M143 272 L154 332" stroke="#454d62" stroke-width="2.2" fill="none"/>
<path d="M78 190 Q120 176 162 190 L171 276 Q120 290 69 276 Z" fill="#2b3c66"/>
<path d="M103 186 L120 236 L137 186 Z" fill="#ffffff"/>
<path d="M103 186 L114 244 M137 186 L126 244" stroke="#1f2c4d" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M120 205 L105 196 L106 214 Z M120 205 L135 196 L134 214 Z" fill="#2ba89a"/>
<circle cx="120" cy="205" r="4.5" fill="#21887d"/>
<circle cx="120" cy="256" r="3" fill="#d6be82"/>
<path d="M82 196 Q66 232 68 266" stroke="#2b3c66" stroke-width="18" stroke-linecap="round" fill="none"/>
<circle cx="68" cy="272" r="9.5" fill="#fde2d2"/>
<path d="M158 196 Q180 222 170 244" stroke="#2b3c66" stroke-width="18" stroke-linecap="round" fill="none"/>
<rect x="155" y="219" width="23" height="30" rx="4" fill="#fbf7ea" stroke="#c9bd9c" stroke-width="1.5"/>
<circle cx="166.5" cy="234" r="7" fill="none" stroke="#2d7fc1" stroke-width="2.6"/>
<circle cx="166.5" cy="234" r="2.4" fill="#c8372d"/>
<circle cx="167" cy="250" r="8.5" fill="#fde2d2"/>
<path d="M64 112 C64 64 176 64 176 112 C176 152 152 180 120 180 C88 180 64 152 64 112 Z" fill="#fde6d8"/>
<ellipse cx="86" cy="148" rx="10" ry="5" fill="#f4a3a0" opacity=".45"/>
<ellipse cx="154" cy="148" rx="10" ry="5" fill="#f4a3a0" opacity=".45"/>
<g class="eyes">
  <ellipse cx="96" cy="127" rx="13" ry="16" fill="#fff"/>
  <ellipse cx="96" cy="129" rx="10.5" ry="13.5" fill="url(#mioIris)"/>
  <ellipse cx="96" cy="130" rx="4.6" ry="6.6" fill="#10212c"/>
  <circle cx="91" cy="122" r="3.8" fill="#fff"/>
  <circle cx="100.5" cy="135" r="1.8" fill="#fff"/>
  <ellipse cx="144" cy="127" rx="13" ry="16" fill="#fff"/>
  <ellipse cx="144" cy="129" rx="10.5" ry="13.5" fill="url(#mioIris)"/>
  <ellipse cx="144" cy="130" rx="4.6" ry="6.6" fill="#10212c"/>
  <circle cx="139" cy="122" r="3.8" fill="#fff"/>
  <circle cx="148.5" cy="135" r="1.8" fill="#fff"/>
  <path d="M81 117 Q95 105 111 115" stroke="#1b1f30" stroke-width="4.2" fill="none" stroke-linecap="round"/>
  <path d="M129 115 Q145 105 159 117" stroke="#1b1f30" stroke-width="4.2" fill="none" stroke-linecap="round"/>
</g>
<path d="M118 141 Q120 144 122 141" stroke="#e2a68f" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<path class="mouth" d="M111 157 Q120 163 129 157" stroke="#b24f4b" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<rect x="78" y="109" width="36" height="35" rx="11" fill="#e3f5f7" fill-opacity=".14" stroke="#3a3340" stroke-width="2.4"/>
<rect x="126" y="109" width="36" height="35" rx="11" fill="#e3f5f7" fill-opacity=".14" stroke="#3a3340" stroke-width="2.4"/>
<path d="M114 124 Q120 120 126 124" stroke="#3a3340" stroke-width="2.2" fill="none"/>
<path d="M58 126 C53 70 96 36 122 38 C150 38 190 66 184 126 L176 106 L168 114 L162 92 L151 106 L142 86 L131 102 L122 80 L112 102 L102 84 L92 106 L82 90 L74 112 L66 102 Z" fill="url(#mioHair)"/>
<path d="M60 114 C53 142 57 172 68 192 C75 168 73 142 75 116 Z" fill="#283258"/>
<path d="M180 114 C187 142 183 172 172 192 C165 168 167 142 165 116 Z" fill="#283258"/>
<path d="M84 64 Q120 50 156 64" stroke="#6576a8" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
<g transform="rotate(14 160 80)">
  <rect x="152" y="70" width="16" height="20" rx="3" fill="#fbf7ea" stroke="#c9bd9c" stroke-width="1.2"/>
  <circle cx="160" cy="80" r="4.2" fill="none" stroke="#2d7fc1" stroke-width="2"/>
</g>`,
  koko: `
<defs>
  <linearGradient id="kokoHair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ef5f4f"/><stop offset="1" stop-color="#b52f2a"/></linearGradient>
  <linearGradient id="kokoIris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3a0c"/><stop offset=".6" stop-color="#d9861f"/><stop offset="1" stop-color="#ffd27a"/></linearGradient>
</defs>
<path d="M58 98 C18 112 10 196 30 262 C34 226 42 178 70 136 Z" fill="url(#kokoHair)"/>
<path d="M182 98 C222 112 230 196 210 262 C206 226 198 178 170 136 Z" fill="url(#kokoHair)"/>
<path d="M54 120 C48 60 94 26 120 26 C148 26 194 60 186 120 C188 142 184 162 176 172 L64 172 C56 162 52 142 54 120 Z" fill="url(#kokoHair)"/>
<rect x="109" y="164" width="22" height="30" fill="#f0c4ae"/>
<rect x="95" y="314" width="18" height="36" rx="8" fill="#fde2d2"/>
<rect x="127" y="314" width="18" height="36" rx="8" fill="#fde2d2"/>
<rect x="94" y="340" width="20" height="38" rx="7" fill="#ffffff" stroke="#e3ddd1" stroke-width="1.5"/>
<rect x="126" y="340" width="20" height="38" rx="7" fill="#ffffff" stroke="#e3ddd1" stroke-width="1.5"/>
<path d="M86 374 Q102 364 116 374 L118 388 Q100 392 84 388 Z" fill="#d9473f"/>
<path d="M124 374 Q138 364 154 374 L156 388 Q140 392 122 388 Z" fill="#d9473f"/>
<path d="M88 384 L116 384 M126 384 L154 384" stroke="#fff" stroke-width="2.5"/>
<path d="M78 272 L162 272 L180 320 Q120 332 60 320 Z" fill="#2a2a33"/>
<path d="M74 190 Q120 174 166 190 L174 282 Q120 294 66 282 Z" fill="#f6f2ea"/>
<path d="M66 278 Q120 290 174 278 L174 287 Q120 299 66 287 Z" fill="#d9473f"/>
<path d="M90 186 Q120 204 150 186 Q142 170 120 170 Q98 170 90 186 Z" fill="#e7e0d2"/>
<path d="M110 194 L107 224 M130 194 L133 224" stroke="#d9473f" stroke-width="2.6" stroke-linecap="round"/>
<circle cx="107" cy="226" r="3.2" fill="#d9473f"/>
<circle cx="133" cy="226" r="3.2" fill="#d9473f"/>
<rect x="104" y="236" width="32" height="32" rx="6" fill="#ffffff" stroke="#d9473f" stroke-width="2.2"/>
<path d="M120 240 L120 264 M110 246 L130 246 L130 256 L110 256 Z" stroke="#d9473f" stroke-width="3" fill="none" stroke-linejoin="round"/>
<path d="M78 196 Q62 232 66 268" stroke="#f6f2ea" stroke-width="18" stroke-linecap="round" fill="none"/>
<path d="M78 196 Q62 232 66 268" stroke="#e3ddd1" stroke-width="18" stroke-linecap="round" fill="none" stroke-opacity=".35"/>
<circle cx="66" cy="274" r="9.5" fill="#fde2d2"/>
<path d="M162 196 Q190 178 190 146" stroke="#f6f2ea" stroke-width="18" stroke-linecap="round" fill="none"/>
<rect x="182" y="110" width="7" height="24" rx="3.5" fill="#fde2d2" transform="rotate(-14 185 128)"/>
<rect x="191" y="110" width="7" height="24" rx="3.5" fill="#fde2d2" transform="rotate(12 194 128)"/>
<circle cx="190" cy="140" r="10" fill="#fde2d2"/>
<path d="M64 112 C64 64 176 64 176 112 C176 152 152 180 120 180 C88 180 64 152 64 112 Z" fill="#fde6d8"/>
<ellipse cx="85" cy="146" rx="11" ry="6" fill="#f48c8a" opacity=".5"/>
<ellipse cx="155" cy="146" rx="11" ry="6" fill="#f48c8a" opacity=".5"/>
<g class="eyes">
  <ellipse cx="96" cy="126" rx="13.5" ry="16" fill="#fff"/>
  <ellipse cx="96" cy="128" rx="11" ry="13.5" fill="url(#kokoIris)"/>
  <ellipse cx="96" cy="129" rx="4.8" ry="6.4" fill="#3a1905"/>
  <circle cx="90.5" cy="121" r="4.4" fill="#fff"/>
  <circle cx="101" cy="134" r="2" fill="#fff"/>
  <ellipse cx="144" cy="126" rx="13.5" ry="16" fill="#fff"/>
  <ellipse cx="144" cy="128" rx="11" ry="13.5" fill="url(#kokoIris)"/>
  <ellipse cx="144" cy="129" rx="4.8" ry="6.4" fill="#3a1905"/>
  <circle cx="138.5" cy="121" r="4.4" fill="#fff"/>
  <circle cx="149" cy="134" r="2" fill="#fff"/>
  <path d="M80 116 Q95 103 112 113" stroke="#3a1d14" stroke-width="4.4" fill="none" stroke-linecap="round"/>
  <path d="M128 113 Q145 103 160 116" stroke="#3a1d14" stroke-width="4.4" fill="none" stroke-linecap="round"/>
</g>
<path d="M118 142 Q120 145 122 142" stroke="#e2a68f" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<path d="M106 152 Q120 172 134 152 Q120 157 106 152 Z" fill="#a8322e"/>
<path d="M111 161 Q120 168 129 161 Q120 164 111 161 Z" fill="#f08a8a"/>
<path d="M125 153 L128 159 L131 153 Z" fill="#fff"/>
<path d="M60 122 C55 66 98 36 122 38 C148 38 188 64 182 122 L174 100 L166 112 L158 90 L146 106 L137 86 L127 104 L117 84 L107 104 L97 88 L87 108 L77 94 L69 114 Z" fill="url(#kokoHair)"/>
<path d="M119 40 C108 20 124 6 138 12 C126 16 123 28 126 40 Z" fill="#d9473f"/>
<path d="M86 64 Q120 50 154 64" stroke="#ff8d75" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M60 98 L44 86 L47 108 Z M60 98 L74 84 L72 106 Z" fill="#f5c84c"/>
<circle cx="60" cy="98" r="5" fill="#e3ad2f"/>
<path d="M180 98 L196 86 L193 108 Z M180 98 L166 84 L168 106 Z" fill="#f5c84c"/>
<circle cx="180" cy="98" r="5" fill="#e3ad2f"/>`,
};

// 立ち絵の画像ファイル（あれば上の SVG の代わりに使う）。w・h＝画像の大きさ、face＝顔アイコンに切り出す正方形 [左, 上, 一辺]
// 12/13（1.03）：絵を新しい18枚に差し替えた（レイ5枚・ココ6枚・ミオ7枚）。どれも腰の上までの絵で、下の端は切れている（cut）。
//   edge＝絵の端で、髪や袖が切れている辺（L 左・R 右・T 上・B 下）。全身を出すときは、切れている辺を画面や枠の端に寄せて置く（charaSvgOf）
//   表情：good＝和了、riichi＝リーチ中、sad＝放銃、think＝ツモられて払った（レイ・ココ）。cutin＝和了のカットイン（なければ good）。
//   ミオ：good＝嬉しい、sad＝惜しい、think＝考え中、smug＝自信、surprise＝驚き、close＝顔のアップ（アイコンの元）。normal（解説中）は元の絵
const ART_IMG = {
  rei: { src: 'rei.webp', w: 683, h: 1024, face: [189, 60, 350], cut: true, edge: 'B' },
  rei_riichi: { src: 'rei_riichi.webp', w: 1024, h: 1536, face: [250, 65, 560], cut: true, edge: 'B' },   // リーチ中：まっすぐ見て、口は閉じたまま笑う
  rei_good: { src: 'rei_tebura.webp', w: 1024, h: 1536, face: [250, 65, 560], cut: true, edge: 'B' },   // レイは勝っても大きく笑わない。口を閉じた笑み（手に牌を持たない絵なので、アガリ牌とも紛れない）
  rei_sad: { src: 'rei_sad.webp', w: 1024, h: 1536, face: [250, 65, 560], cut: true, edge: 'B' },   // 放銃：目を伏せるだけ。悔しさは表に出さない
  rei_think: { src: 'rei_think.webp', w: 683, h: 1024, face: [167, 60, 350], cut: true, edge: 'TB' },
  koko: { src: 'koko_akarui.webp', w: 683, h: 1024, face: [155, 93, 350], cut: true, edge: 'B' },
  koko_riichi: { src: 'koko_riichi.webp', w: 683, h: 1024, face: [103, 99, 500], cut: true, edge: 'LRB' },
  koko_good: { src: 'koko_good.webp', w: 683, h: 1024, face: [167, 80, 350], cut: true, edge: 'B' },
  koko_cutin: { src: 'koko_cutin.webp', w: 683, h: 1024, face: [155, 67, 350], cut: true, edge: 'B' },
  koko_sad: { src: 'koko_sad.webp', w: 683, h: 1024, face: [144, 113, 350], cut: true, edge: 'TRB' },
  koko_surprise: { src: 'koko_surprise.webp', w: 683, h: 1024, face: [155, 93, 350], cut: true, edge: 'B' },
  koko_think: { src: 'koko_think.webp', w: 683, h: 1024, face: [177, 80, 350], cut: true, edge: 'RB' },
  mio: { src: 'mio.webp', w: 925, h: 1024, face: [282, 100, 330], cut: true, edge: 'B' },
  mio_good: { src: 'mio_good.webp', w: 911, h: 1024, face: [208, 122, 327], cut: true, edge: 'B' },
  mio_sad: { src: 'mio_sad.webp', w: 933, h: 1024, face: [254, 116, 331], cut: true, edge: 'TB' },
  mio_think: { src: 'mio_think.webp', w: 934, h: 1024, face: [270, 108, 331], cut: true, edge: 'B' },
  mio_smug: { src: 'mio_smug.webp', w: 866, h: 1024, face: [216, 89, 319], cut: true, edge: 'TB' },
  mio_surprise: { src: 'mio_surprise.webp', w: 772, h: 1024, face: [201, 83, 319], cut: true, edge: 'B' },
  mio_close: { src: 'mio_close.webp', w: 640, h: 640, face: [127, 41, 408], cut: true, edge: 'LRTB' },
};
// 表情の絵がないときに代わりに使う表情（それもなければ元の絵）
const MOOD_ALT = { riichi: 'good', cutin: 'good', smug: 'good', surprise: 'think' };

// 立ち絵の SVG（文字列）。face＝顔のところだけ
function charaSvg(rel, face, mood) { return charaSvgOf(CHARS[rel], face, mood); }
// 立ち絵の SVG（キャラの定義から。解説役にも使う）
// mood：表情差分（ART_IMG に「id_mood」があればそれを使う。なければ元の絵）。crop＝'bust' なら上半身だけ
function charaImg(c, mood) {
  if (!c) return null;
  for (let m = mood, n = 0; m && n < 3; m = MOOD_ALT[m], n++) if (ART_IMG[c.id + '_' + m]) return ART_IMG[c.id + '_' + m];
  return ART_IMG[c.id] || null;
}
// 絵のファイル名。公開ページでは、版の印（?v=…、build_site.sh が backend.js に入れる）を付けて、差し替えた絵が古いまま出ないようにする
function artSrc(im) { return im.src + (window.SITE_VER ? '?v=' + window.SITE_VER : ''); }
// 全身の絵を枠に収めるとき：下の端は枠の下にそろえ、左右のどちらかが切れている絵は、その側の端に寄せる
function artAlign(im) {
  const e = (im && im.edge) || '';
  return (e.includes('L') && !e.includes('R') ? 'xMin' : e.includes('R') && !e.includes('L') ? 'xMax' : 'xMid') + 'YMax meet';
}
function charaSvgOf(c, face, mood, crop) {
  if (!c) return '';
  const im = charaImg(c, mood);
  if (im) {
    const [fx, fy, fs] = im.face;
    // 上半身（bust）：顔の上の少し上から、顔の一辺の1.85倍の高さ。幅は高さの0.776倍（ミオ先生の枠と同じ形）。絵の外にはみ出さないように寄せる
    const bh = Math.min(im.h, Math.round(fs * 1.85)), bw = Math.min(im.w, Math.round(bh * 0.776));
    const bx = Math.max(0, Math.min(im.w - bw, Math.round(fx + fs / 2 - bw / 2))), by = Math.max(0, Math.min(im.h - bh, Math.round(fy - fs * 0.08)));
    const vb = face ? `${fx} ${fy} ${fs} ${fs}` : crop === 'bust' ? `${bx} ${by} ${bw} ${bh}` : `0 0 ${im.w} ${im.h}`;
    const pa = face || crop === 'bust' ? 'xMidYMid slice' : artAlign(im);
    return `<svg viewBox="${vb}" preserveAspectRatio="${pa}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${c.name}"><image href="${artSrc(im)}" width="${im.w}" height="${im.h}"/></svg>`;
  }
  const vb = face ? '50 28 140 140' : '0 0 240 400';
  return `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${c.name}">${ART[c.id]}</svg>`;
}
