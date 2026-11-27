import { describe, expect, it } from 'vitest';
import { buildFilterQueryString } from './api';

describe('buildFilterQueryString', () => {
  it('builds query string omitting undefined, empty, and false values', () => {
    const qs = buildFilterQueryString({
      q: 'kopi',
      district: '',
      has_phone: true,
      needs_follow_up: false,
      page: 2
    });
    expect(qs).toBe('?q=kopi&has_phone=true&page=2');
  });

  it('returns empty string when no active filters', () => {
    expect(buildFilterQueryString({ q: '', has_phone: false })).toBe('');
  });
});
