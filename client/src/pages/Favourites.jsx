import { Link } from 'react-router-dom';
import { fetchRecipes } from '../api/recipes.js';
import RecipeGrid from '../components/RecipeGrid.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFavourites } from '../context/FavouritesContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import './Favourites.css';

export default function Favourites() {
  usePageTitle('Favourites');
  const { user } = useAuth();
  const { ids } = useFavourites();

  // The recipe data is fetched by id; the list of ids itself comes from the favourites context.
  const idKey = ids.join(',');
  const { data, error, loading, reload } = useFetch(
    (signal) => (ids.length ? fetchRecipes({ ids: idKey, limit: 50 }, signal) : Promise.resolve({ items: [] })),
    [idKey],
  );

  // Show recipes in the order they were saved, and drop removed ones immediately.
  const byId = new Map((data?.items ?? []).map((recipe) => [recipe.id, recipe]));
  const recipes = ids.map((id) => byId.get(id)).filter(Boolean);

  return (
    <div className="container page">
      <h1>Your favourites</h1>

      {!user && (
        <p className="guest-note">
          You are not logged in, so favourites are saved on this device only.{' '}
          <Link to="/login" state={{ from: '/favourites' }}>
            Log in
          </Link>{' '}
          or <Link to="/register">create an account</Link> to keep them everywhere.
        </p>
      )}

      {loading && !data && ids.length > 0 && <Loading label="Loading favourites" />}
      {error && <ErrorMessage error={error} onRetry={reload} />}

      {!error && ids.length === 0 && (
        <EmptyState
          title="Nothing saved yet"
          action={
            <Link to="/recipes" className="btn btn-primary">
              Find recipes
            </Link>
          }
        >
          Tap the heart on any recipe to save it here.
        </EmptyState>
      )}

      {recipes.length > 0 && <RecipeGrid recipes={recipes} />}
    </div>
  );
}
