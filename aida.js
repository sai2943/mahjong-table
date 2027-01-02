'use strict';
// 相手の打牌などを見せ始めてから、次を見せ始めるまでの時間（ミリ秒）。五等・ザン・DUO の settle が聞く。値を替えるのは、すぐ下の NOBI・KATA・HYOU だけ
//   da＝ツモ切りの後と、ポン・カンを見せた後。te＝手出しの後。naki＝鳴いた人の、その直後の打牌の後と、リーチ宣言の後（元の演出の方が長ければ、そのまま。足し算はしない）
//   「速い」(250) と「見せない」(0) は行が無い＝前の版と同じ。自分の打牌・抜き・自分のリーチの後の早送りも、前の版と同じ
//   材料は卓に見えている事だけ（河・手出しの印・鳴き・リーチ）。手牌・待ち・計算に掛かった時間・この後の和了は使わない（間から手が読めてしまうため）
window.AIDA = (() => {
  const NOBI = 1.05;   // 「ふつう」だけに掛ける割合。1.05＝打牌0.63秒・直後0.893秒。1.1 にすると1つ前の0.66・0.935秒に戻る
  const KATA = 'otsu';   // otsu＝手出しもツモ切りも同じ間、kou＝手出しだけ長い。ここを替えるだけで切り替わる
  const HYOU = {
    otsu: { 400: { da: 600, te: 600, naki: 850 }, 700: { da: 900, te: 900, naki: 1250 } },    // 400＝ふつう（この値×NOBI）、700＝ゆっくり
    kou: { 400: { da: 600, te: 750, naki: 850 }, 700: { da: 900, te: 1100, naki: 1250 } },
  };
  for (const k in HYOU) for (const x in HYOU[k][400]) HYOU[k][400][x] = Math.round(HYOU[k][400][x] * NOBI);
  // 打ち比べ用：住所に ?ma=kou、?ma=430、?ma=600,750,850（da,te,naki）などを付けると、この窓の間だけ、その形になる。?ma=0 で戻る
  const KEY = 'tsuki.ma'; let MA = HYOU[KATA], tameshi = null, N = null;   // N＝最後に鳴いた人。その人の河が鳴いた時の枚数のままなら、次に切る牌が「直後の打牌」
  try {
    const q = new URLSearchParams(location.search).get('ma'); if (q !== null) sessionStorage.setItem(KEY, q);
    const k = sessionStorage.getItem(KEY); if (k === 'kou' || k === 'otsu') MA = HYOU[k];
    const v = (sessionStorage.getItem(KEY) || '').split(',').map(Number).filter((x) => x >= 100 && x <= 3000); if (v.length) tameshi = { da: v[0], te: v[1] || v[0], naki: v[2] || v[1] || v[0] };
  } catch (e) { /* 覚えられない所では、いつもの値 */ }
  // a＝前の場面、b＝今の場面、me＝自分の席、hayasa＝速さの設定。0＝元の間のまま
  const kata = (p) => p.melds.map((m) => m.type).join();   // 鳴きの形。1手戻して鳴く前に帰った時に、前の覚えを使わないため
  function made(a, b, me, hayasa) {
    if (!a || !a.players[0].river) return 0;
    const t = MA[hayasa] && (tameshi || MA[hayasa]) || { da: 0, te: 0, naki: 0 };
    let r = 0;
    for (let i = 0; i < 3; i++) {
      const p = a.players[i], q = b.players[i], n = q.river.length;
      if (kata(q) !== kata(p)) { N = { i, n, k: kata(q) }; r = Math.max(r, t.da); }
      else if (q.riichi && !p.riichi) r = Math.max(r, t.naki);
      else if (i !== me && n > p.river.length) r = Math.max(r, N && N.i === i && N.n === n - 1 && N.k === kata(p) ? t.naki : q.rflag[n - 1] & 1 ? t.da : t.te);
    }
    return r;
  }
  return { made, HYOU, KATA, NOBI };
})();
