# 日本語 Path: zero to N1

A self-contained Japanese-learning app that takes you from your first hiragana to JLPT N1. It covers **reading, writing, typing, and speaking**, and is built around learning-science techniques so your study time buys as much long-term retention as possible.

It runs entirely on your machine: no accounts, no API keys, no network calls. All study data (dictionary, example sentences, pitch accent, stroke order) is bundled, and after the first load it works offline and can be installed as an app.

## Quick start

Requires Node.js 20+.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. For an optimized build with offline support:

```bash
npm start
```

That builds the app and serves it at http://localhost:4173. The `dist/` folder is a static site you can host anywhere.

## How it optimizes your study time

The **Today** button is the main way to study. It builds one session that fits your daily time budget:

| Technique | How the app uses it |
|---|---|
| **Spaced repetition (FSRS)** | Every item is scheduled with FSRS, the memory model modern Anki uses. It predicts when you're about to forget and schedules the review just before. You choose the target retention (default 90%). |
| **Personal memory model** | Every review is logged. After 400+ reviews, **Settings → Personalise memory model** fits the 21 FSRS parameters to *your* history with the official FSRS optimizer (compiled to WebAssembly, runs on your device), as Anki's "Optimize" button does. |
| **Load balancing & easy days** | Instead of a random day within each review's allowed range, reviews go to the least busy day, so the workload stays even. Weekdays can be set to Reduced or Minimum: reviews are steered away from them and that day's budget shrinks. |
| **Vacation mode & streak freezes** | Vacation mode pauses your streak and new items. On your return, the overdue pile is spread over several days, hardest first. Every 7-day streak earns a streak freeze (hold up to 2), and one covers a missed day automatically. |
| **Time-budgeted planning** | You set minutes per day. The app measures how long your reviews and new items actually take, then plans reviews plus only as many new items as that budget can **sustain** long-term, since every new item creates weeks of future reviews. |
| **Backlog triage** | If you fall behind, new items pause, and the reviews you're most likely to still remember go first: a quick success keeps them alive, while badly decayed cards cost a full relearn either way. |
| **Retrieval practice** | New items aren't flashcard-flipped. You see each one once, then must *recall* it twice at growing gaps: recognition first, then production (type the Japanese from English, or pick the kanji from its meaning). Mistakes send it back a step. |
| **Working-memory limit** | At most 4 new items are in progress at once. |
| **Delayed recall** | Each learning session ends with one more recall of everything you just learned. |
| **Pretesting** | "I already know this" jumps to a single hard check, so items you already know cost seconds, not minutes. |
| **Progressive difficulty** | Harder card types unlock as memories stabilize: listening (audio → meaning) after ~1 week, English → Japanese production after ~3 weeks, and handwriting from memory for kanji and kana. |
| **Interleaving & sibling burying** | Card types are mixed within a session, and only one card per item is shown per day so one card doesn't give away its sibling. |
| **Speed-aware grading** | Typed and handwritten answers suggest a grade from correctness and response time; press Enter to accept it. |
| **Answer, don't just flip** | Grammar reviews are answered too: kana answers are typed, others picked from options that are usually other forms of the same word (新しい vs 新しく / 新しかった / 新しくて). |
| **Mistakes explained** | A wrong typed answer says *why*: a missed long vowel or small っ, wrong voicing (with a rendaku note), another reading of the same kanji, a homophone's reading, a look-alike kanji's reading, a look-alike kana (シ/ツ, ぬ/め, with how to tell them apart), or another verb form. The item's full details open automatically. |
| **Leech handling** | Cards you keep forgetting are flagged, and you're prompted to write a mnemonic, the most effective fix. Leech practice is one click from the home page. |
| **Feedback loop** | The home page shows measured retention vs. target, a 14-day review forecast, your sustainable pace, and an estimated time to finish each level. |

## What's inside

