import type { ReadingResponse } from '../lib/ai';

// A few built-in graded readers so the reading section works without the AI server.
export const BUILTIN_READINGS: (ReadingResponse & { level: number; id: string })[] = [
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
];
