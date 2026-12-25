import RecipeCard from './RecipeCard.jsx';
import './RecipeGrid.css';

export default function RecipeGrid({ recipes }) {
  return (
    <ul className="recipe-grid">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <RecipeCard recipe={recipe} />
        </li>
      ))}
    </ul>
  );
}
