import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchRecipe } from '../api/recipes.js';
import FavouriteButton from '../components/FavouriteButton.jsx';
import NutritionFacts from '../components/NutritionFacts.jsx';
import RecipeGrid from '../components/RecipeGrid.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { categoryLabel, formatMinutes, tagLabel } from '../utils/format.js';
import './RecipeDetail.css';

export default function RecipeDetail() {
  const { slug } = useParams();
  const { data, error, loading, reload } = useFetch((signal) => fetchRecipe(slug, signal), [slug]);
  usePageTitle(data?.recipe.title);

  if (loading) {
    return (
      <div className="container page">
        <Loading label="Loading recipe" />
      </div>
    );
  }

  if (error?.status === 404) {
    return (
      <div className="container page">
        <EmptyState
          title="Recipe not found"
          action={
            <Link to="/recipes" className="btn btn-primary">
              Browse recipes
            </Link>
          }
        >
          That recipe may have been renamed or removed.
        </EmptyState>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container page">
        <ErrorMessage error={error} onRetry={reload} />
      </div>
    );
  }

  const { recipe, related } = data;

  return (
    <div className="container page">
      <p>
        <Link to="/recipes">&larr; All recipes</Link>
      </p>

      <header className="recipe-header">
        <div
          className="recipe-header-art"
          style={{ background: `var(--cat-${recipe.category}, var(--color-brand-soft))` }}
          aria-hidden="true"
        >
          {recipe.emoji}
        </div>
        <div className="recipe-header-text">
          <p className="recipe-category">{categoryLabel(recipe.category)}</p>
          <h1>{recipe.title}</h1>
          <p className="recipe-description">{recipe.description}</p>

          <ul className="recipe-meta">
            <li>⏱ {formatMinutes(recipe.prepMinutes)}</li>
            <li>
              🍽 {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
            </li>
            <li>🔥 {recipe.calories} kcal</li>
          </ul>

          <ul className="recipe-tags" aria-label="Goals">
            {recipe.tags.map((tag) => (
              <li key={tag}>
                <Link className="pill" to={`/recipes?tag=${tag}`}>
                  {tagLabel(tag)}
                </Link>
              </li>
            ))}
          </ul>

          <div className="recipe-actions">
            <FavouriteButton recipeId={recipe.id} title={recipe.title} />
            <span className="recipe-saved">
              {recipe.favouriteCount === 0
                ? 'Be the first to save this'
                : `Saved by ${recipe.favouriteCount} ${recipe.favouriteCount === 1 ? 'person' : 'people'}`}
            </span>
          </div>
        </div>
      </header>

      <div className="recipe-body">
        <div>
          <Ingredients key={recipe.id} items={recipe.ingredients} />

          <section aria-labelledby="steps-title">
            <h2 id="steps-title">Method</h2>
            <ol className="recipe-steps">
              {recipe.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </section>
        </div>

        <aside>
          <NutritionFacts recipe={recipe} />
        </aside>
      </div>

      {related.length > 0 && (
        <section className="recipe-related" aria-labelledby="related-title">
          <h2 id="related-title">You might also like</h2>
          <RecipeGrid recipes={related} />
        </section>
      )}
    </div>
  );
}

/** Ingredient checklist. Ticks are kept in this page only: handy while shopping or cooking. */
function Ingredients({ items }) {
  const [checked, setChecked] = useState(() => new Set());

  function toggle(index) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <section aria-labelledby="ingredients-title">
      <h2 id="ingredients-title">Ingredients</h2>
      <ul className="ingredients">
        {items.map((item, index) => (
          <li key={index}>
            <label className={checked.has(index) ? 'is-checked' : ''}>
              <input type="checkbox" checked={checked.has(index)} onChange={() => toggle(index)} />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
