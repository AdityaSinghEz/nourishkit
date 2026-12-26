import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchRecipes, fetchTags } from '../api/recipes.js';
import FilterPills from '../components/FilterPills.jsx';
import OnlineResults from '../components/OnlineResults.jsx';
import Pagination from '../components/Pagination.jsx';
import RecipeGrid from '../components/RecipeGrid.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { EmptyState, ErrorMessage, Loading } from '../components/StateMessage.jsx';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useFetch } from '../hooks/useFetch.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { CATEGORIES, SORT_OPTIONS, categoryLabel, tagLabel } from '../utils/format.js';
import './Recipes.css';

const PAGE_SIZE = 12;

/**
 * The browse page. All filters live in the URL (?q=oats&tag=high-protein&page=2),
 * so a filtered list can be bookmarked, shared and reached with the back button.
 */
export default function Recipes() {
  usePageTitle('Recipes');
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const tags = params.getAll('tag');
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const page = Math.max(1, Number(params.get('page')) || 1);

  function updateParams(changes, { replace = false } = {}) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      next.delete(key);
      if (Array.isArray(value)) value.forEach((item) => next.append(key, item));
      else if (value) next.set(key, value);
    }
    setParams(next, { replace });
  }

  // Typing updates the URL only after a short pause, so we do not search on every key.
  const [searchText, setSearchText] = useState(q);
  const debouncedText = useDebouncedValue(searchText, 300);
  const lastPushedQuery = useRef(q);

  useEffect(() => {
    if (debouncedText.trim() === q) return;
    lastPushedQuery.current = debouncedText.trim();
    updateParams({ q: debouncedText.trim(), page: '' }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedText]);

  // If the URL changes from outside (a link on another page), show it in the box.
  useEffect(() => {
    if (q !== lastPushedQuery.current) {
      lastPushedQuery.current = q;
      setSearchText(q);
    }
  }, [q]);

  const tagList = useFetch((signal) => fetchTags(signal), []);
  const recipes = useFetch(
    (signal) => fetchRecipes({ q, tag: tags, category, sort, page, limit: PAGE_SIZE }, signal),
    [q, tags.join(','), category, sort, page],
  );

  const tagOptions = (tagList.data?.items ?? []).map((tag) => ({
    value: tag.name,
    label: tagLabel(tag.name),
    count: tag.count,
  }));

  const hasFilters = Boolean(q || tags.length || category || sort !== 'newest');

  function toggleTag(tag) {
    const next = tags.includes(tag) ? tags.filter((item) => item !== tag) : [...tags, tag];
    updateParams({ tag: next, page: '' });
  }

  function resetFilters() {
    setSearchText('');
    lastPushedQuery.current = '';
    setParams({});
  }

  function changePage(nextPage) {
    updateParams({ page: nextPage > 1 ? String(nextPage) : '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const data = recipes.data;

  return (
    <div className="container page">
      <h1>Recipes</h1>

      <div className="filters">
        <SearchBar value={searchText} onChange={setSearchText} placeholder="Search by name or ingredient" />

        <div className="filters-group">
          <p className="filters-label" id="goals-label">
            Goals
          </p>
          {tagList.error ? (
            <p className="field-error">Goals could not be loaded.</p>
          ) : (
            <FilterPills
              label="Goals"
              options={tagOptions}
              selected={tags}
              onToggle={toggleTag}
            />
          )}
        </div>

        <div className="filters-row">
          <div className="field">
            <label htmlFor="category">Meal</label>
            <select
              id="category"
              className="select"
              value={category}
              onChange={(event) => updateParams({ category: event.target.value, page: '' })}
            >
              <option value="">All meals</option>
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {categoryLabel(item)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select
              id="sort"
              className="select"
              value={sort}
              onChange={(event) => updateParams({ sort: event.target.value, page: '' })}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {hasFilters && (
            <button type="button" className="btn btn-ghost filters-reset" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>
      </div>

      <p className="results-count" aria-live="polite">
        {data ? `${data.total} ${data.total === 1 ? 'recipe' : 'recipes'}` : ' '}
      </p>

      {recipes.loading && !data && <Loading label="Loading recipes" />}
      {recipes.error && <ErrorMessage error={recipes.error} onRetry={recipes.reload} />}

      {data && data.items.length === 0 && (
        <EmptyState
          title="No recipes match"
          action={
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Clear filters
            </button>
          }
        >
          Try removing a goal or searching for something else.
        </EmptyState>
      )}

      {data && data.items.length > 0 && (
        <div className={recipes.loading ? 'results is-refreshing' : 'results'}>
          <RecipeGrid recipes={data.items} />
          <Pagination page={data.page} pageCount={data.pageCount} onChange={changePage} />
        </div>
      )}

      <OnlineResults query={q} />
    </div>
  );
}
