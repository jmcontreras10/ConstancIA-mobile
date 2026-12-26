import { useTranslation } from 'react-i18next';

import { formatDuration } from '@/shared/dates/duration';
import { formatLocalDay } from '@/shared/dates/localDay';
import { useLanguage } from '@/shared/i18n';
import type { Plan, PlanExercise, PlanReps, PlanSession } from '@/shared/types/plan';

/** How the parts of a plan are written, in the active language. */
export function usePlanTexts() {
  const { t } = useTranslation();
  const language = useLanguage();

  const repsText = (reps: PlanReps) =>
    typeof reps === 'number' ? String(reps) : t('plan.range', reps);

  return {
    /** Such as 4 × 8–12 reps, 12, 10 + drop 8 reps, or 3 × 45 s. */
    exercise(exercise: PlanExercise) {
      switch (exercise.method) {
        case 'classic':
          return t('plan.countReps', { sets: exercise.sets, reps: repsText(exercise.reps) });
        case 'custom': {
          const sets = exercise.sets.reduce((before, { reps, drop }) => {
            if (!before) return repsText(reps);
            return drop
              ? t('plan.withDrop', { sets: before, reps: repsText(reps) })
              : `${before}, ${repsText(reps)}`;
          }, '');
          return t('plan.customReps', { sets });
        }
        case 'time':
          return t('plan.countTime', {
            sets: exercise.sets,
            time: formatDuration(exercise.seconds),
          });
      }
    },
    exerciseCount: ({ exercises }: Pick<PlanSession, 'exercises'>) =>
      exercises.length === 0
        ? t('plan.noExercises')
        : t('workout.count', { count: exercises.length }),
    /** The dates it has. Once closed, the day it really ended. */
    dates(plan: Plan): string[] {
      const ended = plan.status === 'draft' ? null : plan.endDate;
      const line = (label: string, day: string | undefined | null) =>
        day ? [`${label}: ${formatLocalDay(day, language)}`] : [];
      return [
        ...line(t('plan.start'), plan.startDate),
        ...(ended
          ? line(t('plan.ended'), ended)
          : line(t('plan.estimatedEnd'), plan.estimatedEndDate)),
      ];
    },
  };
}
