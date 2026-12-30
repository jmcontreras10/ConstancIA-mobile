import { formatSleep } from '@/shared/dates/hours';
import { formatWhole } from '@/shared/quantity/quantity';

/** What is logged each day as a plain number, without a unit to choose. */
export const dailyAmounts = ['kcal', 'proteinG', 'sleepMinutes', 'steps'] as const;

export type DailyAmount = (typeof dailyAmounts)[number];

/** Such as 2,150 kcal, 120 g, 7 h 20 min or 8,000. */
export function formatAmount(kind: DailyAmount, value: number, language: string): string {
  if (kind === 'sleepMinutes') {
    const minutes = Math.round(value);
    return minutes % 60 === 0 ? `${minutes / 60} h` : formatSleep(minutes);
  }
  const unit = { kcal: ' kcal', proteinG: ' g', steps: '' }[kind];
  return `${formatWhole(value, language)}${unit}`;
}
