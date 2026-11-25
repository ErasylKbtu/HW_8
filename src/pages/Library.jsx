import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import { useLibraryPage } from '../hooks/useLibrary.js';
import useConnectivity from '../hooks/useConnectivity.js';
import useDebouncedParam from '../hooks/useDebouncedParam.js';
import Icon from '../components/Icon.jsx';
import { ErrorView, Loading } from '../components/StateViews.jsx';
import CachedNotice from '../pwa/CachedNotice.jsx';

export default function Library() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const { online } = useConnectivity();
  const filters = Object.fromEntries(params);
  const { loading, failed, error, page: result, cached, cachedAt, reload } = useLibraryPage(JSON.stringify(filters));

  function change(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next, { replace: name === 'q' });
  }
  const [search, setSearch] = useDebouncedParam(filters.q || '', (value) => change('q', value));
  function clear() { setSearch(''); setParams({}); }

  // Not saved yet and no connection: the navigation cannot complete, so show the offline page.
  if (failed && error.code === 'NETWORK' && !online) {
    return <Navigate to="/offline" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <>
    <section className="page-heading"><div><p className="eyebrow">PUBLIC STUDY LIBRARY</p><h1>Library<span>.</span></h1><p>Study notes from a public API. Notes you open stay available offline.</p></div></section>
    <section className="panel filters-panel" aria-label="Library search">
      <label className="search-field"><Icon name="search" size={18} /><input aria-label="Search notes" placeholder="Search notes…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    </section>
    {loading ? <Loading text="Loading the library…" /> : failed ? <ErrorView title="Couldn't load the library" message={error.message} onRetry={reload} /> : <>
      {cached && <CachedNotice cachedAt={cachedAt} onRefresh={reload} />}
      <div className="results-heading"><p><strong>{result.total}</strong> notes found</p><span>Page {result.page} of {result.pages}</span></div>
      {result.items.length ? <div className="cards-grid">{result.items.map((note) => <article className="assignment-card library-card" key={note.id}>
        <div className="card-top"><span className="task-symbol"><Icon name="book" size={23} /></span><span className="badge">Note {note.id}</span></div>
        <p className="task-course">Author {note.userId}</p>
        <h2><Link to={`/library/${note.id}`} state={{ from: `/library${location.search}` }}>{note.title}</Link></h2>
        <p className="library-excerpt">{note.body.replaceAll('\n', ' ').slice(0, 90)}…</p>
        <div className="card-last"><span>Read note</span><Link aria-label={`Open ${note.title}`} to={`/library/${note.id}`} state={{ from: `/library${location.search}` }}><Icon name="arrow" size={19} /></Link></div>
      </article>)}</div> : <div className="state-view panel"><span className="state-icon"><Icon name="search" size={28} /></span><h3>No notes found</h3><p>Try a different search.</p><button className="button secondary" onClick={clear}>Clear search</button></div>}
      <nav className="pagination" aria-label="Library pages"><button className="button secondary" disabled={result.page === 1} onClick={() => change('page', String(result.page - 1))}>Previous</button><span>{result.page} / {result.pages}</span><button className="button secondary" disabled={result.page === result.pages} onClick={() => change('page', String(result.page + 1))}>Next</button></nav>
    </>}
  </>;
}
