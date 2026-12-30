# Deploying Imprintly AI

## Single-service Vercel (current production setup)

The whole app deploys as one Vercel project from the repository root:

- `vercel.json` installs root + client dependencies, builds the client
  (`client/dist`), rewrites `/api/*` to the serverless function in
  `api/index.js`, and falls back to `index.html` for client routes.
- `api/index.js` exports the same Express app as the local server; the
  client calls `/api` on the same origin in production builds.
- Optional env var: `MONGODB_URI` for persistent data. Without it the
  seeded in-memory demo store is used — demo data re-seeds on cold starts
  and changes may reset between invocations. This is demo mode, clearly
  labelled in the UI.

Verify after deploy: open `/api/health` on the deployment URL and load the
homepage; the main data view should populate from the API.


## Recommended: Vercel client + Render/Railway server

### 1. Server (Render or Railway)

- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables:
  - `CLIENT_ORIGIN` = your Vercel client URL (e.g. `https://imprintly-ai.vercel.app`)
  - `MONGODB_URI` = MongoDB Atlas connection string (recommended so books persist; omit for in-memory demo)
  - `AI_PROVIDER` = `gemini` to enable live Gemini generation, plus `AI_API_KEY` = your server-side Gemini key. Use `local` to disable model calls.
  - `PORT` is provided by the host automatically.

Verify after deploy: open `https://<server-host>/api/health` — it should return `{"ok":true,...}` with the store mode and the honestly labelled assistant provider.

### 2. Client (Vercel)

- Root directory: `client`
- Framework preset: Vite
- Build command: `npm run build`, output directory: `dist`
- Environment variable:
  - `VITE_SERVER_URL` = your deployed server URL (e.g. `https://imprintly-ai-server.onrender.com`)

Redeploy the client after setting `VITE_SERVER_URL` (Vite bakes env vars at build time).

### 3. Smoke test

1. Open the client URL — the library loads with three books labelled "Sample / demo".
2. Search and filter by category; confirm results narrow correctly.
3. Create a book, add two chapters, reorder them, and save chapter text; confirm word counts and writing progress update.
4. Open the reader, move to the last chapter, return to the library and confirm reading progress is saved.
5. Generate an outline. Confirm the response labels Gemini when live model generation succeeds, or local template mode when the key is absent or the provider falls back; create a draft book from it.
6. Refresh the page; confirm books persist (only with `MONGODB_URI` set — in-memory mode resets on server restart).

## Single-service option

Serve the built client from the Express server: run `npm run build` in `client/`, copy `client/dist` into a `public/` folder the server serves statically, and set `CLIENT_ORIGIN` to the same origin. This keeps one deployment but couples client releases to server restarts; the split deployment above is preferred for the portfolio demo.
