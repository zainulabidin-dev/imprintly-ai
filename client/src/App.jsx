import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import LibraryView from './views/LibraryView.jsx';
import EditorView from './views/EditorView.jsx';
import ReaderView from './views/ReaderView.jsx';
import AssistantView from './views/AssistantView.jsx';
import { useBooks } from './hooks/useBooks.js';
import { api } from './lib/api.js';

export default function App() {
  const library = useBooks();
  const [view, setView] = useState({ name: 'library' });
  const [activeBook, setActiveBook] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const openBook = useCallback(
    async (book, name) => {
      try {
        // Re-fetch so editor/reader always start from the server's latest copy.
        const { book: fresh } = await api.getBook(book.id);
        setActiveBook(fresh);
        library.upsert(fresh);
        setView({ name });
      } catch (error) {
        notify(error.message, 'error');
      }
    },
    [library, notify],
  );

  const handleBookUpdated = useCallback(
    (book) => {
      setActiveBook(book);
      library.upsert(book);
    },
    [library],
  );

  async function handleCreateFromOutline(outline) {
    const book = await library.createBook({
      title: outline.title,
      category: outline.genre,
      description: outline.premise || '',
      status: 'draft',
      chapters: outline.chapters.map((chapter) => ({
        title: chapter.title,
        body: `${chapter.summary}\n\nWriting prompt: ${chapter.prompt}`,
      })),
    });
    notify(`Draft book “${book.title}” created from the template outline.`);
    setActiveBook(book);
    setView({ name: 'editor' });
  }

  return (
    <div className="app-shell">
      <div className="ambient" aria-hidden="true">
        <span /><span /><span /><span /><span /><span />
      </div>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Header view={view.name} onNavigate={setView} />

      {view.name === 'library' && (
        <LibraryView
          library={library}
          notify={notify}
          onRead={(book) => openBook(book, 'reader')}
          onEdit={(book) => openBook(book, 'editor')}
          onCreated={(book) => {
            setActiveBook(book);
            setView({ name: 'editor' });
          }}
        />
      )}

      {view.name === 'assistant' && (
        <AssistantView categories={library.categories} onCreateBook={handleCreateFromOutline} />
      )}

      {view.name === 'editor' && activeBook && (
        <EditorView
          key={activeBook.id}
          book={activeBook}
          categories={library.categories}
          notify={notify}
          onBack={() => setView({ name: 'library' })}
          onRead={(book) => openBook(book, 'reader')}
          onBookUpdated={handleBookUpdated}
        />
      )}

      {view.name === 'reader' && activeBook && (
        <ReaderView
          key={activeBook.id}
          book={activeBook}
          notify={notify}
          onBack={() => setView({ name: 'library' })}
          onEdit={(book) => openBook(book, 'editor')}
          onBookUpdated={handleBookUpdated}
        />
      )}

      <footer className="site-footer">
        <p>
          Imprintly AI — Books, drafted page by page. Built by Zain Ul Abidin, Full-Stack / MERN
          Stack Developer.
        </p>
        <p className="footer-note">
          The drafting assistant reports its provider and whether a real AI model generated each outline.
          Sample books are labelled “Sample / demo”.
        </p>
      </footer>

      {toast && (
        <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite">
          {toast.message}
        </div>
      )}
    </div>
  );
}
