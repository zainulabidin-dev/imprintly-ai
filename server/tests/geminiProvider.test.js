import assert from 'node:assert/strict';
import test from 'node:test';
import { createGeminiProvider, generateGeminiOutline } from '../src/services/assistant/geminiProvider.js';
import { createAssistant } from '../src/services/assistant/index.js';

const config = {
  aiApiKey: 'test-key-never-real',
  aiModel: 'gemini-3.8-flash',
  aiTimeoutMs: 5000,
};
const input = {
  title: 'The Glass Orchard',
  genre: 'Mystery',
  premise: 'A botanist discovers an orchard that blooms overnight.',
  audience: 'adult mystery readers',
  chapterCount: 3,
};
const chapters = [
  { title: 'The Unseasonal Bloom', summary: 'The botanist finds the first impossible flower.', prompt: 'Open with the discovery and a physical clue.' },
  { title: 'Roots Beneath the Glass', summary: 'An old ledger links the orchard to a missing family.', prompt: 'Reveal a contradiction through a witness.' },
  { title: 'The Last Harvest', summary: 'The botanist exposes the truth and chooses what to preserve.', prompt: 'Resolve the mystery while showing the personal cost.' },
];
const okResponse = (text) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
});
const noSleep = async () => {};

test('Gemini outline request keeps the API key in a header and returns structured chapters', async () => {
  let seen;
  const fetchImpl = async (url, options) => {
    seen = { url, options };
    return okResponse(JSON.stringify({ chapters }));
  };
  const result = await generateGeminiOutline(input, config, fetchImpl, noSleep);
  assert.equal(result.provider, 'gemini');
  assert.equal(result.isAiModel, true);
  assert.equal(result.chapters.length, 3);
  assert.equal(result.chapters[0].title, chapters[0].title);
  assert.ok(!seen.url.includes(config.aiApiKey));
  assert.equal(seen.options.headers['x-goog-api-key'], config.aiApiKey);
  assert.equal(seen.options.signal instanceof AbortSignal, true);
});

test('Gemini retries a transient 503 once', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return calls === 1
      ? { ok: false, status: 503, json: async () => ({}) }
      : okResponse(JSON.stringify({ chapters }));
  };
  const result = await generateGeminiOutline(input, config, fetchImpl, noSleep);
  assert.equal(result.chapters.length, 3);
  assert.equal(calls, 2);
});

test('Gemini does not retry a permanent 400 response', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return { ok: false, status: 400, json: async () => ({}) };
  };
  await assert.rejects(
    () => generateGeminiOutline(input, config, fetchImpl, noSleep),
    /status 400/,
  );
  assert.equal(calls, 1);
});

test('invalid JSON and incorrect chapter counts are rejected', async () => {
  await assert.rejects(
    () => generateGeminiOutline(input, config, async () => okResponse('not-json'), noSleep),
    /invalid JSON/,
  );
  await assert.rejects(
    () => generateGeminiOutline(input, config, async () => okResponse(JSON.stringify({ chapters: chapters.slice(0, 2) })), noSleep),
    /unexpected chapter count/,
  );
});

test('missing API key is rejected and assistant selection remains honest', async () => {
  await assert.rejects(
    () => generateGeminiOutline(input, { ...config, aiApiKey: '' }, async () => okResponse(''), noSleep),
    /AI_API_KEY is not configured/,
  );
  const live = createAssistant({ aiProvider: 'gemini', aiApiKey: 'test-key' });
  assert.equal(live.provider.id, 'gemini');
  assert.equal(live.provider.isAiModel, true);
  const fallback = createAssistant({ aiProvider: 'gemini', aiApiKey: '' });
  assert.equal(fallback.provider.id, 'local-template');
  assert.equal(fallback.provider.isAiModel, false);
  assert.match(fallback.notice, /AI_API_KEY is missing/);
});

test('provider returns an honestly labelled local outline when Gemini is unavailable', async () => {
  const provider = createGeminiProvider(config, {
    fetchImpl: async () => { throw new Error('network unavailable'); },
    sleepImpl: noSleep,
  });
  const result = await provider.generateOutline(input);
  assert.equal(result.provider, 'local-template');
  assert.equal(result.isAiModel, false);
  assert.match(result.label, /not real AI/i);
  assert.match(result.notice, /Gemini generation failed/);
  assert.equal(result.chapters.length, 3);
});
