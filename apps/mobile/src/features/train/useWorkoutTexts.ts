import { useTranslation } from 'react-i18next';

import { addDays, formatLocalDay, type LocalDay } from '@/shared/dates/localDay';
import { useToday } from '@/shared/dates/useToday';
import { useLanguage } from '@/shared/i18n';
import { formatQuantity } from '@/shared/quantity/quantity';
import type { Workout, WorkoutExercise, WorkoutSet } from '@/shared/types/workout';

import { formatDuration } from '@/shared/dates/duration';
import { durationOf } from './summary';

/** How the parts of a workout are written, in the active language. */
export function useWorkoutTexts() {
  const { t } = useTranslation();
  const language = useLanguage();
  const today = useToday();

  function setText(set: WorkoutSet, perSide: boolean) {
    const quantity = set.weight && formatQuantity(set.weight, language);
    const weight = quantity && perSide ? t('workout.done.perSide', { weight: quantity }) : quantity;
    if ('reps' in set) {
      return weight
        ? t('workout.done.weightReps', { weight, reps: set.reps })
        : t('workout.done.reps', { count: set.reps });
    }
    const time = formatDuration(set.seconds);
    return weight ? t('workout.done.weightTime', { time, weight }) : time;
  }

  function dayText(day: LocalDay) {
    if (day === today) return t('train.today');
    if (day === addDays(today, -1)) return t('train.yesterday');
    return formatLocalDay(day, language);
  }

  return {
    day: dayText,
    sets: (count: number) => (count === 0 ? t('train.noSets') : t('train.sets', { count })),
    set: setText,
    /** Every set of an exercise, such as 20 kg × 10 | 20 kg × 9. */
    allSets: ({ sets, perSide }: WorkoutExercise) =>
      sets.map((set) => setText(set, perSide)).join(' | '),
    /** When it was done, the session it followed and how long it took. */
    about(workout: Workout, session: { name?: string } | null) {
      const minutes = durationOf(workout);
      return [
        dayText(workout.date),
        workout.planId ? session?.name : t('train.free'),
        minutes !== null && t('result.minutes', { count: minutes }),
      ]
        .filter(Boolean)
        .join(' · ');
    },
  };
}
