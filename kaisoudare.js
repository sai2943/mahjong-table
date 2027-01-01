'use strict';
// ---- 夜話「笑ったの、だれ？」（窓ぎわの卓と待ち席を行き来する晩）の回想。進め方と字は kaisou.js、立ち絵と一枚絵の出し方は kaisoumijikai.js ----
if (window.KAISOU && KAISOU.tasu && KAISOU.futari) (() => {
  const Z = (n) => [`zan/${n}.webp`, 683, 1024], J = (n) => [`${n}.webp`, 683, 1024], { futari, ichimai } = KAISOU, heya = ['taku', 900, 1536, 318, 1010, 1480, 215, 1.5, .8], uke = ['ukedai', 380, 1000, 180, 480, 900, 120, 1.5, .8, 1380], soto = ['iriguchi', 420, 1240, 90, 470, 960, 120, 1.2, .82];
  const SHI = { na: '志津', kao: ['shizu', 'shizu_good'], h: 630, y: 46 }, JIN = { na: '迅', kao: ['jin', 'jin_think'], h: 630, y: 40 }, REI = { na: 'レイ', kao: ['tebura', 'warau'], h: 640, y: 46 }, TO = { na: '透', kao: ['toru', 'toru_good', 'toru_sad', 'toru_think'], h: 640, y: 40 }, TSU = { na: 'ツバメ', kao: ['tsu', 'tsu_good', 'tsu_riichi'], h: 620, y: 54 };
  KAISOU.tasu('笑ったの、だれ？', {
    dare: ['志津', '迅', 'レイ', 'ツバメ', '透', 'レイ', '志津', '迅', 'ツバメ', '透', 'レイ', 'ツバメ', 'ツバメ', '志津', 'レイ', '透'], gawa: { 志津: 'hidari', 迅: 'migi', レイ: 'hidari', 透: 'migi', ツバメ: 'migi', 宗一郎: 'hidari' },
    e: { sofa: ['kai_sofa.webp', 1672, 941], so: J('soichiro'), so_good: J('soichiro_good'), taku: ['robi_taku_erabi.webp', 1536, 1024], ukedai: ['robi_uketsuke.webp', 1380, 920], iriguchi: ['robi_iriguchi.webp', 1536, 1024], shizu: J('shizu'), shizu_good: J('shizu_good'), jin: J('jin'), jin_think: J('jin_think'), tebura: ['rei_tebura.webp', 1024, 1536], warau: ['rei_warau.webp', 1024, 1536], toru: Z('toru'), toru_good: Z('toru_good'), toru_sad: Z('toru_sad'), toru_think: Z('toru_think'), tsu: Z('tsubame'), tsu_good: Z('tsubame_good'), tsu_riichi: Z('tsubame_riichi') },
    ba: {
      kaeri: futari(heya, { na: '宗一郎', kao: ['so', 'so_good'], h: 640, y: 40 }, TSU), sofa: ichimai('sofa', { hon: [835, 1525, 470, 900, 1420, .02], sokao: [790, 1630, 20, 980, 1310, .02] }, 2.6),
      heya: ichimai('taku', { mado: [1000, 1500, 300, 1040, 1480, .1] }, 6, 1536, 1024),
      mon: ichimai('iriguchi', { zentai: [120, 1436, 150, 330, 1240, .1], yori: [330, 1130, 240, 400, 1030, .1] }, 4, 1536, 1024),
      shijin: futari(heya, SHI, JIN), shitsu: futari(heya, SHI, TSU), jinyori: futari(heya, SHI, { ...JIN, h: 900, y: 8 }), toruyori: futari(heya, SHI, { ...TO, h: 860, y: 10 }), reitoru: futari(heya, REI, TO),
      reitsu: futari(uke, REI, TSU), torutsu: futari(uke, TO, TSU), yami: futari(soto, REI, TO)
    },
    L: [
      { n: 0, ba: 'heya', me: 'mado', kiri: 'akari', ma: .6 },
      { n: 1, ba: 'shijin', hi: 'shizu', mi: 'jin', kiri: 'kasaneru' },
      { n: 2, ba: 'shijin', hi: 'shizu', mi: 'jin' },
      { n: 3, ba: 'toruyori', mi: 'toru_good', kiri: 'kasaneru', ma: .5 },
      { n: 4, ba: 'mon', me: 'zentai', kiri: 'kasaneru', ma: .5 },
      { n: 5, ba: 'reitsu', hi: 'tebura', mi: 'tsu', kiri: 'kasaneru' },
      { n: 6, ba: 'reitsu', hi: 'tebura', mi: 'tsu_good' },
      { n: 7, ba: 'reitsu', hi: 'warau', mi: 'tsu_good' },
      { n: 8, ba: 'reitoru', hi: 'tebura', mi: 'toru', kiri: 'kasaneru', ma: .4 },
      { n: 9, ba: 'reitoru', hi: 'tebura', mi: 'toru' },
      { n: 10, ba: 'reitoru', hi: 'tebura', mi: 'toru_good' },
      { n: 11, ba: 'reitoru', hi: 'tebura', ma: .5 },
      { n: 12, ba: 'shijin', hi: 'shizu', mi: 'jin', kiri: 'kasaneru' },
      { n: 13, ba: 'shijin', hi: 'shizu', mi: 'jin_think', ma: .3 },
      { n: 14, ba: 'jinyori', mi: 'jin', kiri: 'kasaneru', ma: .6 },
      { n: 15, ba: 'torutsu', hi: 'toru', mi: 'tsu_good', kiri: 'kasaneru' },
      { n: 16, ba: 'torutsu', hi: 'toru_sad', mi: 'tsu_good', ma: .5 },
      { n: 17, ba: 'shijin', hi: 'shizu', mi: 'jin_think', kiri: 'kasaneru', ma: .3 },
      { n: 18, ba: 'reitsu', hi: 'tebura', mi: 'tsu', kiri: 'kasaneru' },
      { n: 19, ba: 'reitsu', hi: 'tebura', mi: 'tsu_good' },
      { n: 20, ba: 'shitsu', hi: 'shizu', mi: 'tsu_good', kiri: 'kasaneru', ma: .3 },
      { n: 21, ba: 'shijin', hi: 'shizu', mi: 'jin_think', kiri: 'kasaneru' },
      { n: 22, ba: 'heya', me: 'mado', kiri: 'kasaneru', ma: .6 },
      { n: 23, ba: 'yami', mi: 'toru_think', kiri: 'kasaneru', ma: .5 },
      { n: 24, ba: 'yami', hi: 'tebura', mi: 'toru_think' },
      { n: 25, ba: 'yami', hi: 'tebura', mi: 'toru', ma: .5 },
      { n: 26, ba: 'mon', me: 'yori', kiri: 'kasaneru', ma: .5 },
      { n: 27, ba: 'mon', me: 'zentai', ma: .4 }
    ],
    ato: { 20270219: [
      { ba: 'kaeri', mi: 'tsu', kiri: 'akari', ma: .6 },
      { bu: 0, ba: 'sofa', me: 'sokao', kiri: 'kasaneru', ma: .4 },
      { bu: 1, ba: 'sofa', me: 'hon' },
      { ba: 'kaeri', mi: 'tsu', kiri: 'kasaneru', ugoki: 'mi-ojigi', ma: .3 },
      { na: 'ツバメ', ba: 'kaeri', mi: 'tsu_good' },
      { na: '宗一郎', ba: 'kaeri', hi: 'so', mi: 'tsu', ma: .2 },
      { na: 'ツバメ', ba: 'kaeri', hi: 'so', mi: 'tsu_good' },
      { bu: 0, na: '宗一郎', ba: 'kaeri', hi: 'so_good', mi: 'tsu' },
      { bu: 1, na: '宗一郎', ba: 'kaeri', hi: 'so_good', mi: 'tsu' },
      { ba: 'sofa', me: 'hon', kiri: 'kasaneru', ma: .6 }
    ] } });
})();
