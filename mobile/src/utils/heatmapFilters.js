import { INCIDENT_TYPES } from '../constants/theme';

// Filter choices for the campus heatmap, and the wording that describes a
// selection. Values match the query parameters of GET /incidents/heatmap.

export const DEFAULT_FILTERS = { type: '', severity: '', days: 90 };

export const PERIOD_OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
];

export const SEVERITY_OPTIONS = [
  { label: 'Any severity', value: '' },
  { label: 'High', value: 'high' },
  { label: 'Medium', value: 'medium' },
  { label: 'Low', value: 'low' },
];

export const TYPE_OPTIONS = [
  { label: 'All types', value: '' },
  ...INCIDENT_TYPES.map(({ label, value }) => ({ label, value })),
];

const labelOf = (options, value) => options.find((o) => o.value === value)?.label || '';

/** True when anything differs from the defaults. */
export const hasActiveFilters = (filters) =>
  filters.type !== DEFAULT_FILTERS.type
  || filters.severity !== DEFAULT_FILTERS.severity
  || filters.days !== DEFAULT_FILTERS.days;

/** e.g. "theft, high severity, last 30 days" — for the empty state and screen readers. */
export const describeFilters = (filters) => {
  const parts = [];
  if (filters.type) parts.push(labelOf(TYPE_OPTIONS, filters.type).toLowerCase());
  if (filters.severity) parts.push(`${filters.severity} severity`);
  parts.push(`last ${filters.days} days`);
  return parts.join(', ');
};

/**
 * One line under the map saying what is shown.
 * `count` is the number of areas (students) or reports (staff); null while loading.
 */
export const summariseResult = ({ count, staff, filters }) => {
  if (count === null) return 'Loading…';
  const noun = staff
    ? `${count} report${count === 1 ? '' : 's'}`
    : `${count} area${count === 1 ? '' : 's'} with 2 or more reports`;
  return `${noun} · ${describeFilters(filters)}`;
};

/** Query for the API: empty values are left out, staff get individual reports. */
export const toQuery = (filters, { staff }) => ({
  ...(filters.type ? { type: filters.type } : {}),
  ...(filters.severity ? { severity: filters.severity } : {}),
  days: filters.days,
  ...(staff ? { precision: 'full' } : {}),
});
