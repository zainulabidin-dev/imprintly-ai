import ProgressBar from './ProgressBar.jsx';
import { formatDate, formatNumber, STATUS_LABELS } from '../lib/format.js';

export default function BookCard({ book, onRead, onEdit, onDelete }) {
  return (
    <article className="book-card">
      <div className="book-cover" aria-hidden="true">
        <span className="book-cover-category">{book.category}</span>
        <span className="book-cover-title">{book.title}</span>
        <span className="book-cover-author">{book.author}</span>
      </div>
      <div className="book-card-body">
        <div className="book-card-tags">
          <span className="tag">{book.category}</span>
          <span className="tag tag-muted">{STATUS_LABELS[book.status] || book.status}</span>
          {book.isSample && <span className="tag tag-sample">Sample / demo</span>}
        </div>
        <h3>{book.title}</h3>
        <p className="book-author">by {book.author}</p>
        {book.description && <p className="book-description">{book.description}</p>}
        <p className="book-meta">
          {book.chapterCount} {book.chapterCount === 1 ? 'chapter' : 'chapters'} ·{' '}
          {formatNumber(book.totalWords)} words
          {book.targetWordCount > 0 && <> of {formatNumber(book.targetWordCount)} target</>} ·
          updated {formatDate(book.updatedAt)}
        </p>
        <ProgressBar label="Writing progress" percent={book.writingProgress} />
        <ProgressBar label="Reading progress" percent={book.readingProgress} />
        <div className="book-card-actions">
          <button type="button" className="button button-primary" onClick={() => onRead(book)}>
            Read
          </button>
          <button type="button" className="button" onClick={() => onEdit(book)}>
            Write / edit
          </button>
          <button
            type="button"
            className="button button-danger-ghost"
            onClick={() => onDelete(book)}
            aria-label={`Delete ${book.title}`}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}
