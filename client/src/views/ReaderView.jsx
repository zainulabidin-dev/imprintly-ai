import { useEffect, useState } from 'react';
import ProgressBar from '../components/ProgressBar.jsx';
import { api } from '../lib/api.js';
import { formatNumber, formatReadingTime } from '../lib/format.js';

export default function ReaderView({ book, onBack, onEdit, onBookUpdated, notify }) {
  const resumeIndex = Math.max(
    0,
    book.chapters.findIndex((chapter) => chapter.id === book.readingChapterId),
  );
  const [index, setIndex] = useState(resumeIndex);
  const chapter = book.chapters[index];

  // Opening a chapter records reading progress on the server.
  useEffect(() => {
    if (!chapter || book.readingChapterId === chapter.id) return;
    api
      .setReadingProgress(book.id, chapter.id)
      .then(({ book: updated }) => onBookUpdated(updated))
      .catch((error) => notify(error.message, 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter?.id]);

  if (!book.chapters.length) {
    return (
      <main className="page" id="main-content">
        <button type="button" className="button" onClick={onBack}>
          ← Back to library
        </button>
        <p className="empty-state">
          “{book.title}” has no chapters yet, so there is nothing to read. Add a chapter in the
          editor first.
        </p>
        <button type="button" className="button button-primary" onClick={() => onEdit(book)}>
          Open editor
        </button>
      </main>
    );
  }

  const paragraphs = (chapter.body || '').split(/\n{2,}/).filter(Boolean);

  return (
    <main className="page reader-page" id="main-content">
      <div className="reader-toolbar">
        <button type="button" className="button" onClick={onBack}>
          ← Library
        </button>
        <button type="button" className="button" onClick={() => onEdit(book)}>
          Write / edit
        </button>
      </div>

      <article className="reader">
        <p className="eyebrow">
          {book.category}
          {book.isSample ? ' · Sample / demo book' : ''}
        </p>
        <h1>{book.title}</h1>
        <p className="reader-author">by {book.author}</p>
        <ProgressBar
          label={`Reading progress — chapter ${index + 1} of ${book.chapters.length}`}
          percent={Math.round(((index + 1) / book.chapters.length) * 100)}
        />

        <label className="field reader-jump">
          <span>Jump to chapter</span>
          <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
            {book.chapters.map((item, itemIndex) => (
              <option key={item.id} value={itemIndex}>
                {itemIndex + 1}. {item.title}
              </option>
            ))}
          </select>
        </label>

        <h2 className="reader-chapter-title">{chapter.title}</h2>
        <p className="reader-meta">{formatNumber(chapter.wordCount)} words · {formatReadingTime(chapter.readingTimeMinutes, { fromMinutes: true })} · book total {formatNumber(book.totalWords)} words ({formatReadingTime(book.readingTimeMinutes, { fromMinutes: true })})</p>
        {paragraphs.length ? (
          paragraphs.map((paragraph, paragraphIndex) => (
            <p key={paragraphIndex} className="reader-paragraph">
              {paragraph}
            </p>
          ))
        ) : (
          <p className="empty-state">This chapter is still blank. Draft it in the editor.</p>
        )}

        <nav className="reader-nav" aria-label="Chapter navigation">
          <button
            type="button"
            className="button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
          >
            ← Previous chapter
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={index === book.chapters.length - 1}
            onClick={() => setIndex(index + 1)}
          >
            Next chapter →
          </button>
        </nav>
        {index === book.chapters.length - 1 && (
          <p className="reader-end">You have reached the last chapter currently in this book.</p>
        )}
      </article>
    </main>
  );
}
