// Text-to-speech and speech recognition via the browser's Web Speech API.
import { useStore } from './store';

let voices: SpeechSynthesisVoice[] = [];
function loadVoices() {
  if (typeof speechSynthesis === 'undefined') return [];
  voices = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ja'));
  return voices;
}
if (typeof speechSynthesis !== 'undefined') {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}
export const japaneseVoices = () => (voices.length ? voices : loadVoices());
export const ttsAvailable = () => typeof speechSynthesis !== 'undefined';

export function speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}) {
  if (!ttsAvailable() || !text) { opts.onEnd?.(); return; }
  const { voiceURI, speechRate } = useStore.getState().settings;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  const v = japaneseVoices().find((x) => x.voiceURI === voiceURI) ?? japaneseVoices()[0];
  if (v) u.voice = v;
  u.rate = opts.rate ?? speechRate;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  speechSynthesis.speak(u);
}
export const stopSpeaking = () => { if (ttsAvailable()) speechSynthesis.cancel(); };

// ---- Speech recognition ----
interface RecognitionLike {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const Ctor = (): (new () => RecognitionLike) | undefined =>
  (globalThis as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike }).SpeechRecognition ??
  (globalThis as unknown as { webkitSpeechRecognition?: new () => RecognitionLike }).webkitSpeechRecognition;

export const recognitionAvailable = () => !!Ctor();

/** Listens once in Japanese. onPartial gets interim text; resolves with final alternatives. */
export function listen(onPartial?: (t: string) => void): { promise: Promise<string[]>; stop: () => void } {
  const C = Ctor();
  if (!C) return { promise: Promise.reject(new Error('Speech recognition is not supported in this browser (try Chrome or Edge).')), stop: () => {} };
  const rec = new C();
  rec.lang = 'ja-JP';
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 3;
  let finals: string[] = [];
  let interim = '';
  const promise = new Promise<string[]>((resolve, reject) => {
    rec.onresult = (e) => {
      interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finals = Array.from({ length: r.length }, (_, k) => r[k].transcript);
        else interim += r[0].transcript;
      }
      onPartial?.(finals[0] ?? interim);
    };
    rec.onerror = (e) => (e.error === 'no-speech' || e.error === 'aborted' ? resolve(finals) : reject(new Error(`Microphone error: ${e.error}`)));
    rec.onend = () => resolve(finals.length ? finals : interim ? [interim] : []);
  });
  rec.start();
  return { promise, stop: () => rec.stop() };
}
