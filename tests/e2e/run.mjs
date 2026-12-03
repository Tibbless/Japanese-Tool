// End-to-end check of the built app in a real browser. Usage: npm run e2e
// (builds, starts `vite preview` on port 4173, drives every feature like a learner, fails on any page error)
// Playwright is not a dependency of the app: install it (npm i -D playwright && npx playwright install chromium) or use a global copy
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const URL0 = 'http://localhost:4173';
const results = [];
const errors = [];
const ok = (name, cond, detail = '') => { results.push([cond ? 'PASS' : 'FAIL', name, detail]); console.log(`${cond ? '✓' : '✗'} ${name}${detail ? ` (${detail})` : ''}`); };

if (!process.env.NO_BUILD) execSync('npx vite build', { cwd: root, stdio: 'ignore' });
const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { cwd: root, stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 2500));

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await browser.newContext({ viewport: { width: 1150, height: 950 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
p.on('console', (m) => { if (m.type() === 'error' && !/speech|voices|getUserMedia/i.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`); });
p.on('dialog', (d) => d.accept().catch(() => {}));
const go = async (u) => { await p.goto(URL0 + u); await p.waitForTimeout(800); };
const text = async (sel = '.page') => (await p.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
const click = async (sel) => { const l = p.locator(sel).first(); if (await l.count()) { try { await l.click({ timeout: 5000 }); } catch { return false; } await p.waitForTimeout(150); return true; } return false; };

/** Answers whatever study screen is showing: lesson checks, learning steps, quiz questions, review cards. */
async function answerOnce() {
  if (await click('button:has-text("Got it, test me later")')) return 'learn';
  if (await click('button:has-text("I don\'t remember")')) return 'draw';
  const opt = p.locator('.options .option:not([disabled])');
  if (await opt.count()) { await opt.first().click(); await p.waitForTimeout(150); await click('button:has-text("Next")') || await click('button:has-text("Finish")'); await click('.grades button:nth-child(3)'); return 'choice'; }
  const input = p.locator('input.answer:not([readonly])');
  if (await input.count()) { await input.first().fill('a'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await click('button:has-text("Next")') || await click('button:has-text("Finish")'); await click('.grades button:nth-child(3)'); return 'typed'; }
  if (await click('button:has-text("Show answer")')) { await click('.grades button:nth-child(3)'); return 'reveal'; }
  if (await click('.grades button:nth-child(3)')) return 'grade';
  if (await click('button:has-text("Next")') || await click('button:has-text("Continue")')) return 'next';
  return null;
}

try {
  // ---- a brand-new learner: lesson, then learning new kana ----
  await go('/study');
  ok('Study opens with the introductory lesson', (await text()).includes('How Japanese works'));
  const checks = p.locator('.lesson-check, .check');
  for (let i = 0; i < 8; i++) { const o = p.locator('.page .options .option:not([disabled])'); if (!(await o.count())) break; await o.first().click(); await p.waitForTimeout(100); }
  await click('button:has-text("Continue")') || await click('button:has-text("Start")') || await click('button:has-text("Done")') || await click('button:has-text("Skip for now")');
  let kinds = {};
  for (let i = 0; i < 80; i++) { const k = await answerOnce(); if (!k) break; kinds[k] = (kinds[k] ?? 0) + 1; }
  ok('Learning session runs (present → recall → review)', (kinds.learn ?? 0) > 0 && Object.keys(kinds).length >= 2, JSON.stringify(kinds));
  await go('/');
  const home = await text();
  ok('Home shows the plan and the four-strand balance', home.includes("Today's balance") && home.includes('Read & listen'));
  const cards = await p.evaluate(() => new Promise((r) => { const req = indexedDB.open('keyval-store'); req.onsuccess = () => { const t = req.result.transaction('keyval').objectStore('keyval').get('nihongo-path'); t.onsuccess = () => r(JSON.parse(t.result ?? '{}')?.state?.cards ?? {}); }; req.onerror = () => r({}); }));
  ok('Learned items became review cards (saved in IndexedDB)', Object.keys(cards).length > 0, `${Object.keys(cards).length} cards`);

  // ---- checkpoint ----
  await go('/path');
  await click('a[href^="/unit/"]');
  await p.waitForTimeout(500);
  const unitText = await text();
  ok('A unit page opens', /checkpoint/i.test(unitText));
  ok('Checkpoint can be started', await click('button:has-text("Take checkpoint")') || await click('button:has-text("Start exam")'));
  for (let i = 0; i < 80; i++) if (!(await answerOnce())) break;
  ok('Checkpoint runs to a result', /\d+%/.test(await text()) && /pass|try again|score/i.test(await text()), (await text()).slice(0, 80));

  // ---- practice: every mode starts and accepts answers ----
  await go('/practice');
  const modes = await p.locator('.practice-mode:not([disabled]) h3').allInnerTexts();
  let modesOk = 0;
  for (const m of modes) {
    await go('/practice');
    await p.locator('.practice-mode', { hasText: m.replace(/ \(\d+\)$/, '') }).first().click();
    await p.waitForTimeout(500);
    let answered = 0;
    for (let i = 0; i < 4; i++) {
      const tf = p.locator('button:has-text("True"):not([disabled])');
      if (await tf.count()) { await tf.first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(200); await click('button:has-text("Next")'); answered++; continue; }
      if (await answerOnce()) answered++;
      else if (await click('.order-chunks button, .chunk')) answered++;
      await p.keyboard.press('Enter'); await p.waitForTimeout(150);
    }
    if (answered) modesOk++;
  }
  ok('Every practice mode runs', modesOk === modes.length, `${modesOk}/${modes.length}`);

  // ---- reading with the parser, tap a word, add a non-list key word ----
  await go('/read');
  await p.locator('.conv-row button.link').nth(8).click();
  const parsed = await p.waitForSelector('text=Analysed with the full parser', { timeout: 90000 }).then(() => true).catch(() => false);
  ok('Reader loads the analyzer and full dictionary', parsed);
  await p.locator('.interactive .tok-new').first().click();
  ok('Tapping a word shows its meaning', (await text('.word-popup')).length > 10);
  const mine = p.locator('.ex-row button.link:has-text("+ review")');
  const before = await mine.count();
  if (before) { await mine.last().click(); await p.waitForTimeout(1500); }
  ok('Key words outside the study list can be added to reviews', before === 0 || (await p.locator('.ex-row:has-text("✓ in reviews")').count()) > 0);

  // ---- feed ----
  await go('/feed');
  await p.waitForSelector('.feed-item', { timeout: 30000 });
  await click('button:has-text("Understood")');
  ok('Feed shows sentences and records them', /read so far/.test(await text()));

  // ---- conversation role-play ----
  await go('/converse');
  await p.locator('.conv-row button.link').first().click();
  await click('button:has-text("Role-play")');
  await p.locator('button', { hasText: /^Play / }).first().click();
  for (let i = 0; i < 4; i++) {
    const inp = p.locator('.dialogue input.answer');
    if (await inp.count()) { await inp.fill('konnichiha'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
    await click('.dialogue button:has-text("Next")');
  }
  ok('Role-play scores a typed line against the model', /like the model|line \d/.test(await text()));

  // ---- composition ----
  await go('/compose');
  await p.locator('.conv-row button.link').first().click();
  await p.fill('.compose-area', 'はじめまして。エマです。イギリスから来た。日本語を勉強しています。料理が好きです。');
  await click('button:has-text("Check my writing")');
  await p.waitForSelector('.findings', { timeout: 90000 });
  ok('Composition feedback flags the mixed style', /Mixed styles/.test(await text('.findings')));

  // ---- fluency ----
  await go('/fluency');
  await click('button:has-text("Start reading")'); await p.waitForTimeout(1200); await click('button:has-text("Done")');
  for (let i = 0; i < 3; i++) await p.locator('.tf-row').nth(i).locator('button').first().click().catch(() => {});
  await click('button:has-text("Check")');
  ok('Speed reading measures characters per minute', /characters per minute/.test(await text()));
  await p.locator('button', { hasText: '4/3/2 talk' }).click();
  await click('button:has-text("Start round 1")'); await p.waitForTimeout(1500); await click('button:has-text("Finish early")');
  ok('4/3/2 talk records a round', (await p.locator('audio').count()) > 0);

  // ---- mock exam ----
  await go('/mock');
  await click('button:has-text("Start N5")'); await click('button:has-text("Begin")');
  const total = await p.locator('.qnav button').count();
  for (let i = 0; i < total; i++) { await p.locator('.mock-q .option').first().click(); if (i + 1 < total) await click('button:has-text("Next →")'); }
  await click('button:has-text("Finish part")');
  ok('Mock JLPT section completes and moves to the next part', /文法|Grammar/.test(await text()));

  // ---- handwriting: trace the stroke paths of あ onto the pad ----
  await go('/write');
  const pad = p.locator('canvas, svg.drawpad, .drawpad').first();
  if (await pad.count()) {
    const box = await pad.boundingBox();
    const strokes = await p.evaluate(async () => (await (await fetch('/data/strokes-6.json')).json())['あ']);
    for (const d of strokes ?? []) {
      const pts = await p.evaluate((d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('d', d); const L = s.getTotalLength(); return Array.from({ length: 12 }, (_, i) => { const q = s.getPointAtLength((L * i) / 11); return [q.x, q.y]; }); }, d);
      await p.mouse.move(box.x + (pts[0][0] / 109) * box.width, box.y + (pts[0][1] / 109) * box.height); await p.mouse.down();
      for (const [x, y] of pts) await p.mouse.move(box.x + (x / 109) * box.width, box.y + (y / 109) * box.height, { steps: 3 });
      await p.mouse.up(); await p.waitForTimeout(150);
    }
    ok('Handwriting pad grades traced strokes', /✓|well|correct|great|stroke/i.test(await text()));
  } else ok('Handwriting pad present', false);

  // ---- typing, conjugation, speaking, dictionary ----
  await go('/type');
  ok('Typing page loads', /Typing/.test(await text()));
  await go('/conjugate');
  const conj = p.locator('input.answer').first();
  if (await conj.count()) { await conj.fill('tabemasu'); await p.keyboard.press('Enter'); }
  ok('Conjugation drill checks an answer', /正解|Not quite|Incorrect|✓|✗|rule/i.test(await text()));
  await go('/speak');
  ok('Speaking page loads', /Shadowing|Speaking/.test(await text()));
  await go('/dictionary?q=' + encodeURIComponent('猫'));
  await p.waitForSelector('text=Full dictionary (JMdict)', { timeout: 60000 }).catch(() => {});
  ok('Dictionary finds words in the study list and the full JMdict', (await p.locator('.dict-row').count()) > 3);

  // ---- reviews: wrong typed answer explains itself; grammar answered with furigana ----
  const now = Date.now();
  const card = (id) => ({ id, due: now - 3600e3, stability: 10, difficulty: 5, elapsed_days: 10, scheduled_days: 10, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: now - 10 * 864e5, added: now - 30 * 864e5 });
  const backup = { state: { cards: Object.fromEntries(['vocab:学校|がっこう:reading', 'grammar:g5:は:cloze'].map((i) => [i, card(i)])), revlog: {} } };
  fs.writeFileSync('/tmp/e2e-backup.json', JSON.stringify(backup));
  await go('/settings');
  await p.setInputFiles('input[type=file]', '/tmp/e2e-backup.json');
  await p.waitForSelector('text=Backup restored');
  await p.waitForTimeout(800);
  await go('/study?mode=reviews');
  let sawWhy = false, sawFurigana = false;
  for (let i = 0; i < 3; i++) {
    const tag = await text('.review-card .tag');
    if (/Grammar/.test(tag)) sawFurigana = (await p.locator('.review-card .prompt ruby').count()) > 0;
    const inp = p.locator('.review-card input.answer');
    if (await inp.count()) { await inp.fill(/Reading/.test(tag) ? 'gakou' : 'mo'); await p.keyboard.press('Enter'); await p.waitForTimeout(300); if (await p.locator('.why-wrong').count()) sawWhy = true; }
    else if (await click('.review-card .option')) { /* picked */ }
    await click('.grades button:nth-child(1)'); await p.waitForTimeout(300);
  }
  ok('A wrong reading is explained (small っ)', sawWhy);
  ok('Grammar review prompts show furigana', sawFurigana);

  // ---- settings: export, reset ----
  await go('/settings');
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Export backup")')]);
  ok('Export produces a backup file', !!(await download.suggestedFilename()).match(/backup.*\.json/));
  await click('button:has-text("Reset everything")');
  ok('Reset clears progress', /Progress reset/.test(await text()));

  // ---- render sweep: every lesson, exam and a spread of units, dictionary entries, every passage/dialogue/task ----
  const ids = await p.evaluate(async () => {
    const vocab = await (await fetch('/data/vocab.json')).json();
    const kanji = await (await fetch('/data/kanji.json')).json();
    const units = await (await fetch('/data/units.json')).json();
    return { words: vocab.filter((_, i) => i % 80 === 0).map((v) => v.w.split(/;\s*/)[0]), kanji: kanji.filter((_, i) => i % 44 === 0).map((k) => k.c), units: units.filter((_, i) => i % 12 === 0).map((u) => u.id) };
  });
  const errorsBefore = errors.length;
  let empty = [];
  const check = async (what) => { const t = await text(); if (t.length < 40 || /Page not found|not found\.|Something went wrong/i.test(t)) empty.push(what); };
  await go('/guide');
  const lessonLinks = await p.locator('a[href^="/guide/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  for (const h of lessonLinks) { await go(h); await check(h); }
  ok('Every Guide lesson renders', lessonLinks.length >= 39 && empty.length === 0, `${lessonLinks.length} lessons${empty.length ? `; empty: ${empty.join(', ')}` : ''}`);
  empty = [];
  for (const u of [...ids.units, 'exam-6', 'exam-5', 'exam-4', 'exam-3', 'exam-2', 'exam-1', 'kana-h1', 'kana-k7']) { await go(`/unit/${u}`); await check(u); }
  ok('Units and level exams render (locked ones say so)', empty.length === 0, empty.join(', '));
  empty = [];
  await go('/dictionary');
  for (const w of [...ids.words, ...ids.kanji]) {
    await p.fill('.page input', w);
    await p.waitForTimeout(250);
    const row = p.locator('.dict-row').first();
    if (await row.count()) { await row.click(); await p.waitForTimeout(250); }
    if ((await text('.dict-detail')).length < 60) empty.push(w);
  }
  ok('Dictionary entries render with details', empty.length <= 2, `${ids.words.length + ids.kanji.length} entries${empty.length ? `; thin: ${empty.join(' ')}` : ''}`);
  await go('/read');
  const passages = await p.locator('.conv-row button.link').count();
  for (let i = 0; i < passages; i++) { await go('/read'); await p.locator('.conv-row button.link').nth(i).click(); await p.waitForSelector('.interactive .tok', { timeout: 60000 }); }
  await go('/converse');
  const dialogues = await p.locator('.conv-row button.link').count();
  for (let i = 0; i < dialogues; i++) { await go('/converse'); await p.locator('.conv-row button.link').nth(i).click(); await click('button:has-text("Role-play")'); await p.locator('button', { hasText: /^Play / }).last().click(); await p.waitForTimeout(150); }
  await go('/compose');
  const prompts = await p.locator('.conv-row button.link').count();
  for (let i = 0; i < prompts; i++) { await go('/compose'); await p.locator('.conv-row button.link').nth(i).click(); await click('button:has-text("Show model answer")'); }
  for (const l of [5, 4, 3, 2, 1]) { await go('/mock'); await click(`button:has-text("Start N${l}")`); await click('button:has-text("Begin")'); if (!(await p.locator('.mock-q .option').count())) empty.push(`mock N${l}`); }
  ok('Every passage, dialogue, composition task and mock level opens', passages === 10 && dialogues === 12 && prompts === 10 && !empty.some((e) => e.startsWith('mock')), `${passages} passages, ${dialogues} dialogues, ${prompts} tasks`);
  ok('The sweep raised no errors', errors.length === errorsBefore, errors.slice(errorsBefore, errorsBefore + 3).join(' | '));

  // ---- every review-card type renders and can be answered ----
  {
    const now = Date.now();
    // one card per item: the app shows only one card of an item per day (sibling burying)
    const types = ['vocab:学校|がっこう:meaning', 'vocab:先生|せんせい:reading', 'vocab:食べる|たべる:listen', 'vocab:見る|みる:produce', 'vocab:起きる|おきる:conj', 'vocab:CONTEXT:context', 'kanji:日:meaning', 'kanji:月:write', 'kana:あ:read', 'kana:い:write', 'grammar:g5:は:cloze', 'grammar:g5:い-adjectives:cloze', 'word:zz9:meaning', 'word:zz8:reading'];
    const card = (id) => ({ id, due: now - 3600e3, stability: 10, difficulty: 5, elapsed_days: 10, scheduled_days: 10, learning_steps: 0, reps: 3, lapses: 0, state: 2, last_review: now - 10 * 864e5, added: now - 30 * 864e5 });
    const word = (id, w, r) => ({ id, w, r, m: 'to entrust', pos: 'v1', readings: [r], forms: [w], sentence: `{相手|あいて}に⟦${w}⟧。`, at: now });
    const mined = { zz9: word('zz9', '委ねる', 'ゆだねる'), zz8: word('zz8', '託す', 'たくす') };
    const ctxWord = await p.evaluate(async () => { const v = await (await fetch('/data/vocab.json')).json(); const d = await (await fetch('/data/dict-5.json')).json(); return v.find((x) => x.l === 5 && d[x.id]?.x?.some((e) => e[5] === x.w))?.id; });
    types[types.indexOf('vocab:CONTEXT:context')] = `vocab:${ctxWord}:context`;
    fs.writeFileSync('/tmp/e2e-cards.json', JSON.stringify({ state: { cards: Object.fromEntries(types.map((i) => [i, card(i)])), revlog: {}, mined } }));
    await go('/settings');
    await p.setInputFiles('input[type=file]', '/tmp/e2e-cards.json');
    await p.waitForSelector('text=Backup restored');
    await p.waitForTimeout(800);
    await go('/study?mode=reviews');
    const seen = new Set();
    for (let i = 0; i < 30; i++) {
      if (!(await p.locator('.review-card').count())) break;
      seen.add(await text('.review-card .tag'));
      if (await click('button:has-text("I don\'t remember")')) { await click('.grades button:nth-child(3)'); continue; }
      const opt = p.locator('.review-card .option');
      if (await opt.count()) await opt.first().click();
      else if (await p.locator('.review-card input.answer').count()) { await p.locator('.review-card input.answer').fill('a'); await p.keyboard.press('Enter'); }
      else await click('button:has-text("Show answer")');
      await p.waitForTimeout(150);
      await click('.grades button:nth-child(3)');
      await p.waitForTimeout(200);
    }
    const tags = [...seen].map((t) => t.split(' ')[0]);
    ok('Every review-card type renders and is answered', ['Vocab', 'Reading', 'Listening', 'Say', 'Conjugate', 'In', 'Kanji', 'Write', 'Kana', 'Grammar', 'Word'].every((t) => tags.includes(t)), [...seen].join(', '));
  }

  // ---- offline ----
  await go('/'); await p.waitForTimeout(4000);
  await ctx.setOffline(true);
  let offline = 0;
  for (const u of ['/', '/read', '/feed', '/mock', '/converse', '/dictionary']) { await go(u); if ((await text()).length > 50) offline++; }
  ok('Pages work offline', offline === 6, `${offline}/6`);
  await ctx.setOffline(false);

  // ---- accessibility basics and load time on every page ----
  const ALL_PAGES = ['/', '/path', '/guide', '/unit/kana-h1', '/unit/exam-5', '/study', '/practice', '/write', '/type', '/conjugate', '/speak', '/read', '/mock', '/feed', '/converse', '/compose', '/fluency', '/dictionary', '/settings'];
  const unnamed = [], slow = [];
  for (const u of ALL_PAGES) {
    const t0 = Date.now();
    await p.goto(URL0 + u); await p.locator('.page').first().waitFor({ timeout: 10000 }).catch(() => {});
    const ms = Date.now() - t0;
    if (ms > 3000) slow.push(`${u} ${ms}ms`);
    await p.waitForTimeout(400);
    const bad = await p.evaluate(() => {
      const out = [];
      const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.getAttribute('alt') || '').trim();
      for (const el of document.querySelectorAll('button, a[href], [role=button]')) if (!name(el) && !el.querySelector('img[alt]')) out.push(el.outerHTML.slice(0, 80));
      for (const el of document.querySelectorAll('input:not([type=hidden]), textarea, select')) {
        const labelled = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('title') || el.closest('label') || (el.id && document.querySelector(`label[for="${el.id}"]`));
        if (!labelled) out.push(el.outerHTML.slice(0, 80));
      }
      for (const el of document.querySelectorAll('img:not([alt])')) out.push(el.outerHTML.slice(0, 80));
      const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
      for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) out.push(`duplicate id ${id}`);
      return out;
    });
    for (const b of bad) unnamed.push(`${u}: ${b}`);
  }
  ok('Every button, link and field has a name; no duplicate ids', unnamed.length === 0, unnamed.slice(0, 6).join(' | '));
  ok('Every page loads within 3 s', slow.length === 0, slow.join(', '));

  // ---- keyboard: a review can be answered without the mouse ----
  await go('/practice');
  await click('button:has-text("Numbers & counters")') || await click('text=Numbers & counters');
  await p.waitForTimeout(300);
  let kb = 0;
  for (let i = 0; i < 4; i++) {
    const inp = p.locator('input.answer:not([readonly])');
    if (await inp.count()) { await inp.first().focus(); await p.keyboard.type('1'); await p.keyboard.press('Enter'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(150); kb++; continue; }
    const opts = p.locator('.options .option:not([disabled])');
    if (await opts.count()) { await p.keyboard.press('1'); await p.waitForTimeout(150); await p.keyboard.press('Enter'); await p.waitForTimeout(150); kb++; }
  }
  const tabbed = await p.evaluate(() => document.activeElement?.tagName);
  await p.keyboard.press('Tab');
  const focusable = await p.evaluate(() => document.activeElement && document.activeElement !== document.body);
  ok('Practice questions can be answered from the keyboard', kb >= 3 && focusable, `${kb} answered, focus ${tabbed}`);

  // ---- phone layout: nothing wider than the screen, on every page and mid-session ----
  await p.setViewportSize({ width: 390, height: 844 });
  let overflow = [];
  const wide = () => p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = [];
    if (document.documentElement.scrollWidth > W + 2) out.push(`page ${document.documentElement.scrollWidth}px`);
    for (const el of document.querySelectorAll('.page *')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.right > W + 2 && getComputedStyle(el).position !== 'fixed' && !el.closest('[style*="overflow"], .scroll, pre, table, .table-wrap')) { out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} → ${Math.round(r.right)}px`); if (out.length > 2) break; }
    }
    return out;
  });
  for (const u of [...ALL_PAGES, '/guide/how-japanese-works', '/dictionary?q=%E9%A3%9F%E3%81%B9%E3%82%8B']) { await go(u); for (const w of await wide()) overflow.push(`${u} ${w}`); }
  // mid-session screens: a practice question per mode, a review card, a mock section
  for (const mode of ['Daily mix', 'Real sentences', 'Grammar & conjugation', 'Kanji & readings', 'Listening', 'Numbers & counters']) {
    await go('/practice'); await click(`button:has-text("${mode}")`) || await click(`text=${mode}`); await p.waitForTimeout(300);
    for (const w of await wide()) overflow.push(`practice ${mode} ${w}`);
  }
  await go('/study?mode=reviews'); for (const w of await wide()) overflow.push(`review ${w}`);
  await go('/mock'); await click('.page button.primary'); await p.waitForTimeout(400); for (const w of await wide()) overflow.push(`mock ${w}`);
  ok('No horizontal overflow on a phone (every page and mid-session)', overflow.length === 0, overflow.slice(0, 6).join(', '));
} catch (e) {
  ok('e2e run finished', false, e.message);
} finally {
  await browser.close();
  try { process.kill(-server.pid); } catch { /* already gone */ }
}
ok('No page or console errors', errors.length === 0, errors.slice(0, 5).join(' | '));
const failed = results.filter((r) => r[0] === 'FAIL').length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
