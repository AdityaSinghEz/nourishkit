import './NutritionFacts.css';

/** Nutrition per serving, shown as a small table. Values are estimates. */
export default function NutritionFacts({ recipe }) {
  const rows = [
    ['Calories', `${recipe.calories} kcal`],
    ['Protein', `${recipe.protein} g`],
    ['Carbohydrates', `${recipe.carbs} g`],
    ['Fat', `${recipe.fat} g`],
  ];

  return (
    <section className="nutrition" aria-labelledby="nutrition-title">
      <h2 id="nutrition-title">Nutrition</h2>
      <p className="nutrition-note">Per serving (estimates)</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="nutrition-row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
