import { Link } from 'react-router-dom';
import { categoryLabel, formatMinutes, tagLabel } from '../utils/format.js';
import FavouriteButton from './FavouriteButton.jsx';
import './RecipeCard.css';

export default function RecipeCard({ recipe }) {
  return (
    <article className="recipe-card">
      <div
        className="recipe-card-art"
        style={{ background: `var(--cat-${recipe.category}, var(--color-brand-soft))` }}
        aria-hidden="true"
      >
        {recipe.emoji}
      </div>

      <FavouriteButton recipeId={recipe.id} title={recipe.title} className="recipe-card-fav" />

      <div className="recipe-card-body">
        <p className="recipe-card-category">{categoryLabel(recipe.category)}</p>
        <h3>
          {/* The link stretches over the whole card, so the entire card is clickable. */}
          <Link to={`/recipes/${recipe.slug}`} className="recipe-card-link">
            {recipe.title}
          </Link>
        </h3>
        <p className="recipe-card-desc">{recipe.description}</p>

        <ul className="recipe-card-stats" aria-label="Calories, protein and preparation time">
          <li>{recipe.calories} kcal</li>
          <li>{recipe.protein} g protein</li>
          <li>{formatMinutes(recipe.prepMinutes)}</li>
        </ul>

        <ul className="recipe-card-tags" aria-label="Goals">
          {recipe.tags.slice(0, 3).map((tag) => (
            <li key={tag} className="pill">
              {tagLabel(tag)}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
