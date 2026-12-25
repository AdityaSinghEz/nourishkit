import './FilterPills.css';

/** A row of toggle buttons. `selected` is the list of values currently on. */
export default function FilterPills({ label, options, selected, onToggle }) {
  return (
    <div className="filter-pills" role="group" aria-label={label}>
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            className={`filter-pill ${isSelected ? 'is-selected' : ''}`}
            aria-pressed={isSelected}
            onClick={() => onToggle(option.value)}
          >
            {option.label}
            {option.count !== undefined && <span className="filter-pill-count">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
