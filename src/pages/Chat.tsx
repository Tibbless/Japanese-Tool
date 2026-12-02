import { useEffect, useMemo, useRef, useState } from 'react';
import { ai, useAiStatus } from '../lib/ai';
import { useStore, type ChatMessage, type Conversation } from '../lib/store';
import { useContent, useLevel } from '../lib/progress';
import { listen, recognitionAvailable, speak, stopSpeaking } from '../lib/speech';
import { Ruby, SpeakButton, spokenForm, stripFurigana } from '../components/Ruby';
import { LEVEL_NAMES } from '../lib/data';
import { cardId } from '../lib/srs';
import { hasKanji, normKana, imeConvert } from '../lib/japanese';

const SCENARIOS: [string, string, string][] = [
  ['free', '☕', 'Free chat'],
  ['intro', '👋', 'Self-introduction'],
  ['restaurant', '🍜', 'Ordering at a restaurant'],
  ['shopping', '🛍️', 'Shopping for clothes'],
  ['directions', '🚉', 'Asking for directions'],
  ['hotel', '🏨', 'Hotel check-in'],
  ['doctor', '🩺', 'At the doctor'],
  ['friend', '🎮', 'Casual chat with a friend'],
  ['interview', '💼', 'Job interview (keigo)'],
  ['debate', '🗣️', 'Opinion & debate'],
];

