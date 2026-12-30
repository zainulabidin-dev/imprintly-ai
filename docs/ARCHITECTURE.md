# Imprintly AI architecture

## Overview

Imprintly AI is a two-part eBook platform:

- **Client** (React + Vite) owns presentation and library state through one hook, `useBooks`, with four views: Library, Editor (writing desk), Reader and Assistant.
- **Server** (Express) owns books, chapters, progress and outline generation behind a small REST API.

## Server layers

1. **Transport** — REST (`src/routes/api.js`): health, categories, book CRUD, chapter CRUD + reorder, reading progress, and `POST /api/assistant/outline`. Routes are thin: parse input, call the service, serialise the result. Errors flow through `src/middleware/errorHandler.js` (`ValidationError` → 400, `NotFoundError` → 404).
2. **Business logic** — `BookService` (`src/services/bookService.js`) validates input, embeds chapters in the book document, and derives word counts plus writing/reading progress at serialisation time. It has no Express imports, so it is unit-testable in isolation.
3. **Persistence** — a repository interface (`listBooks`, `getBook`, `createBook`, `updateBook`, `deleteBook`) with two implementations:
   - `MemoryStore`: zero-setup demo mode seeded with labelled sample books; data resets on restart.
   - `MongoStore`: Mongoose model with chapters as embedded subdocuments, seeded on first connect; enabled by `MONGODB_URI`.
   Chapter edits persist by updating the whole book document, which keeps both stores behaviourally identical.
4. **Drafting assistant** — a provider interface (`src/services/assistant/`):
   - `geminiProvider` sends the writer brief to Google Gemini using a server-side key, requests JSON-only output, validates the exact chapter count and required fields, and retries transient failures once.
   - `localTemplateProvider` remains the no-key fallback and generates deterministic genre-aware outlines. Every response identifies the actual provider and whether a real AI model was used.
   - `createAssistant(config)` selects Gemini only when `AI_PROVIDER=gemini` and `AI_API_KEY` is present. Missing keys and unknown providers use the local templates with an explicit notice. A Gemini request failure also returns a clearly labelled local outline rather than claiming AI generated it.

### Configure the Gemini provider

1. Set `AI_PROVIDER=gemini` and `AI_API_KEY=...` in the server environment. The default model is configurable through `AI_MODEL`; the key is never sent to the browser.
2. Optionally set `AI_TIMEOUT_MS` (5–60 seconds; default 30 seconds).
3. Check `GET /api/health` to see the selected provider. Each generated outline independently reports its real provider and `isAiModel` value, including after fallback.

## Data model

```
Book {
  id, title, author, category, description,
  status: draft | in-progress | completed,
  targetWordCount, isSample, readingChapterId,
  chapters: [{ id, title, body, createdAt, updatedAt }],
  createdAt, updatedAt
}
```

Derived at read time (never stored): per-chapter `wordCount`, `readingTimeMinutes` (200 wpm) and `position`, `chapterCount`, `totalWords`, book `readingTimeMinutes`, `averageChapterWords`, `writingProgress` (words vs target, else share of drafted chapters) and `readingProgress` (position of `readingChapterId`).

## Client state

`useBooks` is the single source of truth for the library: books, categories, search/category filters, loading/error status, and mutations that upsert the server's returned book. `App` holds the current view and active book, re-fetching the book before opening the editor/reader so both always start from the server's latest copy. Components are presentational; views compose them.

## Design

Ivory / burgundy / charcoal premium editorial system: serif display type, double-rule dividers, burgundy book-cover cards with charcoal spines, uppercase eyebrows, visible focus states, `prefers-reduced-motion` support, and a stacking editor layout on mobile.

## Known demo limits

- No accounts/auth — the library is a single shared demo workspace. Production auth (JWT/sessions) plus per-user ownership is the natural next step.
- In-memory mode loses books on restart; set `MONGODB_URI` for persistence.
- The assistant uses Gemini only when configured; otherwise it generates local template outlines. Every output is labelled with the actual provider, and writers should review and edit generated content.
- Chapters are plain text (blank line = new paragraph); manuscript export to Markdown/plain text ships (`GET /api/books/:id/export`), while rich text, cover uploads and eBook export (EPUB/PDF) are future work.
