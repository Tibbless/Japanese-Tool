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
];
