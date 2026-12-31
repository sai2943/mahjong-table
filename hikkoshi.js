// 引っ越し：このページの記録と設定を、iPhone のアプリの月待へ渡す。「設定」の「記録」に出す
//   ホーム画面の月待とアプリは、記録の置き場が別なので、写しを取ってアプリに渡す。ここの記録は消さない
//   ログインの印は渡さない（同じ印を2か所で使うと、両方のログインが切れる事がある）。切れた絵文字は直して渡す（1つでもあると、アプリが荷物を開けない）
window.HIKKOSHI = (() => {
  'use strict';
  const nozoku = (k) => k.startsWith('mj_auth') || k === 'tsuki.app.v1' || k === 'tsuki.hikae.v1';
  function nimotsu() {
    if (typeof saveLocal === 'function') saveLocal();   // 打ちかけの局も、今の所まで
    const ls = {}; let nagasa = 0;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!nozoku(k)) { const v = localStorage.getItem(k); ls[k] = v.toWellFormed ? v.toWellFormed() : v; nagasa += k.length + ls[k].length; } }
    return JSON.stringify({ tsukimachi_hikkoshi: 1, n: Object.keys(ls).length, nagasa, ls });   // 数と長さ＝途中で切れた物を、アプリが見分ける
  }
  // ログインしていて、まだネットに送っていない五等の局があるか。残したまま引っ越すと、後で両方から送り、保存先に同じ局が2つ並ぶ
  const nokori = () => { try { return !!localStorage.getItem('mj_auth') && typeof ARCH !== 'undefined' && Object.keys(ARCH.dirty).length > 0; } catch (e) { return false; } };
  function dasu() {
    const app = !!window.TSUKI_APP, oku = document.querySelector('#menu .sx[data-ok="kiroku"]');
    if (!oku || document.getElementById('hikkoshi') || !(app || /iPhone/.test(navigator.userAgent))) return;
    const b = document.createElement('button'), p = document.createElement('p');
    b.type = 'button'; b.className = 'plain'; b.id = 'hikkoshi'; p.className = 'small'; p.setAttribute('role', 'status');
    b.textContent = app ? '前の月待から引っ越す' : 'アプリへ引っ越す';
    if (!app) p.textContent = 'iPhone に、アプリの月待を入れた後で使います。ここの記録は消えません';
    let zumi = false, kiita = 0;
    b.addEventListener('click', async () => {
      if (app) { window.webkit.messageHandlers.tsuki.postMessage({ t: 'hikkoshi' }); return; }
      if (zumi) { zumi = false; b.textContent = 'アプリへ引っ越す'; location.href = 'tsukimachi://hikkoshi'; return; }
      if (kiita < 2 && nokori()) {   // 送り直しは、待つだけでは動かない。押すたびに頼む。3回めは、送り残しのまま写しを取る
        kiita++; try { if (db) resendDirty(); else connectDb().catch(() => {}); } catch (e) { /* 送れない時は、次に押した時にまた知らせる */ }
        p.textContent = kiita < 2 ? 'まだネットに送っていない局があるので、いま送っています。10秒ほど待って、もう一度押してください' : 'まだ送り終えていません。電波のある所で少し待ってから、もう一度押してください。それでも残っていたら、残したまま写しを取ります';
        return;
      }
      kiita = 0; const s = nimotsu();
      try { await navigator.clipboard.writeText(s); } catch (e) {
        const f = new File([s], 'tsukimachi-hikkoshi.json', { type: 'application/json' });
        try { await navigator.share({ files: [f] }); p.textContent = '「ファイルに保存」をしたら、アプリの「ファイルから」で選んでください'; } catch (x) { if (x && x.name !== 'AbortError') p.textContent = '写しを取れませんでした。もう一度押してください'; }
        return;
      }
      zumi = true; b.textContent = 'アプリを開いて受け取る'; p.textContent = '記録の写しを取りました。ほかの物をコピーする前に、アプリで受け取ってください';
    });
    const saki = document.getElementById('copylog'); if (saki) saki.after(b, p); else oku.append(b, p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dasu); else dasu();
  return { nimotsu };
})();
