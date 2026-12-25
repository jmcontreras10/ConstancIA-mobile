import { addDays, daysBetween, type LocalDay } from '@/shared/dates/localDay';
import { convert } from '@/shared/quantity/quantity';
import type { DailyLog } from '@/shared/types/dailyLog';
import type { Weight } from '@/shared/types/quantity';

export const periods = ['week', 'month', 'quarter', 'year'] as const;

export type Period = (typeof periods)[number];

const periodDays: Record<Period, number> = { week: 7, month: 30, quarter: 90, year: 365 };

/** The first day of the period that ends on the given one, which counts too. */
export function firstDay(period: Period, lastDay: LocalDay): LocalDay {
  return addDays(lastDay, 1 - periodDays[period]);
}

/** Null when there is nothing to average, so an empty period is never shown as 0. */
export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

const trendMinimumDays = 4;

/** How much the value changes per week, following the line that best fits every day. */
export function weeklyTrend(points: { day: LocalDay; value: number }[]): number | null {
  if (points.length < trendMinimumDays) return null;

  const xs = points.map(({ day }) => daysBetween(points[0].day, day));
  const meanX = average(xs)!;
  const meanY = average(points.map(({ value }) => value))!;
  let together = 0;
  let spread = 0;
  points.forEach(({ value }, index) => {
    together += (xs[index] - meanX) * (value - meanY);
    spread += (xs[index] - meanX) ** 2;
  });
  return (together / spread) * 7;
}

export type WeightSummary = {
  average: number;
  lowest: number;
  highest: number;
  /** Null with fewer than 4 days. */
  perWeek: number | null;
};

/** The weights are in `unit`. A metric nobody logged is null. */
export function summarize(logs: DailyLog[], unit: Weight['unit']) {
  const present = (read: (log: DailyLog) => number | undefined) =>
    logs.map(read).filter((value) => value !== undefined);

  const weights = logs.flatMap(({ date, weight }) =>
    weight ? [{ day: date, value: convert(weight, unit).value }] : [],
  );
  const values = weights.map(({ value }) => value);
  const averageWeight = average(values);
  const weight: WeightSummary | null =
    averageWeight === null
      ? null
      : {
          average: averageWeight,
          lowest: Math.min(...values),
          highest: Math.max(...values),
          perWeek: weeklyTrend(weights),
        };

  return {
    weight,
    kcal: average(present((log) => log.nutrition?.kcal)),
    proteinG: average(present((log) => log.nutrition?.proteinG)),
    sleepMinutes: average(present((log) => log.sleepMinutes)),
    steps: average(present((log) => log.steps)),
  };
}
