import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/memoryStore.js';
import { BookService } from '../src/services/bookService.js';
import { createAssistant } from '../src/services/assistant/index.js';
import { createApp } from '../src/app.js';
import { readingTimeMinutes, slugifyFilename } from '../src/utils/text.js';

const makeService = () =>
  new BookService(new MemoryStore({ seed: false }), createAssistant({ aiProvider: 'local' }));

test('reading time: 200 wpm, ceil, zero stays zero', () => {
  assert.equal(readingTimeMinutes(0), 0);
  assert.equal(readingTimeMinutes(1), 1);
  assert.equal(readingTimeMinutes(200), 1);
  assert.equal(readingTimeMinutes(401), 3);
});

test('slugifyFilename strips unsafe characters', () => {
  assert.equal(slugifyFilename('My Book: A/B? "Draft"'), 'my-book-a-b-draft');
  assert.equal(slugifyFilename('!!!'), 'manuscript');
});

test('serialize adds reading-time and average-chapter stats', async () => {
  const service = makeService();
  const book = await service.createBook({
    title: 'Stats Book',
    chapters: [
      { title: 'One', body: Array(300).fill('word').join(' ') },
      { title: 'Two', body: Array(100).fill('word').join(' ') },
    ],
  });
  assert.equal(book.totalWords, 400);
  assert.equal(book.readingTimeMinutes, 2);
  assert.equal(book.averageChapterWords, 200);
  assert.equal(book.chapters[0].readingTimeMinutes, 2);
});

test('exportManuscript markdown and text include metadata, stats, chapters in order', async () => {
  const service = makeService();
  const book = await service.createBook({
    title: 'The Ferry!',
    author: 'Test Author',
    description: 'A crossing.',
    chapters: [
      { title: 'Departure', body: 'The boat left.' },
      { title: 'Arrival', body: '' },
    ],
  });
  const md = await service.exportManuscript(book.id, 'md');
  assert.equal(md.filename, 'the-ferry.md');
  assert.match(md.contentType, /text\/markdown/);
  assert.match(md.content, /^# The Ferry!/);
  assert.match(md.content, /by Test Author/);
  assert.match(md.content, /2 chapters · 3 words · ~1 min read/);
  assert.ok(md.content.indexOf('## 1. Departure') < md.content.indexOf('## 2. Arrival'));
  assert.match(md.content, /still blank/);

  const txt = await service.exportManuscript(book.id, 'text');
  assert.equal(txt.filename, 'the-ferry.txt');
  assert.match(txt.content, /1\. Departure/);
  assert.doesNotMatch(txt.content, /^# /m);
});

test('exportManuscript rejects bad format and missing book', async () => {
  const service = makeService();
  const book = await service.createBook({ title: 'X' });
  await assert.rejects(() => service.exportManuscript(book.id, 'pdf'), /format must be/);
  await assert.rejects(() => service.exportManuscript('nope', 'md'), /Book not found/);
});

// HTTP download headers
let server;
let baseUrl;
before(async () => {
  const app = createApp(makeService(), {
    config: { clientOrigins: ['http://localhost:5173'] },
    storeMode: 'memory',
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('GET /api/books/:id/export downloads an attachment', async () => {
  const created = await fetch(`${baseUrl}/api/books`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Download Me', chapters: [{ title: 'C1', body: 'Hello world.' }] }),
  }).then((r) => r.json());
  const res = await fetch(`${baseUrl}/api/books/${created.book.id}/export?format=txt`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition'), /attachment; filename="download-me\.txt"/);
  assert.match(res.headers.get('content-type'), /text\/plain/);
  assert.match(await res.text(), /Hello world\./);

  const bad = await fetch(`${baseUrl}/api/books/${created.book.id}/export?format=epub`);
  assert.equal(bad.status, 400);
});
