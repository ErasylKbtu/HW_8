import { createAsyncThunk } from '@reduxjs/toolkit';
import { getLibraryItem, getLibraryNotes } from '../../services/publicApi.js';
import { isFresh, rejectWith } from '../errors.js';

// Public REST API: the whole list is one request, details are requested per note.
export const fetchLibraryNotes = createAsyncThunk(
  'library/fetchNotes',
  async (_arg, { signal, rejectWithValue }) => {
    try { return await getLibraryNotes({ signal }); } catch (error) { return rejectWith(error, rejectWithValue); }
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const { list } = getState().library;
      if (force) return true;
      if (list.isFetching) return false;
      return !(list.status === 'succeeded' && isFresh(list.fetchedAt));
    },
  },
);

export const fetchLibraryNote = createAsyncThunk(
  'library/fetchNote',
  async ({ id }, { signal, rejectWithValue }) => {
    try { return await getLibraryItem(id, { signal }); } catch (error) { return rejectWith(error, rejectWithValue); }
  },
  {
    condition: ({ id, force = false }, { getState }) => {
      const entry = getState().library.details[id];
      if (force || !entry) return true;
      if (entry.isFetching) return false;
      return !(entry.status === 'succeeded' && isFresh(entry.fetchedAt));
    },
  },
);
