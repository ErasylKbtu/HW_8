import { createSlice } from '@reduxjs/toolkit';
import { fetchLibraryNote, fetchLibraryNotes } from '../thunks/libraryThunks.js';

const resource = () => ({ status: 'idle', isFetching: false, error: null, requestId: null, fetchedAt: 0, cached: false, cachedAt: null });

export const initialState = {
  list: { ...resource(), notes: null },
  details: {}, // id -> { ...resource(), note }
};

// Same pending / fulfilled / rejected handling for the list and for each note.
function handleRead(builder, thunk, { entry, hasData, apply }) {
  builder
    .addCase(thunk.pending, (state, action) => {
      const target = entry(state, action, true);
      target.requestId = action.meta.requestId;
      target.isFetching = true;
      target.error = null;
      if (!hasData(target)) target.status = 'loading';
    })
    .addCase(thunk.fulfilled, (state, action) => {
      const target = entry(state, action);
      if (!target || target.requestId !== action.meta.requestId) return; // stale response
      apply(target, action.payload);
      target.cached = action.payload.cached;       // true when the service worker answered from its cache
      target.cachedAt = action.payload.cachedAt;
      target.status = 'succeeded';
      target.isFetching = false;
      target.fetchedAt = Date.now();
    })
    .addCase(thunk.rejected, (state, action) => {
      const target = entry(state, action);
      if (!target || target.requestId !== action.meta.requestId) return;
      target.isFetching = false;
      if (action.meta.aborted) { if (target.status === 'loading') target.status = 'idle'; return; }
      target.status = 'failed';
      target.error = action.payload || { message: action.error.message, code: '' };
    });
}

const slice = createSlice({
  name: 'library',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    handleRead(builder, fetchLibraryNotes, {
      entry: (state) => state.list,
      hasData: (target) => target.notes !== null,
      apply: (target, payload) => { target.notes = payload.notes; },
    });
    handleRead(builder, fetchLibraryNote, {
      entry: (state, action, create) => {
        const id = action.meta.arg.id;
        if (create) state.details[id] ??= { ...resource(), note: null };
        return state.details[id];
      },
      hasData: (target) => target.note !== null,
      apply: (target, payload) => { target.note = payload.note; },
    });
  },
});

export default slice.reducer;
