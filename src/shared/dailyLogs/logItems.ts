import type { DailyLog } from '@/shared/types/dailyLog';

/** The rows of Home, in order. */
export const logItems = ['weight', 'sleep', 'nutrition', 'steps'] as const;

export type LogItem = (typeof logItems)[number];

/** Whether that day has something saved for the row, even if it is not complete. */
export function hasEntry(item: LogItem, log: DailyLog | null): boolean {
  return log?.[item === 'sleep' ? 'sleepMinutes' : item] !== undefined;
}

/** Whether the row is green. Nutrition needs both of its values. */
export function isLogged(item: LogItem, log: DailyLog | null): boolean {
  if (item !== 'nutrition') return hasEntry(item, log);
  return log?.nutrition?.kcal !== undefined && log.nutrition.proteinG !== undefined;
}
