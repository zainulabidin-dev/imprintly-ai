import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes/api.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(service, { config, storeMode }) {
  const app = express();
  app.use(
    cors({
      origin(origin, callback) {
        // Allow same-origin/non-browser requests and configured client origins.
        if (!origin || config.clientOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin not allowed: ${origin}`));
      },
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', createApiRouter(service, { storeMode }));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
