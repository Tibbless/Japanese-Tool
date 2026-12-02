import type { Lesson } from './types';

export const N5_LESSONS: Lesson[] = [
  {
    id: 'particles', title: 'Particles: the skeleton of a sentence', unit: 'n5-u1',
    summary: 'は, が, を, に, で, へ, と, も, の: what each one does and how to tell the confusing ones apart.',
    body: `Particles come **after** the word they mark (they're "postpositions"). Once you know them, word order barely matters.

### は: the topic
は (read わ) means "as for X". It sets the frame of the sentence: 私は学生です "As for me, (I'm a) student." Use it for things already known or for contrast: 肉は食べません "Meat, I don't eat (other things I do)."

### が: the subject
が points at who does or is something, often new information. Answers to "who/what" questions take が: 誰が来ましたか → 田中さんが来ました.

The classic test: 私**は**田中です answers "Who are you?" (topic: me). 私**が**田中です answers "Which one is Tanaka?" (it is **I** who am Tanaka). Some patterns normally mark their object with が: 好き, 分かる, できる, ほしい, ある/いる (猫が好きです "I like cats"). は replaces it when contrasting (猫は好きです "cats, I do like"), and を is sometimes heard with 好き in casual speech.

### を: the direct object
パンを食べる "eat bread". Pronounced お.

### に: a point (time, destination, existence, recipient)
に pins something to a point: 七時に (at 7), 学校に行く (to school), 机の上にある (on the desk), 友達にあげる (to a friend).

### で: where an action happens, or by what means
図書館で勉強する (study **at** the library), バスで行く (go **by** bus), 日本語で話す (talk **in** Japanese).

**に vs で**: is the verb about *being/arriving* (に) or *doing* (で)? 公園にいる (be in the park) vs 公園で遊ぶ (play in the park).

### へ: towards
Direction, read え: 東京へ行く. Often interchangeable with に.

### と: and / with
Complete lists (パンと卵 "bread and eggs") and companions (友達と行く "go with a friend"). Never joins verbs.

### も: also
Replaces は, が, を: 私も行きます "I'll go too".

### の: linking nouns
AのB = "B of A": 日本の車 "a Japanese car", 私の本 "my book". The order is the reverse of English "of".

### Particles you can drop
In casual speech は, が and を are often dropped: 昨日、映画見た? This is normal speech, not bad grammar.`,
    check: [
      ['Choose the particle: 図書館＿勉強します。', ['に', 'で', 'を', 'へ'], 1, 'Studying is an action, so the place takes で.'],
      ['Which sentence answers "Which one of you is Tanaka?"', ['私は田中です', '私が田中です', '私を田中です', '私も田中です'], 1, 'が points out the one who is Tanaka.'],
    ],
  },
  {
    id: 'politeness', title: 'Speech levels and politeness', unit: 'n5-u2',
    summary: 'Plain vs polite speech, keigo in a nutshell, and the in-group/out-group idea behind it.',
    body: `Every Japanese sentence picks a speech level. Choosing well matters as much as grammar.

### Polite (丁寧語 teineigo): です / ます
The default with anyone you don't know well, colleagues, shop staff and teachers. 食べます, 学生です. Learners start here because it's never rude.

### Plain (普通形): だ / dictionary forms
With family, friends, children, and in writing (diaries, essays, news). 食べる, 学生だ. Using plain forms with a stranger can sound rude, and polite forms with a close friend can sound cold.

### Keigo (敬語): honorific and humble
Customer service, business and formal situations add:
- **Sonkeigo** (尊敬語, respectful): raises the other person's actions. いらっしゃる (come/go/be), 召し上がる (eat).
- **Kenjōgo** (謙譲語, humble): lowers your own actions toward them. 参る (come/go), いただく (receive/eat).

You'll learn keigo properly at N4–N3. For now, recognize that shops speak to you this way: いらっしゃいませ ("welcome", from いらっしゃる).

### Uchi and soto: inside and outside
Politeness follows group membership. Your **uchi** (内, inside) group is family, close friends, your company when talking to outsiders. Everyone else is **soto** (外). You speak humbly about your own group and respectfully about others, even about your own boss when speaking to a client. That's why Japanese has two words for many family members: 母 (my mother) and お母さん (someone else's mother, or addressing your own).

### Names and さん
Add さん to other people's names, never your own. 様 (さま) is more formal (customers, letters), くん for boys/juniors, ちゃん for children and close friends. Teachers, doctors and politicians are 先生.`,
    check: [
      ['Which is the safe default with a stranger?', ['食べる', '食べます', '召し上がる', '食べな'], 1, 'Polite です/ます forms are always appropriate.'],
      ['You talk about your own mother to a colleague. Which word?', ['お母さん', '母', '母さま', 'ママさん'], 1, 'Humble word for your in-group: 母.'],
    ],
  },
  {
    id: 'verb-groups', title: 'Verbs: three groups, one logic', unit: 'n5-u3',
    summary: 'Godan, ichidan and the two irregulars, how to tell them apart, and the ます-stem.',
    body: `Japanese has only **two** irregular verbs. Everything else follows one of two patterns, so learning the system once unlocks every verb.

### Godan verbs (五段, "five-row", う-verbs)
The last kana changes through the vowel row: 書く → 書か(ない), 書き(ます), 書く, 書け(ば), 書こ(う). Using all five vowels (a i u e o) gives the name. Dictionary forms end in any u-row kana: う く ぐ す つ ぬ ぶ む る.

### Ichidan verbs (一段, "one-row", る-verbs)
End in **-iru** or **-eru** and simply drop る: 食べる → 食べ(ます), 食べ(ない), 食べ(て). The stem never changes.

### The two irregulars
- する (do): します, しない, した, できる (can do)
- 来る (come): きます, こない, きた

する combines with hundreds of nouns: 勉強する (study), 電話する (phone), 料理する (cook).

### How to tell godan from ichidan
- If it doesn't end in -iru / -eru, it's godan: 書く, 飲む, 話す, 待つ.
- If it ends in -iru / -eru, it's *usually* ichidan, but some common verbs are godan: 帰る (go home), 入る (enter), 走る (run), 知る (know), 切る (cut), 要る (need), 喋る (chat), 減る (decrease). Memorize this list; the word cards flag them.

A trick: the ない-form gives it away. 帰らない (godan) vs 食べない (ichidan).

### The ます-stem
Many patterns attach to the **ます-stem** (the form before ます): 飲み, 食べ, し, き. 飲みます, 飲みたい (want to drink), 飲みに行く (go to drink), 飲み方 (way of drinking).

### Dictionary form
The plain non-past form you'll find in dictionaries: 飲む, 食べる. It's the casual equivalent of 飲みます.

Use the Conjugation page to drill every form; each verb you learn also gets conjugation reviews once you know it well.`,
    check: [
      ['帰る (to go home) is…', ['Ichidan', 'Godan', 'Irregular', 'An adjective'], 1, 'One of the godan verbs that end in -eru: 帰らない, 帰ります.'],
      ['What is the ます-stem of 書く?', ['書か', '書き', '書け', '書こ'], 1, 'Godan: u → i, so 書き(ます).'],
    ],
  },
  {
    id: 'adjectives', title: 'Adjectives: い and な', unit: 'n5-u4',
    summary: 'Two kinds of adjectives, why one conjugates and the other doesn\'t, and the traps.',
    body: `English adjectives never change; Japanese has two kinds and one of them conjugates like a verb.

### い-adjectives
End in い and carry tense themselves:
- 高い (is expensive) → 高くない (isn't) → 高かった (was) → 高くなかった (wasn't)
- Add です only for politeness: 高かったです. Never 高いでした.

Historically these were verb-like words, which is why they have tense.

### な-adjectives
Behave like nouns: the copula だ/です does the conjugating.
- 静か**な**町 (a quiet town), 町は静か**だ** (the town is quiet), 静か**じゃない**, 静か**だった**.

The な is what is left of なる, the noun-modifying form of the classical copula なり ("to be"). Many な-adjectives are Sino-Japanese words (便利 convenient, 有名 famous, 簡単 easy) or loans (ハンサム).

### Traps
- **きれい** (pretty) and **きらい** (disliked) end in い but are **な**-adjectives: きれいな花, きれいじゃない.
- **いい** (good) conjugates from its old form よい: よくない, よかった.
- Some words are both noun and な-adjective, so 元気 can be "health" or "healthy".

### Linking adjectives
Use the て-form: 安**くて**おいしい (cheap and tasty), 静か**で**きれい (quiet and pretty).

### Adverbs
い → く: 早い → 早く (early). な → に: 静か → 静かに (quietly).`,
    check: [
      ['"The test was easy" (簡単, な-adj)?', ['簡単かったです', '簡単でした', '簡単いでした', '簡単くでした'], 1, 'な-adjectives take the copula: 簡単でした.'],
      ['Which is a な-adjective?', ['高い', '新しい', 'きれい', '寒い'], 2, 'きれい ends in い but is a な-adjective.'],
    ],
  },
  {
    id: 'te-form', title: 'The て-form and its sound changes', unit: 'n5-u5',
    summary: 'The most useful verb form: requests, sequences, ongoing actions. And why 書いて has an い.',
    body: `The て-form connects things. It doesn't have a tense; the end of the sentence decides it.

### Uses you'll meet at N5
- Requests: 待って**ください** (please wait)
- Sequences: 起きて、食べて、出かけた (got up, ate, and went out)
- Ongoing actions and states: 食べて**いる** (is eating), 結婚して**いる** (is married)
- Permission/prohibition: 入っても**いい**, 入っては**いけない**

### Making it
- Ichidan: drop る + て: 食べて, 見て
- する → して, 来る → きて
- Godan: depends on the last kana:
  - う つ る → **って**: 買って, 待って, 帰って
  - ぬ ぶ む → **んで**: 死んで, 遊んで, 読んで
  - く → **いて**: 書いて; ぐ → **いで**: 泳いで
  - す → **して**: 話して
  - Exception: 行く → **行って**

### Why the sound changes?
Old Japanese simply added て to the stem: 書き + て = 書きて, 読み + て = 読みて. Over the centuries these were worn down for easier pronunciation, a process called **onbin** (音便, "sound convenience"): 書きて → 書いて, 読みて → 読んで, 待ちて → 待って. The changes depend on the consonant, which is why the endings group the way they do. Some dialects and set phrases keep older or different versions.

### A memory trick
Sing the rules to a tune: "う・つ・る って, ぬ・ぶ・む んで, く いて, ぐ いで, す して". Then the た-form is free: just swap て→た and で→だ (書いた, 読んだ).`,
    check: [
      ['て-form of 読む?', ['読みて', '読んで', '読って', '読いて'], 1, 'ぬ・ぶ・む → んで.'],
      ['て-form of 行く?', ['行いて', '行って', '行きて', '行んで'], 1, '行く is the exception: 行って.'],
    ],
  },
  {
    id: 'kosoado', title: 'こそあど: this, that, and where', unit: 'n5-u2',
    summary: 'One four-way system covers this/that/that-over-there/which for things, places, directions and manners.',
    body: `Japanese organizes pointing words into a neat grid. Learn the four prefixes and you get twenty words.

### The four prefixes
- **こ-**: near the speaker
- **そ-**: near the listener (or just mentioned)
- **あ-**: far from both
- **ど-**: question

### The grid
- Things: これ・それ・あれ・どれ (this one…)
- Before a noun: この・その・あの・どの (this book…)
- Places: ここ・そこ・あそこ・どこ
- Directions / polite: こちら・そちら・あちら・どちら
- Casual direction: こっち・そっち・あっち・どっち
- Kind: こんな・そんな・あんな・どんな (this kind of…)
- Manner: こう・そう・ああ・どう (like this…)

### そ for what was just said
In conversation, そ- often refers to something mentioned: それはいいですね "That's nice", そうですね "That's right". あ- is used for things both people know from shared memory: あの店、覚えてる? "Remember that shop?"

### Polite pointing at people
こちらは田中さんです "This is Mr. Tanaka" uses the direction word, more polite than これ (which is for things).`,
    check: [
      ['"What kind of music do you like?" — ＿＿音楽が好きですか', ['どれ', 'どんな', 'どう', 'どこ'], 1, 'どんな + noun = what kind of.'],
      ['Your friend holds a book. You ask about it:', ['これは何?', 'それは何?', 'あれは何?', 'どれは何?'], 1, 'Near the listener → そ-.'],
    ],
  },
  {
    id: 'numbers', title: 'Numbers, counters, dates and time', unit: 'n5-u6',
    summary: 'Two number systems, counters with sound changes, avoided numbers, and the irregular days of the month.',
    body: `### Two number systems
- **Sino-Japanese** (いち、に、さん…): used for almost all counting, money, time and math.
- **Native** (ひとつ、ふたつ、みっつ… up to とお, ten): counts general objects without a special counter, and survives in words like 一人 ひとり, 二人 ふたり, 二十歳 はたち (twenty years old).

Big numbers go in units of 10,000 (万 まん), not 1,000: 1,000,000 = 百万. Next unit 億 (100 million).

### Avoided numbers
4 し sounds like 死 (death) and 9 く like 苦 (suffering), so よん and きゅう are often preferred, and some hospitals skip room 4. 7 has しち and なな; なな is clearer.

### Counters
Things are counted with a counter chosen by shape or type:
- 〜枚 まい: flat things (paper, shirts, tickets)
- 〜本 ほん: long thin things (pens, bottles, trains)
- 〜匹 ひき: small animals; 〜頭 とう large animals
- 〜台 だい: machines and vehicles
- 〜冊 さつ: books; 〜人 にん people; 〜個 こ small objects; 〜回 かい times

### Sound changes when numbers meet counters
1, 6, 8, 10 often double the next consonant, and 3 often voices it:
- 一本 いっぽん, 二本 にほん, 三本 さんぼん, 六本 ろっぽん, 八本 はっぽん, 十本 じゅっぽん
These follow the same rules you'll see in compound words (gemination and rendaku), so they're less random than they look. For 10, じゅっぽん is now the most common pronunciation, while じっぽん is the traditional standard; both are correct. Zero is ゼロ in everyday speech and れい in formal or written contexts.

### Dates
Days of the month 1–10 use old native numbers: 一日 **ついたち**, 二日 ふつか, 三日 みっか, 四日 よっか, 五日 いつか, 六日 むいか, 七日 なのか, 八日 ようか, 九日 ここのか, 十日 とおか, plus 二十日 **はつか**. From 11 on it's regular (十一日 じゅういちにち), except 14 じゅうよっか and 24 にじゅうよっか.

Months are just number + 月: 一月 いちがつ (January). Note 四月 しがつ, 七月 しちがつ, 九月 くがつ.

### Time
〜時 じ (o'clock: 四時 よじ, 九時 くじ), 〜分 ふん/ぷん (minutes: 一分 いっぷん, 三分 さんぷん), 半 はん (half past).`,
    check: [
      ['How do you read 二十日 (the 20th of the month)?', ['にじゅうにち', 'はつか', 'にじゅっか', 'ふつか'], 1, 'An old native reading: はつか.'],
      ['Three pens: ペンが＿＿あります', ['さんほん', 'さんぼん', 'さんぽん', 'みっつほん'], 1, '3 + 本 voices to さんぼん.'],
    ],
  },
  {
    id: 'question-words', title: 'Question words and their families', unit: 'n5-u8',
    summary: 'Add か, も or でも to a question word and you get some-, no- and any- words.',
    body: `Japanese builds "someone, nobody, anyone" from question words plus a particle.

### The question words
何 なに/なん (what), 誰 だれ (who), どこ (where), いつ (when), どれ (which), どう (how), どうして/なぜ (why), いくら (how much), いくつ (how many).

なに vs なん: なん before t/d/n sounds and counters (何ですか, 何人), なに elsewhere (何を).

### + か = some-
何か (something), 誰か (someone), どこか (somewhere), いつか (someday).

### + も + negative = no-
何も食べない (eat nothing), 誰もいない (nobody is here), どこにも行かない (go nowhere). With positive verbs, も gives "every/all": いつも (always), どこも (everywhere).

### + でも = any-
何でもいい (anything is fine), 誰でもできる (anyone can do it), いつでも (anytime).

### Inside sentences
A question can be embedded with か: 何時に始まるか知っていますか "Do you know what time it starts?"`,
    check: [
      ['"Nobody came." ＿＿来ませんでした', ['誰か', '誰も', '誰でも', '誰が'], 1, 'Question word + も + negative = nobody.'],
      ['"Anything is fine."', ['何かいい', '何もいい', '何でもいい', '何がいい'], 2, 'でも = any-.'],
    ],
  },
];
