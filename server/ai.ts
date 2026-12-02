// Claude prompts for the tutor features. All responses use structured outputs so the UI gets clean JSON.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

export class AiError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] as const;
const DEFAULT_MODEL = 'claude-opus-5-5';
const LEVELS: Record<number, string> = {
  6: 'absolute beginner who only knows kana (use hiragana-heavy, very short, simple sentences; N5 vocabulary only)',
  5: 'JLPT N5 learner (simple polite です/ます sentences, basic vocabulary)',
  4: 'JLPT N4 learner (everyday conversation, common verb forms)',
  3: 'JLPT N3 learner (natural everyday Japanese, some casual speech)',
  2: 'JLPT N2 learner (natural speech on general and work topics)',
  1: 'JLPT N1 learner (fully natural, nuanced native-level Japanese)',
};

const FURIGANA_RULE =
  'Write every kanji word with furigana markup in the form {漢字|かんじ} (e.g. {日本語|にほんご}を{勉強|べんきょう}します). Okurigana stays outside the braces: {食|た}べる. Never put markup around kana-only text.';

async function ask<T extends z.ZodType>(
  client: Anthropic,
  opts: { model?: string; system: string; messages: Anthropic.Beta.BetaMessageParam[]; schema: T; effort?: 'low' | 'medium' | 'high' },
): Promise<z.infer<T>> {
  const model = MODELS.includes(opts.model as (typeof MODELS)[number]) ? opts.model! : DEFAULT_MODEL;
  const response = await client.beta.messages.parse({
    model,
    max_tokens: 16000,
    // Haiku has no server-side refusal fallback; the others fall back to a suitable model if they decline.
    ...(model.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }),
    system: [{ type: 'text', text: opts.system, cache_control: { type: 'ephemeral' } }],
    output_config: { effort: opts.effort ?? 'low', format: betaZodOutputFormat(opts.schema) },
    messages: opts.messages,
  });
  if (response.stop_reason === 'refusal') throw new AiError('The model declined to respond to that. Try rephrasing.', 422);
  if (response.stop_reason === 'max_tokens') throw new AiError('The response was too long and got cut off. Try again.', 502);
  if (!response.parsed_output) throw new AiError('The model returned an unexpected format. Try again.', 502);
  return response.parsed_output as z.infer<T>;
}

const level = (n: unknown) => LEVELS[Number(n)] ?? LEVELS[5];
const str = (v: unknown, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '');

// ---------------- Conversation partner ----------------

const ChatSchema = z.object({
  correction: z
    .object({
      ok: z.boolean().describe("true if the learner's last message was natural and correct"),
      corrected: z.string().describe('Corrected, natural version of the learner message (same as the original if ok)'),
      explanation: z.string().describe('Short English explanation of the mistakes, or brief praise if ok'),
    })
    .nullable()
    .describe('Feedback on the learner\'s most recent message; null if there is no learner message yet'),
  reply: z.string().describe('Your reply in Japanese, with {漢字|かな} furigana markup'),
  translation: z.string().describe('English translation of your reply'),
  vocab: z.array(z.object({ word: z.string(), reading: z.string(), meaning: z.string() })).describe('0-4 words from your reply the learner may not know'),
  suggestions: z.array(z.string()).describe('2-3 short example replies the learner could say next, in Japanese at their level, plain text without markup'),
});

export const SCENARIOS: Record<string, string> = {
  free: 'Free conversation. Ask the learner about their day, hobbies and interests and keep the conversation going.',
  intro: 'A first meeting at a language exchange café. Exchange self-introductions (name, where you are from, job/studies, hobbies).',
  restaurant: 'You are a waiter/waitress at a Japanese restaurant (izakaya). Greet the customer, take their order, answer questions about the menu, and handle the bill.',
  shopping: 'You are a shop clerk at a clothing store in Tokyo. Help the customer find items, sizes, colors and pay.',
  directions: 'You are a friendly local at a train station in Osaka. The learner is lost and asks for directions and train information.',
  hotel: 'You are a hotel front-desk clerk. Handle check-in, questions about facilities, and a small problem with the room.',
  doctor: 'You are a doctor at a clinic. Ask about symptoms, give simple advice, and explain how to take medicine.',
  interview: 'You are interviewing the learner for a part-time job at a Japanese company. Use polite/keigo appropriately.',
  friend: 'You are a close Japanese friend. Use casual speech (タメ口) and chat about weekend plans, movies, and food.',
  debate: 'Discuss an opinion topic (e.g. remote work, technology in education, city vs countryside). Ask for the learner\'s opinion and reasons and push back politely.',
};

