import { createAsyncThunk } from '@reduxjs/toolkit';
import { createItem, deleteItem, getItem, getItemsList, updateItem } from '../../services/service.js';
import { invalidateCache } from '../../services/cache.js';
import { rejectWith, isFresh } from '../errors.js';

// ---- list fetching -------------------------------------------------------------------------
// One request loads every assignment summary. Filtering, sorting and paging are derived by selectors.
export const fetchAssignments = createAsyncThunk(
  'assignments/fetchAll',
  async ({ force = false } = {}, { signal, rejectWithValue }) => {
    try {
      if (force) invalidateCache(['assignments']);
      return await getItemsList({ signal });
    } catch (error) { return rejectWith(error, rejectWithValue); }
  },
  {
    // Skip the request when the same data is already loading or still fresh (avoids duplicate requests).
    condition: ({ force = false } = {}, { getState }) => {
      const { summaries } = getState().assignments;
      if (force) return true;
      if (summaries.isFetching) return false;
      return !(summaries.status === 'succeeded' && !summaries.stale && isFresh(summaries.fetchedAt));
    },
  },
);

// ---- details fetching ----------------------------------------------------------------------
export const fetchAssignmentById = createAsyncThunk(
  'assignments/fetchById',
  async ({ id, force = false }, { signal, rejectWithValue }) => {
    try {
      if (force) invalidateCache(['assignments']);
      return await getItem(id, { signal });
    } catch (error) { return rejectWith(error, rejectWithValue); }
  },
  {
    condition: ({ id, force = false }, { getState }) => {
      const entry = getState().assignments.details[id];
      if (force || !entry) return true;
      if (entry.isFetching) return false;
      return !(entry.status === 'succeeded' && !entry.stale && isFresh(entry.fetchedAt));
    },
  },
);

// ---- mutations / business operations -------------------------------------------------------
// Only one write may run at a time (the fake API enforces this too).
const writeCondition = (_arg, { getState }) => getState().assignments.mutation.status !== 'loading';

export const createAssignment = createAsyncThunk('assignments/create',
  async (values, { rejectWithValue }) => {
    try { return await createItem(values); } catch (error) { return rejectWith(error, rejectWithValue); }
  }, { condition: writeCondition });

export const updateAssignment = createAsyncThunk('assignments/update',
  async ({ id, changes }, { rejectWithValue }) => {
    try { return await updateItem(id, changes); } catch (error) { return rejectWith(error, rejectWithValue); }
  }, { condition: writeCondition });

export const removeAssignment = createAsyncThunk('assignments/remove',
  async ({ id, title }, { rejectWithValue }) => {
    try { await deleteItem(id); return { id, title }; } catch (error) { return rejectWith(error, rejectWithValue); }
  }, { condition: writeCondition });
