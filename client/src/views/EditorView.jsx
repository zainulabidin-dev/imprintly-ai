import { useEffect, useState } from 'react';
import AssistantPanel from '../components/AssistantPanel.jsx';
import BookForm from '../components/BookForm.jsx';
import ChapterList from '../components/ChapterList.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { api } from '../lib/api.js';
import { countWords, formatNumber, formatReadingTime } from '../lib/format.js';

export default function EditorView({ book, categories, onBack, onRead, onBookUpdated, notify }) {
  const [selectedId, setSelectedId] = useState(book.chapters[0]?.id || null);
  const [draft, setDraft] = useState({ title: '', body: '' });
  const [saving, setSaving] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const selected = book.chapters.find((chapter) => chapter.id === selectedId) || null;

  useEffect(() => {
    setDraft(selected ? { title: selected.title, body: selected.body } : { title: '', body: '' });
    // Reset the draft only when switching chapters, not on every keystroke save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const dirty = selected && (draft.title !== selected.title || draft.body !== selected.body);

  async function run(action, successMessage) {
    try {
      const updated = await action();
      if (updated) onBookUpdated(updated);
      if (successMessage) notify(successMessage);
      return updated;
    } catch (error) {
      notify(error.message, 'error');
      return null;
    }
  }

  async function handleAddChapter() {
    const result = await run(
      async () =>
        (
          await api.addChapter(book.id, {
            title: `Chapter ${book.chapters.length + 1}`,
            body: '',
          })
        ).book,
      'Chapter added. Give it a title and start drafting.',
    );
    if (result) setSelectedId(result.chapters[result.chapters.length - 1].id);
  }

  async function handleSaveChapter() {
    if (!selected) return;
    setSaving(true);
    await run(
      async () => (await api.updateChapter(book.id, selected.id, draft)).book,
      `“${draft.title}” saved — ${formatNumber(countWords(draft.body))} words.`,
    );
    setSaving(false);
  }

  async function handleMove(index, direction) {
    const ordered = book.chapters.map((chapter) => chapter.id);
    const target = index + direction;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    await run(async () => (await api.reorderChapters(book.id, ordered)).book, 'Chapter order updated.');
  }

  async function handleDeleteChapter(chapter) {
    if (!window.confirm(`Delete “${chapter.title}”? This cannot be undone.`)) return;
    const updated = await run(
      async () => (await api.deleteChapter(book.id, chapter.id)).book,
      `“${chapter.title}” deleted.`,
    );
    if (updated && selectedId === chapter.id) {
      setSelectedId(updated.chapters[0]?.id || null);
    }
  }

  async function handleAddOutlineChapters(outline) {
    let updated = book;
    for (const chapter of outline.chapters) {
      // Sequential adds keep chapter order exactly as outlined.
      // eslint-disable-next-line no-await-in-loop
      updated = (
        await api.addChapter(book.id, {
          title: chapter.title,
          body: `${chapter.summary}\n\nWriting prompt: ${chapter.prompt}`,
        })
      ).book;
    }
    onBookUpdated(updated);
    setShowAssistant(false);
    notify(`${outline.chapters.length} outline chapters added to “${book.title}”.`);
  }

  return (
    <main className="page" id="main-content">
      <div className="reader-toolbar">
        <button type="button" className="button" onClick={onBack}>
          ← Library
        </button>
        <div className="toolbar-actions">
          <button
            type="button"
            className="button"
            onClick={() => setShowDetails((value) => !value)}
            aria-expanded={showDetails}
          >
            Book details
          </button>
          <button
            type="button"
            className="button"
            onClick={() => setShowAssistant((value) => !value)}
            aria-expanded={showAssistant}
          >
            Template assistant
          </button>
          <button type="button" className="button button-primary" onClick={() => onRead(book)}>
            Read book
          </button>
        </div>
      </div>

      <section className="editor-heading">
        <p className="eyebrow">
          {book.category}
          {book.isSample ? ' · Sample / demo book' : ''} · Writing desk
        </p>
        <h1>{book.title}</h1>
        <p className="book-meta">
          {book.chapterCount} chapters · {formatNumber(book.totalWords)} words
          {book.targetWordCount > 0 && <> of {formatNumber(book.targetWordCount)} target</>} ·{' '}
          {formatReadingTime(book.readingTimeMinutes, { fromMinutes: true })} · avg{' '}
          {formatNumber(book.averageChapterWords)} words/chapter
        </p>
        <ProgressBar label="Writing progress" percent={book.writingProgress} />
        <ProgressBar label="Reading progress" percent={book.readingProgress} />
      </section>

      {showDetails && (
        <section className="panel" aria-label="Book details">
          <h2>Edit book details</h2>
          <BookForm
            initial={book}
            categories={categories}
            submitLabel="Save details"
            onSubmit={async (input) => {
              const updated = (await api.updateBook(book.id, input)).book;
              onBookUpdated(updated);
              setShowDetails(false);
              notify('Book details saved.');
            }}
            onCancel={() => setShowDetails(false)}
          />
        </section>
      )}

      {showAssistant && (
        <AssistantPanel
          categories={categories}
          initialTitle={book.title}
          onAddChapters={handleAddOutlineChapters}
        />
      )}

      <div className="editor-layout">
        <aside className="editor-sidebar" aria-label="Chapters">
          <div className="sidebar-heading">
            <h2>Chapters</h2>
            <button type="button" className="button button-primary" onClick={handleAddChapter}>
              + Add chapter
            </button>
          </div>
          <ChapterList
            chapters={book.chapters}
            selectedId={selectedId}
            onSelect={(chapter) => setSelectedId(chapter.id)}
            onMove={handleMove}
            onDelete={handleDeleteChapter}
          />
        </aside>

        <section className="chapter-editor" aria-label="Chapter editor">
          {selected ? (
            <>
              <label className="field">
                <span>Chapter title</span>
                <input
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  maxLength={200}
                />
              </label>
              <label className="field">
                <span>Chapter text</span>
                <textarea
                  className="chapter-textarea"
                  value={draft.body}
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                  rows={18}
                  placeholder="Draft this chapter page by page… Separate paragraphs with a blank line."
                />
              </label>
              <div className="editor-footer">
                <p className="book-meta" aria-live="polite">
                  {formatNumber(countWords(draft.body))} words in this chapter ({formatReadingTime(countWords(draft.body))})
                  {dirty ? ' · unsaved changes' : ' · saved'}
                </p>
                <button
                  type="button"
                  className="button button-primary"
                  onClick={handleSaveChapter}
                  disabled={saving || !draft.title.trim()}
                >
                  {saving ? 'Saving…' : 'Save chapter'}
                </button>
              </div>
            </>
          ) : (
            <p className="empty-state">
              No chapter selected. Add a chapter on the left, or generate a template outline with
              the assistant above.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
