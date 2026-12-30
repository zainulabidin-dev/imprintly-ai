const BASE_URL = (import.meta.env.VITE_SERVER_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Could not reach the Imprintly server. Is it running on port 4000?');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  health: () => request('/api/health'),
  listBooks: ({ search = '', category = '' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    const query = params.toString();
    return request(`/api/books${query ? `?${query}` : ''}`);
  },
  listCategories: () => request('/api/categories'),
  getBook: (id) => request(`/api/books/${id}`),
  createBook: (book) => request('/api/books', json('POST', book)),
  updateBook: (id, book) => request(`/api/books/${id}`, json('PATCH', book)),
  deleteBook: (id) => request(`/api/books/${id}`, { method: 'DELETE' }),
  addChapter: (bookId, chapter) => request(`/api/books/${bookId}/chapters`, json('POST', chapter)),
  updateChapter: (bookId, chapterId, chapter) =>
    request(`/api/books/${bookId}/chapters/${chapterId}`, json('PATCH', chapter)),
  deleteChapter: (bookId, chapterId) =>
    request(`/api/books/${bookId}/chapters/${chapterId}`, { method: 'DELETE' }),
  reorderChapters: (bookId, orderedIds) =>
    request(`/api/books/${bookId}/chapters/reorder`, json('POST', { orderedIds })),
  setReadingProgress: (bookId, chapterId) =>
    request(`/api/books/${bookId}/progress`, json('PATCH', { chapterId })),
  exportBook: async (id, format = 'md') => {
    let response;
    try { response = await fetch(`${BASE_URL}/api/books/${id}/export?format=${format}`); }
    catch { throw new Error('Could not reach the Imprintly server to export this manuscript.'); }
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `Export failed (${response.status})`);
    }
    const disposition = response.headers.get('Content-Disposition') || '';
    const filename = /filename="([^"]+)"/.exec(disposition)?.[1] || `manuscript.${format}`;
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    URL.revokeObjectURL(url);
    return filename;
  },
  generateOutline: (input) => request('/api/assistant/outline', json('POST', input)),
};
