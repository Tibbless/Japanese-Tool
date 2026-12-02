# 日本語 Path: zero to N1

A Japanese-learning app that takes you from your first hiragana to JLPT N1. It covers **reading, writing, typing, and speaking**, with milestones, checkpoints, spaced-repetition review, and an AI **conversation partner**.

## Quick start

Requires Node.js 20+.

```bash
npm install
```

```bash
ANTHROPIC_API_KEY=sk-ant-your-key npm run dev
```

Open http://localhost:5173. Without an API key, everything except the AI features (conversation partner, generated readings, "Explain more", sentence checking) still works.

For a single production server on port 8787 (serves the built app and the API):

```bash
ANTHROPIC_API_KEY=sk-ant-your-key npm start
```

Get an API key at https://platform.claude.com. The key stays on the server; the browser never sees it.

## What's inside

| Area | What it does |
|---|---|
| **Path** | 257 units: kana foundations, then N5 → N1. Every unit teaches kanji, vocabulary, and grammar and ends in a **checkpoint** (80% to pass). Each level ends in a **milestone exam** (75%). Exams also act as placement tests: pass one to skip that level. |
| **Content** | 2,211 JLPT kanji, ~8,000 JLPT words, 171 grammar points, all kana including yōon and loanword katakana. |
| **Review** | FSRS spaced repetition (the algorithm modern Anki uses). Typed answers for kana and readings, self-graded meaning cards, leech detection, mnemonic notes. |
| **Conversation** | Sakura, an AI partner (Claude) with 10 scenarios plus custom ones. Pick level and speech style (casual / polite / keigo). Every message gets a correction, replies come with furigana, translation on tap, and vocab you can add to reviews. You can type, convert romaji → kana, or speak, including a hands-free voice mode. |
| **Reading** | AI-generated graded readers for any level, topic, and text type, with furigana toggle, read-aloud, key vocab, and comprehension questions. Built-in passages work offline. |
| **Writing** | Stroke-order animations (KanjiVG), tracing with live per-stroke grading (shape, position, direction), writing from memory, and AI-checked sentence composition. |
| **Typing** | Timed drills: kana speed, word readings, dictation, and full sentences with your OS IME. |
| **Speaking** | Shadowing with text-to-speech (normal and slow) and pronunciation scoring via speech recognition. |
| **Dictionary** | Search kanji, words, and grammar by English, romaji, kana, or kanji. Add any item to your reviews. |
| **Progress** | Streaks, XP heatmap, mastery breakdown, and backup export/import. |

Progress is stored in the browser (IndexedDB). Use **Settings → Export backup** to move it between devices.

### Browser notes
- **Speech recognition** (speaking drills, voice chat) works in Chrome and Edge, and in Safari 17+.
- **Text-to-speech** needs a Japanese voice installed in your OS. Pick one in Settings.
- Stroke-order data loads on demand from the KanjiVG repository and is cached locally.

## Project layout

```
server/            Express API: Claude calls (chat, readings, explanations, sentence checks)
scripts/           build-data.mjs regenerates public/data from the open datasets
public/data/       kanji.json, vocab.json, units.json (generated)
src/data/          grammar points, kana tables, built-in readings
src/lib/           curriculum, FSRS scheduler, store, speech, stroke grading, quizzes
src/pages/         one file per screen
```

Useful scripts: `npm run typecheck`, `npm run build`, `npm run data` (rebuild study data).

AI model: Claude Opus 5.5 by default. You can switch to Sonnet 5.5 or Haiku 5.5 in Settings for lower cost and faster replies.

## Data credits
- Kanji: [KANJIDIC](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) (EDRDG, CC BY-SA 4.0) via [kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT)
- Vocabulary: Jonathan Waller's JLPT lists (CC BY) via [open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks) (MIT)
- Stroke order: [KanjiVG](https://kanjivg.tagaini.net) by Ulrich Apel (CC BY-SA 3.0)
