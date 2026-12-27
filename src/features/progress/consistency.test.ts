import type { DailyLog } from '@/shared/types/dailyLog';

import { consistencyOf, nextMonth, previousMonth, weeksOf } from './consistency';

const full = (date: string): DailyLog => ({
  _id: date,
  date,
  weight: { value: 75, unit: 'kg' },
  sleepMinutes: 440,
  nutrition: { kcal: 2000, proteinG: 120 },
  steps: 0,
});

test('counts from the first day with any entry until today', () => {
  const logs = [
    { _id: 'a', date: '2026-12-01', steps: 5000 },
    full('2026-12-02'),
    full('2026-12-04'),
    { ...full('2026-12-05'), nutrition: { kcal: 2000 } },
  ];
  const result = consistencyOf(logs, '2026-12-08');
  expect(result?.firstDay).toBe('2026-12-01');
  expect([...result!.complete]).toEqual(['2026-12-02', '2026-12-04']);
  expect(result?.percentage).toBe(25);
  expect(consistencyOf([full('2026-12-08')], '2026-12-08')?.percentage).toBe(100);
  expect(consistencyOf([], '2026-12-08')).toBeNull();
});

test('is rounded down, so it only says 100 when every day is complete', () => {
  const days = Array.from({ length: 299 }, (_, i) =>
    full(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)),
  );
  expect(consistencyOf(days, '2026-10-27')?.percentage).toBe(99);
});

test('the calendar has every day of the month below its weekday', () => {
  // December 1, 2026 is a Tuesday.
  const monday = weeksOf('2026-12-01', true);
  expect(monday).toHaveLength(5);
  expect(monday[0].slice(0, 2)).toEqual([null, '2026-12-01']);
  expect(weeksOf('2026-12-01', false)[0].slice(0, 3)).toEqual([null, null, '2026-12-01']);
  expect(monday.flat().filter(Boolean)).toHaveLength(31);
  expect(weeksOf('2027-02-01', true)).toHaveLength(4);
});

test('goes from a month to the next and back', () => {
  expect(nextMonth('2026-12-01')).toBe('2027-01-01');
  expect(nextMonth('2027-01-01')).toBe('2027-02-01');
  expect(previousMonth('2027-01-01')).toBe('2026-12-01');
  expect(previousMonth('2026-03-01')).toBe('2026-02-01');
});
