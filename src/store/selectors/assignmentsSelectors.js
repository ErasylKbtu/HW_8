import { createSelector } from '@reduxjs/toolkit';
import { queryAssignments, STATUSES } from '../../services/service.js';
import { isOverdue } from '../../format.js';

// ---- plain, reusable input selectors -------------------------------------------------------
export const selectSummaryItems = (state) => state.assignments.summaries.items;
export const selectAssignmentsStatus = (state) => state.assignments.summaries.status;
export const selectAssignmentsError = (state) => state.assignments.summaries.error;
export const selectAssignmentsRefreshing = (state) => state.assignments.summaries.isFetching;
export const selectAssignmentsStale = (state) => state.assignments.summaries.stale;
export const selectIsSaving = (state) => state.assignments.mutation.status === 'loading';
export const selectMutationError = (state) => state.assignments.mutation.error?.message || '';

const LOADING_DETAILS = { status: 'loading', data: null, error: null };
export const selectAssignmentDetails = (state, id) => state.assignments.details[id] ?? LOADING_DETAILS;

// ---- memoized selectors (createSelector) ---------------------------------------------------
// The filter key is the URL query as a JSON string, so equal URLs return the same cached result.
export const selectAssignmentsPage = createSelector(
  [selectSummaryItems, (_state, filtersKey) => filtersKey],
  (items, filtersKey) => items && queryAssignments(items, JSON.parse(filtersKey)),
);

export const selectCourseOptions = createSelector(
  [selectSummaryItems],
  (items) => [...new Set((items ?? []).map((task) => task.course))].sort(),
);

export const selectDashboard = createSelector(
  [selectSummaryItems, selectCourseOptions, (_state, course) => course],
  (items, courses, course) => {
    const tasks = (items ?? []).filter((task) => !course || task.course === course);
    const completed = tasks.filter((task) => task.status === 'Completed').length;
    return {
      total: tasks.length,
      completed,
      open: tasks.length - completed,
      hours: tasks.filter((task) => task.status !== 'Completed').reduce((sum, task) => sum + task.estimatedHours, 0),
      overdue: tasks.filter(isOverdue).length,
      progress: tasks.length ? Math.round(completed / tasks.length * 100) : 0,
      byStatus: STATUSES.map((status) => [status, tasks.filter((task) => task.status === status).length]),
      byCourse: (course ? [course] : courses).map((name) => [name, tasks.filter((task) => task.course === name).length]),
    };
  },
);
