import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchLibraryNote, fetchLibraryNotes } from '../store/thunks/libraryThunks.js';
import { selectLibraryList, selectLibraryNote, selectLibraryPage } from '../store/selectors/librarySelectors.js';
import useConnectivity from './useConnectivity.js';

// When the connection comes back the data is requested again; on a normal visit the thunk decides.
function useReconnectForce() {
  const { reconnects } = useConnectivity();
  const first = useRef(reconnects);
  return { reconnects, force: reconnects !== first.current };
}

export function useLibraryPage(filtersKey) {
  const dispatch = useDispatch();
  const list = useSelector(selectLibraryList);
  const page = useSelector((state) => selectLibraryPage(state, filtersKey));
  const { reconnects, force } = useReconnectForce();
  useEffect(() => { dispatch(fetchLibraryNotes({ force })); }, [dispatch, reconnects]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    loading: list.status === 'idle' || list.status === 'loading',
    failed: list.status === 'failed',
    error: list.error,
    page,
    cached: list.cached,
    cachedAt: list.cachedAt,
    reload: () => dispatch(fetchLibraryNotes({ force: true })),
  };
}

export function useLibraryNote(id) {
  const dispatch = useDispatch();
  const entry = useSelector((state) => selectLibraryNote(state, id));
  const { reconnects, force } = useReconnectForce();
  useEffect(() => { dispatch(fetchLibraryNote({ id, force })); }, [dispatch, id, reconnects]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    loading: entry.status === 'idle' || entry.status === 'loading',
    failed: entry.status === 'failed',
    error: entry.error,
    note: entry.note,
    cached: entry.cached,
    cachedAt: entry.cachedAt,
    reload: () => dispatch(fetchLibraryNote({ id, force: true })),
  };
}
