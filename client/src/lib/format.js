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
