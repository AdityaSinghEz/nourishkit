import { Router } from 'express';

export function createTagsRouter({ recipes }) {
  const router = Router();

  // GET /api/tags -> [{ name: 'high-protein', count: 12 }, ...]
  router.get('/', (req, res) => {
    res.json({ items: recipes.listTags() });
  });

  return router;
}
