import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createTestContext } from './helpers.js';

const { api, db } = createTestContext();

describe('GET /api/health', () => {
  it('reports that the app and database are up', async () => {
    const res = await api.get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.recipes, 30);
  });
});

describe('GET /api/recipes', () => {
  it('returns the first page with pagination info', async () => {
    const res = await api.get('/api/recipes');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 30);
    assert.equal(res.body.items.length, 12);
    assert.equal(res.body.page, 1);
    assert.equal(res.body.pageCount, 3);
    assert.ok(Array.isArray(res.body.items[0].tags));
  });

  it('returns the next page without repeating recipes', async () => {
    const first = await api.get('/api/recipes?page=1&limit=10');
    const second = await api.get('/api/recipes?page=2&limit=10');
    const firstIds = new Set(first.body.items.map((item) => item.id));
    assert.equal(second.body.items.length, 10);
    assert.ok(second.body.items.every((item) => !firstIds.has(item.id)));
  });

  it('filters by category', async () => {
    const res = await api.get('/api/recipes?category=smoothie&limit=50');
    assert.equal(res.body.total, 4);
    assert.ok(res.body.items.every((item) => item.category === 'smoothie'));
  });

  it('requires every selected tag to match', async () => {
    const res = await api.get('/api/recipes?tag=high-protein&tag=vegetarian&limit=50');
    assert.ok(res.body.total > 0);
    for (const item of res.body.items) {
      assert.ok(item.tags.includes('high-protein') && item.tags.includes('vegetarian'));
    }

    // Cross-check the API against a plain SQL count.
    const { count } = db
      .prepare(
        `SELECT COUNT(*) AS count FROM recipes r WHERE
           r.id IN (SELECT recipe_id FROM recipe_tags rt JOIN tags t ON t.id = rt.tag_id WHERE t.name = 'high-protein')
       AND r.id IN (SELECT recipe_id FROM recipe_tags rt JOIN tags t ON t.id = rt.tag_id WHERE t.name = 'vegetarian')`,
      )
      .get();
    assert.equal(res.body.total, count);
  });

  it('accepts comma separated tags', async () => {
    const a = await api.get('/api/recipes?tag=budget,quick');
    const b = await api.get('/api/recipes?tag=budget&tag=quick');
    assert.equal(a.body.total, b.body.total);
  });

  it('searches titles and descriptions case-insensitively', async () => {
    const res = await api.get('/api/recipes?q=SALMON');
    assert.ok(res.body.items.some((item) => item.slug === 'baked-salmon-greens'));
  });

  it('treats % in a search as plain text, not a wildcard', async () => {
    const res = await api.get('/api/recipes?q=%25');
    assert.equal(res.body.total, 0);
  });

  it('applies numeric limits together', async () => {
    const res = await api.get('/api/recipes?maxCalories=300&minProtein=15&maxPrep=10&limit=50');
    assert.ok(res.body.items.length > 0);
    for (const item of res.body.items) {
      assert.ok(item.calories <= 300 && item.protein >= 15 && item.prepMinutes <= 10);
    }
  });

  it('sorts by protein, highest first', async () => {
    const res = await api.get('/api/recipes?sort=protein&limit=50');
    const proteins = res.body.items.map((item) => item.protein);
    assert.deepEqual(proteins, [...proteins].sort((a, b) => b - a));
  });

  it('looks recipes up by a list of ids', async () => {
    const res = await api.get('/api/recipes?ids=1,2,3');
    assert.deepEqual(res.body.items.map((item) => item.id).sort(), [1, 2, 3]);
  });

  it('rejects invalid query values with details', async () => {
    const res = await api.get('/api/recipes?sort=random&limit=500&category=pizza');
    assert.equal(res.status, 400);
    assert.ok(res.body.error.details.sort);
    assert.ok(res.body.error.details.limit);
    assert.ok(res.body.error.details.category);
  });

  it('is not vulnerable to SQL injection through the search box', async () => {
    const res = await api.get(`/api/recipes?q=${encodeURIComponent("'; DROP TABLE recipes; --")}`);
    assert.equal(res.status, 200);
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM recipes').get();
    assert.equal(count, 30);
  });
});

describe('GET /api/recipes/:slug', () => {
  it('returns the full recipe and related recipes', async () => {
    const res = await api.get('/api/recipes/protein-oats-bowl');
    assert.equal(res.status, 200);
    const { recipe, related } = res.body;
    assert.equal(recipe.title, 'Protein Oats Bowl');
    assert.ok(recipe.ingredients.length > 0);
    assert.ok(recipe.steps.length > 0);
    assert.equal(recipe.favouriteCount, 0);
    assert.equal(related.length, 3);
    assert.ok(related.every((item) => item.id !== recipe.id));
  });

  it('answers 404 for an unknown recipe', async () => {
    const res = await api.get('/api/recipes/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.message, 'Recipe not found');
  });
});

describe('GET /api/tags', () => {
  it('lists goal tags with counts, most used first', async () => {
    const res = await api.get('/api/tags');
    assert.equal(res.status, 200);
    const counts = res.body.items.map((tag) => tag.count);
    assert.deepEqual(counts, [...counts].sort((a, b) => b - a));
    assert.ok(res.body.items.some((tag) => tag.name === 'high-protein'));
  });
});

describe('unknown routes', () => {
  it('return JSON 404 under /api', async () => {
    const res = await api.get('/api/unknown');
    assert.equal(res.status, 404);
    assert.match(res.body.error.message, /Route not found/);
  });
});
