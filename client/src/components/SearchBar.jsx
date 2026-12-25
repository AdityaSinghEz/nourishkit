import { useId } from 'react';
import './SearchBar.css';

export default function SearchBar({ value, onChange, label = 'Search recipes', placeholder }) {
  const id = useId();

  return (
    <div className="search-bar">
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <span className="search-bar-icon" aria-hidden="true">
        🔍
      </span>
      <input
        id={id}
        className="input search-bar-input"
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
