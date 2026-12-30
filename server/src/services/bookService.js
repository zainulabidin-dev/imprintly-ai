import { countWords, slugId, clampPercent, readingTimeMinutes, slugifyFilename } from '../utils/text.js';
import {
  NotFoundError,
  ValidationError,
  validateBookInput,
  validateChapterInput,
  validateOutlineInput,
} from '../utils/validation.js';

const nowIso = () => new Date().toISOString();

/**
 * Business logic for books, chapters, progress and the drafting assistant.
 * Transport-agnostic (no Express imports) so it is unit-testable against
 * the in-memory store.
 */
export class BookService {
  constructor(store, assistant) {
    this.store = store;
    this.assistant = assistant; // { provider, notice }
  }

  /** Add derived fields the UI needs: word counts and progress. */
  serialize(book) {
    const chapters = (book.chapters || []).map((chapter, index) => ({
      ...chapter,
      position: index + 1,
      wordCount: countWords(chapter.body),
    })).map((c) => ({ ...c, readingTimeMinutes: readingTimeMinutes(c.wordCount) }));
    const totalWords = chapters.reduce((sum, chapter) => sum + chapter.wordCount, 0);
    const writingProgress = book.targetWordCount
      ? clampPercent((totalWords / book.targetWordCount) * 100)
      : chapters.length
        ? clampPercent((chapters.filter((c) => c.wordCount > 0).length / chapters.length) * 100)
        : 0;
    const readingIndex = chapters.findIndex((c) => c.id === book.readingChapterId);
    const readingProgress =
      readingIndex >= 0 && chapters.length
        ? clampPercent(((readingIndex + 1) / chapters.length) * 100)
        : 0;
    return {
      ...book,
      chapters,
      chapterCount: chapters.length,
      totalWords,
      readingTimeMinutes: readingTimeMinutes(totalWords),
      averageChapterWords: chapters.length ? Math.round(totalWords / chapters.length) : 0,
      writingProgress,
      readingProgress,
    };
  }

