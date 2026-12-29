export default function Header({ view, onNavigate }) {
  return (
    <header className="site-header">
      <button type="button" className="brand" aria-label="Imprintly AI — go to library" onClick={() => onNavigate({ name: 'library' })}>
        <span className="brand-mark" aria-hidden="true">I</span>
        <span className="brand-text">
          <strong>Imprintly AI</strong>
          <small>Books, drafted page by page.</small>
        </span>
      </button>
      <nav className="site-nav" aria-label="Primary">
        <button
          type="button"
          className={view === 'library' ? 'nav-link is-active' : 'nav-link'}
          onClick={() => onNavigate({ name: 'library' })}
          aria-current={view === 'library' ? 'page' : undefined}
        >
          Library
        </button>
        <button
          type="button"
          className={view === 'assistant' ? 'nav-link is-active' : 'nav-link'}
          onClick={() => onNavigate({ name: 'assistant' })}
          aria-current={view === 'assistant' ? 'page' : undefined}
        >
          Drafting assistant
        </button>
      </nav>
    </header>
  );
}
