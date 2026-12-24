import {
  DEFAULT_FILTERS, TYPE_OPTIONS, hasActiveFilters, describeFilters, summariseResult, toQuery,
} from '../heatmapFilters';

describe('heatmapFilters', () => {
  it('offers every incident type plus "All types"', () => {
    expect(TYPE_OPTIONS[0]).toEqual({ label: 'All types', value: '' });
    expect(TYPE_OPTIONS.map((o) => o.value)).toEqual(expect.arrayContaining(['theft', 'fire', 'medical', 'other']));
    expect(TYPE_OPTIONS).toHaveLength(10);
  });

  it('knows when filters differ from the defaults', () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, days: 7 })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, type: 'theft' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, severity: 'high' })).toBe(true);
  });

  it('describes a selection in words', () => {
    expect(describeFilters(DEFAULT_FILTERS)).toBe('last 90 days');
    expect(describeFilters({ type: 'unauthorized_access', severity: 'high', days: 30 }))
      .toBe('unauthorized access, high severity, last 30 days');
  });

  it('summarises results differently for students and staff', () => {
    expect(summariseResult({ count: null, staff: false, filters: DEFAULT_FILTERS })).toBe('Loading…');
    expect(summariseResult({ count: 1, staff: false, filters: DEFAULT_FILTERS }))
      .toBe('1 area with 2 or more reports · last 90 days');
    expect(summariseResult({ count: 4, staff: true, filters: { ...DEFAULT_FILTERS, type: 'theft' } }))
      .toBe('4 reports · theft, last 90 days');
  });

  it('builds the API query', () => {
    expect(toQuery(DEFAULT_FILTERS, { staff: false })).toEqual({ days: 90 });
    expect(toQuery({ type: 'fire', severity: 'high', days: 7 }, { staff: true }))
      .toEqual({ type: 'fire', severity: 'high', days: 7, precision: 'full' });
  });
});
