import { useRef, useState } from 'react';
import { useStore, exportState } from '../lib/store';
import { japaneseVoices, speak, ttsAvailable } from '../lib/speech';
import { sustainableNewPerDay } from '../lib/planner';

export default function SettingsPage() {
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  const importState = useStore((st) => st.importState);
  const reset = useStore((st) => st.reset);
  const timing = useStore((st) => st.timing);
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
        <label className="toggle"><input type="checkbox" checked={s.showFurigana} onChange={(e) => update({ showFurigana: e.target.checked })} /> Show furigana (readings above kanji)</label>
        <label className="toggle"><input type="checkbox" checked={s.reviewTyping} onChange={(e) => update({ reviewTyping: e.target.checked })} /> Type answers in reviews (kana & readings)</label>
        <label className="toggle"><input type="checkbox" checked={s.autoSpeak} onChange={(e) => update({ autoSpeak: e.target.checked })} /> Play audio automatically</label>
      </div>
      <div className="card settings">
        <h3>Study plan</h3>
        <label>Daily study time: <strong>{s.dailyMinutes} min</strong>
          <input type="range" min={5} max={120} step={5} value={s.dailyMinutes} onChange={(e) => update({ dailyMinutes: Number(e.target.value) })} />
        </label>
        <label>Max new items per day <input type="number" min={1} max={100} value={s.maxNewPerDay} onChange={(e) => update({ maxNewPerDay: Math.max(1, Number(e.target.value) || 1) })} /></label>
        <p className="muted small">
          With {s.dailyMinutes} min/day you can sustain about <strong>{sustainableNewPerDay(s, timing)} new items/day</strong> (measured: ~{Math.round(timing.secPerReview)}s per review, ~{Math.round(timing.secPerNew)}s to learn a new item).
          Each new item keeps generating reviews for weeks, so the planner limits new material to what your time budget can keep alive.
        </p>
        <label>Desired retention: <strong>{Math.round(s.retention * 100)}%</strong>
          <input type="range" min={0.8} max={0.95} step={0.01} value={s.retention} onChange={(e) => update({ retention: Number(e.target.value) })} />
        </label>
        <p className="muted small">
          The chance you still remember a card when it comes up for review. 90% is the sweet spot for most learners. Going higher makes reviews much more frequent
          (95% needs roughly twice the reviews of 90%), while going lower saves time but means you forget more along the way.
        </p>
        <label className="toggle"><input type="checkbox" checked={s.handwriting} onChange={(e) => update({ handwriting: e.target.checked })} /> Add handwriting cards (write kanji & kana from memory once you know them)</label>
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
      <div className="card small muted credits">
        <h3>Data sources and licences</h3>
        <ul>
          <li>Words from <b>JMdict</b> and kanji data from <b>KANJIDIC2</b>, the property of the Electronic Dictionary Research and Development Group, used under the Group's licence (CC BY-SA 4.0, edrdg.org/edrdg/licence.html).</li>
          <li>Example sentences from the <b>Tatoeba</b> project (CC BY 2.0 FR), each credited with its number and authors; sentence links from EDRDG's JMdict_e_examp.</li>
          <li>JLPT word and kanji lists by <b>Jonathan Waller</b> (CC BY), via open-anki-jlpt-decks and kanji-data.</li>
          <li>Stroke order and kanji components from <b>KanjiVG</b> by Ulrich Apel (CC BY-SA 3.0).</li>
          <li>Pitch accent data from <b>Kanjium</b> (CC BY-SA 4.0); look-alike kanji from <b>Lars Yencken</b>'s kanji confusion data (CC BY 3.0); dictionary files packaged by the jisho data package (MIT).</li>
        </ul>
      </div>
    </div>
  );
}
