import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';

/**
 * Library state: book list, categories, search/category filters and
 * loading/error status. Mutations return the server's updated book and
 * keep the list in sync.
 */
export function useBooks() {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async (nextSearch, nextCategory) => {
    const id = ++requestId.current;
    setStatus('loading');
    setError('');
    try {
      const [{ books: loaded }, { categories: loadedCategories }] = await Promise.all([
        api.listBooks({ search: nextSearch, category: nextCategory }),
        api.listCategories(),
      ]);
      if (id !== requestId.current) return;
      setBooks(loaded);
      setCategories(loadedCategories);
      setStatus('ready');
    } catch (loadError) {
      if (id !== requestId.current) return;
      setError(loadError.message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(search, category), search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [search, category, load]);

  const upsert = useCallback((book) => {
    setBooks((current) => {
      const exists = current.some((item) => item.id === book.id);
      const next = exists
        ? current.map((item) => (item.id === book.id ? book : item))
        : [book, ...current];
      return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
    return book;
  }, []);

  const createBook = useCallback(
    async (input) => upsert((await api.createBook(input)).book),
    [upsert],
  );
  const updateBook = useCallback(
    async (id, input) => upsert((await api.updateBook(id, input)).book),
    [upsert],
  );
  const deleteBook = useCallback(async (id) => {
    await api.deleteBook(id);
    setBooks((current) => current.filter((book) => book.id !== id));
  }, []);

  return {
    books,
    categories,
    search,
    setSearch,
    category,
    setCategory,
    status,
    error,
    reload: () => load(search, category),
    upsert,
    createBook,
    updateBook,
    deleteBook,
  };
}
