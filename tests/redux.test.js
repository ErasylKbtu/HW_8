import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store/store.js';
import { createAssignment, fetchAssignmentById, fetchAssignments, removeAssignment, updateAssignment } from '../src/store/thunks/assignmentsThunks.js';
import { fetchLibraryNote, fetchLibraryNotes } from '../src/store/thunks/libraryThunks.js';
import { invalidateAssignments } from '../src/store/slices/assignmentsSlice.js';
import { showNotice } from '../src/store/slices/notificationsSlice.js';
import {
  selectAssignmentDetails, selectAssignmentsPage, selectAssignmentsStatus, selectCourseOptions, selectDashboard, selectIsSaving,
} from '../src/store/selectors/assignmentsSelectors.js';
import { selectLibraryPage } from '../src/store/selectors/librarySelectors.js';
import { selectNotice } from '../src/store/selectors/notificationsSelectors.js';
import { API_CONFIG } from '../src/api/settings.js';
import { failNextRequest } from '../src/api/fakeApi.js';
import { invalidateCache } from '../src/services/cache.js';

let storage;
beforeEach(() => {
  invalidateCache();
  storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  } });
  Object.assign(API_CONFIG, { minDelay: 3, maxDelay: 3, errorChance: 0 });
});

const draft = { title: 'Redux homework', course: 'Redux', instructor: 'Instructor', description: 'Use slices and thunks.',
  notes: '', dueDate: '2026-12-20', priority: 'High', status: 'To do', estimatedHours: 3 };

// ---- assignments: reading --------------------------------------------------------------------
test('list thunk moves idle -> loading -> succeeded and stores every summary once', async () => {
  const store = createStore();
  assert.equal(selectAssignmentsStatus(store.getState()), 'idle');
  const pending = store.dispatch(fetchAssignments());
  assert.equal(selectAssignmentsStatus(store.getState()), 'loading');
  await pending;
  const { summaries } = store.getState().assignments;
  assert.equal(summaries.status, 'succeeded');
  assert.equal(summaries.items.length, 6);
  assert.equal('description' in summaries.items[0], false);
});

test('a duplicate or still-fresh list request is skipped, force always loads', async () => {
  const store = createStore();
  const first = store.dispatch(fetchAssignments());
  const duplicate = await store.dispatch(fetchAssignments());
  assert.equal(duplicate.meta.condition, true, 'in-flight request is not repeated');
  await first;
  const fresh = await store.dispatch(fetchAssignments());
  assert.equal(fresh.meta.condition, true, 'fresh data is not requested again');
  const forced = await store.dispatch(fetchAssignments({ force: true }));
  assert.equal(forced.type, fetchAssignments.fulfilled.type);
});

test('a failed list request stores a plain error and a retry recovers', async () => {
  const store = createStore();
  failNextRequest('list');
  await store.dispatch(fetchAssignments());
  let { summaries } = store.getState().assignments;
  assert.equal(summaries.status, 'failed');
  assert.match(summaries.error.message, /Simulated network error/);
  assert.equal(summaries.items, null);
  await store.dispatch(fetchAssignments({ force: true }));
  summaries = store.getState().assignments.summaries;
  assert.equal(summaries.status, 'succeeded');
  assert.equal(summaries.error, null);
});

test('a response from an older request cannot overwrite a newer one', () => {
  const store = createStore();
  const arg = { force: true };
  store.dispatch(fetchAssignments.pending('request-A', arg));
  store.dispatch(fetchAssignments.pending('request-B', arg));
  store.dispatch(fetchAssignments.fulfilled([{ id: 'old' }], 'request-A', arg));
  assert.equal(store.getState().assignments.summaries.items, null, 'old answer is ignored');
  store.dispatch(fetchAssignments.fulfilled([{ id: 'new' }], 'request-B', arg));
  assert.deepEqual(store.getState().assignments.summaries.items, [{ id: 'new' }]);
});

