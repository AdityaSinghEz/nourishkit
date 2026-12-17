import { Router } from 'express';
import { parseId, parseSyncBody } from '../middleware/validate.js';
import { notFound } from '../utils/http.js';

export function createFavouritesRouter({ favourites, recipes, requireAuth }) {
  const router = Router();
  router.use(requireAuth);

  // GET /api/favourites -> { ids, items }  (newest favourite first)
  router.get('/', (req, res) => {
    const ids = favourites.listIds(req.user.id);
    res.json({ ids, items: recipes.findByIds(ids) });
  });

  // POST /api/favourites/sync { recipeIds } merges favourites saved in the browser
  // while logged out into the account. Safe to call more than once.
  router.post('/sync', (req, res) => {
    const recipeIds = parseSyncBody(req.body);
    favourites.addMany(req.user.id, recipeIds);
    res.json({ ids: favourites.listIds(req.user.id) });
  });

  // PUT /api/favourites/:recipeId -> idempotent: favouriting twice is fine
  router.put('/:recipeId', (req, res) => {
    const recipeId = parseId(req.params.recipeId, 'recipeId');
    if (!recipes.exists(recipeId)) throw notFound('Recipe not found');
    favourites.add(req.user.id, recipeId);
    res.json({ recipeId, favourited: true });
  });

  // DELETE /api/favourites/:recipeId
  router.delete('/:recipeId', (req, res) => {
    const recipeId = parseId(req.params.recipeId, 'recipeId');
    favourites.remove(req.user.id, recipeId);
    res.json({ recipeId, favourited: false });
  });

  return router;
}
