'use strict';
// ザンの点差の問題集：対局の画面をそのまま使い、同じ手・同じ河で持ち点だけ違う2問を続けて解く。
// zan/?mondai=1 で開いた時だけ動く。エンジンの対局は始めず、打ちかけの局・成績・記録には触らない（端末に書くのは MON_KEY の1つだけ）
const MON_ON = ZANMODE && /[?&]mondai=1(&|$)/.test(location.search);
const MON_KEY = 'tsuki.mondai.zan.v1', MON_MAMORI = 480;
const Mon = { D: window.ZAN_MONDAI, lock: 0, page: '', k: 0, j: 0, picks: [] };
if (MON_ON) {
  window.PSET_ONLY = true;   // 書き込みの順番を取らない・つながない・打つ操作を通さない（app.js の前からある口）
  document.documentElement.classList.add('mondai');
  const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'zan_mondai.css?' + (document.currentScript.src.split('?')[1] || ''); document.head.appendChild(c);
  zanBoot = monBoot; zanMenu = monMenu;
}
const MON_HAI = { ton: 20, nan: 21, sha: 22, pei: 23, haku: 24, hatsu: 25, chun: 26, haru: 108, natsu: 109, aki: 110, fuyu: 111 };
const monKind = (h) => { const m = /^([1-9])([psm])$/.exec(h); return m ? (m[2] === 'p' ? +m[1] - 1 : m[2] === 's' ? +m[1] + 8 : m[1] === '1' ? 18 : 19) : MON_HAI[h]; };
const monNorm = (h) => (h === 'pocchi' ? 'haku' : h);
const MON_SEKI = ['自分', '下家', '上家'];
// 問題の場面を、画面が読む形（readState と同じ形）にする。牌の番号は1枚ずつ別にする（白ぽっちだけは決まった番号）
function monState(k, q) {
  const used = {}, id = (h) => { if (h === 'pocchi') return 99; const n = monKind(h); if (n >= 108) return n; const c = used[n] = (used[n] || 0) + 1; if (c > (n === 24 ? 3 : 4)) throw new Error('牌が多い ' + h); return n * 4 + c - 1; };
  const dealer = MON_SEKI.findIndex((s) => k.seki[s].oya), hai = {};
  const hand = k.tehai.map((h) => { const t = id(h); hai[t] = h; return t; }), ts = id(k.tsumo); hai[ts] = k.tsumo;
  const dora = k.dora_hyouji.map(id);
  const players = MON_SEKI.map((s, i) => {
    const z = k.seki[s], melds = z.naki.map((m) => ({ type: { ポン: 0, 明槓: 1, 暗槓: 2, 加槓: 3 }[m.shurui], from: MON_SEKI.indexOf(m.dare), tiles: m.hai.map(id) }));
    const kawa = z.kawa.map((x) => ({ x, t: x.nakareta ? monKind(x.hai) * 4 : id(x.hai) }));   // 鳴かれた牌は、対局と同じく河に出ない（鳴いた人の前にある）
    const n = 13 - 3 * melds.length, h = i ? Array(n).fill(-1) : hand.concat(ts);
    return { riichi: !!z.riichi, dbl: false, open: false, menzen: !melds.length, furiten: false, visible: !i, nHand: h.length, hand: h, melds, pulled: z.nuki.map(id),
      river: kawa.map((y) => y.t), rflag: kawa.map((y) => (y.x.te === 'ツモ切り' ? 1 : 0) | (y.x.riichi ? 2 : 0) | (y.x.nakareta ? 4 : 0)), tenpai: 0, nNorth: 0, nFlower: z.nuki.length };
  });
  const s = { status: 1, dealer, honba: k.honba, kyotaku: k.kyotaku, human: 0, left: k.nokori, dora, ura: [], pkind: 0, ptile: -1, pfrom: -1, pdrawn: ts, pafter: 0, sugTile: -1, sugFlags: 0, sugKan: -1, sugPon: 0, rtype: 0, nwin: 0,
    winner: [-1, -1], loser: -1, nextDealer: 0, nextHonba: 0, kyAfter: 0, nagashi: 0, tezumari: 0, delta: [0, 0, 0], tenpai: [0, 0, 0], ev: 0, lastWho: 2, sugPull: -1, manual: false, pkan: false, decpos: 0, players, wins: [], cat: [],
    opts: { shanten: 9, any: 1, openOk: false, dora: 0, ankan: [], kakan: [], tiles: players[0].hand.map((t) => ({ t, can: true, riichi: false, open: false, orule: 0, ohan: 0, oyh: 0, shanten: 9, uke: 0, pm: 0, pt: 0, waits: 0, oonly: false })) },
    ten: { pts: MON_SEKI.map((x) => q.mochiten[x]), kyoku: k.kyoku, kiya: (dealer + 1) % 3 } };
  s.monHai = hai; return s;
}

