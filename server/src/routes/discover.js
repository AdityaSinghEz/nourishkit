import { Router } from 'express';
import { asyncHandler, badRequest } from '../utils/http.js';

export function createDiscoverRouter({ discoverService, limiter }) {
  const router = Router();

  // GET /api/discover?q=paneer
  router.get(
    '/',
    limiter,
    asyncHandler(async (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      if (q.length < 2 || q.length > 60) throw badRequest('Search for 2 to 60 characters');

      res.json({ items: await discoverService.search(q) });
    }),
  );

  return router;
}
