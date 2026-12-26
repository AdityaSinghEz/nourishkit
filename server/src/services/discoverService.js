import { HttpError } from '../utils/http.js';

const SEARCH_URL = 'https://api.spoonacular.com/recipes/complexSearch';
const CACHE_MS = 60 * 60 * 1000; // results are never kept longer than an hour
const MAX_CACHED = 100;

function toRecipe(item) {
  const amount = (name) => {
    const found = item.nutrition?.nutrients?.find((nutrient) => nutrient.name === name);
    return found ? Math.round(found.amount) : null;
  };
  return {
    id: item.id,
    title: item.title,
    image: item.image ?? null,
    minutes: item.readyInMinutes ?? null,
    calories: amount('Calories'),
    protein: amount('Protein'),
    url: item.spoonacularSourceUrl ?? item.sourceUrl ?? null,
  };
}

/**
 * Searches Spoonacular for recipes beyond our own collection. The API key stays
 * on the server, and repeat searches are served from memory to save quota.
 */
export function createDiscoverService({ apiKey, fetchImpl = fetch }) {
  const cache = new Map(); // query -> { items, expiresAt }

  return {
    async search(query) {
      if (!apiKey) throw new HttpError(503, 'Online search is not set up on this server');

      const key = query.toLowerCase();
      const cached = cache.get(key);
      if (cached && cached.expiresAt > Date.now()) return cached.items;

      const url = new URL(SEARCH_URL);
      url.search = new URLSearchParams({
        query,
        number: '6',
        addRecipeInformation: 'true',
        addRecipeNutrition: 'true',
      }).toString();

      let data;
      try {
        const response = await fetchImpl(url, {
          headers: { 'x-api-key': apiKey },
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 402) {
          throw new HttpError(503, 'Online search has reached its daily limit. Try again tomorrow.');
        }
        if (!response.ok) throw new Error(`Spoonacular answered ${response.status}`);
        data = await response.json();
      } catch (error) {
        if (error instanceof HttpError) throw error;
        throw new HttpError(502, 'Online search is unavailable right now');
      }

      const items = (data.results ?? []).map(toRecipe);
      if (cache.size >= MAX_CACHED) cache.delete(cache.keys().next().value);
      cache.set(key, { items, expiresAt: Date.now() + CACHE_MS });
      return items;
    },
  };
}