export default function Chat() {
  const status = useAiStatus();
  const myLevel = useLevel();
  const { content } = useContent();
  const conversations = useStore((s) => s.conversations);
  const save = useStore((s) => s.saveConversation);
  const remove = useStore((s) => s.deleteConversation);
  const logActivity = useStore((s) => s.logActivity);
  const addCards = useStore((s) => s.addCards);
  const cards = useStore((s) => s.cards);
  const autoSpeak = useStore((s) => s.settings.autoSpeak);

  const [conv, setConv] = useState<Conversation | null>(null);
  const [scenario, setScenario] = useState('free');
  const [custom, setCustom] = useState('');
  const [level, setLevel] = useState<number | null>(null);
  const [politeness, setPoliteness] = useState('polite');
  const [input, setInput] = useState('');
  const [kanaMode, setKanaMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState<null | (() => void)>(null);
  const [showEn, setShowEn] = useState<Record<number, boolean>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lv = level ?? myLevel;
  // refs so callbacks fired after speech (hands-free mode) see the latest state
  const convRef = useRef(conv);
  convRef.current = conv;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [conv?.messages.length, busy]);
  useEffect(() => () => stopSpeaking(), []);

  const vocabIndex = useMemo(() => {
    const m = new Map<string, string>();
    if (content) for (const v of content.vocab.values()) { m.set(v.w, v.id); if (!m.has(v.r)) m.set(v.r, v.id); }
    return m;
  }, [content]);

  const send = async (messages: ChatMessage[], c: Conversation) => {
    setBusy(true); busyRef.current = true; setErr('');
    try {
      const r = await ai.chat({ messages, scenario: c.scenario, customScenario: c.scenario === 'custom' ? custom : undefined, level: lv, politeness });
      const updated = [...messages];
      const lastUser = updated.length - 1;
      if (r.correction && lastUser >= 0 && updated[lastUser].role === 'user') updated[lastUser] = { ...updated[lastUser], correction: r.correction };
      updated.push({ role: 'assistant', text: r.reply, translation: r.translation, vocab: r.vocab, suggestions: r.suggestions });
      const next = { ...c, messages: updated, updated: Date.now() };
      setConv(next);
      save(next);
      if (autoSpeak || voiceMode) speak(spokenForm(r.reply), { onEnd: () => { if (voiceMode) startListening(true); } });
    } catch (e) {
      setErr((e as Error).message);
      setConv({ ...c, messages });
    }
    setBusy(false);
  };

  const start = (sc: string) => {
    const label = sc === 'custom' ? custom.slice(0, 40) || 'Custom scenario' : SCENARIOS.find((s) => s[0] === sc)?.[2] ?? 'Chat';
    const c: Conversation = { id: crypto.randomUUID(), scenario: sc, title: `${label} · ${LEVEL_NAMES[lv]}`, messages: [], updated: Date.now() };
    setConv(c); setShowEn({});
    send([], c);
  };

  const submit = (text = input) => {
    const c = convRef.current;
    if (!c || !text.trim() || busyRef.current) return;
    stopSpeaking();
    const messages = [...c.messages, { role: 'user' as const, text: text.trim() }];
    setInput('');
    setConv({ ...c, messages });
    logActivity('chat');
    send(messages, c);
  };

  const startListening = (autoSend = false) => {
    stopSpeaking();
    try {
      const l = listen((t) => setInput(t));
      setListening(() => l.stop);
      l.promise.then((alts) => {
        setListening(null);
        const t = alts[0] ?? '';
        if (t) { setInput(t); if (autoSend) submit(t); }
      }, (e) => { setListening(null); setErr(e.message); });
    } catch (e) { setErr((e as Error).message); }
  };

  const addWord = (w: { word: string; reading: string }) => {
    const id = vocabIndex.get(w.word) ?? vocabIndex.get(w.reading);
    if (!id) return;
    const v = content!.vocab.get(id)!;
    addCards(hasKanji(v.w) ? [cardId('vocab', id, 'meaning'), cardId('vocab', id, 'reading')] : [cardId('vocab', id, 'meaning')]);
  };

  if (status && !status.ai) return <div className="page"><h1>💬 Conversation</h1><div className="card error">{status.error}</div><SetupHelp /></div>;

  if (!conv) {
    return (
      <div className="page">
        <h1>💬 Conversation partner</h1>
        <p className="muted">Chat with Sakura, an AI tutor who adapts to your level, corrects your Japanese, and suggests replies. Type, use romaji → kana, or speak.</p>
        <div className="card">
          <div className="form-row">
            <label>Level <select value={lv} onChange={(e) => setLevel(Number(e.target.value))}>
              {[6, 5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{l === 6 ? 'Beginner (kana only)' : LEVEL_NAMES[l]}{l === myLevel ? ' (you)' : ''}</option>)}
            </select></label>
            <label>Speech style <select value={politeness} onChange={(e) => setPoliteness(e.target.value)}>
              <option value="polite">Polite (です/ます)</option><option value="casual">Casual</option><option value="keigo">Keigo</option>
            </select></label>
          </div>
          <div className="scenarios">
            {SCENARIOS.map(([id, icon, label]) => (
              <button key={id} className={`scenario ${scenario === id ? 'sel' : ''}`} onClick={() => setScenario(id)}><span>{icon}</span>{label}</button>
            ))}
            <button className={`scenario ${scenario === 'custom' ? 'sel' : ''}`} onClick={() => setScenario('custom')}><span>✏️</span>Custom…</button>
          </div>
          {scenario === 'custom' && <textarea value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Describe a scenario, e.g. 'You are my host mother and we are cooking dinner together.'" rows={2} />}
          <button className="primary" onClick={() => start(scenario)} disabled={!status}>Start conversation</button>
        </div>
        {conversations.length > 0 && (
          <div className="card">
            <h3>Past conversations</h3>
            {conversations.map((c) => (
              <div key={c.id} className="conv-row">
                <button className="link" onClick={() => { setConv(c); setScenario(c.scenario); }}>{c.title}</button>
                <span className="muted small">{c.messages.length} messages · {new Date(c.updated).toLocaleDateString()}</span>
                <button className="link small" onClick={() => remove(c.id)}>delete</button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const last = conv.messages[conv.messages.length - 1];
  return (
    <div className="page chat-page">
      <div className="chat-head">
        <button className="link" onClick={() => { stopSpeaking(); setConv(null); }}>← Scenarios</button>
        <strong>{conv.title}</strong>
        <label className="toggle"><input type="checkbox" checked={voiceMode} onChange={(e) => setVoiceMode(e.target.checked)} disabled={!recognitionAvailable()} /> Hands-free voice</label>
      </div>
      <div className="messages">
        {conv.messages.map((m, i) => m.role === 'assistant' ? (
          <div key={i} className="msg bot">
            <div className="avatar">🌸</div>
            <div className="bubble">
              <div className="jp big"><Ruby text={m.text} /></div>
              <div className="msg-tools">
                <SpeakButton text={m.text} />
                <button className="link small" onClick={() => setShowEn({ ...showEn, [i]: !showEn[i] })}>{showEn[i] ? 'hide' : 'translate'}</button>
              </div>
              {showEn[i] && <div className="muted">{m.translation}</div>}
              {m.vocab && m.vocab.length > 0 && (
                <div className="vocab-chips">
                  {m.vocab.map((w, j) => {
                    const id = vocabIndex.get(w.word) ?? vocabIndex.get(w.reading);
                    const has = id && cards[cardId('vocab', id, 'meaning')];
                    return (
                      <span key={j} className="chip" title={w.meaning}>
                        {w.word}{w.reading && normKana(w.reading) !== normKana(w.word) ? `【${w.reading}】` : ''} {w.meaning}
                        {id && <button className="link small" disabled={!!has} onClick={() => addWord(w)}>{has ? '✓ in reviews' : '+ review'}</button>}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div key={i} className="msg user">
            <div className="bubble">
              <div className="jp">{m.text}</div>
              {m.correction && (
                <div className={`correction ${m.correction.ok ? 'ok' : 'fix'}`}>
                  {m.correction.ok ? '✓ ' : <>✏️ <span className="jp"><Ruby text={m.correction.corrected} /></span><br /></>}
                  <span className="small">{m.correction.explanation}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="msg bot"><div className="avatar">🌸</div><div className="bubble typing">…</div></div>}
        <div ref={endRef} />
      </div>
      {err && <p className="error">{err} {last?.role === 'user' && <button className="link" onClick={() => send(conv.messages, conv)}>Retry</button>}</p>}
      {last?.role === 'assistant' && last.suggestions && last.suggestions.length > 0 && (
        <div className="suggestions">
          <span className="muted small">Ideas:</span>
          {last.suggestions.map((s, i) => <button key={i} className="chip" onClick={() => { setInput(stripFurigana(s)); inputRef.current?.focus(); }}>{stripFurigana(s)}</button>)}
        </div>
      )}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(kanaMode ? imeConvert(e.target.value) : e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
          placeholder={kanaMode ? 'Type romaji, it becomes かな…' : 'Type in Japanese (or English if you are stuck)…'}
          rows={2}
        />
        <div className="composer-tools">
          <button type="button" className={kanaMode ? 'sel' : ''} title="Convert romaji to kana as you type" onClick={() => setKanaMode(!kanaMode)}>あ</button>
          {recognitionAvailable() && (
            listening ? <button type="button" className="rec" onClick={() => listening()}>■ Stop</button>
              : <button type="button" title="Speak" onClick={() => startListening(false)}>🎤</button>
          )}
          <button className="primary" disabled={busy}>Send</button>
        </div>
      </form>
    </div>
  );
}

export function SetupHelp() {
  return (
    <div className="card">
      <h3>Turning on AI features</h3>
      <p>The conversation partner, graded readers and explanations use Claude. Start the app with an Anthropic API key:</p>
      <pre>ANTHROPIC_API_KEY=sk-ant-... npm run dev</pre>
      <p className="muted small">Everything else (path, reviews, writing, typing, speaking drills) works without a key.</p>
    </div>
  );
}
