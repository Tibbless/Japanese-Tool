import type { Lesson } from './types';

export const N4_LESSONS: Lesson[] = [
  {
    id: 'plain-forms', title: 'Plain forms: the engine of grammar', unit: 'n4-u1',
    summary: 'Plain forms are casual speech and the form almost every grammar pattern attaches to.',
    body: `At N4 the plain forms (食べる / 食べない / 食べた / 食べなかった) become essential, for two reasons.

### 1. Casual speech
Friends and family use plain forms: 明日行く? うん、行く. The copula だ is often dropped in questions (学生?), and women in particular often soften with の or よ.

### 2. Inside sentences
Most grammar attaches to plain forms, even in polite sentences, because the politeness only goes on the **final** verb:
- 明日雨が**降る**と思います (I think it will rain)
- 昨日**買った**本 (the book I bought yesterday)
- 時間が**ない**から (because there's no time)

### Relative clauses
Japanese has no "who/which/that". The describing clause simply comes **before** the noun: 本を読んでいる人 = "the person (who is) reading a book". Inside the clause, the subject takes が or の, never は: 母が作ったケーキ / 母の作ったケーキ "the cake my mother made".

### Plain copula forms
- Noun / な-adj: 学生だ, 学生じゃない, 学生だった, 学生じゃなかった
- Before a noun, だ becomes の or な: 学生の時 (when I was a student), 静かな時.`,
    check: [
      ['"The book I bought yesterday"', ['昨日買いました本', '昨日買った本', '本は昨日買った', '昨日の買う本'], 1, 'The plain clause goes before the noun.'],
      ['Inside a relative clause, the subject takes…', ['は', 'が or の', 'を', 'に'], 1, 'は is not used inside a modifying clause.'],
    ],
  },
  {
    id: 'sound-changes', title: 'Sound changes in compounds', unit: 'n4-u2',
    summary: 'Rendaku, gemination, vowel changes and more: why 手紙 is てがみ and 雨傘 is あまがさ.',
    body: `When Japanese builds compound words, the parts often change sound at the seam. These patterns explain hundreds of "irregular" readings.

### Rendaku (連濁): voicing the second part
The first consonant of the second element becomes voiced: 手 + 紙 (かみ) = 手紙 **て・が・み**; 人 + 人 = 人々 **ひとびと**; 本 + 棚 (たな) = 本棚 **ほんだな**.
- **Lyman's law**: rendaku does *not* happen if the second element already contains a voiced consonant: 一人旅 ひとりたび (旅 already has び, so no change to た).
- Rendaku is common in native words (kun'yomi) and rare in Sino-Japanese compounds (on+on): 会社 かいしゃ stays unvoiced.

### Gemination (促音化): small っ at the seam
A final つ, ち, く or き on the first part often becomes っ before k, s, t, p: 学 (がく) + 校 (こう) = 学校 **がっこう**; 日 (にち) + 記 (き) = 日記 **にっき**; 一 (いち) + 本 = 一本 **いっぽん**.

### h → p after ん or っ
はっぴょう 発表 (はつ + ひょう), さんぽ 散歩 (さん + ほ), いっぱい. This is the old p-sound of the は-row resurfacing.

### Vowel changes (apophony)
Some native nouns change their last vowel when they come first in a compound:
- 雨 あめ → 雨傘 **あま**がさ (umbrella), 雨戸 あまど
- 酒 さけ → 酒屋 **さか**や (liquor shop)
- 船 ふね → 船旅 **ふな**たび (boat trip)
- 目 め → 目蓋 **ま**ぶた (eyelid)
Linguists generally consider the "a" form the older one, surviving only inside compounds (the details are still debated).

### Linking sounds (連声)
A few on'yomi compounds insert a sound: 反応 はん + おう → **はんのう**, 観音 かん + おん → **かんのん**.

The word cards in this app detect rendaku and gemination and show the original reading, so you see the rule each time instead of memorizing exceptions.`,
    check: [
      ['Why is 学校 read がっこう?', ['Rendaku', 'Gemination: く becomes っ before k', 'Jukujikun', 'A typo'], 1, 'がく + こう → がっこう.'],
      ['Which word shows rendaku?', ['会社 かいしゃ', '本棚 ほんだな', '学生 がくせい', '電車 でんしゃ'], 1, '棚 たな voices to だな.'],
    ],
  },
  {
    id: 'giving-receiving', title: 'Giving and receiving', unit: 'n4-u3',
    summary: 'あげる, くれる, もらう depend on direction relative to you. Their て-forms express favors.',
    body: `English has one "give". Japanese chooses the verb by **direction** relative to the speaker's in-group.

### Three verbs
- **あげる**: giving *away from* me/my side: 私は友達に本をあげた.
- **くれる**: giving *towards* me/my side: 友達が(私に)本をくれた.
- **もらう**: receiving, from the receiver's view: 私は友達に/から本をもらった.

"My side" includes family and close people: 母が弟にお金をくれた sounds natural because the brother is in my group.

### Politeness versions
- さしあげる (humble あげる), くださる (respectful くれる, origin of ください), いただく (humble もらう; also いただきます before eating).
- やる: giving to animals, plants, or people far below you.

### Favors with the て-form
Adding these verbs to the て-form says who benefited:
- 教えて**あげる**: I teach (for someone)
- 教えて**くれる**: someone teaches me (I'm grateful)
- 教えて**もらう**: I get someone to teach me

Japanese marks benefit explicitly. 先生が教えた is neutral; 先生が教えてくれた shows gratitude. Leaving it out can sound cold.

### Requests
- 〜てくれない? (casual), 〜てくれませんか, 〜てもらえませんか, 〜ていただけませんか (very polite).
- Be careful offering 〜てあげましょうか to superiors: it can sound condescending. Use お〜しましょうか (humble) instead.`,
    check: [
      ['"My friend gave me a present."', ['友達がプレゼントをあげた', '友達がプレゼントをくれた', '友達がプレゼントをもらった', '友達にプレゼントをくれた'], 1, 'Towards me → くれる.'],
      ['Which shows gratitude: "Mom cooked for me"?', ['母が料理した', '母が料理してくれた', '母が料理してあげた', '母に料理した'], 1, 'てくれる marks a favor received.'],
    ],
  },
  {
    id: 'radicals', title: 'Kanji building blocks: radicals and sound parts', unit: 'n4-u4',
    summary: 'The 40 radicals worth knowing, and how sound parts let you guess on\'yomi.',
    body: `By N4 you know ~250 kanji. From here, learn kanji as combinations of parts you already know.

### Radicals that carry meaning
- 亻 person (休, 体, 何, 作) · 氵 water (海, 池, 泳, 洗) · 扌 hand (持, 押, 打, 投)
- 木 tree/wood (林, 机, 村, 橋) · 艹 grass/plants (花, 茶, 葉, 薬) · 竹 ⺮ bamboo (箱, 箸, 答)
- 口 mouth (味, 呼, 鳴) · 言 speech (話, 語, 読, 説) · 心 忄 heart (思, 意, 情, 忙)
- 日 sun/day (明, 時, 曜, 暑) · 月 moon/flesh (服, 期 / 体の: 胃, 腕, 脳) · 火 灬 fire (焼, 煙 / 点, 熱)
- 金 metal (銀, 鉄, 鍵) · 糸 thread (紙, 細, 結, 線) · 貝 shell/money (買, 貸, 費, 財)
- 辶 movement (道, 近, 送, 遠) · 宀 roof (家, 安, 室, 客) · 門 gate (間, 開, 閉, 聞)
- 雨 weather (雪, 雲, 電, 雷) · 食 飠 food (飯, 飲, 館) · 女 woman (姉, 妹, 好, 始)
- 足 foot (路, 跳) · 目 eye (見, 眠, 眼) · 刂 knife (別, 前, 利) · 阝 hill/village (院, 階, 都)

Note: 月 on the left of body-part kanji is a squashed 肉 (flesh), not the moon. That's why 胃 (stomach), 腕 (arm) and 脳 (brain) have it.

### Sound parts
In semantic–phonetic kanji, the non-radical part often gives the on'yomi:
- 青 せい: 晴 清 静 精 請 (all せい)
- 寺 じ: 時 持 侍 (じ), but 詩 し, 特 とく: families drift over time
- 交 こう: 校 効 郊 · 方 ほう: 訪 放 防 · 反 はん: 飯 板 販 坂
- 生 せい: 性 星 姓 · 青 and 生 look alike because the top of 青 was originally 生 (a growing plant, which also gave its sound) above 丹 (a red mineral). That's the traditional analysis; character etymologies are often debated

Sound families aren't perfect (Chinese pronunciation changed over 2,000 years), but they're right often enough to be a strong first guess. Each kanji card in this app shows its sound family.

### Telling look-alikes apart
未 (not yet) vs 末 (end): the longer top stroke is the "end" of the tree. 土 (earth) vs 士 (samurai): the samurai's top stroke is longer. Kanji cards list common look-alikes so you can contrast them deliberately.`,
    check: [
      ['What does the 氵 radical suggest?', ['Fire', 'Water', 'Hand', 'Person'], 1, '氵 is the "three drops of water" radical.'],
      ['清 (pure) contains 青 (せい). Its on\'yomi is probably…', ['すい', 'せい', 'あお', 'みず'], 1, '青 is the sound part: 清 せい.'],
    ],
  },
  {
    id: 'transitivity', title: 'Transitive and intransitive pairs', unit: 'n4-u5',
    summary: 'Japanese pairs most change verbs: 開ける (open something) vs 開く (come open). The patterns and the particles.',
    body: `English uses one verb for "I opened the door" and "the door opened". Japanese uses two related verbs.

### Who does it?
- **Transitive** (他動詞): someone does it **to** something, object with を. ドアを開ける "open the door".
- **Intransitive** (自動詞): it happens by itself, subject with が. ドアが開く "the door opens".

### Common patterns
- -eru (vt) / -aru (vi): 始める・始まる (begin), 閉める・閉まる (close), 決める・決まる (decide), 上げる・上がる (raise/rise)
- -eru (vt) / -u (vi): 開ける・開く, 付ける・付く (attach, turn on), 届ける・届く (deliver/arrive)
- -u (vt) / -eru (vi): 切る・切れる (cut), 割る・割れる (break), 焼く・焼ける (burn/grill)
- -su (vt) / -ru (vi): 消す・消える (turn off/go out), 出す・出る (put out/come out), 直す・直る (fix/be fixed)
- -asu (vt) / -u (vi): 動かす・動く (move), 減らす・減る (reduce/decrease)

### Why it matters socially
Japanese often prefers intransitive descriptions that don't assign blame: 花瓶が割れました "the vase broke" sounds more natural than 花瓶を割りました "I broke the vase" (which is what you say to apologize).

### With ている and てある
- 窓が開い**ている**: the window is open (a state, no one implied).
- 窓が開け**てある**: the window has been opened (someone did it on purpose, and it stays that way).

Word cards show each verb's partner: learn them as a pair.`,
    check: [
      ['"The light went out."', ['電気を消した', '電気が消えた', '電気を消えた', '電気が消した'], 1, 'Intransitive 消える with が.'],
      ['Partner of 始める (vt)?', ['始まる', '始めす', '始く', '始れる'], 0, '-eru / -aru pair.'],
    ],
  },
  {
    id: 'conditionals', title: 'Four ways to say "if"', unit: 'n4-u6',
    summary: 'と, ば, たら and なら compared, with a decision guide.',
    body: `### と: automatic consequence
"Whenever A, B naturally follows." Machines, nature, habits, directions. The second part can't be a request or intention.
- ボタンを押すと、ドアが開く (press the button and the door opens)
- 右に曲がると、駅があります

### ば: the condition required
Focuses on what is needed for the result: 安ければ買う (if it's cheap, I'll buy it). Classic in advice: どうすればいいですか. Formed from the -e row + ば (書けば, 食べれば, 高ければ).

### たら: if / once (the all-rounder)
Past form + ら. Covers hypotheticals and "after it happens": 駅に着いたら電話して. Works with any kind of second clause, so when in doubt, use たら. Also "I found that…": 家に帰ったら、手紙が来ていた.

### なら: given that / if it's the case
Picks up something the listener said or a situation: 日本に行くなら、京都がいい. The order can be reversed: you advise before the trip happens (with たら the trip would come first).

### Quick guide
- Request or intention in the second half? → たら or なら (not と)
- Something that always happens? → と
- Advice on what's needed? → ば
- Responding to the other person's topic? → なら
- Unsure? → たら`,
    check: [
      ['"When you arrive at the station, call me."', ['駅に着くと、電話してください', '駅に着いたら、電話してください', '駅に着けば電話してください', '駅に着くなら電話してください'], 1, 'Request in the second clause; たら fits.'],
      ['"Spring comes and the flowers bloom (every year)."', ['春になると、花が咲く', '春になるなら、花が咲く', '春になったら花が咲こう', '春になれば咲いてください'], 0, 'Natural consequence → と.'],
    ],
  },
  {
    id: 'voice', title: 'Passive, causative and causative-passive', unit: 'n4-u9',
    summary: 'Suffering passive, make vs let, and "being made to": three forms built from the same stem.',
    body: `### The passive (られる)
- Ichidan: -られる (食べられる); godan: -a + れる (書かれる); される; こられる.
- The doer is marked with **に**: 先生に褒められた (was praised by the teacher).

Japanese uses the passive more for **how the subject was affected** than for neutral description. The "suffering passive" even works with intransitive verbs: 雨に降られた "I got rained on", 子供に泣かれた "the baby cried (and I suffered)". If you want to say something bad happened to you, the passive is the natural choice.

Neutral passives are common in writing: この寺は800年前に建てられた.

### The causative (させる)
- Ichidan: -させる; godan: -a + せる (書かせる); させる; こさせる.
- **Make or let**, depending on context: 子供に野菜を食べさせた (made the child eat vegetables / let the child eat them).
- The person made to act takes に (or を with intransitive verbs: 子供を遊ばせる).
- 〜させてください = "please let me ~", a humble way to volunteer.

### The causative-passive (させられる)
"I was made to": 母に野菜を食べさせられた. Godan verbs usually use the short form -a + される: 待たされた (was kept waiting), 飲まされた.

### Telling the forms apart
- 書か**れる**: passive · 書か**せる**: causative · 書か**せられる** / 書か**される**: causative-passive
- For ichidan, 食べられる can also be the potential (can eat). Context decides.`,
    check: [
      ['"I was kept waiting for an hour."', ['一時間待った', '一時間待たれた', '一時間待たされた', '一時間待たせた'], 2, 'Causative-passive (short form) 待たされる.'],
      ['"The teacher made the students read."', ['学生が読まれた', '先生は学生に読ませた', '先生は学生に読まれた', '学生は先生に読ませた'], 1, 'Causative: someone に + verb-させる.'],
    ],
  },
  {
    id: 'pitch-accent', title: 'Pitch accent', unit: 'n4-u10',
    summary: 'How Japanese uses high and low pitch, the four patterns, and how much it matters.',
    body: `Standard (Tokyo) Japanese gives each mora a high or low pitch. It isn't stress: syllables keep the same length and loudness.

### The rules of the pattern
- In standard Tokyo speech the first and second mora differ in pitch (low-high or high-low). The initial rise is weak or absent when a word starts with a long syllable, and in fast speech.
- Once the pitch drops within a word, it doesn't rise again.
- The interesting information is **where it drops** (the "accent kernel"), written as a number.

### Four patterns
- **Heiban** 平板 [0]: low-high-high…, and a following particle stays high. さくら (cherry blossom), 鼻 はな (nose)
- **Atamadaka** 頭高 [1]: high on the first mora, then low. ねこ (cat), いのち (life)
- **Nakadaka** 中高 [2+]: rises, then drops inside the word. たまご [2] (egg)
- **Odaka** 尾高 [n]: high to the end, but the following particle drops. 花 はな [2] (flower), おとうと [4] (younger brother)

花 and 鼻 sound identical on their own (low-high); the difference only shows on the particle: 花が (ha-NA-ga, drop) vs 鼻が (ha-NA-GA, stays high).

Minimal pairs: 箸 はし [1] chopsticks, 橋 はし [2] bridge, 端 はし [0] edge. 雨 あめ [1] rain vs 飴 あめ [0] candy. In practice context resolves them, but correct pitch makes you sound natural and easier to understand.

### How to learn it
- Look at the pitch graph on word cards; listen and shadow (the Speaking section).
- Don't memorize numbers. Notice patterns as you review.
- Regional accents differ (Kansai is very different), so pitch is about sounding standard, not being "correct".

Note: the Tokyo pattern of a word can shift in compounds and before certain endings. Native speakers vary too, so treat it as a guide, not a law.`,
    check: [
      ['What does heiban [0] mean?', ['High first, then low', 'No drop: stays high, even on the particle', 'Drops after the 2nd mora', 'Rising at the end'], 1, 'Heiban = flat, no drop.'],
      ['あめ "rain" vs "candy" differ in…', ['Vowel length', 'Pitch accent', 'Spelling only', 'Nothing'], 1, '雨 [1] vs 飴 [0].'],
    ],
  },
  {
    id: 'explanatory-no', title: 'Explanatory の / んです', unit: 'n4-u8',
    summary: 'Why Japanese speakers say 行くんです instead of 行きます, and when not to.',
    body: `Adding の (casual) or んです (polite) frames a sentence as an **explanation** of a situation both people can see or that matters to the conversation.

### Explaining
- どうしたんですか。— 頭が痛いんです。 "What's wrong?" "(It's that) I have a headache."
- A plain 頭が痛いです states a fact; 頭が痛いんです explains a situation.

### Asking about something you noticed
- どこへ行くんですか (seeing someone with luggage): curious, involved.
- どこへ行きますか: a neutral question, like a form.

### Softening requests and hesitation
- ちょっと聞きたいんですが… "I'd like to ask something, but…"
- Leaving the sentence hanging after が/けど is a polite way to ask.

### Emotional emphasis
- 本当に好きなんです "I really do love it."

### Formation
Plain form + んです. な-adjectives and nouns need な: 好き**な**んです, 学生**な**んです.

### Don't overdo it
Asking strangers too many なんですか questions can sound pushy, since you're demanding an explanation. And stating every fact with んです sounds like you're constantly making excuses.`,
    check: [
      ['A friend looks pale. Natural question?', ['どうしますか', 'どうしたんですか', 'どうですか', 'どうしましたか、はい'], 1, 'Asking about a visible situation → んですか.'],
      ['"It\'s that I\'m a student." (学生)', ['学生んです', '学生なんです', '学生のんです', '学生だんです'], 1, 'Nouns need な before んです.'],
    ],
  },
  {
    id: 'keigo-basics', title: 'Keigo basics', unit: 'n4-u14',
    summary: 'The three layers of polite language and the ten special verbs everyone uses.',
    body: `Keigo isn't about being formal everywhere; it's about the relationship between speaker, listener and the person talked about.

### Three layers
- **Teineigo** 丁寧語 (polite): です, ます, ございます. Respect toward the listener.
- **Sonkeigo** 尊敬語 (respectful): raises the actions of someone above you. "You/they do".
- **Kenjōgo** 謙譲語 (humble): lowers your own actions toward them. "I do (for you)".

### Regular formation
- Sonkeigo: お + stem + になる (お帰りになる), or the passive form (帰られる, lighter).
- Kenjōgo: お + stem + する / いたす (お持ちします "let me carry it").
- With Sino-Japanese verbs: ご + noun: ご説明になる / ご説明します.

### The special verbs (learn these first)
- いる / 行く / 来る: **いらっしゃる** (respectful) · **おる / 参る** (humble)
- 食べる / 飲む: **召し上がる** · **いただく**
- 言う: **おっしゃる** · **申す / 申し上げる**
- 見る: **ご覧になる** · **拝見する**
- する: **なさる** · **いたす**
- 知っている: **ご存じだ** · **存じている** (ご存じ is the officially recommended spelling; ご存知 is also very common)
- 聞く / 訪ねる: (お聞きになる) · **伺う**
- 会う: (お会いになる) · **お目にかかる**
- あげる · くれる · もらう: さしあげる · くださる · いただく

### Where you'll hear it
Every shop and station: いらっしゃいませ, 少々お待ちください (please wait a moment), かしこまりました (certainly), ございます (= あります). Recognizing keigo comes first; producing it comes with practice.`,
    check: [
      ['Respectful form of 食べる?', ['いただく', '召し上がる', '参る', '拝見する'], 1, 'いただく is humble (your own eating).'],
      ['"Let me carry your bag" (humble)', ['お持ちになります', 'お持ちします', '持たれます', '持ちなさい'], 1, 'お + stem + する = humble.'],
    ],
  },
];

