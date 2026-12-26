import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { formatSleep } from '@/shared/dates/hours';
import type { LocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import { formatQuantity, formatWhole } from '@/shared/quantity/quantity';
import { dailyLogsRepo } from '@/shared/repositories/dailyLogsRepo';
import { useLiveData } from '@/shared/repositories/useLiveData';
import type { LockedPlan, PlanGoals } from '@/shared/types/plan';

import { goalDays, type GoalKind, type GoalProgress } from './goals';

/** What was logged on the days that count for the goals of a plan. */
export function useGoalLogs(plan: LockedPlan, today: LocalDay) {
  const { from, to } = goalDays(plan, today);
  const read = useCallback(() => dailyLogsRepo.between(from, to), [from, to]);
  return useLiveData(dailyLogsRepo.table, read);
}

/** How the goals are written, in the active language. */
export function useGoalTexts() {
  const { t } = useTranslation();
  const language = useLanguage();

  const names: Record<GoalKind, string> = {
    weight: t('log.weight.name'),
    sleepMinutes: t('log.sleep.name'),
    kcal: t('summary.kcal'),
    proteinG: t('summary.proteinG'),
  };

  const value = (kind: Exclude<GoalKind, 'weight'>, amount: number) => {
    if (kind === 'sleepMinutes')
      return amount % 60 === 0 ? `${amount / 60} h` : formatSleep(amount);
    return `${formatWhole(amount, language)} ${kind === 'kcal' ? 'kcal' : 'g'}`;
  };

  return {
    names,
    /** Such as 74.5 kg to 77 kg. Null when it is not set. */
    goal(kind: GoalKind, goals: PlanGoals | undefined): string | null {
      if (kind === 'weight') {
        const weight = goals?.weight;
        if (!weight) return null;
        const from = formatQuantity(weight.start, language);
        return t('plan.goals.fromTo', { from, to: formatQuantity(weight.target, language) });
      }
      const range = goals?.[kind];
      if (!range) return null;
      const { min, max } = range;
      if (min === undefined)
        return max === undefined ? null : t('plan.goals.atMost', { value: value(kind, max) });
      if (max === undefined) return t('plan.goals.atLeast', { value: value(kind, min) });
      return t('plan.goals.fromTo', { from: value(kind, min), to: value(kind, max) });
    },
    /** The average, and what it means for the goal. */
    progress(progress: GoalProgress): { average: string; result: string; good: boolean } {
      if (progress.kind === 'weight') {
        const { average, left } = progress;
        const good = left === 0;
        const amount = formatQuantity({ value: left, unit: average.unit }, language, 1);
        return {
          average: t('plan.goals.weekAverage', { value: formatQuantity(average, language, 1) }),
          result: good ? t('plan.goals.reached') : t('plan.goals.left', { amount }),
          good,
        };
      }
      return {
        average: t('plan.goals.average', { value: value(progress.kind, progress.average) }),
        result: t(`plan.goals.${progress.status}`),
        good: progress.status === 'within' || progress.status === 'reached',
      };
    },
  };
}
