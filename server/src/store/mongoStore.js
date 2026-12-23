import mongoose from 'mongoose';
import { seedBooks } from './seedBooks.js';

const chapterSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { _id: false },
);

const bookSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    author: { type: String, default: 'Unknown author' },
    category: { type: String, default: 'Fiction' },
    description: { type: String, default: '' },
    status: { type: String, default: 'draft' },
    targetWordCount: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false },
    readingChapterId: { type: String, default: null },
    chapters: { type: [chapterSchema], default: [] },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
  },
  { versionKey: false },
);

function toBook(doc) {
  if (!doc) return null;
  const { _id, ...book } = doc.toObject ? doc.toObject() : doc;
  return book;
}

/**
 * MongoDB repository (Mongoose). Enabled by setting MONGODB_URI.
 * Same interface as MemoryStore; chapters are embedded subdocuments.
 */
export class MongoStore {
  constructor(uri) {
    this.uri = uri;
    this.Book = mongoose.models.ImprintlyBook || mongoose.model('ImprintlyBook', bookSchema);
  }

  async connect() {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(this.uri);
    }
    const count = await this.Book.countDocuments();
    if (count === 0) {
      await this.Book.insertMany(seedBooks);
    }
    return this;
  }

  async listBooks() {
    const docs = await this.Book.find().lean();
    return docs.map(toBook);
  }

  async getBook(id) {
    return toBook(await this.Book.findOne({ id }).lean());
  }

  async createBook(book) {
    return toBook(await this.Book.create(book));
  }

  async updateBook(id, book) {
    return toBook(await this.Book.findOneAndUpdate({ id }, book, { new: true }).lean());
  }

  async deleteBook(id) {
    const result = await this.Book.deleteOne({ id });
    return result.deletedCount > 0;
  }
}
