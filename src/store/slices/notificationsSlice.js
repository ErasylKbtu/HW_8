import { createSlice, nanoid } from '@reduxjs/toolkit';
import { createAssignment, removeAssignment, updateAssignment } from '../thunks/assignmentsThunks.js';

// One global notice (toast) for the whole app. Components dispatch showNotice; assignment writes
// create their own notices through extraReducers, so no component has to remember to do it.
const slice = createSlice({
  name: 'notifications',
  initialState: { notice: null },
  reducers: {
    showNotice: {
      reducer(state, action) { state.notice = action.payload; },
      prepare(message, type = 'success') { return { payload: { id: nanoid(), message, type } }; },
    },
    dismissNotice(state) { state.notice = null; },
  },
  extraReducers: (builder) => {
    const saved = (state, action) => { state.notice = { id: action.meta.requestId, message: `Saved “${action.payload.title}”.`, type: 'success' }; };
    builder
      .addCase(createAssignment.fulfilled, saved)
      .addCase(updateAssignment.fulfilled, saved)
      .addCase(removeAssignment.fulfilled, (state, action) => {
        state.notice = { id: action.meta.requestId, message: `Removed “${action.payload.title}”.`, type: 'success' };
      });
    for (const thunk of [createAssignment, updateAssignment, removeAssignment]) {
      builder.addCase(thunk.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.notice = { id: action.meta.requestId, message: action.payload?.message || action.error.message, type: 'error' };
      });
    }
  },
});

export const { showNotice, dismissNotice } = slice.actions;
export default slice.reducer;
