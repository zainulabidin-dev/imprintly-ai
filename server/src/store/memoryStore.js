import { seedBooks } from './seedBooks.js';

const clone = (value) => structuredClone(value);

/**
 * In-memory repository. Zero-setup demo mode; data resets on restart.
 * Implements the same interface as MongoStore:
 *   listBooks, getBook, createBook, updateBook, deleteBook
 * Chapters are embedded in the book document, so chapter edits are
 * persisted by updating the whole book through updateBook.
 */
export class MemoryStore {
  constructor({ seed = true } = {}) {
    this.books = new Map();
    if (seed) {
      for (const book of seedBooks) this.books.set(book.id, clone(book));
    }
  }

  async listBooks() {
    return [...this.books.values()].map(clone);
  }

  async getBook(id) {
    const book = this.books.get(id);
    return book ? clone(book) : null;
  }

  async createBook(book) {
    this.books.set(book.id, clone(book));
    return clone(book);
  }

  async updateBook(id, book) {
    if (!this.books.has(id)) return null;
    this.books.set(id, clone(book));
    return clone(book);
  }

  async deleteBook(id) {
    return this.books.delete(id);
  }
}