export const N3_LESSONS: Lesson[] = [
  {
    id: 'casual-speech', title: 'Casual speech and contractions', unit: 'n3-u2',
    summary: 'How real conversation compresses grammar: ちゃう, なきゃ, てる, って and friends.',
    body: `Textbook Japanese and spoken Japanese differ the way "going to" and "gonna" do. These contractions are everywhere in conversation, TV and manga.

### Common contractions
- ている → **てる**: 何してる? (what are you doing?)
- ておく → **とく**: やっとく (I'll do it in advance)
- てしまう → **ちゃう / じゃう**: 忘れちゃった, 飲んじゃった
- なければ(ならない) → **なきゃ / なくちゃ**: もう行かなきゃ
- ては → **ちゃ**: 食べちゃだめ (you mustn't eat it)
- の → **ん**: 何してるん? 行くんだ
- という → **って / っていう**: 田中っていう人
- と言っていた → **って**: 来ないって (he says he's not coming)
- ない → **ねえ** (rough male speech): 知らねえ
- それは → **そりゃ**, これは → **こりゃ**
- です → **っす** (casual polite among young men): そうっす

### Dropping things
Particles (は, を, が) and the copula だ are dropped freely: これ、おいしい! 明日、暇?

### Gender and age
Traditional "women's" (わ, かしら, のよ) and "men's" (ぞ, ぜ, だろ, 俺) speech exists, but younger people mix freely, and fiction exaggerates it. Learners usually do best with neutral casual speech.

### Questions
Rising intonation replaces か: 行く? 食べた? In casual speech, a final か can sound rough.`,
    check: [
      ['Uncontracted form of 忘れちゃった?', ['忘れてあった', '忘れてしまった', '忘れておいた', '忘れていた'], 1, 'てしまう → ちゃう.'],
      ['もう行かなきゃ means…', ["I have to go now", "I won't go", "Let's go", 'I went already'], 0, 'なきゃ = なければ (ならない).'],
    ],
  },
  {
    id: 'sentence-endings', title: 'Sentence-ending particles', unit: 'n3-u3',
    summary: 'よ, ね, よね, な, か, かな, の, わ, ぞ, さ: small words that carry attitude.',
    body: `English uses tone of voice for attitude; Japanese adds a particle at the end.

- **よ**: "I'm telling you" (new info for the listener). 大丈夫だよ.
- **ね**: "right? / isn't it?" (shared feeling or confirmation). いい天気ですね.
- **よね**: "…right?" (checking you both know). 明日休みだよね.
- **な / なあ**: mutters to oneself, wishes. いいなあ (lucky you), 行きたいな.
- **か**: question; in casual speech, also realization: そうか (I see).
- **かな / かしら**: "I wonder". 来るかな. (かしら is traditionally feminine.)
- **の**: soft question or explanation in casual speech. どうしたの? 頭が痛いの.
- **わ**: soft emphasis (traditionally feminine in Tokyo; neutral emphasis in Kansai).
- **ぞ / ぜ**: strong, rough, masculine: 行くぞ!
- **さ**: casual filler/assertion: だからさ、…

Combine them: そうだよね, 行くわよ, 食べたのね.

### Why it matters
Leaving them out can sound blunt or robotic; using the wrong one can sound pushy (よ to a superior about something they should know) or childish. Listen for them in dialogue and shadow whole phrases.`,
    check: [
      ['You and a friend look at the sunset: "Beautiful, isn\'t it?"', ['きれいだよ', 'きれいだね', 'きれいだぞ', 'きれいかな'], 1, 'Shared feeling → ね.'],
      ['"I wonder if he\'ll come."', ['来るよ', '来るかな', '来るぞ', '来るね'], 1, 'かな = I wonder.'],
    ],
  },
  {
    id: 'evidentials', title: 'Seems, looks, apparently: そう・よう・みたい・らしい', unit: 'n3-u4',
    summary: 'Japanese grammar marks how you know something. The four "seem" patterns compared.',
    body: `Japanese is careful about **evidence**: did you see it, infer it, or hear it?

### そう (appearance): what you see right now
Stem + そう: 雨が降りそうだ (looks like it's about to rain), おいしそう (looks delicious). Immediate impression, often about to happen.

### そう (hearsay): what you were told
Plain form + そうだ: 雨が降るそうだ (I hear it will rain). Pure reporting, no judgment.

### よう / みたい: inference from evidence
Plain form + ようだ (みたい casual): 誰か来たようだ (it seems someone came: the door is open, there are shoes). Your own reasoned judgment. Also "like": 夢のようだ.

### らしい: second-hand, distanced
Plain form + らしい: 会社を辞めたらしい (apparently he quit). Based on rumor or indirect info; you don't vouch for it. Also "typical of": 男らしい.

### Side by side
- 雨が降り**そう**: dark clouds right now
- 雨が降る**そう**: the forecast said so
- 雨が降った**よう**: the ground is wet
- 雨が降った**らしい**: someone mentioned it

### Expressing others' feelings
You can't directly state someone else's inner state in Japanese; you mark it: 彼は寂しそうだ (he looks lonely), 寂しがっている (he's showing loneliness). 彼は寂しい sounds like you're inside his head (fine in novels).`,
    check: [
      ['Wet roads in the morning: "It seems it rained."', ['雨が降りそうだ', '雨が降ったようだ', '雨が降るそうだ', '雨らしい降った'], 1, 'Inference from evidence → よう.'],
      ['"This cake looks delicious."', ['おいしいそうだ', 'おいしそうだ', 'おいしいようだ', 'おいしいらしい'], 1, 'Appearance: stem + そう.'],
    ],
  },
  {
    id: 'keigo-advanced', title: 'Keigo in practice', unit: 'n3-u5',
    summary: 'Business phrases, uchi/soto in keigo, common mistakes, and bikago.',
    body: `### Talking about your own boss to a client
Uchi/soto beats rank. To an outsider, your own boss is in-group, so you use **humble** language and drop さん: 部長の田中は今、席を外しております "Tanaka, our manager, is away from his desk." Using いらっしゃる here would be a mistake.

### Polite fixed phrases
- お世話になっております (business greeting, "thank you for your continued support")
- 恐れ入りますが (I'm sorry to trouble you, but)
- 少々お待ちください (please wait a moment)
- かしこまりました / 承知しました (certainly / understood)
- 申し訳ございません (I'm terribly sorry)
- よろしいでしょうか (would it be alright?)

### Bikago: beautifying words
お / ご make words more refined without honoring anyone: お茶, お水, ご飯. Some words almost always have it (おにぎり, お腹). Loanwords rarely take お, though a few common ones do (おビール, おトイレ).

### Common mistakes
- **Double keigo** (二重敬語): お召し上がりになる stacks two honorifics. Some (お伺いする) are accepted by convention.
- Humble forms for others: ×先生が参りました → ○先生がいらっしゃいました.
- バイト敬語 ("part-timer keigo"): よろしかったでしょうか, 〜になります for です. Widespread but criticized.

### Teineigo plus
ございます (= あります / です): こちらでございます. Very formal, mostly service and announcements.`,
    check: [
      ['A client calls for your boss Tanaka, who is out. You say:', ['田中さんはいらっしゃいません', '田中は席を外しております', '田中様は参りません', '田中部長がおっしゃいます'], 1, 'Your own boss is in-group to outsiders: humble form, no さん.'],
      ['Which is a double-keigo mistake?', ['召し上がる', 'お召し上がりになる', 'いただく', 'お持ちします'], 1, 'Two honorific layers on one verb.'],
    ],
  },
  {
    id: 'onomatopoeia', title: 'Onomatopoeia and mimetics', unit: 'n3-u8',
    summary: 'Japanese has thousands of sound and feeling words: ドキドキ, ふわふわ, ぐっすり. How they are built and used.',
    body: `Japanese uses sound-symbolic words far more than English, in everyday speech, not just comics.

### Three kinds
- **Giongo** 擬音語: actual sounds. ワンワン (woof), ドンドン (banging), ザーザー (pouring rain).
- **Gitaigo** 擬態語: states and manners with no sound. キラキラ (sparkling), ふわふわ (fluffy), じろじろ (staring).
- **Gijōgo** 擬情語: feelings. ドキドキ (heart pounding), イライラ (irritated), わくわく (excited).

### Patterns
- ABAB repetition: ぐるぐる (round and round), ぺらぺら (fluent)
- AっBり: ぐっすり (sound asleep), すっきり (refreshed), ゆっくり (slowly)
- ABり: ふわり, ぴたり
- Aっ: ぱっ (in a flash)

### Sound symbolism
Voiced consonants feel heavier/bigger/dirtier: コロコロ (a small thing rolling) vs ゴロゴロ (something heavy rolling, or lounging around). さらさら (smooth, dry) vs ざらざら (rough).

### Grammar
Most attach with と (ゆっくりと歩く), する (イライラする "be irritated"), or だ/の (ぺらぺらだ "fluent"). They're usually written in hiragana in prose and katakana for emphasis or sounds.

### Useful everyday ones
ぴったり (perfect fit), ずっと (all along), そろそろ (it's about time), だんだん (gradually), どんどん (rapidly), ぎりぎり (just barely), ぺこぺこ (starving), くたくた (exhausted), にこにこ (smiling).`,
    check: [
      ['お腹がぺこぺこだ means…', ["I'm full", "I'm starving", 'My stomach hurts', "I'm sleepy"], 1, 'ぺこぺこ = very hungry.'],
      ['Which suggests something heavier?', ['コロコロ', 'ゴロゴロ', 'Both the same', 'Neither'], 1, 'Voiced consonants feel heavier.'],
    ],
  },
  {
    id: 'compound-verbs', title: 'Compound verbs', unit: 'n3-u12',
    summary: 'Stem + verb creates precise meanings: 出す, 込む, 切る, 直す, 合う, 始める, 続ける.',
    body: `Japanese builds new verbs by attaching a second verb to a ます-stem. The second verb usually loses some of its literal meaning and adds a nuance.

### Aspect (when)
- 〜始める (start): 降り始める
- 〜続ける (continue): 読み続ける
- 〜終わる / 〜終える (finish): 食べ終わる
- 〜出す (suddenly start): 泣き出す, 笑い出す
- 〜かける (half-done): 読みかける

### Direction and degree
- 〜込む (into, deeply): 飛び込む (dive in), 考え込む (be lost in thought), 書き込む (fill in)
- 〜出す (out): 取り出す (take out), 飛び出す (rush out)
- 〜上げる (up, complete): 書き上げる (finish writing), 持ち上げる (lift up)
- 〜切る (completely): 使い切る (use up), 疲れ切る (be exhausted)
- 〜過ぎる (too much): 食べ過ぎる

### Relationship and repetition
- 〜合う (mutually): 話し合う (discuss), 助け合う
- 〜直す (redo): 書き直す, 考え直す
- 〜返す (back, again): 読み返す (reread), 言い返す (talk back)
- 〜忘れる (forget to): 言い忘れる

### Lexicalized compounds
Some compounds have a meaning of their own: 落ち着く (calm down: fall + arrive), 思い出す (remember: think + bring out), 見つける (find: see + attach), 取り消す (cancel: take + erase). Learn these as words.

Reading tip: when you see an unknown compound, split it at the stem and guess from both halves. You'll be right surprisingly often.`,
    check: [
      ['使い切る means…', ['Start using', 'Use up completely', 'Use each other', 'Use again'], 1, '〜切る = do completely.'],
      ['"Discuss" (talk with each other)?', ['話し出す', '話し合う', '話し込む', '話し直す'], 1, '〜合う = mutually.'],
    ],
  },
  {
    id: 'word-origins', title: 'Wago, kango, gairaigo: three layers of vocabulary', unit: 'n3-u15',
    summary: 'Native, Chinese-derived and Western words for the same idea, and the register each one carries.',
    body: `Japanese vocabulary has three historical layers, a bit like English with Anglo-Saxon, French/Latin and modern borrowings.

### Wago 和語: native Japanese
Written with kun'yomi or kana: 始める, 速さ, 宿屋, 決まり. Concrete, everyday, emotional. About a third of the dictionary, but the majority of words in casual speech.

### Kango 漢語: Sino-Japanese
Built from on'yomi: 開始, 速度, 旅館, 規則. Formal, abstract, technical, compact. They dominate newspapers and academic writing (often 50%+ of words). Many were coined, or given new meanings, in Meiji-era Japan to translate Western ideas (哲学 philosophy was newly coined; 経済 economy and 社会 society took old Chinese words in a new sense), and many were later borrowed back into Chinese.

### Gairaigo 外来語: modern loans
Katakana words: スタート, スピード, ホテル, ルール. Modern, trendy, sometimes vague; heavy in tech, fashion and business.

### Same idea, three registers
- begin: 始める (wago) · 開始する (kango) · スタートする (gairaigo)
- inn/hotel: 宿 やど · 旅館 りょかん (Japanese-style) · ホテル (Western-style)
- rule: 決まり · 規則 · ルール

Choosing between them is about register and nuance, not meaning alone. In formal writing, kango; in conversation, wago; in marketing, gairaigo.

### Why kango have so many homophones
Chinese had tones that Japanese dropped, so many on'yomi collapsed into the same sound: こうしょう can be 交渉 (negotiation), 高尚 (refined), 考証 (historical research)… This is one reason kanji remain essential: they disambiguate in writing.`,
    check: [
      ['Which is kango (Sino-Japanese)?', ['決まり', '規則', 'ルール', 'きまる'], 1, 'Built from on\'yomi: き + そく.'],
      ['Why do many kango sound the same?', ['They were borrowed from English', 'Chinese tones were lost in Japanese', 'Rendaku', 'Spelling reform'], 1, 'Distinct Chinese syllables merged in Japanese.'],
    ],
  },
];
