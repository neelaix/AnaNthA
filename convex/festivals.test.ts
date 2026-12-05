import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from './_generated/api';
import schema from './schema';

const modules = import.meta.glob('./**/*.ts');

describe('festivals.list', () => {
  it('returns the curated Indian festival calendar for a year, sorted by date', async () => {
    const t = convexTest(schema, modules);
    const result = await t.query(api.festivals.list, { year: 2026 });

    expect(result.year).toBe(2026);
    expect(result.festivals.length).toBeGreaterThan(10);

    const republicDay = result.festivals.find((item) => item.id === 'republic-day');
    expect(republicDay?.date).toBe('2026-01-26');

    const diwali = result.festivals.find((item) => item.id === 'diwali');
    expect(diwali?.date).toBe('2026-11-08');

    for (const festival of result.festivals) {
      expect(festival.date.startsWith('2026-')).toBe(true);
      expect(festival.name.length).toBeGreaterThan(0);
    }

    const dates = result.festivals.map((item) => item.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('filters regional festivals by region while keeping national ones', async () => {
    const t = convexTest(schema, modules);
    const result = await t.query(api.festivals.list, { year: 2026, region: 'tn' });

    const ids = result.festivals.map((item) => item.id);
    expect(ids).toContain('pongal');
    expect(ids).toContain('republic-day');
    expect(ids).not.toContain('lohri');
    expect(result.region).toBe('TN');
  });

  it('exposes the years that have date-specific festivals', async () => {
    const t = convexTest(schema, modules);
    const years = await t.query(api.festivals.years, {});
    expect(years).toContain(2026);
    expect(years).toContain(2030);
  });
});
