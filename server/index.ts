// API server for the AI features (conversation partner, graded readers, explanations).
// Keeps the Anthropic API key on the server. Run with: npm run server
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { chatReply, generateReading, explain, checkSentence, AiError } from './ai.ts';

const app = express();
app.use(express.json({ limit: '1mb' }));

let client: Anthropic | null = null;
let clientError = '';
try {
  client = new Anthropic(); // ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN, or an `ant auth login` profile
} catch (e) {
  clientError = e instanceof Error ? e.message : String(e);
}

const NO_KEY = 'AI features are off: no Anthropic API key found. Restart the server with ANTHROPIC_API_KEY set (see README).';

// Verifies credentials with a free Models API call; cached so the UI can poll it cheaply.
let health: { at: number; value: { ai: boolean; error?: string } } | null = null;
async function checkHealth() {
  if (health && Date.now() - health.at < (health.value.ai ? 10 * 60_000 : 15_000)) return health.value;
  let value: { ai: boolean; error?: string };
  if (!client) value = { ai: false, error: `${NO_KEY}${clientError ? ` (${clientError})` : ''}` };
  else {
    try {
      await client.models.retrieve('claude-opus-5-5');
      value = { ai: true };
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) value = { ai: false, error: 'The Anthropic API key was rejected. Check ANTHROPIC_API_KEY and restart the server.' };
      else if (e instanceof Anthropic.APIError) value = { ai: true }; // reachable and authenticated enough; surface real errors per request
      else value = { ai: false, error: /authentication/i.test(String(e)) ? NO_KEY : `Could not reach the Anthropic API: ${e instanceof Error ? e.message : e}` };
    }
  }
  health = { at: Date.now(), value };
  return value;
}

app.get('/api/health', async (_req, res) => {
  res.json(await checkHealth());
});

const route = (fn: (c: Anthropic, body: any) => Promise<unknown>) =>
  async (req: express.Request, res: express.Response) => {
    if (!client) return res.status(503).json({ error: 'AI is not configured: set ANTHROPIC_API_KEY on the server.' });
    try {
      res.json(await fn(client, req.body));
    } catch (e) {
      if (e instanceof AiError) return res.status(e.status).json({ error: e.message });
      if (e instanceof Anthropic.AuthenticationError) return res.status(401).json({ error: 'The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.' });
      if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'Rate limited by the Anthropic API. Wait a moment and try again.' });
      if (e instanceof Anthropic.BadRequestError) return res.status(400).json({ error: `Request rejected: ${e.message}` });
      if (e instanceof Anthropic.APIError) return res.status(502).json({ error: `Anthropic API error (${e.status ?? 'network'}): ${e.message}` });
      if (/resolve authentication/i.test(String(e))) return res.status(503).json({ error: NO_KEY });
      console.error(e);
      res.status(500).json({ error: e instanceof Error ? e.message : 'Unknown error' });
    }
  };

app.post('/api/chat', route(chatReply));
app.post('/api/reading', route(generateReading));
app.post('/api/explain', route(explain));
app.post('/api/check-sentence', route(checkSentence));

// Serve the built app in production.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => checkHealth().then((h) => console.log(`Nihongo Path server on http://localhost:${port} (AI ${h.ai ? 'enabled' : `disabled: ${h.error}`})`)));