| Area | What it does |
|---|---|
| **Path** | 257 units: kana foundations, then N5 → N1. Each unit teaches kanji, vocabulary (most frequent words first) and grammar. Units end in a **checkpoint** (80% to pass); levels end in a **milestone exam** (75%). Exams double as placement tests. |
| **Guide** | 39 lessons (~9,000 words) on how Japanese works and *why*: the writing system and where kana came from, sounds and pitch accent, particles, verb groups, the て-form's sound changes, rendaku and other compound sound changes, kanji construction and readings, giving/receiving, conditionals, passive/causative, keigo, casual speech, onomatopoeia, word origins (wago/kango/gairaigo), written style, news Japanese, idioms, classical remnants, homophone kanji, and the road from N1 to fluency. Each lesson opens the unit where it's first needed and ends with a short check. |
| **Grammar** | 398 points (N5 69 · N4 76 · N3 85 · N2 83 · N1 85). Each has formation, a note on nuance and why it works the way it does, two examples, and links to related and contrasting points. |
| **Vocabulary** | ~8,000 JLPT words with full JMdict senses and parts of speech, Tatoeba example sentences for ~7,100 of them, Tokyo pitch accent, and an automatic **"why it's written this way"** breakdown: which reading each kanji uses (on/kun), rendaku, small-っ gemination, whole-word readings (jukujikun), okurigana, loanword origins and wasei-eigo, transitive/intransitive partners, homophones, and related words through each kanji. |
| **Kanji** | 2,211 JLPT kanji with components from KanjiVG: the meaning part, the **sound part** and its sound family (e.g. 青 → 晴 清 静 精 請, all せい), kanji that use it as a part, look-alikes to avoid, and its readings grouped with the words that use them. |
| **Kana** | Every kana with stroke order, a mnemonic, and the kanji it descended from (あ ← 安, カ ← 加). |
| **Conjugation** | An engine driven by JMdict's verb classes covers all forms (ます, て, ない, potential, passive, causative, causative-passive, conditionals…), with rules explained. Conjugation tables on every verb and adjective, a drill page, and conjugation cards in your reviews. |
| **Practice** | Endless extra practice generated from what you've studied (optionally stretching into upcoming units), in 22 formats: sentence meaning, listening, dictation, kanji readings in context, missing word, particles, sentence building, match pairs, true/false, same-sound kanji, look-alike kanji (未/末, 待/持, and words with one kanji swapped), opposites, transitive/intransitive pairs, conjugation with trap answers, typed conjugation, guessing readings from sound parts, kanji, vocabulary, grammar, numbers & counters (prices, dates, times, counters with all their sound changes), number listening, and pitch accent by ear (花が vs 鼻が). Modes: **Daily mix** (3 hearts, combo multiplier), **Speed round** (60 s), **Weak spots** (your practice misses plus fragile review cards), focused sets for sentences, grammar, kanji, listening and numbers, and a custom mix. Practice doesn't touch the review schedule; misses feed Weak spots until you get them right. |
| **Reading** | 10 graded passages from N5 to N1 (diary, email, essays, a news-style article, an editorial, a literary essay) with read-aloud, vocabulary and comprehension questions, or **paste any Japanese text**. A real morphological analyzer (MeCab's IPADIC dictionary, via Lindera in WebAssembly) splits the text, and the full **JMdict (~217,000 entries)** explains every word, not just the JLPT lists. Tap any word for its reading, meaning and the form it's in: 辞めさせられた → causative + passive + past of 辞める, 書けます → potential of 書く, 3冊 → さんさつ, 田中 → surname. **Smart furigana** show readings only on words you don't know well yet, everywhere in the app. Each text shows the **% of its words you already know**, and its new words can be added to reviews before you read. Any word outside the study lists can be added too; it is then reviewed **with the sentence you found it in** (sentence mining). |
| **Mock JLPT** | Timed tests for N5–N1 laid out like the real exam: 漢字読み (kanji reading in context, with long-vowel/っ/voicing traps), 表記 (orthography, with look-alike and same-sound kanji), 文脈規定 (word in context), grammar, reading (passages and sentences), and listening. Scored on the official scale with the real pass marks (N1 100, N2 90, N3 95, N4 90, N5 80 out of 180) and section minimums, with a review of every mistake. |
| **Writing** | Stroke-order animation, tracing and writing from memory, with every stroke checked for shape, position and direction. Handwriting cards are added to reviews automatically. |
| **Typing** | Timed drills: kana speed, word readings, dictation, full sentences with your OS Japanese keyboard. |
| **Feed** | Read-or-listen stream of 26,000 real sentences (Tatoeba), ranked by how many of their words you know: all known (fluency), one new word (recommended) or two. Tap any word; add new ones to reviews with their sentence. |
| **Conversation** | 12 model dialogues from N5 to N1 with notes on the social side (refusing politely, humble vs honorific, business register). Listen and read, then role-play either part by speaking or typing. |
| **Composition** | 10 writing tasks from a self-introduction to a formal essay (です・ます and だ・である), with automatic checks and model answers. |
| **Fluency** | Speed reading (characters per minute with a comprehension check) and the 4/3/2 talk with recording. |
| **Speaking** | Shadowing real Tatoeba sentences and grammar examples with text-to-speech (normal and slow) and pronunciation scoring. |
| **Dictionary** | Search kanji, words and grammar by English, romaji, kana or kanji; every connection in a card links back here. Beyond the study lists, the full JMdict is searched too, and any entry can be added to reviews. |

### Spellings, readings and variants
Where Japanese has an older and a modern form, the common one is taught and the other is mentioned:
- Words JMdict marks as usually written in kana are shown in kana (ある, ください, いろいろ), with the kanji spelling noted. Nonstandard spellings in the JLPT source lists are replaced by the standard one (卒直 → 率直), and other valid spellings are listed. Duplicate list items for the same word are merged.
- Other valid readings are shown and accepted in typed answers (日本 にほん/にっぽん, 昨日 きのう/さくじつ).
- Numbers accept both forms where both are in use (10分 じゅっぷん/じっぷん, 7 なな/しち, 7時 しちじ/ななじ, 20歳 はたち), with notes on which is standard.
- Conjugation and grammar notes cover spoken vs written variants (ら抜き 見れる, しろ/せよ, ている/てる, ません/ないです, ありうる/ありえる).

### Card types in reviews
Each item starts with a recognition card, and harder cards unlock as the memory stabilizes: listening (~1 week), production from English (~3 weeks), conjugation for verbs and adjectives (~2 weeks), the word in a real sentence (~1 month), and handwriting for kanji and kana. Grammar cards rotate through different example sentences.

Progress is stored in your browser (IndexedDB). Use **Settings → Export backup** to move it between devices.

### Download size
The core app and study data are small. The reader's analyzer (17.7 MB of WebAssembly) and the full dictionary (24.7 MB, 8.3 MB compressed) load only the first time you open Reading or search the full dictionary, then stay cached for offline use. If they can't load (e.g. on a very low-memory device), the reader falls back to its built-in word-list tokenizer.

### Browser notes
- Text-to-speech uses your OS's Japanese voice (install one if none is listed in Settings).
- Speech recognition (speaking drills) uses the browser's built-in engine: Chrome and Edge (which send audio to their cloud service), or Safari 17+. Everything else is fully local.

## How it compares with college courses and language-learning research

A college Japanese sequence (Genki → Quartet/Tobira, or Jorden's *Japanese: The Spoken Language*) gives roughly 150 contact hours a year plus homework, built around **model dialogues** practised until they can be performed, explicit grammar, weekly **kanji and vocabulary quizzes**, **compositions** (作文), role-plays and oral exams, and from the intermediate level on, content-based reading and discussion. The U.S. Foreign Service Institute puts Japanese in its hardest category: about **2,200 class hours** to professional proficiency, and estimates for N1 without a kanji background are often given as 3,000–4,800 hours. Time spent has to count.

| Principle | Where it comes from | How the app applies it |
|---|---|---|
| **Four strands**: balance meaning-focused input, meaning-focused output, language-focused study and fluency practice | Paul Nation | The daily plan splits your time across the four (Settings → Balance), adjusted by level: beginners study more, advanced learners read more. Active time per strand is tracked and shown on the home page |
| **Spaced retrieval practice**, the highest-utility study techniques | Dunlosky et al. (2013) | FSRS scheduling, typed/produced answers, personal memory model |
| **Comprehensible input** at 95–98% known words | Hu & Nation; extensive reading (多読) | Read & listen **feed** of 26,000 real sentences ranked by how many of their words you know (one new word at a time); graded passages with coverage %; paste-any-text reader |
| **Model conversations** practised until performed; culture as part of the language | Genki 会話, Jorden & Noda ("performed culture") | 12 dialogues N5→N1 (self-introduction, convenience store, inviting, doctor, job interview, phone call, reporting a mistake at work, a business negotiation, a seminar debate) with **role-play**: the app plays the other person, you say or type your lines from English cues |
| **Pushed output**: producing language exposes gaps | Swain's output hypothesis; task-based teaching | Role-play, production cards, **compositions** with automatic checks (style consistency, likely typos, kanji you know but didn't use, target grammar) and model answers |
| **Fluency development** with known material under time pressure | Nation's 4/3/2; speed reading | **Speed reading** of fully known text (characters/minute plus a comprehension check) and the **4/3/2 talk** (same talk three times, faster, recorded) |
| **Shadowing** for bottom-up listening and pronunciation | Kadota | Shadowing page with pronunciation scoring |
| **Pitch-accent perception training** beats mere exposure | Shport; HVPT research | Pitch drill: hear 花が or 鼻が and pick which, with the pattern shown |
| Integrated skills: speak a topic, then write it | College courses | 4/3/2 topics are the composition topics |

What a classroom still adds: a teacher who corrects meaning, not just form, and real conversation partners. The app's checks catch form; for open speaking and writing, a tutor or language exchange is the best complement.

## Ideas taken from other apps

Before this round of changes we looked at what the best-regarded Japanese and SRS tools do better, and adopted the ideas that fit an offline app:

| From | Idea | Here |
|---|---|---|
| Anki (FSRS 5/6, 23.10+) | Fit the scheduler to your own history; load balancing; easy days | Personal memory model, load balancing, easy days |
| WaniKani & its userscripts | Vacation mode; item info shown after a wrong answer; explaining *what* you confused it with | Vacation mode, mistakes explained, details on a miss |
| Bunpro | Grammar reviewed by producing the answer, not self-grading | Typed / choice grammar reviews |
| Satori Reader | Furigana only on words you don't know; tap any word | Smart furigana, tap-to-look-up |
| Yomitan / jpdb.io | Popup dictionary with deinflection; known-word coverage of a text; learn a text's new words first | Reader popup, coverage %, "add the new words" |
| Duolingo | Streak freezes that protect a habit after one missed day | Streak freezes |
| Skritter / Renshuu / MaruMori | Look-alike kanji drills; JLPT-style mock tests | Look-alike practice, Mock JLPT |

## Testing

```
npm test        # unit and data tests (vitest): about 2 minutes, most of it the year-long simulation
npm run e2e     # drives the built app in a real browser (needs Playwright with Chromium)
```

`npm test` checks the data and the logic, not just that the code runs:
- **Data**: every word, kanji and unit (ids, levels, kana-only readings, conjugation classes that match the word endings, reading breakdowns that add up, valid pitch positions, every one of the 23,701 stroke paths), the full dictionary and the sentence feed; known homophone traps (いつ, その, なる…) must match the right dictionary entry.
- **Curriculum**: grammar points, lessons, passages, dialogues and compositions; every hand-written furigana reading is compared with the morphological analyzer, with the analyzer's known misreadings listed explicitly; model compositions must fit their own length and grammar targets.
- **Questions**: every checkpoint, level exam, mock JLPT and all 22 practice formats, generated hundreds of times for learners at three stages: exactly one right answer, no duplicate options, kanji-reading traps never a valid reading.
- **Cards and scheduling**: every card type for every item, conjugation of every verb and adjective, wrong-answer explanations, a simulated learner over 120 days (measured retention stays near the target), load balancing, vacation, streak freezes, backups and data migrations.
- **A year of study**: 365 days through the real store and daily planner at 30 minutes a day (reviews, new items, checkpoints, exams, missed days): every card stays well-formed, the path keeps moving (N4 by about day 260), the review queue settles at what the time budget allows and measured retention stays near 90%.
- **Rendering**: every word, kanji, grammar point, lesson and review card is rendered to HTML and checked for leaked markup (`undefined`, raw furigana braces, unconverted markdown).
- **Path order**: within a level no word comes before the kanji it's written with; words that use a later level's kanji (写真 at N5) show furigana on their cards until those kanji are learned.
- **Reader**: inflection grouping, number readings, homograph choice, composition checks, and the example-sentence furigana check.
- **Cross-checks against independent sources**: every conjugated form of every N5–N4 verb and adjective is fed back to the morphological analyzer, which must recognize the same word; grammar examples and lesson Japanese must parse into real words; each kanji in a reading breakdown must use one of its KANJIDIC readings (with sound changes); kana romaji is checked with wanakana.

`npm run e2e` uses the app as a learner would: the first lesson and learning session, a checkpoint, every practice mode, the reader with the analyzer, the feed, role-play, composition feedback, speed reading and 4/3/2, a mock JLPT section, handwriting (tracing real stroke paths), reviews with wrong-answer explanations, backup and reset, offline use, load times, basic accessibility (every button, link and field has a name), keyboard-only answering, and the phone layout of every page and mid-session screen. It then renders every Guide lesson, the level exams and a spread of units, about 150 dictionary entries, every passage, dialogue, composition task and mock level, and every review-card type, failing on any page or console error.

## Project layout

```
scripts/build-data.mjs  regenerates public/data from the open datasets (npm run data runs all four build scripts)
public/data/            kanji, vocabulary, dictionary detail, units, stroke data (generated, committed)
src/data/grammar/       grammar points by level
src/data/lessons/       Guide lessons by level
src/data/               kana tables, reading passages
src/lib/conjugate.ts    conjugation engine
src/components/Insights.tsx    word & kanji explanations (breakdown, components, pitch, connections)
src/lib/srs.ts          FSRS scheduling, card types
src/lib/planner.ts      daily plan, time budget, review prioritization, forecasts
src/components/Learn.tsx       learning loop for new items
src/components/ReviewCard.tsx  review card types (typed, listening, production, handwriting, grammar choice)
src/lib/optimizer.ts    personal FSRS parameters from the review log (fsrs-browser, WebAssembly)
src/lib/morph.ts        turns analyzer output into learner-sized words (form labels, number readings, compounds) + JMdict lookup
src/workers/parser.worker.ts  Lindera/IPADIC analyzer and the full JMdict, off the main thread
src/lib/reader.ts       reader tokens, smart furigana, coverage; instant word-list tokenizer used while the parser loads
scripts/build-jmdict.mjs   builds public/data/jmdict.json (all of JMdict, compact)
scripts/build-feed.mjs     builds public/data/feed.json (example sentences with the words in each, for the feed)
scripts/build-furigana.mjs checks example-sentence furigana and precomputes readings for unannotated app text
tests/                     npm test (vitest) and tests/e2e/run.mjs (npm run e2e)
src/data/dialogues.ts      model conversations; src/data/compositions.ts  writing tasks with model answers
src/lib/composition.ts     composition checks; src/lib/activity.ts  active time per strand
src/lib/feedback.ts     explanations for wrong answers
src/lib/mock.ts         mock JLPT builder and scaled scoring
src/pages/              one file per screen
```

## Data credits
- Word list spellings: where the JLPT lists use an older or irregular spelling (落る, 楽む, 終る), the dictionary's standard one is shown (落ちる, 楽しむ, 終わる) and the list's is kept as an alternative; list annotations such as はい (かん) become usage notes
- Words: [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) and kanji readings: [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project), the property of the Electronic Dictionary Research and Development Group, used under the Group's [licence](https://www.edrdg.org/edrdg/licence.html) (CC BY-SA 4.0)
- Example sentences: [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR), credited per sentence in the app, linked to words by EDRDG's JMdict_e_examp. Their furigana is machine-made, so the build checks it word by word against the morphological analyzer: where the two disagree, the dictionary decides (手紙 てがみ, not てかみ; 行った いった, not おこなった), and a word it can't decide is shown without furigana rather than with a possibly wrong reading
- JLPT lists: Jonathan Waller (CC BY), via [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) and [kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT)
- Stroke order and kanji components: [KanjiVG](https://kanjivg.tagaini.net) by Ulrich Apel (CC BY-SA 3.0)
- Pitch accent: [Kanjium](https://github.com/mifunetoshiro/kanjium) (CC BY-SA 4.0); look-alike kanji: Lars Yencken's kanji confusion datasets (CC BY 3.0)
- Morphological analysis: [Lindera](https://github.com/lindera/lindera) (MIT) with the IPADIC dictionary (mecab-ipadic, © Nara Institute of Science and Technology and the Information-technology Promotion Agency, Japan; distributed under its own permissive licence, which requires this notice)
- Personal FSRS parameters: [fsrs-browser](https://github.com/open-spaced-repetition/fsrs-browser) (BSD-3-Clause), the fsrs-rs optimizer compiled to WebAssembly; scheduling by [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) (MIT)
- The dictionary and sentence files are read from the [@johnmorrisdotca/jisho](https://www.npmjs.com/package/@johnmorrisdotca/jisho) data package (MIT code; data under the licences above), used only as data at build time
