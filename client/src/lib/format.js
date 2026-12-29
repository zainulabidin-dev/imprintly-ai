export function countWords(text = '') {
  const trimmed = String(text).trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en').format(value || 0);
}

export function formatDate(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export const STATUS_LABELS = {
  draft: 'Draft',
  'in-progress': 'In progress',
  completed: 'Completed',
};

export function readingTimeMinutes(wordCount) {
  const words = Number(wordCount) || 0;
  return words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
}
export function formatReadingTime(wordCountOrMinutes, { fromMinutes = false } = {}) {
  const minutes = fromMinutes ? Number(wordCountOrMinutes) || 0 : readingTimeMinutes(wordCountOrMinutes);
  if (!minutes) return '0 min read';
  if (minutes < 60) return `~${minutes} min read`;
  const h = Math.floor(minutes / 60); const m = minutes % 60;
  return m ? `~${h} h ${m} min read` : `~${h} h read`;
}
