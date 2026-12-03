import { useRef, useState } from 'react';
import { useStore, exportState } from '../lib/store';
import { japaneseVoices, speak, ttsAvailable } from '../lib/speech';
import { sustainableNewPerDay, strandShares } from '../lib/planner';
import { useLevel } from '../lib/progress';
import { MIN_REVIEWS, trainingItems, optimize } from '../lib/optimizer';

export default function SettingsPage() {
  const s = useStore((st) => st.settings);
  const update = useStore((st) => st.updateSettings);
  const importState = useStore((st) => st.importState);
  const reset = useStore((st) => st.reset);
  const timing = useStore((st) => st.timing);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const voices = japaneseVoices();
  const level = useLevel();
  const revlog = useStore((st) => st.revlog);
  const [vacMsg, setVacMsg] = useState('');
  const startVacation = useStore((st) => st.startVacation);
  const endVacation = useStore((st) => st.endVacation);
  const [opt, setOpt] = useState<{ busy: boolean; msg: string }>({ busy: false, msg: '' });
  const usable = trainingItems(revlog).reviews;
  const runOptimizer = async () => {
    setOpt({ busy: true, msg: 'Fitting your memory model…' });
    try {
      const { weights, reviews } = await optimize(revlog);
      update({ fsrsWeights: weights, fsrsInfo: { at: Date.now(), reviews } });
      setOpt({ busy: false, msg: `Done: personalized from ${reviews} reviews. New intervals apply from your next review.` });
    } catch (e) { setOpt({ busy: false, msg: (e as Error).message }); }
  };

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
        <label className="toggle"><input type="checkbox" checked={s.smartFurigana} disabled={!s.showFurigana} onChange={(e) => update({ smartFurigana: e.target.checked })} /> Smart furigana: hide readings of words you already know well</label>
        <label className="toggle"><input type="checkbox" checked={s.reviewTyping} onChange={(e) => update({ reviewTyping: e.target.checked })} /> Type answers in reviews (kana & readings)</label>
        <label className="toggle"><input type="checkbox" checked={s.autoSpeak} onChange={(e) => update({ autoSpeak: e.target.checked })} /> Play audio automatically</label>
      </div>
      <div className="card settings">
        <h3>Study plan</h3>
        <label>Daily study time: <strong>{s.dailyMinutes} min</strong>
          <input type="range" min={5} max={120} step={5} value={s.dailyMinutes} onChange={(e) => update({ dailyMinutes: Number(e.target.value) })} />
        </label>
        <label>Balance between the four kinds of practice
          <select value={s.balance} onChange={(e) => update({ balance: e.target.value as typeof s.balance })}>
            <option value="balanced">Balanced: well-rounded speaker, reader and writer (recommended)</option>
            <option value="exam">Exam-focused: fastest through the JLPT lists</option>
            <option value="immersion">Immersion-heavy: most time reading and listening</option>
          </select>
        </label>
        <p className="muted small">
          At your level the day splits into {(() => { const sh = strandShares(s.balance, level); return `${Math.round(sh.study * 100)}% study (reviews, new items, lessons), ${Math.round(sh.input * 100)}% reading & listening, ${Math.round(sh.output * 100)}% speaking & writing and ${Math.round(sh.fluency * 100)}% fluency (easy material, fast)`; })()}.
          This follows Paul Nation's "four strands": courses that balance them produce learners who can use the language, not just recognize it.
          Beginners spend more time on study because there's little they can read yet; input grows with level.
        </p>
        <label>Max new items per day <input type="number" min={1} max={100} value={s.maxNewPerDay} onChange={(e) => update({ maxNewPerDay: Math.max(1, Number(e.target.value) || 1) })} /></label>
        <p className="muted small">
          With {s.dailyMinutes} min/day you can sustain about <strong>{sustainableNewPerDay(s, timing, level)} new items/day</strong> (measured: ~{Math.round(timing.secPerReview)}s per review, ~{Math.round(timing.secPerNew)}s to learn a new item).
          Each new item keeps generating reviews for weeks, so the planner limits new material to what your time budget can keep alive.
        </p>
        <label>Desired retention: <strong>{Math.round(s.retention * 100)}%</strong>
          <input type="range" min={0.8} max={0.95} step={0.01} value={s.retention} onChange={(e) => update({ retention: Number(e.target.value) })} />
        </label>
        <p className="muted small">
          The chance you still remember a card when it comes up for review. 90% is the sweet spot for most learners. Going higher makes reviews much more frequent
          (95% needs roughly twice the reviews of 90%), while going lower saves time but means you forget more along the way.
        </p>
        <h3>Memory model</h3>
        <p className="muted small">
          Review timing uses FSRS. It starts with parameters fitted to millions of reviews from other learners. Once you have enough history,
          the optimizer fits them to <em>your</em> memory (as Anki's "Optimize" button does), which usually predicts forgetting more accurately.
          It runs on this device. Re-run it every month or so.
        </p>
        <p className="small">
          {s.fsrsWeights ? <>Using <strong>personal parameters</strong> (fitted {new Date(s.fsrsInfo?.at ?? 0).toLocaleDateString()} from {s.fsrsInfo?.reviews} reviews).</> : <>Using <strong>default parameters</strong>.</>}
          {' '}Usable review history: {usable}/{MIN_REVIEWS}.
        </p>
        <div className="row">
          <button disabled={opt.busy || usable < MIN_REVIEWS} onClick={runOptimizer}>🧠 Personalise memory model</button>
          {s.fsrsWeights && <button onClick={() => { update({ fsrsWeights: undefined, fsrsInfo: undefined }); setOpt({ busy: false, msg: 'Back to default parameters.' }); }}>Use defaults</button>}
        </div>
        {opt.msg && <p className="small">{opt.msg}</p>}
        <h3>Easy days</h3>
        <p className="muted small">Make some weekdays lighter. Reviews are steered away from them (load balancing), and the time budget and new items shrink on those days.</p>
        <div className="easy-days">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <label key={d}>{d}
              <select value={s.easyDays?.[i] ?? 1} onChange={(e) => { const w = [...(s.easyDays ?? [1, 1, 1, 1, 1, 1, 1])]; w[i] = Number(e.target.value); update({ easyDays: w }); }}>
                <option value={1}>Normal</option><option value={0.5}>Reduced</option><option value={0.1}>Minimum</option>
              </select>
            </label>
          ))}
        </div>
        <h3>Vacation mode</h3>
        <p className="muted small">Going away? Your streak is paused and no new items are added. When you return, the overdue reviews are spread over several days, hardest first, instead of landing all at once.</p>
        {s.vacation ? <button onClick={() => { const d = endVacation(); setVacMsg(`Vacation ended. Overdue reviews spread over ${d} day(s).`); }}>🏠 End vacation</button>
          : <button onClick={() => { startVacation(); setVacMsg(''); }}>🏖️ Start vacation</button>}
        {vacMsg && <p className="small">{vacMsg}</p>}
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
          <input ref={fileRef} type="file" aria-label="Backup file to import" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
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
          <li>Text analysis by <b>Lindera</b> (MIT) with the <b>IPADIC</b> dictionary (mecab-ipadic, © Nara Institute of Science and Technology and the Information-technology Promotion Agency, Japan; used under its licence).</li>
          <li>Scheduling by <b>ts-fsrs</b> (MIT); personal parameters fitted with <b>fsrs-browser</b>, the fsrs-rs optimizer (BSD-3-Clause), both from the Open Spaced Repetition project.</li>
        </ul>
      </div>
    </div>
  );
}
