import { useTranslation } from 'react-i18next';

import { addDays, formatLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { formatQuantity } from '@/shared/quantity/quantity';
import type { WorkoutSet } from '@/shared/types/workout';

import { formatDuration } from './setDraft';

/** How the parts of a workout are written, in the active language. */
export function useWorkoutTexts() {
  const { t } = useTranslation();
  const language = useLanguage();
  const today = useToday();

  return {
    day(day: LocalDay) {
      if (day === today) return t('train.today');
      if (day === addDays(today, -1)) return t('train.yesterday');
      return formatLocalDay(day, language);
    },
    sets: (count: number) => (count === 0 ? t('train.noSets') : t('train.sets', { count })),
    set(set: WorkoutSet, perSide: boolean) {
      const quantity = set.weight && formatQuantity(set.weight, language);
      const weight =
        quantity && perSide ? t('workout.done.perSide', { weight: quantity }) : quantity;
      if ('reps' in set) {
        return weight
          ? t('workout.done.weightReps', { weight, reps: set.reps })
          : t('workout.done.reps', { count: set.reps });
      }
      const time = formatDuration(set.seconds);
      return weight ? t('workout.done.weightTime', { time, weight }) : time;
    },
  };
}
