import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchRecipes } from '../api/recipes.js';
import RecipeGrid from '../components/RecipeGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { ErrorMessage, Loading } from '../components/StateMessage.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import './Home.css';

const GOALS = [
  { tag: 'high-protein', emoji: '💪', title: 'High Protein', text: 'Build and keep muscle.' },
  { tag: 'weight-loss', emoji: '🥬', title: 'Weight Loss', text: 'Lighter meals that still fill you up.' },
  { tag: 'bulking', emoji: '🍚', title: 'Bulking', text: 'Calorie-dense meals for gaining.' },
  { tag: 'recovery', emoji: '🔋', title: 'Recovery', text: 'Refuel after hard training.' },
  { tag: 'budget', emoji: '🪙', title: 'Budget', text: 'Good food for less.' },
  { tag: 'quick', emoji: '⏱️', title: 'Quick Meals', text: 'Ready in about 15 minutes.' },
];

const STEPS = [
  { title: 'Pick a goal', text: 'Choose what you are eating for: protein, weight loss, recovery and more.' },
  { title: 'Filter and search', text: 'Combine goals, categories and keywords to narrow the list.' },
  { title: 'Cook and save', text: 'Open a recipe for steps and nutrition, then save your favourites.' },
];

export default function Home() {
  usePageTitle();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const featured = useFetch((signal) => fetchRecipes({ sort: 'protein', limit: 3 }, signal), []);

  function handleSubmit(event) {
    event.preventDefault();
    const text = query.trim();
    navigate(text ? `/recipes?q=${encodeURIComponent(text)}` : '/recipes');
  }

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="hero-eyebrow">Recipes for every goal</p>
          <h1>Eat for your goal, not just your cravings.</h1>
          <p className="hero-text">
            NourishKit sorts 30 simple recipes by what you want from them: more protein, fewer
            calories, faster prep or a lower budget.
          </p>
          <form className="hero-search" onSubmit={handleSubmit} role="search">
            <SearchBar value={query} onChange={setQuery} placeholder="Try oats, salmon or smoothie" />
            <button type="submit" className="btn btn-primary">
              Find recipes
            </button>
          </form>
        </div>
      </section>

      <section className="container home-section" aria-labelledby="goals-title">
        <h2 id="goals-title">Start with your goal</h2>
        <ul className="goal-grid">
          {GOALS.map((goal) => (
            <li key={goal.tag}>
              <Link className="goal-card" to={`/recipes?tag=${goal.tag}`}>
                <span className="goal-emoji" aria-hidden="true">
                  {goal.emoji}
                </span>
                <span className="goal-title">{goal.title}</span>
                <span className="goal-text">{goal.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="container home-section" aria-labelledby="featured-title">
        <div className="home-section-head">
          <h2 id="featured-title">Most protein-packed</h2>
          <Link to="/recipes?sort=protein">See more</Link>
        </div>
        {featured.loading && !featured.data && <Loading label="Loading recipes" />}
        {featured.error && <ErrorMessage error={featured.error} onRetry={featured.reload} />}
        {featured.data && <RecipeGrid recipes={featured.data.items} />}
      </section>

      <section className="container home-section" aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className="steps">
          {STEPS.map((step, index) => (
            <li key={step.title} className="step">
              <span className="step-number" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
