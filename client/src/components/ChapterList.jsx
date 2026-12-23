import { formatNumber } from '../lib/format.js';

export default function ChapterList({
  chapters,
  selectedId,
  onSelect,
  onMove,
  onDelete,
  emptyMessage = 'No chapters yet. Add your first chapter to start drafting.',
}) {
  if (!chapters.length) return <p className="empty-state">{emptyMessage}</p>;
  return (
    <ol className="chapter-list">
      {chapters.map((chapter, index) => (
        <li
          key={chapter.id}
          className={chapter.id === selectedId ? 'chapter-item is-selected' : 'chapter-item'}
        >
          <button type="button" className="chapter-select" onClick={() => onSelect(chapter)}>
            <span className="chapter-position">{index + 1}</span>
            <span className="chapter-item-text">
              <strong>{chapter.title}</strong>
              <small>{formatNumber(chapter.wordCount)} words</small>
            </span>
          </button>
          <span className="chapter-item-actions">
            <button
              type="button"
              onClick={() => onMove(index, -1)}
              disabled={index === 0}
              aria-label={`Move ${chapter.title} up`}
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => onMove(index, 1)}
              disabled={index === chapters.length - 1}
              aria-label={`Move ${chapter.title} down`}
            >
              ↓
            </button>
            <button
              type="button"
              onClick={() => onDelete(chapter)}
              aria-label={`Delete ${chapter.title}`}
            >
              ✕
            </button>
          </span>
        </li>
      ))}
    </ol>
  );
}
