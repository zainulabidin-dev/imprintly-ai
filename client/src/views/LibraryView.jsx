import { useState } from 'react';
import BookCard from '../components/BookCard.jsx';
import BookForm from '../components/BookForm.jsx';
import { api } from '../lib/api.js';

export default function LibraryView({ library, onRead, onEdit, onCreated, notify }) {
  const { books, categories, search, setSearch, category, setCategory, status, error, reload } =
    library;
  const [showForm, setShowForm] = useState(false);

  async function handleCreate(input) {
    const book = await library.createBook(input);
    setShowForm(false);
    notify(`“${book.title}” created. Add your first chapter to start drafting.`);
    onCreated(book);
  }

  async function handleDelete(book) {
    if (!window.confirm(`Delete “${book.title}” and all its chapters? This cannot be undone.`)) {
      return;
    }
    try {
      await library.deleteBook(book.id);
      notify(`“${book.title}” deleted.`);
    } catch (deleteError) {
      notify(deleteError.message, 'error');
    }
  }

  async function handleExport(book, format) {
    try {
      const filename = await api.exportBook(book.id, format);
      notify(`Manuscript exported as ${filename}.`);
    } catch (exportError) { notify(exportError.message, 'error'); }
  }

  return (
    <main className="page" id="main-content">
      <section className="hero">
        <p className="eyebrow">Imprintly AI · eBook platform</p>
        <h1>Books, drafted page by page.</h1>
        <p className="hero-lede">
          A quiet editorial workspace to plan, write and read your books — chapter by chapter,
          with honest progress tracking and a local template assistant for outlines.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="button button-primary"
            onClick={() => setShowForm((value) => !value)}
            aria-expanded={showForm}
          >
            {showForm ? 'Close new book form' : 'Start a new book'}
          </button>
        </div>
        {showForm && (
          <div className="panel">
            <h2>New book</h2>
            <BookForm
              categories={categories}
              submitLabel="Create book"
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}
      </section>

      <section aria-labelledby="library-heading">
        <div className="section-heading">
          <h2 id="library-heading">Your library</h2>
          <p>Sample books are labelled “Sample / demo” — edit or delete them freely.</p>
        </div>

        <div className="library-tools">
          <label className="field search-field">
            <span>Search books</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Title, author, description…"
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        {status === 'loading' && <p className="empty-state">Loading your library…</p>}

        {status === 'error' && (
          <div className="notice notice-error" role="alert">
            <p>{error}</p>
            <button type="button" className="button" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && books.length === 0 && (
          <p className="empty-state">
            {search || category
              ? 'No books match that search. Try a different title or category.'
              : 'Your library is empty. Start a new book above to write your first page.'}
          </p>
        )}

        {status === 'ready' && books.length > 0 && (
          <div className="book-grid">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onRead={onRead}
                onEdit={onEdit}
                onDelete={handleDelete}
                onExport={handleExport}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
