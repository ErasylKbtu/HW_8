import { createSelector } from '@reduxjs/toolkit';
import { queryLibrary } from '../../services/publicApi.js';

export const selectLibraryList = (state) => state.library.list;
export const selectLibraryNotes = (state) => state.library.list.notes;

const LOADING = { status: 'loading', note: null, error: null, cached: false, cachedAt: null };
export const selectLibraryNote = (state, id) => state.library.details[id] ?? LOADING;

// Search and paging are derived from the single stored list, memoized per URL query.
export const selectLibraryPage = createSelector(
  [selectLibraryNotes, (_state, filtersKey) => filtersKey],
  (notes, filtersKey) => notes && queryLibrary(notes, JSON.parse(filtersKey)),
);
