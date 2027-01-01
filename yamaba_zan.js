// ザンと DUO の、局と半荘の終わりの見せ場。役、点と月、点の動き、着順の順に出す。両方のページが ../yamaba_zan.js として読む（形は yamaba_zan.css）
//   数字と字は zan_gamen.js が先に全部描く。ここでは、描いてある物を隠して順に見せるだけで、計算はしない。終わった時の字は、必ず元の字に戻す
//   無い時・動きを減らす設定の時・一度見た画面では、初めから全部見える
window.ZYAMA = (() => {
  const RANK = { 満貫: 1, 跳満: 2, 倍満: 3, 三倍満: 4 };
  const shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const E = (cls, t, tag) => { const e = document.createElement(tag || 'div'); e.className = cls; if (t !== undefined) e.textContent = t; return e; };
  const oto = (k, ...a) => { if (window.OTO_ON && OTO[k]) OTO[k](...a); }, mieru = (z) => z.getClientRects().length > 0;   // 音（oto.js）。画面を閉じた後は鳴らさない
  const mita = new Set();   // もう見せた画面（「卓を見る」から戻った時は、動かさない）
  let ima = null;           // 今の見せ場：{ z, L：[[時刻, すること]], T：予約 }
  const rank = (w) => (w.yakuman || w.han >= 13 ? 5 : RANK[w.rank] || 0);
  const tsuki = (k) => (window.YAMA && YAMA.tsuki ? YAMA.tsuki(YAMA.MICHI[k]) : null);

  // 自分のアガリか、相手のアガリか
  function tsukuru(z, v, w) {
    if (!w) return;
    z.classList.add(w.seki === v.jibun ? 'jibun' : 'hoka');
  }
  function tsukuruHan(z, v) { const m = tsuki([5, 2, 1][v.juni.indexOf(v.jibun)]); if (m) z.querySelector('.ztop').prepend(m); }   // 自分の着順の月

  const kaku = (e, x) => { e.firstChild.data = x; if (e.kaku) e.kaku(); };   // 字を絵に差し替えている時は、絵も書き直す
  function kazoe(e, a, b, ms) {   // a から b へ数え上げる。最後は元の字
    const moto = e.dataset.moto, plus = /^\+/.test(moto), t0 = performance.now(), me = ima;
    const f = () => { if (ima !== me || !ima) return; const p = Math.min(1, (performance.now() - t0) / ms), n = p < 1 ? Math.round((a + (b - a) * (1 - (1 - p) ** 3)) / 100) * 100 : b; if (p >= 1) { kaku(e, moto); return; } kaku(e, (n < 0 ? '−' : plus ? '+' : '') + Math.abs(n).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2')); requestAnimationFrame(f); }; f();
  }
  // 払う人からもらう人へ、点棒が動く。通り道は席の札の外（横は札の上の隙間、縦は左の余白）なので、字には重ならない
  function tenbou(z, S, d) {
    const basho = (e) => { let x = 0, y = 0; for (let q = e; q && q !== z; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; };   // 縦では画面ごと回しているので、見た目の位置（getBoundingClientRect）は使わない
    const R = S.map(basho), tate = z.classList.contains('tate'), katsu = [0, 1, 2].filter((i) => d[i] > 0); if (!katsu.length) return;
    const naka = (r) => (tate ? r.y + r.h / 2 : r.x + r.w / 2), yoko = tate ? Math.min(...R.map((r) => r.x)) - 7 : Math.min(...R.map((r) => r.y)) - 5;
    const hon = (i) => Math.min(6, Math.max(1, Math.ceil(-d[i] / 4000))), harau = [0, 1, 2].filter((i) => d[i] < 0);
    if (mieru(z) && harau.length) { oto('tenbou', Math.max(...harau.map(hon)), .45, .06); const t0 = performance.now(), miru = () => { if (!mieru(z)) oto('chipTome'); else if (performance.now() - t0 < 900) requestAnimationFrame(miru); }; miru(); }   // 着く時刻：下の520ミリ秒の、消え始める所
    harau.forEach((i) => {
      const n = hon(i);
      for (let k = 0; k < n; k++) {
        const b = E('ztb' + (tate ? ' ta' : '')), a = naka(R[i]), c = naka(R[katsu[k % katsu.length]]), at = (x) => (tate ? `translate(${yoko}px, ${x}px) translate(-50%, -50%)` : `translate(${x}px, ${yoko}px) translate(-50%, -50%)`);
        z.append(b); const q = b.animate([{ transform: at(a), opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { transform: at(c), opacity: 0 }], { duration: 520, delay: k * 60, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'both' }); q.onfinish = () => b.remove();
      }
    });
  }

  // 見せ場を始める。L＝[[時刻, すること, 隠しておく部品]]
  function hajime(z, key, L, yoin = 720) {
    tomeru(); if (mita.has(key) || shizuka()) return; if (mita.size > 60) mita.clear(); mita.add(key);
    ima = { z, T: [] }; const me = ima; let owari = 0;
    L.forEach(([t, fn, K]) => { (K || []).forEach((e) => e && e.classList.add('zmada')); owari = Math.max(owari, t); });
    me.L = L; L.forEach(([t, fn, K]) => me.T.push(setTimeout(() => { if (ima !== me) return; (K || []).forEach((e) => e && e.classList.remove('zmada')); if (fn) fn(); }, t)));
    me.T.push(setTimeout(() => { if (ima === me) tomeru(); }, owari + yoin));
    z.addEventListener('click', (e) => { if (ima === me && !e.target.closest('button')) tomeru(true); });   // 地を押すと、残りを全部出す
  }
  function tomeru(oshita) {   // 残りを全部出して終わる。oshita＝押されて終わる時（点棒の音の残りも止める）
    if (!ima) return; if (oshita) oto('chipTome'); const { z, T } = ima; ima = null; T.forEach(clearTimeout);
    z.querySelectorAll('.zmada').forEach((e) => e.classList.remove('zmada')); z.querySelectorAll('.ztb').forEach((e) => e.remove());
    z.querySelectorAll('[data-moto]').forEach((e) => kaku(e, e.dataset.moto));
  }
  // 「次へ」を押した時。見せ場の途中なら、全部出すだけで進まない（真を返す）
  function osu(z) { if (!ima || ima.z !== z || !z.isConnected) return false; const sunda = ima.suji && performance.now() > ima.suji; tomeru(true); return !sunda; }   // suji＝点を数え終わる時刻。過ぎていれば、点棒が残っていても進む

  const oboe = (e) => { e.dataset.moto = e.firstChild.data; return e; };
  const ji = (e, n) => { e.firstChild.data = (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'); };
  // 点が動く前の着順（同じ点は、起家に近い方が上。zan_gamen.js の jun と同じ）
  const chaku = (v, t) => { const k = v.kiya === undefined ? 0 : v.kiya, L = [0, 1, 2].sort((a, b) => t[b] - t[a] || (a - k + 3) % 3 - (b - k + 3) % 3); return (i) => `${L.indexOf(i) + 1}着`; };
  // 声に渡す申告：画面に出ている字から読む。mai＝枚数（1人ぶん）、hon＝何本場か（小さい「1本場 +1000」）、ten＝本場を足す前の点（大きい点から、小さい字の「+」の分を引く。'6000o'＝6000オール、'3000_5000'、'12000'）
  function shinkoku(Q) {
    const su = (x) => Number(String(x).replace(/[^0-9]/g, '')), h = /^(\d+)本場 \+([\d,]+)/.exec((Q('.tn .hb')[0] || {}).textContent || ''), ten = Q('.tn .sn').map((e) => su(e.dataset.moto || e.firstChild.data) - (h ? su(h[2]) : 0));
    return { mai: su((Q('.tn .sm')[0] || { firstChild: { data: 0 } }).firstChild.data), hon: h ? Number(h[1]) : 0, ten: ten.join('_') + (Q('.tn .si .sj').some((e) => e.firstChild.data === 'オール') ? 'o' : '') };
  }
  // 局の終わり。w＝アガリ（流局は無し）、saigo＝この局の最後の頁か
  function kyoku(z, v, w, page, saigo) {
    const key = ['k', v.name, v.honba, page, v.ato.join(), v.kiya].join('/'), Q = (s) => [...z.querySelectorAll(s)], L = [], S = Q('.sk .s'), seki = [0, 1, 2].map((d) => (v.jibun + d) % 3), P = Q('.sk .s .p'), M = Q('.sk .s .m');
    const mae = seki.map((i) => v.ato[i] - v.ugoki[i]), J = Q('.sk .s .j'), cm = chaku(v, [0, 1, 2].map((i) => v.ato[i] - v.ugoki[i])), maeni = () => { P.forEach((e, i) => ji(e, mae[i])); J.forEach((e, i) => { e.firstChild.data = cm(seki[i]); }); };
    if (!saigo) { maeni(); S.forEach((e, i) => e.classList.toggle('up', seki[i] === w.seki)); M.forEach((e) => { e.style.visibility = 'hidden'; }); }   // ダブロンの1人め：持ち点は、2人めの後にまとめて動く
    let t = w || Q('.sk .tp').length ? 120 : 0;   // 点とチップの動きだけの画面は、待たせずに動かす
    if (w) {
      const k = rank(w), li = Q('.yk li'), d = Math.min(k ? 110 : 70, 900 / Math.max(1, li.length)), num = Q('.tn .sn').map(oboe), naga = k >= 4 ? 900 : k ? 520 : 260;   // 申告の1行の点（子のツモは2つ）
      li.forEach((e, i) => L.push([t + i * d, null, [e]])); t += li.length * d + 120;
      L.push([t, () => { if (mieru(z) && window.AKOE) AKOE.na({ me: w.seki === v.jibun, seki: w.seki, na: v.seki[w.seki], dan: k, kazoe: !w.yakuman && w.han >= 13, bai: w.yakuman | 0, tsumo: !!w.tsumo, oya: v.oya === w.seki, ...shinkoku(Q) }); }, Q('.ztop .hr, .tn .mei')]); t += k ? 160 : 80;   // 声の口：名前（跳満など）が出た瞬間。dan＝0 満貫未満、1 満貫、2 跳満、3 倍満、4 三倍満、5 役満から。mai・hon・ten＝画面の申告（shinkoku）。止めるのは zan_gamen.js（AKOE.tome）
      L.push([t, () => num.forEach((e) => { e.style.minWidth = `${(e.offsetWidth / parseFloat(getComputedStyle(e).fontSize)).toFixed(3)}em`; kazoe(e, 0, Number(e.dataset.moto.replace(/[^0-9]/g, '')), naga); }), Q('.tn .sin')]); t += naga + 60;
      const me = w.seki === v.jibun; if (me ? k : k >= 3) L.push([t - 50, () => { if (mieru(z)) oto('goukei', me); }]);   // 点が出そろった時の音。鳴らすアガリは五等と同じ：自分は満貫から、相手は倍満から
      L.push([t, () => Q('.tn .sin').forEach((e) => e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)', filter: 'brightness(1.25)', offset: .35 }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' })), Q('.tn .sg')]);   // 言い切った所で、申告の1行が1度だけ光る
    } else if (Q('.sk .tp').length) { L.push([t, null, Q('.sk .tp')]); t += 420; }
    if (saigo) {
      P.forEach(oboe); J.forEach(oboe); const c = seki.map((i) => v.ugoki[i]);
      L.push([t, () => { P.forEach((e, i) => { if (c[i]) kazoe(e, mae[i], v.ato[seki[i]], 560); }); const me = ima, narabu = () => { if (ima !== me || !ima) return; const T = [], n = (e) => Number(e.firstChild.data.replace('−', '-').replace(/,/g, '')); P.forEach((e, i) => { T[seki[i]] = n(e); }); const c1 = chaku(v, T); J.forEach((e, i) => { e.firstChild.data = c1(seki[i]); }); requestAnimationFrame(narabu); }; requestAnimationFrame(narabu); tenbou(z, S, c); }, M]);   // 着順は、いま出ている点に合わせて、数えながら入れ替わる
    }
    hajime(z, key, L, w ? 0 : 720); if (ima && saigo) maeni(); if (ima && !w) ima.suji = performance.now() + t + 580;
  }
  // 半荘の終わり。3着から順に、最後に1着
  // 半荘の終わりの表で、着順を決めた点（大きい字）の下に添える、精算した後の点。着順を決めた後に、飛んだ人の点を0点にし、その分をトップから引く。残った供託はトップへ（sim/src/rule.h の finish）
  //  文を替えるのはここだけ（ザンと DUO で共通）。1つずつ短い札にして、間は見た目で空ける。正負は符号で。最後が終わりの点
  const SEISAN = { fusoku: (f) => `不足−${f}`, kyotaku: (k) => `供託+${k}`, owari: (t) => `${t}点`, tobi: (t) => `精算では${t}点` };
  function seisan(v, i, ten) {
    const a = v.tenMae, b = v.ten; if (!a || a[i] === b[i]) return [];
    if (i !== v.juni[0]) return [SEISAN.tobi(ten(b[i]))];
    const f = [0, 1, 2].reduce((n, s) => n + (a[s] < 0 && b[s] === 0 ? -a[s] : 0), 0), k = b[i] - a[i] + f;
    return [f ? SEISAN.fusoku(ten(f)) : '', k ? SEISAN.kyotaku(ten(k)) : '', SEISAN.owari(ten(b[i]))].filter(Boolean);
  }
  function han(z, v) {
    const R = [...z.querySelectorAll('.jr')]; hajime(z, ['h', v.kyoku.length, v.ten.join(), v.chip.join()].join('/'), R.map((e, i) => [150 + (2 - i) * 480 + (i ? 0 : 160), null, [e]]));
  }
  return { tsukuru, tsukuruHan, seisan, kyoku, han, osu, tomeru };
})();
