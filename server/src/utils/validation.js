export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
    this.status = 404;
  }
}

export const CATEGORIES = [
  'Fiction',
  'Mystery',
  'Fantasy',
  'Science Fiction',
  'Romance',
  'Non-Fiction',
  'Business',
  'Self-Development',
  'History',
  'Children',
  'Other',
];

export const BOOK_STATUSES = ['draft', 'in-progress', 'completed'];

function cleanString(value, field, { required = false, max = 5000 } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new ValidationError(`${field} is required`);
    return undefined;
  }
  const text = String(value).trim();
  if (required && !text) throw new ValidationError(`${field} is required`);
  if (text.length > max) throw new ValidationError(`${field} must be at most ${max} characters`);
  return text;
}

export function validateBookInput(input = {}, { partial = false } = {}) {
  const book = {};
  const title = cleanString(input.title, 'title', { required: !partial, max: 160 });
  if (title !== undefined) book.title = title;
  const author = cleanString(input.author, 'author', { max: 120 });
  if (author !== undefined) book.author = author || 'Unknown author';
  const description = cleanString(input.description, 'description', { max: 2000 });
  if (description !== undefined) book.description = description;
  if (input.category !== undefined) {
    const category = cleanString(input.category, 'category', { max: 60 });
    if (!CATEGORIES.includes(category)) {
      throw new ValidationError(`category must be one of: ${CATEGORIES.join(', ')}`);
    }
    book.category = category;
  } else if (!partial) {
    book.category = 'Fiction';
  }
  if (input.status !== undefined) {
    if (!BOOK_STATUSES.includes(input.status)) {
      throw new ValidationError(`status must be one of: ${BOOK_STATUSES.join(', ')}`);
    }
    book.status = input.status;
  } else if (!partial) {
    book.status = 'draft';
  }
  if (input.targetWordCount !== undefined) {
    const target = Number(input.targetWordCount);
    if (!Number.isFinite(target) || target < 0 || target > 1000000) {
      throw new ValidationError('targetWordCount must be a number between 0 and 1,000,000');
    }
    book.targetWordCount = Math.round(target);
  } else if (!partial) {
    book.targetWordCount = 0;
  }
  return book;
}

export function validateChapterInput(input = {}, { partial = false } = {}) {
  const chapter = {};
  const title = cleanString(input.title, 'title', { required: !partial, max: 200 });
  if (title !== undefined) chapter.title = title;
  const body = cleanString(input.body, 'body', { max: 200000 });
  if (body !== undefined) chapter.body = body;
  else if (!partial) chapter.body = '';
  return chapter;
}

export function validateOutlineInput(input = {}) {
  const title = cleanString(input.title, 'title', { required: true, max: 160 });
  const genre = cleanString(input.genre, 'genre', { max: 60 }) || 'Fiction';
  const premise = cleanString(input.premise, 'premise', { max: 1000 }) || '';
  const audience = cleanString(input.audience, 'audience', { max: 200 }) || '';
  let chapterCount = Number(input.chapterCount ?? 8);
  if (!Number.isFinite(chapterCount)) throw new ValidationError('chapterCount must be a number');
  chapterCount = Math.max(3, Math.min(30, Math.round(chapterCount)));
  return { title, genre, premise, audience, chapterCount };
}
