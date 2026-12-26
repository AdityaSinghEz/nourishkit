import { compactParams } from '../utils/format.js';
import { request, toQueryString } from './client.js';

/** Lists recipes. `params` can hold q, tag (array), category, sort, page, limit, ids. */
export function fetchRecipes(params = {}, signal) {
  return request(`/api/recipes${toQueryString(compactParams(params))}`, { signal });
}

export function fetchRecipe(slug, signal) {
  return request(`/api/recipes/${encodeURIComponent(slug)}`, { signal });
}

export function searchOnline(query) {
  return request(`/api/discover${toQueryString({ q: query })}`);
}

export function fetchTags(signal) {
  return request('/api/tags', { signal });
}
