import type { DailyLog } from '@/shared/types/dailyLog';

import { average, firstDay, summarize, weeklyTrend } from './summary';

const day = (date: string, values: Partial<DailyLog>): DailyLog => ({ _id: date, date, ...values });
const kg = (value: number) => ({ weight: { value, unit: 'kg' as const } });

test('each period includes its last day', () => {
  expect(firstDay('week', '2026-12-24')).toBe('2026-12-18');
  expect(firstDay('month', '2026-12-24')).toBe('2026-11-25');
  expect(firstDay('quarter', '2026-12-24')).toBe('2026-09-26');
  expect(firstDay('year', '2026-12-24')).toBe('2025-12-25');
});

test('averages use only the days with an entry', () => {
  const { proteinG, kcal, steps } = summarize(
    [
      day('2026-12-18', { nutrition: { proteinG: 120 } }),
      day('2026-12-20', { nutrition: { proteinG: 140, kcal: 2000 } }),
      day('2026-12-21', { steps: 0 }),
    ],
    'kg',
  );
  expect({ proteinG, kcal, steps }).toEqual({ proteinG: 130, kcal: 2000, steps: 0 });
});

test('a metric without entries is null, never 0', () => {
  expect(average([])).toBeNull();
  expect(summarize([], 'kg')).toEqual({
    weight: null,
    kcal: null,
    proteinG: null,
    sleepMinutes: null,
    steps: null,
  });
});

test('74 kg and 165 lb average 74.4 kg', () => {
  const logs = [
    day('2026-12-18', kg(74)),
    day('2026-12-19', { weight: { value: 165, unit: 'lb' } }),
  ];
  const { weight } = summarize(logs, 'kg');
  expect(weight?.average).toBeCloseTo(74.42, 2);
  expect(weight?.lowest).toBe(74);
  expect(weight?.highest).toBeCloseTo(74.84, 2);
  expect(summarize(logs, 'lb').weight?.highest).toBe(165);
});

test('the lowest and highest are compared in the same unit', () => {
  const logs = [
    day('2026-12-18', kg(55)),
    day('2026-12-19', { weight: { value: 120, unit: 'lb' } }),
  ];
  expect(summarize(logs, 'kg').weight?.highest).toBe(55);
});

test('the trend is the change per week, whatever days are missing', () => {
  const points = (days: [string, number][]) => days.map(([date, value]) => ({ day: date, value }));

  // Down 0.1 a day, with gaps between the entries.
  const losing = points([
    ['2026-12-01', 75],
    ['2026-12-02', 74.9],
    ['2026-12-06', 74.5],
    ['2026-12-11', 74],
  ]);
  expect(weeklyTrend(losing)).toBeCloseTo(-0.7, 10);
  expect(weeklyTrend(losing.slice(0, 3))).toBeNull();

  // Best fit of 70, 72, 71, 73 on consecutive days: 0.8 a day.
  const uneven = points([
    ['2026-12-01', 70],
    ['2026-12-02', 72],
    ['2026-12-03', 71],
    ['2026-12-04', 73],
  ]);
  expect(weeklyTrend(uneven)).toBeCloseTo(5.6, 10);
});

test('the summary has a trend only from 4 days of weight', () => {
  const logs = [
    day('2026-12-01', kg(74)),
    day('2026-12-02', kg(74)),
    day('2026-12-03', kg(74)),
    day('2026-12-04', { steps: 100 }),
  ];
  expect(summarize(logs, 'kg').weight?.perWeek).toBeNull();
  expect(summarize([...logs, day('2026-12-05', kg(74))], 'kg').weight?.perWeek).toBe(0);
});
