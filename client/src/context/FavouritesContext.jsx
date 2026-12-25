import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { addFavourite, fetchFavourites, removeFavourite, syncFavourites } from '../api/favourites.js';
import {
  clearLocalFavourites,
  getLocalFavourites,
  setLocalFavourites,
} from '../utils/storage.js';
import { useAuth } from './AuthContext.jsx';

const FavouritesContext = createContext(null);

/**
 * Favourites live in two places:
 *  - logged out: in this browser's localStorage
 *  - logged in:  in the database, so they follow the user to other devices
 * When a guest logs in, their browser favourites are merged into the account.
 */
export function FavouritesProvider({ children }) {
  const { user, status } = useAuth();
  const userId = user?.id ?? null;

  const [ids, setIdsState] = useState(getLocalFavourites);
  const [error, setError] = useState(null);
  // The ref always holds the latest list so quick double clicks do not use stale data.
  const idsRef = useRef(ids);
  const setIds = useCallback((next) => {
    idsRef.current = next;
    setIdsState(next);
  }, []);

  useEffect(() => {
    if (status !== 'ready') return undefined;
    if (!userId) {
      setIds(getLocalFavourites());
      return undefined;
    }

    let cancelled = false;
    (async () => {
      try {
        const local = getLocalFavourites();
        const result = local.length ? await syncFavourites(local) : await fetchFavourites();
        if (cancelled) return;
        setIds(result.ids);
        clearLocalFavourites();
      } catch (loadError) {
        if (!cancelled) setError(loadError.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, status, setIds]);

  const toggle = useCallback(
    async (recipeId) => {
      const previous = idsRef.current;
      const wasFavourite = previous.includes(recipeId);
      // Update the screen first, then tell the server. If that fails, undo.
      setIds(wasFavourite ? previous.filter((id) => id !== recipeId) : [recipeId, ...previous]);
      setError(null);

      if (!userId) {
        setLocalFavourites(idsRef.current);
        return;
      }
      try {
        await (wasFavourite ? removeFavourite(recipeId) : addFavourite(recipeId));
      } catch (toggleError) {
        setIds(previous);
        setError(toggleError.message);
      }
    },
    [userId, setIds],
  );

  const value = useMemo(() => {
    const idSet = new Set(ids);
    return {
      ids,
      count: ids.length,
      isFavourite: (recipeId) => idSet.has(recipeId),
      toggle,
      error,
      clearError: () => setError(null),
    };
  }, [ids, toggle, error]);

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) throw new Error('useFavourites must be used inside <FavouritesProvider>');
  return context;
}
