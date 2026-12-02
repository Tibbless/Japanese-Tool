// Feedback on a composition without a teacher: checks a parser can make reliably.
// Style consistency (です・ます vs だ・である), words the dictionary doesn't know (likely typos),
// words usually written in kanji you already know, doubled particles, repetition, target grammar, length.
import type { MWord } from './morph';
import type { Prompt } from '../data/compositions';
import type { Vocab } from './data';

export interface Finding { kind: 'good' | 'warn' | 'info'; text: string }

const POLITE_END = /(です|ます|ました|ません|ませんでした|でした|でしょう|ましょう|ください)$/;
const SET_PHRASE = /(はじめまして|こんにちは|こんばんは|おはよう|ありがとう|ございます|お願いします|お願いいたします|よろしく|さようなら|すみません|失礼します)$/;
const DEARU = /である$|であった$|ではない$|であろう$/;

/** Splits text into sentences (keeping the end mark). */
export const sentences = (text: string) => text.split(/(?<=[。！？!?])\s*|\n+/).map((s) => s.trim()).filter(Boolean);

/**
 * @param words parsed words of each sentence
 * @param vocabOf the study-list word for a parsed word (if any), to suggest kanji the learner should know
 * @param level the learner's level (5 = N5 … 1 = N1)
 */
export function reviewComposition(text: string, prompt: Prompt, words: MWord[][], vocabOf: (w: MWord) => Vocab | undefined, level: number, kanaWords?: { text: string; vocab?: Vocab }[]): Finding[] {
  const out: Finding[] = [];
  const plain = text.replace(/\s/g, '');
  const len = [...plain].length;
  const sents = sentences(text);

  // length
  if (len < prompt.min) out.push({ kind: 'warn', text: `${len} characters: aim for at least ${prompt.min}. Add a reason, an example or a feeling.` });
  else if (len > prompt.max * 1.3) out.push({ kind: 'info', text: `${len} characters: longer than the ${prompt.max} asked for. Practise saying the same in fewer words.` });
  else out.push({ kind: 'good', text: `${len} characters, ${sents.length} sentences: right length.` });

  // style: how each sentence ends (ignoring a closing quote or particle like よ/ね)
  const endings = words.map((ws, i) => {
    const content = ws.filter((w) => w.kind !== 'symbol');
    const tail = content.slice(-3).map((w) => w.text).join('').replace(/(か|よ|ね|な|よね)$/, '');
    return { i, tail, polite: POLITE_END.test(tail), dearu: DEARU.test(tail) };
  }).filter((e) => e.tail && !SET_PHRASE.test(e.tail)); // greetings don't count either way
  const polite = endings.filter((e) => e.polite);
  const plainEnds = endings.filter((e) => !e.polite);
  if (prompt.style === 'polite' && plainEnds.length && polite.length) {
    out.push({ kind: 'warn', text: `Mixed styles: most sentences end in です/ます, but ${plainEnds.map((e) => `sentence ${e.i + 1} (…${e.tail})`).join(', ')} ${plainEnds.length > 1 ? 'end' : 'ends'} in the plain form. Keep one style throughout a composition.` });
  } else if (prompt.style === 'plain' && polite.length) {
    out.push({ kind: 'warn', text: `This task asks for the plain written style (だ・である), but ${polite.map((e) => `sentence ${e.i + 1} (…${e.tail})`).join(', ')} ${polite.length > 1 ? 'use' : 'uses'} です/ます. Essays and reports use だ・である.` });
  } else if (endings.length) out.push({ kind: 'good', text: prompt.style === 'polite' ? 'Consistent です・ます style.' : 'Consistent plain style.' });
  if (prompt.style === 'plain') {
    const da = endings.filter((e) => /だ$|だった$/.test(e.tail)).length, dearu = endings.filter((e) => e.dearu).length;
    if (da && dearu) out.push({ kind: 'info', text: 'You mix だ and である. Both are plain style; formal essays usually choose である and keep to it.' });
  }

  // words the dictionary doesn't know
  const unknown = [...new Set(words.flat().filter((w) => w.kind === 'word' && !w.entries.length && /[ぁ-ゖァ-ヺ一-龯]/.test(w.text) && w.text.length > 1).map((w) => w.text))];
  if (unknown.length) out.push({ kind: 'warn', text: `Not found in the dictionary (typo, or a split the analyser couldn't make sense of?): ${unknown.join('、')}` });

  // kana where you know the kanji
  const kanaOnly = new Map<string, string>();
  // long kana stretches confuse the analyser (にほんご → に + ほん + ご): the word-list tokenizer, when given, is more reliable here
  if (kanaWords) for (const t of kanaWords) {
    if (!t.vocab || /[一-龯]/.test(t.text) || [...t.text].length < 2 || !/[一-龯]/.test(t.vocab.w) || t.vocab.l < level) continue;
    kanaOnly.set(t.text, t.vocab.w.split(/;\s*/)[0]);
  }
  else for (const w of words.flat()) {
    if (w.kind !== 'word' || /[一-龯]/.test(w.text)) continue;
    const v = vocabOf(w);
    if (!v || !/[一-龯]/.test(v.w) || v.l < level) continue; // only words at or below your level
    const e = w.entries[0];
    if (e?.senses.some((s) => /\buk\b/.test(s.marks))) continue; // usually written in kana anyway
    kanaOnly.set(w.text, v.w.split(/;\s*/)[0]);
  }
  if (kanaOnly.size) out.push({ kind: 'info', text: `Usually written in kanji you've studied: ${[...kanaOnly].slice(0, 8).map(([k, v]) => `${k} → ${v}`).join('、')}` });

  // the same particle twice in a row is almost always a typo
  const doubled = new Set<string>();
  for (const ws of words) for (let i = 1; i < ws.length; i++) if (ws[i].kind === 'particle' && ws[i - 1].kind === 'particle' && ws[i].text === ws[i - 1].text && /^[はをがにでへと]$/.test(ws[i].text)) doubled.add(ws[i].text + ws[i].text);
  for (const m of plain.match(/をを|がが|へへ/g) ?? []) doubled.add(m);
  if (doubled.size) out.push({ kind: 'warn', text: `Doubled particle: ${[...doubled].join('、')}. Check for a typo.` });

  // repetition of the same content word
  const counts = new Map<string, number>();
  for (const w of words.flat()) if (w.kind === 'word' && w.entries[0] && !/^(する|ある|いる|なる|こと|もの|これ|それ|私|わたし|ため|よう)$/.test(w.base)) counts.set(w.base, (counts.get(w.base) ?? 0) + 1);
  const rep = [...counts].filter(([, n]) => n >= 4).map(([k, n]) => `${k} ×${n}`);
  if (rep.length) out.push({ kind: 'info', text: `Repeated often: ${rep.join('、')}. A synonym or pronoun (それ, この〜) can vary it.` });

  // sentence length
  const long = sents.filter((s) => [...s].length > 70).length;
  if (long) out.push({ kind: 'info', text: `${long} very long sentence${long > 1 ? 's' : ''} (over 70 characters). Splitting them usually reads better.` });

  // target grammar
  for (const u of prompt.use) {
    const alts = u.split('|');
    const used = alts.some((a) => plain.includes(a));
    out.push(used ? { kind: 'good', text: `Used 〜${alts[0]}.` } : { kind: 'info', text: `Try to include 〜${alts[0]}.` });
  }
  return out;
}
