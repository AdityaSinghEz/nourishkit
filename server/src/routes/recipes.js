import { Router } from 'express';
import { parseRecipeQuery } from '../middleware/validate.js';
import { notFound } from '../utils/http.js';

export function createRecipesRouter({ recipes }) {
  const router = Router();

  // GET /api/recipes?q=oats&tag=high-protein&category=breakfast&sort=protein&page=2
  router.get('/', (req, res) => {
    const filters = parseRecipeQuery(req.query);
    const { items, total } = recipes.list(filters);

    res.json({
      items,
      total,
      page: filters.page,
      pageSize: filters.limit,
      pageCount: Math.max(1, Math.ceil(total / filters.limit)),
    });
  });

  // GET /api/recipes/protein-oats-bowl
  router.get('/:slug', (req, res) => {
    const recipe = recipes.findBySlug(req.params.slug);
    if (!recipe) throw notFound('Recipe not found');

    res.json({ recipe, related: recipes.findRelated(recipe) });
  });

  return router;
}
