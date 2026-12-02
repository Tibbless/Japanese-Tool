import type { Lesson } from './types';

export const N2_LESSONS: Lesson[] = [
  {
    id: 'written-style', title: 'Written Japanese: である and formal style', unit: 'n2-u1',
    summary: 'The style of essays, newspapers and reports: である, formal connectors, and nominalized sentences.',
    body: `From N2 on, much of what you read is in **written style** (書き言葉), which differs noticeably from speech.

### Three sentence styles
- **です・ます調**: polite, used in letters, emails, explanations to readers.
- **だ調**: plain, used in diaries, casual essays.
- **である調**: formal plain style for academic writing, reports, editorials: 日本は島国である "Japan is an island nation". である replaces だ, and it doesn't mix with です/ます.

### Formal connectors
Speech uses でも, だから, それに. Writing uses:
- しかし / だが / ところが (however)
- したがって / よって / そのため (therefore)
- また / さらに / なお (also / furthermore / in addition)
- つまり / すなわち (in other words)
- 一方 (on the other hand)
- ただし (provided that, however)

### Conjunctive forms instead of て
Writing links clauses with the ます-stem instead of て: 東京に**行き**、友人に会った (= 行って). For い-adjectives: 安**く**、おいしい.

### Nominalization and kango
Writing packs ideas into nouns: 物価が上がった → 物価の上昇. 人口が減っている → 人口の減少. Recognizing the kango behind these nouns is a big part of N2 reading.

### Classical remnants
Formal writing keeps old forms: ず (= ない), べき, ことなく, において (= で), における (= での). These are covered in the N2/N1 grammar points.`,
    check: [
      ['Which style is typical of academic writing?', ['です・ます調', 'である調', 'Casual style', 'Keigo'], 1, 'である replaces だ in formal plain writing.'],
      ['Written equivalent of 行って、会った?', ['行き、会った', '行くし、会った', '行こう、会った', '行けば、会った'], 0, 'The ます-stem links clauses in writing.'],
    ],
  },
  {
    id: 'formal-nouns', title: 'Formal nouns: こと・もの・ところ・わけ・はず', unit: 'n2-u4',
    summary: 'A handful of abstract nouns generate dozens of grammar patterns. Understanding the noun makes the patterns obvious.',
    body: `Many N3–N1 patterns are built on a few "formal nouns" (形式名詞) that have lost their concrete meaning. Learn the core idea, and patterns stop being a list.

### こと: an event or fact (abstract)
- Fact of an action: 泳ぐことが好き
- ことがある (experience / sometimes), ことができる (ability), ことにする / ことになる (decision)
- ことだ (advice), ことはない (no need), ことか (how…!), ことから (from the fact that)

### もの: a thing, how things are (tangible / general truth)
- ものだ (general truth, nostalgia), ものの (although), ものなら (if possible), ものか (as if!), ものだから (because), もの / もん (childish excuse)

### ところ: a place, a point (in time or situation)
- ところだ (about to / in the middle / just did), たところで (even if), ところが (however), ところを (when you're busy…: お忙しいところを)

### わけ: a reason, logic
- わけだ (no wonder), わけではない (it's not that), わけがない (no way), わけにはいかない (can't, for reasons)

### はず: expectation
- はずだ (should be), はずがない (can't be)

### うち, まま, ため, とおり
- うちに (while: "inside" a period), まま (as is), ために (for / because), とおり (as, along the street of)

When you meet a new pattern, ask "which formal noun is this, and what was its basic meaning?" Most N2 grammar becomes predictable.`,
    check: [
      ['わけ originally means…', ['Place', 'Reason / logic', 'Thing', 'Time'], 1, 'Hence わけだ "that\'s the reason", わけがない "no reason to be".'],
      ['ところだ is about…', ['A point in time of an action', 'A reason', 'Advice', 'Possibility'], 0, 'ところ = place/point; dictionary/ている/た forms pick the point.'],
    ],
  },
  {
    id: 'news-japanese', title: 'Reading the news', unit: 'n2-u10',
    summary: 'Headline grammar, abbreviations, dense kango and how to attack a news article.',
    body: `News is the classic N2/N1 reading challenge: dense kango, compressed headlines and a formal register.

### Headline style
Headlines drop particles, copulas and verb endings:
- 首相、来月訪米へ = 首相が来月アメリカを訪問する予定だ
- 円安進む = 円安が進んでいる
- Final へ = "heading toward", 〜か = "possibly", 〜も = "even", 〜に = "becomes / is set as".

### Abbreviations
Long names are clipped to two or four kanji: 国際連合 → 国連 (UN), 経済産業省 → 経産省, 就職活動 → 就活, 高等学校 → 高校, 東京大学 → 東大. Pick the first kanji of each part.

### Recurring vocabulary
政府 (government), 首相 (prime minister), 経済 (economy), 発表 (announcement), 調査 (survey), 増加・減少 (increase/decrease), 上昇・下落 (rise/fall), 〜によると (according to), 〜とみられる (it is thought that), 〜としている (has stated that).

### Strategy
- Read the headline and first paragraph (the lead: who, what, when, where).
- Guess kango from their kanji meanings before looking them up: 値上げ = price + raise.
- Learn the formal hedges (とみられる, 〜としている, 〜の見通し), which tell you who claims what.
- Extensive reading beats intensive: many short articles you mostly understand do more than one you decode word by word.`,
    check: [
      ['円安進む most likely means…', ['The yen will strengthen', 'The weak yen is advancing (continues)', 'Yen trading stops', 'A yen coin'], 1, 'Headline drops: 円安が進んでいる.'],
      ['国連 is short for…', ['国際連合 (United Nations)', '国内連絡', '国民連盟', '国道連結'], 0, 'First kanji of each part.'],
    ],
  },
  {
    id: 'idioms', title: 'Four-character idioms and proverbs', unit: 'n2-u20',
    summary: 'Yojijukugo and kotowaza: compact cultural knowledge that appears in reading and conversation.',
    body: `### Yojijukugo 四字熟語
Four-kanji compounds, many from classical Chinese. Each kanji means something, so you can often decode them.
- **一石二鳥** いっせきにちょう: one stone, two birds
- **十人十色** じゅうにんといろ: ten people, ten colors (everyone is different)
- **一期一会** いちごいちえ: one time, one meeting (treasure every encounter)
- **自業自得** じごうじとく: you reap what you sow
- **以心伝心** いしんでんしん: understanding without words
- **一生懸命** いっしょうけんめい: with all one's might. The older form is 一所懸命 いっしょけんめい ("risking one's life for one's land"); 一生懸命 is now the usual spelling
- **七転八起** しちてんはっき: fall seven times, get up eight
- **半信半疑** はんしんはんぎ: half believing, half doubting
- **千差万別** せんさばんべつ (also read せんさまんべつ): infinite variety
- **温故知新** おんこちしん: learn the new by studying the old
- **一長一短** いっちょういったん: advantages and disadvantages

### Kotowaza ことわざ (proverbs)
- **猿も木から落ちる**: even monkeys fall from trees (anyone can make mistakes)
- **石の上にも三年**: three years on a rock (perseverance pays off)
- **花より団子**: dumplings over flowers (substance over style)
- **七転び八起き**: fall seven times, get up eight
- **急がば回れ**: if in a hurry, go around (more haste, less speed)
- **出る杭は打たれる**: the nail that sticks out gets hammered down
- **知らぬが仏**: not knowing is Buddha (ignorance is bliss)
- **井の中の蛙大海を知らず**: the frog in the well doesn't know the ocean
- **雨降って地固まる**: after rain the ground hardens (adversity strengthens)
- **塵も積もれば山となる**: even dust piles into a mountain

Notice the grammar: 知らぬ, 知らず and 降って are classical or written forms you now recognize. Proverbs are a window into older Japanese.`,
    check: [
      ['十人十色 means…', ['Ten colorful people', 'Everyone has different tastes', 'A rainbow', 'Ten talented people'], 1, 'Ten people, ten colors.'],
      ['猿も木から落ちる is used when…', ['An expert makes a mistake', 'Something is dangerous', 'Monkeys are clever', 'Someone is lazy'], 0, 'Even experts slip up.'],
    ],
  },
];

