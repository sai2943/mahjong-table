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

  // 月を足す。大きさを決める（fit）より前に呼ぶ
  function tsukuru(z, v, w) {
    if (!w) return;
    z.classList.add(w.seki === v.jibun ? 'jibun' : 'hoka');
    const k = rank(w), m = k && tsuki(k), big = z.querySelector('.tn .big'); if (!m || !big) return;
    const na = w.yakuman > 1 ? `役満×${w.yakuman}` : w.yakuman ? '役満' : w.han >= 13 ? '数え役満' : w.rank, t = E('zt' + (na.length > 3 ? ' naga' : ''));
    t.append(m, E('', na, 'b')); big.querySelector('.cap').replaceWith(t);
    if (!w.yakuman) z.querySelector('.yk .hr').textContent = `${w.han}翻`;   // 名は、月の横に1回だけ
  }
  function tsukuruHan(z, v) { const m = tsuki([5, 2, 1][v.juni.indexOf(v.jibun)]); if (m) z.querySelector('.ztop').prepend(m); }   // 自分の着順の月

  function kazoe(e, a, b, ms) {   // a から b へ数え上げる。最後は元の字
    const moto = e.dataset.moto, plus = /^\+/.test(moto), t0 = performance.now(), me = ima;
    const f = () => { if (ima !== me || !ima) return; const p = Math.min(1, (performance.now() - t0) / ms), n = p < 1 ? Math.round((a + (b - a) * (1 - (1 - p) ** 3)) / 100) * 100 : b; if (p >= 1) { e.firstChild.data = moto; return; } e.firstChild.data = (n < 0 ? '−' : plus ? '+' : '') + Math.abs(n).toLocaleString('en-US'); requestAnimationFrame(f); }; f();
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
  function hajime(z, key, L) {
    tomeru(); if (mita.has(key) || shizuka()) return; if (mita.size > 60) mita.clear(); mita.add(key);
    ima = { z, T: [] }; const me = ima; let owari = 0;
    L.forEach(([t, fn, K]) => { (K || []).forEach((e) => e && e.classList.add('zmada')); owari = Math.max(owari, t); });
    me.L = L; L.forEach(([t, fn, K]) => me.T.push(setTimeout(() => { if (ima !== me) return; (K || []).forEach((e) => e && e.classList.remove('zmada')); if (fn) fn(); }, t)));
    me.T.push(setTimeout(() => { if (ima === me) tomeru(); }, owari + 720));
    z.addEventListener('click', (e) => { if (ima === me && !e.target.closest('button')) tomeru(true); });   // 地を押すと、残りを全部出す
  }
  function tomeru(oshita) {   // 残りを全部出して終わる。oshita＝押されて終わる時（点棒の音の残りも止める）
    if (!ima) return; if (oshita) oto('chipTome'); const { z, T } = ima; ima = null; T.forEach(clearTimeout);
    z.querySelectorAll('.zmada').forEach((e) => e.classList.remove('zmada')); z.querySelectorAll('.ztb').forEach((e) => e.remove());
    z.querySelectorAll('[data-moto]').forEach((e) => { e.firstChild.data = e.dataset.moto; });
  }
  // 「次へ」を押した時。見せ場の途中なら、全部出すだけで進まない（真を返す）
  function osu(z) { if (!ima || ima.z !== z || !z.isConnected) return false; tomeru(true); return true; }

  const oboe = (e) => { e.dataset.moto = e.firstChild.data; return e; };
  const ji = (e, n) => { e.firstChild.data = (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('en-US'); };
  // 点が動く前の着順（同じ点は、起家に近い方が上。zan_gamen.js の jun と同じ）
  const chaku = (v, t) => { const k = v.kiya === undefined ? 0 : v.kiya, L = [0, 1, 2].sort((a, b) => t[b] - t[a] || (a - k + 3) % 3 - (b - k + 3) % 3); return (i) => `${L.indexOf(i) + 1}着`; };
  // 局の終わり。w＝アガリ（流局は無し）、saigo＝この局の最後の頁か
  function kyoku(z, v, w, page, saigo) {
    const key = ['k', v.name, v.honba, page, v.ato.join(), v.kiya].join('/'), Q = (s) => [...z.querySelectorAll(s)], L = [], S = Q('.sk .s'), seki = [0, 1, 2].map((d) => (v.jibun + d) % 3), P = Q('.sk .s .p'), M = Q('.sk .s .m');
    const mae = seki.map((i) => v.ato[i] - v.ugoki[i]), J = Q('.sk .s .j'), cm = chaku(v, [0, 1, 2].map((i) => v.ato[i] - v.ugoki[i])), maeni = () => { P.forEach((e, i) => ji(e, mae[i])); J.forEach((e, i) => { e.firstChild.data = cm(seki[i]); }); };
    if (!saigo) { maeni(); S.forEach((e, i) => e.classList.toggle('up', seki[i] === w.seki)); M.forEach((e) => { e.style.visibility = 'hidden'; }); }   // ダブロンの1人め：持ち点は、2人めの後にまとめて動く
    let t = 120;
    if (w) {
      const k = rank(w), li = Q('.yk li'), d = Math.min(k ? 110 : 70, 900 / Math.max(1, li.length)), num = oboe(z.querySelector('.tn .num')), naga = k >= 4 ? 900 : k ? 520 : 260, kei = Number(num.dataset.moto.replace(/[^0-9]/g, ''));
      li.forEach((e, i) => L.push([t + i * d, null, [e]])); t += li.length * d + 120;
      L.push([t, null, Q('.yk .hr')]); t += k ? 160 : 80;
      L.push([t, () => kazoe(num, 0, kei, naga), Q('.tn .zt, .tn .num, .tn .u')]); t += naga + 60;
      const me = w.seki === v.jibun; if (me ? k : k >= 3) L.push([t - 50, () => { if (mieru(z)) oto('goukei', me); }]);   // 点が出そろった時の音。鳴らすアガリは五等と同じ：自分は満貫から、相手は倍満から
      L.push([t, null, Q('.tn .uc, .tn .cp')]); t += k ? 260 : 120;
    } else { L.push([t, null, Q('.sk .tp')]); t += 420; }
    if (saigo) {
      P.forEach(oboe); J.forEach(oboe); const c = seki.map((i) => v.ugoki[i]);
      L.push([t, () => { P.forEach((e, i) => { if (c[i]) kazoe(e, mae[i], v.ato[seki[i]], 560); }); const me = ima; setTimeout(() => { if (ima === me) J.forEach((e) => { e.firstChild.data = e.dataset.moto; }); }, 580); tenbou(z, S, c); }, M]);   // 着順は、点を数え終わってから
    }
    hajime(z, key, L); if (ima && saigo) maeni();
  }
  // 半荘の終わり。3着から順に、最後に1着
  function han(z, v) {
    const R = [...z.querySelectorAll('.jr')]; hajime(z, ['h', v.kyoku.length, v.ten.join(), v.chip.join()].join('/'), R.map((e, i) => [150 + (2 - i) * 480 + (i ? 0 : 160), null, [e]]));
  }
  return { tsukuru, tsukuruHan, kyoku, han, osu, tomeru };
})();
