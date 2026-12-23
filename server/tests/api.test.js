import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/memoryStore.js';
import { BookService } from '../src/services/bookService.js';
import { createAssistant } from '../src/services/assistant/index.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  const service = new BookService(new MemoryStore(), createAssistant({ aiProvider: 'local' }));
  const app = createApp(service, {
    config: { clientOrigins: ['http://localhost:5173'] },
    storeMode: 'memory',
  });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return { status: response.status, body: await response.json() };
}

test('health reports store mode and honest assistant label', async () => {
  const { status, body } = await request('/api/health');
  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.store, 'memory');
  assert.equal(body.assistant.isAiModel, false);
  assert.match(body.assistant.label, /not real AI/i);
});

test('full book + chapter flow over HTTP', async () => {
  const created = await request('/api/books', {
    method: 'POST',
    body: JSON.stringify({ title: 'API Draft', category: 'Fantasy', targetWordCount: 100 }),
  });
  assert.equal(created.status, 201);
  const bookId = created.body.book.id;

  const chapter = await request(`/api/books/${bookId}/chapters`, {
    method: 'POST',
    body: JSON.stringify({ title: 'Chapter One', body: 'Once upon a test run.' }),
  });
  assert.equal(chapter.status, 201);
  assert.equal(chapter.body.chapter.wordCount, 5);

  const progress = await request(`/api/books/${bookId}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ chapterId: chapter.body.chapter.id }),
  });
  assert.equal(progress.body.book.readingProgress, 100);

  const listed = await request('/api/books?search=API%20Draft&category=Fantasy');
  assert.equal(listed.body.books.length, 1);

  const removed = await request(`/api/books/${bookId}`, { method: 'DELETE' });
  assert.equal(removed.body.deleted, true);

  const missing = await request(`/api/books/${bookId}`);
  assert.equal(missing.status, 404);
});

test('assistant outline endpoint labels itself as local templates', async () => {
  const { status, body } = await request('/api/assistant/outline', {
    method: 'POST',
    body: JSON.stringify({ title: 'Outline Me', genre: 'Fantasy', chapterCount: 5 }),
  });
  assert.equal(status, 200);
  assert.equal(body.outline.isAiModel, false);
  assert.equal(body.outline.chapters.length, 5);
});

test('validation errors return 400 with a message', async () => {
  const { status, body } = await request('/api/books', {
    method: 'POST',
    body: JSON.stringify({ category: 'Fiction' }),
  });
  assert.equal(status, 400);
  assert.match(body.error, /title is required/);
});
