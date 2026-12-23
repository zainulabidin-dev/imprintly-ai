import { countWords, slugId, clampPercent } from '../utils/text.js';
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
    }));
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

  async generateOutline(input) {
    const fields = validateOutlineInput(input);
    const outline = await this.assistant.provider.generateOutline(fields);
    return { ...outline, notice: this.assistant.notice };
  }
}
