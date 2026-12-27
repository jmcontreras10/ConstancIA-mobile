import { addDays, type LocalDay } from './localDay';

export const periods = ['week', 'month', 'quarter', 'year'] as const;

export type Period = (typeof periods)[number];

const periodDays: Record<Period, number> = { week: 7, month: 30, quarter: 90, year: 365 };

/** The first day of the period that ends on the given one, which counts too. */
export function firstDay(period: Period, lastDay: LocalDay): LocalDay {
  return addDays(lastDay, 1 - periodDays[period]);
}

/** Every day of the period, from the first to the last. */
export function daysOf(period: Period, lastDay: LocalDay): LocalDay[] {
  const first = firstDay(period, lastDay);
  return Array.from({ length: periodDays[period] }, (_, index) => addDays(first, index));
}
