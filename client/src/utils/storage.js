// localStorage can throw (private mode, storage full, blocked cookies), so every
// access is wrapped. The app keeps working without storage; it just forgets things.

const TOKEN_KEY = 'nourishkit.token';
const FAVOURITES_KEY = 'nourishkit.favourites';

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore: storage is unavailable */
  }
}

function remove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore: storage is unavailable */
  }
}

export const getToken = () => read(TOKEN_KEY);
export const setToken = (token) => write(TOKEN_KEY, token);
export const clearToken = () => remove(TOKEN_KEY);

/** Favourites saved while logged out: a list of recipe ids. */
export function getLocalFavourites() {
  try {
    const parsed = JSON.parse(read(FAVOURITES_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

export const setLocalFavourites = (ids) => write(FAVOURITES_KEY, JSON.stringify(ids));
export const clearLocalFavourites = () => remove(FAVOURITES_KEY);