export const N1_LESSONS: Lesson[] = [
  {
    id: 'classical-remnants', title: 'Classical Japanese in modern texts', unit: 'n1-u1',
    summary: 'ず, ぬ, ざる, べし, ごとし, たり, なり: the classical forms behind many N1 patterns.',
    body: `Classical Japanese (文語, bungo) was the written standard until the early 20th century. Modern formal writing, law, proverbs and N1 grammar are full of its remnants. Knowing the handful of core forms makes dozens of patterns transparent.

### Negatives: ず, ぬ, ざる
The classical negative ず takes the same stem as ない:
- ず (sentence-ending / adverbial): 知らず, 言わず, ずに, ずにはいられない, ずじまい
- ぬ (before nouns; also in speech as ん): 知らぬ間に, 見知らぬ人 (a stranger), 分からん
- ざる (before nouns, formal): 見えざる手, 予期せざる, ざるを得ない (cannot not)
- Note する → せず, せぬ, せざる.

### Obligation and conjecture: べし
べし = "should, must, can". Its forms: べき (before nouns: すべきこと), べく (adverbial: in order to), べからず (prohibition on signs), べくもない (impossible).

### Comparison: ごとし
ごとし = "like" (= ようだ): ごとく (adverbial), ごとき (before nouns): 光陰矢のごとし "time flies like an arrow".

### Copulas: なり, たり
Classical "to be". なり survives in なりに (in one's own way), と+なる; たり in たる-adjectives: 堂々たる態度 (an imposing manner), 確固たる (firm).

### Volitional ん, う and まい
- ん (= う): 行かんとする (be about to go), んばかり (as if about to), んがため (in order to)
- まい: negative will or guess (行くまい "I won't go")

### Why bother?
These aren't separate grammar points to memorize; they're one small system. When you see ずにはおかない, ざるを得ない or べからず, decompose them: classical negative + modern verb, classical "should" + negative. The meaning follows.`,
    check: [
      ['見知らぬ人 means…', ['A well-known person', 'A stranger', 'A visible person', 'A wise person'], 1, '見知る (be acquainted) + ぬ (not).'],
      ['べからず is used for…', ['Invitations', 'Prohibitions (on signs)', 'Questions', 'Wishes'], 1, 'Classical べし + negative ず.'],
    ],
  },
  {
    id: 'nuance-homophones', title: 'Same reading, different kanji', unit: 'n1-u20',
    summary: 'Choosing the right kanji for words like みる, あう, はかる, かえる: 異字同訓 and how meaning guides spelling.',
    body: `Many native verbs can be written with several kanji, each pinning down a nuance. This is called **異字同訓** (different characters, same kun'yomi). Choosing correctly is an N1 writing skill.

### みる
- 見る: see (general) · 観る: watch (films, sports, plays) · 診る: examine (a doctor) · 看る: look after (a patient)

### あう
- 会う: meet a person · 合う: fit, match · 遭う: encounter (something bad: 事故に遭う)

### はかる
- 計る: measure time/count · 測る: measure length/depth · 量る: weigh/volume · 図る: plan, attempt · 謀る: plot · 諮る: consult (a committee)

### かえる / かわる
- 変える: change (alter) · 代える: substitute · 替える / 換える: exchange, replace

### あける / あく
- 開ける: open · 空ける: empty, leave vacant · 明ける: dawn, end (年が明ける)

### おさめる
- 納める: pay, deliver · 収める: obtain, store · 治める: govern · 修める: study, master

### とる
- 取る: take (general) · 撮る: photograph · 採る: gather, adopt · 捕る: catch · 執る: carry out (duties)

### Strategy
The kanji's radical often shows the nuance: 診 has 言 (the doctor speaks), 測 has 氵 (measuring water depth), 撮 has 扌 (hand holding a camera). In everyday writing, when unsure, Japanese people write the word in hiragana. That's always acceptable.`,
    check: [
      ['"A doctor examines a patient": 医者が患者を＿＿', ['見る', '観る', '診る', '看る'], 2, '診る is used for medical examination.'],
      ['"Be in an accident": 事故に＿＿', ['会う', '合う', '遭う', 'あう only'], 2, '遭う: encounter something unpleasant.'],
    ],
  },
  {
    id: 'fluency', title: 'From N1 knowledge to real fluency', unit: 'n1-u40',
    summary: 'How to turn what you know into fast reading, effortless listening, natural speaking and writing.',
    body: `Passing N1 means you understand Japanese. Fluency means using it automatically. That takes volume and output, beyond study.

### Reading: go extensive
- Read things you mostly understand (90%+ known words), lots of them: novels, news, manga, blogs.
- Look up only words that keep appearing; add them to your reviews from the dictionary.
- Read aloud sometimes: it ties reading to pronunciation.

### Listening: hours, not minutes
- Podcasts, dramas, YouTube, news with Japanese subtitles, then without.
- Re-listen to the same content: the second and third time is where learning happens.
- Shadow short clips (the Speaking section) to train rhythm and pitch.

### Speaking: produce early, produce often
- Talk to yourself: describe what you're doing in Japanese.
- Practice with conversation partners or tutors; aim for comprehensible output, not perfection.
- Notice what you *couldn't* say and look it up afterward. That gap is your next study list.

### Writing
- Keep a short daily diary in である or です/ます style.
- Get it corrected (language exchange sites, tutors) and add corrections as new sentences to learn.
- Practice handwriting kanji you read often; the Writing section and handwriting reviews keep them alive.

### Keep the system running
- Keep doing daily reviews, even 10 minutes. Spaced repetition protects everything you've learned.
- Lower your desired retention a little once you're reading a lot: real-world exposure becomes your review.
- Pitch, keigo, and register are lifelong refinements. Native speakers keep learning them too.`,
    check: [
      ['What share of known words makes reading "extensive"?', ['About 50%', 'About 70%', '90% or more', '100%'], 2, 'Mostly-understood material lets you read in volume.'],
      ['Best way to find what to study next in speaking?', ['Memorize a dictionary', 'Notice what you couldn\'t say', 'Only read', 'Avoid mistakes'], 1, 'Gaps in output show what you need.'],
    ],
  },
  {
    id: 'jlpt-n1', title: 'The JLPT N1 exam', unit: 'n1-u100',
    summary: 'What the exam tests, how it is scored, and how to prepare in the final stretch.',
    body: `### Structure
N1 has two sections over about three hours:
- **Language knowledge (vocabulary, grammar) & reading**: 110 minutes
- **Listening**: about 55 minutes

Scores: 0–60 each for vocabulary/grammar, reading and listening (total 180). You need **100 overall** and at least **19** in each section.

### Question types to practice
- Kanji readings and choosing the right kanji
- Word in context, paraphrase, usage ("which sentence uses this word correctly")
- Grammar fill-in and sentence ordering (★ questions): drill these with real sentences
- Reading: short, medium and long passages, comparing two texts, and finding information in notices
- Listening: task-based, point comprehension, summaries, quick responses and integrated comprehension

### The final stretch
- Do full timed practice tests: time management in reading is the main reason people fail.
- Read editorials and essays daily (the exam favors opinion texts).
- Listen to news and talk programs at full speed.
- Review grammar points by contrasting similar ones (e.g., にあって / において, を皮切りに / をはじめ).
- Keep your daily reviews going so nothing fades.

### After N1
N1 is a milestone, not a finish line. Native-level reading of literature, business keigo, and natural speech come from continued use. You now have the tools to learn directly from Japanese itself.`,
    check: [
      ['Minimum total score to pass N1?', ['90/180', '100/180', '120/180', '150/180'], 1, '100 overall, with at least 19 in each section.'],
      ['Main reason people fail the reading section?', ['Kanji', 'Time management', 'Handwriting', 'Keigo'], 1, 'Practice timed reading.'],
    ],
  },
];
