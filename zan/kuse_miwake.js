// 自分の癖の見分け（ザン）。決まりは KIMARI.md。使うのは、自分の手と、その時に見えていた物だけ。
// 牌の番号：0〜8 筒子1〜9、9〜17 索子1〜9、18・19 一萬・九萬、20〜23 東南西北、24〜26 白發中（エンジンと同じ）
(function (root) {
  'use strict';
  const NK = 27, memo = new Map();
  // 1色（9種）の並びごとに [頭なし,頭あり][面子の数] → 搭子の最大
  function tab(c, honor) {
    const key = (honor ? 'h' : 's') + c.join(''); let t = memo.get(key); if (t) return t; t = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]]; const a = c.slice();
    (function rec(i, m, d, h) {
      while (i < 9 && !a[i]) i++;
      if (i >= 9) { if (m <= 4 && d > t[h][m]) t[h][m] = d; return; }
      if (a[i] >= 3) { a[i] -= 3; rec(i, m + 1, d, h); a[i] += 3; }
      if (a[i] >= 2) { a[i] -= 2; rec(i, m, d + 1, h); if (!h) rec(i, m, d, 1); a[i] += 2; }
      if (!honor) {
        if (i <= 6 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; rec(i, m + 1, d, h); a[i]++; a[i + 1]++; a[i + 2]++; }
        if (i <= 7 && a[i + 1]) { a[i]--; a[i + 1]--; rec(i, m, d + 1, h); a[i]++; a[i + 1]++; }
        if (i <= 6 && a[i + 2]) { a[i]--; a[i + 2]--; rec(i, m, d + 1, h); a[i]++; a[i + 2]++; }
      }
      a[i]--; rec(i, m, d, h); a[i]++;
    })(0, 0, 0, 0);
    memo.set(key, t); return t;
  }
  // 面子手の向聴数（-1 和了、0 聴牌）。called＝鳴いた数
  function mentsu(c, called) {
    let dp = [[0, -1, -1, -1, -1], [-1, -1, -1, -1, -1]];
    for (let s = 0; s < 3; s++) { const t = tab(c.slice(s * 9, s * 9 + 9), s === 2), n = [[-1, -1, -1, -1, -1], [-1, -1, -1, -1, -1]]; for (let h = 0; h < 2; h++) for (let a = 0; a < 5; a++) if (dp[h][a] >= 0) for (let g = 0; h + g < 2; g++) for (let b = 0; a + b < 5; b++) if (t[g][b] >= 0) n[h + g][a + b] = Math.max(n[h + g][a + b], dp[h][a] + t[g][b]); dp = n; }
    let best = 8; for (let h = 0; h < 2; h++) for (let m = 0; m + called <= 4; m++) if (dp[h][m] >= 0) best = Math.min(best, 8 - 2 * (m + called) - Math.min(dp[h][m], 4 - m - called) - h); return best;
  }
  const chiitoi = (c) => { let p = 0; for (let k = 0; k < NK; k++) p += c[k] >> 1; return 6 - Math.min(p, 7); };
  const mukou = (c) => Math.min(mentsu(c, 0), chiitoi(c));
  // 向聴数の下がる牌
  function susumu(c, s) { const r = []; for (let k = 0; k < NK; k++) { if (c[k] >= 4) continue; c[k]++; if (mukou(c) < s) r.push(k); c[k]--; } return r; }
  const kumi = (c) => { let n = 0; for (let k = 0; k < NK; k++) n += c[k] >= 2; return n; };
  const yaochu = (k) => k >= 18 || k % 9 === 0 || k % 9 === 8;
  // 鳴いていない14枚を w でロンした時、曲げなくても役があるか
  function yakuari(c, w, ji, ba) {
    const ks = []; for (let k = 0; k < NK; k++) if (c[k]) ks.push(k);
    if (ks.every((k) => c[k] % 2 === 0)) return true;      // 七対子（二盃口も役がある）
    const pin = ks.some((k) => k < 9), sou = ks.some((k) => k >= 9 && k < 18), man = ks.some((k) => k === 18 || k === 19);
    if (ks.every((k) => !yaochu(k)) || ((pin !== sou) && !man) || (!pin && !sou)) return true;      // タンヤオ、混一色・清一色、字牌と萬子だけ
    const yh = (k) => k >= 24 || k === ji || k === ba || k === 23, a = c.slice(), sets = []; let ok = false;
    const kimeru = (head) => {
      const kot = sets.filter((x) => x[0]).map((x) => x[1]), shu = sets.filter((x) => !x[0]).map((x) => x[1]);
      if (kot.length === 4 || kot.some(yh)) return true;
      for (let i = 0; i < shu.length; i++) if (shu.indexOf(shu[i]) !== i) return true;      // 一盃口
      for (const b of [0, 9]) { if ([0, 3, 6].every((d) => shu.includes(b + d))) return true; for (let i = 0; i < 7; i++) if ([0, 1, 2].every((d) => kot.includes(b + i + d))) return true; }      // 一気通貫、三連刻
      if ([20, 21, 22, 23].filter((k) => kot.includes(k)).length === 3) return true;
      if (yaochu(head) && kot.every(yaochu) && shu.every((k) => k % 9 === 0 || k % 9 === 6)) return true;      // チャンタ・ジュンチャン
      const ryan = shu.some((k) => (w === k && k % 9 !== 6) || (w === k + 2 && k % 9 !== 0));
      if (shu.length === 4 && ryan && !yh(head)) return true;      // 平和
      if (kot.length === 3 && (!kot.includes(w) || head === w || shu.some((k) => w >= k && w <= k + 2))) return true;      // 三暗刻（ロンした牌が刻子に入らない取り方がある）
      return false;
    };
    const rec = (i, head) => { if (ok) return; while (i < NK && !a[i]) i++; if (i >= NK) { ok = head >= 0 && sets.length === 4 && kimeru(head); return; }
      if (a[i] >= 3) { a[i] -= 3; sets.push([1, i]); rec(i, head); sets.pop(); a[i] += 3; }
      if (a[i] >= 2 && head < 0) { a[i] -= 2; rec(i, i); a[i] += 2; }
      if (i < 18 && i % 9 <= 6 && a[i + 1] && a[i + 2]) { a[i]--; a[i + 1]--; a[i + 2]--; sets.push([0, i]); rec(i, head); sets.pop(); a[i]++; a[i + 1]++; a[i + 2]++; } };
    rec(0, -1); return ok;
  }
  // 危なさの段：0 安全、1・2・3（KIMARI.md）
  function dan(st, r, k) {
    const s = r.anzen, v = Math.min(4, st.mie[k] + st.te[k]), n = k % 9; if (s.includes(k) || (k >= 20 && v >= 4)) return 0;
    if (k >= 20) return v >= 2 ? 1 : 3; if (k >= 18) return v >= 2 ? 1 : 2;
    const lo = n >= 3 && s.includes(k - 3), hi = n <= 5 && s.includes(k + 3), suji = n < 3 ? hi : n > 5 ? lo : lo && hi;
    if (n === 0 || n === 8) return suji ? (v >= 2 ? 1 : 2) : 3; if (n === 2 || n === 6) return 3; return suji ? 2 : 3;
  }
  // 1つの番。st：te 切る前の手（27）、mie 自分の手のほかに見えている枚数（27。河・鳴き・表示牌・抜いた牌、自分の河も）、sute 自分が切った種類、furi 同巡フリテン、nokori 残り山、kyoku 0〜5（東1〜南3）、
  //   oya、itchaku 局の始めに1着か（oyaOshi だけが使う）、jikaze・bakaze、riichi 相手ごとに {open, anzen 通る種類（現物とリーチ後に通った牌）}、naki 自分が鳴いたか暗槓したか。hai 切った牌（pon の時は鳴ける牌）、yes 曲げた（鳴いた）、pon 鳴ける番か
  // 答え：null か [種類 'A''B''C''F''T', 1 教本の側｜2 癖の側]
  function ban(st) {
    if (st.naki) return null; const c = st.te.slice(), k = st.hai, nr = st.riichi.length, aru = []; for (let j = 0; j < NK; j++) if (c[j]) aru.push(j); const kiru = (j, f) => { c[j]--; const r = f(); c[j]++; return r; };
    if (st.pon) { if (nr || !(k >= 23 || k === st.jikaze || k === st.bakaze) || c[k] !== 2 || kumi(c) !== 4 || mentsu(c, 0) !== 2) return null; c[k] -= 2; let s = 9; for (const j of aru) if (j !== k) s = Math.min(s, kiru(j, () => mentsu(c, 1))); return s === 1 ? ['T', st.yes ? 1 : 2] : null; }
    const s = kiru(k, () => mukou(c));
    if (s === 0) {
      if (nr || st.nokori < 3 || st.furi) return null; c[k]--; const w = susumu(c, 0); if (!w.length || w.some((j) => j === k || st.sute.includes(j))) return null;
      let u = 0, y = false; for (const j of w) { u += Math.max(0, 4 - st.mie[j] - st.te[j]); c[j]++; y = y || yakuari(c, j, st.jikaze, st.bakaze); c[j]--; } const ryan = w.some((j) => j < 18 && j % 9 < 6 && w.includes(j + 3));
      if (u < 4) return null; const t = y ? (ryan || u >= 5 ? 'A' : 'C') : !ryan && u === 4 ? 'B' : null; return t && [t, st.yes ? 1 : 2];
    }
    if (nr === 1 && !st.riichi[0].open && st.nokori >= 20 && st.kyoku !== 5) {
      let bs = 99, xu = -1, xd = 0, ss = 99; for (const j of aru) { const d = dan(st, st.riichi[0], j), q = kiru(j, () => mukou(c)); if (!d) ss = Math.min(ss, q); if (q < bs || (q === bs && q <= 1)) { const u = q > 1 ? 0 : kiru(j, () => susumu(c, q).reduce((a, i) => a + Math.max(0, 4 - st.mie[i] - st.te[i]), 0)); if (q < bs || u > xu || (u === xu && d < xd)) { bs = q; xu = u; xd = d; } } }
      if (bs === 1 && ss < 99 && ss >= 2 && xd >= 1 && (st.oya ? xd <= 2 || xu >= 13 : xd === 1 ? xu >= 9 : xd === 2 && xu >= 13)) return ['F', s <= 1 ? 1 : 2];
      return null;
    }
    if (!nr && kumi(c) === 4) {
      let bn = 99, bb = 99, both = false; for (const j of aru) kiru(j, () => { const q = mentsu(c, 0); if (q < bn) { bn = q; both = false; } bb = Math.min(bb, q, chiitoi(c)); if (q === bn && kumi(c) === 4) both = true; }); if (bn > 2 || bb < 1) return null;
      return kiru(k, () => (mentsu(c, 0) > bn ? (kumi(c) === 4 ? ['T', 2] : null) : both ? null : ['T', 1]));
    }
    return null;
  }
  // 1局：その局の自分の番を順に渡す。答え：{mage:[種類, 教本1｜癖2, 曲げなかった番の数], ori:1|2|0, chii:1|2|0}
  function kyoku(sts) {
    let c1 = null, ch = 0, d = 0, f = 0, t1 = 0, tC = 0;
    for (const st of sts) { const b = ban(st); if (!b) continue; if (b[0] === 'F') { f = f || b[1]; continue; } if (b[0] === 'T') { t1 = t1 || b[1]; tC += b[1] === 2; continue; } if (!c1) { c1 = b[0]; ch = b[1]; } if (b[1] === 2) d++; }
    return { mage: c1 ? [c1, ch, d] : null, ori: f, chii: tC >= 2 ? 2 : t1 === 1 ? 1 : 0 };
  }
  // 親で降り始めた後、一向聴に戻っても押し返さないか。1局に1番だけ：リーチ1人（オープンでない）を受けた親が、二向聴で安全な牌を切り、その後で初めて一向聴に取れる番。
  // 残り山35枚以上で、教本が進む牌を切る側（止まる牌なら受け13枚から）の時だけ数える。南3の1着（st.itchaku）は数えない。答え：null か [番の位置, 1 押し返した・安全なまま一向聴を保った など｜2 安全な牌で二向聴以下へ戻した]
  function oyaOshi(sts) {
    let ori = false;
    for (let i = 0; i < sts.length; i++) {
      const st = sts[i]; if (!st.oya || st.naki || st.pon || st.riichi.length !== 1 || st.riichi[0].open) continue; const r = st.riichi[0], c = st.te.slice(); let bs = 99, xu = -1, xd = 0;
      for (let j = 0; j < NK; j++) { if (!c[j]) continue; c[j]--; const q = mukou(c); if (q <= bs) { const u = q === 1 ? susumu(c, q).reduce((a, k) => a + Math.max(0, 4 - st.mie[k] - st.te[k]), 0) : 0, d = dan(st, r, j); if (q < bs || u > xu || (u === xu && d < xd)) { bs = q; xu = u; xd = d; } } c[j]++; }
      if (bs === 2) { ori = ori || dan(st, r, st.hai) === 0; continue; }
      if (!ori || bs > 2) continue;
      if (bs !== 1 || st.nokori < 35 || (st.kyoku === 5 && st.itchaku) || (xd === 3 && xu <= 12)) return null;
      c[st.hai]--; return [i, mukou(c) >= 2 && dan(st, r, st.hai) === 0 ? 2 : 1];
    }
    return null;
  }
  // 線：その癖の番があった局を古い順に並べた列（1 癖の側、0 教本の側）。見るのは新しい30局ぶん。mae＝前に「ある」が出た事があるか
  const ARU = [5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12, 12, 12, 13, 13], NASHI = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 7];      // 6局〜30局
  function sen(retsu, mae) {
    const w = retsu.slice(-30), n = w.length, k = w.reduce((a, b) => a + b, 0), s = retsu.slice(-12);
    const na = mae && s.length === 12 && s.reduce((a, b) => a + b, 0) <= 1;
    return { n, k, to: n < 6 ? 'まだ少ない' : na ? '直ってきた' : k >= ARU[n - 6] ? 'ある' : k <= NASHI[n - 6] ? '出ていない' : 'まだ決まらない' };
  }
  root.KUSE_MIWAKE = { sen, ban, kyoku, oyaOshi, mentsu, chiitoi, yakuari };
})(typeof window !== 'undefined' ? window : globalThis);
