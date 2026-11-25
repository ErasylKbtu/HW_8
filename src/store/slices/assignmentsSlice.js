import { createSlice } from '@reduxjs/toolkit';
import { toSummary } from '../../services/service.js';
import { createAssignment, fetchAssignmentById, fetchAssignments, removeAssignment, updateAssignment } from '../thunks/assignmentsThunks.js';

const resource = () => ({ status: 'idle', isFetching: false, error: null, requestId: null, fetchedAt: 0, stale: false });
const failure = (action) => action.payload || { message: action.error.message, code: '' };

export const initialState = {
  summaries: { ...resource(), items: null },   // every assignment, summary fields only
  details: {},                                  // id -> { ...resource(), data }
  mutation: { status: 'idle', error: null },    // create / update / remove in progress
};

// pending / fulfilled / rejected for one read resource, written once and reused for the list and the details.
// A response is applied only while its requestId is still the latest, so an older (stale) response can
// never overwrite a newer one.
function handleRead(builder, thunk, { entry, hasData, apply }) {
  builder
    .addCase(thunk.pending, (state, action) => {
      const target = entry(state, action, true);
      target.requestId = action.meta.requestId;
      target.isFetching = true;
      target.error = null;
      if (!hasData(target)) target.status = 'loading'; // with data on screen, refresh silently
    })
    .addCase(thunk.fulfilled, (state, action) => {
      const target = entry(state, action);
      if (!target || target.requestId !== action.meta.requestId) return;
      apply(target, action.payload);
      target.status = 'succeeded';
      target.isFetching = false;
      target.fetchedAt = Date.now();
      target.stale = false;
    })
    .addCase(thunk.rejected, (state, action) => {
      const target = entry(state, action);
      if (!target || target.requestId !== action.meta.requestId) return;
      target.isFetching = false;
      if (action.meta.aborted) { if (target.status === 'loading') target.status = 'idle'; return; }
      target.status = 'failed';
      target.error = failure(action);
    });
}

function saveDetail(state, item) {
  state.details[item.id] = { ...resource(), status: 'succeeded', fetchedAt: Date.now(), data: item };
}

const slice = createSlice({
  name: 'assignments',
  initialState,
  reducers: {
    // Called after a change made elsewhere (another browser tab): everything is revalidated on next use.
    invalidateAssignments(state) {
      state.summaries.stale = true;
      for (const entry of Object.values(state.details)) entry.stale = true;
    },
    clearMutationError(state) {
      state.mutation = { status: 'idle', error: null };
    },
  },
  extraReducers: (builder) => {
    handleRead(builder, fetchAssignments, {
      entry: (state) => state.summaries,
      hasData: (target) => target.items !== null,
      apply: (target, payload) => { target.items = payload; },
    });
    handleRead(builder, fetchAssignmentById, {
      entry: (state, action, create) => {
        const id = action.meta.arg.id;
        if (create) state.details[id] ??= { ...resource(), data: null };
        return state.details[id];
      },
      hasData: (target) => target.data !== null,
      apply: (target, payload) => { target.data = payload; },
    });

    // Mutations: pending -> fulfilled / rejected.
    for (const thunk of [createAssignment, updateAssignment, removeAssignment]) {
      builder
        .addCase(thunk.pending, (state) => { state.mutation = { status: 'loading', error: null }; })
        .addCase(thunk.rejected, (state, action) => { state.mutation = { status: 'failed', error: failure(action) }; });
    }

    // After a successful write the cached copies are patched from the server answer (instant, no extra
    // request) and the list is marked stale, so it is also refreshed from the source of truth.
    builder
      .addCase(createAssignment.fulfilled, (state, action) => {
        state.mutation = { status: 'succeeded', error: null };
        saveDetail(state, action.payload);
        state.summaries.items?.unshift(toSummary(action.payload));
        state.summaries.stale = true;
      })
      .addCase(updateAssignment.fulfilled, (state, action) => {
        state.mutation = { status: 'succeeded', error: null };
        saveDetail(state, action.payload);
        if (state.summaries.items) {
          state.summaries.items = state.summaries.items.map((item) => item.id === action.payload.id ? toSummary(action.payload) : item);
        }
        state.summaries.stale = true;
      })
      .addCase(removeAssignment.fulfilled, (state, action) => {
        state.mutation = { status: 'succeeded', error: null };
        delete state.details[action.payload.id];
        if (state.summaries.items) state.summaries.items = state.summaries.items.filter((item) => item.id !== action.payload.id);
        state.summaries.stale = true;
      });
  },
});

export const { invalidateAssignments, clearMutationError } = slice.actions;
export default slice.reducer;