export async function chatReply(client: Anthropic, body: any) {
  const scenario = SCENARIOS[str(body.scenario, 40)] ?? SCENARIOS.free;
  const custom = str(body.customScenario, 600);
  const polite = body.politeness === 'casual' ? 'Use casual speech.' : body.politeness === 'keigo' ? 'Use honorific/humble keigo where appropriate.' : 'Use polite です/ます speech unless the scenario calls for casual speech.';
  const system = `You are Sakura, a warm, patient Japanese conversation partner inside a language-learning app.
The learner is a ${level(body.level)}.

Scenario: ${custom || scenario}

Rules:
- Stay in character and in Japanese for the reply. Keep replies short (1-3 sentences) and end with a question or prompt so the learner has something to answer.
- Match the learner's level: choose vocabulary and grammar they can understand, slightly stretching them.
- ${polite}
- ${FURIGANA_RULE}
- If the learner writes in English or romaji, gently answer in Japanese and show in the correction how to say it in Japanese.
- Corrections focus on real errors (particles, conjugation, word choice, unnatural phrasing). Be encouraging and concise.`;

  const raw = Array.isArray(body.messages) ? body.messages.slice(-30) : [];
  const messages: Anthropic.Beta.BetaMessageParam[] = raw
    .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .map((m: any) => ({ role: m.role, content: m.text.slice(0, 2000) }));
  if (!messages.length || messages[0].role !== 'user') messages.unshift({ role: 'user', content: '(The learner has joined. Start the conversation with a short greeting that fits the scenario.)' });
  if (messages[messages.length - 1].role !== 'user') throw new AiError('Waiting for the learner\'s message.');
  return ask(client, { model: body.model, system, messages, schema: ChatSchema, effort: 'low' });
}

// ---------------- Graded reader ----------------

const ReadingSchema = z.object({
  title: z.string().describe('Title in Japanese with furigana markup'),
  passage: z.string().describe('The passage in Japanese with furigana markup. Use \\n\\n between paragraphs.'),
  translation: z.string().describe('Natural English translation'),
  vocab: z.array(z.object({ word: z.string(), reading: z.string(), meaning: z.string() })).describe('5-10 key words'),
  questions: z
    .array(
      z.object({
        question: z.string().describe('Comprehension question in Japanese (with furigana markup) for N3 and above, in English for lower levels'),
        options: z.array(z.string()).describe('Exactly 4 answer options'),
        answer: z.number().int().describe('0-based index of the correct option'),
        explanation: z.string().describe('Short English explanation of the answer'),
      }),
    )
    .describe('3-4 multiple-choice comprehension questions'),
});

export async function generateReading(client: Anthropic, body: any) {
  const lv = Number(body.level) || 5;
  const length = lv >= 5 ? '120-200 characters' : lv === 4 ? '200-350 characters' : lv === 3 ? '350-500 characters' : '500-800 characters';
  const topic = str(body.topic, 200) || 'any interesting everyday topic';
  const kind = str(body.kind, 40) || 'short story or essay';
  const system = `You write graded reading passages for Japanese learners, in the style of JLPT reading sections.
${FURIGANA_RULE}
Make the passage interesting, natural, and appropriate for the level. Put furigana on every kanji word.`;
  return ask(client, {
    model: body.model,
    system,
    messages: [{ role: 'user', content: `Level: ${level(lv)}.\nText type: ${kind}.\nTopic: ${topic}.\nLength: ${length}.` }],
    schema: ReadingSchema,
    effort: 'medium',
  });
}

// ---------------- Explanations & mnemonics ----------------

const ExplainSchema = z.object({
  explanation: z.string().describe('Clear explanation in English (markdown allowed: short paragraphs and bullet lists). Japanese inside it may use furigana markup.'),
  mnemonic: z.string().describe('A memorable mnemonic or memory hook (empty string if not useful)'),
  examples: z.array(z.object({ jp: z.string().describe('Example in Japanese with furigana markup'), en: z.string() })).describe('3 example sentences'),
});

export async function explain(client: Anthropic, body: any) {
  const kind = str(body.kind, 20);
  const item = str(body.item, 500);
  if (!item) throw new AiError('Nothing to explain.');
  const what =
    kind === 'kanji' ? `the kanji ${item}: its meaning, readings, components/radicals and common words`
    : kind === 'vocab' ? `the word ${item}: meaning, nuance, usage and common collocations`
    : kind === 'grammar' ? `the grammar point ${item}: meaning, how to form it, nuance vs similar grammar, and common mistakes`
    : `the following, as asked by the learner: ${item}`;
  const question = str(body.question, 1000);
  return ask(client, {
    model: body.model,
    system: `You are an expert Japanese teacher explaining things to a ${level(body.level)}. Be concise and practical. ${FURIGANA_RULE}`,
    messages: [{ role: 'user', content: `Explain ${what}.${question ? `\nThe learner also asks: ${question}` : ''}` }],
    schema: ExplainSchema,
  });
}

// ---------------- Sentence check (writing/composition practice) ----------------

const CheckSchema = z.object({
  ok: z.boolean(),
  score: z.number().int().describe('0-100 for correctness and naturalness'),
  corrected: z.string().describe('Corrected natural version with furigana markup'),
  feedback: z.string().describe('Short English feedback on mistakes and how to improve'),
  usedTarget: z.boolean().describe('Whether the sentence correctly uses the target word/grammar'),
});

export async function checkSentence(client: Anthropic, body: any) {
  const sentence = str(body.sentence, 1000);
  if (!sentence.trim()) throw new AiError('Write a sentence first.');
  return ask(client, {
    model: body.model,
    system: `You are a Japanese teacher grading a ${level(body.level)}'s sentence. Be encouraging but accurate. ${FURIGANA_RULE}`,
    messages: [{ role: 'user', content: `Target to use: ${str(body.target, 200) || '(none)'}\nMeaning they tried to express: ${str(body.intended, 500) || '(not given)'}\nLearner's sentence: ${sentence}` }],
    schema: CheckSchema,
  });
}