test('aborted requests do not leave the list stuck in loading', () => {
  const store = createStore();
  const arg = {};
  store.dispatch(fetchAssignments.pending('request-A', arg));
  store.dispatch({ type: fetchAssignments.rejected.type, meta: { requestId: 'request-A', arg, aborted: true }, error: { name: 'AbortError' } });
  assert.equal(selectAssignmentsStatus(store.getState()), 'idle');
});

test('details are stored per id; a missing assignment keeps its NOT_FOUND code', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  const id = store.getState().assignments.summaries.items[0].id;
  await Promise.all([store.dispatch(fetchAssignmentById({ id })), store.dispatch(fetchAssignmentById({ id: 'missing' }))]);
  assert.ok(selectAssignmentDetails(store.getState(), id).data.description);
  const missing = selectAssignmentDetails(store.getState(), 'missing');
  assert.equal(missing.status, 'failed');
  assert.equal(missing.error.code, 'NOT_FOUND');
  assert.equal(selectAssignmentDetails(store.getState(), 'never-requested').status, 'loading');
});

// ---- assignments: mutations ------------------------------------------------------------------
test('create patches the list and details, marks the list stale and shows a notice', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  const pending = store.dispatch(createAssignment(draft));
  assert.equal(selectIsSaving(store.getState()), true);
  const created = await pending.unwrap();
  const state = store.getState();
  assert.equal(selectIsSaving(state), false);
  assert.equal(state.assignments.summaries.items.length, 7);
  assert.equal(state.assignments.summaries.items[0].id, created.id);
  assert.equal(state.assignments.summaries.stale, true);
  assert.equal(state.assignments.details[created.id].data.title, 'Redux homework');
  assert.equal(selectNotice(state).message, 'Saved “Redux homework”.');
  // the stale flag makes the next list request go to the source instead of being skipped
  const refresh = await store.dispatch(fetchAssignments());
  assert.equal(refresh.type, fetchAssignments.fulfilled.type);
  assert.equal(store.getState().assignments.summaries.stale, false);
});

test('update and remove keep list, details and notices consistent', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  const { id, title } = store.getState().assignments.summaries.items[0];
  await store.dispatch(updateAssignment({ id, changes: { status: 'Completed' } })).unwrap();
  let state = store.getState();
  assert.equal(state.assignments.summaries.items.find((item) => item.id === id).status, 'Completed');
  assert.equal(state.assignments.details[id].data.status, 'Completed');
  await store.dispatch(removeAssignment({ id, title })).unwrap();
  state = store.getState();
  assert.equal(state.assignments.summaries.items.some((item) => item.id === id), false);
  assert.equal(state.assignments.details[id], undefined);
  assert.equal(selectNotice(state).message, `Removed “${title}”.`);
});

test('a failed save changes nothing, reports the error and can be retried', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  failNextRequest('write');
  await assert.rejects(store.dispatch(createAssignment(draft)).unwrap(), { message: /Simulated network error/ });
  let state = store.getState();
  assert.equal(state.assignments.mutation.status, 'failed');
  assert.equal(state.assignments.summaries.items.length, 6);
  assert.equal(selectNotice(state).type, 'error');
  await store.dispatch(createAssignment(draft)).unwrap();
  state = store.getState();
  assert.equal(state.assignments.mutation.status, 'succeeded');
  assert.equal(state.assignments.summaries.items.length, 7);
});

test('only one write can run at a time and validation errors are reported', async () => {
  const store = createStore();
  const first = store.dispatch(createAssignment(draft));
  const second = await store.dispatch(createAssignment({ ...draft, title: 'Second' }));
  assert.equal(second.meta.condition, true);
  await first;
  await assert.rejects(store.dispatch(createAssignment({ ...draft, title: '' })).unwrap(), { message: /title is required/ });
});

