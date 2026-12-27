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
  // 効果音の音声（koe/se_*.mp3）。打牌は6つから、直前と違う物を選ぶ。ここに無い物（冬）は、上の S で合成する
  const NAMA = { dahai: ['se_dahai1', 'se_dahai2', 'se_dahai3', 'se_dahai4', 'se_dahai5', 'se_dahai6'], riichi: ['se_riichi'], ron: ['se_ron'], tsumo: ['se_tsumo'], agarare: ['se_agarare'], yose: ['se_yose'] };
  // 鳴き：牌がまとまって寄る音。打牌の「置く当たり」と区別がつくよう、当たりを並べず、短くこすれ続ける音にする。買った音なら、鳴きの録音の、牌を寄せる所だけを使う
  // k＝大きさ、p＝高さ、kara・naga＝使う所の頭と長さ（秒）、iri・de＝大きくなる・消える秒、ue＝これより高い音を抑える（Hz）
  const YOSE = {
    pon: { k: .32, p: 1, kara: 0, naga: .2, iri: .006, de: .12, ue: 2800 },
    kan: { k: .32, p: .82, kara: 0, naga: .24, iri: .006, de: .14, ue: 2600 },
    kakan: { k: .29, p: .9, kara: .012, naga: .09, iri: .026, de: .035, ue: 2200 },   // 足す1枚
  };
  // 抜き：牌を1枚、横へそっと置く「コトッ」。打牌の当たりを軽く2つ、ごく近くに置く（こすれる音は使わない。こすれだけでは、ただのノイズに聞こえた）
  // k＝置く当たりの大きさ、p＝その高さ、saki＝先に触れる小さい当たりの大きさ、sakiP＝その高さ、ma＝2つの間の秒、maru＝1.8kHz から上を下げる量（dB）
  const NUKI = { k: .56, p: .94, saki: .27, sakiP: 1.04, ma: .046, maru: -4 };
  const YOSE_KARA = .112;   // 買った音の se_pon の中で、寄せる所が始まる秒
  // オープン：打牌と同じ音を、画面で表にした牌の数だけ並べる。k＝打牌に対する大きさ、hajime＝宣言牌から1枚目までの秒、maru＝1.8kHz から上を下げる量（dB）
  const OPEN = { k: 1.3, hajime: .28, maru: -2 };
  const MAE_NA = ['se_pon', 'se_kan', 'se_kita', 'se_open'];   // 1.06.189 までの名前。買った音のファイルに入っていても受け取る（使うのは se_pon だけ）
  const GO = { 'ポン': 'pon', 'カン': 'kan', '北': 'kita', 'リーチ': 'riichi', 'オープンリーチ': 'open', 'ロン': 'ron', 'ツモ': 'tsumo' };
  const NE = window.ZAN_SITE || '';   // ザンのページは、1つ上の oto.js と koe/ を一緒に使う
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
  const vol = () => { if (!c) return; seG.gain.setTargetAtTime(RYO[v.se], c.currentTime, .02); yoG.gain.setTargetAtTime(RYO[v.se], c.currentTime, .02); koG.gain.setTargetAtTime(RYO[v.koe] * 1.2, c.currentTime, .02); kyG.gain.setTargetAtTime(KRYO[v.kyoku], c.currentTime, .15); };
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
    for (const f of [...(v.se ? Object.values(NAMA).flat() : []), ...(v.koe ? Object.keys(KOE).flatMap((h) => KOE[h].map((w) => h + '_' + w)) : [])]) {
      if (buf[f]) continue;
      buf[f] = 1;
      toru(f).catch(() => { const n = dame[f] = (dame[f] || 0) + 1; if (n < 12) setTimeout(() => { delete buf[f]; }, Math.min(60, 2.5 * 2 ** n) * 1000); });
    }
  }
  // 買った音：設定で選んだファイル（JSON：{tsukimachi_oto:1, sum, F:{se_dahai1: base64 の mp3 …}}）を、この端末の IndexedDB にだけ置き、効果音の代わりに鳴らす。
  // 外へ送る処理は無い。無い時・読めない時・消えた時は kb が空のままなので、いつもの音（buf）で続く。中身は {on, F}。on が false なら、置いたまま使わない
  const KNA = Object.values(NAMA).flat().concat(MAE_NA), kb = {};
  let kau = null, kmsg = '', kban = 0, kzumi = null;
  const kdb = (mode, f) => new Promise((y, n) => {
    setTimeout(() => n('jikan'), 5000);   // 返事が来ないまま止まる端末があるので、待ち続けない
    const q = indexedDB.open('tsuki.oto', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('taba');
    q.onerror = q.onblocked = () => n('db');
    q.onsuccess = () => { const d = q.result; try { const t = d.transaction('taba', mode), e = f(t.objectStore('taba')); t.oncomplete = () => { d.close(); y(e.result); }; t.onerror = t.onabort = () => { d.close(); n('db'); }; } catch (e) { d.close(); n(e); } };
  });
  const tadashii = (o) => !!(o && o.F && typeof o.F === 'object' && Object.keys(o.F).length && Object.entries(o.F).every(([f, a]) => KNA.includes(f) && a instanceof ArrayBuffer));
  const toku = (x, a) => new Promise((y, n) => { const q = x.decodeAudioData(a.slice(0), y, n); if (q && q.catch) q.catch(n); });
  function kaeru(o) { kau = o; kban++; kzumi = null; Object.keys(kb).forEach((f) => delete kb[f]); kauToku(); }
  function kauToku() {   // 音の口が開いてから、鳴らせる形にする
    if (!c || !kau || !kau.on || kzumi === c) return;
    const n = kban; kzumi = c;
    Object.entries(kau.F).forEach(([f, a]) => toku(c, a).then((b) => { if (n === kban) kb[f] = b; }).catch(() => { /* この音だけ、いつもの音 */ }));
  }
  async function kauIreru(file) {
    const Q = window.OfflineAudioContext || window.webkitOfflineAudioContext, F = {}; let o;
    try {
      if (file.size > 4e6) throw 0;
      o = JSON.parse(await file.text()); if (o.tsukimachi_oto !== 1) throw 0;
      let h = 0; const L = Object.entries(o.F);
      for (const [f, t] of L) {
        if (!KNA.includes(f)) throw 0;
        const u = Uint8Array.from(atob(t), (x) => x.charCodeAt(0)); u.forEach((x) => { h = (h * 31 + x) >>> 0; }); F[f] = u.buffer;
      }
      if (!L.length || h !== o.sum) throw 0;
      const x = new Q(1, 1, 44100);
      for (const f in F) if (!((await toku(x, F[f])).duration < 4)) throw 0;   // 全部を鳴らせると分かってから入れる
    } catch (e) { return 'このファイルは音の束ではないか、壊れています。音は前のままです'; }
    let ok = true;
    try { await kdb('readwrite', (s) => s.put({ on: true, F }, 'ima')); ok = tadashii(await kdb('readonly', (s) => s.get('ima'))); } catch (e) { ok = false; }
    kaeru({ on: true, F });
    if (ok) try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* 頼めなくても使える */ }   // 空きが減った時に消されにくくする
    return ok ? '入れました' : '鳴らせますが、この端末に残せませんでした。次に開くと、いつもの音に戻ります';
  }
  try { kdb('readonly', (s) => s.get('ima')).then((o) => { if (!kau && tadashii(o)) { kaeru({ on: o.on !== false, F: o.F }); settei(); } }).catch(() => { /* いつもの音 */ }); } catch (e) { /* いつもの音 */ }
  const ksel = document.createElement('input'); ksel.type = 'file'; ksel.hidden = true; ksel.id = 'otofile';
  ksel.addEventListener('change', () => { const f = ksel.files[0]; if (!f) return; kmsg = '読んでいます…'; settei(); kauIreru(f).then((m) => { kmsg = m; ksel.value = ''; settei(); setTimeout(() => se('dahai', 0), 300); }); });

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
      if (k === 'nuki') { nuku(g, n + .03); return; }
      if (YOSE[k]) { yoseru(g, n + .01, YOSE[k === 'kan' && mai === 1 ? 'kakan' : k]); return; }
      const L = NAMA[k], f = L && L[erabu(k, L)], b = L && (kb[f] || buf[f]);
      if (b && b.duration) { const s = c.createBufferSource(); s.buffer = b; if (k === 'dahai') { s.playbackRate.value = 2 ** (yure(25) / 1200); g.gain.value = 10 ** (yure(1.5) / 20); } s.connect(g); s.start(n + .01); } else { S[k](c, g, n + .01); if (L) yomu(); }   // まだ読めていない時は、その場で合成し、取り直す
    } catch (e) { /* 鳴らせなくても続ける */ }
  }
  function koe(r, w) {
    if (!dete() || !v.koe || !r) return;   // 自分の席は声を出さない
    const id = (typeof CHARS !== 'undefined' && CHARS[r] || {}).id, b = buf[id + '_' + w];
    if (!b || !b.duration) { yomu(); return; }
    const n = c.currentTime, s = c.createBufferSource(); let t = n + .09;
    if (ima && ima.end > n) { if (n - ima.at < .15) t = ima.end + .04; else try { ima.s.stop(n + .03); } catch (e) { /* 終わっていた */ } }   // 同時なら順に、後から来た声は前の声を止めて出す
    s.buffer = b; s.connect(koG); s.start(t); ima = { s, at: n, end: t + b.duration }; hiite(n, ima.end + .1, w === 'riichi' || w === 'open' ? .12 : .4);
  }
  const na = (t) => GO[String(t).replace(/\n/g, '')];
  const SE = { pon: 'pon', kan: 'kan', kita: 'nuki', riichi: 'riichi', open: 'open' };
  // ロン・ツモは、声が終わった直後に1回だけ。声が続く時（ダブロン）は、最後の声の後。その間にロビーへ移ったら鳴らさない
  function yobi(r, text, cls) {
    const w = na(text);
    if (w === 'ron' || w === 'tsumo') { koe(r, w); clearTimeout(owari); owari = setTimeout(() => { if (taku()) se(r ? 'agarare' : w, r); }, c && ima ? Math.max(0, (ima.end - c.currentTime) * 1000) : 0); return; }
    if (w) { se(SE[w], r, kazu[r]); koe(r, w); } else if (/pull/.test(cls || '')) se('nuki', r, kazu[r]);   // 春夏秋冬は声なし、抜いた音だけ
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
    try { for (let i = 0; i < 3; i++) if (a.players[i].river && b.players[i].river.length > a.players[i].river.length) { se('dahai', rel(i)); return; } } catch (e) { /* 局の初め */ }
  }
  function settei() {
    const box = document.getElementById('otoset');
    if (!box) return;
    box.replaceChildren(...[['se', '効果音', '打牌・鳴き・リーチ・和了'], ['koe', '声', '相手の掛け声'], ['kyoku', '曲', 'ロビーと対局中に小さく流れ、声の間は引く']].map(([k, n, m]) => {
      const d = document.createElement('div'); d.className = NE ? 'field' : 'sxr';
      d.innerHTML = NE ? `<span>${n}（${m}）</span>` : `<span class="g"><b>${n}</b><small>${m}</small></span>`;
      const g = document.createElement('div'); g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n);
      ['切', '小', '中', '大'].forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = (NE ? 'seg ' : '') + (v[k] === i ? 'on' : ''); b.setAttribute('aria-pressed', v[k] === i);
        b.addEventListener('click', () => { v[k] = i; try { localStorage.setItem(KEY, JSON.stringify({ ...v, ba: 0, han: 121 })); } catch (e) { /* この画面の間だけ */ } hiraku(); yomu(); if (c) { vol(); baKae(); } settei(); if (i && (k === 'se' || k === 'koe')) setTimeout(() => (k === 'se' ? se('pon', 0) : koe(2, 'pon')), 60); });
        g.append(b); });
      d.append(g); return d;
    }), kauFuda());
  }
  function kauFuda() {   // 設定の「買った音」の行
    const d = document.createElement('div'), g = document.createElement('div'), aru = !!kau, on = aru && kau.on;
    const m = kmsg || (on ? '入っています。効果音をこの音で鳴らします' : aru ? '外しています。いつもの音で鳴らします' : '音の束のファイルを選ぶと、この端末の中にだけ入ります。外へは送りません');
    d.className = NE ? 'field' : 'sxr'; d.id = 'otokau';
    d.innerHTML = NE ? `<span>買った音（${m}）</span>` : `<span class="g"><b>買った音</b><small aria-live="polite">${m}</small></span>`;
    g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', '買った音');
    const b = (t, f) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; if (NE) x.className = 'seg'; x.addEventListener('click', f); g.append(x); };
    b(aru ? '入れ直す' : '入れる', () => { kmsg = ''; ksel.click(); });
    if (aru) b(on ? '外す' : '戻す', () => { const o = { on: !on, F: kau.F }; kmsg = ''; kaeru(o); settei(); kdb('readwrite', (s) => s.put(o, 'ima')).catch(() => {}); setTimeout(() => se('dahai', 0), 300); });
    d.append(g, ksel); return d;
  }
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, hiraku, { capture: true, passive: true }));
  const kakure = () => { if (document.visibilityState === 'hidden') yasumu(); else if (!zenbuKiri()) okiru(); };   // 戻った時に起こせなければ、次に触った時に起こす
  document.addEventListener('visibilitychange', kakure); addEventListener('pageshow', kakure); addEventListener('pagehide', yasumu);
  return { sa, yobi, agari: (r, tsumo) => yobi(r, tsumo ? 'ツモ' : 'ロン', 'win'), fuyu: (n) => se(n ? 'atari' : 'mekuru', 0), settei };
})(() => { try { return S && S.players && S.players.length === 3 ? S : null; } catch (e) { return null; } });   // app.js の S（今の場面）は、呼ぶ時に読む
OTO.settei();
window.OTO_ON = true;   // oto.js を読めなかった時は、app.js の側が黙って飛ばす
