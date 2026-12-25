import './StateMessage.css';

export function Loading({ label = 'Loading' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <span className="state-spinner" aria-hidden="true" />
      <span>{label}...</span>
    </div>
  );
}

export function ErrorMessage({ error, onRetry }) {
  return (
    <div className="state state-error" role="alert">
      <p>
        <strong>Something went wrong.</strong>
      </p>
      <p>{error?.message ?? 'Please try again.'}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="state state-empty">
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
