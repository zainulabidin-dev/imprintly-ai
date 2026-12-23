import { useState } from 'react';

const EMPTY = {
  title: '',
  author: '',
  category: 'Fiction',
  status: 'draft',
  targetWordCount: 0,
  description: '',
};

export default function BookForm({ initial, categories, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ ...form, targetWordCount: Number(form.targetWordCount) || 0 });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="book-form" onSubmit={handleSubmit}>
      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-grid">
        <label className="field field-wide">
          <span>Title *</span>
          <input value={form.title} onChange={set('title')} required maxLength={160} />
        </label>
        <label className="field">
          <span>Author</span>
          <input value={form.author} onChange={set('author')} maxLength={120} />
        </label>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={set('category')}>
            {(categories.length ? categories : [form.category]).map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select value={form.status} onChange={set('status')}>
            <option value="draft">Draft</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label className="field">
          <span>Target word count</span>
          <input
            type="number"
            min="0"
            step="100"
            value={form.targetWordCount}
            onChange={set('targetWordCount')}
          />
        </label>
        <label className="field field-wide">
          <span>Description</span>
          <textarea value={form.description} onChange={set('description')} rows={3} maxLength={2000} />
        </label>
      </div>
      <div className="form-actions">
        <button type="submit" className="button button-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
