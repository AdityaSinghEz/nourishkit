import { useEffect, useState } from 'react';
import { searchOnline } from '../api/recipes.js';
import './OnlineResults.css';

/** Optional search beyond our own recipes. Runs only on click, to save API quota. */
export default function OnlineResults({ query }) {
  const [state, setState] = useState({ status: 'idle' });

  // A new search term clears the old results.
  useEffect(() => setState({ status: 'idle' }), [query]);

  if (query.length < 2) return null;

  async function load() {
    setState({ status: 'loading', query });
    try {
      const { items } = await searchOnline(query);
      setState({ status: 'done', query, items });
    } catch (error) {
      setState({ status: 'error', query, message: error.message });
    }
  }

  const current = state.query === query ? state : { status: 'idle' };

  return (
    <section className="online">
      <h2>More from the web</h2>
      {current.status !== 'done' && (
        <button type="button" className="btn btn-ghost" onClick={load} disabled={current.status === 'loading'}>
          {current.status === 'loading' ? 'Searching...' : `Search online for "${query}"`}
        </button>
      )}
      {current.status === 'error' && <p className="field-error">{current.message}</p>}
      {current.status === 'done' && current.items.length === 0 && <p>Nothing found online.</p>}
      {current.status === 'done' && current.items.length > 0 && (
        <ul className="online-grid">
          {current.items.map((item) => (
            <li key={item.id} className="online-card">
              {item.image && <img src={item.image} alt="" loading="lazy" />}
              <a href={item.url} target="_blank" rel="noreferrer">
                {item.title}
              </a>
              <p>
                {[
                  item.calories !== null && `${item.calories} kcal`,
                  item.protein !== null && `${item.protein} g protein`,
                  item.minutes !== null && `${item.minutes} min`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="online-credit">
        Online results from{' '}
        <a href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">
          spoonacular
        </a>
        . Goal and meal filters do not apply to them.
      </p>
    </section>
  );
}
