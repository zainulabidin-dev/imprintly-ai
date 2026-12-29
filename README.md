# Imprintly AI

**Books, drafted page by page.**

Imprintly AI is an eBook platform built by [Zain Ul Abidin](https://zain-studio-omega.vercel.app) with React, Node.js, Express and MongoDB (optional persistence). Plan a book, draft it chapter by chapter, track writing and reading progress, and read it back in a calm editorial reader.

> **Honest note on the "AI":** no AI API key is available for this project, so the drafting assistant is a **local template assistant** — it generates chapter outlines and writing prompts on the server from story-structure templates combined with your title, genre, premise and audience. It is labelled as such everywhere in the UI and API (`isAiModel: false`). The provider interface is structured so a real AI provider can plug in later via environment variables; see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

<!-- Screenshots: add after production deploy (library, chapter editor, reader, assistant, mobile view). -->

## Features

- **Book library** — editorial book cards with category/status tags, word counts and progress; seeded sample books clearly labelled **Sample / demo**
- **Create / edit / delete books** — title, author, category, status (draft / in progress / completed), target word count, description
- **Chapter editor** — add, edit, delete and reorder chapters (move up/down), live per-chapter word count, unsaved-changes indicator
- **Reading view** — serif reading page with chapter jump, previous/next navigation and resume-where-you-left-off
- **Manuscript export** — download any book as Markdown (`.md`) or plain text (`.txt`) from its library card (`GET /api/books/:id/export?format=md|txt`), with title/author/category/status, description, word/reading-time stats and chapters in order; blank chapters and sample books are labelled in the file
- **Word-count / reading-time stats** — total and per-chapter words, estimated reading time (200 wpm) and average chapter length on cards, editor and reader
- **Progress tracking** — writing progress against your word-count target (or drafted-chapter share) and reading progress saved on the server
- **Search + category filter** — find books by title, author or description, filtered by category
- **Local template drafting assistant** — genre-aware chapter outlines with writing prompts from your inputs; create a draft book from an outline or append outline chapters to an existing book
- **Responsive premium UI** — “Midnight Press” design — deep ink-plum night, parchment pages, gilt foil and burgundy cloth, with CSS 3D book-card tilt, hero book-stack parallax and reduced-motion support, accessible labels and focus states, loading / empty / error states throughout
- **Runs anywhere** — in-memory store for zero-setup demos; set `MONGODB_URI` to persist books in MongoDB through the same repository interface

## Stack

| Layer | Tech |
| --- | --- |
| Client | React 18, Vite, hand-written CSS design system |
| Server | Node.js, Express, Mongoose (optional persistence) |
| Tests | Node built-in test runner (`node:test`) — service unit tests + HTTP API integration tests |

## Architecture

```
imprintly-ai/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Header, BookCard, BookForm, ChapterList, AssistantPanel, ProgressBar
│       ├── views/           # LibraryView, EditorView, ReaderView, AssistantView
│       ├── hooks/           # useBooks — library state, search/filter, mutations
│       ├── lib/             # api client, formatting/word-count helpers
│       └── styles/          # Midnight Press design system (3D tilt, parallax, reduced-motion)
├── server/                  # Node + Express backend
│   ├── src/
│   │   ├── config/          # environment config
│   │   ├── routes/          # REST: /api/health, /api/books, chapters, progress, /api/assistant/outline
│   │   ├── services/        # BookService business logic + assistant/ provider layer
│   │   ├── store/           # repository layer: memoryStore + mongoStore + seedBooks
│   │   ├── middleware/      # 404 + error handling
│   │   └── utils/           # validation, word count, ids
│   └── tests/               # unit + API integration tests
└── docs/                    # architecture and deployment notes
```

The server separates transport (REST routes), business logic (`BookService`) and persistence (repository interface with in-memory and MongoDB implementations), so storage — and the drafting-assistant provider — can change without touching book logic. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Local setup

Requirements: Node.js 20+.

```bash
# 1. Install everything
npm run install:all

# 2. Terminal A — start the server (http://localhost:4000)
npm run dev:server

# 3. Terminal B — start the client (http://localhost:5173)
npm run dev:client
```

Open http://localhost:5173. The library starts with three labelled sample books; create your own, add chapters, generate a template outline, and read it back. The Vite dev server proxies `/api` to the server, so no client env file is needed locally.

Optional environment files: copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` to change ports/origins or enable MongoDB persistence.

## Environment variables

Server (`server/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `MONGODB_URI` | _(empty)_ | Set to persist books in MongoDB; empty = in-memory demo mode |
| `AI_PROVIDER` | `local` | Drafting assistant provider. Only `local` (template-based, not a real AI model) ships today |
| `AI_API_KEY` | _(empty)_ | Reserved for a future real AI provider; unused by the local template assistant |

Client (`client/.env`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_SERVER_URL` | _(empty = dev proxy)_ | Deployed server URL in production |

## API summary

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service, store mode and assistant provider (honestly labelled) |
| `GET` | `/api/categories` | Book categories |
| `GET` | `/api/books?search=&category=` | List/search/filter books |
| `POST` | `/api/books` | Create a book (optional starter `chapters`) |
| `GET` / `PATCH` / `DELETE` | `/api/books/:id` | Read / update / delete a book |
| `POST` | `/api/books/:id/chapters` | Add a chapter |
| `PATCH` / `DELETE` | `/api/books/:id/chapters/:chapterId` | Edit / delete a chapter |
| `POST` | `/api/books/:id/chapters/reorder` | Reorder chapters (`{ orderedIds }`) |
| `GET` | `/api/books/:id/export?format=md\|txt` | Download manuscript as Markdown or plain text (attachment) |
| `PATCH` | `/api/books/:id/progress` | Save reading progress (`{ chapterId }`) |
| `POST` | `/api/assistant/outline` | Local template outline (not real AI) |

## Tests and build

```bash
npm test        # server unit + API integration tests
npm run check   # server syntax checks
npm run build   # production client build
```

## Deployment

Deployed as a single Vercel service: the React client build is served statically and the Express API runs as a serverless function (`api/index.js`) on the same origin, so the browser calls `/api` directly. Without `MONGODB_URI` it runs in seeded demo mode — demo data re-seeds on cold starts and changes may reset between invocations; set `MONGODB_URI` in Vercel project settings to persist. A split client/server deployment is also documented in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Author

Built by **Zain Ul Abidin** — Full-Stack / MERN Stack Developer.
Portfolio: https://zain-studio-omega.vercel.app

## Screenshots

Desktop and mobile screenshots and a demo video are showcased with this project on the portfolio: https://zain-studio-omega.vercel.app/projects

