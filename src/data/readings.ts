export interface Word { word: string; reading: string; meaning: string }
export interface Passage {
  title: string;
  passage: string;
  translation: string;
  vocab: Word[];
  questions: { question: string; options: string[]; answer: number; explanation: string }[];
}

// A few built-in graded readers so the reading section works without the AI server.
export const BUILTIN_READINGS: (Passage & { level: number; id: string })[] = [
  {
    id: 'b-n5-1', level: 5,
    title: '{私|わたし}の{一日|いちにち}',
    passage: '{私|わたし}は{毎朝|まいあさ}{六時|ろくじ}に{起|お}きます。{朝|あさ}ご{飯|はん}はパンとコーヒーです。{七時半|しちじはん}に{家|いえ}を{出|で}て、{電車|でんしゃ}で{会社|かいしゃ}へ{行|い}きます。\n\n{昼|ひる}は{会社|かいしゃ}の{近|ちか}くのレストランで{友達|ともだち}と{食|た}べます。{仕事|しごと}は{六時|ろくじ}に{終|お}わります。{夜|よる}は{家|いえ}で{日本語|にほんご}を{勉強|べんきょう}します。{十一時|じゅういちじ}ごろ{寝|ね}ます。',
    translation: 'I get up at six every morning. Breakfast is bread and coffee. I leave home at 7:30 and go to the office by train.\n\nAt lunchtime I eat with friends at a restaurant near the office. Work ends at six. In the evening I study Japanese at home. I go to bed around eleven.',
    vocab: [
      { word: '毎朝', reading: 'まいあさ', meaning: 'every morning' },
      { word: '起きる', reading: 'おきる', meaning: 'to get up' },
      { word: '電車', reading: 'でんしゃ', meaning: 'train' },
      { word: '会社', reading: 'かいしゃ', meaning: 'company, office' },
      { word: '仕事', reading: 'しごと', meaning: 'work' },
      { word: '勉強', reading: 'べんきょう', meaning: 'study' },
    ],
    questions: [
      { question: 'How does the writer get to work?', options: ['By bus', 'By train', 'On foot', 'By car'], answer: 1, explanation: '電車で会社へ行きます: goes to work by train.' },
      { question: 'Who does the writer eat lunch with?', options: ['Alone', 'Family', 'Friends', 'The boss'], answer: 2, explanation: '友達と食べます: eats with friends.' },
      { question: 'What does the writer do in the evening?', options: ['Watches TV', 'Studies Japanese', 'Goes to a restaurant', 'Works'], answer: 1, explanation: '夜は家で日本語を勉強します.' },
    ],
  },
  {
    id: 'b-n5-2', level: 5,
    title: '{週末|しゅうまつ}',
    passage: '{先週|せんしゅう}の{土曜日|どようび}、{妹|いもうと}と{山|やま}へ{行|い}きました。{天気|てんき}がとてもよかったです。{山|やま}の{上|うえ}でお{弁当|べんとう}を{食|た}べました。{日曜日|にちようび}は{雨|あめ}でしたから、どこも{行|い}きませんでした。{家|いえ}で{本|ほん}を{読|よ}んだり、{音楽|おんがく}を{聞|き}いたりしました。',
    translation: 'Last Saturday I went to the mountains with my younger sister. The weather was very good. We ate boxed lunches on top of the mountain. Sunday was rainy, so I didn\'t go anywhere. I read books and listened to music at home.',
    vocab: [
      { word: '先週', reading: 'せんしゅう', meaning: 'last week' },
      { word: '妹', reading: 'いもうと', meaning: 'younger sister' },
      { word: '天気', reading: 'てんき', meaning: 'weather' },
      { word: '弁当', reading: 'べんとう', meaning: 'boxed lunch' },
    ],
    questions: [
      { question: 'What was the weather like on Sunday?', options: ['Sunny', 'Snowy', 'Rainy', 'Windy'], answer: 2, explanation: '日曜日は雨でした.' },
      { question: 'Where did they eat lunch on Saturday?', options: ['At home', 'On the mountain', 'At a restaurant', 'At the station'], answer: 1, explanation: '山の上でお弁当を食べました.' },
      { question: 'What did the writer NOT do on Sunday?', options: ['Read books', 'Listen to music', 'Go out', 'Stay home'], answer: 2, explanation: 'どこも行きませんでした: didn\'t go anywhere.' },
    ],
  },
  {
    id: 'b-n4-1', level: 4,
    title: '{初|はじ}めての{一人暮|ひとりぐ}らし',
    passage: '{大学|だいがく}に{入|はい}ってから、{一人|ひとり}で{暮|く}らし{始|はじ}めました。{最初|さいしょ}は{料理|りょうり}も{洗濯|せんたく}も{自分|じぶん}でしなければならないので、とても{大変|たいへん}でした。{母|はは}に{電話|でんわ}して、{簡単|かんたん}な{料理|りょうり}の{作|つく}り{方|かた}を{教|おし}えてもらいました。\n\n{今|いま}では、{毎日|まいにち}{自分|じぶん}でお{弁当|べんとう}を{作|つく}れるようになりました。{一人暮|ひとりぐ}らしは{大変|たいへん}ですが、{色々|いろいろ}なことができるようになって、{少|すこ}し{大人|おとな}になった{気|き}がします。',
    translation: 'After entering university, I started living alone. At first it was very hard because I had to do cooking and laundry myself. I called my mother and had her teach me how to make simple dishes.\n\nNow I have become able to make my own lunch every day. Living alone is hard, but I feel I have grown up a little now that I can do many things.',
    vocab: [
      { word: '一人暮らし', reading: 'ひとりぐらし', meaning: 'living alone' },
      { word: '洗濯', reading: 'せんたく', meaning: 'laundry' },
      { word: '大変', reading: 'たいへん', meaning: 'tough, hard' },
      { word: '簡単', reading: 'かんたん', meaning: 'simple, easy' },
      { word: '大人', reading: 'おとな', meaning: 'adult' },
    ],
    questions: [
      { question: 'Why was living alone hard at first?', options: ['The room was small', 'They had to cook and do laundry themselves', 'They had no friends', 'University was difficult'], answer: 1, explanation: '料理も洗濯も自分でしなければならない.' },
      { question: 'Who taught the writer to cook?', options: ['A friend', 'Their mother', 'A teacher', 'Nobody'], answer: 1, explanation: '母に…教えてもらいました.' },
      { question: 'What can the writer do now?', options: ['Make lunch every day', 'Cook French food', 'Live without working', 'Drive a car'], answer: 0, explanation: '毎日自分でお弁当を作れるようになりました.' },
    ],
  },
  {
    id: 'b-n5-3', level: 5,
    title: '{買|か}い{物|もの}',
    passage: 'きのう、{駅|えき}の{前|まえ}のデパートへ{行|い}きました。{三階|さんがい}で{青|あお}いシャツを{見|み}ました。とてもきれいでしたが、{高|たか}かったです。{店|みせ}の{人|ひと}に「もっと{安|やす}いシャツはありますか」と{聞|き}きました。{店|みせ}の{人|ひと}は{白|しろ}いシャツを{見|み}せました。{白|しろ}いシャツは{二千円|にせんえん}でした。わたしは{白|しろ}いシャツを{買|か}いました。',
    translation: "Yesterday I went to the department store in front of the station. On the third floor I looked at a blue shirt. It was very pretty but expensive. I asked the shop assistant, \"Do you have a cheaper shirt?\" The assistant showed me a white shirt. The white shirt was 2,000 yen. I bought the white shirt.",
    vocab: [
      { word: '駅', reading: 'えき', meaning: 'station' },
      { word: '三階', reading: 'さんがい', meaning: 'third floor' },
      { word: '高い', reading: 'たかい', meaning: 'expensive; tall' },
      { word: '安い', reading: 'やすい', meaning: 'cheap' },
      { word: '見せる', reading: 'みせる', meaning: 'to show' },
    ],
    questions: [
      { question: 'Why didn\'t the writer buy the blue shirt?', options: ['It was too big', 'It was expensive', 'It was dirty', 'It was sold out'], answer: 1, explanation: 'きれいでしたが、高かったです: pretty but expensive.' },
      { question: 'How much was the shirt the writer bought?', options: ['1,000 yen', '2,000 yen', '3,000 yen', '20,000 yen'], answer: 1, explanation: '白いシャツは二千円でした.' },
      { question: 'Where was the department store?', options: ['Next to the school', 'In front of the station', 'Near the writer\'s home', 'Behind the bank'], answer: 1, explanation: '駅の前のデパート.' },
    ],
  },
  {
    id: 'b-n4-2', level: 4,
    title: '{先生|せんせい}へのメール',
    passage: '{山田先生|やまだせんせい}\n\nいつもお{世話|せわ}になっております。{二年|にねん}のリンです。\n\n{実|じつ}は、{明日|あした}の{授業|じゅぎょう}を{休|やす}まなければならなくなりました。{国|くに}から{母|はは}が{来|く}るので、{空港|くうこう}まで{迎|むか}えに{行|い}かなければならないのです。{明日|あした}の{宿題|しゅくだい}は{今日|きょう}の{夕方|ゆうがた}までに{先生|せんせい}の{部屋|へや}に{持|も}っていくつもりです。\n\nもし{明日|あした}{何|なに}か{大切|たいせつ}なお{知|し}らせがあったら、{教|おし}えていただけませんか。よろしくお{願|ねが}いいたします。\n\nリン',
    translation: "Professor Yamada,\n\nThank you for your continued support. This is Lin from second year.\n\nActually, I will have to miss tomorrow's class. My mother is coming from my home country, so I have to go to the airport to pick her up. I intend to bring tomorrow's homework to your office by this evening.\n\nIf there is any important announcement tomorrow, could you please let me know? Thank you very much.\n\nLin",
    vocab: [
      { word: '授業', reading: 'じゅぎょう', meaning: 'class, lesson' },
      { word: '空港', reading: 'くうこう', meaning: 'airport' },
      { word: '迎える', reading: 'むかえる', meaning: 'to meet, to pick up' },
      { word: '宿題', reading: 'しゅくだい', meaning: 'homework' },
      { word: '知らせ', reading: 'しらせ', meaning: 'notice, announcement' },
    ],
    questions: [
      { question: 'Why will Lin miss class?', options: ['Lin is sick', 'Lin has to pick up their mother at the airport', 'Lin is going back to their country', 'Lin has a job interview'], answer: 1, explanation: '母が来るので、空港まで迎えに行かなければならない.' },
      { question: 'What will Lin do with the homework?', options: ['Submit it next week', 'Email it tomorrow', 'Bring it to the teacher\'s office this evening', 'Ask a friend to submit it'], answer: 2, explanation: '今日の夕方までに先生の部屋に持っていくつもりです.' },
      { question: 'What does Lin ask the teacher?', options: ['To let them know about important announcements', 'To postpone the exam', 'To meet their mother', 'To give extra homework'], answer: 0, explanation: '大切なお知らせがあったら、教えていただけませんか.' },
    ],
  },
  {
    id: 'b-n3-1', level: 3,
    title: '{朝型|あさがた}の{生活|せいかつ}',
    passage: '{去年|きょねん}まで、わたしは{夜|よる}{遅|おそ}くまで{起|お}きている{生活|せいかつ}を{送|おく}っていた。{仕事|しごと}から{帰|かえ}ってスマートフォンを{見|み}ているうちに、{気|き}がつくと{夜中|よなか}の{二時|にじ}ということもよくあった。そのせいで{朝|あさ}はいつも{眠|ねむ}く、{会社|かいしゃ}でも{集中|しゅうちゅう}できなかった。\n\nそこで、{思|おも}い{切|き}って{朝型|あさがた}の{生活|せいかつ}に{変|か}えることにした。{夜|よる}{十一時|じゅういちじ}には{寝|ね}るようにし、{朝|あさ}は{六時|ろくじ}に{起|お}きて{三十分|さんじゅっぷん}ほど{散歩|さんぽ}をする。{最初|さいしょ}の{一週間|いっしゅうかん}はつらかったが、{今|いま}では{朝|あさ}の{静|しず}かな{時間|じかん}が{一番|いちばん}{好|す}きだ。{仕事|しごと}の{効率|こうりつ}も{上|あ}がったような{気|き}がする。',
    translation: "Until last year I lived a life of staying up late. After coming home from work and looking at my smartphone, I often realized it was 2 a.m. Because of that I was always sleepy in the morning and couldn't concentrate at the office.\n\nSo I made a bold decision to switch to a morning lifestyle. I make sure to go to bed by 11 p.m., and I get up at 6 and take a walk for about 30 minutes. The first week was hard, but now the quiet morning time is what I like most. I feel my work efficiency has gone up too.",
    vocab: [
      { word: '朝型', reading: 'あさがた', meaning: 'morning person (lifestyle)' },
      { word: '夜中', reading: 'よなか', meaning: 'middle of the night' },
      { word: '集中', reading: 'しゅうちゅう', meaning: 'concentration' },
      { word: '思い切って', reading: 'おもいきって', meaning: 'boldly, resolutely' },
      { word: '効率', reading: 'こうりつ', meaning: 'efficiency' },
    ],
    questions: [
      { question: '{筆者|ひっしゃ}が{朝型|あさがた}の{生活|せいかつ}に{変|か}えた{理由|りゆう}は{何|なん}ですか。', options: ['{会社|かいしゃ}に{言|い}われたから', '{朝|あさ}{眠|ねむ}くて{仕事|しごと}に{集中|しゅうちゅう}できなかったから', '{散歩|さんぽ}が{好|す}きだから', 'スマートフォンが{壊|こわ}れたから'], answer: 1, explanation: 'The writer was always sleepy in the morning and couldn\'t concentrate at work.' },
      { question: '{今|いま}の{筆者|ひっしゃ}について{正|ただ}しいものはどれですか。', options: ['{毎晩|まいばん}{二時|にじ}に{寝|ね}る', '{朝|あさ}の{時間|じかん}が{好|す}きになった', '{朝型|あさがた}の{生活|せいかつ}をやめた', '{仕事|しごと}が{遅|おそ}くなった'], answer: 1, explanation: '今では朝の静かな時間が一番好きだ.' },
      { question: '「つらかった」のはいつですか。', options: ['{去年|きょねん}', '{最初|さいしょ}の{一週間|いっしゅうかん}', '{夜中|よなか}', '{会社|かいしゃ}にいる{時|とき}'], answer: 1, explanation: '最初の一週間はつらかった.' },
    ],
  },
  {
    id: 'b-n3-2', level: 3,
    title: '{日本語|にほんご}のオノマトペ',
    passage: '{日本語|にほんご}には「ドキドキ」や「ふわふわ」のような{言葉|ことば}がとても{多|おお}い。こうした{言葉|ことば}はオノマトペと{呼|よ}ばれ、{音|おと}を{表|あらわ}すものだけでなく、{様子|ようす}や{気持|きも}ちを{表|あらわ}すものもある。{例|たと}えば「{雨|あめ}がザーザー{降|ふ}る」は{音|おと}だが、「{星|ほし}がキラキラ{光|ひか}る」には{音|おと}がない。\n\n{外国人|がいこくじん}にとって、オノマトペは{覚|おぼ}えにくいと{言|い}われる。しかし、{慣|な}れてくると、{短|みじか}い{言葉|ことば}で{気持|きも}ちをぴったり{伝|つた}えられる{便利|べんり}さに{気|き}づくだろう。「お{腹|なか}がぺこぺこだ」と{言|い}えば、ただ「お{腹|なか}が{空|す}いた」と{言|い}うよりも、どれだけ{空|す}いているかがよく{分|わ}かる。',
    translation: 'Japanese has a great many words like "dokidoki" and "fuwafuwa". These are called onomatopoeia, and they include not only words for sounds but also words for appearances and feelings. For example, "the rain falls zaa-zaa" is a sound, but "the stars shine kira-kira" has no sound.\n\nOnomatopoeia are said to be hard for foreigners to learn. But once you get used to them, you will probably notice how convenient it is to convey feelings precisely in a short word. Saying "my stomach is peko-peko" shows how hungry you are much better than just "I\'m hungry".',
    vocab: [
      { word: '表す', reading: 'あらわす', meaning: 'to express, to represent' },
      { word: '様子', reading: 'ようす', meaning: 'appearance, state' },
      { word: '伝える', reading: 'つたえる', meaning: 'to convey' },
      { word: '慣れる', reading: 'なれる', meaning: 'to get used to' },
      { word: '気づく', reading: 'きづく', meaning: 'to notice' },
    ],
    questions: [
      { question: '「キラキラ」はどんなオノマトペですか。', options: ['{音|おと}を{表|あらわ}す', '{様子|ようす}を{表|あらわ}す', '{気持|きも}ちだけを{表|あらわ}す', '{動物|どうぶつ}の{声|こえ}'], answer: 1, explanation: 'The text says the stars shining has no sound: it describes appearance.' },
      { question: '{筆者|ひっしゃ}によると、オノマトペの{便利|べんり}な{点|てん}は{何|なん}ですか。', options: ['{漢字|かんじ}で{書|か}ける', '{短|みじか}い{言葉|ことば}で{気持|きも}ちを{伝|つた}えられる', '{外国語|がいこくご}と{同|おな}じ', '{覚|おぼ}えやすい'], answer: 1, explanation: '短い言葉で気持ちをぴったり伝えられる便利さ.' },
    ],
  },
  {
    id: 'b-n2-1', level: 2,
    title: '{高齢化|こうれいか}{社会|しゃかい}と{地方|ちほう}の{未来|みらい}',
    passage: '{日本|にほん}では{少子高齢化|しょうしこうれいか}が{急速|きゅうそく}に{進|すす}んでいる。{総人口|そうじんこう}に{占|し}める65{歳|さい}{以上|いじょう}の{割合|わりあい}は{年々|ねんねん}{増加|ぞうか}し、{特|とく}に{地方|ちほう}では{若者|わかもの}が{都市|とし}へ{流出|りゅうしゅつ}することで、{過疎化|かそか}が{深刻|しんこく}な{問題|もんだい}となっている。{商店|しょうてん}や{病院|びょういん}が{閉鎖|へいさ}され、{生活|せいかつ}に{必要|ひつよう}なサービスを{維持|いじ}することさえ{難|むずか}しくなりつつある{地域|ちいき}も{少|すく}なくない。\n\n{一方|いっぽう}で、こうした{状況|じょうきょう}を{逆|ぎゃく}に{活|い}かそうとする{動|うご}きもある。インターネットの{普及|ふきゅう}により、{都会|とかい}に{住|す}まなくても{仕事|しごと}ができるようになったため、{自然|しぜん}の{豊|ゆた}かな{地方|ちほう}に{移住|いじゅう}する{人|ひと}が{増|ふ}えているのだ。{空|あ}き{家|や}を{改装|かいそう}してカフェを{開|ひら}いたり、{地元|じもと}の{農産物|のうさんぶつ}をオンラインで{販売|はんばい}したりする{例|れい}も{見|み}られる。{人口|じんこう}が{減|へ}ること{自体|じたい}は{避|さ}けられないとしても、{暮|く}らしの{質|しつ}を{保|たも}つ{工夫|くふう}は{可能|かのう}なのではないだろうか。',
    translation: "In Japan, the declining birthrate and ageing population are advancing rapidly. The proportion of people aged 65 and over in the total population increases every year, and especially in rural areas, depopulation has become a serious problem as young people move to the cities. In not a few areas, shops and hospitals are closing, and even maintaining the services needed for daily life is becoming difficult.\n\nOn the other hand, there are also moves to turn this situation to advantage. With the spread of the internet, people can work without living in a city, so more people are moving to rural areas rich in nature. There are examples of renovating empty houses to open cafés, or selling local farm produce online. Even if population decline itself cannot be avoided, isn't it possible to find ways to maintain the quality of life?",
    vocab: [
      { word: '少子高齢化', reading: 'しょうしこうれいか', meaning: 'declining birthrate and ageing population' },
      { word: '過疎化', reading: 'かそか', meaning: 'depopulation' },
      { word: '流出', reading: 'りゅうしゅつ', meaning: 'outflow' },
      { word: '維持', reading: 'いじ', meaning: 'maintenance' },
      { word: '移住', reading: 'いじゅう', meaning: 'migration, moving (to live)' },
      { word: '空き家', reading: 'あきや', meaning: 'vacant house' },
      { word: '工夫', reading: 'くふう', meaning: 'device, ingenuity' },
    ],
    questions: [
      { question: '{地方|ちほう}で{過疎化|かそか}が{進|すす}む{主|おも}な{理由|りゆう}は{何|なん}ですか。', options: ['{病院|びょういん}が{多|おお}すぎるから', '{若者|わかもの}が{都市|とし}へ{出|で}ていくから', 'インターネットがないから', '{自然|しぜん}が{少|すく}ないから'], answer: 1, explanation: '若者が都市へ流出することで.' },
      { question: '{地方|ちほう}に{移住|いじゅう}する{人|ひと}が{増|ふ}えている{理由|りゆう}は{何|なん}ですか。', options: ['{家賃|やちん}が{上|あ}がったから', '{都会|とかい}に{住|す}まなくても{働|はたら}けるようになったから', '{政府|せいふ}が{命令|めいれい}したから', '{農業|のうぎょう}が{簡単|かんたん}になったから'], answer: 1, explanation: 'インターネットの普及により、都会に住まなくても仕事ができる.' },
      { question: '{筆者|ひっしゃ}の{考|かんが}えに{最|もっと}も{近|ちか}いものはどれですか。', options: ['{人口減少|じんこうげんしょう}は{止|と}められる', '{地方|ちほう}にはもう{未来|みらい}がない', '{人口|じんこう}が{減|へ}っても{生活|せいかつ}の{質|しつ}は{保|たも}てるかもしれない', '{全員|ぜんいん}が{都市|とし}に{住|す}むべきだ'], answer: 2, explanation: 'The final sentence suggests maintaining quality of life is possible.' },
    ],
  },
  {
    id: 'b-n2-2', level: 2,
    title: 'コンビニという{文化|ぶんか}',
    passage: '{日本|にほん}を{訪|おとず}れた{外国人|がいこくじん}が{驚|おどろ}くもののひとつに、コンビニエンスストアがある。{二十四時間|にじゅうよじかん}{営業|えいぎょう}しているうえに、{弁当|べんとう}や{飲|の}み{物|もの}はもちろん、{公共料金|こうきょうりょうきん}の{支払|しはら}いや{荷物|にもつ}の{発送|はっそう}、コンサートのチケットの{購入|こうにゅう}まで、{生活|せいかつ}に{必要|ひつよう}なことのほとんどが{一|ひと}か{所|しょ}で{済|す}んでしまう。\n\nしかし、その{便利|べんり}さの{裏|うら}には{課題|かだい}もある。{人手不足|ひとでぶそく}により、{深夜|しんや}の{営業|えいぎょう}を{続|つづ}けるのが{難|むずか}しい{店|みせ}が{増|ふ}えているのだ。また、{売|う}れ{残|のこ}った{食品|しょくひん}の{廃棄|はいき}も{問題|もんだい}になっている。{便利|べんり}さを{当|あ}たり{前|まえ}と{考|かんが}えるのではなく、それを{支|ささ}える{人々|ひとびと}や{社会|しゃかい}への{影響|えいきょう}にも{目|め}を{向|む}けるべきだろう。',
    translation: "One of the things that surprises foreigners visiting Japan is the convenience store. Not only are they open 24 hours, but you can take care of almost everything you need for daily life in one place: from boxed lunches and drinks, of course, to paying utility bills, sending parcels and even buying concert tickets.\n\nBut behind that convenience lie challenges. Due to labor shortages, more and more stores find it hard to keep operating late at night. The disposal of unsold food has also become a problem. Rather than taking convenience for granted, we should probably turn our attention to the people who support it and its effects on society.",
    vocab: [
      { word: '営業', reading: 'えいぎょう', meaning: 'business, operation' },
      { word: '公共料金', reading: 'こうきょうりょうきん', meaning: 'utility bills' },
      { word: '人手不足', reading: 'ひとでぶそく', meaning: 'labor shortage' },
      { word: '廃棄', reading: 'はいき', meaning: 'disposal, scrapping' },
      { word: '支える', reading: 'ささえる', meaning: 'to support' },
    ],
    questions: [
      { question: 'コンビニの{課題|かだい}として{挙|あ}げられていないものはどれですか。', options: ['{人手不足|ひとでぶそく}', '{深夜営業|しんやえいぎょう}の{難|むずか}しさ', '{食品|しょくひん}の{廃棄|はいき}', '{値段|ねだん}が{高|たか}すぎること'], answer: 3, explanation: 'Prices are not mentioned.' },
      { question: '{筆者|ひっしゃ}が{最|もっと}も{言|い}いたいことは{何|なん}ですか。', options: ['コンビニをなくすべきだ', '{便利|べんり}さを{支|ささ}える{人|ひと}や{影響|えいきょう}も{考|かんが}えるべきだ', 'コンビニは{外国|がいこく}にもある', '{二十四時間営業|にじゅうよじかんえいぎょう}は{当|あ}たり{前|まえ}だ'], answer: 1, explanation: 'The last sentence states the main point (べきだろう).' },
    ],
  },
  {
    id: 'b-n1-1', level: 1,
    title: '{沈黙|ちんもく}の{雄弁|ゆうべん}',
    passage: '「{言|い}わぬが{花|はな}」ということわざがある。すべてを{言葉|ことば}にせず、{相手|あいて}の{察|さっ}しに{委|ゆだ}ねることにこそ{美|び}がある、という{考|かんが}え{方|かた}だ。{欧米|おうべい}の{議論|ぎろん}{文化|ぶんか}に{慣|な}れた{人|ひと}からすれば、これは{曖昧|あいまい}さの{言|い}い{訳|わけ}に{聞|き}こえるかもしれない。だが、{沈黙|ちんもく}を{単|たん}なる{情報|じょうほう}の{欠如|けつじょ}とみなすのは{早計|そうけい}であろう。\n\n{茶道|さどう}の{席|せき}において、{亭主|ていしゅ}は{掛|か}け{軸|じく}や{花|はな}の{選|えら}び{方|かた}ひとつで{季節|きせつ}や{客|きゃく}への{思|おも}いを{表|あらわ}す。{客|きゃく}はそれを{言葉|ことば}で{説明|せつめい}されるまでもなく{読|よ}み{取|と}り、{両者|りょうしゃ}の{間|あいだ}には{語|かた}らずして{通|かよ}い{合|あ}うものが{生|う}まれる。そこでの{沈黙|ちんもく}は{空白|くうはく}ではなく、むしろ{饒舌|じょうぜつ}な{言葉|ことば}にも{勝|まさ}る{雄弁|ゆうべん}さを{帯|お}びているのである。\n\nもっとも、{異|こと}なる{背景|はいけい}を{持|も}つ{人々|ひとびと}が{共|とも}に{働|はたら}く{現代|げんだい}において、{察|さっ}しの{文化|ぶんか}だけに{頼|たよ}るのは{危|あや}うい。{言葉|ことば}を{尽|つ}くすべき{場面|ばめん}と、あえて{語|かた}らぬほうが{伝|つた}わる{場面|ばめん}。その{見極|みきわ}めこそが、{今|いま}{求|もと}められている{教養|きょうよう}なのかもしれない。',
    translation: "There is a proverb, \"Not saying is the flower\" (silence is golden). It is the idea that beauty lies precisely in not putting everything into words and leaving it to the other person's intuition. To someone used to Western debating culture, this may sound like an excuse for vagueness. Yet it would be hasty to regard silence as a mere absence of information.\n\nAt a tea ceremony, the host expresses the season and their feelings toward the guests through something as simple as the choice of hanging scroll or flowers. The guests read this without needing it explained in words, and something passes between them without speaking. Silence there is not a void; rather, it carries an eloquence that surpasses even voluble words.\n\nThat said, in an age when people of different backgrounds work together, relying solely on a culture of intuition is risky. There are situations where we should exhaust our words, and situations where saying nothing communicates more. The discernment to tell them apart may be exactly the cultivation that is needed today.",
    vocab: [
      { word: '沈黙', reading: 'ちんもく', meaning: 'silence' },
      { word: '雄弁', reading: 'ゆうべん', meaning: 'eloquence' },
      { word: '察し', reading: 'さっし', meaning: 'perception, intuitive understanding' },
      { word: '委ねる', reading: 'ゆだねる', meaning: 'to entrust, to leave to' },
      { word: '早計', reading: 'そうけい', meaning: 'premature, hasty' },
      { word: '饒舌', reading: 'じょうぜつ', meaning: 'talkative, verbose' },
      { word: '見極め', reading: 'みきわめ', meaning: 'discernment, judgment' },
      { word: '教養', reading: 'きょうよう', meaning: 'culture, cultivation' },
    ],
    questions: [
      { question: '「{沈黙|ちんもく}を{単|たん}なる{情報|じょうほう}の{欠如|けつじょ}とみなすのは{早計|そうけい}」とはどういう{意味|いみ}ですか。', options: ['{沈黙|ちんもく}には{意味|いみ}がないと{考|かんが}えるのは{早|はや}すぎる', '{沈黙|ちんもく}はいつも{悪|わる}い', '{情報|じょうほう}は{多|おお}いほどいい', '{沈黙|ちんもく}は{欧米|おうべい}の{文化|ぶんか}だ'], answer: 0, explanation: '早計 = hasty judgment: silence is not merely a lack of information.' },
      { question: '{茶道|さどう}の{例|れい}で{筆者|ひっしゃ}が{示|しめ}したかったことは{何|なん}ですか。', options: ['{茶道|さどう}は{難|むずか}しい', '{言葉|ことば}がなくても{思|おも}いは{伝|つた}わる', '{客|きゃく}は{説明|せつめい}を{求|もと}めるべきだ', '{花|はな}は{季節|きせつ}と{関係|かんけい}ない'], answer: 1, explanation: '語らずして通い合うもの: things communicated without words.' },
      { question: '{筆者|ひっしゃ}の{結論|けつろん}に{最|もっと}も{近|ちか}いものはどれですか。', options: ['{常|つね}に{沈黙|ちんもく}を{守|まも}るべきだ', '{常|つね}にすべてを{言葉|ことば}にすべきだ', '{話|はな}すべき{時|とき}と{黙|だま}るべき{時|とき}を{見極|みきわ}めることが{大切|たいせつ}だ', '{察|さっ}しの{文化|ぶんか}はもう{必要|ひつよう}ない'], answer: 2, explanation: 'その見極めこそが求められている教養.' },
    ],
  },
];