  async listBooks({ search = '', category = '' } = {}) {
    const books = await this.store.listBooks();
    const query = String(search).trim().toLowerCase();
    return books
      .filter((book) => !category || book.category === category)
      .filter(
        (book) =>
          !query ||
          [book.title, book.author, book.description, book.category]
            .join(' ')
            .toLowerCase()
            .includes(query),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((book) => this.serialize(book));
  }

  async getBook(id) {
    const book = await this.store.getBook(id);
    if (!book) throw new NotFoundError('Book not found');
    return this.serialize(book);
  }

  async createBook(input) {
    const fields = validateBookInput(input);
    const timestamp = nowIso();
    const book = {
      id: slugId('book'),
      ...fields,
      author: fields.author || 'Unknown author',
      description: fields.description || '',
      isSample: false,
      readingChapterId: null,
      chapters: [],
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    // Optional starter chapters (e.g. from an assistant outline).
    if (Array.isArray(input.chapters)) {
      book.chapters = input.chapters.slice(0, 60).map((chapter) => {
        const valid = validateChapterInput(chapter);
        return { id: slugId('chapter'), ...valid, createdAt: timestamp, updatedAt: timestamp };
      });
    }
    return this.serialize(await this.store.createBook(book));
  }

  async updateBook(id, input) {
    const existing = await this.store.getBook(id);
    if (!existing) throw new NotFoundError('Book not found');
    const fields = validateBookInput(input, { partial: true });
    const updated = { ...existing, ...fields, updatedAt: nowIso() };
    return this.serialize(await this.store.updateBook(id, updated));
  }

  async deleteBook(id) {
    const deleted = await this.store.deleteBook(id);
    if (!deleted) throw new NotFoundError('Book not found');
    return { id, deleted: true };
  }

  async #mutateBook(id, mutate) {
    const existing = await this.store.getBook(id);
    if (!existing) throw new NotFoundError('Book not found');
    const updated = mutate(structuredClone(existing));
    updated.updatedAt = nowIso();
    return this.serialize(await this.store.updateBook(id, updated));
  }

  async addChapter(bookId, input) {
    const fields = validateChapterInput(input);
    const timestamp = nowIso();
    const chapter = { id: slugId('chapter'), ...fields, createdAt: timestamp, updatedAt: timestamp };
    const book = await this.#mutateBook(bookId, (draft) => {
      draft.chapters.push(chapter);
      return draft;
    });
    return { book, chapter: book.chapters.find((c) => c.id === chapter.id) };
  }

  async updateChapter(bookId, chapterId, input) {
    const fields = validateChapterInput(input, { partial: true });
    let found = false;
    const book = await this.#mutateBook(bookId, (draft) => {
      const chapter = draft.chapters.find((c) => c.id === chapterId);
      if (!chapter) throw new NotFoundError('Chapter not found');
      Object.assign(chapter, fields, { updatedAt: nowIso() });
      found = true;
      return draft;
    });
    if (!found) throw new NotFoundError('Chapter not found');
    return { book, chapter: book.chapters.find((c) => c.id === chapterId) };
  }

  async deleteChapter(bookId, chapterId) {
    const book = await this.#mutateBook(bookId, (draft) => {
      const before = draft.chapters.length;
      draft.chapters = draft.chapters.filter((c) => c.id !== chapterId);
      if (draft.chapters.length === before) throw new NotFoundError('Chapter not found');
      if (draft.readingChapterId === chapterId) draft.readingChapterId = null;
      return draft;
    });
    return { book, deletedChapterId: chapterId };
  }

  async reorderChapters(bookId, orderedIds) {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      throw new ValidationError('orderedIds must be a non-empty array of chapter ids');
    }
    const book = await this.#mutateBook(bookId, (draft) => {
      const byId = new Map(draft.chapters.map((c) => [c.id, c]));
      if (orderedIds.length !== draft.chapters.length || orderedIds.some((id) => !byId.has(id))) {
        throw new ValidationError('orderedIds must list every chapter id exactly once');
      }
      if (new Set(orderedIds).size !== orderedIds.length) {
        throw new ValidationError('orderedIds must not contain duplicates');
      }
      draft.chapters = orderedIds.map((id) => byId.get(id));
      return draft;
    });
    return book;
  }

  async setReadingProgress(bookId, chapterId) {
    const book = await this.#mutateBook(bookId, (draft) => {
      if (chapterId !== null && !draft.chapters.some((c) => c.id === chapterId)) {
        throw new NotFoundError('Chapter not found');
      }
      draft.readingChapterId = chapterId;
      return draft;
    });
    return book;
  }

  /** Manuscript export as Markdown or plain text. Returns {filename, contentType, content}. */
  async exportManuscript(id, format = 'md') {
    const normalized = String(format || 'md').toLowerCase();
    const kind = { md: 'md', markdown: 'md', txt: 'txt', text: 'txt' }[normalized];
    if (!kind) throw new ValidationError('format must be "md" (Markdown) or "txt" (plain text)');
    const book = await this.getBook(id); // throws NotFoundError
    const stats = `${book.chapterCount} chapter${book.chapterCount === 1 ? '' : 's'} · ${book.totalWords.toLocaleString('en')} words · ~${book.readingTimeMinutes} min read`;
    const meta = [book.author && `by ${book.author}`, book.category, book.status].filter(Boolean).join(' · ');
    let content;
    if (kind === 'md') {
      const lines = [`# ${book.title}`, '', meta, '', `_${stats}_`, ''];
      if (book.description) lines.push(book.description, '');
      if (book.isSample) lines.push('> Sample / demo book exported from Imprintly AI.', '');
      for (const ch of book.chapters) {
        lines.push(`## ${ch.position}. ${ch.title}`, '');
        lines.push((ch.body || '').trim() || '_[This chapter is still blank.]_', '');
      }
      if (!book.chapters.length) lines.push('_No chapters yet._', '');
      content = lines.join('\n');
    } else {
      const rule = '='.repeat(Math.min(72, Math.max(12, book.title.length)));
      const lines = [book.title, rule, meta, stats, ''];
      if (book.description) lines.push(book.description, '');
      if (book.isSample) lines.push('[Sample / demo book exported from Imprintly AI]', '');
      for (const ch of book.chapters) {
        lines.push(`${ch.position}. ${ch.title}`, '-'.repeat(Math.min(72, Math.max(8, ch.title.length + 3))), '');
        lines.push((ch.body || '').trim() || '[This chapter is still blank.]', '');
      }
      if (!book.chapters.length) lines.push('No chapters yet.', '');
      content = lines.join('\n');
    }
    return {
      filename: `${slugifyFilename(book.title)}.${kind}`,
      contentType: kind === 'md' ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8',
      content,
    };
  }

  async generateOutline(input) {
    const fields = validateOutlineInput(input);
    const outline = await this.assistant.provider.generateOutline(fields);
    return { ...outline, notice: outline.notice || this.assistant.notice };
  }
}
