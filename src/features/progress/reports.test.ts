import type { DailyLog } from '@/shared/types/dailyLog';
import type { MeasurementDay } from '@/shared/types/measurement';
import type { Length } from '@/shared/types/quantity';

import {
  barReport,
  chartGoal,
  closest,
  fittedAxis,
  periodAverage,
  sizeReport,
  ticksOf,
  weightReport,
  zeroAxis,
} from './reports';

const today = '2026-12-24';
const day = (date: string, values: Partial<DailyLog>): DailyLog => ({ _id: date, date, ...values });
const kg = (date: string, value: number) => day(date, { weight: { value, unit: 'kg' } });
const steps = (date: string, value: number) => day(date, { steps: value });
const last = <T>(list: T[]) => list[list.length - 1];

describe('the weight curve', () => {
  const logs = [kg('2026-12-22', 74), kg('2026-12-23', 76), kg('2026-12-24', 75)];

  test('74, 76 and 75 kg over the last three days end at 75 kg', () => {
    const report = weightReport(logs, 'kg', 'week', today);
    expect(report).toHaveLength(7);
    expect(report.slice(4).map((each) => each.average)).toEqual([74, 75, 75]);
  });

  test('75 kg is 165.3 lb, and the entry stays as it was saved', () => {
    const { average, entry } = last(weightReport(logs, 'lb', 'month', today));
    expect(average).toBeCloseTo(165.35, 2);
    expect(entry).toEqual({ value: 75, unit: 'kg' });
  });

  test('uses the six days before, even outside the period, and nothing older', () => {
    const older = [kg('2026-12-10', 100), kg('2026-12-12', 80), kg('2026-12-18', 70)];
    expect(weightReport(older, 'kg', 'week', today)[0].average).toBe(75);
  });

  test('has no point on a day without an entry', () => {
    const report = weightReport([kg('2026-12-20', 74)], 'kg', 'week', today);
    expect(report.map((each) => each.average)).toEqual([null, null, 74, null, null, null, null]);
  });
});

describe('the bars', () => {
  test('a day without an entry is empty, and a day with 0 is 0', () => {
    const bars = barReport(
      [steps('2026-12-23', 0), steps('2026-12-24', 90)],
      'steps',
      'week',
      today,
    );
    expect(bars.map(({ value }) => value)).toEqual([null, null, null, null, null, 0, 90]);
  });

  test('for quarter and year, each one is the average of the logged days of a week', () => {
    const logs = [
      steps('2026-12-17', 1000),
      steps('2026-12-18', 4000),
      steps('2026-12-24', 6000),
      day('2026-12-20', { sleepMinutes: 400 }),
    ];
    const quarter = barReport(logs, 'steps', 'quarter', today);
    expect(quarter).toHaveLength(13);
    expect(last(quarter)).toEqual({ from: '2026-12-18', to: '2026-12-24', value: 5000 });
    expect(quarter[11].value).toBe(1000);
    // 90 days are 12 weeks and 6 days.
    expect(quarter[0]).toEqual({ from: '2026-09-26', to: '2026-10-01', value: null });
    expect(barReport(logs, 'steps', 'year', today)).toHaveLength(53);
  });

  test('the average of the card uses only the logged days of the period', () => {
    const logs = [
      steps('2026-12-01', 9000),
      steps('2026-12-20', 1000),
      day('2026-12-21', { nutrition: { kcal: 2000 } }),
      steps('2026-12-22', 2000),
    ];
    expect(periodAverage(logs, 'steps', 'week', today)).toBe(1500);
    expect(periodAverage(logs, 'steps', 'month', today)).toBe(4000);
    expect(periodAverage(logs, 'kcal', 'week', today)).toBe(2000);
    expect(periodAverage(logs, 'proteinG', 'year', today)).toBeNull();
  });
});

test('each side is its own line, and one without data has none', () => {
  const size = (value: number): Length => ({ value, unit: 'cm' });
  const measured: MeasurementDay[] = [
    {
      _id: 'a',
      date: '2026-12-20',
      values: [
        { type: 'biceps', side: 'right', size: size(35) },
        { type: 'biceps', side: 'left', size: size(34) },
        { type: 'calf', side: 'left', size: size(37) },
        { type: 'waist', size: { value: 33, unit: 'in' } },
      ],
    },
  ];
  const biceps = sizeReport(measured, 'biceps', 'week', today);
  expect(biceps.map(({ side, sizes }) => [side, sizes[2]])).toEqual([
    ['right', size(35)],
    ['left', size(34)],
  ]);
  expect(sizeReport(measured, 'calf', 'week', today).map(({ side }) => side)).toEqual(['left']);
  expect(sizeReport(measured, 'waist', 'week', today)[0].sizes[2]).toEqual({
    value: 33,
    unit: 'in',
  });
  expect(sizeReport(measured, 'neck', 'week', today)).toEqual([]);
});

test('the goals are the ones of the active plan, in the unit of the chart', () => {
  const goals = {
    weight: { start: { value: 75, unit: 'kg' }, target: { value: 80, unit: 'kg' } },
    kcal: { max: 2500 },
  } as const;
  expect(chartGoal(goals, 'weight', 'lb')?.min).toBeCloseTo(176.4, 1);
  expect(chartGoal(goals, 'kcal', 'kg')).toEqual({ max: 2500 });
  expect(chartGoal(goals, 'sleepMinutes', 'kg')).toBeUndefined();
  expect(chartGoal(goals, 'steps', 'kg')).toBeUndefined();
  expect(chartGoal(undefined, 'weight', 'kg')).toBeUndefined();
});

describe('the axis', () => {
  test('of the bars always starts at zero', () => {
    expect(ticksOf(zeroAxis([1900, 2350]))).toEqual([0, 1000, 2000, 3000]);
    expect(ticksOf(zeroAxis([0]))).toEqual([0, 1]);
    expect(ticksOf(zeroAxis([440, 480], 60))).toEqual([0, 120, 240, 360, 480]);
  });

  test('of the lines adjusts to the data', () => {
    const aroundData = [73.5, 74, 74.5, 75, 75.5, 76, 76.5];
    expect(ticksOf(fittedAxis([74, 76, 75]))).toEqual(aroundData);
    expect(ticksOf(fittedAxis([75]))).toEqual(aroundData);
    const { bottom, top } = fittedAxis([163.1, 168.4]);
    expect([bottom, top]).toEqual([162, 170]);
  });
});

test('a tap finds the closest place with data', () => {
  const data = [false, true, false, false, true, false];
  expect(closest(data, 0)).toBe(1);
  expect(closest(data, 3)).toBe(4);
  expect(closest(data, 5)).toBe(4);
  expect(closest([false, false], 1)).toBeNull();
});
