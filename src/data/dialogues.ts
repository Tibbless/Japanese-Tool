// Model conversations, the core of college Japanese courses (Genki's 会話, Jorden's "core conversations"):
// short, natural exchanges in a real situation, practised until they can be performed. Every kanji
// carries furigana so the spoken form can be checked. Notes explain the social side ("performed culture").

export interface Line { who: 'A' | 'B'; jp: string; en: string }
export interface Dialogue {
  id: string;
  level: number;
  title: string;
  situation: string;
  roles: { A: string; B: string };
  lines: Line[];
  notes: string[];
}

export const DIALOGUES: Dialogue[] = [
  {
    id: 'd5-intro', level: 5, title: '{初|はじ}めまして', situation: 'At a welcome party, a new exchange student meets someone from the Japanese class.',
    roles: { A: 'Sato (Japanese student)', B: 'You (exchange student)' },
    lines: [
      { who: 'A', jp: 'こんにちは。{初|はじ}めまして。{佐藤|さとう}です。', en: 'Hello. Nice to meet you. I\'m Sato.' },
      { who: 'B', jp: '{初|はじ}めまして。スミスです。どうぞよろしくお{願|ねが}いします。', en: 'Nice to meet you. I\'m Smith. I look forward to getting to know you.' },
      { who: 'A', jp: 'スミスさんはどちらから{来|き}ましたか。', en: 'Where are you from, Mr/Ms Smith?' },
      { who: 'B', jp: 'アメリカから{来|き}ました。シカゴの{出身|しゅっしん}です。', en: 'I came from America. I\'m from Chicago.' },
      { who: 'A', jp: 'そうですか。{専攻|せんこう}は{何|なん}ですか。', en: 'I see. What\'s your major?' },
      { who: 'B', jp: '{経済|けいざい}です。{佐藤|さとう}さんは？', en: 'Economics. And you, Sato?' },
      { who: 'A', jp: '{私|わたし}は{英語|えいご}です。よかったら、{一緒|いっしょ}に{勉強|べんきょう}しませんか。', en: 'Mine is English. If you like, shall we study together?' },
      { who: 'B', jp: 'いいですね。{私|わたし}が{英語|えいご}を{教|おし}えますから、{日本語|にほんご}を{教|おし}えてください。', en: 'Sounds good. I\'ll teach you English, so please teach me Japanese.' },
    ],
    notes: [
      'どうぞよろしくお願いします closes a self-introduction. It has no neat English equivalent: it asks for good will in the relationship that is starting.',
      'Japanese avoids あなた ("you"). Use the person\'s name + さん, as B does with 佐藤さんは？ ("and you, Sato?").',
      'Never add さん to your own name.',
    ],
  },
  {
    id: 'd5-konbini', level: 5, title: 'コンビニで', situation: 'Paying at a convenience store.',
    roles: { A: 'Clerk', B: 'You (customer)' },
    lines: [
      { who: 'A', jp: 'いらっしゃいませ。', en: 'Welcome.' },
      { who: 'B', jp: 'すみません、このお{弁当|べんとう}をください。', en: 'Excuse me, this boxed lunch, please.' },
      { who: 'A', jp: 'お{弁当|べんとう}、{温|あたた}めますか。', en: 'Shall I heat up the bento?' },
      { who: 'B', jp: 'はい、お{願|ねが}いします。', en: 'Yes, please.' },
      { who: 'A', jp: '{袋|ふくろ}はご{利用|りよう}ですか。', en: 'Will you need a bag?' },
      { who: 'B', jp: 'いいえ、{大丈夫|だいじょうぶ}です。いくらですか。', en: 'No, I\'m fine. How much is it?' },
      { who: 'A', jp: '{五百|ごひゃく}{八十|はちじゅう}{円|えん}です。', en: 'That\'s 580 yen.' },
      { who: 'B', jp: 'カードでいいですか。', en: 'Is a card OK?' },
      { who: 'A', jp: 'はい、どうぞ。ありがとうございました。', en: 'Yes, go ahead. Thank you very much.' },
    ],
    notes: [
      'いらっしゃいませ is a greeting from staff; customers don\'t answer it. A small nod is enough.',
      '大丈夫です ("I\'m fine") is the everyday polite way to decline an offer. いいです can also mean "no thanks", but it is ambiguous; intonation decides.',
      'Clerks speak in set honorific phrases (ご利用ですか). You answer in plain polite です/ます.',
    ],
  },
  {
    id: 'd5-michi', level: 5, title: '{道|みち}を{聞|き}く', situation: 'Asking a passer-by for directions to the station.',
    roles: { A: 'You', B: 'Passer-by' },
    lines: [
      { who: 'A', jp: 'あのう、すみません。{駅|えき}はどこですか。', en: 'Um, excuse me. Where is the station?' },
      { who: 'B', jp: '{駅|えき}ですか。この{道|みち}をまっすぐ{行|い}ってください。', en: 'The station? Go straight along this road.' },
      { who: 'B', jp: '{二|ふた}つ{目|め}の{信号|しんごう}を{右|みぎ}に{曲|ま}がってください。', en: 'Turn right at the second traffic light.' },
      { who: 'A', jp: '{二|ふた}つ{目|め}の{信号|しんごう}を{右|みぎ}ですね。', en: 'Right at the second light, OK.' },
      { who: 'B', jp: 'はい。{銀行|ぎんこう}の{隣|となり}にありますよ。', en: 'Yes. It\'s next to the bank.' },
      { who: 'A', jp: '{歩|ある}いて{何分|なんぷん}ぐらいかかりますか。', en: 'About how many minutes does it take on foot?' },
      { who: 'B', jp: '{十分|じゅっぷん}ぐらいです。', en: 'About ten minutes.' },
      { who: 'A', jp: 'わかりました。どうもありがとうございました。', en: 'I understand. Thank you very much.' },
    ],
    notes: [
      'あのう、すみません is the polite way to start talking to a stranger. あのう softens it.',
      'Repeating back the key information, ending in ね, checks that you understood (二つ目の信号を右ですね).',
      '十分 is read じゅっぷん (also じっぷん) here; じゅうぶん is a different word, "enough".',
    ],
  },
  {
    id: 'd4-sasoi', level: 4, title: '{映画|えいが}に{誘|さそ}う', situation: 'Inviting a classmate to a movie, and settling on a day.',
    roles: { A: 'You', B: 'Classmate (Yamada)' },
    lines: [
      { who: 'A', jp: '{山田|やまだ}さん、{今度|こんど}の{土曜日|どようび}、{暇|ひま}ですか。', en: 'Yamada, are you free this Saturday?' },
      { who: 'B', jp: '{土曜日|どようび}はちょっと…。アルバイトがあるんです。', en: 'Saturday is a bit... I have my part-time job.' },
      { who: 'A', jp: 'そうですか。じゃあ、{日曜日|にちようび}はどうですか。', en: 'I see. Then how about Sunday?' },
      { who: 'B', jp: '{日曜日|にちようび}なら{大丈夫|だいじょうぶ}です。{何|なに}かあるんですか。', en: 'Sunday is fine. Is something on?' },
      { who: 'A', jp: '{新|あたら}しい{映画|えいが}のチケットが{二枚|にまい}あるんです。{一緒|いっしょ}に{見|み}に{行|い}きませんか。', en: 'I have two tickets for a new movie. Won\'t you come and see it with me?' },
      { who: 'B', jp: 'いいですね。ぜひ{行|い}きたいです。', en: 'Sounds good. I\'d love to go.' },
      { who: 'A', jp: 'じゃあ、{一時|いちじ}に{駅|えき}の{前|まえ}で{会|あ}いましょう。', en: 'Then let\'s meet in front of the station at one.' },
      { who: 'B', jp: 'わかりました。{楽|たの}しみにしています。', en: 'OK. I\'m looking forward to it.' },
    ],
    notes: [
      '〜はちょっと… with the sentence left unfinished is the standard polite refusal. Saying "no" outright is avoided; the listener understands.',
      '〜んです explains a situation (アルバイトがあるんです "the thing is, I have work"). It sounds warmer than a bare reason.',
      '〜ませんか ("won\'t you…?") is a softer invitation than 〜ましょう ("let\'s"), because it leaves room to decline.',
    ],
  },
  {
    id: 'd4-byouin', level: 4, title: '{病院|びょういん}で', situation: 'Seeing a doctor about a cold.',
    roles: { A: 'Doctor', B: 'You (patient)' },
    lines: [
      { who: 'A', jp: 'どうしましたか。', en: 'What seems to be the problem?' },
      { who: 'B', jp: '{昨日|きのう}から{喉|のど}が{痛|いた}くて、{熱|ねつ}もあるんです。', en: 'My throat has hurt since yesterday, and I have a fever too.' },
      { who: 'A', jp: '{何度|なんど}ありますか。', en: 'How high is it?' },
      { who: 'B', jp: '{三十八度|さんじゅうはちど}ぐらいです。', en: 'About 38 degrees.' },
      { who: 'A', jp: '{咳|せき}は{出|で}ますか。', en: 'Do you have a cough?' },
      { who: 'B', jp: 'はい、{少|すこ}し{出|で}ます。', en: 'Yes, a little.' },
      { who: 'A', jp: '{風邪|かぜ}ですね。{薬|くすり}を{出|だ}しておきます。{今日|きょう}はゆっくり{休|やす}んだほうがいいですよ。', en: 'It\'s a cold. I\'ll prescribe some medicine. You\'d better rest well today.' },
      { who: 'B', jp: 'わかりました。お{風呂|ふろ}に{入|はい}ってもいいですか。', en: 'I understand. Is it OK to take a bath?' },
      { who: 'A', jp: '{熱|ねつ}が{下|さ}がるまでは、{入|はい}らないでください。', en: 'Please don\'t, until your fever goes down.' },
    ],
    notes: [
      '〜くて (て-form of an adjective) links two symptoms: 喉が痛くて、熱もある.',
      'Fevers are given in Celsius: 三十八度 is about 100.4°F.',
      'Japanese say 咳が出る ("a cough comes out") and 熱がある ("there is a fever"): symptoms are things that happen, not things you do.',
    ],
  },
  {
    id: 'd4-shumatsu', level: 4, title: '{週末|しゅうまつ}どうだった？', situation: 'Casual chat between friends on Monday morning (plain speech).',
    roles: { A: 'Friend (Ken)', B: 'You' },
    lines: [
      { who: 'A', jp: 'おはよう。{週末|しゅうまつ}、どうだった？', en: 'Morning. How was your weekend?' },
      { who: 'B', jp: '{楽|たの}しかったよ。{友達|ともだち}と{京都|きょうと}に{行|い}ってきた。', en: 'It was fun. I went to Kyoto with friends.' },
      { who: 'A', jp: 'へえ、いいな。{何|なに}したの？', en: 'Oh, nice. What did you do?' },
      { who: 'B', jp: 'お{寺|てら}を{見|み}たり、{抹茶|まっちゃ}のアイスを{食|た}べたりした。', en: 'I looked at temples, ate matcha ice cream, things like that.' },
      { who: 'A', jp: '{人|ひと}、{多|おお}かったでしょう。', en: 'It must have been crowded.' },
      { who: 'B', jp: 'うん、すごく{多|おお}かった。でも、{紅葉|こうよう}がきれいだったよ。', en: 'Yeah, really crowded. But the autumn leaves were beautiful.' },
      { who: 'A', jp: 'いいなあ。{僕|ぼく}はずっと{家|いえ}でゲームしてた。', en: 'Lucky you. I was home playing games the whole time.' },
    ],
    notes: [
      'Between friends, plain forms replace です/ます. Questions end in rising intonation or の (何したの？), not か.',
      '〜たり〜たりする lists a few examples of what you did, implying there was more.',
      'してた is the casual contraction of していた. Casual speech drops the い of ている constantly.',
      '紅葉 is こうよう (autumn colours in general) or もみじ (maple leaves).',
    ],
  },
  {
    id: 'd3-mensetsu', level: 3, title: 'アルバイトの{面接|めんせつ}', situation: 'An interview for a part-time job at a café (polite, some keigo).',
    roles: { A: 'Manager', B: 'You (applicant)' },
    lines: [
      { who: 'B', jp: '{失礼|しつれい}します。{本日|ほんじつ}はよろしくお{願|ねが}いいたします。', en: 'Excuse me (on entering). Thank you for seeing me today.' },
      { who: 'A', jp: 'どうぞ、おかけください。では、{自己|じこ}{紹介|しょうかい}をお{願|ねが}いします。', en: 'Please, have a seat. Now, please introduce yourself.' },
      { who: 'B', jp: 'リー・ミンと{申|もう}します。{去年|きょねん}から{東京|とうきょう}の{大学|だいがく}で{経営|けいえい}を{勉強|べんきょう}しております。', en: 'My name is Li Min. I have been studying management at a university in Tokyo since last year.' },
      { who: 'A', jp: '{接客|せっきゃく}の{経験|けいけん}はありますか。', en: 'Do you have customer service experience?' },
      { who: 'B', jp: 'はい、{国|くに}でレストランのアルバイトをしたことがあります。', en: 'Yes, I have worked part-time in a restaurant in my country.' },
      { who: 'A', jp: '{週|しゅう}に{何日|なんにち}ぐらい{働|はたら}けますか。', en: 'About how many days a week can you work?' },
      { who: 'B', jp: '{授業|じゅぎょう}がない{火曜日|かようび}と{木曜日|もくようび}、それから{週末|しゅうまつ}も{働|はたら}けます。', en: 'I can work Tuesdays and Thursdays, when I have no classes, and weekends as well.' },
      { who: 'A', jp: 'わかりました。{結果|けっか}は{来週|らいしゅう}までに{連絡|れんらく}します。', en: 'I see. We\'ll let you know the result by next week.' },
      { who: 'B', jp: 'ありがとうございました。よろしくお{願|ねが}いいたします。', en: 'Thank you very much. I hope to hear from you.' },
    ],
    notes: [
      'Humble forms lower yourself: 申します for 言います, しております for しています, いたします for します. Use them about your own actions in formal settings.',
      'Enter with 失礼します and leave with 失礼しました (or 失礼いたします).',
      '本日 is the formal word for 今日.',
    ],
  },
  {
    id: 'd3-denwa', level: 3, title: '{予約|よやく}の{変更|へんこう}', situation: 'Phoning a restaurant to change a reservation.',
    roles: { A: 'Restaurant staff', B: 'You' },
    lines: [
      { who: 'A', jp: 'お{電話|でんわ}ありがとうございます。レストラン{花|はな}でございます。', en: 'Thank you for calling. This is Restaurant Hana.' },
      { who: 'B', jp: 'もしもし、{今晩|こんばん}{七時|しちじ}に{予約|よやく}しているブラウンですが…。', en: 'Hello, this is Brown; I have a reservation for seven tonight...' },
      { who: 'A', jp: 'ブラウン{様|さま}ですね。いつもありがとうございます。', en: 'Mr/Ms Brown, yes. Thank you for your patronage.' },
      { who: 'B', jp: 'すみません、{時間|じかん}を{八時|はちじ}に{変更|へんこう}したいんですが、{大丈夫|だいじょうぶ}でしょうか。', en: 'Sorry, I\'d like to change the time to eight. Would that be possible?' },
      { who: 'A', jp: '{少々|しょうしょう}お{待|ま}ちください。…はい、{八時|はちじ}でしたら{空|あ}いております。', en: 'One moment, please. ... Yes, eight o\'clock is available.' },
      { who: 'B', jp: 'よかった。それから、{人数|にんずう}が{一人|ひとり}{増|ふ}えて{四人|よにん}になったんですが…。', en: 'Great. Also, one more person is coming, so we\'re now four...' },
      { who: 'A', jp: 'かしこまりました。では、{八時|はちじ}から{四名様|よんめいさま}でお{待|ま}ちしております。', en: 'Certainly. We\'ll expect four of you at eight.' },
      { who: 'B', jp: 'お{願|ねが}いします。{失礼|しつれい}します。', en: 'Thank you. Goodbye.' },
    ],
    notes: [
      'Ending with 〜んですが… and trailing off states your situation and leaves the request implied; it is more polite than asking directly.',
      '〜でしょうか is a softer, more polite question than 〜ですか.',
      'Staff count guests with 名様 (四名様, よんめいさま). You say 四人 (よにん) about your own group.',
      'On the phone, 失礼します is how you say goodbye.',
    ],
  },
  {
    id: 'd2-hokoku', level: 2, title: 'ミスの{報告|ほうこく}', situation: 'Reporting a mistake to your manager at work and asking for help.',
    roles: { A: 'You', B: 'Manager (Section chief Kimura)' },
    lines: [
      { who: 'A', jp: '{木村|きむら}{課長|かちょう}、{今|いま}よろしいでしょうか。', en: 'Mr Kimura, do you have a moment?' },
      { who: 'B', jp: 'ああ、どうした？', en: 'Ah, what is it?' },
      { who: 'A', jp: '{実|じつ}は、{昨日|きのう}お{客様|きゃくさま}に{送|おく}った{見積書|みつもりしょ}の{金額|きんがく}を{間違|まちが}えてしまいまして…。', en: 'Actually, I made a mistake in the amount on the quote I sent the client yesterday...' },
      { who: 'B', jp: 'そうか。お{客様|きゃくさま}はもう{気|き}づいているの？', en: 'I see. Has the client noticed already?' },
      { who: 'A', jp: 'いえ、まだだと{思|おも}います。すぐに{訂正|ていせい}したものをお{送|おく}りしようと{思|おも}うのですが。', en: 'No, I don\'t think so yet. I\'m thinking of sending a corrected one right away.' },
      { who: 'B', jp: 'うん、それがいい。{送|おく}る{前|まえ}に{一度|いちど}{見|み}せてくれる？', en: 'Yes, do that. Can you show it to me once before you send it?' },
      { who: 'A', jp: 'はい。{大変|たいへん}{申|もう}し{訳|わけ}ございません。{今後|こんご}はこのようなことがないよう、{気|き}をつけます。', en: 'Yes. I am terribly sorry. I\'ll be careful that this doesn\'t happen again.' },
      { who: 'B', jp: '{早|はや}めに{言|い}ってくれて{助|たす}かったよ。', en: 'Thanks for telling me early; that helps.' },
    ],
    notes: [
      'Reporting bad news early is valued (報告・連絡・相談, "ho-ren-so", is drilled into new employees).',
      '〜てしまいまして ends the sentence on a polite て-form, leaving the apology hanging; the manager then takes over.',
      'Speech is asymmetric: the manager uses plain forms (どうした？), the subordinate stays polite and humble (お送りします, 申し訳ございません).',
    ],
  },
  {
    id: 'd2-news', level: 2, title: 'ニュースについて', situation: 'Two colleagues discuss a news story about remote work over lunch.',
    roles: { A: 'Colleague (Nakamura)', B: 'You' },
    lines: [
      { who: 'A', jp: '{今朝|けさ}のニュースによると、テレワークを{続|つづ}ける{会社|かいしゃ}が{減|へ}っているらしいよ。', en: 'According to this morning\'s news, the number of companies continuing remote work is falling.' },
      { who: 'B', jp: 'そうなんだ。でも、{完全|かんぜん}にやめるわけではないんでしょう？', en: 'Really? But it\'s not that they\'re stopping completely, is it?' },
      { who: 'A', jp: 'うん、{週|しゅう}に{何日|なんにち}か{出社|しゅっしゃ}するっていう{形|かたち}が{多|おお}いみたい。', en: 'No, it seems coming to the office a few days a week is the most common pattern.' },
      { who: 'B', jp: '{通勤|つうきん}がない{分|ぶん}、{家|いえ}のほうが{集中|しゅうちゅう}できるけど、{相談|そうだん}しにくいのが{難点|なんてん}だよね。', en: 'With no commute you can focus better at home, but the downside is it\'s harder to consult people.' },
      { who: 'A', jp: 'そうそう。{一方|いっぽう}で、{地方|ちほう}に{引|ひ}っ{越|こ}す{人|ひと}も{増|ふ}えたって。', en: 'Exactly. On the other hand, they said more people have moved out to the regions.' },
      { who: 'B', jp: '{働|はたら}き{方|かた}が{変|か}われば、{住|す}む{場所|ばしょ}の{選|えら}び{方|かた}も{変|か}わるってことか。', en: 'So if the way people work changes, the way they choose where to live changes too.' },
    ],
    notes: [
      'によると…らしい/そうだ/って: reported information is always marked as hearsay in Japanese.',
      '〜わけではない ("it\'s not that…") softens a contradiction; essential for discussing opinions.',
      '〜分 ("to the extent that…") trades one thing against another: 通勤がない分、集中できる.',
    ],
  },
  {
    id: 'd1-kousho', level: 1, title: '{取引先|とりひきさき}との{交渉|こうしょう}', situation: 'A formal negotiation with a business partner about a price increase.',
    roles: { A: 'Supplier\'s representative', B: 'You (buyer)' },
    lines: [
      { who: 'A', jp: '{本日|ほんじつ}はお{忙|いそが}しいところ、お{時間|じかん}をいただきありがとうございます。', en: 'Thank you for making time for us today despite your busy schedule.' },
      { who: 'B', jp: 'こちらこそ、わざわざお{越|こ}しいただき{恐縮|きょうしゅく}です。', en: 'Not at all; we are grateful you came all this way.' },
      { who: 'A', jp: '{早速|さっそく}ですが、{原材料費|げんざいりょうひ}の{高騰|こうとう}に{伴|ともな}い、{来月|らいげつ}より{価格|かかく}を{改定|かいてい}させていただきたく、ご{相談|そうだん}に{参|まい}りました。', en: 'To get straight to the point: with raw material costs soaring, we would like to revise our prices from next month, and have come to discuss it.' },
      { who: 'B', jp: '{事情|じじょう}はお{察|さっ}しいたしますが、{一律|いちりつ}{一割|いちわり}の{値上|ねあ}げとなりますと、{弊社|へいしゃ}としてもお{受|う}けしかねます。', en: 'We understand your circumstances, but a flat ten-percent increase is something we are unable to accept.' },
      { who: 'A', jp: 'ごもっともです。では、{発注量|はっちゅうりょう}に{応|おう}じて{段階的|だんかいてき}に{引|ひ}き{上|あ}げる{形|かたち}ではいかがでしょうか。', en: 'That is entirely understandable. Then how about raising it in stages, according to order volume?' },
      { who: 'B', jp: 'それでしたら、{社内|しゃない}で{検討|けんとう}の{余地|よち}はあるかと{存|ぞん}じます。', en: 'In that case, I believe there is room for us to consider it internally.' },
      { who: 'A', jp: 'ありがとうございます。{詳細|しょうさい}は{資料|しりょう}にまとめ{次第|しだい}お{送|おく}りいたしますので、ご{検討|けんとう}いただければ{幸|さいわ}いです。', en: 'Thank you. We will send the details as soon as we have put them in a document, and would be grateful if you could consider them.' },
      { who: 'B', jp: '{承知|しょうち}いたしました。{前向|まえむ}きに{検討|けんとう}させていただきます。', en: 'Understood. We will give it positive consideration.' },
    ],
    notes: [
      '〜かねます ("cannot, unfortunately") is the business way to refuse without saying できません.',
      '弊社 (our humble company) vs 御社/貴社 (your esteemed company): spoken 御社, written 貴社.',
      '〜次第 ("as soon as"), 〜に伴い ("along with"), 〜かと存じます ("I believe", humble): N1 grammar lives in exactly this register.',
      '前向きに検討します can be sincere, but is also a famous polite way of not committing; context and follow-up tell which.',
    ],
  },
  {
    id: 'd1-touron', level: 1, title: '{地方|ちほう}{創生|そうせい}をめぐって', situation: 'A seminar discussion: can tourism revive depopulating rural towns?',
    roles: { A: 'Fellow student', B: 'You' },
    lines: [
      { who: 'A', jp: '{観光|かんこう}で{地方|ちほう}を{活性化|かっせいか}するという{考|かんが}え{方|かた}には、{正直|しょうじき}{限界|げんかい}があると{思|おも}うんです。', en: 'Honestly, I think there are limits to the idea of reviving the regions through tourism.' },
      { who: 'B', jp: 'と{言|い}いますと？', en: 'Meaning?' },
      { who: 'A', jp: '{観光客|かんこうきゃく}が{増|ふ}えたとはいえ、{若者|わかもの}が{定住|ていじゅう}するとは{限|かぎ}りませんから。', en: 'Even if tourists increase, it doesn\'t necessarily mean young people will settle there.' },
      { who: 'B', jp: 'それは{一理|いちり}ありますね。ただ、その{土地|とち}ならではの{産業|さんぎょう}と{結|むす}びつければ、{雇用|こよう}も{生|う}まれるのではないでしょうか。', en: 'You have a point. Still, if it is tied to industries unique to that place, wouldn\'t jobs be created as well?' },
      { who: 'A', jp: '{確|たし}かに。{実際|じっさい}、{閉校|へいこう}を{余儀|よぎ}なくされた{学校|がっこう}を{宿泊|しゅくはく}{施設|しせつ}に{改装|かいそう}した{例|れい}もありますしね。', en: 'True. In fact, there are cases of schools that were forced to close being converted into lodgings.' },
      { who: 'B', jp: 'ええ。{要|よう}は、{観光|かんこう}を{目的|もくてき}ではなく{手段|しゅだん}として{位置|いち}づけられるかどうかだと{思|おも}います。', en: 'Yes. The point, I think, is whether tourism can be positioned as a means rather than an end.' },
    ],
    notes: [
      'と言いますと？ asks someone to elaborate politely; it keeps a discussion moving without disagreeing yet.',
      'Agree before you add a counterpoint: それは一理ありますね。ただ、… is the classic shape of polite disagreement.',
      '〜とはいえ, 〜とは限らない, 〜ならでは, 〜を余儀なくされる, 要は: N1 discussion vocabulary in its natural setting.',
    ],
  },
];
