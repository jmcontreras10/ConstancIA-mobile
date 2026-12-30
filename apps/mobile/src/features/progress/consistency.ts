import { isLogged, logItems } from '@/shared/dailyLogs/logItems';
import {
  addDays,
  daysBetween,
  firstOfMonth,
  fromLocalDay,
  type LocalDay,
} from '@/shared/dates/localDay';
import type { DailyLog } from '@/shared/types/dailyLog';

/** Whether the four daily rows of Home are green. */
export const isComplete = (log: DailyLog) => logItems.every((item) => isLogged(item, log));

export type Consistency = { firstDay: LocalDay; complete: Set<LocalDay>; percentage: number };

/** From the first day with any entry until today. Null when there is none yet. */
export function consistencyOf(logs: DailyLog[], today: LocalDay): Consistency | null {
  if (logs.length === 0) return null;
  const firstDay = logs.reduce((first, { date }) => (date < first ? date : first), today);
  const complete = new Set(logs.filter(isComplete).map(({ date }) => date));
  const total = daysBetween(firstDay, today) + 1;
  // Rounded down, so 100 % always means every day.
  return { firstDay, complete, percentage: Math.floor((complete.size * 100) / total) };
}

export const previousMonth = (month: LocalDay) => firstOfMonth(addDays(month, -1));
export const nextMonth = (month: LocalDay) => firstOfMonth(addDays(month, 31));

/** The rows of a calendar, with null where another month goes. `month` is its first day. */
export function weeksOf(month: LocalDay, startsOnMonday: boolean): (LocalDay | null)[][] {
  const weekday = fromLocalDay(month).getDay();
  const before = startsOnMonday ? (weekday + 6) % 7 : weekday;
  const length = daysBetween(month, nextMonth(month));
  return Array.from({ length: Math.ceil((before + length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (__, column) => {
      const index = week * 7 + column - before;
      return index >= 0 && index < length ? addDays(month, index) : null;
    }),
  );
}
