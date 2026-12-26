import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { ExercisePicker, type PickerFilter } from '@/shared/exercises/ExercisePicker';
import type { Workout } from '@/shared/types/workout';

type Props = {
  workout: Workout | null | undefined;
  start: PickerFilter;
  onPick: (exerciseId: string, used: PickerFilter) => void;
};

/** The exercise picker, with a mark on what the workout already has. */
export function WorkoutPicker({ workout, start, onPick }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const marks = useMemo(
    () =>
      Object.fromEntries(
        (workout?.exercises ?? []).map(({ exerciseId, sets }) => [
          exerciseId,
          t('train.sets', { count: sets.length }),
        ]),
      ),
    [workout, t],
  );

  return (
    <ExercisePicker
      start={start}
      marks={marks}
      onPick={({ id }, used) => onPick(id, used)}
      onDetails={({ id }) => router.navigate({ pathname: '/exercises/[id]', params: { id } })}
      onCreate={(name, group) =>
        router.navigate({ pathname: '/exercises/form', params: { name, ...(group && { group }) } })
      }
    />
  );
}
