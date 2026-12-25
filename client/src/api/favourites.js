import { request } from './client.js';

export const fetchFavourites = (signal) => request('/api/favourites', { signal });
export const addFavourite = (recipeId) => request(`/api/favourites/${recipeId}`, { method: 'PUT' });
export const removeFavourite = (recipeId) => request(`/api/favourites/${recipeId}`, { method: 'DELETE' });

/** Merges favourites saved in the browser into the account after logging in. */
export const syncFavourites = (recipeIds) =>
  request('/api/favourites/sync', { method: 'POST', body: { recipeIds } });