// ---- 進み方：一覧 → 1問目 → 預かる → 2問目 → 見比べ（そこから、それぞれの卓へ） ----
const monPic = (h) => tileEl(h === 'pocchi' ? 99 : monKind(h) >= 108 ? monKind(h) : monKind(h) * 4, 'lg');
const monYomi = (h) => Mon.D.hai_no_yomi[h];
const monOk = (q, h) => q.kotae.includes(monNorm(h));
// 選んだ牌の損（1半荘の平均、枚）。計算していない牌は、数を作らずにそう書く
function monSa(q, h) { const v = q.sa[monNorm(h)]; return v === undefined ? '計算していない牌' : v < .3 ? '差はわずか' : `平均${v.toFixed(1)}枚の損`; }
function monLoad() { try { const v = JSON.parse(localStorage.getItem(MON_KEY) || 'null'); return v && v.han === Mon.D.han && v.kumi && typeof v.kumi === 'object' ? v : { han: Mon.D.han, kumi: {} }; } catch (e) { return { han: Mon.D.han, kumi: {} }; } }
function monSave(k, picks) { const v = monLoad(); v.kumi[k] = picks; try { localStorage.setItem(MON_KEY, JSON.stringify(v)); } catch (e) {   } }
// 押し続けの守り：画面が替わった後 MON_MAMORI の間は押せない。その間に押されたら、そこから数え直す（指を止めるまで先へ進まない）
function monMatsu() { Mon.kae = performance.now(); Mon.lock = Mon.kae + MON_MAMORI; }
function monGuard(e) { if (e.type === 'pointerdown') Mon.oshi = performance.now(); if (performance.now() < Mon.lock || (e.type === 'click' && e.detail && Mon.oshi <= Mon.kae)) { monMatsu(); if (e.type === 'click') { e.stopPropagation(); e.preventDefault(); } } }
function monBtn(text, cls, go) { const b = el('button', 'monbtn ' + cls, text); b.type = 'button'; b.addEventListener('click', go); return b; }
function monBoot() {
  Object.assign(G, { sid: 'mondai', handNo: 1, human: 0, hint: false, oadv: false, speed: 0, pol: [150, 150, 150], inHand: false, hold: -1 });
  decide = monKiru; openProfile = () => {};   // 打つ操作は答えへ。相手の紹介は開かない
  const p = el('div', 'panel'); p.id = 'monp'; p.setAttribute('role', 'dialog'); document.body.insertBefore(p, $('sheet'));
  const s = el('div', ''); s.textContent = '続きは下に'; s.id = 'monsue'; s.setAttribute('aria-hidden', 'true'); document.body.insertBefore(s, $('sheet'));
  p.addEventListener('scroll', monSue, { passive: true }); if (window.ResizeObserver) new ResizeObserver(monSue).observe(p);
  ['pointerdown', 'click'].forEach((t) => window.addEventListener(t, monGuard, true));
  setText($('menubtn'), 'やめる');
  const act = drawActions, hand = drawHand; drawActions = () => { act(); monInfo(); monFit(); }; drawHand = () => { hand(); monHand(); };
  const face = drawFaces; drawFaces = () => { face(); document.querySelectorAll('.ficon').forEach((f) => { f.disabled = true; f.setAttribute('aria-label', f.querySelector('.nm').textContent); }); };
  LOADED = true; GAME_READY = true;
  monList();
}
// 一覧が画面より長い時だけ、下の縁に「続きは下に」を出す（押す物ではない。押下は下の札へ通る）。送った所は覚えて、組を解いて戻った時に続きから見せる
function monSue() { const p = $('monp'); if (Mon.page === 'list' && p.clientHeight) Mon.okuri = p.scrollTop; p.classList.toggle('tsuzuki', p.scrollHeight - p.clientHeight - p.scrollTop > 8); }
function monMenu() { if (Mon.page === 'ask' || Mon.page === 'ans' || Mon.page === 'azu') monKumi(); else monList(); }   // 右上のボタン。途中の組は残さず、一覧へ戻る
function monPage(cls, label) { const p = $('monp'); p.className = 'panel on ' + cls; p.setAttribute('aria-label', label); p.replaceChildren(); p.scrollTop = 0; document.querySelector('.app').inert = true; monMatsu(); return p; }
// 「習う」の一覧と、点差の問題集の組。教本の章と同じ紙に並べる。章の所だけが動き、問題集の入口はいつも下に見えている
function monKami(page, dai, migi, modoru) {
  Mon.page = page; const m = kyoKami(), box = $('miobody'); if (!$('mioshita')) monMae(m); $('monp').classList.remove('on'); document.querySelector('.app').inert = true;
  m.classList.add('on'); m.dataset.zan = page; m.setAttribute('aria-label', dai); $('miodai').textContent = dai; $('miono').textContent = migi; m.querySelector('.nmodoru').textContent = modoru;
  box.replaceChildren(); box.scrollTop = 0; kyoKao('mio'); setTimeout(kyoTsuzuki, 0); monMatsu(); return box;
}
// 教本の部品だけが前の版の時（公開の直後に起きる）：足りない下の段と、戻る釦の行き先を、ここで足す
function monMae(m) {
  const s = el('div', 'zshita'), o = m.querySelector('.nmodoru'), n = o.cloneNode(true), hiraku = kyoOpen; s.id = 'mioshita'; $('miohon').append(s);
  n.addEventListener('click', () => (Mon.page === 'list' ? zanGo(false) : monList())); o.replaceWith(n);
  kyoOpen = (i) => { hiraku(i); m.dataset.zan = 'sho'; n.textContent = '‹ ザンの教本'; s.replaceChildren(); monMatsu(); };
}
const kuseKara = () => { try { return sessionStorage.getItem('tsuki.furi.modori') === 'kuse'; } catch (e) { return false; } };   // 「自分の癖」から来たか（zan_kuse.js が入れる）
function monList() {
  if (typeof kyoKami !== 'function') { const s = el('script'); s.src = 'zan_kyohon.js?' + Date.now(); s.onload = () => { if (typeof kyoKami === 'function') monList(); }; s.onerror = () => zanGo(false); document.head.appendChild(s); return; }   // 教本を読めなかった時は、もう1回だけ読む
  const box = monKami('list', 'ザンの教本', `全${KYO.sho.length}章`, kuseKara() ? '‹ 見直す半荘' : '‹ ミオの席'), D = Mon.D;
  if (window.HAJIMETE && /[?&]hajimete=modoru(&|$)/.test(location.search) && !Mon.hajimete) { Mon.hajimete = 1; setTimeout(() => (window.JOUKEN && /[?&]keiko=1(&|$)/.test(location.search) ? HAJIMETE.hiraku('稽古', JOUKEN.hiraku, '&keiko=1') : HAJIMETE.hiraku('ザンの教本', monList)), 0); }   // 七から戻った時は、目次を開く
  if (window.HAJIMETE && HAJIMETE.susume()) { const b = monBtn('', 'hiriguchi', () => HAJIMETE.hiraku('ザンの教本', kaku)), kaku = () => b.replaceChildren(el('b', '', 'はじめての卓'), el('span', '', HAJIMETE.susume() === 2 ? '続きから' : '初めての人は、ここから')); kaku(); box.append(b); }   // まだザンを打ち終えていない人と、途中の人にだけ
  box.append(kyoCards());
  if (window.NOTE && NOTE.kazu) { const n = monBtn('', 'nchou', () => NOTE.hiraku('ザン')), w = el('div', 'nfutaz'); n.append(el('b', '', 'ミオのノート'), el('span', '', `全${NOTE.kazu}ページ　${NOTE.hi}まで`)); w.append(n); box.append(w); }   // ザンのいちばん新しいページから開く
  if (window.KEIKO) { const k = monBtn('', 'kiriguchi', () => (window.JOUKEN ? JOUKEN.hiraku() : KEIKO.hiraku('ザンの教本'))), w = box.querySelector('.nfutaz') || el('div', 'nfutaz'); k.append(el('b', '', window.JOUKEN ? '稽古' : '待ちの稽古'), el('span', '', window.JOUKEN ? '待ち・条件戦' : `聴牌の前の支度　${KEIKO.kazu}問`)); w.prepend(k); box.append(w); }   // 清一色の聴牌の前を解く。ノートと横に並べる
  const b = monBtn('', 'zmon', monKumi); b.append(el('b', '', '点差の問題集'), el('span', '', `${D.kumi.length}組・${D.kumi.reduce((a, k) => a + k.toi.length, 0)}問`)); const g = typeof gonCard === 'function' && Gon.D ? [gonCard()] : []; g.forEach((x) => x.addEventListener('click', () => $('mio').classList.remove('on'), true)); const s = $('mioshita'); s.replaceChildren(...g, b);
  // 稽古とノートも下の段へ。章の下に置くと、開いた時に見えない。狭いので、2行めは短く（問の数・ページの数だけ）
  const w = box.querySelector('.nfutaz'); if (w) { s.append(...w.children); w.remove(); s.querySelectorAll('.kiriguchi > span, .nchou > span').forEach((e) => { const x = e.textContent.match(/全?\d+(問|ページ)/); if (x) e.textContent = x[0]; }); }
}
function monKumi() {
  const box = monKami('kumi', '点差の問題集', `全${Mon.D.kumi.length}組`, '‹ ザンの教本'), v = monLoad(), D = Mon.D, g = el('div', 'zkumi');
  D.kumi.forEach((k, i) => {
    const a = v.kumi[i], n = a ? k.toi.filter((q, j) => monOk(q, a[j])).length : 0, b = monBtn('', 'zfuda' + (a ? ' done' : ''), () => monStart(i));
    b.append(el('b', '', `${i + 1}組`), el('span', '', a ? `2問中 ${n}問正解` : 'まだ')); g.appendChild(b);
  });
  box.append(el('p', 'zhito', '同じ手、同じ河で、持ち点だけが違う2問を続けて解きます。切る牌が替わる組と、替わらない組があります。'), g, el('p', 'small', D.kotowari)); $('mioshita').replaceChildren();
}
function monStart(i) { $('mio').classList.remove('on'); Mon.k = i; Mon.picks = []; monAsk(0); }
function monAsk(j) {
  Mon.j = j; Mon.page = 'ask';
  $('monp').classList.remove('on'); document.querySelector('.app').inert = false;
  const a = $('monans'); if (a) a.remove();
  sel = -1; mode = null; myDrawn = -1; handSig = ''; G.handNo = Mon.k * 2 + j + 1;
  S = monState(Mon.D.kumi[Mon.k], Mon.D.kumi[Mon.k].toi[j]);
  relayout(); draw(); monMatsu();
}
// 答える前に出すのは、何問目かと操作の言葉だけ
function monInfo() {
  if (Mon.page !== 'ask' && Mon.page !== 'ans' && Mon.page !== 'azu') return;
  const box = $('info'); box.replaceChildren(); $('actr').replaceChildren(); $('actl').replaceChildren();
  if (Mon.page !== 'ask') return;
  box.append(el('p', 'monq', `ザン　${Mon.k + 1}組　${Mon.j + 1}問目`), el('p', 'mont', sel < 0 ? '何を切る？' : `もう一度押すと${monYomi(S.monHai[sel])}を切る`));
}
// 答えた後の手牌：もう押せない。切るべき1枚を枠で囲む（画面の向きが変わって描き直しても残る）
function monHand() {
  if (Mon.page !== 'ans' && Mon.page !== 'azu') return;
  const q = Mon.D.kumi[Mon.k].toi[Mon.j], bs = [...document.querySelectorAll('#hand .tilebtn')];
  bs.forEach((b) => { b.disabled = true; });
  if (Mon.page === 'azu') return;   // 1問目の後は、答えの枠を出さない
  const b = bs.find((x) => monNorm(S.monHai[x.querySelector('.t').hai]) === q.mayottara); if (b) b.classList.add('monok');
}
function monKiru(t) {
  if (Mon.page !== 'ask' || !S.monHai[t]) return;
  Mon.picks[Mon.j] = S.monHai[t]; if (Mon.j === 1) { monSave(Mon.k, Mon.picks.slice()); sel = -1; monComp(); return; }
  Mon.page = 'azu'; monMatsu(); monAzu();
}
// 1問目の後：選んだ牌だけを言う。答えを先に見せると、2問目が「では逆」で解けてしまう
function monAzu() {
  sel = -1; draw();
  const a = el('div'); a.id = 'monans'; a.className = 'azu'; a.setAttribute('role', 'status');
  const tx = el('div', 'mona2'), top = el('div', 'mona1'), bs = el('div', 'monbs');
  top.append(el('strong', '', `${monYomi(Mon.picks[0])}を切る、ですね。`)); tx.append(top, el('p', '', '次は、持ち点だけが違います。答えは、2問目の後に並べて見せますね。'));
  bs.append(monBtn('2問目へ', 'main', () => { if (Mon.page === 'azu') monAsk(1); })); a.append(tx, bs); $('table').appendChild(a); monFit();
}
// 見比べから、その問の卓を開く。解き直しではないので、選んだ牌も記録もそのまま
function monTaku(j) { monAsk(j); Mon.page = 'ans'; draw(); monAns(); }
function monAns() {
  const q = Mon.D.kumi[Mon.k].toi[Mon.j], h = Mon.picks[Mon.j], ok = monOk(q, h);
  sel = -1; draw();
  const a = el('div'); a.id = 'monans'; a.className = ok ? 'ok' : 'ng'; a.setAttribute('role', 'status');
  const top = el('div', 'mona1'), tx = el('div', 'mona2');
  top.append(el('b', 'monr', ok ? '正解' : `選んだのは ${monYomi(h)}`), el('strong', '', `${monYomi(q.mayottara)}を切る`));
  if (monNorm(h) !== q.mayottara) top.append(el('span', 'monsa', ok ? `${monYomi(h)}でも同じくらい` : monSa(q, h)));
  tx.append(top, el('p', '', q.riyu));
  // 「場を見る」：札をたたんで左の空いた所へ寄せ、自分の河を見せる。もう一度押すと戻る。たたんだ間は先へ進むボタンを出さない
  const ba = monBtn('場を見る', 'sub', () => { const on = a.classList.toggle('tatamu'); setText(ba, on ? '理由に戻る' : '場を見る'); ba.setAttribute('aria-expanded', String(!on)); monFit(); monMatsu(); });
  ba.setAttribute('aria-expanded', 'true');
  const bs = el('div', 'monbs');
  bs.append(monBtn('見比べへ', 'main', () => { if (Mon.page === 'ans') monComp(); }), ba);
  a.append(tx, bs);
  $('table').appendChild(a); monFit();
}
// 答えの札は、左右の抜き牌の間に置く（隠すのは自分の河だけ）。たたんだ時は、自分の河の左の空いた所
function monFit() {
  const a = $('monans'); if (!a) return;
  const t = vRect($('table')), L = vRect($('pullL')), R = vRect($('mypull')), M = vRect($('riverM'));
  if (a.classList.contains('tatamu') && M.width) { a.style.left = `${L.right - t.left + 6}px`; a.style.right = `${t.right - M.left + 6}px`; }
  else if (isLand() && L.width && R.width) { a.style.left = `${L.right - t.left + 6}px`; a.style.right = `${t.right - R.left + 6}px`; } else { a.style.left = a.style.right = ''; }
}
// 2問で違った所を、選んで言わずに全部並べる：誰の持ち点か、着順と点差（1着は2着と、ほかは1つ上の人と）。どれが理由かは言わない
function monChigai(k) {
  const [a, b] = k.toi.map((q) => MON_SEKI.map((s) => q.mochiten[s])), d = [2, 0, 1].filter((i) => a[i] !== b[i]);
  const w = (v) => { const u = v.slice(1).filter((x) => x > v[0]), c = u.length + 1, x = c === 1 ? Math.max(v[1], v[2]) : Math.min(...u); return `${c}着で${c === 2 ? '1' : '2'}着と${Math.abs(v[0] - x).toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2')}点差`; };
  return `この2局で違ったのは、${d.length === 3 ? '3人' : d.map((i) => MON_SEKI[i]).join('と')}の持ち点です。1問目は${w(a)}、2問目は${w(b)}です。`;
}
function monComp() {
  Mon.page = 'comp'; const k = Mon.D.kumi[Mon.k], p = monPage('monc', `${Mon.k + 1}組の見比べ`), same = k.toi[0].kotae.join() === k.toi[1].kotae.join();
  const h = el('div', 'monh'); h.append(el('h2', '', `${Mon.k + 1}組　${same ? '切る牌は同じ' : '切る牌が替わる'}`));
  const g = el('div', 'mon2');
  k.toi.forEach((q, j) => {
    const c = el('section', 'moncol'), pts = MON_SEKI.map((s) => q.mochiten[s]), pick = Mon.picks[j], ok = monOk(q, pick);
    const t = el('div', 'monpt'); [2, 0, 1].forEach((i) => { const x = el('div', i ? '' : 'me'); x.append(el('span', '', i ? `${MON_SEKI[i]} ${CHARS[i].short}` : '自分'), el('b', '', pts[i].toLocaleString('ja-JP').replace(/^(-?\d\d?),(\d{3})$/, '$1$2'))); t.appendChild(x); });
    const r = el('div', 'monkot'), w = el('div', ''); r.append(monPic(q.mayottara), w);
    w.append(el('b', '', `${monYomi(q.mayottara)}を切る`), el('span', ok ? 'ok' : 'ng', ok ? (monNorm(pick) === q.mayottara ? '正解' : `正解（選んだのは${monYomi(pick)}）`) : `選んだのは${monYomi(pick)}、${monSa(q, pick)}`));
    const y = el('div', 'monhj'); y.append(el('h3', '', `${j + 1}問目`), monBtn('この卓を見る', 'sub montaku', () => monTaku(j))); c.append(y, t, r, el('p', '', q.riyu)); g.appendChild(c);
  });
  const f = el('div', 'monf'), last = Mon.k + 1 >= Mon.D.kumi.length;
  f.append(monBtn('問題集へ', 'sub', monKumi), monBtn('この組をもう一度', 'sub', () => monStart(Mon.k)));
  if (!last) f.append(monBtn('次の組へ', 'main', () => monStart(Mon.k + 1)));
  h.appendChild(f); p.append(h, el('p', 'monchi', monChigai(k)), el('p', 'monm', k.matome), g);
}
// 見た目の版 1.06.321
// zan_mondai.css f0bd210246
