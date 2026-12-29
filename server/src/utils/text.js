export function countWords(text = '') {
  const trimmed = String(text).trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function slugId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function clampPercent(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export const READING_WORDS_PER_MINUTE = 200;

/** Estimated reading time in whole minutes (200 wpm); 0 words = 0. */
export function readingTimeMinutes(wordCount) {
  const words = Number(wordCount) || 0;
  return words > 0 ? Math.max(1, Math.ceil(words / READING_WORDS_PER_MINUTE)) : 0;
}

/** Safe download filename stem from a book title. */
export function slugifyFilename(value, fallback = 'manuscript') {
  const slug = String(value || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 80).replace(/-+$/g, '');
  return slug || fallback;
}
