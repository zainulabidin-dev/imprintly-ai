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
   - `localTemplateProvider` is the only shipped provider. No AI API key is available for this project, so it builds chapter outlines deterministically from genre story-structure templates (mystery, fantasy, science fiction, romance, business, self-development, plus a general arc) combined with the writer's title, genre, premise and audience. Every response carries `provider: "local-template"`, `isAiModel: false`, an honest label and a disclaimer — the UI shows all of it.
   - `createAssistant(config)` selects the provider from `AI_PROVIDER`. Unknown values fall back to the local template assistant with an explicit `notice`, never silently pretending an AI model answered.

### Plugging in a real AI provider later

1. Add `src/services/assistant/<provider>.js` implementing `{ id, label, isAiModel: true, generateOutline({ title, genre, premise, audience, chapterCount }) }` returning the same shape as the local provider (including `disclaimer`).
2. Register it in the `PROVIDERS` map in `src/services/assistant/index.js`, reading its key from `AI_API_KEY` (already wired in `src/config/env.js`).
3. Set `AI_PROVIDER=<id>` and `AI_API_KEY=...` in `server/.env`. No route, service or client changes are needed; the UI renders whatever label/disclaimer the provider returns.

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
- The drafting assistant is template-based, not an AI model (see above) — outlines are scaffolds to rewrite, and are labelled that way in the product.
- Chapters are plain text (blank line = new paragraph); manuscript export to Markdown/plain text ships (`GET /api/books/:id/export`), while rich text, cover uploads and eBook export (EPUB/PDF) are future work.
