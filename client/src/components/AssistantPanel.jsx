import { useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Drafting assistant UI.
 *
 * Honest labelling is part of the design: no AI API key is available for
 * this project, so outlines come from the server's local template
 * assistant (story-structure templates + the writer's inputs). The panel
 * says so plainly and shows the provider label/disclaimer returned by
 * the API. A real AI provider can plug in server-side later without
 * changing this component's contract.
 */
export default function AssistantPanel({ categories, initialTitle = '', onCreateBook, onAddChapters }) {
  const [form, setForm] = useState({
    title: initialTitle,
    genre: 'Fiction',
    premise: '',
    audience: '',
    chapterCount: 8,
  });
  const [outline, setOutline] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState('');
  const [applying, setApplying] = useState(false);

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleGenerate(event) {
    event.preventDefault();
    setStatus('loading');
    setError('');
    try {
      const { outline: generated } = await api.generateOutline({
        ...form,
        chapterCount: Number(form.chapterCount) || 8,
      });
      setOutline(generated);
      setStatus('ready');
    } catch (generateError) {
      setError(generateError.message);
      setStatus('error');
    }
  }

  async function apply(action) {
    if (!outline) return;
    setApplying(true);
    setError('');
    try {
      await action(outline);
    } catch (applyError) {
      setError(applyError.message);
    } finally {
      setApplying(false);
    }
  }

  return (
    <section className="assistant-panel" aria-labelledby="assistant-heading">
      <p className="eyebrow">Drafting assistant</p>
      <h2 id="assistant-heading">Outline a book, chapter by chapter</h2>
      <p className="notice notice-honest">
        <strong>Local template assistant — not real AI.</strong> No AI model or API key is
        connected to this project. Outlines are generated on the server from story-structure
        templates combined with your title, genre, premise and audience. Use them as a starting
        scaffold and rewrite in your own voice.
      </p>

      <form className="book-form" onSubmit={handleGenerate}>
        <div className="form-grid">
          <label className="field field-wide">
            <span>Working title *</span>
            <input value={form.title} onChange={set('title')} required maxLength={160} />
          </label>
          <label className="field">
            <span>Genre / category</span>
            <select value={form.genre} onChange={set('genre')}>
              {(categories.length ? categories : ['Fiction']).map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Chapters</span>
            <input
              type="number"
              min="3"
              max="30"
              value={form.chapterCount}
              onChange={set('chapterCount')}
            />
          </label>
          <label className="field field-wide">
            <span>Premise</span>
            <textarea
              value={form.premise}
              onChange={set('premise')}
              rows={3}
              maxLength={1000}
              placeholder="One or two sentences: who wants what, and what stands in the way?"
            />
          </label>
          <label className="field field-wide">
            <span>Audience</span>
            <input
              value={form.audience}
              onChange={set('audience')}
              maxLength={200}
              placeholder="e.g. adult mystery readers, first-time founders"
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="button button-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Building outline…' : 'Generate template outline'}
          </button>
        </div>
      </form>

      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}

      {outline && status === 'ready' && (
        <div className="outline-result">
          <p className="outline-provider">
            Provider: <strong>{outline.label}</strong> · AI model used:{' '}
            <strong>{outline.isAiModel ? 'yes' : 'no'}</strong>
          </p>
          <p className="outline-disclaimer">{outline.disclaimer}</p>
          {outline.notice && <p className="notice notice-honest">{outline.notice}</p>}
          <ol className="outline-list">
            {outline.chapters.map((chapter) => (
              <li key={chapter.title}>
                <h3>{chapter.title}</h3>
                <p>{chapter.summary}</p>
                <p className="outline-prompt">
                  <span>Writing prompt:</span> {chapter.prompt}
                </p>
              </li>
            ))}
          </ol>
          <div className="form-actions">
            {onCreateBook && (
              <button
                type="button"
                className="button button-primary"
                disabled={applying}
                onClick={() => apply(onCreateBook)}
              >
                {applying ? 'Creating…' : 'Create draft book from this outline'}
              </button>
            )}
            {onAddChapters && (
              <button
                type="button"
                className="button button-primary"
                disabled={applying}
                onClick={() => apply(onAddChapters)}
              >
                {applying ? 'Adding…' : 'Add these chapters to this book'}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
