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
    pon: (c, o, t) => { oku(c, o, t, 1, 1.12, 1); oku(c, o, t + 0.115, 1.3, 0.92, 1.9); },   // コッ・タン
    kan: (c, o, t) => { oku(c, o, t, 1, 1, 1); oku(c, o, t + 0.085, 1, 0.92, 1); oku(c, o, t + 0.19, 1.4, 0.74, 2.4); },   // コトトン
    nuki: (c, o, t) => { hai(c, o, t, 1, 1.3); hai(c, o, t + 0.03, 1.5, 1.18); },   // カチッ
    riichi: (c, o, t) => { sengen(c, o, t); kane(c, o, t + 0.03, 784, 0.24, 0.55); ki(c, o, t + 0.24, 0.75, 1.75, 0.8); ki(c, o, t + 0.31, 0.3, 1.9, 0.6); },   // 宣言牌、鐘、点棒
    open: (c, o, t) => { sengen(c, o, t); kane(c, o, t + 0.03, 784, 0.24, 0.55); [0, 1, 2, 3, 4, 5].forEach((i) => hai(c, o, t + 0.2 + i * 0.05, 0.75 - (i % 2) * 0.15, 0.92 + i * 0.03)); },   // 牌が順に倒れる
    ron: (c, o, t) => { oku(c, o, t, 1.2, 0.75, 1.8); kane(c, o, t + 0.01, 392, 0.24, 0.6); kane(c, o, t + 0.01, 587, 0.24, 0.6); },
    tsumo: (c, o, t) => { ki(c, o, t, 0.8, 0.85, 1.6); kane(c, o, t + 0.01, 523, 0.24, 0.65, 0.014); kane(c, o, t + 0.07, 659, 0.24, 0.6, 0.014); },
    mekuru: (c, o, t) => { hiss(c, o, t, 1500, 0.7, 0.16, 0.07, 0.03, 2600); ki(c, o, t + 0.11, 0.7, 1.1, 0.9); },   // 冬：端を起こす擦れと、置く音
    atari: (c, o, t) => { S.mekuru(c, o, t); kane(c, o, t + 0.12, 988, 0.24, 0.8); },
  };
  // 店の響き：板張りの部屋の、0.16秒で消える反射
  const hibiki = (c) => {
    const n = Math.floor(c.sampleRate * 0.16), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), z = noise(c).getChannelData(0); let y = 0;
    for (let i = 0; i < n; i++) { y += 0.3 * (z[i] - y); d[i] = i < c.sampleRate * 0.006 ? 0 : y * Math.exp(-6 * i / n); }
    const v = c.createConvolver(); v.buffer = b; return v;
  };
  // 前の曲：ゆっくりした4つの和音。設定で選んだ時と、曲の音声（koe/kyoku.mp3）を読めなかった時に、その場で合成する
  const WA = [[220, 262, 330, 392], [175, 220, 262, 330], [147, 220, 262, 349], [165, 208, 294, 392]], HAKU = 60 / 76;
  function haku(c, o, t, n) {   // n 拍めの分を置く
    const w = WA[Math.floor(n / 4) % 4];
    if (n % 4 === 0) w.forEach((f, i) => tone(c, o, t + i * 0.03, f, 0.075, HAKU * 4.2, 'sine', 0.25));
    if (n % 4 === 2 || n % 8 === 5) tone(c, o, t + (n % 8 === 5 ? HAKU / 2 : 0), w[1 + (n * 7) % 3] * 2, 0.05, 1.3, 'triangle', 0.006);
  }

  // ---- ここから下が、アプリとのつなぎ。音を差し替える時は、上の S・曲、koe/ の中身、次の3つの表だけを直す ----
  // 声：人物ごとに、ある語だけ書く。無い語・無い人は効果音だけ（レイは仮の声）
  const KOE = { rei: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'], koko: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'] };
  // 効果音の音声（koe/se_*.mp3）。打牌は3つを順に使う。ここに無い物（冬）は、上の S で合成する
  const NAMA = { dahai: ['se_dahai1', 'se_dahai2', 'se_dahai3'], pon: ['se_pon'], kan: ['se_kan'], nuki: ['se_kita'], riichi: ['se_riichi'], open: ['se_open'], ron: ['se_ron'], tsumo: ['se_tsumo'] };
  const GO = { 'ポン': 'pon', 'カン': 'kan', '北': 'kita', 'リーチ': 'riichi', 'オープンリーチ': 'open', 'ロン': 'ron', 'ツモ': 'tsumo' };
  const NE = window.ZAN_SITE || '';   // ザンのページは、1つ上の oto.js と koe/ を一緒に使う
  const KEY = 'tsuki.oto.v1', MAE = 'rocket5_oto';   // MAE は 1.06.113 の名前（読むだけ）。ザンのページは tsuki. の名前だけ書ける。中身は {se, koe, kyoku}：0〜3（0＝切）で、別々に選べる
  const KO = ['se', 'koe', 'kyoku'], v = { se: 2, koe: 2, kyoku: 2, uta: 0 };   // uta：曲の種類。0＝新しい曲（音声）、1＝前の曲（合成）
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(MAE) || 'null'); if (o) KO.forEach((k) => { if ([0, 1, 2, 3].includes(o[k])) v[k] = o[k]; });
    if (o && o.uta === 1) v.uta = 1;
    // 前の版の設定：1.06.117 までは曲の音量が ba。1.06.119 は曲が初めから切で、選んだ切と区別できないので、全部切の人のほかは標準にする
    if (o && !o.han) { if (!('kyoku' in o)) v.kyoku = [0, 1, 2, 3].includes(o.ba) ? o.ba : 2; else if (!v.kyoku && (v.se || v.koe || o.ba)) v.kyoku = 2; }
  } catch (e) { /* 読めない時は標準 */ }
  const RYO = [0, .3, .75, 1.1], KRYO = [0, .14, .3, .6];
  let c = null, seG, koG, kyG, hiku, ima = null, mae = null, owari = 0, saigo = {}, tick = 0, next = 0, ban = 0;
  const buf = {}; const dame = {};   // dame＝音ごとの、読めなかった回数。5秒・10秒・20秒…と空けて（長くて1分）、12回まで取り直す
  const vol = () => { if (!c) return; seG.gain.setTargetAtTime(RYO[v.se], c.currentTime, .02); koG.gain.setTargetAtTime(RYO[v.koe] * 1.2, c.currentTime, .02); kyG.gain.setTargetAtTime(KRYO[v.kyoku], c.currentTime, .15); };
  const zenbuKiri = () => KO.every((k) => !v[k]);
  // 出口：大きい所をならし、最後に山を丸める。何が重なっても 0.97 を超えない（圧縮器だけでは、音の頭が間に合わずに割れていた）
  function deguchi(c) {
    const k = c.createDynamicsCompressor(), g = c.createGain(), w = c.createWaveShaper(), n = 4096, HABA = 3, x = new Float32Array(n + 1);
    k.threshold.value = -10; k.ratio.value = 6; g.gain.value = .85 / HABA;
    for (let i = 0; i <= n; i++) { const a = (i / n * 2 - 1) * HABA, b = Math.abs(a); x[i] = Math.sign(a) * (b < .7 ? b : .7 + .27 * Math.tanh((b - .7) / .27)); }
    w.curve = x; k.connect(g).connect(w).connect(c.destination); return k;
  }
  // iPhone は、指で触るまで音を出せない。触った時に開き、電話や画面の切り替えで止まった後も、次に触った時に起こす
  function hiraku() {
    if (zenbuKiri()) { if (c && c.state === 'running') { const p = c.suspend(); if (p) p.catch(() => {}); } return; }   // 全部切なら音の口も休ませる
    try {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';   // ほかの音楽を止めない。マナーモードでは鳴らない
        c = new A({ latencyHint: 'interactive' });
        const k = deguchi(c);
        [seG, koG, kyG, hiku] = KO.concat('').map(() => c.createGain()); [seG, koG, kyG].forEach((g) => { g.gain.value = 0; });
        seG.connect(k); koG.connect(k); kyG.connect(hiku); hiku.connect(k); seG.connect(hibiki(c)).connect(k); vol(); yomu();
      }
      if (c.state !== 'running') { const p = c.resume(); if (p) p.catch(() => {}); }
      baKae();
    } catch (e) { c = null; }
  }
  // 曲：卓を見ている間だけ。音声を1周（MAWARI 秒）ごとに重ねて置き、つなぎ目を作らない。声と効果音を読み終えてから読むので、対局は待たせない
  const taku = () => { const l = document.getElementById('lobby'); return !(l && l.classList.contains('on')) && !!GAME(); };
  const MAWARI = 50.66, KYOKU = .22;   // KYOKU＝音声の大きさを、前の曲にそろえる倍率
  let kyoku = null;   // 今の1周 { g, L：鳴らしている音 }
  function kyokuTome() {
    if (!kyoku) return;
    const { g, L } = kyoku, n = c.currentTime; kyoku = null;
    g.gain.setTargetAtTime(0, n, .15); L.forEach((s) => { try { s.stop(n + 1); } catch (e) { /* 終わっていた */ } }); setTimeout(() => g.disconnect(), 1500);
  }
  function kyokuOku(b, t) {
    if (!kyoku) { const g = c.createGain(); g.gain.value = KYOKU; g.connect(kyG); kyoku = { g, L: [] }; }
    const s = c.createBufferSource(), k = kyoku; s.buffer = b; s.connect(k.g); s.onended = () => { k.L = k.L.filter((x) => x !== s); s.disconnect(); }; s.start(t); k.L.push(s);
  }
  function baKae() {
    if (!c) return;
    if (!v.kyoku) { clearInterval(tick); tick = 0; kyokuTome(); return; }
    if (tick) return;
    next = 0; ban = 0;
    tick = setInterval(() => {
      if (!dete()) return;
      if (!taku()) { ban = 0; next = 0; kyokuTome(); return; }
      const b = buf.kyoku, n = c.currentTime, yomeru = !v.uta && b && b.duration;
      if (!v.uta && !yomeru && !kyDame) { kyokuYomu(); return; }   // 読めるまでは鳴らさない
      if (next < n) next = n + .05;
      try {
        if (yomeru) { if (next < n + .35) { kyokuOku(b, next); next += MAWARI; } } else while (next < n + .35) { haku(c, kyG, next, ban++); next += HAKU; }
      } catch (e) { next = n + 1; }
    }, 90);
  }
  // 曲を読む。先に声と効果音を読み終える（10秒待っても終わらなければ読む）。失敗したら、その回は合成の曲で代わりにする
  let kyDame = false, kyKara = 0;
  function kyokuYomu() {
    if (buf.kyoku) return;
    if (!kyKara) kyKara = Date.now();
    if (Date.now() - kyKara < 10000 && Object.values(buf).some((b) => b === 1)) return;
    buf.kyoku = 1; toru('kyoku').catch(() => { kyDame = true; });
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
  const dete = () => c && c.state === 'running' && document.visibilityState !== 'hidden';
  const pan = (r) => { if (!r || !c.createStereoPanner) return seG; const p = c.createStereoPanner(); p.pan.value = r === 1 ? .55 : -.55; p.connect(seG); setTimeout(() => p.disconnect(), 4000); return p; };   // 下家は右、上家は左から
  // 効果音。鳴き・リーチ・和了は1つずつ：次が来たら、前の残りは消す（重ねて大きくしない）
  function se(k, r) {
    if (!dete() || !v.se || !S[k]) return;
    const n = c.currentTime;
    if (n - (saigo[k] || -9) < .06) return;   // ダブロンなど、同じ音は1回だけ
    saigo[k] = n;
    try {
      const g = c.createGain(); g.connect(pan(r)); setTimeout(() => g.disconnect(), 4000);
      if (k !== 'dahai') { if (mae) mae.gain.setTargetAtTime(0, n, .02); mae = g; }
      if (k === 'riichi' || k === 'open') hiite(n, n + 1.1, .12);
      const L = NAMA[k], b = L && buf[L[nan++ % L.length]];
      if (b && b.duration) { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(n + .01); } else { S[k](c, g, n + .01); if (L) yomu(); }   // まだ読めていない時は、その場で合成し、取り直す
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
    if (w === 'ron' || w === 'tsumo') { koe(r, w); clearTimeout(owari); owari = setTimeout(() => { if (taku()) se(w, r); }, c && ima ? Math.max(0, (ima.end - c.currentTime) * 1000) : 0); return; }
    if (w) { se(SE[w], r); koe(r, w); } else if (/pull/.test(cls || '')) se('nuki', r);   // 春夏秋冬は声なし、抜いた音だけ
  }
  // 前の場面と比べて、河が増えていれば打牌の音（1回の差で1つだけ）
  function sa(a, b) { try { for (let i = 0; i < 3; i++) if (a.players[i].river && b.players[i].river.length > a.players[i].river.length) { se('dahai', rel(i)); return; } } catch (e) { /* 局の初め */ } }
  function settei() {
    const box = document.getElementById('otoset');
    if (!box) return;
    box.replaceChildren(...[['se', '効果音', '打牌・鳴き・リーチ・和了'], ['koe', '声', '相手の掛け声。レイの声は仮'], ['kyoku', '曲', '対局中に小さく流れ、声の間は引く'], ['uta', '曲の種類', '対局中に押すと、すぐ替わる', ['新しい曲', '前の曲']]].map(([k, n, m, kotoba]) => {
      const d = document.createElement('div'); d.className = NE ? 'field' : 'sxr';
      d.innerHTML = NE ? `<span>${n}（${m}）</span>` : `<span class="g"><b>${n}</b><small>${m}</small></span>`;
      const g = document.createElement('div'); g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n);
      (kotoba || ['切', '小', '中', '大']).forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = (NE ? 'seg ' : '') + (v[k] === i ? 'on' : ''); b.setAttribute('aria-pressed', v[k] === i);
        b.addEventListener('click', () => { if (k === 'uta' && v.uta !== i && c) { kyokuTome(); next = 0; ban = 0; } v[k] = i; try { localStorage.setItem(KEY, JSON.stringify({ ...v, ba: 0, han: 121 })); } catch (e) { /* この画面の間だけ */ } hiraku(); yomu(); if (c) { vol(); baKae(); } settei(); if (i && (k === 'se' || k === 'koe')) setTimeout(() => (k === 'se' ? se('pon', 0) : koe(2, 'pon')), 60); });
        g.append(b); });
      d.append(g); return d;
    }));
  }
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, hiraku, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!c) return; const p = document.visibilityState === 'hidden' ? c.suspend() : zenbuKiri() ? null : c.resume(); if (p) p.catch(() => {}); });   // 戻った時に起こせなければ、次に触った時に起こす
  return { sa, yobi, agari: (r, tsumo) => yobi(r, tsumo ? 'ツモ' : 'ロン', 'win'), fuyu: (n) => se(n ? 'atari' : 'mekuru', 0), settei };
})(() => { try { return S && S.players && S.players.length === 3 ? S : null; } catch (e) { return null; } });   // app.js の S（今の場面）は、呼ぶ時に読む
OTO.settei();
window.OTO_ON = true;   // oto.js を読めなかった時は、app.js の側が黙って飛ばす
