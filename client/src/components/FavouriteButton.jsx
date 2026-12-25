import { useFavourites } from '../context/FavouritesContext.jsx';
import './FavouriteButton.css';

export default function FavouriteButton({ recipeId, title, className = '' }) {
  const { isFavourite, toggle } = useFavourites();
  const active = isFavourite(recipeId);

  return (
    <button
      type="button"
      className={`fav-btn ${active ? 'is-active' : ''} ${className}`.trim()}
      aria-pressed={active}
      aria-label={active ? `Remove ${title} from favourites` : `Save ${title} to favourites`}
      onClick={() => toggle(recipeId)}
    >
      <span aria-hidden="true">{active ? '♥' : '♡'}</span>
    </button>
  );
}
