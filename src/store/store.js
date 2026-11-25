import { configureStore } from '@reduxjs/toolkit';
import assignments, { invalidateAssignments } from './slices/assignmentsSlice.js';
import library from './slices/librarySlice.js';
import notifications from './slices/notificationsSlice.js';
import { DATA_KEY } from '../api/settings.js';

export function createStore(preloadedState) {
  return configureStore({ reducer: { assignments, library, notifications }, preloadedState });
}

export const store = createStore();

// Another tab edited the same browser-local database: mark our copies stale so they are reloaded.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === DATA_KEY || event.key === null) store.dispatch(invalidateAssignments());
  });
}
