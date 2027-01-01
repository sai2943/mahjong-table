// 月待の夜話：店の短い読み物。待ち席で、レイが話しかけるか、レイを押すと、読む頁を開く。koe＝話しかける時の一言
//   端末には何も書かない。対局・記録・設定にも触れない。app.js からは YOBA.yomeru（今日読める話）と YOBA.hiraku（開く）だけを呼ぶ（このファイルが無くても、待ち席は出る）
//   話を足す時は HANASHI の終わりへ。kara＝この日（端末の日付、年月日の8桁）から読める。文の中の空の行は、場面の変わり目
//   ato＝話の続き（日の順にいくつでも）。kara の日から、話の終わりに「そのあと」として足す（ずっと残る）。mono＝受付の卓に置く物で、kara から made の日まで。物の無い続きもある。seki＝待ち席のテーブルに置く物（配膳の絵と同じ大きさの、透けた絵）
//   短い話は mi: 1。行を [名前, 台詞] にすると、名前と台詞が横に並ぶ。名前の無い行は、その場の様子
window.YOBA = (() => {
  const HANASHI = [{ dai: '七階ぶん', koe: '大晦日にね、\u200bツバメに妙な\u200b頼まれごとをしたの。', kara: 20261231, e: 'robi_oomisoka.webp', bun: [
      '「ねえ、あたしが帰るとき、ちょっと黙っててくれる？」',
      '「……もう帰るの？」',
      '「今、来たとこ！」',
      '大晦日の夜、十時を少し回ったころ。月待の暖簾をくぐったツバメは、若草色の線が入った上着のまま、受付のレイに妙な頼みごとをした。',
      '「今日ね、荷物届けるたびにさ、みんな言ってくれるの。『よいお年を』って」',
      '「ええ」',
      '「で、あたし、ぜんぶ『どうもっ』って」',
      'ツバメは手袋を片方だけはずしたところで、ぺこりと頭を下げた。',
      '「最後の一軒なんか、エレベーターで練習したんだよ。七階まで。今度はこっちから言うぞって」',
      '「それで？」',
      '「どうもっ」',
      'また頭が下がった。二度目はレイもこらえきれずに笑った。',
      '「バイクに戻って、ヘルメットかぶると出てくるんだよねえ。すっごくいい声で」',
      'ツバメは両手でヘルメットをかぶるまねをした。声を出さずに、口だけ大きく、よ、い、お、と、し、を。',
      '「だから、ここではあたしから言う。ちょっと待っててね」',
      '「わかったわ」',
      '奥で椅子を引く音がして、ツバメが呼ばれた。',
      'それから、威勢のいい「ポン！」が二度、受付まで聞こえてきた。',
      'しばらくして、少し小さな「うそぉ」が一度。',
      '',
      'ひとしきり牌の音が続いたあと、ツバメが鞄を肩にかけて戻ってきた。',
      '「じゃ、お先に」',
      'レイはにっこりした。',
      'ツバメもにっこりして、そのまま暖簾をくぐっていった。',
      '階段をたたたっと下りる音が、途中でぴたりとやんだ。',
      '受付の壁には、梅結びの紐で小さな鐘が下げてある。丸い卓灯の明かりに、房から一本だけはねた赤い糸が浮かんでいた。',
      'レイは人差し指でそっとなでつけた。指を離すと、またはねた。',
      'たたたっ。',
      '暖簾の間から、短い茶色の髪がのぞいた。',
      '「……ごめん。今の、七階ぶんくらい待った？」',
      '「そうね。各階に止まったわ」',
      'ツバメは暖簾を持ち上げ、両足をきちんと店の中に入れた。鞄の紐を握り直す。',
      '「レイ、よいお年を」',
      '「ええ。ツバメも、よいお年を」',
      '「ど」まで言いかけて、ツバメはにっと笑った。',
      'ふたりで、ぺこりと頭を下げた。',
      '今度は、足音が一階まで続いた。',
      'レイは、赤い糸をはねたままにしておいた。'
  ] }, { dai: '七つめの日の出', koe: '今年の初日の出、\u200b七つめは、\u200bここで見たの。', kara: 20270102, e: 'robi_shogatsu.webp', bun: [
      '「レイさん、初日の出、見た？」',
      '「ええ。六つほど」',
      '「……お正月、まだ二日だよ？」',
      '月待の受付で、レイは指を折ってみせた。',
      '「海から三つ、山から二つ。あとひとつは、ほとんど人の頭だったわ」',
      'もう片方の手の親指を折りながら、レイはふふっと笑った。',
      '「それ、写真でしょ！」',
      '「みんな、携帯を出してね。ちょっと見てくれって」',
      '「その頭のやつ、ココもちょっと見たいなあ」',
      'ひとしきり笑ってから、ココが首をかしげた。',
      '「じゃあさ、昇ってくるとこは、まだ？」',
      '「そうね。どれも、もう出てたわね」',
      'ココは受付の丸い灯りを見た。その上の壁にはしめ飾り。松の葉の間に、つやつやした赤い実がいくつもついている。',
      '「レイさん。ちょっと、こっち来て」',
      '',
      '夜の十時を少し回った月待で、七つめの初日の出の支度が始まった。',
      'カウンターの前にふたり並んで、ココが片目をつぶった。腕をいっぱいに伸ばして、丸い灯りの手前に右手を横にかざす。',
      '「お日さま、隠れた？」',
      '「右が少し出てるわ」',
      '「じゃ、レイさんがちょっと左に」',
      '「私が動くのね」',
      'ふたりの肩がくっついた。',
      '「はい。今、朝の、すっごく早いとこです」',
      'ココの手が、そろそろと下がっていく。灯りのてっぺんの、小さな真鍮の玉が顔を出した。',
      'そこで、奥の卓からレイを呼ぶ声がした。',
      '「ごめんね、すぐ戻るわ」',
      'おしぼりを三本届けて、空いたグラスを下げて、レイが受付に戻ってみると、まだ朝の、すっごく早いところだった。',
      '出ているのは、真鍮の玉ひとつ。',
      'ココは左手で右の肘を支えていた。',
      '「……ずっと、そうしてたの？」',
      '「だって、今からいいとこだよ」',
      'レイはまた、ココと肩をくっつけた。肘の下にそっと手を差し入れると、ココが左手を抜いた。',
      '指のふちが金色に透けて、光がひとすじ、こぼれた。お日さまは半分まで出たところで一度だけ、ぷるっと震えた。',
      'しめ飾りの松の下に、まんまるな朝日が昇った。',
      '「きれいねえ」',
      '「でしょ！」',
      '「ココも、ちゃんと見えた？」',
      '「うん。レイさん、すっごくいい顔してた！」',
      'レイは隣を向いた。',
      'ココも、こちらを向いていた。',
      '「……もう一度ね」',
      '今度はレイの手が、静かに日を沈めた。'
  ], ato: [{ kara: 20270104, made: 20270110, mono: 'mi', koe: 'しめ飾りを外したらね、\u200b忘れ物がひとつ\u200bあったの。', bun: [
      '三が日が明けて、しめ飾りは外した。',
      '赤い実がひとつ、受付の卓に残っていた。',
      '「あら。落ちてたのね」',
      '「ううん。昇ったとこ」',
      'ココはそれを、丸い灯りの足もとへ置いた。'
  ] }] }, { dai: 'ひとりずつ', koe: 'そこのソファ、\u200bこの間は「ひとり」が\u200bふたりいたの。', kara: 20270111, mi: 1, e: 'bg_hitoyasumi.webp', bun: [
      '負けて、まだちょっと帰りたくないあおい。ソファの端でノートを開いている。卓待ちの宗一郎が、本を片手にやって来た。',
      ['宗一郎', 'ひとりでゆっくりしてるところかね'],
      ['あおい', 'はい。……でも、ここ、空いてます'],
      ['宗一郎', 'それじゃ、私もひとりで'],
      'あおいはノートに、隣の宗一郎は読みかけの頁に、目を落とした。'
  ], ato: [{ kara: 20270115, koe: 'あのふたり、\u200bあれからも\u200b「ひとり」なの。', bun: [
      'また、ふたりともソファにいる。',
      'あおいのノートは、新しい頁。',
      '宗一郎の本のしおりは、まだ初めのほうにはさまっている。'
  ] }, { kara: 20270226, koe: 'あの本、\u200bまだ続いているみたい。', bun: [
      'しおりは、まんなかを越えた。',
      'ノートのあおいは、今夜は卓にいる。空いた隣に、透が座った。',
      ['透', '……どこまで'],
      ['宗一郎', 'ちょうど、面白いところだよ']
  ] }] }, { dai: 'それなら、もう一手', koe: 'この間、牌譜ひとつで、\u200b話が分かれた\u200bふたりがいたわ。', kara: 20270118, mi: 1, e: 'bg_hitoyasumi.webp', bun: [
      '迅が、さっきの局の牌譜をミオに見せている。',
      ['迅', '僕なら、ここで降ります'],
      ['ミオ', '私は、まだ降りません。……久我さん、どこで決めました？'],
      ['迅', 'この牌を引いた時です。受けも狭いし、進めるには危ないのを切るしかないので'],
      ['ミオ', 'こっちの現物なら、二向聴に戻るだけですよ'],
      ['迅', '……それなら僕も、もう一手、行きたいです']
  ] }, { dai: 'お届け先は二階', koe: '雪の降った晩、\u200bツバメに、\u200b動かせない荷物の\u200b配達が入ったの。', kara: 20270125, e: 'robi_taku_erabi.webp', bun: [
      'あおいがノートに雪だるまを描いていた。',
      '頭の丸と、おなかの丸。目がふたつ。腕は木の枝で、頭には小さなバケツ。',
      'その横にもう一つ、同じのを描きかけたところで、仕事帰りの真柴ツバメが、暖簾をくぐってノートをのぞいた。',
      '「そいつ、いま下にいるよ」',
      '「えっ」',
      '「ビルの横、バケツはかぶってないけどね」',
      '「ほんとですか。もう、そんなに積もってるんですか」',
      '月待の窓はすりガラスだ。あおいが来たとき、降りだしたばかりの雪は、肩に落ちるそばから消えていたという。',
      '「このくらいの子」',
      'ツバメは親指と人差し指のあいだを、五センチほど開けてみせた。',
      '「ちっちゃい……！」',
      '「植木鉢のへりに、ちょこんとね」',
      'ツバメは自分の目尻を指先で片方だけ下げた。',
      '「こーんな目、してた」',
      '「見てきます」',
      '立ち上がったあおいの背中へ、卓のほうから、席が空いたと声がかかった。',
      'あおいの右足は暖簾へ、左足は卓へ向いた。',
      '「ああ、どうしよう」',
      'ツバメはこの両足が気に入った。',
      '「はい、お届けにあがります」',
      '「えっ、でも、中に入れたら溶けちゃいますよ」',
      '「そっちは任しといて」',
      '',
      'バイク便の仕事を終えて、ようやく月待まで来たと思ったら、また一件。階段を下りながら、ツバメはひとりで笑った。',
      'しかも今度の荷物ときたら、動かせない。',
      'ツバメは雪だるまの前にしゃがんで、携帯を構えた。',
      '一枚。うん、かわいい。',
      'もう一枚。これもかわいい。',
      'ただ、どっちも、ずいぶん立派な雪だるまに見える。',
      '隣に、何か並べればいい。大きさのわかるもの。',
      '手袋を片方脱いで並べてみたら、そっちが主役になった。',
      'はめ直そうとして、指のところで、ふと思いついた。',
      '撮り直した三枚を届けに行ったのは、ちょうど卓がひと休みに入ったときだった。',
      'あおいは画面を見るなり、声を立てずに笑った。',
      '「……これ、歩いてきたんですか」',
      '「うん、ちょうど通りかかったとこ」',
      '雪だるまの隣に、ツバメの人差し指と中指が、二本の足になって立っている。',
      '次の一枚では、片足が上がっていた。',
      '「この次は？」',
      '「よくぞ聞いてくれました」',
      '三枚目。',
      '雪だるまの隣で、二本の指は、行儀よく正座をしていた。'
  ], ato: [{ kara: 20270129, made: 20270202, seki: 'rei_haizen_shashin.webp', koe: '\u200bこの間の荷物、\u200b二階に\u200b置いてあるの。', bun: [
      'レイは紙に焼いた三枚目を、待ち席のテーブルに立てた。',
      '「これなら、溶けませんね」',
      '「お届けずみだからね」'
  ] }] }, { dai: '返事のいい福', koe: '暖簾の外からね、\u200b変な声がしたの。', kara: 20270203, made: 20270213, seki: 'rei_haizen_mame.webp', e: 'kai_noren.webp', bun: [
      '「福はァ」',
      'と、そこまでは気持ちよく出た。',
      '「……うち」',
      '赤堀剛は、振り上げた拳をそっと下ろした。',
      '節分の晩。月待のある、二階の踊り場である。藍の暖簾の向こうから、牌を切る音がひとつ、やけにはっきり聞こえたのだ。',
      '拳の中には、煎り豆の小袋がひとつ。',
      '「あれ、続きは？」',
      '下から階段を上がってきたツバメが、手すりに肘をついて笑っていた。',
      '「おまえ、今の聞いたか」',
      '「一階まで聞こえたよ、『福は』だけ」',
      '剛は豆の袋をポケットに戻した。',
      '「いっぺんくらい、腹の底から言いてえじゃねえか。せっかく節分なんだからよ」',
      '「うん」',
      '「でもよ。俺だって、次の一枚にうんうん唸ってるときに、耳元で福だの鬼だの言われちゃかなわん」',
      '「それで外でやってたんだ」',
      '「外のつもりだった」',
      '暖簾一枚。見れば見るほど、薄かった。',
      'ツバメは鞄を肩に掛け直すと、剛の横をすり抜けた。',
      '「ちょっと待ってて」',
      '暖簾が揺れて、また静かになった。',
      '「……おい」',
      '「いるよ」',
      'すぐ向こうから声がする。',
      '「じゃ、ちっちゃい声でやってみて」',
      '「だから俺はでっかい声でだな」',
      '「いいから、いっぺん」',
      '剛は渋々、暖簾に顔を寄せた。',
      '「福は、うち」',
      '「はあい」',
      '返事があった。',
      '剛は一歩下がった。',
      '「……おまえ、福か」',
      '「うん、今、着いたとこ」',
      '若草色の線の入った深緑の袖がにゅっと出て、暖簾を片方、持ち上げた。',
      '「で、入んないの？」',
      '「待て。もう一回だ」',
      '剛はしゃがんだ。暖簾の下にのぞいている、靴のつま先めがけて言ってみた。',
      '「福はうち」',
      '「はいはい、ここにいまーす」',
      '向こうもしゃがんだらしい。声がちゃんと下から来た。',
      '剛は口を両手で押さえ、しゃがみ込んだまま、ひとしきり笑った。',
      '',
      '月待に入ってから、ツバメが手を出した。',
      '「福のぶんは？」',
      '「おう。取っとけ」',
      '豆をひと袋、手のひらに載せた。',
      '「でっかい声のほうは、もういいの？」',
      '剛は、ちょっと考えた。',
      '「どこまで小さくしても聞こえるか、やっていいか」',
      '「いいよ」',
      'ふくはうち。',
      'とうとう声を出さずに、口だけ動かした。',
      'ツバメは豆の袋を頭の上まで高く挙げて、かさっ、と鳴らした。'
  ], ato: [{ kara: 20270208, koe: '節分が済んでも、\u200b暖簾の前で\u200b立ち止まる人が\u200bいるの。', bun: [
      '節分は、もう済んだ。',
      '剛が暖簾の前で、ひとつ咳払いをした。',
      '「はあい」',
      '「……まだ何も言ってねえ」'
  ] }] }, { dai: '「う」の置き場所', koe: '小さい紙と、\u200bずっと\u200bにらめっこしている\u200b子がいたの。', kara: 20270210, e: 'robi_taku_erabi.webp', bun: [
      '「ありがと」',
      '「まあ。どういたしまして」',
      '「あ、すみません。今のは、練習です」',
      '「そう。私、ずいぶん早くお返事しちゃったわね」',
      '瀬名あおいはノートで顔を隠した。その向こうで、志津がころころ笑っている。',
      '二月十四日をひかえた夜。月待のソファで、あおいは膝の上に一枚の紙を載せていた。ひと口で食べられるチョコレートと、ちょうど同じ大きさに切ってある。',
      '「チョコの上に、チョコで字を書くんです。こういう、小っちゃい袋の先を、ちょんって切って」',
      '指先で三角を作ってみせる。',
      '「それで、さっきから、ここに『ありがとう』って書きたいんですけど」',
      'ノートを開く。小さな長方形がずらりと並んでいた。',
      'ありがと。ありがと。ありがと。',
      '枠の外に、いくつも「う」。',
      '「はじめの『あ』を小さくなさったら？」',
      '「やりました」',
      '次のページには、小さな、小さな「あ」。そこから一文字ずつ、だんだん元気よくなって、「と」でちょうど端っこに着く。',
      '「五つに区切ってみたんです。でも、本番のチョコには罫線がないので」',
      'あおいは、はみ出た一文字を鉛筆のお尻でつついた。',
      '「……悔しいです」',
      '志津はしばらくその一列を眺めていた。',
      '「これ、どなたに差し上げるの？」',
      '「学校で隣の席の子です。今日、わたしの両手がふさがってるときに、袖をこうやって」',
      'あおいは鉛筆を置いて、ずり落ちた袖口をちょいちょいとまくった。',
      '「そのとき、あなたは何ておっしゃったの？」',
      '「『ありがと』って」',
      'ふたりでノートを見た。',
      'あおいは、ゆっくり、ためしに言ってみた。',
      '「……ありがと」',
      '「ええ。今度はお返事しないでおくわね」',
      '',
      'ひとしきり卓を囲んでから、あおいはもう一度、志津のところへ来た。',
      '「これにします」',
      '紙の真ん中に、のびのびと四文字。最後の「と」の先が、ちょっと上を向いていた。',
      '「まあ、いいわね」',
      '「はい。で、こっちは、わたしのです」',
      'ノートの隅に、小さな丸がひとつ。その中に、一文字。',
      '「やっぱり書くの？」',
      '「はい。『う』だけのチョコも、一個作ります」',
      'あおいは鉛筆で丸を少し大きくした。',
      '「ここまで練習したので」'
  ], ato: [{ kara: 20270214, made: 20270220, seki: 'rei_haizen_choko.webp', koe: 'あの小さい字の練習、\u200b続きがあったの。', bun: [
      '志津の湯のみの隣に、丸いチョコがひとつ。',
      '「『う』、二個できたんです」',
      '志津は、今度は少し待ってから言った。',
      '「どういたしまして」'
  ] }] }, { dai: '笑ったの、だれ？', koe: '窓ぎわの卓がね、\u200bやけに\u200b楽しそうだったの。', kara: 20270217, e: 'robi_taku_erabi.webp', bun: [
      '窓ぎわの卓で、志津が何か言った。',
      '「あら。もう一回、言いましょうか。」',
      '「二度目は、笑いますよ。」',
      '先に吹き出したのは、透だった。',
      '階段を上がってきた足音が、そこで止まった。',
      '「ツバメ、おつかれ。何か飲む？」',
      '「あとでいいよ。ね、今の笑い声、迅？」',
      'レイは笑って、待ち席をすすめた。',
      '「……僕、ここまで。」',
      '「お茶、向こうで飲んでく？」',
      '透はうなずいて、ソファへ移った。',
      '空いた席の小さな台を、レイが拭いている。',
      '「今のうちに、練習なさる？」',
      '「……すました顔の、ですか。」',
      'レイが台を拭き終えるより先に、迅の口元がゆるんだ。',
      '「さっき、迅が笑ってたでしょ」',
      '「……あれ、僕。」',
      'ツバメの「えっ」は、窓ぎわの二人にまで聞こえた。',
      '「ツバメ、さっき透がいたところ、どう？」',
      '「うん。あたし、あの話の続きが聞きたい」',
      '「志津さん、さっきの、もう一回！」',
      '「あら。じゃあ先生、覚悟はいい？」',
      '志津が続きを言う前に、もう笑い声が上がった。',
      '帰りかけた透が、暖簾を上げたまま足を止めた。',
      '「今のは、誰だと思う？」',
      '「……今度は、迅。」',
      '暖簾が戻った。',
      '笑い声だけが、もう一段下までついてきた。'
  ], ato: [{ kara: 20270219, koe: '楽しそうだった晩にね、\u200bあとから\u200b来た人がいたの。', bun: [
      'その晩の帰りぎわ、ツバメは待ち席の前で足を止めた。',
      '先客がいる。樫村宗一郎が、冷めたお茶を横に置いて本を開いていた。',
      'ツバメは座らずに、頭だけ下げた。',
      '「こんばんは」',
      '「おや、ツバメさん」',
      '「さっき、うるさかったでしょ」',
      '「そうだったかい。本に夢中でねえ」',
      '宗一郎の親指は、開いた頁の一行目を押さえたままだった。'
  ] }] }];
  const KIRANU = /久我さん|決めました|狭いし|進めるには|しかないので|だけですよ|行きたいです|ところかね|空いてます|落とした|座った|はさまっている/g;   // 短い話で、行の終わりで分けない言葉
  const kyou = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const yomeru = () => HANASHI.filter((h) => kyou() >= h.kara), ima = () => yomeru().pop();   // いちばん新しい、もう読める話
  const MONO = { mi: 'url(mono_mi.webp)' };   // 受付の絵（1380×920）と同じ枠に、同じ合わせ方で重ねる
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  let ura = [], P = null, at = 0;

  function toji() {
    oboeru(); ima2 = null; P.classList.remove('on');
    document.getElementById('lobby').inert = false; ura.forEach((e) => { e.inert = false; }); ura = [];
    openLobby();
    const b = document.querySelector('#lobby .rbrei'); if (b) b.focus({ preventScroll: true });
  }
  // kara＝読み始める段、kaku(話, 今の段, 終わりまで見えたか)＝読んだ所を覚える、doko(話)＝ほかの話の読みかけの段。どれも無くても開く
  let ima2 = null;
  const DAN = '#yoba .ybbun > :is(p, hr), #yoba .ybato > :is(p, hr)';   // 段＝本文の行と、続きの行。上から通しで数える
  const deta = (h) => (h.ato || []).filter((a) => kyou() >= a.kara);   // 今日までに出ている続き
  // 出ている続きを、古い順に。dan＝その続きの最初の段（hiraku の kara に渡すと、そこから読める）
  const tsuzuki = (h) => { let dan = h.bun.length; return deta(h).map((a) => { const r = { kara: a.kara, koe: a.koe, dan }; dan += a.bun.length; return r; }); };
  const danImoto = () => { const y = P.querySelector('.yb'), t = y.getBoundingClientRect().top + 8; return Math.max(0, [...P.querySelectorAll(DAN)].findIndex((p) => p.getBoundingClientRect().bottom > t)); };
  const oboeru = () => { if (ima2 && ima2.kaku) ima2.kaku(ima2.h, danImoto(), ima2.owari); };
  function hiraku(h, kara, kaku, doko, taku) {
    if (ima2) oboeru();
    if (!P) {
      P = mk('div', 'panel'); P.id = 'yoba'; P.setAttribute('role', 'dialog');
      // 開いた直後の二度押しで、すぐ閉じないように（場所が 0,0 のキーボードは受ける）
      P.addEventListener('click', (e) => { if (performance.now() < at && (e.clientX || e.clientY)) { e.stopPropagation(); e.preventDefault(); } }, true);
      P.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); toji(); } });
      document.getElementById('lobby').after(P);
    }
    const yomu = mk('div', 'yb'), bun = mk('div', 'ybbun'), e = mk('div', 'ybe'), x = mk('button', 'ybx', '席に戻る');
    P.setAttribute('aria-label', `夜話「${h.dai}」`); P.classList.toggle('mi', !!h.mi);
    e.style.backgroundImage = `url(${h.e})`; e.setAttribute('aria-hidden', 'true');
    const gyou = (t) => {
      if (!Array.isArray(t)) return t ? mk('p', /^「.*」$/.test(t) ? 'hana' : '', t.replace(KIRANU, (m) => [...m].join('\u2060'))) : mk('hr');
      const p = mk('p', 'kake'); p.append(mk('b', '', t[0]), mk('span', '', `「${t[1].replace(KIRANU, (m) => [...m].join('\u2060'))}」`)); return p;
    };
    bun.append(mk('small', '', 'レイの夜話'), mk('h2', '', h.dai), ...h.bun.map(gyou));
    deta(h).forEach((a) => {
      const n = mk('section', 'ybato'); n.append(mk('small', '', 'そのあと'), ...a.bun.map(gyou)); bun.append(n);
      if (!a.mono) return;
      const z = mk('div', 'ybmono'), sono = z.style.backgroundImage = `${MONO[a.mono]}, url(robi_uketsuke.webp)`; z.setAttribute('aria-hidden', 'true'); n.append(z);
      if (window.IntersectionObserver) new IntersectionObserver((v) => { e.style.backgroundImage = v[v.length - 1].isIntersecting ? sono : `url(${h.e})`; }, { root: yomu, rootMargin: '0px 0px -45% 0px' }).observe(n);   // 続きまで来たら、横の絵も、その日の受付へ替わる
    });
    // 前に出た話も、終わりから読める
    const hoka = yomeru().filter((x) => x !== h).reverse();
    if (hoka.length) { const n = mk('nav', 'ybhoka'); n.append(mk('small', '', 'ほかの夜話'), ...hoka.map((o) => { const b = mk('button', '', o.dai); b.type = 'button'; b.addEventListener('click', () => hiraku(o, doko ? doko(o) : 0, kaku, doko, taku)); return b; })); bun.append(n); }
    yomu.tabIndex = 0; yomu.appendChild(bun);
    x.type = 'button'; x.addEventListener('click', toji);
    P.replaceChildren(e, yomu, x);
    if (taku) { const t = mk('button', 'ybx ybtaku', taku.ji); t.type = 'button'; t.addEventListener('click', (e) => { toji(); taku.iku(e); }); P.append(t); }
    at = performance.now() + 350;
    P.classList.add('on');
    document.getElementById('lobby').inert = true; ura = [...P.parentNode.children].filter((e) => e !== P && !e.inert); ura.forEach((e) => { e.inert = true; });
    yomu.focus({ preventScroll: true });
    const dan = P.querySelectorAll(DAN), kono = ima2 = { h, kaku, owari: false };
    yomu.scrollTop = kara && dan[kara] ? dan[kara].offsetTop - 14 : 0;
    if (window.IntersectionObserver) { const o = new IntersectionObserver((x) => { if (x[x.length - 1].isIntersecting) { o.disconnect(); kono.owari = true; if (ima2 === kono) oboeru(); } }, { root: yomu, threshold: .9 }); o.observe(dan[dan.length - 1]); }
  }
  function okuSeki() {   // 話に出た小さな物を、待ち席のテーブルに置く。配膳の絵の上に、同じ大きさで重ねる
    const k = kyou(), a = HANASHI.flatMap((h) => [h, ...(h.ato || [])]).find((a) => a.seki && k >= a.kara && k <= a.made), g = document.querySelector('#lobby .rbhai > img');
    if (!a || !g || document.querySelector('#lobby .rbseki')) return;
    const i = mk('img', 'rbseki'); i.alt = ''; i.src = a.seki; g.after(i);
  }
  function oku() {   // 話に出た小さな物を、受付の卓に置く。絵だけで、押す物ではない
    const k = kyou(), a = HANASHI.flatMap((h) => h.ato || []).find((a) => a.mono && k >= a.kara && k <= a.made), e = document.querySelector('#lobby .rbmono'), g = document.querySelector('#lobby .rbart > .rbbg');
    if (!a || !g) { if (e) e.remove(); return; }
    if (e) return;
    const m = mk('span', 'rbmono'); m.style.backgroundImage = MONO[a.mono]; g.after(m);
  }
  const css = mk('style');
  css.textContent = `
.rbmono { position: absolute; left: 0; top: 62%; width: 100%; aspect-ratio: 3 / 2; min-height: 103%; transform: translateY(-63%); background: 50% 50% / cover no-repeat; }
@media (orientation: portrait) { .rbmono { width: 164%; left: -20%; top: 49%; min-height: 0; } }
#yoba .ybato { margin-top: 34px; } #yoba.mi .ybato { margin-top: 20px; } #yoba .ybato small { display: block; margin-bottom: 8px; color: #e3bd84; } #yoba .ybmono { display: none; height: 150px; margin-top: 18px; border-radius: 6px; background: no-repeat 50% 69% / 1150px auto; } @media (max-width: 559px) { #yoba .ybmono { display: block; } }   /* 横は右の絵が替わる。縦は上の絵に卓が入らないので、ここに置く */
#yoba { z-index: 32; background: #0f1b26; color: #f3ead8; overflow: hidden; }
#yoba .ybe { position: absolute; top: 0; right: 0; bottom: 0; width: 34%; background: no-repeat 57% 0 / auto 128%; -webkit-mask-image: linear-gradient(90deg, transparent, #000 45%); mask-image: linear-gradient(90deg, transparent, #000 45%); }
#yoba .yb { position: absolute; inset: 0; overflow: hidden auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; outline: none; }
#yoba .ybbun { box-sizing: border-box; width: 70%; max-width: 680px; padding: calc(22px + var(--sat)) 20px calc(72px + var(--sab)) calc(28px + var(--sal)); font: 400 17px/1.95 "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif; line-break: strict; }
#yoba small { font-size: 13px; line-height: 1.5; color: #b9c2c4; }
#yoba h2 { margin: 0 0 20px; font-size: 25px; line-height: 1.45; font-weight: 600; }
#yoba .ybbun p { margin: 0 0 9px; }
#yoba .ybbun p.hana { padding-left: .5em; text-indent: -.5em; }
#yoba .kake { display: grid; grid-template-columns: 3.1em 1fr; align-items: baseline; } #yoba .kake b { font-weight: 600; font-size: 14px; color: #e3bd84; } #yoba.mi .ybbun { width: 64%; padding-top: calc(14px + var(--sat)); padding-right: 8px; line-height: 1.75; } #yoba.mi h2 { margin-bottom: 12px; } #yoba.mi .ybbun p { margin-bottom: 11px; }
#yoba.mi .ybe { width: 44%; background: no-repeat 21% 62% / auto 140%; }
@media (max-width: 700px) and (orientation: landscape) { #yoba.mi .ybbun { width: 73%; padding-top: 5px; } #yoba.mi h2 { margin-bottom: 5px; } #yoba.mi .ybbun p { margin-bottom: 5px; } #yoba.mi .ybe { width: 40%; background-position: 22% 62%; background-size: auto 120%; } }
#yoba .ybhoka { margin-top: 34px; padding-top: 10px; border-top: 1px solid #7d7a6c66; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 18px; } #yoba .ybhoka button { min-width: 44px; min-height: 44px; padding: 0 4px; border: 0; background: none; color: #f0d3a4; font: inherit; } #yoba.mi .ybhoka { margin-top: 2px; padding-top: 0; }   /* 短い話は、1画面めの下に「ほかの夜話」の頭が見えるように */
#yoba hr { width: 56px; margin: 30px 0; border: 0; border-top: 1px solid #7d7a6c; }
#yoba .ybx { position: absolute; right: calc(16px + var(--sar)); top: calc(12px + var(--sat)); min-height: 44px; padding: 0 16px; border: 1px solid #5d6f7c; border-radius: 10px; background: #1a2b38; color: inherit; font: inherit; font-size: 15px; } #yoba .ybtaku { right: auto; left: calc(16px + var(--sal)); }
@media (max-width: 559px) { #yoba .ybe { width: 100%; bottom: auto; height: calc(160px + var(--sat)); background-position: 45% 6%; background-size: auto 420px; -webkit-mask-image: linear-gradient(#000 60%, transparent); mask-image: linear-gradient(#000 60%, transparent); } #yoba .yb { top: calc(160px + var(--sat)); } #yoba.mi .ybe { width: 100%; background-position: 30% 66%; background-size: auto 330px; } #yoba .ybbun, #yoba.mi .ybbun { width: auto; padding-top: 6px; padding-left: calc(20px + var(--sal)); } }
`;
  document.head.appendChild(css);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) oku(); });   // 開いたまま日をまたいだ時も、戻った時に置く・しまう
  return { yomeru, hiraku, tsuzuki, oku, okuSeki, fuda: () => null };   // fuda＝前の版の app.js が残っていた時に、止まらないように
})();
