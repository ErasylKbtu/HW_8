import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAssignmentById, fetchAssignments } from '../store/thunks/assignmentsThunks.js';
import {
  selectAssignmentDetails, selectAssignmentsError, selectAssignmentsPage, selectAssignmentsRefreshing,
  selectAssignmentsStale, selectAssignmentsStatus, selectCourseOptions, selectDashboard,
} from '../store/selectors/assignmentsSelectors.js';

// Loads the summaries into the store (the thunk skips the request when the data is fresh or already loading).
function useSummaries() {
  const dispatch = useDispatch();
  const status = useSelector(selectAssignmentsStatus);
  const error = useSelector(selectAssignmentsError);
  const refreshing = useSelector(selectAssignmentsRefreshing);
  const stale = useSelector(selectAssignmentsStale);
  useEffect(() => { dispatch(fetchAssignments()); }, [dispatch, stale]);
  return {
    loading: status === 'idle' || status === 'loading',
    failed: status === 'failed',
    error,
    refreshing,
    reload: () => dispatch(fetchAssignments({ force: true })),
  };
}

// Assignments page: the current URL filters (as a JSON string) select one memoized page of results.
export function useAssignmentsPage(filtersKey) {
  const summaries = useSummaries();
  const page = useSelector((state) => selectAssignmentsPage(state, filtersKey));
  const courses = useSelector(selectCourseOptions);
  return { ...summaries, page, courses };
}

// Dashboard: statistics for the selected course, computed by a memoized selector.
export function useDashboard(course) {
  const summaries = useSummaries();
  const stats = useSelector((state) => selectDashboard(state, course));
  const courses = useSelector(selectCourseOptions);
  return { ...summaries, stats, courses };
}

// One assignment with its full fields.
export function useAssignmentDetails(id) {
  const dispatch = useDispatch();
  const entry = useSelector((state) => selectAssignmentDetails(state, id));
  const stale = Boolean(entry.stale);
  useEffect(() => { dispatch(fetchAssignmentById({ id })); }, [dispatch, id, stale]);
  return {
    loading: entry.status === 'idle' || entry.status === 'loading',
    failed: entry.status === 'failed',
    error: entry.error,
    task: entry.data,
    reload: () => dispatch(fetchAssignmentById({ id, force: true })),
  };
}
