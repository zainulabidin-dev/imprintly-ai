import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../src/store/memoryStore.js';
import { BookService } from '../src/services/bookService.js';
import { createAssistant } from '../src/services/assistant/index.js';
import { countWords } from '../src/utils/text.js';

function makeService() {
  return new BookService(new MemoryStore(), createAssistant({ aiProvider: 'local' }));
}

test('seed sample books are labelled as samples', async () => {
  const service = makeService();
  const books = await service.listBooks();
  assert.ok(books.length >= 3);
  assert.ok(books.every((book) => book.isSample === true));
  assert.ok(books.every((book) => book.chapterCount > 0 && book.totalWords > 0));
});

test('create, search and category-filter books', async () => {
  const service = makeService();
  const created = await service.createBook({
    title: 'Harbour Lights',
    author: 'Test Writer',
    category: 'Romance',
    description: 'A ferry, a lighthouse, a second chance.',
    targetWordCount: 1000,
  });
  assert.equal(created.isSample, false);
  assert.equal(created.chapterCount, 0);

  const bySearch = await service.listBooks({ search: 'harbour' });
  assert.deepEqual(bySearch.map((b) => b.id), [created.id]);

  const byCategory = await service.listBooks({ category: 'Romance' });
  assert.ok(byCategory.some((b) => b.id === created.id));
  assert.ok(byCategory.every((b) => b.category === 'Romance'));

  const noMatch = await service.listBooks({ search: 'zzz-no-such-book' });
  assert.equal(noMatch.length, 0);
});

test('validation rejects missing title and unknown category', async () => {
  const service = makeService();
  await assert.rejects(() => service.createBook({ title: '  ' }), /title is required/);
  await assert.rejects(
    () => service.createBook({ title: 'X', category: 'Astrology' }),
    /category must be one of/,
  );
  await assert.rejects(() => service.getBook('missing-id'), /Book not found/);
});

test('chapters: add, edit, word count, reorder, delete', async () => {
  const service = makeService();
  const book = await service.createBook({ title: 'Draft One', targetWordCount: 10 });

  const first = await service.addChapter(book.id, { title: 'One', body: 'five words live in here' });
  const second = await service.addChapter(book.id, { title: 'Two', body: 'three more words' });
  assert.equal(first.chapter.wordCount, 5);
  assert.equal(second.book.totalWords, 8);
  assert.equal(second.book.writingProgress, 80);

  const edited = await service.updateChapter(book.id, first.chapter.id, {
    body: 'now exactly seven words are written here',
  });
  assert.equal(edited.chapter.wordCount, 7);

  const reordered = await service.reorderChapters(book.id, [second.chapter.id, first.chapter.id]);
  assert.deepEqual(
    reordered.chapters.map((c) => c.title),
    ['Two', 'One'],
  );
  await assert.rejects(
    () => service.reorderChapters(book.id, [first.chapter.id]),
    /list every chapter id exactly once/,
  );

  const afterDelete = await service.deleteChapter(book.id, second.chapter.id);
  assert.equal(afterDelete.book.chapterCount, 1);
  await assert.rejects(() => service.deleteChapter(book.id, 'nope'), /Chapter not found/);
});

test('reading progress follows the marked chapter', async () => {
  const service = makeService();
  const [sample] = await service.listBooks({ search: 'Lantern' });
  assert.equal(sample.readingProgress, 0);
  const lastChapter = sample.chapters[sample.chapters.length - 1];
  const updated = await service.setReadingProgress(sample.id, lastChapter.id);
  assert.equal(updated.readingProgress, 100);
  const reset = await service.setReadingProgress(sample.id, null);
  assert.equal(reset.readingProgress, 0);
});

test('local template assistant is honest and uses the writer inputs', async () => {
  const service = makeService();
  const outline = await service.generateOutline({
    title: 'The Glass Observatory',
    genre: 'Mystery',
    premise: 'An astronomer finds a star chart that predicts crimes.',
    audience: 'adult mystery readers',
    chapterCount: 6,
  });
  assert.equal(outline.provider, 'local-template');
  assert.equal(outline.isAiModel, false);
  assert.match(outline.label, /not real AI/i);
  assert.match(outline.disclaimer, /No AI model was used/);
  assert.equal(outline.chapters.length, 6);
  assert.ok(outline.chapters[0].prompt.includes('star chart that predicts crimes'));
  assert.ok(outline.chapters[0].prompt.includes('adult mystery readers'));

  // Chapter count is clamped to a sane range.
  const clamped = await service.generateOutline({ title: 'Big', chapterCount: 500 });
  assert.equal(clamped.chapters.length, 30);
});

test('unknown AI provider falls back to local templates with a notice', async () => {
  const service = new BookService(
    new MemoryStore(),
    createAssistant({ aiProvider: 'some-future-ai' }),
  );
  const outline = await service.generateOutline({ title: 'Fallback Test' });
  assert.equal(outline.provider, 'local-template');
  assert.match(outline.notice, /not available in this build/);
});

test('countWords handles empty and messy whitespace', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('  one\n two\tthree  '), 3);
});
