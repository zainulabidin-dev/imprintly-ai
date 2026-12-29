import { Router } from 'express';
import { asyncRoute } from '../middleware/errorHandler.js';
import { CATEGORIES } from '../utils/validation.js';

export function createApiRouter(service, { storeMode }) {
  const router = Router();

  router.get('/health', (req, res) => {
    res.json({
      ok: true,
      service: 'imprintly-ai-server',
      store: storeMode,
      assistant: {
        provider: service.assistant.provider.id,
        label: service.assistant.provider.label,
        isAiModel: service.assistant.provider.isAiModel,
      },
    });
  });

  router.get('/categories', (req, res) => {
    res.json({ categories: CATEGORIES });
  });

  router.get(
    '/books',
    asyncRoute(async (req, res) => {
      const books = await service.listBooks({
        search: req.query.search || '',
        category: req.query.category || '',
      });
      res.json({ books });
    }),
  );

  router.post(
    '/books',
    asyncRoute(async (req, res) => {
      const book = await service.createBook(req.body || {});
      res.status(201).json({ book });
    }),
  );

  router.get(
    '/books/:id',
    asyncRoute(async (req, res) => {
      res.json({ book: await service.getBook(req.params.id) });
    }),
  );

  router.get(
    '/books/:id/export',
    asyncRoute(async (req, res) => {
      const file = await service.exportManuscript(req.params.id, req.query.format || 'md');
      res.setHeader('Content-Type', file.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
      res.send(file.content);
    }),
  );

  router.patch(
    '/books/:id',
    asyncRoute(async (req, res) => {
      res.json({ book: await service.updateBook(req.params.id, req.body || {}) });
    }),
  );

  router.delete(
    '/books/:id',
    asyncRoute(async (req, res) => {
      res.json(await service.deleteBook(req.params.id));
    }),
  );

  router.post(
    '/books/:id/chapters',
    asyncRoute(async (req, res) => {
      const result = await service.addChapter(req.params.id, req.body || {});
      res.status(201).json(result);
    }),
  );

  router.patch(
    '/books/:id/chapters/:chapterId',
    asyncRoute(async (req, res) => {
      res.json(await service.updateChapter(req.params.id, req.params.chapterId, req.body || {}));
    }),
  );

  router.delete(
    '/books/:id/chapters/:chapterId',
    asyncRoute(async (req, res) => {
      res.json(await service.deleteChapter(req.params.id, req.params.chapterId));
    }),
  );

  router.post(
    '/books/:id/chapters/reorder',
    asyncRoute(async (req, res) => {
      const book = await service.reorderChapters(req.params.id, req.body?.orderedIds);
      res.json({ book });
    }),
  );

  router.patch(
    '/books/:id/progress',
    asyncRoute(async (req, res) => {
      const book = await service.setReadingProgress(req.params.id, req.body?.chapterId ?? null);
      res.json({ book });
    }),
  );

  // Local template assistant (not a real AI model — see services/assistant).
  router.post(
    '/assistant/outline',
    asyncRoute(async (req, res) => {
      res.json({ outline: await service.generateOutline(req.body || {}) });
    }),
  );

  return router;
}
