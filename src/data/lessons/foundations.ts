import type { Lesson } from './types';

export const FOUNDATIONS: Lesson[] = [
  {
    id: 'how-japanese-works', title: 'How Japanese works', unit: 'kana-h1',
    summary: 'Three scripts, verb-final sentences, particles and politeness: the big picture before you start.',
    body: `Japanese looks intimidating because of its writing, but its grammar is remarkably regular. Here is the map of what you are about to learn.

### Three scripts, one sentence
A normal sentence mixes three scripts, each with a job:
- **Hiragana** (ひらがな): grammar endings, particles, and native words without common kanji. 46 basic characters.
- **Katakana** (カタカナ): loanwords, foreign names, emphasis, sound effects. The same 46 sounds in angular shapes.
- **Kanji** (漢字): characters borrowed from Chinese that carry meaning: nouns, verb and adjective stems.

In {私|わたし}はコーヒーを{飲|の}みます "I drink coffee", 私 and 飲 are kanji, コーヒー is katakana, and は, を, みます are hiragana. Kanji show *what*, hiragana show *how it fits*. Mixing scripts also replaces spaces: you can see where words begin.

### Sounds are simple
Japanese has five vowels (a i u e o) and builds everything from small units called **mora** (roughly "beats"). Each kana is one beat. There is no stress accent like English; instead words have a gentle **pitch** pattern.

### The verb comes last
The basic order is Subject–Object–Verb: 私は りんごを 食べます = "I apple eat". Because **particles** (small words like は, を, に) mark each word's role, the order before the verb is flexible. Particles are the skeleton of Japanese grammar; learn them well.

### What Japanese leaves out
- No articles (a/the) and usually no plurals: 本 is "book" or "books".
- Subjects are dropped when obvious: 食べました "(I/he/we) ate".
- No grammatical gender, no person agreement: 食べます works for everyone.

### Politeness is built into verbs
Every sentence has a speech level: plain (食べる) with friends, polite (食べます) with most people, and honorific/humble keigo for customers and superiors. You'll start with polite forms because they are safe everywhere.

### How this course teaches
You'll learn kana first (about two weeks), then climb JLPT N5 → N1. Each unit introduces kanji, vocabulary and grammar, which you recall rather than re-read, and the review system brings each item back right before you'd forget it. Short daily sessions beat long weekly ones.`,
    check: [
      ['Which script is mainly used for loanwords like コーヒー?', ['Hiragana', 'Katakana', 'Kanji', 'Romaji'], 1, 'Katakana marks foreign words, names and emphasis.'],
      ['Where does the verb normally go in a Japanese sentence?', ['First', 'After the subject', 'At the end', 'Anywhere'], 2, 'Japanese is verb-final (SOV); particles mark the other roles.'],
    ],
  },
  {
    id: 'sounds', title: 'The sounds of Japanese', unit: 'kana-h1',
    summary: 'Five vowels, mora timing, long vowels, small っ, ん, and pitch accent.',
    body: `Getting the sounds right early saves years of fixing them later.

### Five pure vowels
あ a (as in "father"), い i ("machine"), う u (lips relaxed, not rounded), え e ("met"), お o ("old" but short). They never glide: え is not "ay".

### Mora: the beat of Japanese
Japanese is timed by **mora**, not syllables. Each kana is one beat, and so are long vowels, ん and small っ:
- に・ほ・ん (3 beats) "Japan"
- と・う・きょ・う (4 beats) "Tokyo", not "To-kyo"
- き・っ・て (3 beats) "stamp"

Length changes meaning: おばさん (aunt) vs おばあさん (grandmother); きて (come) vs きって (stamp). Clap the beats when you practice.

### Long vowels and their spelling
In hiragana a long vowel is written by adding a vowel: おかあさん, おにいさん. Two spelling quirks come from history:
- Long **o** is usually written おう: とうきょう (tōkyō), not とおきょお.
- Long **e** is usually えい: せんせい is pronounced "sensē".
- Exceptions to learn as you meet them: some native words write long o with **おお** (おおきい 大きい, とおい 遠い, おおい 多い, とおる 通る, とお 十, こおり 氷) because they once had an h-sound in the middle (おほきい). A few words write long e with ええ (ええ "yes", おねえさん). When in doubt, おう and えい are the common spellings.

In katakana, long vowels use a bar: コーヒー.

### Small っ: a held pause
A small っ doubles the next consonant: a tiny silent beat. がっこう = "gak-kō". It never appears before vowels or ん.

### ん changes with its neighbors
ん is a full beat. Before m/b/p it sounds like m (さんぽ "sampo"), before k/g like "ng" (ぎんこう), at the end of a word it is nasal.

### Quiet vowels
い and う often become whispered between voiceless consonants: です sounds like "dess", すき like "ski".

### The R sound
ら行 is a single flap of the tongue, between English l, r and d. Don't roll it and don't make an English r.

### Pitch accent
Instead of stress, Japanese words have a high-low pitch pattern. はし with high-low is "chopsticks" (箸), with low-high "bridge" (橋). Pitch varies by region and you'll be understood without it, but it makes you sound natural. Word cards in this app show the Tokyo pitch pattern.`,
    check: [
      ['How many beats (mora) is きって (stamp)?', ['2', '3', '4', '1'], 1, 'き・っ・て: small っ is a full beat.'],
      ['How is せんせい (teacher) actually pronounced?', ['sen-sei with "ay"', 'sensē with a long e', 'sen-se-i, three vowels', 'sense'], 1, 'えい is the spelling of a long e sound.'],
    ],
  },
  {
    id: 'kana-history', title: 'Where kana came from', unit: 'kana-h3',
    summary: 'Kana grew out of Chinese characters used for sound. That history explains several spelling quirks.',
    body: `Japan had no writing until Chinese characters arrived around the 5th century. The Japanese language was nothing like Chinese, so scribes faced a puzzle: how to write Japanese words and endings with a script built for another language?

### Man'yōgana: kanji used for sound
The first solution was to borrow kanji purely for their sound, ignoring meaning. The 8th-century poetry anthology Man'yōshū is written this way, so these sound-characters are called **man'yōgana**. Writing a single word took several complex characters.

### Hiragana: kanji written in cursive
Over time, scribes wrote these sound-kanji faster and faster in flowing brush cursive until they became new shapes: 安 → あ, 以 → い, 加 → か, 奈 → な. This was **hiragana** ("plain/smooth kana"). In the Heian period (794–1185) it was associated with women's writing: *The Tale of Genji*, often called the world's first novel, was written mostly in hiragana by Murasaki Shikibu.

### Katakana: fragments of kanji
Buddhist monks reading Chinese texts needed quick notes in the margins to show Japanese pronunciation and grammar. They wrote just **one piece** of a kanji: 阿 → ア (the left part), 加 → カ, 多 → タ. That is why katakana are angular: they are fragments, not cursive.

Every kana card in this app shows the kanji it came from. Seeing 末 inside ま or 毛 inside も is a free mnemonic.

### Spelling fossils: は, へ, を
Sounds change faster than spelling. The particles は, へ, を are pronounced wa, e, o, but written with the kana that once matched their old pronunciation (ha, he, wo). When spelling was reformed in 1946, these three particles were deliberately kept in the old style. Everywhere else, spelling follows modern pronunciation.

### Retired kana
Two kana, ゐ (wi) and ゑ (we), fell out of use after their sounds merged into い and え. You may still see them in old texts or brand names (ヱビスビール, Yebisu beer).

### The order of the kana table
The あいうえお order comes from Sanskrit phonetics, studied by Buddhist scholars: vowels first, then consonants grouped by where they are made in the mouth (k at the back, then s, t, n, h, m...). Dictionaries are ordered this way, so the table is worth memorizing.`,
    check: [
      ['Why are katakana angular?', ['They were carved in wood', 'They are fragments of kanji', 'They were designed in the 20th century', 'They come from Korean'], 1, 'Monks wrote one piece of a kanji as a shorthand.'],
      ['Why is the topic particle written は but read わ?', ['A typo that stuck', 'It preserves an old pronunciation', 'To distinguish it from わ meaning "ring"', 'It is a Chinese loan'], 1, 'The 1946 reform kept the historical spelling of は, へ, を.'],
    ],
  },
  {
    id: 'voicing', title: 'Voicing marks and combined sounds', unit: 'kana-h5',
    summary: 'Dakuten, handakuten, why h turns into p, the two ji and zu, and small ゃゅょ.',
    body: `Rather than inventing new letters, Japanese adds small marks to existing kana.

### Dakuten ゛: voicing
Two dots voice the consonant: か ka → が ga, さ sa → ざ za, た ta → だ da, は ha → ば ba. "Voiced" means your vocal cords buzz: put a finger on your throat and say "k" then "g".

### Handakuten ゜: h → p
A small circle turns the は-row into p: ぱ ぴ ぷ ぺ ぽ. Why does h pair with both b and p? Because Japanese "h" used to be **p**. Over centuries p softened to f, then to h. The voiced partner b stayed, so は and ば look like strangers but are historical siblings. You still see the old p in compounds: 一本 いっぽん (ippon), not いっほん.

### じ/ぢ and ず/づ
ぢ and づ are pronounced exactly like じ and ず today. The rule for spelling:
- Use **じ / ず** normally.
- Use **ぢ / づ** only when a word is built from ち/つ: 鼻血 はなぢ (鼻 + 血 ち), 三日月 みかづき (月 つき), and repeated sounds like つづく, ちぢむ.
- A few compounds no longer felt as compounds are written with じ/ず instead: 稲妻 いなずま, 世界中 せかいじゅう, and for some words both spellings are officially allowed (いなづま also appears). When unsure, じ/ず is the safe modern choice.

That's the second time history shapes spelling: the kana remembers the original sound.

### Small ゃ ゅ ょ: combined sounds (yōon)
A small や/ゆ/よ after an い-row kana makes one beat: き + ゃ = きゃ (kya, one mora), し + ょ = しょ (sho). Compare full-size きや (ki-ya, two beats). Size matters: びょういん (hospital) vs びよういん (beauty salon).

### Small っ again
Small っ is not a sound but a pause that doubles the following consonant. In romaji it is written by doubling: きっぷ kippu.`,
    check: [
      ['Why does the は-row take the p-sound circle?', ['Random choice', 'Japanese h used to be pronounced p', 'Because p looks like h', 'To match English'], 1, 'Old Japanese p → f → h; compounds still show the p (いっぽん).'],
      ['Which spelling is correct for "nosebleed" (鼻 + 血)?', ['はなじ', 'はなぢ', 'はなち', 'はなし'], 1, 'It comes from 血 ち, so the voiced form is written ぢ.'],
    ],
  },
  {
    id: 'katakana-loanwords', title: 'Katakana and loanwords', unit: 'kana-k1',
    summary: 'How foreign words are reshaped into Japanese sounds, shortened, and sometimes invented.',
    body: `Around 10% of everyday Japanese vocabulary is **gairaigo** (外来語, "words that came from outside"), written in katakana. Learning the conversion rules lets you read thousands of words almost for free.

### Who lent the words
- **Portuguese** (16th century): パン bread (pão), タバコ tobacco, カルタ cards.
- **Dutch** (17th–19th century, the only Western traders allowed): ビール beer, コーヒー coffee, ガラス glass.
- **German**: medicine and mountaineering (カルテ medical chart, アルバイト part-time job, from Arbeit).
- **English**: the vast majority since 1945.

### Sound conversion rules
Japanese syllables end in a vowel (or ん), so extra vowels are added:
- strike → ストライク (su-to-ra-i-ku)
- Usually **u** is added, but **o** after t and d: test → テスト, bed → ベッド.
- **l and r** both become ラ行: light/right → ライト.
- **th** becomes s or z: three → スリー; **v** usually b: violin → バイオリン (ヴ exists but is rare).
- Short vowels after a stressed syllable often bring a small ッ: cup → カップ, bag → バッグ.
- Long vowels use ー: computer → コンピューター.

Read katakana aloud and listen for the English hiding inside.

### Japan shortens everything
Long loans get clipped, often to four beats: パーソナルコンピューター → パソコン, スマートフォン → スマホ, エアコンディショナー → エアコン, コンビニエンスストア → コンビニ.

### Wasei-eigo: made-in-Japan English
Some "English" words were coined in Japan and mean nothing (or something else) to English speakers: サラリーマン (salaried office worker), マンション (apartment, not mansion), ノートパソコン (laptop), ペーパードライバー (someone licensed who never drives). The dictionary in this app flags these.

### ヴ and other new combinations
Katakana added combinations for foreign sounds: ティ (ti), ファ (fa), ウィ (wi), and ヴ for "v". Usage varies: violin is written バイオリン far more often than ヴァイオリン, and most Japanese speakers pronounce ヴ as b. Many words have both spellings (コンピューター / コンピュータ): newer government and newspaper style tends to keep the final ー.

### Not only loanwords
Katakana also writes foreign names, animal and plant names in science, onomatopoeia in manga (ドキドキ), and emphasis, like italics in English.`,
    check: [
      ['What does マンション mean in Japanese?', ['A mansion', 'An apartment (condo)', 'A man', 'A hotel'], 1, 'Wasei-eigo: Japanese uses it for an apartment building.'],
      ['How is "test" written in katakana?', ['テストゥ', 'テスト', 'テスツ', 'テース'], 1, 'After t/d the added vowel is usually o: テスト.'],
    ],
  },
  {
    id: 'kanji-intro', title: 'How kanji work', unit: 'n5-u1',
    summary: 'Where kanji come from, the four ways they are built, why they have several readings, and stroke order.',
    body: `Kanji (漢字, "Han characters") came from China with Buddhism and Chinese learning between the 5th and 9th centuries. Japanese adopted the characters for their meanings, then attached both Chinese and native Japanese pronunciations to them. Today about 2,136 are on the official **jōyō** (常用, "everyday use") list; N1 covers nearly all of them.

### Four ways kanji are built
- **Pictographs** (象形): simplified pictures. 山 mountain, 川 river, 日 sun, 木 tree, 人 person.
- **Indicators** (指事): abstract ideas shown with marks. 上 above, 下 below, 本 (a line marking the root of a tree → "origin, book").
- **Compound ideographs** (会意): meanings combined. 休 rest = 亻 person + 木 tree (someone leaning on a tree); 明 bright = 日 sun + 月 moon; 森 forest = three trees.
- **Semantic–phonetic compounds** (形声): one part hints at meaning, another gives the **sound**. 晴 (clear sky, せい) = 日 sun + 青 (せい). About 80% of kanji are built this way.

The last type is a superpower: 青 せい also appears in 清 (pure), 精 (spirit), 静 (quiet), 請 (request), all read せい. The kanji cards in this app show the meaning part, the sound part, and the "sound family" so you can guess readings of kanji you've never seen.

### Radicals
The meaning part is often a **radical** (部首), which also orders kanji dictionaries: 氵 (water) in 海 sea, 泳 swim, 酒 sake; 言 (speech) in 話 talk, 語 language, 読 read. Learn the 50 most common radicals and new kanji stop looking random.

### Why so many readings?
- **On'yomi** (音読み): the Chinese pronunciation, adapted to Japanese sounds. Used mostly in compound words: 学生 がくせい.
- **Kun'yomi** (訓読み): a native Japanese word attached to the kanji because the meanings matched. Used mostly alone or with kana endings: 生きる いきる.

Many kanji have several on'yomi because they were borrowed more than once from different Chinese dialects and eras: **go-on** (5th–6th c., used in Buddhist terms), **kan-on** (7th–9th c., the standard), **tō-on** (later, rare). 生 has しょう (go-on, as in 一生) and せい (kan-on, as in 学生). Several kun'yomi happen because one kanji covered several native words: 生 also writes いきる (live), うまれる (be born), なま (raw).

Don't memorize readings in isolation. Learn words; the readings come with them. Each word card shows which reading each kanji uses.

### Okurigana
Kana that follow a kanji in verbs and adjectives (食**べる**, 高**い**) are **okurigana**: they spell the ending that changes, while the kanji keeps the stem.

### Stroke order basics
Top to bottom, left to right, horizontal before vertical when they cross, center before sides, enclosures before contents (but close the bottom last). Correct stroke order makes handwriting legible and helps you recognize kanji written fast. The Writing section checks every stroke.`,
    check: [
      ['休 (rest) = 亻 (person) + 木 (tree). What type of kanji is this?', ['Pictograph', 'Indicator', 'Compound ideograph', 'Semantic–phonetic'], 2, 'Two meanings combined into a new idea.'],
      ['Why does 生 have both しょう and せい as on\'yomi?', ['Typo', 'It was borrowed from Chinese in different eras', 'One is kun\'yomi', 'Regional dialects in Japan'], 1, 'Go-on (しょう) and kan-on (せい) came from different periods.'],
    ],
  },
];
