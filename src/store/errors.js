// Redux state must be serializable, so thrown Error objects are converted to plain data.
export function toPlainError(error) {
  return { message: error?.message || 'Something went wrong. Please try again.', code: error?.code || '' };
}

// An aborted request is not a failure: rethrow it untouched so createAsyncThunk marks it as aborted.
export function rejectWith(error, rejectWithValue) {
  if (error?.name === 'AbortError') throw error;
  return rejectWithValue(toPlainError(error));
}

// Data is considered fresh for one minute, like the service-level cache underneath.
export const FRESH_MS = 60_000;
export const isFresh = (fetchedAt) => fetchedAt > 0 && Date.now() - fetchedAt < FRESH_MS;
