// Vercel serverless entry point. The same Express app used by the local
// server (server/src/index.js) runs here as a single function; the React
// client build is served as static files from the same deployment, so the
// browser talks to /api on the same origin.
//
// Without MONGODB_URI the app uses the seeded in-memory demo store:
// sample books re-seed on every cold start and changes may reset between
// invocations. Set MONGODB_URI in Vercel project settings to persist.
import { config } from '../server/src/config/env.js';
import { createStore } from '../server/src/store/index.js';
import { createAssistant } from '../server/src/services/assistant/index.js';
import { BookService } from '../server/src/services/bookService.js';
import { createApp } from '../server/src/app.js';

let appPromise;

function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const { store, mode } = await createStore(config);
      const assistant = createAssistant(config);
      const service = new BookService(store, assistant);
      return createApp(service, { config, storeMode: mode });
    })();
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
