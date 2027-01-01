// 1.06.779 ザンの鳴きの3つを「一筆」の形にする（形は hitofude.css）。線はブラウンの元データのまま（64×54 の枠）
(() => {
  const WAKU = [['k', 'M1 50 L6 14 L64 5 L59 43 L55 47 L4 53Z'], ['s', 'M0 49 L5 14 L10 10 Q30 9 62 1.6 L64 3 L60 39 L56 44 Q34 45 3 51Z'], ['u', 'M1.4 48 L6.5 15 L10.5 11.5 Q34 10 62.5 3.5 L58.5 38 L55 42 Q38 42.5 2 49Z'], ['i', 'M1 46 Q26 44 61 32 Q56 39 48 40 L51 38 Q31 46 1 48Z'], ['s', 'M3 28 L5 12 L8 11 L7 13Z M6 12 L10 9 L33 7 L21 10 L10 12Z M51 43 L59 39 L58 43 L31 46Z']];
  const JI = { kan: ['translate(5.55 13.2) skewY(-7) scale(.91 0.91)', 'M3 13 Q6 15 13 12 L14 6 L12.5 3 Q18 3 20 6 L18 11 L24 9 L26 7 Q32 9 31 12 L29 14 Q26 30 20 32 L13 25 L19 26 Q22 25 24 13 L17 15 Q12 29 0 32 Q8 25 11 16 L6 18 Q4 18 3 13ZM33 9 Q38 8 43 12 Q46 15 42 18 Q39 19 33 9Z M31 25 L35 26 Q46 22 58 8 C54 19 47 26 36 32 Q32 31 31 25Z'], pon: ['translate(5.55 13.2) skewY(-7) scale(.91 0.91)', 'M12 3 Q18 3 19 6 L18 11 L23 10 Q26 10 27 13 L18 15 L17 28 Q17 32 14 33 L7 26 L12 27 L13 16 L6 18 Q3 17 3 13 Q5 15 13 12 L13.5 6Z M8 19 Q8 26 3 29 Q-1 29 1 25 Q5 23 8 19Z M20 18 Q29 20 28 26 Q27 30 24 26Z M26 1 C32 -1 34 8 27 10 C20 11 19 3 26 1Z M26 3.6 C22 5 24 9 27 7.5 C30 6 29 3 26 3.6ZM33 9 Q38 8 43 12 Q46 15 42 18 Q39 19 33 9Z M31 25 L35 26 Q46 22 58 8 C54 19 47 26 36 32 Q32 31 31 25Z'], suru: ['translate(5.55 17.35) skewY(-7) scale(.91 0.96)', 'M3 8 Q6 9 14 5 L15 4 L19 7 L13 16 Q20 19 18 24 Q17 25 15 23 L11 18 Q6 24 0 25 Q9 17 13 9 L6 12 Q3 12 3 8Z M23 7 Q27 7 28 10 Q25 23 18 25 Q24 15 23 7Z M29 4 Q33 4 34 7 L32 19 Q36 18 41 12 Q40 19 31 24 L28 21 L30 7Z M41 13 Q43 14 52 12 Q58 11 58 15 L44 17 Q41 17 41 13Z'] };
  const A = document.getElementById('actr'), NA = { カン: 'kan', ポン: 'pon', スルー: 'suru' };
  if (!A) return;
  const E = (n, a, k) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const x in a) e.setAttribute(x, a[x]); (k || []).forEach((c) => e.appendChild(c)); return e; };
  const P = (c, d, x) => E('path', Object.assign({ class: c, d }, x));
  const e = (n) => E('svg', { class: 'hf', viewBox: '0 0 64 54', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [...WAKU.map(([c, d]) => P(c, d)), P('j', JI[n][1], { 'fill-rule': 'evenodd', transform: JI[n][0] })]);
  // 3つの幅54・間12・右の余り3が入るか（左右の端は、河と華から6）
  const hairu = () => getComputedStyle(A.parentElement).getPropertyValue('--hfok').trim() === '1' && A.clientWidth >= 54 * 3 + 27;
  function tsukeru() {
    const B = [...A.children].filter((x) => x.classList.contains('act')), toi = B.some((x) => x.classList.contains('suru')) && B.every((x) => NA[x.textContent.trim()]), on = toi && hairu();
    if (toi) B.forEach((x) => { if (x.dataset.hf) return; const n = NA[x.textContent.trim()]; x.dataset.hf = n; if (!x.hasAttribute('aria-label')) x.setAttribute('aria-label', x.textContent.trim()); x.appendChild(e(n)); });
    A.classList.toggle('hitofude', on);
    const aki = A.querySelector('.hfaki'), iru = on && !B.some((x) => x.dataset.hf === 'kan');
    if (iru && !aki) { const s = document.createElement('span'); s.className = 'hfaki'; s.setAttribute('aria-hidden', 'true'); A.appendChild(s); } else if (!iru && aki) aki.remove();
  }
  new MutationObserver(tsukeru).observe(A, { childList: true });
  addEventListener('resize', tsukeru);
  tsukeru();
  A.addEventListener('touchstart', () => {}, { passive: true });   // iPhone は、これが無いと :active（沈む形）が出ない事がある
  // 空きで押し始めた指は捨てる。端末は、釦のすぐ外の指を近い釦へ寄せるので、空きの端を押すとポンが決まる事がある
  let aki = false;
  window.addEventListener('pointerdown', (v) => { const s = A.querySelector('.hfaki'), r = s && s.getBoundingClientRect(); aki = !!r && r.width > 0 && v.clientX >= r.left && v.clientX <= r.right && v.clientY >= r.top && v.clientY <= r.bottom; }, { capture: true, passive: true });
  window.addEventListener('click', (v) => { if (!aki || !v.detail) return; aki = false; if (v.target.closest && v.target.closest('#actr .act')) { v.stopPropagation(); v.preventDefault(); } }, true);
})();
