import ProgressBar from './ProgressBar.jsx';
import { formatDate, formatNumber, formatReadingTime, STATUS_LABELS } from '../lib/format.js';

export default function BookCard({ book, onRead, onEdit, onDelete, onExport }) {
  // Pointer-driven CSS 3D tilt; inert for touch and reduced-motion users.
  // Paused over the card's buttons so click targets never move.
  function handlePointerMove(event) {
    if (event.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (event.target.closest('button, a, input, select, textarea')) {
      resetTilt(event);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const el = event.currentTarget;
    el.style.setProperty('--ry', `${(x - 0.5) * 4.5}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 3.5}deg`);
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
  }
  function resetTilt(event) {
    const el = event.currentTarget;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  }
  return (
    <article
      className="book-card"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onFocus={resetTilt}
    >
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
          {formatReadingTime(book.readingTimeMinutes, { fromMinutes: true })} · updated{' '}
          {formatDate(book.updatedAt)}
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
          {onExport && (
            <>
              <button type="button" className="button" onClick={() => onExport(book, 'md')} aria-label={`Export ${book.title} as Markdown`}>
                Export .md
              </button>
              <button type="button" className="button" onClick={() => onExport(book, 'txt')} aria-label={`Export ${book.title} as plain text`}>
                Export .txt
              </button>
            </>
          )}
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
