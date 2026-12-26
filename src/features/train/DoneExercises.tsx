import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RemovableRow } from '@/shared/components/RemovableRow';
import { useExercises } from '@/shared/exercises/useExercises';
import { ExerciseBlocks } from '@/shared/supersets/ExerciseBlocks';
import type { WorkoutExercise } from '@/shared/types/workout';

import { useAskToRemove } from './useAskToRemove';

type Props = {
  exercises: WorkoutExercise[];
  /** What is written below the name of each one. */
  describe: (exercise: WorkoutExercise) => string;
  /** Shows the comment of each one too. */
  comments?: boolean;
  onOpen: (exerciseId: string) => void;
  /** Called once the user confirms. */
  onRemove: (exerciseId: string) => void;
};

/** The exercises of a workout, to open any of them or remove it. */
export function DoneExercises({ exercises, describe, comments = false, onOpen, onRemove }: Props) {
  const { t } = useTranslation();
  const { exercises: listed } = useExercises();

  const askToRemove = useAskToRemove(onRemove);

  return (
    <View>
      <ExerciseBlocks
        items={exercises}
        idOf={({ supersetId }) => supersetId}
        dividers={false}
        render={(exercise) => {
          const { exerciseId } = exercise;
          const name = listed.find(({ id }) => id === exerciseId)?.name ?? '';
          return (
            <RemovableRow
              key={exerciseId}
              name={name}
              details={describe(exercise)}
              comment={comments ? exercise.comment : undefined}
              onOpen={() => onOpen(exerciseId)}
              removeLabel={t('workout.removeNamed', { name })}
              onRemove={() => askToRemove(exerciseId, name)}
            />
          );
        }}
      />
    </View>
  );
}