test('invalidateAssignments marks the list and every detail as stale', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  const id = store.getState().assignments.summaries.items[0].id;
  await store.dispatch(fetchAssignmentById({ id }));
  store.dispatch(invalidateAssignments());
  assert.equal(store.getState().assignments.summaries.stale, true);
  assert.equal(store.getState().assignments.details[id].stale, true);
});

// ---- selectors -------------------------------------------------------------------------------
test('memoized page selector filters, sorts and paginates, and reuses results', async () => {
  const store = createStore();
  await store.dispatch(fetchAssignments());
  const key = JSON.stringify({ status: 'In progress', priority: 'High' });
  const page = selectAssignmentsPage(store.getState(), key);
  assert.equal(page.total, 2);
  assert.strictEqual(selectAssignmentsPage(store.getState(), key), page, 'same input returns the cached object');
  store.dispatch(showNotice('unrelated change'));
  assert.strictEqual(selectAssignmentsPage(store.getState(), key), page, 'unrelated state changes do not recompute');
  const first = selectAssignmentsPage(store.getState(), '{}');
  assert.equal(first.items.length, 3);
  assert.equal(first.pages, 2);
  assert.equal(selectAssignmentsPage(store.getState(), JSON.stringify({ page: '2' })).page, 2);
  await store.dispatch(createAssignment(draft));
  assert.notStrictEqual(selectAssignmentsPage(store.getState(), key), page, 'new data recomputes');
});

test('dashboard and course selectors derive statistics from one list', async () => {
  const store = createStore();
  assert.deepEqual(selectCourseOptions(store.getState()), []);
  assert.equal(selectAssignmentsPage(store.getState(), '{}'), null);
  await store.dispatch(fetchAssignments());
  const courses = selectCourseOptions(store.getState());
  assert.ok(courses.length > 1);
  assert.strictEqual(selectCourseOptions(store.getState()), courses);
  const all = selectDashboard(store.getState(), '');
  assert.equal(all.total, 6);
  assert.equal(all.open + all.completed, 6);
  assert.equal(all.byStatus.reduce((sum, [, count]) => sum + count, 0), 6);
  const one = selectDashboard(store.getState(), courses[0]);
  assert.equal(one.byCourse.length, 1);
  assert.ok(one.total < all.total);
  assert.strictEqual(selectDashboard(store.getState(), courses[0]), one);
});

// ---- library (public API) --------------------------------------------------------------------
const notes = Array.from({ length: 25 }, (_, i) => ({ userId: 1, id: i + 1, title: `note ${i + 1}`, body: `body ${i + 1}` }));
const json = (data, headers = {}) => new Response(JSON.stringify(data), { status: 200, headers });

test('library list and details use the same slice pattern and keep the cached flag', async () => {
  globalThis.fetch = async (url) => String(url).endsWith('/posts')
    ? json(notes, { 'x-sw-cache': 'hit', 'x-sw-cached-at': '2026-11-19T10:00:00.000Z' })
    : json(notes[2]);
  const store = createStore();
  await store.dispatch(fetchLibraryNotes());
  const { list } = store.getState().library;
  assert.equal(list.status, 'succeeded');
  assert.equal(list.cached, true);
  assert.equal(selectLibraryPage(store.getState(), JSON.stringify({ q: 'body 7' })).total, 1);
  assert.equal(selectLibraryPage(store.getState(), '{}').pages, 3);
  await store.dispatch(fetchLibraryNote({ id: '3' }));
  assert.equal(store.getState().library.details['3'].note.title, 'Note 3');
});

test('library network failures are stored with their code so the UI can open the offline page', async () => {
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  const store = createStore();
  await store.dispatch(fetchLibraryNotes());
  const { list } = store.getState().library;
  assert.equal(list.status, 'failed');
  assert.equal(list.error.code, 'NETWORK');
  globalThis.fetch = async () => json(notes);
  await store.dispatch(fetchLibraryNotes({ force: true }));
  assert.equal(store.getState().library.list.status, 'succeeded');
});
