# 日本語 Path: zero to N1

A self-contained Japanese-learning app that takes you from your first hiragana to JLPT N1. It covers **reading, writing, typing, and speaking**, and is built around learning-science techniques so your study time buys as much long-term retention as possible.

It runs entirely on your machine: no accounts, no API keys, no network calls. All study data (including stroke order) is bundled, and after the first load it works offline and can be installed as an app.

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
| **Time-budgeted planning** | You set minutes per day. The app measures how long your reviews and new items actually take, then plans reviews plus only as many new items as that budget can **sustain** long-term, since every new item creates weeks of future reviews. |
| **Backlog triage** | If you fall behind, new items pause, and the reviews you're most likely to still remember go first: a quick success keeps them alive, while badly decayed cards cost a full relearn either way. |
| **Retrieval practice** | New items aren't flashcard-flipped. You see each one once, then must *recall* it twice at growing gaps: recognition first, then production (type the Japanese from English, or pick the kanji from its meaning). Mistakes send it back a step. |
| **Working-memory limit** | At most 4 new items are in progress at once. |
| **Delayed recall** | Each learning session ends with one more recall of everything you just learned. |
| **Pretesting** | "I already know this" jumps to a single hard check, so items you already know cost seconds, not minutes. |
| **Progressive difficulty** | Harder card types unlock as memories stabilize: listening (audio → meaning) after ~1 week, English → Japanese production after ~3 weeks, and handwriting from memory for kanji and kana. |
| **Interleaving & sibling burying** | Card types are mixed within a session, and only one card per item is shown per day so one card doesn't give away its sibling. |
| **Speed-aware grading** | Typed and handwritten answers suggest a grade from correctness and response time; press Enter to accept it. |
| **Leech handling** | Cards you keep forgetting are flagged, and you're prompted to write a mnemonic, the most effective fix. Leech practice is one click from the home page. |
| **Feedback loop** | The home page shows measured retention vs. target, a 14-day review forecast, your sustainable pace, and an estimated time to finish each level. |

## What's inside

| Area | What it does |
|---|---|
| **Path** | 257 units: kana foundations, then N5 → N1. Each unit teaches kanji, vocabulary, and grammar, with grammar spread through the vocabulary. Units end in a **checkpoint** (80% to pass); levels end in a **milestone exam** (75%). Exams double as placement tests. |
| **Content** | 2,211 JLPT kanji (with their component parts), about 8,000 JLPT words, 171 grammar points, all kana. |
| **Reading** | Graded passages (N5–N3) with furigana toggle, read-aloud, key vocabulary, and comprehension questions. |
| **Writing** | Stroke-order animation, tracing, and writing from memory, with every stroke checked for shape, position, and direction. |
| **Typing** | Timed drills: kana speed, word readings, dictation, full sentences with your OS Japanese keyboard. |
| **Speaking** | Shadowing with text-to-speech (normal and slow) and pronunciation scoring. |
| **Dictionary** | Search kanji, words, and grammar by English, romaji, kana, or kanji. |

Progress is stored in your browser (IndexedDB). Use **Settings → Export backup** to move it between devices.

### Browser notes
- Text-to-speech uses your OS's Japanese voice (install one if none is listed in Settings).
- Speech recognition (speaking drills) uses the browser's built-in engine: Chrome and Edge (which send audio to their cloud service), or Safari 17+. Everything else is fully local.

## Project layout

```
scripts/build-data.mjs  regenerates public/data from the open datasets (npm run data)
public/data/            kanji, vocabulary, units, stroke-order data (generated, committed)
src/data/               grammar points, kana tables, reading passages
src/lib/srs.ts          FSRS scheduling, card types
src/lib/planner.ts      daily plan, time budget, review prioritization, forecasts
src/components/Learn.tsx       learning loop for new items
src/components/ReviewCard.tsx  review card types (typed, listening, production, handwriting)
src/pages/              one file per screen
```

## Data credits
- Kanji: [KANJIDIC](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) (EDRDG, CC BY-SA 4.0) via [kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT)
- Vocabulary: Jonathan Waller's JLPT lists (CC BY) via [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (MIT)
- Stroke order: [KanjiVG](https://kanjivg.tagaini.net) by Ulrich Apel (CC BY-SA 3.0)
