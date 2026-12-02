import { useRef, useState } from 'react';
import { useStore, exportState } from '../lib/store';
import { japaneseVoices, speak, ttsAvailable } from '../lib/speech';
import { useAiStatus } from '../lib/ai';
import { SetupHelp } from './Chat';

export default function SettingsPage() {
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  const importState = useStore((st) => st.importState);
  const reset = useStore((st) => st.reset);
  const status = useAiStatus();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const voices = japaneseVoices();

  const doExport = () => {
    const blob = new Blob([exportState()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nihongo-path-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const doImport = async (f: File) => {
    try { importState(await f.text()); setMsg('Backup restored.'); } catch (e) { setMsg(`Import failed: ${(e as Error).message}`); }
  };

  return (
    <div className="page">
      <h1>⚙️ Settings</h1>
      <div className="card settings">
        <label>Your name <input value={s.name} onChange={(e) => update({ name: e.target.value })} placeholder="Used for greetings" /></label>
        <label>Daily review goal <input type="number" min={10} max={1000} value={s.dailyReviewGoal} onChange={(e) => update({ dailyReviewGoal: Number(e.target.value) || 100 })} /></label>
        <label className="toggle"><input type="checkbox" checked={s.showFurigana} onChange={(e) => update({ showFurigana: e.target.checked })} /> Show furigana (readings above kanji)</label>
        <label className="toggle"><input type="checkbox" checked={s.reviewTyping} onChange={(e) => update({ reviewTyping: e.target.checked })} /> Type answers in reviews (kana & readings)</label>
        <label className="toggle"><input type="checkbox" checked={s.autoSpeak} onChange={(e) => update({ autoSpeak: e.target.checked })} /> Play audio automatically</label>
      </div>
      <div className="card settings">
        <h3>Voice</h3>
        {!ttsAvailable() ? <p className="error">Text-to-speech is not available in this browser.</p> : voices.length === 0 ? (
          <p className="muted">No Japanese voice found. Install one in your OS settings (e.g. Windows: Settings → Time & Language → Speech; macOS: System Settings → Accessibility → Spoken Content → Voices → Japanese).</p>
        ) : (
          <label>Japanese voice <select value={s.voiceURI} onChange={(e) => update({ voiceURI: e.target.value })}>
            <option value="">Default</option>
            {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
          </select></label>
        )}
        <label>Speed {s.speechRate.toFixed(2)}× <input type="range" min={0.5} max={1.3} step={0.05} value={s.speechRate} onChange={(e) => update({ speechRate: Number(e.target.value) })} /></label>
        <button onClick={() => speak('こんにちは。日本語の勉強を頑張りましょう!')}>🔊 Test voice</button>
      </div>
      <div className="card settings">
        <h3>AI tutor</h3>
        <p>{status ? (status.ai ? '✅ Connected' : `⚠️ ${status.error}`) : 'Checking…'}</p>
        <label>Model <select value={s.aiModel} onChange={(e) => update({ aiModel: e.target.value })}>
          <option value="claude-opus-5-5">Claude Opus 5.5 (best quality)</option>
          <option value="claude-sonnet-5-5">Claude Sonnet 5.5 (faster, cheaper)</option>
          <option value="claude-haiku-5-5">Claude Haiku 5.5 (fastest, cheapest)</option>
        </select></label>
        {status && !status.ai && <SetupHelp />}
      </div>
      <div className="card settings">
        <h3>Your data</h3>
        <p className="muted">Progress is saved in this browser (IndexedDB). Export a backup to move it to another device.</p>
        <div className="row">
          <button onClick={doExport}>⬇️ Export backup</button>
          <button onClick={() => fileRef.current?.click()}>⬆️ Import backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
          <button className="danger" onClick={() => { if (confirm('Erase ALL progress, reviews and settings? This cannot be undone.')) { reset(); setMsg('Progress reset.'); } }}>Reset everything</button>
        </div>
        {msg && <p>{msg}</p>}
      </div>
      <p className="muted small">
        Data: kanji from KANJIDIC (EDRDG, CC BY-SA) via kanji-data; vocabulary from Jonathan Waller's JLPT lists (CC BY) via open-anki-jlpt-decks; stroke order from KanjiVG (Ulrich Apel, CC BY-SA 3.0).
      </p>
    </div>
  );
}
