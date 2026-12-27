import { daysOf, firstDay } from './period';

test('each period includes its last day', () => {
  expect(firstDay('week', '2026-12-24')).toBe('2026-12-18');
  expect(firstDay('month', '2026-12-24')).toBe('2026-11-25');
  expect(firstDay('quarter', '2026-12-24')).toBe('2026-09-26');
  expect(firstDay('year', '2026-12-24')).toBe('2025-12-25');
});

test('the days of a period go from the first to the last', () => {
  const days = daysOf('week', '2027-01-02');
  expect(days).toHaveLength(7);
  expect([days[0], days[6]]).toEqual(['2026-12-27', '2027-01-02']);
  expect(daysOf('year', '2026-12-24')).toHaveLength(365);
});
