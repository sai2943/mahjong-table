// 音と声（1.06.113）：鳴き・リーチ・和了・打牌の音をその場で合成し、声は koe/ の短い音を鳴らす。卓の進み方には触らない（鳴らせなくても対局は続く）
// app.js からの入口は4つ：OTO.sa（場面の差＝打牌）、OTO.yobi（席の知らせ）、OTO.agari（カットイン）、OTO.settei（設定の札）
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
  // 牌が当たる音：硬い面の短い響き＋卓の低い鳴り。k は強さ
  const hai = (c, o, t, k = 1, p = 1) => {
    hiss(c, o, t, 3600 * p, 1.2, 0.5 * k, 0.018);
    [[1780, 0.26, 0.045], [2930, 0.2, 0.032], [4710, 0.12, 0.02]].forEach(([f, v, d]) => tone(c, o, t, f * p, v * k, d));
    tone(c, o, t, 210 * p, 0.35 * k, 0.07, 'sine', 0.002, 120 * p);
  };
  const tatami = (c, o, t, k = 1) => { hai(c, o, t, 1.3 * k, 0.8); tone(c, o, t, 130, 0.8 * k, 0.22, 'sine', 0.002, 58); };   // 強く置く
  // はじく弦
  const gen = (c, o, t, f, v, d) => { tone(c, o, t, f, v, d, 'triangle'); tone(c, o, t, f * 2, v * 0.35, d * 0.5); tone(c, o, t, f * 3, v * 0.14, d * 0.25); };
  // 鐘
  const kane = (c, o, t, f, v, d) => [[1, 1, 1], [2.01, 0.5, 0.7], [2.76, 0.35, 0.5], [5.4, 0.16, 0.25]].forEach(([m, k, e]) => tone(c, o, t, f * m, v * k, d * e, 'sine', 0.003));
  const taiko = (c, o, t, v) => { tone(c, o, t, 150, v, 0.45, 'sine', 0.002, 52); hiss(c, o, t, 420, 0.8, v * 0.5, 0.05); };

  const S = {
    dahai: (c, o, t) => hai(c, o, t, 0.6),
    // ポン
    ponA: (c, o, t) => { hai(c, o, t, 0.9); hai(c, o, t + 0.075, 1.1, 0.9); gen(c, o, t + 0.08, 587, 0.5, 0.3); gen(c, o, t + 0.17, 880, 0.52, 0.5); },
    kan: (c, o, t) => { [0, 0.07, 0.14].forEach((d, i) => hai(c, o, t + d, 0.8 + i * 0.2, 1 - i * 0.07)); tatami(c, o, t + 0.24, 0.6); gen(c, o, t + 0.24, 440, 0.34, 0.5); gen(c, o, t + 0.33, 659, 0.34, 0.6); },
    nuki: (c, o, t) => { hai(c, o, t, 0.5, 1.1); kane(c, o, t + 0.04, 1319, 0.14, 0.45); },
    // リーチ
    riichiA: (c, o, t) => {   // 強打と鐘
      tatami(c, o, t, 0.8); kane(c, o, t + 0.05, 392, 0.34, 1.7); kane(c, o, t + 0.17, 587, 0.26, 1.6);
      [0.5, 0.56, 0.61, 0.65].forEach((d, i) => hai(c, o, t + d, 0.28 - i * 0.05, 1.5));   // 棒が転がる
    },
    open: (c, o, t) => {
      tatami(c, o, t, 0.8); [0, 1, 2, 3, 4].forEach((i) => hai(c, o, t + 0.16 + i * 0.045, 0.45, 0.95 + i * 0.05));   // 牌を倒す
      [392, 494, 587, 784, 988].forEach((f, i) => kane(c, o, t + 0.18 + i * 0.07, f, 0.17, 1.4));
    },
    ron: (c, o, t) => { taiko(c, o, t, 0.9); [294, 440, 587, 880].forEach((f) => kane(c, o, t + 0.05, f, 0.17, 1.9)); taiko(c, o, t + 0.2, 0.6); },
    tsumo: (c, o, t) => { tatami(c, o, t, 0.9); [523, 659, 784, 1047].forEach((f, i) => kane(c, o, t + 0.08 + i * 0.055, f, 0.17, 1.8)); },
  };


  // 場の音：ゆっくりした4つの和音。リーチが入ると、低い拍と刻みが重なり、和音が暗くなる
  const FUDAN = [[220, 262, 330, 392], [175, 220, 262, 330], [147, 220, 262, 349], [165, 208, 294, 392]];
  const REACH = [[220, 262, 311, 392], [208, 262, 311, 392], [175, 208, 262, 349], [165, 208, 247, 349]];
  const HAKU = 60 / 76;
  function haku(c, o, t, n, reach) {   // n 拍めの分を置く
    const w = (reach ? REACH : FUDAN)[Math.floor(n / 4) % 4], b = n % 4;
    if (b === 0) w.forEach((f, i) => tone(c, o, t + i * 0.03, f, 0.075, HAKU * 4.2, 'sine', 0.25));
    if (b === 2 || (n % 8 === 5)) gen(c, o, t + (n % 8 === 5 ? HAKU / 2 : 0), w[1 + (n * 7) % 3] * 2, 0.055, 1.3);
    if (reach) {
      [0, HAKU / 2].forEach((d, i) => tone(c, o, t + d, w[0], i ? 0.09 : 0.18, 0.24, 'triangle', 0.004));
      [0, 0.5].forEach((d) => hiss(c, o, t + (d + 0.5) * HAKU, 6500, 1, 0.045, 0.05));
      if (b === 0) tone(c, o, t, 82, 0.4, 0.3, 'sine', 0.003, 48);
    }
  }

  // ---- ここから下が、アプリとのつなぎ。音を差し替える時は、上の S と場の音、koe/ の中身、次の3つの表だけを直す ----
  // 声：人物ごとに、ある語だけ書く。無い語・無い人は効果音だけ（レイは仮の声）
  const KOE = { rei: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'], koko: ['pon', 'kan', 'riichi', 'open', 'ron', 'tsumo'] };
  const GO = { 'ポン': 'pon', 'カン': 'kan', '北': 'kita', 'リーチ': 'riichi', 'オープンリーチ': 'open', 'ロン': 'ron', 'ツモ': 'tsumo' };
  const NE = window.ZAN_SITE || '';   // ザンのページは、1つ上の oto.js と koe/ を一緒に使う
  const KEY = 'tsuki.oto.v1', MAE = 'rocket5_oto';   // MAE は 1.06.113 の名前（読むだけ）。ザンのページは tsuki. の名前だけ書ける。中身は   // {se, koe, ba}：0〜3（0＝切）。効果音・声・場の音は別々
  let v = { se: 2, koe: 2, ba: 2 };
  try { const o = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(MAE) || 'null'); if (o) ['se', 'koe', 'ba'].forEach((k) => { if ([0, 1, 2, 3].includes(o[k])) v[k] = o[k]; }); } catch (e) { /* 読めない時は標準 */ }
  const RYO = [0, .3, .75, 1.1], BRYO = [0, .14, .3, .6];
  let c = null, seG, koG, baG, ima = null, saigo = {}, tick = 0, next = 0, ban = 0;
  const buf = {}; let dame = 0;   // dame＝声を読めなかった回数。12回で諦める
  const vol = () => { if (!c) return; seG.gain.setTargetAtTime(RYO[v.se], c.currentTime, .02); koG.gain.setTargetAtTime(RYO[v.koe] * 1.2, c.currentTime, .02); baG.gain.setTargetAtTime(BRYO[v.ba], c.currentTime, .15); };
  // iPhone は、指で触るまで音を出せない。触った時に開き、電話や画面の切り替えで止まった後も、次に触った時に起こす
  function hiraku() {
    if (!v.se && !v.koe && !v.ba) { if (c && c.state === 'running') { const p = c.suspend(); if (p) p.catch(() => {}); } return; }   // 全部切なら音の口も休ませる
    try {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        if (navigator.audioSession) navigator.audioSession.type = 'ambient';   // ほかの音楽を止めない。マナーモードでは鳴らない
        c = new A({ latencyHint: 'interactive' });
        const k = c.createDynamicsCompressor(); k.threshold.value = -10; k.ratio.value = 6; k.connect(c.destination);
        seG = c.createGain(); koG = c.createGain(); baG = c.createGain(); seG.gain.value = koG.gain.value = baG.gain.value = 0; seG.connect(k); koG.connect(k); baG.connect(k); vol(); yomu();
      }
      if (c.state !== 'running') { const p = c.resume(); if (p) p.catch(() => {}); }
      baKae();
    } catch (e) { c = null; }
  }
  // 場の音：卓を見ている間だけ、1拍ずつ先に置く。だれかがリーチすると暗い和音と刻みに替わる
  const taku = () => { const l = document.getElementById('lobby'); return !(l && l.classList.contains('on')) && GAME(); };
  function baKae() {
    if (!v.ba || !c) { clearInterval(tick); tick = 0; return; }
    if (tick) return;
    next = 0; ban = 0;
    tick = setInterval(() => {
      if (!dete()) return;
      const s = taku();
      if (!s) { ban = 0; return; }
      if (next < c.currentTime) next = c.currentTime + .05;
      while (next < c.currentTime + .35) { try { haku(c, baG, next, ban++, s.status !== 0 && s.players.some((p) => p.riichi)); } catch (e) { /* 次の拍から */ } next += HAKU; }
    }, 90);
  }
  function yomu() {
    if (!c || !v.koe) return;
    for (const h of Object.keys(KOE)) for (const w of KOE[h]) {
      const f = h + '_' + w;
      if (buf[f]) continue;
      buf[f] = 1;
      fetch(NE + 'koe/' + f + '.mp3?v=' + (window.SITE_VER || '')).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then((a) => new Promise((y, n) => { const q = c.decodeAudioData(a, y, n); if (q && q.catch) q.catch(() => {}); })).then((b) => { buf[f] = b; }).catch(() => { if (++dame < 12) delete buf[f]; });
    }
  }
  const dete = () => c && c.state === 'running' && document.visibilityState !== 'hidden';
  const pan = (r) => { if (!r || !c.createStereoPanner) return seG; const p = c.createStereoPanner(); p.pan.value = r === 1 ? .55 : -.55; p.connect(seG); setTimeout(() => p.disconnect(), 4000); return p; };   // 下家は右、上家は左から
  function se(k, r) {
    if (!dete() || !v.se || !S[k]) return;
    const n = c.currentTime;
    if (n - (saigo[k] || -9) < .06) return;   // ダブロンなど、同じ音は1回だけ
    saigo[k] = n;
    try { S[k](c, pan(r), n + .01); } catch (e) { /* 鳴らせなくても続ける */ }
  }
  function koe(r, w) {
    if (!dete() || !v.koe || !r) return;   // 自分の席は声を出さない
    const id = (typeof CHARS !== 'undefined' && CHARS[r] || {}).id, b = buf[id + '_' + w];
    if (!b || !b.duration) { yomu(); return; }
    const n = c.currentTime, s = c.createBufferSource(); let t = n + .09;
    if (ima && ima.end > n) { if (n - ima.at < .15) t = ima.end + .04; else try { ima.s.stop(n + .03); } catch (e) { /* 終わっていた */ } }   // 同時なら順に、後から来た声は前の声を止めて出す
    s.buffer = b; s.connect(koG); s.start(t); ima = { s, at: n, end: t + b.duration };
  }
  const na = (t) => GO[String(t).replace(/\n/g, '')];
  const SE = { pon: 'ponA', kan: 'kan', kita: 'nuki', riichi: 'riichiA', open: 'open', ron: 'ron', tsumo: 'tsumo' };
  function yobi(r, text, cls) { const w = na(text); if (w) { se(SE[w], r); koe(r, w); } else if (/pull/.test(cls || '')) se('nuki', r); }   // 春夏秋冬は声なし、抜いた音だけ
  // 前の場面と比べて、河が増えていれば打牌の音（1回の差で1つだけ）
  function sa(a, b) { try { for (let i = 0; i < 3; i++) if (a.players[i].river && b.players[i].river.length > a.players[i].river.length) { se('dahai', rel(i)); return; } } catch (e) { /* 局の初め */ } }
  function settei() {
    const box = document.getElementById('otoset');
    if (!box) return;
    box.replaceChildren(...[['se', '効果音', '打牌・鳴き・リーチ・和了'], ['koe', '声', '相手の掛け声。レイの声は仮'], ['ba', '場の音', '対局中に小さく流れ、リーチで曲が替わる']].map(([k, n, m]) => {
      const d = document.createElement('div'); d.className = NE ? 'field' : 'sxr';
      d.innerHTML = NE ? `<span>${n}（${m}）</span>` : `<span class="g"><b>${n}</b><small>${m}</small></span>`;
      const g = document.createElement('div'); g.className = NE ? 'segs' : 'sg'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', n);
      ['切', '小', '中', '大'].forEach((t, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = (NE ? 'seg ' : '') + (v[k] === i ? 'on' : ''); b.setAttribute('aria-pressed', v[k] === i);
        b.addEventListener('click', () => { v[k] = i; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* この画面の間だけ */ } hiraku(); yomu(); if (c) { vol(); baKae(); } settei(); if (i && k !== 'ba') setTimeout(() => (k === 'se' ? se('ponA', 0) : koe(2, 'pon')), 60); });
        g.append(b); });
      d.append(g); return d;
    }));
  }
  ['pointerup', 'click', 'keydown'].forEach((e) => document.addEventListener(e, hiraku, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!c) return; const p = document.visibilityState === 'hidden' ? c.suspend() : v.se || v.koe || v.ba ? c.resume() : null; if (p) p.catch(() => {}); });   // 戻った時に起こせなければ、次に触った時に起こす
  return { sa, yobi, agari: (r, tsumo) => yobi(r, tsumo ? 'ツモ' : 'ロン', 'win'), settei };
})(() => { try { return S && S.players && S.players.length === 3 ? S : null; } catch (e) { return null; } });   // app.js の S（今の場面）は、呼ぶ時に読む
OTO.settei();
window.OTO_ON = true;   // oto.js を読めなかった時は、app.js の側が黙って飛ばす
