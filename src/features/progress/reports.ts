import { type DailyAmount, dailyAmounts } from '@/shared/dailyLogs/amounts';
import { addDays, type LocalDay } from '@/shared/dates/localDay';
import { daysOf, type Period } from '@/shared/dates/period';
import { average } from '@/shared/quantity/average';
import { convert } from '@/shared/quantity/quantity';
import type { DailyLog } from '@/shared/types/dailyLog';
import {
  hasSides,
  type MeasurementDay,
  type MeasurementType,
  type Side,
  sides,
} from '@/shared/types/measurement';
import type { PlanGoals } from '@/shared/types/plan';
import type { Length, Weight } from '@/shared/types/quantity';

/** The reports drawn with bars. */
export const barMetrics = dailyAmounts;

export type BarMetric = DailyAmount;

export const read = (log: DailyLog, metric: BarMetric): number | undefined =>
  metric === 'kcal' || metric === 'proteinG' ? log.nutrition?.[metric] : log[metric];

/** What every report needs to know: the period that ends today. */
export type About = { period: Period; today: LocalDay };

/** A place in a chart, from left to right: one day, or several when they share a bar. */
export type Slot = { from: LocalDay; to: LocalDay };

const isPresent = <T>(value: T | undefined): value is T => value !== undefined;

/** The curve looks at this many days, up to the one of the point. */
const curveDays = 7;

export type WeightDay = Slot & {
  /** As it was saved. */
  entry: Weight | null;
  /** In the unit of the chart. Only on the days with an entry. */
  average: number | null;
};

/** `logs` goes from the oldest to the newest, and also has the days before the period. */
export function weightReport(
  logs: DailyLog[],
  unit: Weight['unit'],
  period: Period,
  today: LocalDay,
): WeightDay[] {
  const byDay = new Map(logs.map(({ date, weight }) => [date, weight]));
  return daysOf(period, today).map((day) => {
    const entry = byDay.get(day) ?? null;
    if (!entry) return { from: day, to: day, entry, average: null };
    const recent = Array.from({ length: curveDays }, (_, index) => byDay.get(addDays(day, -index)));
    const values = recent.filter(isPresent).map((weight) => convert(weight, unit).value);
    return { from: day, to: day, entry, average: average(values) };
  });
}

/** Null when nothing was logged on those days, which is not the same as 0. */
export type Bar = Slot & { value: number | null };

/** One bar per day. For quarter and year, one per week, with the average of its logged days. */
export function barReport(
  logs: DailyLog[],
  metric: BarMetric,
  period: Period,
  today: LocalDay,
): Bar[] {
  const byDay = new Map(logs.map((log) => [log.date, read(log, metric)]));
  const days = daysOf(period, today);
  const length = period === 'quarter' || period === 'year' ? 7 : 1;
  const bars: Bar[] = [];
  // From today back, so the last bar is always a whole week. The first one can be shorter.
  for (let end = days.length; end > 0; end -= length) {
    const group = days.slice(Math.max(0, end - length), end);
    const values = group.map((day) => byDay.get(day)).filter(isPresent);
    bars.unshift({ from: group[0], to: group[group.length - 1], value: average(values) });
  }
  return bars;
}

/** The average of the logged days of the period, the same as in Home. */
export function periodAverage(
  logs: DailyLog[],
  metric: BarMetric,
  period: Period,
  today: LocalDay,
): number | null {
  const [first] = daysOf(period, today);
  const inPeriod = logs.filter(({ date }) => date >= first && date <= today);
  return average(inPeriod.map((log) => read(log, metric)).filter(isPresent));
}

/** The sizes as they were saved, one per day of the period. */
export type SizeLine = { side?: Side; sizes: (Length | null)[] };

/** One line, or one per side. A side without data has no line. */
export function sizeReport(
  measured: MeasurementDay[],
  type: MeasurementType,
  period: Period,
  today: LocalDay,
): SizeLine[] {
  const byDay = new Map(measured.map(({ date, values }) => [date, values]));
  const days = daysOf(period, today);
  return (hasSides(type) ? sides : [undefined])
    .map((side) => ({
      side,
      sizes: days.map(
        (day) =>
          byDay.get(day)?.find((each) => each.type === type && each.side === side)?.size ?? null,
      ),
    }))
    .filter(({ sizes }) => sizes.some(Boolean));
}

/** With both ends it is a band, and with only one it is a line. */
export type ChartGoal = { min?: number; max?: number };

/** What the active plan aims for, in the unit of the chart. */
export function chartGoal(
  goals: PlanGoals | undefined,
  metric: BarMetric | 'weight',
  unit: Weight['unit'],
): ChartGoal | undefined {
  if (metric === 'weight')
    return goals?.weight && { min: convert(goals.weight.target, unit).value };
  return metric === 'steps' ? undefined : goals?.[metric];
}

export type Axis = { bottom: number; top: number; step: number };

/** 1, 2 or 5 with zeros, so the numbers of the axis are easy to read. */
function roundStep(size: number): number {
  const power = 10 ** Math.floor(Math.log10(size));
  const step = [1, 2, 5].find((each) => each * power >= size * 0.999) ?? 10;
  return step * power;
}

/** For bars: it always starts at zero. `unitSize` is 60 to count minutes in whole hours. */
export function zeroAxis(values: number[], unitSize = 1): Axis {
  const highest = Math.max(unitSize, ...values) / unitSize;
  const step = Math.max(1, roundStep(highest / 4)) * unitSize;
  return { bottom: 0, top: Math.ceil((highest * unitSize) / step) * step, step };
}

/** The same for seconds: a step that is easy to read on a clock. */
export function timeStep(size: number): number {
  const steps = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
  return steps.find((step) => step >= size) ?? Math.ceil(size / 3600) * 3600;
}

/** For lines: it adjusts to the data, so small changes can be seen. */
export function fittedAxis(values: number[], stepFor = roundStep): Axis {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  // With a single value there is nothing to compare, so it goes in the middle.
  const space = highest - lowest < 1 ? 1 : 0;
  const step = stepFor((highest - lowest + 2 * space) / 4);
  // A little room at both ends, so no point is cut by the edge.
  const room = 0.1;
  return {
    bottom: Math.max(0, Math.floor((lowest - space) / step - room) * step),
    top: Math.ceil((highest + space) / step + room) * step,
    step,
  };
}

/** The numbers of the axis, from the bottom up. */
export function ticksOf({ bottom, top, step }: Axis): number[] {
  const count = Math.round((top - bottom) / step) + 1;
  return Array.from({ length: count }, (_, index) => bottom + index * step);
}

/** The index of the closest place with data to the one that was tapped. Null without data. */
export function closest(hasData: boolean[], index: number): number | null {
  let best: number | null = null;
  hasData.forEach((present, each) => {
    if (present && (best === null || Math.abs(each - index) <= Math.abs(best - index))) best = each;
  });
  return best;
}
