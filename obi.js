// アガった後の帯。手牌は上で動かさず、その下の1つの帯で、役と素点 → 祝儀 → 冬 → 本場・懸賞 → サイコロ → 合計 → 受け渡し を順に見せる
//   段の中身と数字は、呼ぶ側（app.js の resWinW）が作って渡す。ここでは足し算も判定もしない。冬をめくる場面とサイコロを振る場面は、同じ所に重なる（fyOku）
//   放っておけば自分で進み、押せばすぐ次の段へ。いちばん後の段で止まる。「ひとつ戻る」で戻った後は、押すまで進まない
window.OBI = (() => {
  const nemu = (ms) => new Promise((r) => setTimeout(r, ms)), shizuka = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ima = null, oboe = { k: '', i: 0, m: 0, te: false };   // ima＝いまの帯 { s, D：段, i, te：手で送る, uke：この時刻まで受けない, nuke：待ちを終える }、oboe＝閉じた時の段と、m：見せ終えた段の数、te（開き直した時・画面を回した時は、そこから続ける）
  // ---- 組み立て：D＝[{ id, na：釦に出す名, e：中身, ms, kei：足元に出す「素点 6枚」。同じ名は後の物に替わる, ura：裏をめくった後の部分がある }] ----
  function kumu(s, D) {
    const o = el('div', 'obi'), f = el('div', 'obf'), b = btn('ひとつ戻る', 'obm', modoru); f.append(b, el('div', 'obk'));
    D.forEach((q) => { q.e.classList.add('od', q.id); o.append(q.e); }); s.append(o, f); s.obi = D;
  }
  // 左に言葉、右に枚数
  function dan(na, hidari, q) {
    const e = el('div'), l = el('div', 'odl'), r = el('div', 'odr'); l.append(el('div', 'odn', na), ...hidari.filter(Boolean)); r.append(el('div', 'odt', q.na));
    const v = el('div', 'odv'); if (q.v) v.append(el('b', '', String(q.v)), el('span', '', q.oru ? '枚オール' : '枚')); else v.append(el('span', 'nashi', 'なし')); r.append(v); if (q.v && q.kara) r.append(el('div', 'odw', q.kara)); if (q.v && q.waki) r.append(el('div', 'odw', q.waki));
    e.append(l, r); return e;
  }
  // 合計：月（満貫から）と名、枚数。q は yamaHyou の gou と dai
  function goukei(q, dai) {
    const e = el('div', (q.me ? 'me ' : '') + 'dai' + dai), m = el('div', 'gom'), v = el('div', 'odv'); if (dai) e.append(YAMA.tsuki(YAMA.MICHI[Math.min(5, q.rank)]));
    if (q.na) e.append(el('b', 'gon' + (q.na.length > 3 ? ' naga' : ''), q.na)); v.append(el('b', '', String(q.v)), el('span', '', '枚' + q.ato)); m.append(el('div', 'odw', q.na ? q.kara : `合計　${q.kara}`), v); if (q.side) m.append(el('div', 'odw', `脇から${q.side}枚`)); e.append(m); e.kazu = q.v; return e;
  }
  // 受け渡し：顔・矢印・枚数。矢印は、出す人の札から、もらう人の札へ引く
  const NS = 'http://www.w3.org/2000/svg';
  // 役満の「薄に月」：役の段の左に、満月と薄。初めて見せる時だけ、月が昇り、手牌の下を光が一度通る（1.6秒）。放っておくか、押せばいつでも次の段へ進む
  let tsukiMita = '';
  const susuki = (e) => { if (e.classList.contains('usu')) return; const z = el('div', 'usz'), m = el('img', 'usm'), k = el('img', 'usk'); z.setAttribute('aria-hidden', 'true'); m.src = 'tsuki_akarui.webp'; k.src = 'makie_susuki.webp'; m.alt = k.alt = ''; z.append(el('i', 'ush'), m, el('i', 'usg'), el('i', 'usg b'), k); [[14, 58], [22, 20], [30, 74], [70, 12], [80, 30], [88, 56], [93, 22]].forEach(([x, y], i) => { const c = el('i', 'usc'); c.style.cssText = `left:${x}%;top:${y}%;--t:${1 + i * 5 % 4 * .4}px`; z.append(c); }); e.prepend(z); e.classList.add('usu'); };
  function noboru(s, e) { if (tsukiMita === fyKagi() || shizuka()) return false; tsukiMita = fyKagi(); const h = s.querySelector('.rhand'); e.classList.add('noboru'); if (h && e.classList.contains('me')) h.classList.add('ushikari'); setTimeout(() => { e.classList.remove('noboru'); if (h) h.classList.remove('ushikari'); }, 1700); return true; }
  // 数え役満の「穂を渡る灯」：役満と読み上げた時（裏をめくる役なら、めくった後）に、役の段の右下の穂を、光が一度だけ渡る（1.08秒）。それより前には何も置かない。月は出さない（本役満だけの物）
  function akari(e, ugoku) {
    let z = e.querySelector('.hoz'); if (!z) { z = el('div', 'hoz'); z.setAttribute('aria-hidden', 'true'); ['hok', 'hol'].forEach((c) => { const g = el('img', c); g.src = 'makie_susuki.webp'; g.alt = ''; z.append(g); }); e.append(z); }
    if (!ugoku || tsukiMita === fyKagi() || shizuka()) return; tsukiMita = fyKagi(); z.classList.add('wataru'); setTimeout(() => z.classList.remove('wataru'), 1150);
  }
  function yajirushi(box) {
    box.querySelectorAll('.obya, .obyn').forEach((e) => e.remove()); if (!box.offsetWidth) return;
    const g = document.createElementNS(NS, 'svg'); g.setAttribute('class', 'obya'); g.setAttribute('width', box.clientWidth); g.setAttribute('height', box.clientHeight); g.setAttribute('aria-hidden', 'true'); box.append(g);
    const R = (e) => { const p = 6; return { l: e.offsetLeft - p, t: e.offsetTop - p / 2, w: e.offsetWidth + p * 2, h: e.offsetHeight + p }; }, C = (r) => [r.l + r.w / 2, r.t + r.h / 2];
    const deru = (r, [x, y], [dx, dy]) => { const k = Math.min(dx ? r.w / 2 / Math.abs(dx) : Infinity, dy ? r.h / 2 / Math.abs(dy) : Infinity); return [x + dx * k, y + dy * k]; };   // 札の縁
    box.yama[0].forEach(([a, b, n]) => {
      const p = R(a), q = R(b), A = C(p), B = C(q), d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], s = deru(p, A, u), t = deru(q, B, [-u[0], -u[1]]), h = 9;
      const w = document.createElementNS(NS, 'path'), hx = (k) => `${t[0] - u[0] * h + u[1] * k} ${t[1] - u[1] * h - u[0] * k}`; w.setAttribute('d', `M${s[0]} ${s[1]}L${t[0]} ${t[1]}M${hx(5)}L${t[0]} ${t[1]}L${hx(-5)}`); g.append(w);
      const x = el('span', 'obyn', n + '枚'); x.style.left = (s[0] + t[0]) / 2 + 'px'; x.style.top = (s[1] + t[1]) / 2 + 'px'; box.append(x);
    });
  }
  // ---- 大きさ：入らない段だけ、余白・字・札の順に詰める ----
  function awaseru(s) {
    s.querySelectorAll('.od').forEach((e) => {
      const l = e.querySelector('.odl'); if (!l) return; const over = () => l.scrollHeight > l.clientHeight + .5; l.classList.remove('t0', 't1', 't2', 't3', 'naga'); l.style.removeProperty('--fy');
      for (const f of [() => l.style.setProperty('--fy', '18px'), () => l.classList.add('t0'), () => l.style.setProperty('--fy', '16px'), () => l.classList.add('t1'), ...[15, 14].map((k) => () => l.style.setProperty('--fy', k + 'px')), () => l.classList.add('t2'), () => { l.classList.add('t3'); l.style.setProperty('--fy', '15px'); }, ...[14, 13, 12].map((k) => () => l.style.setProperty('--fy', k + 'px')), () => l.classList.add('naga')]) { if (!over()) break; f(); }
    });
    const u = s.querySelector('.od.uke'); if (u) yajirushi(u.querySelector('.rflow'));
  }
  // ---- 進める ----
  const owari = () => !ima || ima.i >= ima.D.length - 1;
  const matsu = (ms) => new Promise((r) => { const a = ima; const t = ms === Infinity ? 0 : setTimeout(() => a.nuke('jikan'), ms); a.nuke = (w) => { clearTimeout(t); a.nuke = () => {}; r(w); }; });
  function oboeru(i, m) { const k = fyKagi(); oboe = { k, i, m: Math.max(m, oboe.k === k ? oboe.m : 0), te: ima.te }; }
  function dasu(i, hajime) {   // i の段を見せる。hajime＝初めて見せる（動きを付ける）
    const { s, D } = ima, q = D[i], h = s.querySelector('.rhand.ushikari'); ima.i = i; if (i) { D[0].e.classList.remove('noboru'); if (h) h.classList.remove('ushikari'); } oboeru(i, q.id === 'sai' ? i + 1 : i); ima.uke = Date.now() + 350; D.forEach((x, k) => x.e.classList.toggle('on', k === i)); q.e.classList.toggle('ima', !!hajime);
    s.querySelector('.obm').disabled = !i; const k = s.querySelector('.obk'); k.replaceChildren(...(q.ashi || [...new Map(D.slice(0, i).filter((x) => x.kei).map((x) => x.kei))].map(([a, v]) => el('span', '', `${a} ${v}枚`))));
    fyBotan();
  }
  async function kazoeru(e, seq) {   // 合計の数え上げ。押したら最後の数
    const b = e.querySelector('.odv b'), naga = shizuka() ? 0 : e.classList.contains('dai2') ? 900 : e.classList.contains('dai1') ? 520 : 0, t0 = Date.now(); let osi = false; const a = ima; a.nuke = () => { osi = true; };
    for (let p = 0; !osi && seq === declSeq && naga && (p = Math.min(1, (Date.now() - t0) / naga)) < 1;) { b.textContent = String(Math.round(e.kazu * (1 - (1 - p) ** 3))); await nemu(25); }
    b.textContent = String(e.kazu); if (seq !== declSeq) return false; if (naga) { e.classList.add('kimari'); if (window.OTO_ON && OTO.goukei) OTO.goukei(e.classList.contains('me')); } a.uke = Date.now() + 350; return true;
  }
  // 帯を初めから（または、続きから）見せる
  async function hajimeru(s, seq) {
    const D = s.obi, kagi = fyKagi(), n = D.length, ym = yamaHyou(s), hy = Math.max(.6, Math.min(1.4, (G.speed || 400) / 400)), fz = s.querySelector('.wfy'), jibun = fyJibun(s.yama.w), mada = () => !!fz && fz.isConnected;
    const mi = new Set(), zenbu = !G.decl || declMita(), tsuzuki = oboe.k === kagi && oboe.te;   // mi＝見せた段、tsuzuki＝戻って見ていた続き
    ima = { s, D, i: 0, te: tsuzuki, kaeru: false, uke: 0, nuke: () => {}, fuyuMae: () => jibun && mada() }; fyMachi = 0; declSkip = false;
    let i = zenbu && !tsuzuki ? n - 1 : oboe.k === kagi ? oboe.i : 0; for (let k = 0; k < (zenbu ? n : oboe.k === kagi ? Math.max(i, oboe.m) : 0); k++) mi.add(k);
    const ym8 = s.yama.w.det.yakuHan.some((x) => x.y >= 29);   // 本役満だけ。数え役満は、このルールでは15回に1回ほど出るので、今までどおり合計の満月だけ
    const kazoe = !ym8 && s.yama.w.rank >= 5 && !s.yama.w.riinomi && !(s.yama.w.det.rights & 256);
    D[0].e.classList.toggle('me', !!s.yama.me); if (ym8) { susuki(D[0].e); awaseru(s); } if (ym.sai && window.SAIKI) SAIKI.junbi();
    const ura = (hajime) => { if (kazoe) akari(D[0].e, hajime); s.classList.add('urashown'); const m = !D[0].e.classList.contains('zen'); D[0].e.classList.add('zen'); if (m) awaseru(s); fyBotan(); }; if (mi.size) ura();
    const iru = () => seq === declSeq && $('sheet').classList.contains('on');
    // 段の長さ。小さい和了は短くするが、大きさは「その段までに見せた枚数」だけで決める（最後の合計で決めると、めくる前の待ち時間で先が分かる）
    const nagasa = (i) => D[i].ms * hy * (D[0].ura && !D[0].e.classList.contains('zen') || YAMA.ookisa({ rank: ym.gou.rank, me: ym.me, goukei: D[i].e.kazu ?? [...new Map(D.slice(0, i + 1).filter((x) => x.kei).map((x) => x.kei)).values()].reduce((a, v) => a + v, 0) }) ? 1 : .7);
    for (let osita = ''; ;) {
      const q = D[i], hajime = !mi.has(i);
      if (q.id === 'fuyu' && mada()) {   // 冬をめくる。自分の和了は、めくる前に、押すのを待つ
        if (jibun && fyTochu.k !== kagi && osita !== 'osu') { fyMachi = 1; fyBotan(); while (fyMachi === 1 && !ima.kaeru && iru()) await nemu(30); if (!iru()) { if (seq === declSeq) fyMachi = 0; return; } if (ima.kaeru) { ima.kaeru = false; fyMachi = 0; ima.te = true; i = Math.max(0, i - 2); continue; } }
        oboeru(i, i); ima.i = i; declSkip = false; if (!await fyMekuru(fz, seq)) { if (seq === declSeq || !$('sheet').classList.contains('on')) fyMachi = 0; return; }
        fyShimau(); fyMachi = 0; declSkip = false; sheetMamoru();
        if (!s.yama.w.det.fuyuChips) { mi.add(i++); osita = ''; continue; }   // 当たりが無い時は、場面の終わりで見せたので、段は飛ばす（戻れば見られる）
      }
      if (q.id === 'sai' && hajime && ym.sai) { ima.i = i; fyBotan(); if (!await YAMA.saikoro(s, ym.sai, { iru, tobu: () => false, oku: fyOku, kaku: fyBotan, hayai: (G.speed || 400) < 300, oto: (z) => { if (window.OTO_ON) OTO.fuyu(z ? 1 : 0); } })) return; sheetMamoru(); sheetEnd = Date.now() + 800; }
      dasu(i, hajime); mi.add(i); if (i === n - 1) declOku(); let ms = nagasa(i), w = ''; if (hajime && q.id === 'ten' && ym8) noboru(s, q.e);
      if (hajime) {
        if (q.id === 'ten' && q.ura) { w = await matsu(ms); if (seq !== declSeq) return; if (w !== 'modoru') { ura(true); ima.uke = Date.now() + 350; ms = nagasa(i); } } else if (q.id === 'ten') ura(true); if (q.e.classList.contains('noboru')) ms = Math.max(ms, 1700); if (q.id === 'ten' && kazoe && w !== 'modoru') ms = Math.max(ms, 1150);
        if (q.id === 'gou') { if (window.EN) EN.kekka(true); if (!await kazoeru(q.e, seq)) return; }
        if (q.id === 'uke' && yamaChip !== kagi) { yamaChip = kagi; if (G.decl) YAMA.chip(q.e.querySelector('.rflow'), ...q.e.querySelector('.rflow').yama); }
      }
      w = osita = await matsu(i === n - 1 || ima.te ? Infinity : ms); if (seq !== declSeq) return;
      if (w === 'modoru') { ima.te = true; if (i) i--; } else if (i < n - 1) i++;
    }
  }
  // 押した時。真を返したら、帯のために使った（まだ先の段がある）
  function osu() { if (owari()) return false; if (Date.now() < ima.uke) return true; ima.nuke('osu'); return true; }
  function modoru() { if (!ima || !ima.i || fyMachi === 3 || YAMA.deteru()) return; if (fyMachi === 1) ima.kaeru = true; else ima.nuke('modoru'); }
  // 裏をめくる前は、次の段の名を出さない（「祝儀へ」か「合計へ」かで、裏が乗ったか分かってしまうため）
  const botan = () => (owari() || !ima.s.isConnected ? '' : !ima.i && ima.D[0].ura && !ima.D[0].e.classList.contains('zen') ? '裏をめくる ▶' : ima.D[ima.i + 1].id === 'fuyu' && ima.fuyuMae() ? '冬をめくる ▶' : ima.D[ima.i + 1].na + 'へ ▶');
  return { kumu, dan, goukei, awaseru, hajimeru, osu, botan };
})();
