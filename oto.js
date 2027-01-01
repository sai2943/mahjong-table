// 音と声：鳴き・リーチ・和了・打牌の音をその場で合成し、声は koe/ の短い音を鳴らす。卓の進み方には触らない（鳴らせなくても対局は続く）
// app.js からの入口は5つ：OTO.sa（場面の差＝打牌）、OTO.yobi（席の知らせ）、OTO.agari（カットイン）、OTO.fuyu（冬をめくった）、OTO.settei（設定の札）
// 音の決め（1.06.119）：木と牌と夜の空気。短く乾いた当たり＋ごく短い響き。大きさは、声 ＞ 鳴き・リーチ・和了 ＞ 打牌 ＞ 曲
'use strict';
const OTO = ((GAME) => {
  const noiseBuf = new WeakMap();
  const noise = (c) => {
    if (!noiseBuf.has(c)) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      let s = 12345;
      for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; }
      noiseBuf.set(c, b);
    }
    return noiseBuf.get(c);
  };
  const env = (c, o, t, a, v, d) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(o);
    return g;
  };
  // 1つの響き（f から f2 へ動かせる）
  const tone = (c, o, t, f, v, d, type = 'sine', a = 0.002, f2) => {
    const s = c.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + d * 0.6);
    s.connect(env(c, o, t, a, v, d));
    s.start(t); s.stop(t + a + d + 0.02);
  };
  const hiss = (c, o, t, f, q, v, d, a = 0.001, f2) => {
    const s = c.createBufferSource(), b = c.createBiquadFilter();
    s.buffer = noise(c); s.loop = true;
    b.type = 'bandpass'; b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    s.connect(b); b.connect(env(c, o, t, a, v, d));
    s.start(t, (t * 0.37) % 0.5); s.stop(t + a + d + 0.02);
  };
  // 牌どうしが触れる音（樹脂）と、木の台に置く音。k は強さ、p は高さ
  const hai = (c, o, t, k = 1, p = 1) => {
    hiss(c, o, t, 2500 * p, 0.9, 0.42 * k, 0.012);
    [[1330, 0.3, 0.032], [2170, 0.17, 0.022], [3240, 0.06, 0.012]].forEach(([f, v, d]) => tone(c, o, t, f * p, v * k, d));
  };
  const ki = (c, o, t, k = 1, p = 1, d = 1) => {
    hiss(c, o, t, 1250 * p, 0.8, 0.4 * k, 0.014);
    [[395, 0.5, 0.075], [840, 0.36, 0.05], [1510, 0.13, 0.026]].forEach(([f, v, e]) => tone(c, o, t, f * p, v * k, e * d));
  };
  const oku = (c, o, t, k = 1, p = 1, d = 1) => { hai(c, o, t, 0.7 * k, p); ki(c, o, t + 0.004, k, p, d); };   // 牌を木の台に置く
  // 真鍮の小さな一打
  const kane = (c, o, t, f, v, d, a = 0.003) => [[1, 1, 1], [2.01, 0.3, 0.6], [2.76, 0.16, 0.35]].forEach(([m, k, e]) => tone(c, o, t, f * m, v * k, d * e, 'sine', a));
  const sengen = (c, o, t) => { oku(c, o, t, 1.35, 0.82, 2); hai(c, o, t + 0.006, 0.5, 0.9); };   // リーチの宣言牌を置く

  let nan = 0;   // 打牌の3種を順に使う（乱数は使わない）
  const S = {
    dahai: (c, o, t) => { const [p, k] = [[1, 1], [0.95, 0.92], [1.05, 0.96]][nan++ % 3]; hai(c, o, t, 0.62 * k, p); ki(c, o, t + 0.024, 0.8 * k, p); },   // コトッ
    riichi: (c, o, t) => { sengen(c, o, t); kane(c, o, t + 0.03, 784, 0.24, 0.55); ki(c, o, t + 0.24, 0.75, 1.75, 0.8); ki(c, o, t + 0.31, 0.3, 1.9, 0.6); },   // 宣言牌、鐘、点棒
    ron: (c, o, t) => { oku(c, o, t, 1.2, 0.75, 1.8); kane(c, o, t + 0.01, 392, 0.24, 0.6); kane(c, o, t + 0.01, 587, 0.24, 0.6); },
    tsumo: (c, o, t) => { ki(c, o, t, 0.8, 0.85, 1.6); kane(c, o, t + 0.01, 523, 0.24, 0.65, 0.014); kane(c, o, t + 0.07, 659, 0.24, 0.6, 0.014); },
    agarare: (c, o, t) => { ki(c, o, t, 0.5, 0.72, 1.6); kane(c, o, t + 0.01, 440, 0.14, 0.5, 0.014); },   // 相手のアガリ。自分の時より控えめに
    mekuru: (c, o, t) => { hiss(c, o, t, 1500, 0.7, 0.16, 0.07, 0.03, 2600); ki(c, o, t + 0.11, 0.7, 1.1, 0.9); },   // 冬：端を起こす擦れと、置く音
    atari: (c, o, t) => { S.mekuru(c, o, t); kane(c, o, t + 0.12, 988, 0.24, 0.8); },
  };
  // 店の響き：板張りの部屋の、0.16秒で消える反射
  const hibiki = (c) => {
    const n = Math.floor(c.sampleRate * 0.16), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), z = noise(c).getChannelData(0); let y = 0;
    for (let i = 0; i < n; i++) { y += 0.3 * (z[i] - y); d[i] = i < c.sampleRate * 0.006 ? 0 : y * Math.exp(-6 * i / n); }
    const v = c.createConvolver(); v.buffer = b; return v;
  };
  // 代わりの曲：ゆっくりした4つの和音。曲の音声（koe/kyoku.mp3）を読めなかった時だけ、その場で合成する
  const WA = [[220, 262, 330, 392], [175, 220, 262, 330], [147, 220, 262, 349], [165, 208, 294, 392]], HAKU = 60 / 76;
  function haku(c, o, t, n) {   // n 拍めの分を置く
    const w = WA[Math.floor(n / 4) % 4];
    if (n % 4 === 0) w.forEach((f, i) => tone(c, o, t + i * 0.03, f, 0.075, HAKU * 4.2, 'sine', 0.25));
    if (n % 4 === 2 || n % 8 === 5) tone(c, o, t + (n % 8 === 5 ? HAKU / 2 : 0), w[1 + (n * 7) % 3] * 2, 0.05, 1.3, 'triangle', 0.006);
  }

  // ---- ここから下が、アプリとのつなぎ。音を差し替える時は、上の S・曲、koe/ の中身、次の3つの表だけを直す ----
  // 声：人物ごとに、ある語だけ書く。無い語・無い人は効果音だけ（レイは仮の声）
  const KOE = { rei: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'], koko: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'] };
  // 場の案内（annai.js）：〜だよ は、ココが同卓している時。ココがいなくてツバメがいる時は、ツバメ。mise_ は、どちらもいない時に店の奥から掛けるコール（小さめで少しこもった声。響きは付けない）。ザンと DUO だけが読む。ここに名前が無い間は、光だけで知らせる
  const BA_KOE = ['koko_nannyu', 'koko_orasu', 'tsubame_nannyu', 'tsubame_orasu', 'koko_mise_nannyu', 'koko_mise_orasu'];
  // 効果音の音声（koe/se_*.mp3）。打牌は6つから、直前と違う物を選ぶ。ここに無い物（冬）は、上の S で合成する
  const NAMA = { dahai: ['se_dahai1', 'se_dahai2', 'se_dahai3', 'se_dahai4', 'se_dahai5', 'se_dahai6'], riichi: ['se_riichi'], ron: ['se_ron'], tsumo: ['se_tsumo'], agarare: ['se_agarare'], yose: ['se_yose'] };
  // 鳴き：牌がまとまって寄る音。打牌の「置く当たり」と区別がつくよう、当たりを並べず、短くこすれ続ける音にする。買った音なら、鳴きの録音の、牌を寄せる所だけを使う
  // k＝大きさ、p＝高さ、kara・naga＝使う所の頭と長さ（秒）、iri・de＝大きくなる・消える秒、ue＝これより高い音を抑える（Hz）
  const YOSE = {
    pon: { k: .32, p: 1, kara: 0, naga: .2, iri: .006, de: .12, ue: 2800 },
    kan: { k: .32, p: .82, kara: 0, naga: .24, iri: .006, de: .14, ue: 2600 },
  };
  // 抜きと、加槓で足す1枚：牌を1枚、横へそっと置く「コトッ」。打牌の当たりを軽く2つ、ごく近くに置く（こすれる音は使わない。こすれだけでは、ただのノイズに聞こえた）
  // k＝置く当たりの大きさ、p＝その高さ、saki＝先に触れる小さい当たりの大きさ、sakiP＝その高さ、ma＝2つの間の秒、maru＝1.8kHz から上を下げる量（dB）
  const NUKI = { k: .56, p: .94, saki: .27, sakiP: 1.04, ma: .046, maru: -4 };
  // アガった後の画面（yamaba.js）：サイコロが転がる・止まる、ゾロ目の余韻、合計、チップが重なる音。se_ten は、ザンと DUO（yamaba_zan.js）の点棒が着く音。どれも録音の素材で、読めない時は、止まる音だけ冬の音を借り、ほかは鳴らさない
  // 数は大きさ。aite＝相手のアガリの時に掛ける
  const AGARI = { se_koro: 1.3, se_tomaru: .75, se_zoro: .8, se_goukei: 1, se_chip1: .6, se_chip2: .6, se_chip3: .4, se_ten1: 1.1, se_ten2: .65 }, aite = .5;
  const YOSE_KARA = .112;   // 買った音の se_pon の中で、寄せる所が始まる秒
  // オープン：打牌と同じ音を、画面で表にした牌の数だけ並べる。k＝打牌に対する大きさ、hajime＝宣言牌から1枚目までの秒、maru＝1.8kHz から上を下げる量（dB）
  const OPEN = { k: 1.3, hajime: .28, maru: -2 };
  const MAE_NA = ['se_pon', 'se_kan', 'se_kita', 'se_open'];   // 1.06.189 までの名前。買った音のファイルに入っていても受け取る（使うのは se_pon だけ）
  const GO = { 'ポン': 'pon', 'カン': 'kan', '北': 'kita', 'リーチ': 'riichi', 'オープンリーチ': 'open', 'ロン': 'ron', 'ツモ': 'tsumo' };
  const NE = window.ZAN_SITE || '';   // ザンのページは、1つ上の oto.js と koe/ を一緒に使う
  if (NE) { KOE.rei.push('hana'); KOE.koko.push('hana'); for (const h of ['tsubame', 'toru', 'aoi', 'go']) KOE[h] = KOE.koko.slice(); }   // ツバメ・透・あおい・剛と、華牌を抜いた時の「ハナ」は、ザンと DUO のページだけが読む（1.06.479、あおい・剛は 1.06.519）
  const AGA = { rei: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'], koko: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'], tsubame: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'], toru: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'], aoi: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'], go: ['haneman', 'baiman', 'sanbaiman', 'yakuman', 'kazoe', 'double', 'triple'] };   // 和了の画面で、相手の手の名前が出た時の一言（1.06.535）。人ごとに、ある語だけ書く。ザンと DUO だけが読む
  if (NE) for (const h in AGA) if (KOE[h]) KOE[h].push(...AGA[h]);   // 「ロン」などの声がまだ無い人（1.06.519 の前のあおいと剛）は、ここでも言わない
  // 祝儀がある時は「倍満の」＋「1枚」。「の」までで1つの音なので、間が空くのは「の」の後だけ。10枚まで。多いので、いま座っている2人の分だけを読む
  // 満貫までは名前の代わりに点で「8000の」＋「1枚」。本場があれば間に「1本場」。点は本場を足す前。TEN＝録ってある点（ザンと DUO で出る全部）
  const MAI = { no: NE ? AGA : {}, saidai: 10, hon: 5, ma: .07 }, TEN = ['1000o', '2000o', '3000o', '6000o', '1000_3000', '3000_5000', '2000', '3000', '4000', '6000', '8000', '12000'];
  function maiYomu() {
    if (!c || !v.koe || typeof CHARS === 'undefined') return;
    for (const r of [1, 2]) { const h = (CHARS[r] || {}).id, L = KOE[h] && MAI.no[h]; if (L) yomuL([...L.map((w) => `${h}_${w}_no`), ...Array.from({ length: MAI.saidai }, (_, i) => `${h}_mai${i + 1}`), ...TEN.flatMap((x) => [`${h}_ten${x}`, `${h}_ten${x}_e`]), ...Array.from({ length: MAI.hon * 2 }, (_, i) => `${h}_honba${1 + (i >> 1)}${i % 2 ? '_e' : ''}`)]); }
  }
  const KEY = 'tsuki.oto.v1', MAE = 'rocket5_oto';   // MAE は 1.06.113 の名前（読むだけ）。ザンのページは tsuki. の名前だけ書ける。中身は {se, koe, kyoku}：0〜3（0＝切）で、別々に選べる
  const KO = ['se', 'koe', 'kyoku'], v = { se: 2, koe: 2, kyoku: 2 };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(MAE) || 'null'); if (o) KO.forEach((k) => { if ([0, 1, 2, 3].includes(o[k])) v[k] = o[k]; });
    // 前の版の設定：1.06.117 までは曲の音量が ba。1.06.119 は曲が初めから切で、選んだ切と区別できないので、全部切の人のほかは標準にする
    if (o && !o.han) { if (!('kyoku' in o)) v.kyoku = [0, 1, 2, 3].includes(o.ba) ? o.ba : 2; else if (!v.kyoku && (v.se || v.koe || o.ba)) v.kyoku = 2; }
  } catch (e) { /* 読めない時は標準 */ }
  const RYO = [0, .3, .75, 1.1], KRYO = [0, .14, .3, .6];
  let c = null, kuchi, seG, koG, kyG, hiku, yoG, ima = null, mae = null, owari = 0, saigo = {}, tick = 0, next = 0, ban = 0;
  const buf = {}; const dame = {};   // dame＝音ごとの、読めなかった回数。5秒・10秒・20秒…と空けて（長くて1分）、12回まで取り直す
  let tojiMade = 0;   // 音の口を起こし直した後、効果音を閉じておく時刻（okosu）。その前に音量を替えたら、前の音量で開く予約を消して、選んだ大きさで開く
  const vol = () => { if (!c) return; const t = Math.max(c.currentTime, tojiMade); [seG, yoG].forEach(({ gain: a }) => { a.cancelScheduledValues(t); a.setTargetAtTime(RYO[v.se], t, .02); }); koG.gain.setTargetAtTime(RYO[v.koe] * 1.2, c.currentTime, .02); kyG.gain.setTargetAtTime(KRYO[v.kyoku], c.currentTime, .15); };
  const zenbuKiri = () => KO.every((k) => !v[k]);
  // 出口：大きい所をならし、最後に山を丸める。何が重なっても 0.97 を超えない（圧縮器だけでは、音の頭が間に合わずに割れていた）
  function deguchi(c) {
    const k = c.createDynamicsCompressor(), g = c.createGain(), w = c.createWaveShaper(), n = 4096, HABA = 3, x = new Float32Array(n + 1);
    k.threshold.value = -10; k.ratio.value = 6; g.gain.value = .85 / HABA;
    for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1) * HABA, b = Math.abs(a); x[i] = Math.sign(a) * (b < .7 ? b : .7 + .27 * Math.tanh((b - .7) / .27)); }
    w.curve = x; kuchi = c.createGain(); k.connect(g).connect(w).connect(kuchi).connect(c.destination); return k;
  }
  // 音の口を休ませる・起こす。鳴っている途中で急に止めると、波の途中で切れて電子音のようなノイズになるので、先に出口を閉じてから止める
  // 閉じる予約は音の側の時計に入れるので、この後アプリの処理がすぐ止められても、音は小さくなって終わる
  const SHIME = .045;   // 閉じ切るまでの秒
  let yasumi = 0;   // 0＝開いている。止める予約の番号、止めた後は -1
  function yasumu() {
    if (!c || yasumi) return;
    const n = c.currentTime, a = kuchi.gain; a.cancelScheduledValues(n); a.setTargetAtTime(0, n, .008); a.setValueAtTime(0, n + SHIME);
    yasumi = setTimeout(() => { yasumi = -1; const p = c.suspend(); if (p) p.catch(() => {}); }, SHIME * 1000 + 40);
  }
  function okiru() {
    if (!c) return;
    const tometa = yasumi === -1;   // 止める頼みがまだ済んでいない間は、state が running のままなので、必ず起こし直す
    if (yasumi) { const n = c.currentTime, a = kuchi.gain; clearTimeout(yasumi); yasumi = 0; a.cancelScheduledValues(n); a.setTargetAtTime(1, n, .03); }
    if (tometa || c.state !== 'running') { const p = c.resume(); if (p) p.catch(() => {}); }
    miharu();
  }
  // iPhone は、「動作中」と出たまま音の時計だけが止まる事がある（WebKit 263627・276687）。起こす時に時計を控え、TOMARI ミリ秒たっても同じなら、もう1度だけ間を置いて見て、止めて起こし直す
  const TOMARI = 500, NAOSU = .5;   // NAOSU＝直した後、効果音だけを閉じておく秒。止まっていた間にたまった打牌などが、一度に鳴らないように。声は1つずつしか置かないので、閉じない
  let mihari = 0;
  function miharu() {
    if (mihari) return;
    const t = c.currentTime, onaji = () => c && !yasumi && c.state === 'running' && document.visibilityState !== 'hidden' && c.currentTime === t;
    mihari = setTimeout(() => {
      if (!onaji()) { mihari = 0; return; }
      mihari = setTimeout(() => { if (onaji()) okosu(); else mihari = 0; }, 150);
    }, TOMARI);
  }
  function okosu() {
    const n = c.currentTime; let sumi = false; tojiMade = n + NAOSU;
    [seG, yoG].forEach(({ gain: a }) => { a.cancelScheduledValues(n); a.setValueAtTime(0, n); a.setTargetAtTime(RYO[v.se], tojiMade, .03); });
    const oki = () => { if (sumi) return; sumi = true; mihari = 0; if (yasumi || document.visibilityState === 'hidden') return; const p = c.resume(); if (p) p.catch(() => {}); };   // 画面が隠れた時は、戻った時の okiru に任せる
    setTimeout(oki, 400);   // 止める頼みの返事が来ない時も起こす
    const p = c.suspend(); if (p) p.then(oki, oki);
  }
  // iPhone は、指で触るまで音を出せない。触った時に開き、電話や画面の切り替えで止まった後も、次に触った時に起こす
  function hiraku() {
    if (!tick) basho = doko();   // 曲が始まる前（切の間も）は、押した時の場所を覚える。最初に押したのがロビーの「設定」でも、ロビーの曲から始めるため
    if (zenbuKiri()) { yasumu(); return; }   // 全部切なら音の口も休ませる
    try {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';   // ほかの音楽を止めない。マナーモードでは鳴らない
        c = new A({ latencyHint: 'interactive' });
        const k = deguchi(c);
        [seG, koG, kyG, yoG, hiku] = KO.concat('', '').map(() => c.createGain()); [seG, koG, kyG, yoG].forEach((g) => { g.gain.value = 0; });
        seG.connect(k); koG.connect(k); kyG.connect(hiku); hiku.connect(k); yoG.connect(hibiki(c)).connect(k); vol();   // yoG＝店の響きへ送る口。打牌は送らない（響きの雑音が、短い音の後ろに「スー」と付く）
        yomu(); kauToku();
      }
      okiru();
      baKae();
    } catch (e) { c = null; }
  }
  // 曲：ロビーと卓で1つずつ。同時には鳴らさず、替わる時は前の曲を消してから次を始める。音声を1周ごとに重ねて置き、つなぎ目を作らない。卓の曲は、声と効果音を読み終えてから読むので、対局は待たせない
  const taku = () => { const l = document.getElementById('lobby'); return !(l && l.classList.contains('on')) && !!GAME(); };
  // 曲の表：f＝koe/ の音声、mawari＝1周の秒、k＝大きさをそろえる倍率
  const KYOKU = { taku: { f: 'kyoku', mawari: 50.66, k: .22 }, robi: { f: 'kyoku_robi', mawari: 45.01, k: .18 } }, KESU = .7;   // KESU＝前の曲を消し切るまでの秒
  let kyoku = null, basho = null;   // kyoku＝今の1周 { g, L：鳴らしている音 }。basho＝今の場所（KYOKU の名前、曲の無い場所は null）
  // 今の場所。成績・設定・習う・プロフィールは、開く前の場所の曲を続ける
  function doko() {
    const on = (id) => { const l = document.getElementById(id); return !!l && l.classList.contains('on'); };
    if (on('lobby')) return 'robi';
    if (basho && ['menu', 'mio', 'prof'].some(on)) return basho;
    return GAME() ? 'taku' : null;
  }
  function kyokuTome() {
    if (!kyoku) return;
    const { g, L } = kyoku, n = c.currentTime; kyoku = null;
    g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, .12); L.forEach((s) => { try { s.stop(n + KESU); } catch (e) { /* 終わっていた */ } }); setTimeout(() => g.disconnect(), 1500);
  }
  function kyokuOku(b, t, v) {
    if (!kyoku) { const g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.setTargetAtTime(v, t, .25); g.connect(kyG); kyoku = { g, L: [] }; }
    const s = c.createBufferSource(), k = kyoku; s.buffer = b; s.connect(k.g); s.onended = () => { k.L = k.L.filter((x) => x !== s); s.disconnect(); }; s.start(t); k.L.push(s);
  }
  function baKae() {
    if (!c) return;
    if (!v.kyoku) { clearInterval(tick); tick = 0; kyokuTome(); return; }
    if (tick) return;
    next = 0; ban = 0;
    tick = setInterval(() => {
      if (!dete()) return;
      const n = c.currentTime, d = doko();
      if (d !== basho) { if (kyoku || ban) next = n + KESU + .1; ban = 0; kyokuTome(); basho = d; }   // 前の曲が消えてから、次を始める
      if (!d) return;
      const K = KYOKU[d], b = buf[K.f], yomeru = b && b.duration, kari = d === 'taku' && kyDame;   // kari＝卓の曲を読めない時の、合成の曲
      if (!yomeru && !kari) { kyokuYomu(d); return; }   // 読めるまでは鳴らさない
      if (next < n) next = n + .05;
      try {
        if (yomeru) { if (next < n + .35) { kyokuOku(b, next, K.k); next += K.mawari; } } else while (next < n + .35) { haku(c, kyG, next, ban++); next += HAKU; }
      } catch (e) { next = n + 1; }
    }, 90);
  }
  // 曲を読む。卓の曲は、先に声と効果音を読み終える（10秒待っても終わらなければ読む）。失敗したら、卓はその回だけ合成の曲で代わりにし、ロビーは鳴らさずに20秒後に取り直す
  let kyDame = false, kyKara = 0;
  function kyokuYomu(d) {
    const { f } = KYOKU[d];
    if (buf[f]) return;
    if (d === 'taku') {
      if (!kyKara) kyKara = Date.now();
      if (Date.now() - kyKara < 10000 && Object.values(buf).some((b) => b === 1)) return;
    }
    buf[f] = 1; toru(f).catch(() => { if (d === 'taku') kyDame = true; else setTimeout(() => { delete buf[f]; }, 20000); });
  }
  const toru = (f) => fetch(NE + 'koe/' + f + '.mp3?v=' + (window.SITE_VER || '')).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((a) => new Promise((y, n) => { const q = c.decodeAudioData(a, y, n); if (q && q.catch) q.catch(() => {}); })).then((b) => { buf[f] = b; });
  // 声や宣言の間だけ、曲を引いて、ゆっくり戻す
  function hiite(t, end, k) { const g = hiku.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, end, .5); }
  function yomu() {
    if (!c) return;
    yomuL([...(v.se ? Object.values(NAMA).flat().concat(Object.keys(AGARI)) : []), ...(v.koe ? Object.keys(KOE).flatMap((h) => KOE[h].map((w) => h + '_' + w)).concat(NE ? BA_KOE : []) : [])]); maiYomu();
  }
  function yomuL(L) {
    for (const f of L) {
      if (buf[f]) continue;
      buf[f] = 1;
      toru(f).catch(() => { const n = dame[f] = (dame[f] || 0) + 1; if (n < 12) setTimeout(() => { delete buf[f]; }, Math.min(60, 2.5 * 2 ** n) * 1000); });
    }
  }
  // 買った音：設定で選んだファイル（JSON：{tsukimachi_oto:1, sum, F:{se_dahai1: base64 の mp3 …}}）を、この端末の IndexedDB に置き、効果音の代わりに鳴らす。無い時・読めない時・消えた時は kb が空のままなので、いつもの音（buf）で続く。
  // 端末の中身は {on, F, who}。on が false なら、置いたまま使わない。who は、保存した先（本人だけが読める行 oto/taba）にも同じ物がある人の番号。端末だけの物は null。
  // 保存した先へ書くのは、ログイン中に本人が選んだ時だけ。ほかの端末は、束が無い時だけ取る（kauToru）。決まり：
  // ・誰の所へ書く・消すかは、押した時に決める。途中でログインが替わったら、そこでやめる。
  // ・書く・消すは「見た時の版のまま」の時だけ通す（setIf・deleteIf）。時間切れの後に遅れて届いた古い書き込みは、版が違うので何も変えない。
  // ・消す前に印 KESHI（人の番号ごと。誰のか分からない時は ''）を付け、保存した先から消えたと確かめてから外す。印がある間は、勝手に取り直さず、「消す」を出し続ける。
  // ・端末の中身を替える時は、今入っている物を読んで、同じ取引の中で書く（別のタブで入れた物を、古い物で上書きしない）。
  const KNA = Object.values(NAMA).flat().concat(MAE_NA), kb = {}, KOGAKI = 4e6;
  const KESHI = 'tsuki.oto.keshi';
  const shirushi = () => { try { const o = JSON.parse(localStorage.getItem(KESHI)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const shirusu = (u, x) => { try { const o = shirushi(); if (x) o[u] = 1; else delete o[u]; if (Object.keys(o).length) localStorage.setItem(KESHI, JSON.stringify(o)); else localStorage.removeItem(KESHI); } catch (e) { /* 印が残せない端末 */ } };
  let kau = null, kmsg = '', kban = 0, kzumi = null, kesuTojiru = null;
  let dare, uke = 0, isogi = 0, retsu = Promise.resolve();   // dare＝今ログインしている人（まだ分からない時は undefined）。uke＝受け取りの番号。本人が何かすると進み、途中の受け取りは捨てる
  const kdb = (mode, f) => new Promise((y, n) => {
    let sugi = false; setTimeout(() => { sugi = true; n('jikan'); }, 5000);   // 返事が来ないまま止まる端末があるので、待ち続けない
    const q = indexedDB.open('tsuki.oto', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('taba');
    q.onerror = q.onblocked = () => n('db');
    q.onsuccess = () => { const d = q.result; if (sugi) { d.close(); return; } try { const t = d.transaction('taba', mode), e = f(t.objectStore('taba')); t.oncomplete = () => { d.close(); y(e.result); }; t.onerror = t.onabort = () => { d.close(); n('db'); }; } catch (e) { d.close(); n(e); } };
  });
  const tadashii = (o) => !!(o && o.F && typeof o.F === 'object' && Object.keys(o.F).length && Object.entries(o.F).every(([f, a]) => KNA.includes(f) && a instanceof ArrayBuffer));
  const yomuTaba = () => kdb('readonly', (s) => s.get('ima'));
  // 端末の中身を、今の中身から決めて替える。f の返し：undefined＝そのまま、null＝消す、ほか＝置く。{mae, ato} を返す
  const kaeTaba = (f) => kdb('readwrite', (s) => {
    const z = {}, q = s.get('ima');
    q.onsuccess = () => { try { z.mae = q.result; z.ato = f(z.mae); if (z.ato === null) s.delete('ima'); else if (z.ato !== undefined) s.put(z.ato, 'ima'); } catch (e) { s.transaction.abort(); } };
    return { get result() { return z; } };
  });
  const toku = (x, a) => new Promise((y, n) => { const q = x.decodeAudioData(a.slice(0), y, n); if (q && q.catch) q.catch(n); });
  function kaeru(o) { kau = o; kban++; kzumi = null; Object.keys(kb).forEach((f) => delete kb[f]); kauToku(); }
  function kauToku() {   // 音の口が開いてから、鳴らせる形にする
    if (!c || !kau || !kau.on || kzumi === c) return;
    const n = kban; kzumi = c;
    Object.entries(kau.F).forEach(([f, a]) => toku(c, a).then((b) => { if (n === kban) kb[f] = b; }).catch(() => { /* この音だけ、いつもの音 */ }));
  }
  // 本人の保存先。ログインしていない時は null、つながらない時は投げる。待ち続けない
  const matsu = (p, ms) => Promise.race([p, new Promise((y, n) => setTimeout(() => n('jikan'), ms))]);
  async function kumo() { const m = window.mjBackend; if (!m || !m.configured()) return null; const d = await matsu(m.connect(), 12000); dare = d ? d.owner : null; return d; }
  // 誰が押したかは、押した時に端末の控え（kioku）から取る。つなぐのは要る時だけで、その時に違う人なら使わない。null＝ログインしていない、undefined＝控えを読めない
  const oshita = () => { const m = window.mjBackend; return m && m.configured() ? m.kioku() : null; };
  async function hirake(u) {   // 押した人の保存先。{d}、だめな時は {e}（つながらない）か {kawari}（ログインが替わった）
    if (u !== oshita()) return { kawari: 1 };
    if (u === null) { dare = null; return {}; }
    try { const d = await kumo(); return u === undefined || (d && d.owner === u) ? { d } : { kawari: 1 }; } catch (e) { return { e: 1 }; }
  }
  const onaji = async (d) => { const x = await kumo(); return !!x && x.owner === d.owner; };
  const TABA = 'oto/taba';
  async function kumoOku(d, o) {   // 先に小さい空の行を作り、見た版の時だけ中身へ替える（中身を持った行を、新しく作る形では送らない）
    const q = d.doc(TABA), body = { tsukimachi_oto: 1, sum: o.sum, jun: Object.keys(o.F), F: o.F };   // jun＝sum を足す順。保存した先は、F の中の順を替えて返す
    for (let i = 0; i < 3; i++) {
      let v = await matsu(q.ver(), 12000);
      if (!v) { await matsu(q.create({ tsukimachi_oto: 0 }), 12000); v = await matsu(q.ver(), 12000); }
      if (v && await matsu(q.setIf(body, v), 20000)) return;
    }
    throw 0;
  }
  async function kumoKesu(d) {
    const q = d.doc(TABA);
    for (let i = 0; i < 3; i++) { const v = await matsu(q.ver(), 12000); if (!v) return; await matsu(q.deleteIf(v), 20000); }
    if (await matsu(q.ver(), 12000)) throw 0;
  }
  async function yomitoku(o) {   // 束を確かめて、音の中身だけにする。だめなら投げる。1つごとに手を空け、対局の画面を止めない
    const Q = window.OfflineAudioContext || window.webkitOfflineAudioContext, F = {};
    if (!o || o.tsukimachi_oto !== 1) throw 0;
    const N = Object.keys(o.F), L = Array.isArray(o.jun) ? o.jun : N;
    if (!L.length || L.length !== N.length || new Set(L).size !== L.length || L.some((f) => !KNA.includes(f) || typeof o.F[f] !== 'string') || L.reduce((n, f) => n + o.F[f].length, 0) > KOGAKI) throw 0;
    let h = 0; const x = new Q(1, 1, 44100), te = () => new Promise((y) => setTimeout(y, 0));
    for (const f of L) {
      const t = atob(o.F[f]), n = t.length, u = new Uint8Array(n);
      for (let i = 0; i < n; i++) { u[i] = t.charCodeAt(i); h = (h * 31 + u[i]) >>> 0; }
      F[f] = u.buffer; await te();
    }
    if (h !== o.sum) throw 0;
    for (const f in F) { if (!((await toku(x, F[f])).duration < 4)) throw 0; await te(); }   // 全部を鳴らせると分かってから入れる
    return F;
  }
  const nagaku = () => { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* 頼めなくても使える */ } };   // 空きが減った時に消されにくくする
  async function kauIreru(file, u) {
    let o, F;
    try {
      if (file.size > KOGAKI) throw 0;
      o = JSON.parse(await file.text()); F = await yomitoku(o);
    } catch (e) { return 'このファイルは音の束ではないか、壊れています。音は前のままです'; }
    let ok = true; const t0 = { on: true, F, who: null };
    try { await kaeTaba(() => t0); ok = tadashii(await yomuTaba()); } catch (e) { ok = false; }
    kaeru({ ...t0, karui: !ok }); if (ok) nagaku();   // karui＝この画面の間だけの物
    const t = ok ? '入れました' : '鳴らせますが、この端末に残せませんでした。次に開くと、入れる前の音に戻ります';
    const { d, e, kawari } = await hirake(u); let k = e ? 2 : kawari ? 3 : 0;
    if (d) try {
      if (!await onaji(d)) k = 3;
      else { await kumoOku(d, o); k = await onaji(d) ? 1 : 3; }
    } catch (x) { k = 2; }
    if (k === 1) {
      shirusu(d.owner, 0); shirusu('', 0); kau.who = d.owner;
      if (ok) try { await kaeTaba((m) => (tadashii(m) && m.who === null && Object.keys(m.F).length === Object.keys(F).length && Object.keys(F).every((f) => m.F[f] && m.F[f].byteLength === F[f].byteLength) ? { ...m, who: d.owner } : undefined)); } catch (x) { /* 端末だけの物として扱う */ }
    }
    return t + ['。この端末だけです。ログインしてから「入れ直す」と、ほかの端末でも鳴ります', '。あなたのログインの中にも保存したので、ほかの端末でも自動で鳴ります', '。ログインの中には保存できませんでした。つながる所で「入れ直す」と保存します', '。途中でログインが替わったので、ログインの中への保存はやめました。保存する時は「入れ直す」を押してください'][k];
  }
  // ほかの端末で入れた束を取る：この端末に無いか、別の人の保存先から来た物の時だけ。端末を読めない時、消した印がある時は取らない。失敗は黙って、今の音のまま
  async function kauToru() {
    const me = ++uke, aru = (o, u) => tadashii(o) && (!o.who || o.who === u), tomeru = (u) => { const s = shirushi(); return s[''] || s[u]; };
    try {
      const o = await yomuTaba();
      if (me !== uke) return;
      if (!kau && tadashii(o)) kaeru({ ...o, on: o.on !== false });
      const d = await kumo(); if (me !== uke) return;
      settei();
      if (!d || aru(o, d.owner) || tomeru(d.owner)) return;
      const r = await matsu(d.doc(TABA).get(), 20000); if (me !== uke || !r.exists) return;
      const F = await yomitoku(r.data()), onaz = await onaji(d);
      if (me !== uke || !onaz || tomeru(d.owner)) return;
      const n = { on: true, F, who: d.owner }; let z = null;
      try { z = await kaeTaba((m) => (me !== uke || aru(m, d.owner) || tomeru(d.owner) ? undefined : n)); } catch (e) { /* 残せなくても、この画面の間は鳴らす */ }
      if (me !== uke) return;
      if (!z) kaeru({ ...n, karui: true }); else if (z.ato) { kaeru(n); nagaku(); } else if (tadashii(z.mae)) kaeru({ ...z.mae, on: z.mae.on !== false });
      kmsg = ''; settei();
    } catch (e) { /* 今の音のまま */ }
  }
  async function kauKesu(u) {   // この端末と、保存した先の両方から消す。u＝「消す」を押した時の人
    const { d, e, kawari } = await hirake(u);
    if (kawari) return 'ログインが替わったので、消すのをやめました。もう一度「消す」を押してください';
    const w = d ? d.owner : u || (kau && kau.who) || '';
    let a = true, b = e ? 2 : 0; shirusu(w, 1);
    try { await kaeTaba(() => null); kaeru(null); } catch (x) { a = false; }
    if (d) try { await kumoKesu(d); if (!await onaji(d)) throw 0; b = 1; shirusu(w, 0); shirusu('', 0); } catch (x) { b = 2; }
    return (a ? 'この端末から消しました' : 'この端末から消せませんでした。もう一度「消す」を押してください') + ['。ログインの中にも保存していた時は、ログインしてから、もう一度「消す」を押してください', '。ログインの中からも消しました。ほかの端末に入った分は、その端末で消してください', '。ログインの中の分は消せませんでした。つながる所で、もう一度「消す」を押してください'][b];
  }
  async function kauKirikae(on) {   // 外す・戻す
    const kari = () => { if (kau) kaeru({ ...kau, on }); };
    if (kau && kau.karui) { kari(); return ''; }
    try {
      const z = await kaeTaba((m) => (tadashii(m) ? { ...m, on } : undefined));
      if (!z.ato) { kaeru(null); return 'この端末の音は、別の画面で消されていました。いつもの音で鳴らします'; }
      kaeru(z.ato); return '';
    } catch (e) { kari(); return '切り替えを、この端末に残せませんでした。次に開くと、前の設定に戻ります'; }
  }
  // 本人の操作は1つずつ。前の物が終わるまで、次は待つ（ボタンも押せない）
  function yaru(m, f) { isogi++; uke++; kmsg = m; settei(); retsu = retsu.then(f).catch(() => 'うまくいきませんでした。もう一度押してください').then((x) => { isogi--; if (!isogi) kmsg = x; settei(); }); return retsu; }
  try { const n = uke; yomuTaba().then((o) => { if (n === uke && !kau && tadashii(o)) { kaeru({ ...o, on: o.on !== false }); settei(); } }).catch(() => { /* いつもの音 */ }).then(() => { if (!NE) setTimeout(() => { if (n === uke) kauToru(); }, 3000); }); } catch (e) { /* いつもの音 */ }
  const ksel = document.createElement('input'); ksel.type = 'file'; ksel.hidden = true; ksel.id = 'otofile';
  ksel.addEventListener('change', () => { const f = ksel.files[0], h = oshita(); if (!f) return; yaru('読んでいます…', () => kauIreru(f, h)).then(() => { ksel.value = ''; setTimeout(() => se('dahai', 0), 300); }); });

  let mdahai = 0;   // 直前の打牌の番号。高さは±25セント、大きさは±1.5dB だけ揺らす（音だけの乱数で、対局の乱数には触らない）
  const erabu = (k, L) => { if (k !== 'dahai') return 0; mdahai = (mdahai + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length; return mdahai; };
  const yure = (h) => (Math.random() * 2 - 1) * h;
  const dete = () => c && c.state === 'running' && document.visibilityState !== 'hidden';
  const pan = (r, yo) => { const p = r && c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = r === 1 ? .55 : -.55; p.connect(seG); if (yo) p.connect(yoG); setTimeout(() => p.disconnect(), 4000); return p; };   // 下家は右、上家は左から
  // 音の頭から、いちばん強い所までの秒。ファイルごとに違うので、並べる時にそろえる
  const yama = new WeakMap();
  function atama(b) {
    if (!yama.has(b)) { const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * .04)); let m = 0; for (let i = 1; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[m])) m = i; yama.set(b, m / b.sampleRate); }
    return yama.get(b);
  }
  // 打牌の音を1つ、いちばん強い所が t に来るように置く。k は大きさ、p は高さ
  function tsubu(o, t, f, k, p) {
    const b = kb[f] || buf[f], g = c.createGain(); g.connect(o);
    if (!b || !b.duration) { g.gain.value = k * .5; oku(c, g, t, 1, p); yomu(); return; }
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = p; s.connect(g);
    if (kb[f]) g.gain.value = k;
    else {   // 生成した打牌は、いちばん強い当たりの前後に、小さい当たりが入っている。並べると枚数より多く、間も不ぞろいに聞こえるので、いちばん強い1つだけを使う
      g.gain.value = 0; g.gain.setValueAtTime(0, t - .004); g.gain.linearRampToValueAtTime(k, t - .0015); g.gain.setValueAtTime(k, t + .02); g.gain.linearRampToValueAtTime(0, t + .032);
    }
    s.start(Math.max(c.currentTime, t - atama(b) / p));
  }
  // オープンで倒した n 枚を並べる。間は0.06秒（6枚からは詰め、0.045秒より短くはしない）。同じ録音は続けて使わない
  function taosu(o, t, n) {
    const ma = n > 5 ? Math.max(.045, .3 / (n - 1)) : .06, L = NAMA.dahai, i0 = Math.floor(Math.random() * L.length), q = marume(o, OPEN.maru);
    tsubu(q, t, L[(i0 + L.length - 1) % L.length], 1.9, .86);   // 宣言牌。低めに強く置く
    for (let i = 0; i < n; i++) tsubu(q, t + OPEN.hajime + i * ma, L[(i0 + i) % L.length], OPEN.k, .96 + .02 * (i % 3));
  }
  // 高い所を maru dB 下げてから o へ
  const marume = (o, maru) => { const q = c.createBiquadFilter(); q.type = 'highshelf'; q.frequency.value = 1800; q.gain.value = maru; q.connect(o); return q; };
  function nuku(o, t) {
    const L = NAMA.dahai, i = Math.floor(Math.random() * L.length), q = marume(o, NUKI.maru);
    tsubu(q, t, L[i], NUKI.saki, NUKI.sakiP); tsubu(q, t + NUKI.ma, L[(i + 1) % L.length], NUKI.k, NUKI.p);
  }
  function yoseru(o, t, { k, p, kara, naga, iri, de, ue }) {
    const g = c.createGain(), a = g.gain, kai = kb.se_pon, b = kai || buf.se_yose;
    a.value = 0; a.setValueAtTime(0, t); a.linearRampToValueAtTime(k, t + iri); a.setValueAtTime(k, t + naga - de); a.linearRampToValueAtTime(0, t + naga); g.connect(o);
    if (!b || !b.duration) { hiss(c, g, t, 1100 * p, .9, 1.6, naga, .004); yomu(); return; }   // 読めない時は、こすれる音をその場で作る
    const s = c.createBufferSource(), q = c.createBiquadFilter(); s.buffer = b; s.playbackRate.value = p; q.type = 'lowpass'; q.frequency.value = ue; q.Q.value = -3; s.connect(q); q.connect(g);
    s.start(t, (kai ? YOSE_KARA : 0) + kara); s.stop(t + naga + .02);
  }
  // 効果音。鳴き・リーチ・和了は1つずつ：次が来たら、前の残りは消す（重ねて大きくしない）
  function se(k, r, mai) {   // mai＝さらした枚数
    if (!dete() || !v.se || !(S[k] || YOSE[k] || k === 'open' || k === 'nuki')) return;
    const n = c.currentTime;
    if (n - (saigo[k] || -9) < .06) return;   // ダブロンなど、同じ音は1回だけ
    saigo[k] = n;
    try {
      const g = c.createGain(); g.connect(pan(r, ['riichi', 'ron', 'tsumo', 'agarare', 'mekuru', 'atari'].includes(k))); setTimeout(() => g.disconnect(), 4000);
      if (k !== 'dahai') { if (mae) mae.gain.setTargetAtTime(0, n, .02); mae = g; }
      if (k === 'riichi' || k === 'open') hiite(n, n + 1.1, .12);
      if (k === 'ron' || k === 'tsumo') hiite(n, n + .9, .4);
      if (k === 'open') { taosu(g, n + .03, mai || 0); return; }
      if (k === 'nuki' || (k === 'kan' && mai === 1)) { nuku(g, n + .03); return; }
      if (YOSE[k]) { yoseru(g, n + .01, YOSE[k]); return; }
      const L = NAMA[k], f = L && L[erabu(k, L)], b = L && (kb[f] || buf[f]);
      if (b && b.duration) { const s = c.createBufferSource(); s.buffer = b; if (k === 'dahai') { s.playbackRate.value = 2 ** (yure(25) / 1200); g.gain.value = 10 ** (yure(1.5) / 20); } s.connect(g); s.start(n + .01); } else { S[k](c, g, n + .01); if (L) yomu(); }   // まだ読めていない時は、その場で合成し、取り直す
    } catch (e) { /* 鳴らせなくても続ける */ }
  }
  // 牌や棒が動いて届く時（hakobu.js）は、着いた合図で鳴らす：打牌とリーチ棒の音を1度預け、同じ流れの中で預かり手（azukaru）が出なければ、すぐ鳴らす（早送り・動きを減らす設定）。
  // 合図は何度来ても1回だけ。来ない時は1.2秒で鳴らす
  let azu = [];
  function azukeru(k, f) {
    if (!window.HAKOBU || matchMedia('(prefers-reduced-motion: reduce)').matches) { f(); return; }
    const x = { k }; x.naru = () => { if (!x.f) return; x.f = null; clearTimeout(x.t); azu = azu.filter((y) => y !== x); f(); }; x.f = f; azu.push(x);
    Promise.resolve().then(() => { if (!x.toru) x.naru(); else if (x.f) x.t = setTimeout(x.naru, 1200); });
  }
  function azukaru(k) { const x = azu.find((y) => y.k === k && !y.toru); if (!x) return null; x.toru = true; return x.naru; }
  // 着いた音が前の牌の音とくっつく時（自分のリーチの後の早送り）は、消さずに少しずらして鳴らす
  const utsu = (r) => { const m = (saigo.dahai || -9) + .065 - (c ? c.currentTime : 0); if (c && m > 0) setTimeout(() => utsu(r), Math.max(8, m * 1000)); else se('dahai', r); };
  // 相手の手出し：引いた牌が手の空いた所へ入る、小さい「カチ」。打牌の音の高い所だけを、うんと小さく。ツモ切りには無いので、耳でも分かる
  function ireru(r) {
    if (!dete() || !v.se || !r) return; const L = NAMA.dahai, f = L[Math.floor(Math.random() * L.length)], b = kb[f] || buf[f]; if (!b || !b.duration) return;
    try { const n = c.currentTime, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.playbackRate.value = IRERU.p * 2 ** (yure(25) / 1200); q.type = 'highpass'; q.frequency.value = IRERU.hz; g.gain.value = IRERU.k; s.connect(q); q.connect(g); g.connect(pan(r)); s.start(n); setTimeout(() => g.disconnect(), 1500); } catch (e) { /* 鳴らせなくても続ける */ }
  }
  // 局の始めに、本場や供託の棒を1本ずつ卓へ置く、とても小さい音（i＝何本目か、0から）。後の物ほど軽く
  const bouOku = (i = 0) => { if (naru()) agaru('se_ten' + (1 + i % 2), c.currentTime, Math.max(.15, .3 - .05 * i)); };
  // 配牌（打つ画面のまま配る）：どれも打牌の録音を軽く並べた物。12枚がまとまって止まる低い「コトッ」、起こす時は「カララ」、理牌とドラは小さく。相手の分は左右から、とても小さく
  // k＝大きさ、p＝高さ、maru＝1.8kHz から上を下げる量（dB）、aite＝相手の時に掛ける
  const HAI = { oku: { k: 1.05, p: .64, maru: -8 }, toru: { k: .6, p: .92, maru: -4 }, okosu: { k: .34, p: 1.22, maru: -3 }, riipai: { k: .22, p: 1.06, maru: -6 }, dora: { k: .55, p: 1.05, maru: -3 }, aite: .22 };
  let haiG = [], haiN = 0;   // これから鳴る・鳴っている配牌の音、同じ録音を続けないための数
  const haiTome = () => { haiG.forEach((g) => g.gain.setTargetAtTime(0, c.currentTime, .008)); haiG = []; };
  // k＝合図の名前、r＝席、i＝起こす・理牌はかかるミリ秒
  function haipai(k, r = 0, i = 0) {
    maiYomu();   // 顔ぶれが替わっていれば、ここで読む
    if (k === 'tomeru') { if (c) haiTome(); return; }
    const h = HAI[k]; if (!h || k === 'aite' || !naru()) return;
    const g = c.createGain(), q = marume(g, h.maru), L = NAMA.dahai, t = c.currentTime + .012, a = r ? HAI.aite : 1; g.connect(pan(r));
    const oto = (d, x, p) => tsubu(q, t + d, L[haiN++ % L.length], h.k * x * a, h.p * p);
    haiG.push(g); setTimeout(() => { g.disconnect(); haiG = haiG.filter((x) => x !== g); }, 3000);
    if (k === 'oku') { haiN = r * 2; oto(0, .35, 1.2); oto(.013, .6, 1.08); oto(.03, 1, 1); }   // 12枚がまとめて上がる：列の端から触れて、重みで1度に低く止まる。録音ごとに強さが違うので、毎局同じ物を使う
    else if (k === 'toru') oto(0, 1, i ? 1.05 : 1);
    else if (k === 'dora') { oto(0, .4, 1.1); oto(.05, 1, 1); }
    else if (k === 'okosu') { const s = Math.max(80, i) / 1000, n = Math.min(13, Math.floor(s / .027) + 1); for (let j = 0; j < n; j++) oto(s * j / (n - 1), j === n - 1 ? 1.15 : .75 + .25 * (j % 2), 1 - .1 * j / n); }   // 左から流れて、終わりが少し低く、はっきり止まる
    else { const s = Math.max(80, i) / 1000; [.04, .3, .46, .78].forEach((d, j) => oto(s * d, [1, .7, .9, .8][j], [1, 1.06, .97, 1.02][j])); }   // 理牌：間をそろえず、手で直している感じに
  }
  const IRERU = { p: 1.35, hz: 900, k: .35 };
  // アガった後の画面の音。f を、t 秒の時に、k 倍の大きさ・p の高さで鳴らす。まだ読めていない時は取り直して、偽を返す
  let koro = null, chipG = [];   // 転がっている途中の音、これから鳴るチップの音
  function agaru(f, t, k = 1, p = 1) {
    const b = buf[f]; if (!b || !b.duration) { yomu(); return null; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = p; g.gain.value = AGARI[f] * k; s.connect(g).connect(seG); s.onended = () => g.disconnect(); s.start(t); return g;
  }
  const naru = () => dete() && v.se > 0;
  const korogaru = () => { korobiTome(); if (naru()) koro = agaru('se_koro', c.currentTime + .01); };
  const korobiTome = () => { if (koro) koro.gain.setTargetAtTime(0, c.currentTime, .012); koro = null; };
  function tomaru(zoro) {
    korobiTome(); if (!naru()) return;
    const t = c.currentTime + .01; if (!agaru('se_tomaru', t)) { se(zoro ? 'atari' : 'mekuru', 0); return; }
    if (zoro) agaru('se_zoro', t + .09);
  }
  const goukei = (me) => { if (naru()) agaru('se_goukei', c.currentTime + .01, me ? 1 : aite); };
  // チップが n 枚、ato 秒後から ma 秒おきに着く。同じ録音は続けず、後の物ほど少し軽く
  function chip(n, ato, ma, na = 'se_chip', shu = 3) {
    chipTome(); if (!naru()) return;
    for (let i = 0; i < n; i++) { const g = agaru(na + (1 + i % shu), c.currentTime + ato + i * ma, 1 - .5 * i / n, .96 + .03 * (i * 5 % 4)); if (!g) return; chipG.push(g); }
  }
  const tenbou = (n, ato, ma) => chip(n, ato, ma, 'se_ten', 2);   // 点棒が n 本
  const chipTome = () => { chipG.forEach((g) => g.gain.setTargetAtTime(0, c.currentTime, .012)); chipG = []; };   // 途中で画面を閉じた時
  function koe(r, w) {
    if (!dete() || !v.koe || !r) return;   // 自分の席は声を出さない
    const id = (typeof CHARS !== 'undefined' && CHARS[r] || {}).id, b = buf[id + '_' + w];
    if (!b || !b.duration) { yomu(); return; }
    const n = c.currentTime, s = c.createBufferSource(); let t = n + .09;
    if (ima && ima.end > n) { if (n - ima.at < .15 && !ima.hana) t = ima.end + .04; else [ima.s, ima.mae].forEach((x) => { try { if (x) x.stop(n + .03); } catch (e) { /* 終わっていた */ } }); }   // 同時なら順に、後から来た声は前の声を止めて出す（「ハナ」の後ろには並ばない）
    s.buffer = b; s.connect(koG); s.start(t); ima = { s, at: n, end: t + b.duration }; hiite(n, ima.end + .1, w === 'riichi' || w === 'open' ? .12 : .4);
  }
  // 和了の画面の一言：yamaba_zan.js が、名前（跳満など）の出た時に呼ぶ。相手だけで、自分は言わない。跳満からは、画面の申告に枚数があれば「倍満の、1本場、1枚」、無ければ（11枚からも）「倍満」。満貫までは「8000の、1本場、1枚」、枚数が無ければ（11枚からも）「8000。」「8000の、1本場。」と言い切る。録っていない点か本場（6から）なら、そこは言わずに飛ばす。点か枚数を言う時は、前の声を0.9秒まで待つ（安い和了は役が少なく、名前が早く出るため）。「ロン」などの声がまだ続いていれば、終わるのを0.35秒まで待ち、それより長ければ言わない
  // 人は席の番号でなく名前で探す（顔ぶれが替わった後に見直しても、別の人の声にならない）
  let aga = null;
  function agaTome() { if (!aga) return; const { s, g, L } = aga, n = c.currentTime; aga = null; g.gain.setTargetAtTime(0, n, .012); L.forEach((x) => { try { x.stop(n + .08); } catch (e) { /* 終わっていた */ } }); if (ima && ima.s === s) ima = null; }
  function agaNa(o) {
    agaTome(); if (!dete() || !v.koe || !o || o.me) return;
    const w = o.dan >= 5 ? (o.kazoe ? 'kazoe' : { 2: 'double', 3: 'triple' }[o.bai] || 'yakuman') : { 2: 'haneman', 3: 'baiman', 4: 'sanbaiman' }[o.dan], yasui = !(o.dan >= 2), h = (w || yasui) && typeof CHARS !== 'undefined' && [1, 2].map((r) => CHARS[r]).find((x) => x && x.id && x.short === o.na);
    if (!h || !(KOE[h.id] && AGA[h.id] || []).includes(w || 'haneman')) return;
    const n = c.currentTime, aru = !yasui || TEN.includes(o.ten) && (o.hon || 0) <= MAI.hon, hon = o.hon > 0 && o.hon <= MAI.hon && 'honba' + o.hon;
    // 言う言葉（音の名前）。枚数を言わない時、満貫までは「8000。」か「8000の、1本場。」と言い切る（_e＝言い切りの音）
    const na = o.mai > 0 && o.mai <= MAI.saidai ? [aru && (yasui ? 'ten' + o.ten : w + '_no'), aru && hon, 'mai' + o.mai] : yasui && TEN.includes(o.ten) ? (hon ? ['ten' + o.ten, hon + '_e'] : ['ten' + o.ten + '_e']) : null, m = na && na.filter((x) => x).map((x) => buf[`${h.id}_${x}`]), tsuku = m && m.every((x) => x && x.duration);
    if (m && !tsuku) maiYomu();   // 読めていなければ、名前だけ（満貫までは黙る）
    if (yasui && !tsuku) return;
    const P = tsuku ? m : [buf[h.id + '_' + w]], b = P[0], t = Math.max(n + .02, ima && ima.end > n ? ima.end + .04 : 0); if (!b || !b.duration) { yomu(); return; } if (t - n > (tsuku ? .9 : .35)) return;
    const g = c.createGain(), oku = (x, a) => { const q = c.createBufferSource(); q.buffer = x; q.connect(g); q.start(a); return q; }, L = []; let e = t - MAI.ma; g.connect(koG); P.forEach((x) => { L.push(oku(x, e + MAI.ma)); e += MAI.ma + x.duration; });
    const s = L[L.length - 1]; aga = { s, g, L }; ima = { s, at: n, end: e, mae: L.length > 1 ? { stop: (x) => L.slice(0, -1).forEach((q) => q.stop(x)) } : null }; hiite(n, ima.end + .1, .4);
    s.onended = () => { g.disconnect(); if (aga && aga.s === s) aga = null; };
  }
  if (NE) window.AKOE = { na: agaNa, tome: agaTome };
  // 華牌を抜いた「ハナ」：ほかの声を止めない。声の途中なら、その後に続ける（1秒より待つ時と、案内の途中は、抜いた音だけ）
  function hana(r) {
    if (!dete() || !v.koe || !r || an) return;
    const b = buf[((typeof CHARS !== 'undefined' && CHARS[r]) || {}).id + '_hana']; if (!b || !b.duration) return;
    const n = c.currentTime, t = Math.max(n + .09, ima && ima.end > n ? ima.end + .04 : 0); if (t - n > 1) return;
    const s = c.createBufferSource(); s.buffer = b; s.connect(koG); s.start(t); ima = { s, at: n, end: t + b.duration, mae: ima && ima.end > n ? ima.s : null, hana: true }; hiite(t, ima.end, .6);   // mae＝前から続いている声。次の掛け声が来たら、一緒に止める
  }
  // 場の案内（w＝nannyu・orasu、r＝知らせる人の席、hito＝その人。いなければ 0）。ポン・リーチ・ロンなどの声や音が優先で、重なる時は案内を出さず、後から来たら案内を消す
  let an = null, yobiAt = -9;   // an＝鳴っている案内 { s, g }、yobiAt＝最後に掛け声があった時
  function annaiTome() {
    if (!an) return; const { s, g } = an, n = c.currentTime; an = null;
    g.gain.setTargetAtTime(0, n, .015); try { s.stop(n + .1); } catch (e) { /* 終わっていた */ }
  }
  function annai(w, r, hito = 'koko') {
    annaiTome(); if (!dete() || !v.koe) return;
    const f = (r ? hito + '_' : 'koko_mise_') + w; if (!BA_KOE.includes(f)) return;
    const n = c.currentTime, b = buf[f]; if (!b || !b.duration) { yomu(); return; }   // まだ読めていない時は、遅れて鳴らさず、今回は省く
    if (ima && ima.hana && ima.end > n) { try { ima.s.stop(n); } catch (e) { /* 終わっていた */ } ima = null; }   // 局の始まりで親がすぐ華牌を抜いた時は、案内を先に（その1枚は、抜いた音だけ）
    if ((ima && ima.end > n) || n - yobiAt < .3) return;
    try {
      const s = c.createBufferSource(), g = c.createGain(), p = r && c.createStereoPanner ? c.createStereoPanner() : null;
      if (p) { p.pan.value = r === 1 ? .35 : -.35; g.connect(p).connect(koG); } else g.connect(koG);
      s.buffer = b; s.connect(g); s.start(n + .12); an = { s, g }; hiite(n, n + .12 + b.duration, .6);
      s.onended = () => { g.disconnect(); if (p) p.disconnect(); if (an && an.s === s) an = null; };
    } catch (e) { /* 鳴らせなくても続ける */ }
  }
  // ミオの声：画面の決まった台詞と、文字がぴったり同じ時だけ読む（文を直したら、声を作り直すまで鳴らない）。数字の入る台詞は読まない
  const MIO = {
    '迷った場面は、期待値で考えましょう。': 'mio_furi',
    'この卓のルールを、打つ前におさらいできるよ。': 'mio_narau',
    'いい判断です。数字もそう言っています。': 'mio_ii',
    '大丈夫、次に同じ形が来たら取り返せます。': 'mio_oshii',
    '差は小さい場面です。どちらを選んでも大きくは変わりません。': 'mio_sasa',
    '理由を順に見ていきましょう。': 'mio_riyuu',
    '降り切らないで、安全な牌で少しずつ進もう。相手が降りやすい人でも同じ。テンパイなら、ふつうは押すよ。': 'mio_sen',
    'リーチを受けていても、役があって待ちが3枚以上のテンパイになるなら、鳴いてね。役のないテンパイや、手が進まないポンは、しないよ。': 'mio_pon',
    '最後は、間違えると損の大きい所を振り返るね。ここまでの章の中から、特に気をつけたい型を集めたよ。': 'mio_saigo',
    'ここまで読んでくれてありがとう。迷った手は、局の後の振り返りで見直してね。': 'mio_owari',
    'いらっしゃい。今日は、ゆっくりだね。……席、空いてるよ。': 'rei_aisatsu',   // 受付のレイ（app.js の REI_AISATSU）。ミオではないが、決まった台詞を読む仕組みは同じ
    // 「ミオの授業」（daihon.js の台詞。mio_j_場面）
    'この卓は三人で打ちます。一局ごとに精算して、順位は付きません。': 'mio_j_1-1',
    'アガると、チップをもらえます。ツモなら、二人から、同じ枚数をもらえます。': 'mio_j_1-2',
    '筒子と索子は全部あって、萬子は一萬と九萬だけ。チーはできません。': 'mio_j_1-3',
    'めくれた牌の次が、ドラです。一萬の次は九萬、九萬の次は一萬ですよ。': 'mio_j_1-4',
    '北を引いたら、横に抜きます。抜いた北は、アガった時にドラになります。': 'mio_j_1-5',
    '春と夏、秋と冬の牌も抜きます。季節ごとに、働きが違うんです。': 'mio_j_1-6',
    'リーチは、チップを出してかけます。待ちを見せるなら、オープンです。': 'mio_j_1-7',
    '流れたら、聴牌の人がもらいます。リーチに出したチップは、場に残ります。': 'mio_j_1-8',
    'アガった人が、次の親です。流れた時は、今の親がそのまま続けます。': 'mio_j_1-9',
    'アガったら、数える順番は決まっています。まず、手の値段からです。': 'mio_j_2-1',
    'ドラだけでは、アガれません。役が付いているか、先に見ておきましょう。': 'mio_j_2-2',
    '手の値段は、翻で決まります。同じ手でも、親の方が高くなりますよ。': 'mio_j_2-3',
    '色の付いた牌には、祝儀が付きます。鳴いた手でも、ちゃんともらえます。': 'mio_j_2-4',
    '一発と裏ドラは、翻が増えて、祝儀も付きます。': 'mio_j_2-5',
    '大きな手には、上乗せの祝儀があります。ロンでも二人からの物もあります。': 'mio_j_2-6',
    'ロンは、振った人が払います。ただ、残りの一人も払う物があるんです。': 'mio_j_2-7',
    '親が続くと、本場が積まれます。しばらく続くと、懸賞も付いてきます。': 'mio_j_2-8',
    '条件がそろうと、サイコロを振れます。出た目の分を、二人からもらいます。': 'mio_j_2-9',
    'ツモアガリを、一緒に数えてみましょう。抜いた北も、忘れずに。': 'mio_j_2-10',
    '手の値段に、祝儀を足します。全部数えてから、合計を一度だけ言います。': 'mio_j_2-11',
    '普通の三麻は、最後の順位を争います。この卓は、一局ごとの勝負です。': 'mio_j_3-1',
    '金の五と、紫の五があります。どちらもドラで、祝儀も付きます。': 'mio_j_3-2',
    '春は、アガらなくてももらえます。抜いたその場で、チップが動くんです。': 'mio_j_3-3',
    '夏があると、アガった手の段が上がります。安い手にも、効きますよ。': 'mio_j_3-4',
    '秋は、金と紫の五に翻を足します。そろうと、黒の五と北にも足します。': 'mio_j_3-5',
    '冬は、アガった後に山をめくります。手元に同じ牌があれば、祝儀です。': 'mio_j_3-6',
    '冬がそろうと、めくった牌の両隣も当たりです。外れるまで続きます。': 'mio_j_3-7',
    'オープンの当たり牌は、リーチしていない人には、ふだんは切れません。': 'mio_j_3-8',
    '切れる牌が、当たり牌しか無い。それが手詰まりで、役満として払います。': 'mio_j_3-9',
    '白ぽっちは、リーチの後に引けばツモです。どんな待ちでも、アガれます。': 'mio_j_3-10',
    'リーチだけの手を出アガると、役満です。ほかに何も無い事が条件ですよ。': 'mio_j_3-11',
    '役の値段も違います。端の牌でそろえる役は、この卓では高めです。': 'mio_j_3-12',
    'お疲れさまでした。この卓の決まりを、順番に思い出してみましょう。': 'mio_j_7-1',
    '春は、抜いた時に。夏と秋と冬は、アガった時に働くんでしたね。': 'mio_j_7-2',
    'この手は、いくらでしょう。鳴いた手の出アガリです。数えてみてください。': 'mio_j_7-3',
    '夏で手の値段が上がって、そこへ色の祝儀が乗ります。数えられましたか。': 'mio_j_7-4',
    '手の作り方や押し引きは、私のノートに書いています。まだ途中ですけど。': 'mio_j_7-5',
    '授業は、ここまでです。分からなくなったら、またここで一緒に見ましょう。': 'mio_j_7-6',
  };
  // 1文ごとの声（koe/mk_hyou.json：文 → ファイル）。画面の文を句点で分け、全部そろっている時だけ順に読む。文を直した所は、録り直すまで黙る
  let hyou = null, hyouYobi = 0;
  const hyouYomu = () => { if (hyou || hyouYobi > 2) return; hyouYobi++; hyou = {}; fetch(NE + 'koe/mk_hyou.json?v=' + (window.SITE_VER || '')).then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((x) => { hyou = x; }).catch(() => { hyou = null; }); };
  hyouYomu();
  const moji = (t) => String(t || '').replace(/[\s\u200b\u2060]/g, '');   // 行を分ける印は、比べる時に抜く
  // 「はい。」のような4字までの文は、後ろの文と1つにして読む（切れ切れに聞こえないように）。数の替わる2文（順位の…、受け取るのは…）は「、」でも分ける。録る側の分け方（tools/bunwake.py）と同じ
  const bunwake = (t) => { const L = []; let m = ''; (moji(t).match(/(?:「[^」]*」|[^。？！])+[。？！]*[」』）]*/g) || []).flatMap((x) => (/^(順位の[^、]+、|受け取るのは、[^、]+、)(.+)$/.exec(x) || [0, x]).slice(1)).forEach((x) => { m += x; if (m.length > 4) { L.push(m); m = ''; } }); if (m) { if (L.length) L[L.length - 1] += m; else L.push(m); } return L; };
  const mioRetsu = (t) => { if (!t) return null; if (MIO[t]) return [MIO[t]]; hyouYomu(); if (!hyou) return null; const L = bunwake(t).map((x) => hyou[x]); return L.length && L.every(Boolean) ? L : null; };
  const MIO_HIKU = .5, MIO_AIDA = .3;   // 読んでいる間の曲の大きさ（止めない）、文と文の間（秒）
  let mio1 = null, mioMiru = 0, mioYomu = false;   // mio1＝読んでいる声 { s, g }、mioMiru＝画面を見張る予約、mioYomu＝読み終わるまで true
  const mieru = (e) => e.isConnected && e.getClientRects().length > 0;
  function mioTome() {
    clearInterval(mioMiru); mioYomu = false;
    if (!mio1) return;
    const { s, g } = mio1, n = c.currentTime; mio1 = null;
    g.gain.setTargetAtTime(0, n, .012); try { s.stop(n + .08); } catch (e) { /* 終わっていた */ }
    hiite(n, n + .05, 1);
  }
  const mioToru = (f) => { if (f && !buf[f]) { buf[f] = 1; toru(f).catch(() => { delete buf[f]; }); } };
  // 覚えておくと重いので、授業と1文ごとの声は、今と次のほかを手放す
  const mioHanasu = (L) => Object.keys(buf).forEach((k) => { if (/^(mio_j|mk)_/.test(k) && !L.includes(k) && buf[k].duration) delete buf[k]; });
  let mioTsugi = [];
  // t＝画面の台詞、e＝その台詞の画面の部品。e が見えなくなるか、中の文が替わったら、途中でも静かに止める。mada＝止める時を呼ぶ側が決める時の関数。読む台詞なら true
  function mio(t, e, mada) {
    const L = mioRetsu(t);
    if (!L || !v.koe) return false;
    mioTome(); mioHanasu([...L, ...mioTsugi]); mioYomu = true;
    const bun = mada ? '' : moji(e.textContent);
    let kigen = Date.now() + 4000, i = 0, owari = 0, yonda = new Set();
    mioMiru = setInterval(() => {
      if (!v.koe || (mada ? !mada() : !mieru(e) || moji(e.textContent) !== bun)) { mioTome(); return; }
      if (!c) return;   // 開いて最初に押した時は、音の口が少し後に開く
      [L[i], L[i + 1]].forEach((f) => { if (f && !buf[f] && !yonda.has(f)) { yonda.add(f); mioToru(f); } });
      if (i && c.currentTime < owari + MIO_AIDA - .1) { kigen = Date.now() + 4000; return; }
      const f = L[i], b = buf[f];
      if (!f) { mioTome(); return; }
      if (Date.now() > kigen || (yonda.has(f) && !b)) { mioTome(); return; }   // 遅すぎる時・読めない時は、黙ってやめる
      if (ima && ima.end > c.currentTime - .1) { kigen = Date.now() + 4000; return; }   // 相手の掛け声が終わるまで待つ
      if (!b || !b.duration || !dete()) return;
      const s = c.createBufferSource(), g = c.createGain(), n = c.currentTime, t = i ? Math.max(n + .02, owari + MIO_AIDA) : n + .12;
      s.buffer = b; owari = t + b.duration; i++;
      s.connect(g).connect(koG); s.start(t); mio1 = { s, g }; hiite(n, owari + (L[i] ? MIO_AIDA + .1 : 0), MIO_HIKU);
      s.onended = () => { g.disconnect(); if (mio1 && mio1.s === s) { mio1 = null; if (!L[i]) { clearInterval(mioMiru); mioYomu = false; } } };
    }, 60);
    return true;
  }
  // 今の台詞（t）と、次の台詞（u）の音だけを先に読み、ほかは手放す
  function mioSaki(t, u) {
    const T = mioRetsu(t) || [], U = mioRetsu(u) || []; mioTsugi = U; mioHanasu([...T, ...U]);
    if (c && v.koe) [...T, ...U.slice(0, 2)].forEach(mioToru);
  }
  // 夜話の回想（kaisou.js）の声。f＝音の名前、owari＝終わった時は true、読めなかった・途中で声を切った時は false で、1度だけ呼ぶ。鳴らすなら true。声の設定が切なら false（字だけで進む）
  let yo1 = null;   // 今の行 { f, owari, s, g, miru }
  function yowaTome() {
    const y = yo1; if (!y) return; yo1 = null; clearInterval(y.miru);
    if (y.s) { const n = c.currentTime; y.g.gain.setTargetAtTime(0, n, .012); try { y.s.stop(n + .08); } catch (e) { /* 終わっていた */ } hiite(n, n + .05, 1); }
  }
  // owari に渡す物：true＝終わりまで鳴った、false＝この音が無い、'tomari'＝音の口が開かないか、途中で止まった（電話、画面が消えた後など）。naru＝鳴り始めた時
  function yowa(f, owari, naru) {
    yowaTome(); if (!v.koe) return false;
    let toki = -1, ugoita = 0;   // 音の側の時計と、それが最後に進んだ時。1秒進まなければ、鳴っていない
    const y = yo1 = { f }, kigen = Date.now() + 2500, sumi = (natta) => { if (yo1 === y) { yo1 = null; clearInterval(y.miru); owari(natta); } }, miru = () => {
      if (yo1 !== y) return; if (!v.koe) { yowaTome(); owari(false); return; }
      if (y.s) { if (c.currentTime !== toki) { toki = c.currentTime; ugoita = Date.now(); } else if (Date.now() - ugoita > 1000) { yowaTome(); owari('tomari'); } return; }
      if (c && !buf[f]) yowaSaki([f]);
      const b = c && buf[f]; if (!b || !b.duration || !dete()) { if (Date.now() > kigen) sumi(c && dete() ? false : 'tomari'); return; }
      const s = y.s = c.createBufferSource(), g = y.g = c.createGain(), t = c.currentTime + .06; s.buffer = b; s.connect(g).connect(koG); s.start(t); hiite(t, t + b.duration, MIO_HIKU); s.onended = () => { g.disconnect(); sumi(true); }; ugoita = Date.now(); if (naru) naru();
    };
    y.miru = setInterval(miru, 50); miru(); return true;
  }
  const yowaAri = () => v.koe > 0;   // 声が切でない
  // 今と、次の2つだけを読んでおく。ほかの行の音は手放す
  function yowaSaki(L) {
    Object.keys(buf).forEach((k) => { if (/^yowa_/.test(k) && !L.includes(k) && buf[k].duration) delete buf[k]; });
    if (c && v.koe) L.forEach((k) => { if (!buf[k]) { buf[k] = 1; toru(k).catch(() => { delete buf[k]; }); } });
  }
  const na = (t) => GO[String(t).replace(/\n/g, '')];
  const SE = { pon: 'pon', kan: 'kan', kita: 'nuki', riichi: 'riichi', open: 'open' };
  // ロン・ツモは、声が終わった直後に1回だけ。声が続く時（ダブロン）は、最後の声の後。その間にロビーへ移ったら鳴らさない
  function yobi(r, text, cls) {
    const w = na(text); if (w && c) { yobiAt = c.currentTime; annaiTome(); }
    if (w === 'ron' || w === 'tsumo') { koe(r, w); clearTimeout(owari); owari = setTimeout(() => { if (taku()) se(r ? 'agarare' : w, r); }, c && ima ? Math.max(0, (ima.end - c.currentTime) * 1000) : 0); return; }
    if (w) { if (w === 'riichi') azukeru('riichi', () => se('riichi', r)); else se(SE[w], r, kazu[r]); koe(r, w); } else if (/pull/.test(cls || '')) { se('nuki', r, kazu[r]); if (NE && /^[春夏秋冬華花]$/.test(text)) hana(r); }   // ザンの華牌だけ「ハナ」と言う。五等の春夏秋冬と DUO のウサギは、抜いた音だけ
  }
  // その席が今さらした牌の数。オープンは、卓に表で並ぶ牌（app.js の openShowSeat）の数で、伏せている牌の事は音にしない
  let kazu = {};
  function kazoe(p, q) {
    if (!p.riichi && q.riichi) return q.open && typeof openShowSeat === 'function' ? openShowSeat(q).size : undefined;
    const mai = (x) => x.melds.reduce((n, m) => n + m.tiles.length, 0), nuki = (x) => (x.pulled || []).length;
    if (q.melds.length > p.melds.length) return q.melds[q.melds.length - 1].tiles.length;
    return mai(q) - mai(p) || nuki(q) - nuki(p) || undefined;   // 加槓は足した1枚
  }
  // 前の場面と比べて、河が増えていれば打牌の音（1回の差で1つだけ）
  function sa(a, b) {
    kazu = {}; try { b.players.forEach((q, i) => { kazu[rel(i)] = kazoe(a.players[i], q); }); } catch (e) { /* 決まりの枚数で鳴らす */ }
    try { for (let i = 0; i < 3; i++) if (a.players[i].river && b.players[i].river.length > a.players[i].river.length) { const r = rel(i); azukeru('dahai', () => utsu(r)); return; } } catch (e) { /* 局の初め */ }
  }
  function settei() {
    const box = document.getElementById('otoset');
    if (!box) return;
    if (kesuTojiru) kesuTojiru();   // 様子が変わったら、確かめの紙はしまう
    box.replaceChildren(...[['se', '効果音', '打牌・鳴き・リーチ・和了'], ['koe', '声', NE ? '相手の掛け声、ミオの話、南入・オーラスの案内' : '<span class="ore">相手の掛け声と、</span><span class="ore">ミオの決まった台詞</span>'], ['kyoku', '曲', '受付・対局中。声の間は小さく']].map(([k, n, m]) => {
      const d = document.createElement('div'); d.className = NE ? 'field' : 'sxr';
      d.innerHTML = NE ? `<span>${n}（${m}）</span>` : `<span class="g"><b>${n}</b><small>${m}</small></span>`;
      const g = document.createElement('div'); g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n);
      ['切', '小', '中', '大'].forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = (NE ? 'seg ' : '') + (v[k] === i ? 'on' : ''); b.setAttribute('aria-pressed', v[k] === i);
        b.addEventListener('click', () => { v[k] = i; try { localStorage.setItem(KEY, JSON.stringify({ ...v, ba: 0, han: 121 })); } catch (e) { /* この画面の間だけ */ } hiraku(); yomu(); if (c) { vol(); baKae(); } if (kesuTojiru) kesuTojiru(); [...g.children].forEach((x, j) => { x.classList.toggle('on', i === j); x.setAttribute('aria-pressed', i === j); }); if (i && (k === 'se' || k === 'koe')) setTimeout(() => (k === 'se' ? se('pon', 0) : koe(2, 'pon')), 60); });
        g.append(b); });
      d.append(g); return d;
    }), kauFuda(), Object.assign(document.createElement('small'), { className: 'small otokoto', textContent: 'アプリの音声を取り出す事、ほかで使う事、AI の学習に使う事はできません。' }));
  }
  // 「消す」の確かめ。音と声の本文の所に紙を重ねる。ほかへ移る・画面を離れる・大きさが替わる時はしまう
  function kesuKiku(moto, na) {
    if (kesuTojiru) return;
    const hon = moto.closest('.sthon'), u = oshita(), w = document.createElement('div'), t0 = performance.now(); let ok = false;
    w.className = 'otokesu'; Object.assign(w.style, { left: hon.offsetLeft + 'px', top: hon.offsetTop + 'px', width: hon.offsetWidth + 'px', height: hon.offsetHeight + 'px' });
    w.innerHTML = `<div role="alertdialog" aria-modal="true" aria-label="買った音を消しますか" aria-describedby="otokesubun"><b>買った音</b><small id="otokesubun"><span>「本当に消す」を押すと、</span><span>この端末と、</span><span>ログインの中の両方から消します</span></small>${na ? '<small>麻雀の音：ハングリーガイ・ハングリーハヤシ</small>' : ''}<div class="futatsu"><button type="button">本当に消す</button><button type="button" class="yameru">やめる</button></div></div>`;
    const [ke, ya] = w.querySelectorAll('button'), hayai = () => performance.now() - t0 < 500, soto = (e) => { if (!w.contains(e.target)) shimau(); };   // 開いてすぐの押下では消えない
    const kagi = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shimau(true); } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === ya ? ke : ya).focus({ preventScroll: true }); } else if (e.key === 'Enter' || e.key === ' ') { if (e.repeat) e.preventDefault(); else ok = !hayai(); } };
    const hanareru = () => shimau();
    function shimau(modosu) {
      if (kesuTojiru !== shimau) return;
      kesuTojiru = null; w.remove(); hon.inert = false; document.removeEventListener('keydown', kagi, true); document.removeEventListener('pointerdown', soto, true); ['blur', 'pagehide', 'resize'].forEach((k) => removeEventListener(k, hanareru)); document.removeEventListener('visibilitychange', hanareru);
      if (modosu) { mamoru = performance.now() + 500; if (moto.isConnected) moto.focus({ preventScroll: true }); }
    }
    ke.addEventListener('pointerdown', (e) => { ok = e.isPrimary && !hayai(); });   // 押し始めが早すぎた長押しでも消えない
    ke.addEventListener('click', () => { if (!ok || hayai()) { ya.focus({ preventScroll: true }); return; } shimau(); yaru('消しています…', () => kauKesu(u)); });
    ya.addEventListener('click', () => shimau(true)); w.addEventListener('click', (e) => { if (e.target === w && !hayai()) shimau(true); }); w.addEventListener('mousedown', (e) => { if (!e.target.closest('button')) e.preventDefault(); });   // 釦の外を押しても、焦点は釦に残す
    document.addEventListener('keydown', kagi, true); document.addEventListener('pointerdown', soto, true); ['blur', 'pagehide', 'resize'].forEach((k) => addEventListener(k, hanareru)); document.addEventListener('visibilitychange', hanareru);
    kesuTojiru = shimau; hon.inert = true; hon.after(w); ya.focus({ preventScroll: true });
  }
  let mamoru = 0;   // 紙をしまった直後の押下は受けない
  function kauFuda() {   // 設定の「買った音」の行
    const d = document.createElement('div'), g = document.createElement('div'), aru = !!kau, on = aru && kau.on, s = shirushi(), nokori = !!s[''] || (dare === undefined ? Object.keys(s).length > 0 : !!s[dare]);
    const m = kmsg || (on ? '入っています。効果音をこの音で鳴らします' : aru ? '外しています。いつもの音で鳴らします' : NE ? '入れるのは、最初の画面の設定で' : '買った音のファイルを選ぶと、効果音がその音に替わります。ログイン中は、あなただけが読める場所にも預かり、ほかの端末でも鳴ります');
    const na = aru ? '<small><span class="ore">麻雀の音：</span><span class="ore">ハングリーガイ・</span><span class="ore">ハングリーハヤシ</span></small>' : '';
    d.className = NE ? 'field' : 'sxr' + (aru || nokori ? ' keseru' : ''); d.id = 'otokau';
    d.innerHTML = NE ? `<span>買った音（${m}）${na}</span>` : `<span class="g"><b>買った音</b><small aria-live="polite">${m}</small>${na}</span>`;
    g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', '買った音');
    const b = (t, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; if (NE) x.className = 'seg'; x.disabled = isogi > 0; x.addEventListener('click', () => { if (performance.now() >= mamoru) f(); }); g.append(x); return x; };
    if (!NE) b(aru ? '入れ直す' : '入れる', () => ksel.click());   // 選ばずに戻った時は、前の知らせのまま
    if (aru) b(on ? '外す' : '戻す', () => { yaru('', () => kauKirikae(!on)).then(() => setTimeout(() => se('dahai', 0), 300)); });
    if (!NE && (aru || nokori)) { const x = b('消す', () => kesuKiku(x, aru)); x.className = 'otokesuru'; }
    d.append(g, ksel); return d;
  }
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, hiraku, { capture: true, passive: true }));
  const kakure = () => { if (document.visibilityState === 'hidden') yasumu(); else if (!zenbuKiri()) okiru(); };   // 戻った時に起こせなければ、次に触った時に起こす
  document.addEventListener('visibilitychange', kakure); addEventListener('pageshow', kakure); addEventListener('pagehide', yasumu);
  return { sa, yobi, annai, azukaru, ireru, oku: bouOku, haipai, agari: (r, tsumo) => yobi(r, tsumo ? 'ツモ' : 'ロン', 'win'), fuyu: (n) => se(n ? 'atari' : 'mekuru', 0), korogaru, korobiTome, tomaru, goukei, chip, chipTome, tenbou, mio, mioSaki, mioTome, mioIma: () => mioYomu, yowa, yowaTome, yowaSaki, yowaAri, settei, toru: kauToru };
})(() => { try { return S && S.players && S.players.length === 3 ? S : null; } catch (e) { return null; } });   // app.js の S（今の場面）は、呼ぶ時に読む
OTO.settei();
window.OTO_ON = true;   // oto.js を読めなかった時は、app.js の側が黙って飛ばす
